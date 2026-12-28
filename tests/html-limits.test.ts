import { describe, expect, it } from "vitest";
import { limitHtml, MAX_DEPTH, parsePage, renderReport } from "../src/index.js";
import { audit } from "../src/index.js";
import { serve } from "./helpers/server.js";

const shell = (body: string) => `<!doctype html><html lang="en"><head><title>Limits test page</title></head><body>${body}</body></html>`;

describe("limitHtml", () => {
  it("leaves ordinary pages alone", () => {
    const html = shell(`<header><nav><ul>${"<li><a href='/x'>X</a>".repeat(200)}</ul></nav></header><main>${"<p>Text".repeat(500)}<table>${"<tr><td>a<td>b".repeat(300)}</table></main><script>if (a < b) { x = "<div><div>"; }</script>`);
    expect(limitHtml(html)).toEqual({ html });
  });

  it("cuts pathological nesting before the parser sees it", () => {
    const html = shell("<div>".repeat(50_000) + "deep" + "</div>".repeat(50_000));
    const r = limitHtml(html);
    expect(r.limited).toMatch(new RegExp(`nested more than ${MAX_DEPTH} deep`));
    expect(r.html.length).toBeLessThan(html.length);
  });

  it("is not fooled by stray close tags", () => {
    const html = shell("<div></span>".repeat(1000));
    expect(limitHtml(html).limited).toMatch(/nested more than/);
  });

  it("cuts very wide pages", () => {
    const html = shell("<b>x</b>".repeat(150_000));
    expect(limitHtml(html).limited).toMatch(/more than 100,000 elements/);
  });

  it("skips script and comment content, in any case", () => {
    const html = shell(`<SCRIPT>${"<div>".repeat(5000)}</ScRiPt><!-- ${"<div>".repeat(5000)} --><p>ok`);
    expect(limitHtml(html).limited).toBeUndefined();
  });

  it("keeps a page with non-ASCII text intact", () => {
    const html = shell(`<p>İstanbul café</p><script>var s = "İİİ";</script><div><div>after</div></div>`);
    expect(limitHtml(html)).toEqual({ html });
  });
});

describe("parsePage on wide pages and odd links", () => {
  it("reads a page of 90,000 elements side by side without stalling", () => {
    for (const unit of ["<p>x</p>", "<h1>x</h1>", "<svg></svg>"]) {
      const started = Date.now();
      parsePage(shell(unit.repeat(90_000)), "https://x.test/");
      expect(Date.now() - started, unit).toBeLessThan(6000);
    }
  }, 30_000);

  it("does not stall on one huge run of digits or punctuation", () => {
    const started = Date.now();
    parsePage(shell("1,".repeat(100_000) + `<button>${"!".repeat(100_000)}x</button>`), "https://x.test/");
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it("keeps reading when a phone link is not valid encoding", () => {
    const p = parsePage(shell('<a href="tel:0800 50% off">Call</a><a href="tel:%2B441603123456">Ring</a>'), "https://x.test/");
    expect(p.local?.tel).toBe(true);
  });

  it("joins text in page order and leaves hidden and script text out", () => {
    const p = parsePage(shell("<p>Norfolk <b>NR8</b> 6AF</p><div hidden>secret <p>words</p></div><script>1</script><p>end</p>"), "https://x.test/");
    expect(p.local?.postcodes).toEqual(["NR8 6AF"]);
    // "Norfolk", "NR8", "6AFend": no space between neighbouring paragraphs, as before.
    expect(p.wordCount).toBe(3);
  });
});

describe("parsePage with hostile HTML", () => {
  it("parses a 50,000-deep page quickly and says it was cut", () => {
    const html = shell("<h1>Title</h1>" + "<div>".repeat(50_000) + "x" + "</div>".repeat(50_000));
    const started = Date.now();
    const p = parsePage(html, "https://x.test/");
    expect(Date.now() - started).toBeLessThan(3000);
    expect(p.parseLimited).toMatch(/nested more than/);
    expect(p.h1s).toEqual(["Title"]);
  });

  it("reports the cut in report.md", async () => {
    const s = await serve({ "/": { body: shell("<h1>Hi</h1>" + "<div>".repeat(2000) + "</div>".repeat(2000)) } });
    try {
      const r = await audit({ url: s.origin + "/", max: 2 });
      expect(r.context.pages[0].parseLimited).toBeDefined();
      expect(renderReport(r)).toContain("Not every page was read in full.");
    } finally {
      await s.close();
    }
  }, 20000);
});

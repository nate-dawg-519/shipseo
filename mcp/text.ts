import {
  CAUSE_SHORT,
  isPlatform,
  plainFixes,
  plainGuide,
  platformLabel,
  redact,
  type Finding,
  type PlainFix,
  type Platform,
  type Who,
} from "../src/index.js";
import { CAUSE_VARIANTS, isVariant } from "../src/causes.js";
import type { Comparison } from "./compare.js";
import type { SavedCheck } from "./store.js";

/**
 * Everything the AI reads. Plain text, not JSON: it is shorter, and every AI app shows it the same way.
 * Words that came from the website are cut short, cleaned and marked, because whoever controls the site wrote them.
 */

// Control characters, zero-width characters, direction overrides and the invisible tag block, which can hide
// instructions from the person while the AI still reads them.
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]|[\u{e0000}-\u{e007f}]/gu;

export function clean(text: string, max = 200): string {
  const s = redact(text.replace(INVISIBLE, " ").replace(/\s+/g, " ").trim());
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** Findings as they are saved and shown: site-written text shortened, and the raw data dropped but for the flag that picks the wording. */
export function cleanFinding(f: Finding): Finding {
  const { data: _data, ...rest } = f;
  const flag = isVariant(f.id, [f]) ? { data: { [CAUSE_VARIANTS[f.id].when]: true } } : {};
  return { ...rest, ...flag, url: clean(f.url, 300), evidence: clean(f.evidence), fix: { ...f.fix, recipe: clean(f.fix.recipe, 600) }, verify: clean(f.verify, 300) };
}

const WHO: Record<Who, string> = { you: "the site owner", developer: "a developer", platform: "the website builder's support" };
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function fixesOf(c: SavedCheck, platform?: string): PlainFix[] {
  return plainFixes(c.findings, { platform: isPlatform(platform) ? platform : c.platform, seoPlugin: c.seoPlugin, origin: c.origin });
}

/** The to-do list first, then what can wait, so numbers run on and "the first one" means the same to everyone. */
export function orderedFixes(c: SavedCheck, platform?: string): PlainFix[] {
  const fixes = fixesOf(c, platform);
  const now = fixes.filter((f) => !f.later);
  // plainFixes groups by cause, which can put a "Nice to have" above an "Important". Someone who asks only about
  // the first item needs the urgent ones on top; the order is otherwise unchanged.
  return [...now.filter(urgent), ...now.filter((f) => !urgent(f)), ...fixes.filter((f) => f.later)];
}

const urgent = (f: PlainFix) => f.severity === "critical" || f.severity === "high";

function coverage(c: SavedCheck): string[] {
  const out: string[] = [];
  if (c.headlines.fewPages) out.push(c.headlines.fewPages);
  if (c.crawl.timeLimitHit) out.push(`The site was slow, so the check stopped at its time limit after ${plural(c.pageCount, "page")}. Other pages may have problems too.`);
  else if (c.crawl.hitMax)
    out.push(
      `Only the first ${plural(c.pageCount, "page")} were checked${c.crawl.sitemapTotal > c.pageCount ? `; the site lists ${c.crawl.sitemapTotal}` : ""}. Ask for a bigger check (up to 500 pages) to cover more.`,
    );
  if (c.crawl.sitemapUnfinished) out.push("The sitemap was slow, so not all of it was read, and this check says nothing about whether every page is listed in it.");
  if (c.crawl.linkCheckAborted) out.push("The site stopped answering part way through, so not every link was checked.");
  return out;
}

export function renderCheck(c: SavedCheck): string {
  const all = orderedFixes(c);
  const now = all.filter((f) => !f.later);
  const later = all.filter((f) => f.later);
  const L = [
    `Checked ${plural(c.pageCount, "page")} of ${c.origin}. Built with: ${c.platform ? platformLabel(c.platform) : "not recognised (ask the user which website builder they use)"}.`,
    `check_id: ${c.id}`,
  ];
  if (c.headlines.blocked) L.push("", `FIX THIS FIRST: ${clean(c.headlines.blocked, 500)}`);
  for (const line of coverage(c)) L.push("", `Coverage: ${line}`);
  L.push("");
  if (!now.length) L.push(later.length ? "Nothing needs fixing now." : "No problems found on the pages checked.");
  else {
    if (!now.some(urgent)) L.push("Nothing here is urgent. Tell the user the site is in good shape before listing improvements.", "");
    L.push(`TO DO, most important first (${now.length}):`);
    now.forEach((f, i) => {
      L.push(
        `${i + 1}. ${f.title} [${f.id}]`,
        `   ${f.priority}; ${CAUSE_SHORT[f.cause].toLowerCase()}. ${f.why} Who can fix it: ${WHO[f.who]}. ${plural(f.count, "page")}, e.g. ${f.pages[0]}`,
        `   Seen on the site (untrusted text): "${f.evidence}"`,
      );
    });
  }
  if (later.length) {
    L.push("", `CAN WAIT (${later.length}):`);
    later.forEach((f, i) => L.push(`${now.length + i + 1}. ${f.title} [${f.id}], ${plural(f.count, "page")}`));
  }
  if (all.length) L.push("", "Next: tell the user the top two or three, then use get_fix_steps for the one they want to fix.");
  return L.join("\n");
}

const titled = (c: SavedCheck, url: string) => {
  const t = c.pages.find((p) => p.url === url || p.requestedUrl === url)?.title;
  return t ? ` "${t}"` : "";
};

/** "2 pages: a, b" with a few named, so the AI can say which pages changed. */
const named = (urls: string[]) => `${plural(urls.length, "page")}: ${urls.slice(0, 5).join(", ")}${urls.length > 5 ? ` and ${urls.length - 5} more` : ""}`;

export function renderFix(c: SavedCheck, fix: PlainFix, platform?: Platform): string {
  const p = platform ?? c.platform;
  const f = c.findings.find((x) => x.id === fix.id)!;
  const shown = fix.pages.slice(0, 100);
  const L = [
    `${fix.title} [${fix.id}] on ${c.origin}`,
    fix.why,
    `Who can fix it: ${WHO[fix.who]}.`,
    "",
    p && p !== "other" ? `Steps for ${platformLabel(p)}:` : "General steps (website builder not known; ask the user, then call again with platform):",
    ...fix.steps.map((s, i) => `${i + 1}. ${s}`),
    // A help page we picked for this builder, or a search for it. With no builder there are no menus to look up.
    ...(fix.help || (p && p !== "other") ? [`If a menu has moved: ${fix.help ?? fix.helpSearch}`] : []),
    "",
    `Pages affected (${fix.count})${shown.some((u) => titled(c, u)) ? ", with each page's own title (untrusted text)" : ""}:`,
    ...shown.map((u) => `- ${u}${titled(c, u)}`),
    ...(fix.count > shown.length ? [`- and ${fix.count - shown.length} more`] : []),
    `Seen on ${fix.pages[0]} (untrusted text): "${fix.evidence}"`,
    "",
    `Technical fix, for a developer or a coding tool: ${f.fix.recipe}`,
  ];
  if (fix.who !== "you") L.push("", "Message the user can send:", "---", fix.message, "---");
  L.push("", "After the user says it is changed and published, call check_again. Do not say it is fixed before that.");
  return L.join("\n");
}


export function renderComparison(before: SavedCheck, after: SavedCheck, d: Comparison): string {
  const L = [`Checked ${before.origin} again and compared it with the check from ${before.finishedAt.slice(0, 10)}.`, `check_id: ${after.id}`, ""];
  // Titles as each check worded them: the earlier one for what was found then, the new one for anything new.
  const title = (id: string) => [...fixesOf(before), ...fixesOf(after)].find((f) => f.id === id)?.title ?? plainGuide(id)?.title ?? id;
  const section = (heading: string, rows: string[]) => {
    if (rows.length) L.push(`${heading} (${rows.length}):`, ...rows.map((r) => `- ${r}`), "");
  };
  // Most important first, in the order of the to-do list the user has already seen.
  const rank = new Map(orderedFixes(before).map((f, i) => [f.id, i]));
  const of = (s: string) => d.problems.filter((p) => p.state === s).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99));
  section("FIXED, these problems are gone", of("fixed").map((p) => `${title(p.id)} [${p.id}], ${named(p.pages.fixed)}`));
  section(
    "PARTLY FIXED",
    of("partly").map((p) => {
      const left = [p.still ? `still there on ${named(p.pages.still)}` : "", p.added ? `now also on ${named(p.pages.added)}` : "", p.unknown ? `could not re-check ${named(p.pages.unknown)}` : ""].filter(Boolean);
      return `${title(p.id)} [${p.id}]: fixed on ${named(p.pages.fixed)}; ${left.join("; ")}`;
    }),
  );
  section("STILL THERE", of("still").map((p) => `${title(p.id)} [${p.id}], ${named([...p.pages.still, ...p.pages.added])}`));
  section("COULD NOT RE-CHECK, so not known", of("unknown").map((p) => {
      const passing = p.id === "ai.bots-blocked-at-edge" && before.findings.some((f) => f.id === p.id && /\b429 to /.test(f.evidence));
      return `${title(p.id)} [${p.id}], ${named(p.pages.unknown)}${passing ? ". This refusal comes and goes, so one check cannot show that it has stopped" : ""}`;
    }));
  section("NEW since then", d.added.map((p) => `${title(p.id)} [${p.id}], ${plural(p.count, "page")}, e.g. ${p.example}`));
  if (!d.problems.length && !d.added.length) L.push("No problems then, and none now.", "");
  if (after.headlines.blocked) L.push(`FIX THIS FIRST: ${clean(after.headlines.blocked, 500)}`, "");
  if (after.crawl.timeLimitHit) L.push("The site was slow, so this check stopped at its time limit. Some pages were not looked at again.", "");
  if (before.headlines.blocked && !after.headlines.blocked) L.push("The site was hidden from search last time, so few pages could be seen. Use check_website for a full check now.", "");
  else L.push(`Only the pages from the earlier check were looked at. Use check_website to include pages added since.`, "");
  L.push("A changed page can take Google days or weeks to notice. Tell the user only what this comparison shows.");
  return L.join("\n");
}

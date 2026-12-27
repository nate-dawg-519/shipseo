import { diff, type CrawlResult, type Finding } from "../src/index.js";

export interface Problem {
  id: string;
  /** "fixed" only when every page that had the problem was seen again without it, and no other page has it now. */
  state: "fixed" | "partly" | "still" | "unknown";
  fixed: number;
  still: number;
  unknown: number;
  added: number;
  /** The pages behind each count */
  pages: { fixed: string[]; still: string[]; unknown: string[]; added: string[] };
}

export interface Comparison {
  problems: Problem[];
  /** Problems the earlier check did not have at all */
  added: { id: string; count: number; example: string }[];
}

/** Group the page-by-page diff by problem, so one problem is never reported as both fixed and not fixed. */
export function compare(before: Finding[], after: CrawlResult): Comparison {
  // diff() reads only the findings of the earlier check; the rest comes from the new one.
  const d = diff({ ...after, findings: before }, after);
  const urls = (list: Finding[], id: string) => [...new Set(list.filter((f) => f.id === id).map((f) => f.url))];
  const now = [...d.new, ...d.borderline];
  const ids = [...new Set(before.map((f) => f.id))];
  const problems = ids.map((id): Problem => {
    const pages = { fixed: urls(d.fixed, id), still: urls(d.stillOpen, id), unknown: urls(d.notRechecked, id), added: urls(now, id) };
    const n = { fixed: pages.fixed.length, still: pages.still.length, unknown: pages.unknown.length, added: pages.added.length };
    const state = n.fixed ? (n.still || n.unknown || n.added ? "partly" : "fixed") : n.still || n.added ? "still" : "unknown";
    return { id, state, ...n, pages };
  });
  const added = [...new Set(d.new.map((f) => f.id))]
    .filter((id) => !ids.includes(id))
    .map((id) => {
      const fs = d.new.filter((f) => f.id === id);
      return { id, count: fs.length, example: fs[0].url };
    });
  return { problems, added };
}

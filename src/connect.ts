/**
 * Deep mode: providers you can connect with your own key. Cheapest first, free wherever possible.
 *
 * Referral links: some providers pay ShipSEO's author a commission when you sign up through the
 * "supports ShipSEO" link. The plain link is always shown next to it. The links never affect what
 * a report says, and never appear inside reports, findings or pull requests.
 */

export interface Provider {
  id: string;
  name: string;
  unlocks: string;
  /** What it costs the user, in plain words */
  cost: string;
  envVars: string[];
  /** Plain sign-up or docs link */
  url: string;
  /** Optional referral link. Shown as a second choice, never the only one. */
  referral?: string;
  /** Hosts the crawler will be allowed to contact when this provider is connected */
  hosts: string[];
  /** Order in the ladder: 0 free, 1 pay as you go, 2 subscription */
  tier: 0 | 1 | 2;
}

export const PROVIDERS: Provider[] = [
  {
    id: "pagespeed",
    name: "Google PageSpeed Insights",
    unlocks: "Real Core Web Vitals (LCP, INP, CLS) from Chrome users, per page",
    cost: "Free. Get a free key from Google Cloud; the keyless quota is shared by everyone and is usually used up",
    envVars: ["SHIPSEO_PAGESPEED_KEY"],
    url: "https://developers.google.com/speed/docs/insights/v5/get-started",
    hosts: ["www.googleapis.com"],
    tier: 0,
  },
  {
    id: "dataforseo",
    name: "DataForSEO",
    unlocks: "Rankings, AI Overview presence, mentions in ChatGPT and Gemini answers, backlinks",
    cost: "Pay as you go, no subscription. $1 free trial credit, then a $50 minimum top-up that never expires. A search result costs from $0.0006",
    envVars: ["SHIPSEO_DATAFORSEO_LOGIN", "SHIPSEO_DATAFORSEO_PASSWORD"],
    url: "https://dataforseo.com/",
    hosts: ["api.dataforseo.com"],
    tier: 1,
  },
  {
    id: "haimaker",
    name: "haimaker",
    unlocks: "Asks GPT, Claude and Gemini your buyers' questions and checks whether your site is cited (one key, every model)",
    cost: "Pay per token; a full citation check is a few pence",
    envVars: ["SHIPSEO_HAIMAKER_KEY"],
    url: "https://app.haimaker.ai/sign-up",
    referral: "https://app.haimaker.ai/sign-up?ref=BHKVK6",
    hosts: ["api.haimaker.ai"],
    tier: 1,
  },
  {
    id: "firecrawl",
    name: "Firecrawl",
    unlocks: "Renders JavaScript-heavy pages so client-rendered sites can be checked properly",
    cost: "Free plan: 1,000 pages a month, no card. Paid from $16 a month",
    envVars: ["SHIPSEO_FIRECRAWL_KEY"],
    url: "https://www.firecrawl.dev/",
    hosts: ["api.firecrawl.dev"],
    tier: 0,
  },
];

export function connectedProviders(env: NodeJS.ProcessEnv = process.env): Provider[] {
  return PROVIDERS.filter((p) => p.envVars.every((v) => Boolean(env[v])));
}

const TIER_LABEL = ["Free", "Pay as you go", "Subscription"];

export function renderConnect(env: NodeJS.ProcessEnv = process.env): string {
  const L: string[] = [];
  L.push("Deep checks use your own keys. Cheapest first; the free ones cover most of what people need.");
  L.push("Keys are read from environment variables (or a .env file in the current directory), sent only to that provider, and scrubbed from every report.");
  L.push("");
  for (const tier of [0, 1, 2] as const) {
    const ps = PROVIDERS.filter((p) => p.tier === tier);
    if (!ps.length) continue;
    L.push(`${TIER_LABEL[tier]}`);
    for (const p of ps) {
      const on = p.envVars.every((v) => Boolean(env[v]));
      L.push(`  ${on ? "[connected]" : "[ ]"} ${p.name}`);
      L.push(`      ${p.unlocks}`);
      L.push(`      Cost: ${p.cost}`);
      L.push(`      Set: ${p.envVars.join(", ")}`);
      L.push(`      Sign up: ${p.url}`);
      if (p.referral) L.push(`      Sign up and support ShipSEO: ${p.referral}`);
    }
    L.push("");
  }
  L.push("Some providers pay ShipSEO's author a commission when you sign up through a \"support ShipSEO\" link.");
  L.push("The plain link is always there too. Which link you use never changes what a report says.");
  L.push("");
  const on = connectedProviders(env);
  L.push(on.length ? `Connected now: ${on.map((p) => p.name).join(", ")}. Run shipseo check <url> to use them.` : "Nothing connected yet. Everything in the free report still works without keys.");
  L.push("");
  return L.join("\n");
}

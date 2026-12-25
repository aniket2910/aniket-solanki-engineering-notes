// Companies whose job boards are read directly. The starter list is companies that hire engineers in
// India or remotely and have a public board (checked December 2026). You add and remove your own;
// those changes are stored, the list itself is not, so new starters reach everyone.

import type { CompanyType } from './types.ts';

export type BoardKind = 'greenhouse' | 'lever' | 'ashby' | 'smartrecruiters';
export interface Board {
  kind: BoardKind;
  /** The company's name in the board's address. */
  slug: string;
  name: string;
  type?: CompanyType;
}

const STARTERS: Record<BoardKind, string> = {
  greenhouse: `6sense:6sense affirm:Affirm airbnb:Airbnb bitgo:BitGo celonis:Celonis cloudflare:Cloudflare coinbase:Coinbase
    commvault:Commvault contentstack:Contentstack databricks:Databricks datadog:Datadog devrev:DevRev dropbox:Dropbox druva:Druva
    fivetran:Fivetran flexport:Flexport gleanwork:Glean gomotive:Motive groww:Groww
    gusto:Gusto hackerrank:HackerRank harnessinc:Harness hyperproof:Hyperproof inmobi:InMobi intercom:Intercom komodohealth:Komodo_Health
    launchdarkly:LaunchDarkly lattice:Lattice mongodb:MongoDB netskope:Netskope newrelic:New_Relic observeai:Observe.AI
    postscript:Postscript project44:project44 purestorage:Pure_Storage razorpaysoftwareprivatelimited:Razorpay reddit:Reddit roblox:Roblox rubrik:Rubrik
    samsara:Samsara singlestore:SingleStore smartsheet:Smartsheet stripe:Stripe sumologic:Sumo_Logic toast:Toast truveta:Truveta
    typeform:Typeform wizinc:Wiz yugabyte:Yugabyte zoominfo:ZoomInfo zscaler:Zscaler zuora:Zuora
    agoda:Agoda alphasense:AlphaSense anthropic:Anthropic appsflyer:AppsFlyer asana:Asana bitwarden:Bitwarden blinkhealth:Blink_Health bloomreach:Bloomreach
    cloudsek:CloudSEK deliveroo:Deliveroo dialpad:Dialpad dremio:Dremio duolingo:Duolingo elastic:Elastic enterpret:Enterpret figma:Figma fourkites:FourKites
    glance:Glance greenhouse:Greenhouse highradius:HighRadius instawork:Instawork jfrog:JFrog lyft:Lyft mixpanel:Mixpanel neo4j:Neo4j netlify:Netlify
    netradyne:Netradyne nextiva:Nextiva onetrust:OneTrust payoneer:Payoneer paypay:PayPay pubmatic:PubMatic quince:Quince roku:Roku
    scaleai:Scale_AI sigmoid:Sigmoid/service simpplr:Simpplr stackblitz:StackBlitz tide:Tide tripactions:Navan turing:Turing/service
    upwork:Upwork verkada:Verkada xendit:Xendit zenoti:Zenoti`,
  lever: `cred:CRED fampay:FamApp fi:Fi gohighlevel:HighLevel hevodata:Hevo_Data jumpcloud:JumpCloud levelai:Level_AI meesho:Meesho
    mindtickle:Mindtickle netomi:Netomi paytm:Paytm sonatype:Sonatype tala:Tala veeva:Veeva zeta:Zeta
    acceldata:Acceldata coupa:Coupa entrata:Entrata outreach:Outreach pocketfm:Pocket_FM saviynt:Saviynt`,
  ashby: `aiprise:AiPrise airwallex:Airwallex atlan:Atlan benchling:Benchling clickhouse:ClickHouse commure:Commure composio:Composio
    decagon:Decagon docker:Docker elevenlabs:ElevenLabs kraken.com:Kraken langchain:LangChain linear:Linear lovable:Lovable n8n:n8n
    notion:Notion oneapp:OnePay openai:OpenAI perplexity:Perplexity plane:Plane posthog:PostHog ramp:Ramp replit:Replit sarvam:Sarvam_AI signoz:SigNoz
    smallest:Smallest.ai supabase:Supabase temporal:Temporal zapier:Zapier zip:Zip
    apollo:Apollo demandbase:Demandbase headout:Headout hopper:Hopper servicetitan:ServiceTitan singular:Singular snowflake:Snowflake socure:Socure
    spotdraft:SpotDraft tekion:Tekion uipath:UiPath`,
  smartrecruiters: `BoschGroup:Bosch/gcc Experian:Experian Freshworks:Freshworks Grab:Grab HMGroup:H&M/gcc LinkedIn3:LinkedIn NielsenIQ:NielsenIQ ServiceNow:ServiceNow
    SIXT:SIXT/gcc Swiggy:Swiggy Wise:Wise`,
};

export const STARTER_BOARDS: Board[] = (Object.keys(STARTERS) as BoardKind[]).flatMap((kind) =>
  STARTERS[kind].split(/\s+/).map((entry) => {
    const [, slug, name, type] = /^(.+?):([^/]+)(?:\/(\w+))?$/.exec(entry)!;
    return { kind, slug, name: name.replaceAll('_', ' '), type: (type as CompanyType) ?? 'product' };
  }),
);

export const SLUG = /^[\w.-]{1,80}$/;
export const boardId = (b: { kind: string; slug: string }) => `${b.kind}:${b.slug.toLowerCase()}`;

const HOSTS: [RegExp, BoardKind][] = [
  [/^(boards|job-boards)(\.eu)?\.greenhouse\.io$/, 'greenhouse'],
  [/^jobs\.lever\.co$/, 'lever'],
  [/^jobs\.ashbyhq\.com$/, 'ashby'],
  [/^(jobs|careers)\.smartrecruiters\.com$/, 'smartrecruiters'],
];

/** The board behind a careers or job link, when it is one this app can read. */
export function boardFromUrl(raw: string): { kind: BoardKind; slug: string } | undefined {
  try {
    const url = new URL(raw.trim());
    const kind = HOSTS.find(([host]) => host.test(url.hostname))?.[1];
    const first = decodeURIComponent(url.pathname.split('/')[1] ?? '');
    const slug = kind === 'greenhouse' && first === 'embed' ? (url.searchParams.get('for') ?? '') : first;
    return kind && SLUG.test(slug) ? { kind, slug } : undefined;
  } catch {
    return undefined;
  }
}

/** The starters plus yours, without the ones you removed, by name. */
export function boardsOf(added: Board[], removed: string[]): Board[] {
  const all = new Map([...STARTER_BOARDS, ...added].map((b) => [boardId(b), b]));
  removed.forEach((id) => all.delete(id));
  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name));
}

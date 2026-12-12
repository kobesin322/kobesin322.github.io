/**
 * All landing-page copy in one place. Edit freely.
 * Work descriptions stay public-layer only (no employer / internal system names),
 * matching the rest of the site.
 */

export const PROFILE = {
  name: "Kobe Sin",
  initials: "KS",
  role: "Analyst Programmer",
  location: "Hong Kong",
  timezone: "Asia/Hong_Kong",
  status: "Open to interesting problems",
  intro:
    "I'm Kobe — an analyst programmer in Hong Kong building pipelines that turn messy operational data into a decision someone can act on.",
  statement:
    "Same shape at work and after hours: contract the data, fail loudly, and put the next action on a screen. For five years I've shipped load forecasts, analytics dashboards and the small tools that quietly compound — then gone home and built trading journals, poker solvers and agents with the same loop.",
  links: {
    linkedin: "https://www.linkedin.com/in/kobe-sin-99a991216/",
    github: "https://github.com/kobesin322",
  },
};

export const STATS = [
  { value: 5, suffix: "+", label: "Years shipping production systems" },
  { value: 33, suffix: "", label: "Repositories on GitHub" },
  { value: 665, suffix: "", label: "Contributions in the last year" },
];

export const DISCIPLINES = [
  "Machine Learning",
  "Load Forecasting",
  "Data Pipelines",
  "Dashboards",
  "Agent Workflows",
  "Creative Frontend",
];

export type Project = {
  id: string;
  title: string;
  tags: string;
  year: string;
  image: string;
  /** Hash into the 3D constellation for a deeper look. */
  href: string;
  blurb: string;
};

export const PROJECTS: Project[] = [
  {
    id: "forecasting",
    title: "Load Forecasting",
    tags: "Python · PyTorch · GPU / K8s",
    year: "Production",
    image: "landing/forecast.jpg",
    href: "#forecasting",
    blurb: "Time-series forecasts for building and system load, with walk-forward checks and prediction bands.",
  },
  {
    id: "dashboards",
    title: "Learning Analytics",
    tags: "JavaScript · MySQL · HTML5",
    year: "Production",
    image: "landing/dashboard.jpg",
    href: "#dashboards",
    blurb: "Internal views for progress and anomalies — one chart, one real question.",
  },
  {
    id: "trading",
    title: "Trade Road",
    tags: "TypeScript · Backtest · Journal",
    year: "Side",
    image: "landing/trading.jpg",
    href: "#world/trading",
    blurb: "Journal, review loop and a walk-forward backtest of simple long/flat rules.",
  },
  {
    id: "poker",
    title: "AI Poker Wizard",
    tags: "Python · GTO data · LLM coaching",
    year: "Side",
    image: "landing/poker.jpg",
    href: "#world/poker",
    blurb: "Tournament analysis combining GTO Wizard data with LLM coaching.",
  },
  {
    id: "photography",
    title: "Photography",
    tags: "Framing · Exposure · Prints",
    year: "Side",
    image: "landing/photography.jpg",
    href: "#world/photography",
    blurb: "A frame is a decision. A darkroom studio and print gallery in 3D.",
  },
];

export const EXPERIENCE = [
  {
    period: "2021 — Now",
    role: "Analyst Programmer",
    org: "Public-sector engineering services · Hong Kong",
    points: [
      "Load forecasting pipelines on GPU / Kubernetes (Python, PyTorch).",
      "Learning-analytics dashboards on MySQL / SQL Server.",
      "Data contracts and failure modes written before the model.",
    ],
  },
  {
    period: "After hours",
    role: "Independent builder",
    org: "Side systems · open source",
    points: [
      "Trade Road journal + backtest, AI Poker Wizard, daily-digest agents.",
      "Quant study: ReCoDE market signals, ML for Trading (3rd ed.).",
      "This site — React Three Fiber constellation + motion landing.",
    ],
  },
  {
    period: "Ongoing",
    role: "Certifications & study",
    org: "Cloud · ML",
    points: ["AWS Certified Cloud Practitioner (CLF-C02) prep.", "Applied ML for time series and markets."],
  },
];

export const SERVICES = [
  {
    title: "Data & ML",
    body: "Forecasts and models that ship — windowed features, leakage blocked, intervals scored.",
    chips: ["Python", "PyTorch", "SQL", "K8s"],
  },
  {
    title: "Interfaces",
    body: "Dashboards and web apps that answer what to do next, not just print accuracy.",
    chips: ["TypeScript", "React", "Vite", "Three.js"],
  },
  {
    title: "Automation",
    body: "Agent workflows with stable extraction, denoising and reruns — not one-shot demos.",
    chips: ["LLMs", "Structured output", "Schedulers"],
  },
];

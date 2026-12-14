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
    "Full-stack engineer and machine learning practitioner with over 6 years of experience delivering production systems across government, education, construction, and eCommerce sectors — building AI-powered utility bill OCR and PyTorch LSTM/GRU energy forecasting, full-stack React, TypeScript, Node.js, and Spring Boot platforms, BIM 3D visualizations with Three.js, and large-scale search and data systems.",
  links: {
    linkedin: "https://www.linkedin.com/in/kobe-sin-99a991216/",
    github: "https://github.com/kobesin322",
  },
};

export const STATS = [
  { value: 6, suffix: "+", label: "Years shipping production systems" },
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
  /** Optional link target when a project page is ready. */
  href?: string;
  blurb: string;
};

export const PROJECTS: Project[] = [
  {
    id: "forecasting",
    title: "Load Forecasting",
    tags: "Python · PyTorch · GPU / K8s",
    year: "Production",
    image: "landing/forecast.jpg",
    blurb: "Time-series forecasts for building and system load, with walk-forward checks and prediction bands.",
  },
  {
    id: "trading",
    title: "Trade Road",
    tags: "TypeScript · Backtest · Journal",
    year: "Side",
    image: "landing/trading.jpg",
    href: "https://trade-road.vercel.app",
    blurb: "Journal, review loop and a walk-forward backtest of simple long/flat rules.",
  },
  {
    id: "poker",
    title: "AI Poker Wizard",
    tags: "Python · GTO data · LLM coaching",
    year: "Side",
    image: "landing/poker.jpg",
    blurb: "Tournament analysis combining GTO Wizard data with LLM coaching.",
  },
  {
    id: "photography",
    title: "Photography",
    tags: "Framing · Exposure · Prints",
    year: "Side",
    image: "landing/photography.jpg",
    blurb: "A frame is a decision — framing, exposure, and curated prints.",
  },
];

export const EXPERIENCE = [
  {
    period: "2020 — Now",
    role: "Analyst Programmer",
    org: "Government · Education · Construction · eCommerce · Hong Kong",
    points: [
      "PyTorch LSTM/GRU energy forecasting with attention and utility bill OCR portal for public-sector facilities.",
      "Education CRM and ERP platforms built with Next.js, Azure OCR, and D3.js analytics.",
      "3D architecture visualization platform integrating BIM models with Three.js.",
      "Full-text-search product engine built at a startup for high-throughput catalog discovery.",
    ],
  },
  {
    period: "Side Project",
    role: "Independent builder",
    org: "Personal systems · open source",
    points: [
      "Trade Road journal + backtest, AI Poker Wizard, daily-digest agents.",
      "Quant study: ReCoDE market signals, ML for Trading (3rd ed.).",
    ],
  },
  {
    period: "Certified",
    role: "Certifications",
    org: "AWS · Cloud & ML",
    points: [
      "AWS Certified Machine Learning Engineer – Associate (MLA-C02).",
      "AWS Certified Cloud Practitioner (CLF-C02).",
    ],
  },
];

export type VendorProject = {
  id: string;
  name: string;
  domain: string;
  href: string;
  image: string;
  sector: string;
  summary: string;
  highlights: string[];
};

export const VENDOR_PROJECTS: VendorProject[] = [
  {
    id: "alchemist-cafe",
    name: "The Alchemist Cafe",
    domain: "thealchemistcafe.com",
    href: "https://thealchemistcafe.com",
    image: "landing/alchemist-cafe.jpg",
    sector: "Hospitality · F&B",
    summary:
      "Public brand and digital storefront delivered for 牧羊少年咖啡館 — mobile-first layout, menu discovery, and clean visual storytelling.",
    highlights: ["Client Delivery", "Brand Web", "Responsive UI", "Production"],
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

/**
 * Earthling Aidtech — single source of truth for site content.
 * Copy is derived from the company brief (app.txt). Update here, not in markup.
 *
 * Two slices of this file are no longer hand-edited: the client list and the headline numbers.
 * Those live in the CMS (Neon, edited in the admin console) and arrive here through
 * `content.json`, which `scripts/sync-content.mjs` refreshes before every build. This module
 * stays the only import surface for the rest of the site either way — nothing outside this file
 * imports `content.json`, so the wiring can change again without touching a single page.
 */

import content from './content.json';

/* ---------------------------------------------------------------------------
 * CMS-backed content
 *
 * `content.json` is committed and is what the build actually reads; the sync script only ever
 * updates it, and never fails the build. Everything below still carries a hard-coded fallback:
 * the snapshot is data, and data drifts (a key gets renamed mid-migration, a value is blanked in
 * the console). A missing key must degrade to the last known-good number, never render
 * `undefined` into a stat tile.
 * ------------------------------------------------------------------------- */

type ContentClient = {
  id: number;
  name: string;
  note: string | null;
  url: string | null;
  logo: string | null;
  sort_order: number;
  active: boolean;
};

const settings = content.settings as Record<string, string | undefined>;

/** Read one editable setting, falling back to the value this site shipped with. */
function setting(key: string, fallback: string): string {
  const value = settings[key];
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

/** Stat-tile format ("1.7k+") vs. the form that reads correctly inside a sentence ("1,700+"). */
const studentsTrained = setting('students_trained', '1.7k+');
const studentsTrainedProse = setting('students_trained_prose', '1,700+');
const sessionsDelivered = setting('sessions_delivered', '15+');
const technicalTracks = setting('technical_tracks', '7');
const workshopsCount = setting('workshops_count', '6');

export const site = {
  name: 'Earthling Aidtech',
  legalName: 'Earthling Aid Tech Private Limited',
  shortName: 'EarthlingAidTech',
  domain: 'earthlingaidtech.com',
  url: 'https://earthlingaidtech.com',
  tagline: 'Engineering Intelligence. Empowering Humans.',
  description:
    `Earthling Aidtech builds custom software — web apps, automation, desktop tools, AI agents, SEO/GEO visibility systems, EdTech platforms, robotics, and hardware products. Prepzer0 runs at SVIT and East Horizon School; ${studentsTrainedProse} students trained. A product & engineering studio in Bengaluru.`,
  email: 'services@earthlingaidtech.com',
  emailAlt: 'earthlingaidtech@gmail.com',
  location: 'Biratnagar, Nepal · Bengaluru, India',
  founded: '2026-05-27',
  registrationNo: '393454/82/83',
  offices: [
    {
      label: 'Registered office',
      address: 'Biratnagar Metropolitan City-6, Morang, Province No. 1, Nepal',
    },
    {
      label: 'Bengaluru presence',
      address: 'BMSIT BICEP, Bengaluru, Karnataka, India',
    },
  ],
  social: {
    linkedin: 'https://www.linkedin.com/company/earthling-aid-tech/',
    github: 'https://github.com/avinrique',
  },
} as const;

export const leadership = [
  {
    name: 'Abhinav Gupta',
    role: 'Founder & CEO',
    body:
      'Leads product direction, client delivery, and applied AI engineering across Prepzer0, agentic-AI systems, EdTech platforms, and production software.',
  },
  {
    name: 'Sai Kartik Ketha',
    role: 'Co-founder & CTO',
    body:
      'Leads technical architecture, systems engineering, security labs, and hands-on implementation across software, automation, and hardware-backed products.',
  },
] as const;

export const companyProof = [
  { value: '27 May 2026', label: 'Incorporated' },
  { value: site.registrationNo, label: 'Registration no.' },
] as const;

export type NavLink = { label: string; href: string };

export const nav: NavLink[] = [
  { label: 'Services', href: '/services/' },
  { label: 'Products', href: '/products/' },
  { label: 'Workshops', href: '/workshops/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];

/* ---- Hero stats / proof bar (every number is real, from app.txt) ---- */
export const stats: { value: string; label: string; accent?: string }[] = [
  { value: studentsTrained, label: 'Students trained', accent: 'accent' },
  { value: '6', label: 'Products built', accent: 'teal' },
  { value: '2', label: 'Prepzer0 deployments', accent: 'violet' },
  { value: '15+', label: 'Client partners', accent: 'amber' },
];

/* ---- Homepage statement (words light up on scroll). Every claim is real: Prepzer0 in
   classrooms, PrintnFlow on campus, client work from Bengaluru to Halde20 in Switzerland. ---- */
export const statement = {
  eyebrow: 'Why we exist',
  text: 'We don’t ship slide decks. We ship software that runs in classrooms, on college campuses and inside real businesses — engineered in Bengaluru, used from India to Switzerland.',
};

/* ---- Kinetic type band on the homepage (decorative; every claim is made in real copy too) ---- */
export const kineticRows: { dir: 1 | -1; words: string[] }[] = [
  { dir: 1, words: ['Software', 'Agentic AI', 'EdTech', 'Robotics', 'SEO & GEO', 'Hardware'] },
  { dir: -1, words: ['Built in Bengaluru', 'Shipped to production', `${studentsTrainedProse} students trained`, 'Live on 3 campuses'] },
];

/* ---- Capabilities / services ---- */
export type Service = {
  id: string;
  icon: string; // lucide icon name
  accent: 'accent' | 'teal' | 'violet' | 'amber';
  title: string;
  tag: string;
  summary: string;
  points: string[];
};

export const services: Service[] = [
  {
    id: 'software',
    icon: 'code-xml',
    accent: 'accent',
    title: 'Software & Applications',
    tag: 'Web · Mobile · Desktop',
    summary:
      'Custom software for businesses of every size — web apps, mobile apps, desktop tools, and the ERP/CRM systems behind them. MERN on the web, Flutter on mobile, engineered to ship.',
    points: [
      'High-performance web apps (MERN)',
      'Desktop applications & internal tools',
      'Mobile apps (Flutter — iOS & Android)',
      'Custom ERP, CRM, APIs & dashboards',
    ],
  },
  {
    id: 'agentic-ai',
    icon: 'bot',
    accent: 'teal',
    title: 'Agentic AI & Automation',
    tag: 'Applied AI',
    summary:
      'AI agents and automation that take over repetitive work — from business-process scripting to multi-agent systems and RAG pipelines, wired into your real data.',
    points: [
      'Autonomous & multi-agent systems',
      'Business automation & scripting',
      'Retrieval-Augmented Generation (RAG)',
      'Intelligent decision-support tools',
    ],
  },
  {
    id: 'edtech',
    icon: 'graduation-cap',
    accent: 'violet',
    title: 'Education Technology',
    tag: 'EdTech',
    summary:
      'Exam, assessment, and learning platforms built for real institutions — secure delivery, AI-assisted grading, and reporting. It is what powers Prepzer0 and Twiddle Labs.',
    points: [
      'Secure, scalable examination workflows',
      'AI-assisted monitoring & evaluation',
      'Interactive courseware & custom LMS',
      'Flexible deployment & reporting',
    ],
  },
  {
    id: 'seo-geo',
    icon: 'search',
    accent: 'teal',
    title: 'SEO & GEO',
    tag: 'Search · AI visibility',
    summary:
      'Technical SEO and Generative Engine Optimization for brands that need to be found in Google, answer engines, AI search, and LLM-assisted discovery.',
    points: [
      'Technical SEO audits, fixes & performance cleanup',
      'Content architecture for search intent',
      'Schema, metadata, sitemap & indexing workflows',
      'GEO for AI search, answer engines & LLM visibility',
    ],
  },
  {
    id: 'robotics',
    icon: 'cpu',
    accent: 'amber',
    title: 'Robotics & Hardware Products',
    tag: 'Hardware × AI',
    summary:
      'Embedded systems and AI working together in the physical world — from our tablet-faced info robot to PrintnFlow, a self-service printing kiosk already running on a college campus.',
    points: [
      'Robotics & intelligent machines',
      'Product-grade kiosks & vending systems',
      'Microcontroller & SBC systems',
      'Real-time perception & actuation',
    ],
  },
];

/* ---- Products ---- */
export type ProductImage = { src: string; alt: string; width: number; height: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  kicker: string;
  icon: string;
  /** Brand mark (public path, dark-background variant) — shown instead of the icon. */
  logo?: string;
  /** Full logo lockup (mark + wordmark) for dark backgrounds — replaces the icon + name on the product page. */
  logoFull?: { src: string; width: number; height: number };
  /** Transparent illustration shown beside the product-page header on wide screens. */
  heroArt?: { src: string; width: number; height: number; alt: string };
  accent: 'accent' | 'teal' | 'violet' | 'amber';
  status: string;
  summary: string;
  description: string;
  features: { title: string; body: string }[];
  highlights?: string[];
  /** Short facts shown as chips on the homepage card (falls back to highlights). */
  chips?: string[];
  /** Live product URL, when one exists. */
  url?: string;
  /** Primary screenshot / hero shot. */
  image?: ProductImage;
  /** Photos of the product in the field. */
  gallery?: ProductImage[];
  /** Short demo / field clip. */
  video?: { src: string; poster?: string };
  /** Listed on /products but kept out of the homepage showcase & footer. */
  lowKey?: boolean;
};

export const products: Product[] = [
  {
    id: 'prepzer0',
    slug: 'prepzer0',
    name: 'Prepzer0',
    kicker: 'AI Examination & Placement Testing Platform',
    icon: 'shield-check',
    accent: 'accent',
    status: 'Flagship · Live',
    summary:
      'Live at SVIT and East Horizon School — secure exam and placement testing with intelligent proctoring and AI-assisted grading.',
    description:
      'Prepzer0 is our flagship EdTech product — an AI-powered examination, assessment, and placement-testing platform for colleges, schools, and organizations. It combines secure exam delivery, intelligent proctoring, AI-assisted evaluation, and rich reporting in one flexible system. It already runs in real classrooms, and has powered a demo placement test at BGS College of Engineering & Technology (BGSCET).',
    features: [
      { title: 'Secure delivery & intelligent proctoring', body: 'Hardened examination workflows with AI-powered activity monitoring, built for high-stakes assessment and recruitment testing.' },
      { title: 'AI-assisted evaluation', body: 'Intelligent grading that cuts manual effort while keeping educators in control — live scores and submission status at a glance.' },
      { title: 'Flexible deployment', body: 'Cloud or on-prem deployment models tailored to each institution.' },
      { title: 'Custom assessment logic', body: 'Configurable scoring, question banks, and detailed analytics & reporting.' },
    ],
    highlights: ['Sai Vidya Institute of Technology (SVIT)', 'East Horizon School'],
    url: 'https://prepzer0.co.in',
    image: {
      src: '/images/products/prepzer0/dashboard.jpg',
      alt: 'Prepzer0 examiner dashboard — live exam candidates with scores, activity status, and submission times',
      width: 1036,
      height: 720,
    },
    gallery: [
      { src: '/images/products/prepzer0/site-home.jpg', alt: 'prepzer0.co.in — Prepare, Practice, Succeed: the live Prepzer0 platform landing page', width: 1440, height: 760 },
      { src: '/images/products/prepzer0/bgs-lab-1.jpg', alt: 'Students taking a Prepzer0 placement test in a computer lab at BGS College of Engineering & Technology', width: 1600, height: 1200 },
      { src: '/images/products/prepzer0/bgs-lab-2.jpg', alt: 'Prepzer0 exam interface running across lab workstations during a campus placement drive', width: 1600, height: 1200 },
      { src: '/images/products/prepzer0/bgs-lab-3.jpg', alt: 'A full lab of candidates working through a Prepzer0 assessment', width: 1600, height: 1200 },
    ],
    video: { src: '/video/prepzer0-campus.mp4', poster: '/video/prepzer0-campus-poster.jpg' },
  },
  {
    id: 'curio',
    slug: 'twiddle-labs',
    name: 'Twiddle Labs',
    kicker: 'Interactive Courses for Colleges',
    icon: 'orbit',
    logo: '/images/brands/twiddle-labs-mark.svg',
    chips: ['18 courses', '291 animated scenes', '15 live', 'Built from college modules'],
    image: {
      src: '/images/products/twiddle-labs/site-home.jpg',
      alt: 'The Twiddle Labs homepage: "Your module’s slides, rebuilt as things students can move", beside a live circuit scene from the Volta course',
      width: 1600,
      height: 801,
    },
    accent: 'teal',
    status: 'Product · Live',
    url: 'https://www.twiddlelabs.com',
    summary:
      'A college module’s lecture slides, rebuilt as an interactive course — every idea becomes a small working model students can drag, type into and test. 18 courses and 291 scenes so far, 15 live.',
    description:
      'Twiddle Labs turns the slides a college teaches a module from into an interactive course. Every idea becomes a small working model: the student drags, types or clicks, and the idea responds — same syllabus, same order, same facts they are examined on. Faculty review every scene before students see it, and the course is just a link that opens in the browser. Alongside courses built from real college modules (Foundations of AI, 6th-semester Cyber Security, Software Engineering), there are our own courses across physics, chemistry, biology, calculus, algebra, electronics, networking, cloud, automata theory and programming.',
    features: [
      { title: 'Built from your module', body: 'Send the slides, the syllabus and the order you teach it in. We build it scene by scene in that order — even diagram-only slides are transcribed, so nothing on the syllabus goes missing.' },
      { title: 'Every idea gets something to move', body: 'Each scene says plainly what the idea is, shows it working as an animation the student controls, gives a real example, then hands them something to try.' },
      { title: 'Reviewed before students see it', body: 'You get a link and go through every scene. Anything inaccurate or out of order is changed before it reaches the class.' },
      { title: 'Nothing to install', body: 'A course is a web link. It works in class on the projector and the night before an exam for revision.' },
    ],
  },
  {
    id: 'printflow',
    slug: 'printnflow',
    name: 'PrintnFlow',
    kicker: 'Self-Service Printing Kiosk for Colleges',
    icon: 'printer',
    logo: '/images/brands/printnflow-mark.png',
    logoFull: { src: '/images/brands/printnflow-logo-dark.webp', width: 464, height: 420 },
    heroArt: { src: '/images/brands/printnflow-kiosk.webp', width: 700, height: 904, alt: 'Illustration of the PrintnFlow kiosk: scan to print, under a minute, UPI with no cash, no staff needed' },
    accent: 'violet',
    status: 'Pilot · Live at BMSIT&M',
    url: 'https://printnflow.co.in',
    summary:
      'Students scan, upload a PDF and pay by UPI at a PrintnFlow campus kiosk. See the first installation at BMSIT&M in Bengaluru and request a demo for your college.',
    description:
      'Students scan the QR code, upload a PDF from their phone, choose their copies and pay by UPI. They can collect their pages at the kiosk in about a minute. Our first installation is on the ground floor of the Sir M. V. Block at BMSIT&M in Bengaluru. PrintnFlow has printed more than 10,000 pages to date.',
    features: [
      { title: 'Scan, upload, pay, collect', body: 'Scan the QR on the kiosk, choose the PDF on your phone, pick copies and print options, pay by UPI and collect. The screen guides every step, and documents are released only at the kiosk for the student who sent them.' },
      { title: 'Honest, monitored printing', body: 'Progress is shown page by page, and paper-out or a jam appears on screen immediately instead of failing silently. Every order is recorded, with usage and uptime visible to the administration.' },
      { title: 'Runs on its own', body: 'A colour laser printer that prints up to 1,000 pages at one refill, at a running cost of about 45–60 paise a page. The college owns the kiosk, sets its own per-page rates and keeps the printing revenue.' },
      { title: 'Start with one location', body: 'Colleges can start with one kiosk at a busy spot, review real usage and feedback, then extend to more blocks, the library and hostels on one platform.' },
    ],
    highlights: ['BMS Institute of Technology & Management (BMSIT&M)'],
    chips: ['10,000+ pages printed', '~1 min scan to print', 'UPI · no cash', 'No staff needed'],
    image: {
      src: '/images/products/printnflow/kiosk-students.jpg',
      alt: 'Four students next to the PrintnFlow kiosk at BMSIT&M, one holding a freshly printed document',
      width: 820,
      height: 606,
    },
    gallery: [
      { src: '/images/products/printnflow/kiosk-scan.jpg', alt: 'A student scanning the QR code on the PrintnFlow kiosk screen with their phone', width: 760, height: 670 },
      { src: '/images/products/printnflow/kiosk-screen.jpg', alt: 'Students gathered at the PrintnFlow kiosk screen, scanning to print', width: 600, height: 459 },
    ],
  },
  {
    id: 'newsletter',
    slug: 'newsletter',
    name: 'Newsletter & Article Creator',
    kicker: 'Automated Content Generation',
    icon: 'newspaper',
    accent: 'teal',
    status: 'Product',
    summary:
      'Polished event and institutional write-ups in minutes — we built it to cover our own workshops.',
    description:
      'An AI-powered newsletter and article creation tool designed for colleges, academic departments, and events — enabling fast, consistent, high-quality content with minimal manual effort.',
    features: [
      { title: 'For institutions', body: 'Purpose-built for colleges, universities, and academic departments.' },
      { title: 'Event-ready', body: 'Spin up polished write-ups for workshops, conferences, and events in minutes.' },
      { title: 'Consistent quality', body: 'On-brand, structured output every time, with minimal manual editing.' },
      { title: 'Fast turnaround', body: 'Generate long-form articles and newsletters at a fraction of the usual effort.' },
    ],
  },
  {
    id: 'ai-robot',
    slug: 'ai-robot',
    name: 'Interactive AI Information Robot',
    kicker: 'Physical AI-Powered Companion System',
    icon: 'bot',
    accent: 'violet',
    status: 'R&D · Hardware',
    summary:
      'A tablet-faced robot with Vector-style eyes that answers questions about your institution.',
    description:
      'A physical hardware robot designed for organizational interaction and information delivery — ideal for institutions, offices, exhibitions, and public-facing environments.',
    features: [
      { title: 'Expressive face', body: 'A tablet-based face with expressive eyes (Vector-style) for natural, friendly interaction.' },
      { title: 'Natural movement', body: 'Side-to-side head movement that makes conversations feel alive.' },
      { title: 'Conversational intelligence', body: 'LLM-powered dialogue that answers questions about the organization.' },
      { title: 'Information delivery', body: 'Explains services, departments, events, and general information on demand.' },
    ],
  },
  {
    id: 'aniview',
    slug: 'aniview',
    name: 'AniView',
    kicker: 'Streaming & Community Platform',
    icon: 'clapperboard',
    accent: 'amber',
    status: 'Live · Lab project',
    summary:
      'Our production-scale lab project — a live streaming platform with multi-source failover, a virtual-currency economy, 3D collectibles, and CI/CD with automatic rollback.',
    description:
      'AniView is where we pressure-test production engineering in the open: a live streaming and community platform serving real users. Under the hood, it aggregates nine data providers with health-tracked automatic failover so a dead source never blanks the screen. On top sits a full gamified layer — virtual currency, collectible characters rendered as interactive 3D models, achievements, daily quizzes, user reels, and per-episode chat — all shipped through a CI/CD pipeline with smoke tests and automatic rollback.',
    features: [
      { title: 'Multi-source failover engine', body: 'Nine upstream providers with health tracking, cooldowns, and cross-provider matching — the player walks the chain automatically when a source fails.' },
      { title: 'Gamified economy & 3D collectibles', body: 'A virtual-currency loop with daily rewards and streaks, plus 26 collectible characters rendered as interactive 3D models in the browser.' },
      { title: 'Community layer', body: 'User reels with moderation, per-episode discussions, ratings, achievements, and a daily quiz that pays out coins.' },
      { title: 'Production-grade operations', body: 'CI/CD with smoke tests and automatic rollback, real-time analytics, and an admin dashboard — running live on AWS.' },
    ],
    url: 'https://aniview.online',
    lowKey: true,
  },
];

/* ---- Homepage logo journey: the two pictures each featured product's cube carries, keyed by
   product id. Each is cropped square on the cube: `zoom` 1 takes the largest square that fits,
   2 a square half that size; `focus` slides that square across the picture (0..1 from the left /
   top). A face is only about 280 px wide, so crop to what should be readable at that size. The
   caption shows under the cube while that picture faces the reader. ---- */
export type JourneyShot = { src: string; caption: string; focus?: [number, number]; zoom?: number };

export const journeyShots: Record<string, JourneyShot[]> = {
  prepzer0: [
    { src: '/images/products/prepzer0/dashboard.jpg', caption: 'Examiner dashboard', focus: [0.9, 0.26], zoom: 1.8 },
    { src: '/images/products/prepzer0/bgs-lab-1.jpg', caption: 'Placement test at BGSCET', focus: [0.45, 0.5] },
  ],
  curio: [
    { src: '/images/products/twiddle-labs/site-home.jpg', caption: 'A module, rebuilt', focus: [0.156, 0.56], zoom: 1.25 },
    { src: '/images/products/twiddle-labs/site-home.jpg', caption: 'A live circuit scene', focus: [0.843, 0.64], zoom: 1.12 },
  ],
  printflow: [
    { src: '/images/products/printnflow/kiosk-students.jpg', caption: 'The kiosk at BMSIT&M', focus: [0.5, 0.5] },
    { src: '/images/products/printnflow/kiosk-scan.jpg', caption: 'Scan to print', focus: [0.6, 0.4] },
  ],
};

/* ---- Twiddle Labs course catalog (product was called Curio; mirrors twiddlelab src/lib/courses.ts) ---- */
export type CurioCourse = {
  slug: string;
  title: string;
  subject: string;
  guide: string;
  accent: string;
  accent2: string;
  emoji: string;
  scenes: number;
  level: string;
  liveUrl: string | null;
  topics: string[];
  /** For courses built from a college's own teaching material: the module it came from. */
  source?: string;
};

export const curioCourses: CurioCourse[] = [
  { slug: 'cogito', title: 'Cogito', subject: 'Foundations of AI', guide: 'Syl', accent: '#A78BFA', accent2: '#38E0D0', emoji: '🤖', scenes: 23, level: 'First year', liveUrl: 'https://cogito-sandy-three.vercel.app', topics: ['What is AI?', 'Turing test', 'Eight foundations', 'History of AI'], source: 'Introduction to AI, Module 1 (slides 5–34)' },
  { slug: 'bastion', title: 'Bastion', subject: 'Cyber Security', guide: 'Patch', accent: '#36D399', accent2: '#FF5C9A', emoji: '🛡️', scenes: 36, level: '6th semester', liveUrl: 'https://bastion-lime-psi.vercel.app', topics: ['Attack surface', 'Attack vectors', 'Malware & ransomware', 'Anomaly detection'], source: 'Cyber Security, Module 1 (37 slides)' },
  { slug: 'forge', title: 'Forge', subject: 'Software Engineering', guide: 'Bolt', accent: '#4FD8E8', accent2: '#FFD264', emoji: '🛠️', scenes: 15, level: 'Undergraduate', liveUrl: null, topics: ['Generic vs bespoke', 'Quality attributes', 'Process activities', 'ACM/IEEE ethics'], source: 'Software Engineering, Chapter 1 (12 slides)' },
  { slug: 'axiom', title: 'Axiom', subject: 'Algebra', guide: 'Xan', accent: '#4EA8FF', accent2: '#FFD15C', emoji: '✖️', scenes: 13, level: 'Beginner', liveUrl: 'https://axiom-vert-phi.vercel.app', topics: ['Variables & equations', 'Functions & graphs', 'Slope & systems', 'Quadratics'] },
  { slug: 'automa', title: 'Automa', subject: 'Automata Theory', guide: 'Tok', accent: '#38E0D0', accent2: '#FFD15C', emoji: '🔁', scenes: 11, level: 'Beginner', liveUrl: 'https://automa-red.vercel.app', topics: ['Reading a sequence', 'States as memory', 'Determinism & completeness', 'Building for a language'] },
  { slug: 'chlora', title: 'Chlora', subject: 'Biology', guide: 'Sprout', accent: '#36D399', accent2: '#FFD15C', emoji: '🌱', scenes: 13, level: 'Beginner', liveUrl: 'https://chlora-opal.vercel.app', topics: ['Leaves & chloroplasts', 'Light reactions', 'Calvin cycle', 'Carbon cycle'] },
  { slug: 'flux', title: 'Flux', subject: 'Calculus', guide: 'Delta', accent: '#7CF59A', accent2: '#34E6D6', emoji: '📈', scenes: 13, level: 'Beginner', liveUrl: 'https://flux-alpha-woad.vercel.app', topics: ['Limits', 'Derivatives', 'Riemann sums & integrals', 'Fundamental Theorem'] },
  { slug: 'elementa', title: 'Elementa', subject: 'Chemistry', guide: 'Ato', accent: '#A78BFA', accent2: '#38E0D0', emoji: '⚛️', scenes: 13, level: 'Beginner', liveUrl: 'https://elementa-six.vercel.app', topics: ['Atoms', 'Electron shells', 'Periodic table', 'Bonding'] },
  { slug: 'reacta', title: 'Reacta', subject: 'Chemistry II', guide: 'Mol', accent: '#FF8A4C', accent2: '#FFB347', emoji: '⚗️', scenes: 13, level: 'Intermediate', liveUrl: 'https://reacta-tau.vercel.app', topics: ['Stoichiometry', 'Energy', 'Equilibrium', 'Acids & redox'] },
  { slug: 'nimbus', title: 'Nimbus', subject: 'Cloud Computing', guide: 'Nimbus', accent: '#4EA8FF', accent2: '#38E0D0', emoji: '☁️', scenes: 13, level: 'Intermediate', liveUrl: 'https://nimbus-sable.vercel.app', topics: ['Data centers', 'VMs & containers', 'Scaling & CDN', 'Serverless'] },
  { slug: 'volta', title: 'Volta', subject: 'Electronics', guide: 'Sparky', accent: '#38E0D0', accent2: '#36D399', emoji: '⚡', scenes: 13, level: 'Beginner', liveUrl: 'https://volta-blush.vercel.app', topics: ['Voltage & current', 'Components', 'Circuits', 'Logic gates'] },
  { slug: 'helix', title: 'Helix', subject: 'Genetics', guide: 'Gene', accent: '#A78BFA', accent2: '#38E0D0', emoji: '🧬', scenes: 13, level: 'Beginner', liveUrl: 'https://helix-navy.vercel.app', topics: ['Double helix', 'Replication', 'DNA→RNA→protein', 'Inheritance'] },
  { slug: 'pulse', title: 'Pulse', subject: 'Human Body', guide: 'Pip', accent: '#FF5C5C', accent2: '#FFB347', emoji: '🫀', scenes: 13, level: 'Beginner', liveUrl: 'https://pulse-delta-olive.vercel.app', topics: ['Cells & systems', 'Heart & blood', 'Lungs & breathing', 'Nerves & immunity'] },
  { slug: 'prism', title: 'Prism', subject: 'Light & Optics', guide: 'Ray', accent: '#FFD15C', accent2: '#38E0D0', emoji: '🔆', scenes: 13, level: 'Beginner', liveUrl: 'https://prism-delta-gules.vercel.app', topics: ['Reflection', 'Refraction', 'Lenses & the eye', 'Colour'] },
  { slug: 'relay', title: 'Relay', subject: 'Networking', guide: 'Packet', accent: '#38E0D0', accent2: '#4EA8FF', emoji: '🌐', scenes: 13, level: 'Intermediate', liveUrl: 'https://relay-alpha-five.vercel.app', topics: ['Packets', 'IP & DNS', 'Routing & TCP', 'HTTPS & the web'] },
  { slug: 'pyvisual', title: 'PyVisual', subject: 'Python', guide: 'Py', accent: '#4EA8FF', accent2: '#FFD15C', emoji: '🐍', scenes: 13, level: 'Beginner', liveUrl: 'https://pyvisual.vercel.app', topics: ['Variables & types', 'Booleans & logic', 'Loops', 'Lists & functions'] },
  { slug: 'cvisual', title: 'CVisual', subject: 'C Programming', guide: 'Bit', accent: '#36D399', accent2: '#FFD15C', emoji: '💻', scenes: 34, level: 'Beginner', liveUrl: null, topics: ['I/O & types', 'Booleans', 'Conditionals', 'Loops'] },
  { slug: 'cosmos', title: 'Cosmos', subject: 'Physics', guide: 'Nova', accent: '#4EA8FF', accent2: '#A78BFA', emoji: '🪐', scenes: 16, level: 'Beginner', liveUrl: null, topics: ['Newton’s laws', 'Gravity', 'Orbits', 'Kepler'] },
];

/* ---- "How we work" / approach ---- */
export const approach: { step: string; title: string; body: string }[] = [
  { step: '01', title: 'Listen', body: 'We sit with your team and find the real bottleneck — not the feature list. The problem comes first; the technology comes second.' },
  { step: '02', title: 'Build', body: 'We design and engineer in weeks, not quarters — MERN on the web, Flutter on mobile, embedded systems and LLM agents where they fit.' },
  { step: '03', title: 'Ship', body: 'We deploy to production with cloud or on-prem options, then watch how it actually performs with real users.' },
  { step: '04', title: 'Evolve', body: 'R&D never stops. What we ship today feeds the robotics and agentic-AI research we run for tomorrow.' },
];

/* ---- R&D focus areas ---- */
export const rnd: string[] = [
  'Advanced agentic AI systems',
  'Human–machine interaction',
  'Robotics & embedded intelligence',
  'Education-focused AI innovation',
  'Automation frameworks',
];

/* ---- Workshops ----
   NOTE: gallery & video are filled from real WhatsApp media dropped into
   /public/images/workshops and /public/video. The page renders whatever is
   present, so add/remove entries here as the media library grows. */
export type WorkshopTrack = {
  title: string;
  icon: string; // lucide icon name
  accent: 'accent' | 'teal' | 'violet' | 'amber';
  blurb: string;
};

export type Speaker = {
  name: string;
  role: string;
  bio: string;
  focus: string[];
};

export type GalleryItem = { src: string; alt: string; span?: 'wide' | 'tall' };

export const workshops = {
  /* Headline proof — leads on reach & breadth, not venue count. */
  stats: [
    { value: studentsTrained, label: 'Students trained' },
    { value: technicalTracks, label: 'Technical tracks' },
    { value: sessionsDelivered, label: 'Sessions delivered' },
    { value: '100%', label: 'Hands-on, lab-first' },
  ],
  institutions: [
    'BMS Institute of Technology (BMSIT)',
    'Sai Vidya Institute of Technology (SVIT)',
  ],
  /* The 7 tracks the user named. These ARE the headline of the page. */
  tracks: [
    { title: 'Web Development', icon: 'globe', accent: 'accent', blurb: 'Modern full-stack — from responsive frontends to production APIs and deployment.' },
    { title: 'Agentic AI', icon: 'bot', accent: 'teal', blurb: 'Building autonomous agents, LLM tooling, and multi-agent systems on real data.' },
    { title: 'Cloud', icon: 'cloud', accent: 'accent', blurb: 'Cloud-native fundamentals — compute, storage, networking, and scaling apps that ship.' },
    { title: 'DevOps', icon: 'infinity', accent: 'violet', blurb: 'CI/CD pipelines, containers, and infrastructure-as-code the way industry runs it.' },
    { title: 'Ethical Hacking', icon: 'shield-alert', accent: 'amber', blurb: 'Offensive security foundations — recon, exploitation, and defending what you break.' },
    { title: 'Linux', icon: 'terminal', accent: 'teal', blurb: 'Command-line mastery, shell scripting, and the system skills every engineer needs.' },
    { title: 'Blockchain', icon: 'box', accent: 'violet', blurb: 'Smart contracts, decentralized apps, and the fundamentals behind Web3 systems.' },
  ] as WorkshopTrack[],
  speakers: [
    {
      name: 'Abhinav Gupta',
      role: 'Founder & CEO',
      bio: 'Engineer and founder of Earthling Aidtech — builds agentic-AI systems, EdTech platforms, and production software, and brings that same hands-on practice into the classroom.',
      focus: ['Agentic AI', 'Web Development', 'Cloud & DevOps'],
    },
    {
      name: 'Sai Kartik Ketha',
      role: 'Co-founder & CTO',
      bio: 'Leads technical sessions across security and systems — translating real engineering workflows into labs students can actually run and reuse.',
      focus: ['Ethical Hacking', 'Linux', 'Blockchain'],
    },
  ] as Speaker[],
  /* Real photos from our campus sessions (/public/images/workshops). */
  gallery: [
    { src: '/images/workshops/ws-5.jpg', alt: 'Instructors presenting "What is an LLM?" during an agentic AI workshop in a packed computer lab', span: 'tall' },
    { src: '/images/workshops/ws-1.jpg', alt: 'Students working through hands-on coding exercises at their workstations' },
    { src: '/images/workshops/ws-2.jpg', alt: 'An instructor walking the room while students follow along on their machines' },
    { src: '/images/workshops/ws-6.jpg', alt: 'A full lab of students following a live demo on the projector', span: 'tall' },
    { src: '/images/workshops/ws-7.jpg', alt: 'A workshop session in progress — instructor presenting to a full room', span: 'wide' },
    { src: '/images/workshops/ws-3.jpg', alt: 'Students coding along during a lab-first workshop session' },
    { src: '/images/workshops/ws-4.jpg', alt: 'A bright computer lab set up for a hands-on workshop' },
    { src: '/images/workshops/ws-8.jpg', alt: 'Mentors moving table to table while students build', span: 'wide' },
  ] as GalleryItem[],
  /* Highlight reel cut from real session footage (/public/video). */
  video: { src: '/video/workshop-reel.mp4', poster: '/video/workshop-reel-poster.jpg' } as null | { src: string; poster?: string },
} as const;

/* ---- Clients & collaborations (real names; notes only where known).
   Edited in the admin console, not here — see the CMS block at the top of this file.
   `logo` is a path inside the built site (the sync script downloads the bytes into
   public/images/clients/), so the marquee never hot-links the API for an image. ---- */
export type Client = { name: string; note?: string; logo?: string; url?: string };

export const clients: Client[] = (content.clients as ContentClient[])
  // Deactivating a client in the console hides it without losing the row (and its logo).
  .filter((c) => c.active)
  // `sort_order` is the operator's chosen order; `id` only breaks ties so the row never shuffles
  // between builds on equal values.
  .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
  .map((c) => ({
    name: c.name,
    // The JSON carries explicit nulls; the rest of the site checks for absence.
    note: c.note ?? undefined,
    logo: c.logo ?? undefined,
    url: c.url ?? undefined,
  }));

/* ---- Technology stack (real tools we ship with).
   Two marquee rows; icon = simple-icons name (astro-icon `simple-icons:<id>`). ---- */
export type TechItem = { name: string; icon: string };

export const techBuild: TechItem[] = [
  { name: 'React', icon: 'react' },
  { name: 'Next.js', icon: 'nextdotjs' },
  { name: 'Node.js', icon: 'nodedotjs' },
  { name: 'TypeScript', icon: 'typescript' },
  { name: 'Python', icon: 'python' },
  { name: 'Flutter', icon: 'flutter' },
  { name: 'React Native', icon: 'react' },
  { name: 'Express', icon: 'express' },
  { name: 'Astro', icon: 'astro' },
  { name: 'Tailwind CSS', icon: 'tailwindcss' },
  { name: 'Three.js', icon: 'threedotjs' },
];

export const techRun: TechItem[] = [
  { name: 'AWS', icon: 'amazonwebservices' },
  { name: 'Microsoft Azure', icon: 'microsoftazure' },
  { name: 'Vercel', icon: 'vercel' },
  { name: 'MongoDB', icon: 'mongodb' },
  { name: 'PostgreSQL', icon: 'postgresql' },
  { name: 'Docker', icon: 'docker' },
  { name: 'Nginx', icon: 'nginx' },
  { name: 'GitHub Actions', icon: 'githubactions' },
  { name: 'Raspberry Pi', icon: 'raspberrypi' },
  { name: 'Claude', icon: 'claude' },
  { name: 'OpenAI', icon: 'openai' },
  { name: 'Gemini', icon: 'googlegemini' },
  { name: 'Ollama', icon: 'ollama' },
  { name: 'n8n', icon: 'n8n' },
];

/* ---- Why us (every claim grounded in real work) ---- */
export const whyUs: { icon: string; title: string; body: string }[] = [
  { icon: 'layers', title: 'One team, many disciplines', body: 'AI, robotics, and software under one roof — not three separate vendors stitched together.' },
  { icon: 'graduation-cap', title: 'We know education', body: `${workshopsCount} workshops at BMSIT and SVIT, ${studentsTrainedProse} students trained, and Prepzer0 running in real classrooms.` },
  { icon: 'flask-conical', title: 'R&D in the open', body: 'From Vector-style robot eyes to multi-agent systems, we research tomorrow’s problems and ship the results.' },
  { icon: 'rocket', title: 'Built to ship', body: 'Prepzer0 is live. The info robot works. We measure ourselves in production, not slides.' },
  { icon: 'globe', title: 'Local, delivering globally', body: 'Based in Bengaluru, delivering for clients from India to Halde20 in Switzerland.' },
  { icon: 'shield', title: 'Responsible by default', body: 'Secure, scalable, ethical engineering — the unglamorous parts done right.' },
];

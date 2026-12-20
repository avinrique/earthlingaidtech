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

const studentsTrainedProse = setting('students_trained_prose', '1,700+');
const sessionsDelivered = setting('sessions_delivered', '15+');
const technicalTracks = setting('technical_tracks', '7');

export const site = {
  name: 'Earthling Aidtech',
  legalName: 'Earthling Aid Tech Private Limited',
  shortName: 'EarthlingAidTech',
  domain: 'earthlingaidtech.com',
  url: 'https://earthlingaidtech.com',
  tagline: 'Engineering Intelligence. Empowering Humans.',
  description:
    `Earthling Aidtech builds custom software, automation, AI agents, education platforms and hardware for businesses and colleges. Prepzer0 runs at SVIT and East Horizon School, and ${studentsTrainedProse} students have taken our workshops. Based in Bengaluru.`,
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
      'Decides what we build and runs client projects. Works on the AI and web side of Prepzer0 and our other products, and teaches the agentic AI, web and cloud workshops.',
  },
  {
    name: 'Sai Kartik Ketha',
    role: 'Co-founder & CTO',
    body:
      'Looks after architecture, systems and security, and builds across our software, automation and hardware. Teaches the ethical hacking, Linux and blockchain workshops.',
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

/* ---- Headline numbers (every number is real, from app.txt) ---- */
export const stats: { value: string; label: string }[] = [
  { value: studentsTrainedProse, label: 'students trained in our workshops' },
  { value: '10,000+', label: 'pages printed by PrintnFlow' },
  { value: '2', label: 'institutions running Prepzer0' },
  { value: '15+', label: 'clients' },
];

/* ---- Services ---- */
export type Service = {
  id: string;
  title: string;
  summary: string;
  points: string[];
  /** Photo of our own work in this area, where we have one. */
  image?: { src: string; alt: string; caption: string };
};

export const services: Service[] = [
  {
    id: 'software',
    title: 'Software & applications',
    summary:
      'Web apps, mobile apps and desktop tools, plus the CRM and ERP systems behind them. We mostly use React and Node on the web and Flutter on phones.',
    points: [
      'Web applications',
      'Mobile apps for iOS and Android',
      'Desktop applications and internal tools',
      'Custom ERP, CRM, APIs and dashboards',
    ],
  },
  {
    id: 'agentic-ai',
    title: 'AI agents & automation',
    summary:
      'Scripts and AI agents that take over repetitive work, such as sorting enquiries, filling reports and answering questions from your own documents.',
    points: [
      'Business process automation and scripting',
      'Single and multi-agent systems',
      'Search and answers over your own documents (RAG)',
      'Decision-support tools',
    ],
  },
  {
    id: 'edtech',
    title: 'Education technology',
    summary:
      'Exam, assessment and learning platforms for colleges and schools. Prepzer0 and Twiddle Labs are our own products in this area.',
    points: [
      'Secure online examinations',
      'AI-assisted monitoring and grading',
      'Interactive courseware and custom LMS',
      'Cloud or on-campus deployment, with reporting',
    ],
    image: {
      src: '/images/products/prepzer0/bgs-lab-3.jpg',
      alt: 'Students in a computer lab taking a Prepzer0 test, seated either side of yellow desk dividers',
      caption: 'A Prepzer0 placement test at BGS College of Engineering & Technology',
    },
  },
  {
    id: 'seo-geo',
    title: 'SEO & GEO',
    summary:
      'Technical search work so people can find you on Google, and generative engine optimisation (GEO) so AI assistants can find and cite you too.',
    points: [
      'Technical SEO audits, fixes and page speed',
      'Content structure based on what people search for',
      'Schema, metadata, sitemaps and indexing',
      'Visibility in AI search and answer engines',
    ],
  },
  {
    id: 'robotics',
    title: 'Robotics & hardware',
    summary:
      'Kiosks, robots and embedded systems. Our printing kiosk is installed at a Bengaluru college, and we have built a tablet-faced robot that answers visitors’ questions.',
    points: [
      'Kiosks and vending systems',
      'Robots and interactive machines',
      'Microcontroller and single-board computer systems',
      'Sensors and motor control',
    ],
    image: {
      src: '/images/products/printnflow/kiosk-scan.jpg',
      alt: 'A student scanning the QR code on the PrintnFlow kiosk screen with their phone',
      caption: 'The PrintnFlow kiosk at BMSIT&M',
    },
  },
];

/* ---- Products ---- */
export type ProductImage = { src: string; alt: string; width: number; height: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  kicker: string;
  /** Brand mark for light backgrounds (public path). */
  logo?: string;
  status: string;
  summary: string;
  description: string;
  features: { title: string; body: string }[];
  /** Institutions running it. */
  highlights?: string[];
  /** Live product URL, when one exists. */
  url?: string;
  /** Primary screenshot / hero shot. */
  image?: ProductImage;
  /** Photo used on listing cards instead of `image`, when a real-world shot says more. */
  cardImage?: { src: string; alt: string };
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
    kicker: 'Online exams and placement tests',
    status: 'Live at two institutions',
    summary:
      'Colleges and schools set, run and mark exams on Prepzer0. It watches for suspicious activity during the test and helps teachers with grading. SVIT and East Horizon School use it today.',
    description:
      'Prepzer0 is an examination, assessment and placement-testing platform for colleges, schools and organisations. It delivers the exam, monitors activity while candidates write it, helps with marking and produces the reports. Sai Vidya Institute of Technology and East Horizon School use it, and it ran a demo placement test at BGS College of Engineering & Technology (BGSCET).',
    features: [
      { title: 'Secure exams with monitoring', body: 'Candidate activity is monitored during the test, for semester exams as well as recruitment tests.' },
      { title: 'Help with grading', body: 'AI does a first pass and teachers stay in control of the marks. Scores and submission status update live.' },
      { title: 'Cloud or on campus', body: 'Run it from the cloud or on the institution’s own servers.' },
      { title: 'Your own rules', body: 'Set the scoring, build question banks and get detailed reports.' },
    ],
    highlights: ['Sai Vidya Institute of Technology (SVIT)', 'East Horizon School'],
    url: 'https://prepzer0.co.in',
    image: {
      src: '/images/products/prepzer0/dashboard.jpg',
      alt: 'Prepzer0 examiner dashboard listing exam candidates with scores, activity status and submission times',
      width: 1036,
      height: 720,
    },
    cardImage: {
      src: '/images/products/prepzer0/bgs-lab-1.jpg',
      alt: 'Students taking a Prepzer0 placement test in a computer lab at BGS College of Engineering & Technology',
    },
    gallery: [
      { src: '/images/products/prepzer0/site-home.jpg', alt: 'The prepzer0.co.in landing page', width: 1440, height: 760 },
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
    kicker: 'Interactive courses for colleges',
    logo: '/images/brands/twiddle-labs-mark-light.svg',
    image: {
      src: '/images/products/twiddle-labs/site-home.jpg',
      alt: 'The Twiddle Labs homepage: "Your module’s slides, rebuilt as things students can move", beside a live circuit scene from the Volta course',
      width: 1600,
      height: 801,
    },
    status: '15 of 18 courses live',
    url: 'https://www.twiddlelabs.com',
    summary:
      'We take the slides a college teaches from and rebuild them as small working models students can drag, type into and test. There are 18 courses and 291 scenes so far.',
    description:
      'Twiddle Labs turns the slides a college teaches a module from into an interactive course. Every idea becomes a small working model: the student drags, types or clicks, and the idea responds. It keeps the same syllabus, the same order and the same facts they are examined on. Faculty review every scene before students see it, and the course is just a link that opens in the browser. Alongside courses built from real college modules (Foundations of AI, 6th-semester Cyber Security, Software Engineering), there are our own courses across physics, chemistry, biology, calculus, algebra, electronics, networking, cloud, automata theory and programming.',
    features: [
      { title: 'Built from your module', body: 'Send the slides, the syllabus and the order you teach it in. We build it scene by scene in that order. Diagram-only slides are transcribed too, so nothing on the syllabus goes missing.' },
      { title: 'Every idea gets something to move', body: 'Each scene says plainly what the idea is, shows it working as an animation the student controls, gives a real example, then hands them something to try.' },
      { title: 'Reviewed before students see it', body: 'You get a link and go through every scene. Anything inaccurate or out of order is changed before it reaches the class.' },
      { title: 'Nothing to install', body: 'A course is a web link. It works in class on the projector and the night before an exam for revision.' },
    ],
  },
  {
    id: 'printflow',
    slug: 'printnflow',
    name: 'PrintnFlow',
    kicker: 'Self-service printing kiosk for colleges',
    logo: '/images/brands/printnflow-mark.png',
    status: 'Pilot running at BMSIT&M',
    url: 'https://printnflow.co.in',
    summary:
      'Students scan, upload a PDF and pay by UPI at a PrintnFlow campus kiosk. See the first installation at BMSIT&M in Bengaluru and request a demo for your college.',
    description:
      'Students scan the QR code, upload a PDF from their phone, choose their copies and pay by UPI. They can collect their pages at the kiosk in about a minute. Our first installation is on the ground floor of the Sir M. V. Block at BMSIT&M in Bengaluru. PrintnFlow has printed more than 10,000 pages to date.',
    features: [
      { title: 'Scan, upload, pay, collect', body: 'Scan the QR on the kiosk, choose the PDF on your phone, pick copies and print options, pay by UPI and collect. The screen guides every step, and documents are released only at the kiosk for the student who sent them.' },
      { title: 'You can see what it is doing', body: 'Progress is shown page by page, and paper-out or a jam appears on screen immediately. Every order is recorded, with usage and uptime visible to the administration.' },
      { title: 'Runs on its own', body: 'A colour laser printer that prints up to 1,000 pages at one refill, at a running cost of about 45–60 paise a page. The college owns the kiosk, sets its own per-page rates and keeps the printing revenue.' },
      { title: 'Start with one location', body: 'Colleges can start with one kiosk at a busy spot, review real usage and feedback, then extend to more blocks, the library and hostels on one platform.' },
    ],
    highlights: ['BMS Institute of Technology & Management (BMSIT&M)'],
    image: {
      src: '/images/products/printnflow/kiosk-students.jpg',
      alt: 'Four students next to the PrintnFlow kiosk at BMSIT&M, one holding a freshly printed document',
      width: 820,
      height: 606,
    },
    cardImage: {
      src: '/images/products/printnflow/kiosk-scan.jpg',
      alt: 'A student scanning the QR code on the PrintnFlow kiosk screen with their phone',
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
    kicker: 'Event reports and newsletters',
    status: 'In use at our own workshops',
    summary:
      'Turns event details into a first draft of a report or newsletter in minutes. We built it to write up our own workshops.',
    description:
      'A writing tool for colleges and departments. Give it the details of a workshop, seminar or conference and it produces a first draft of the report or newsletter for someone to check and edit.',
    features: [
      { title: 'Made for departments', body: 'Set up for the reports and newsletters colleges and academic departments have to produce.' },
      { title: 'Ready after the event', body: 'Draft a write-up of a workshop, conference or seminar in minutes.' },
      { title: 'Same format every time', body: 'Drafts follow one structure, so there is less to fix by hand.' },
      { title: 'Short or long', body: 'It writes full-length articles as well as newsletters.' },
    ],
  },
  {
    id: 'ai-robot',
    slug: 'ai-robot',
    name: 'Information Robot',
    kicker: 'A robot that answers visitors’ questions',
    status: 'Working prototype',
    summary:
      'A tablet-faced robot with animated eyes that answers questions about your institution.',
    description:
      'A physical robot for reception desks, campuses, offices and exhibitions. It answers visitors’ questions about the organisation.',
    features: [
      { title: 'Expressive face', body: 'The face is a tablet with animated eyes, in the style of the Vector robot.' },
      { title: 'A moving head', body: 'The head turns from side to side during a conversation.' },
      { title: 'Conversation', body: 'A large language model handles the questions and answers.' },
      { title: 'What it knows', body: 'Services, departments, events and general information about the organisation.' },
    ],
  },
  {
    id: 'aniview',
    slug: 'aniview',
    name: 'AniView',
    kicker: 'Streaming and community platform',
    status: 'Live · Lab project',
    summary:
      'A live streaming site with automatic failover between sources, a virtual currency and 3D collectible characters.',
    description:
      'AniView is a side project we use to test ideas with real users. It pulls from nine data providers and switches automatically when one fails. It also has a virtual currency, collectible characters as interactive 3D models, achievements, daily quizzes, user reels and per-episode chat. Every release goes through smoke tests and rolls back automatically if they fail.',
    features: [
      { title: 'Multi-source failover engine', body: 'Nine upstream providers with health tracking, cooldowns, and cross-provider matching. The player moves to the next source when one fails.' },
      { title: 'Virtual currency and 3D collectibles', body: 'A virtual-currency loop with daily rewards and streaks, plus 26 collectible characters rendered as interactive 3D models in the browser.' },
      { title: 'Community layer', body: 'User reels with moderation, per-episode discussions, ratings, achievements, and a daily quiz that pays out coins.' },
      { title: 'Operations', body: 'Automated deploys with smoke tests and rollback, real-time analytics and an admin dashboard, running on AWS.' },
    ],
    url: 'https://aniview.online',
    lowKey: true,
  },
];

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

/* ---- How a project runs ---- */
export const approach: { title: string; body: string }[] = [
  { title: 'We come and look', body: 'We sit with the people who do the work and find out where the time goes. Sometimes the fix is smaller than the one you asked for.' },
  { title: 'We build a first version', body: 'You get something you can use in weeks, and we change it based on what your team says.' },
  { title: 'We put it live', body: 'In the cloud or on your own servers. Then we watch how it behaves with real users.' },
  { title: 'We keep working on it', body: 'We fix what breaks and add what turns out to be missing.' },
];

/* ---- Workshops ----
   NOTE: gallery & video are filled from real WhatsApp media dropped into
   /public/images/workshops and /public/video. The page renders whatever is
   present, so add/remove entries here as the media library grows. */
export type WorkshopTrack = {
  title: string;
  blurb: string;
};

export type Speaker = {
  name: string;
  role: string;
  bio: string;
  focus: string[];
};

export type GalleryItem = { src: string; alt: string; span?: 'tall' };

/** The most recent session, shown as a single card near the top of the Workshops page. */
export type LatestWorkshop = {
  title: string;
  where: string;
  when: string;
  body: string;
  topics: string[];
};

export const workshops = {
  /* Headline proof — leads on reach & breadth, not venue count. */
  stats: [
    { value: studentsTrainedProse, label: 'Students trained' },
    { value: technicalTracks, label: 'Topics' },
    { value: sessionsDelivered, label: 'Sessions delivered' },
  ],
  institutions: [
    'BMS Institute of Technology (BMSIT)',
    'Sai Vidya Institute of Technology (SVIT)',
  ],
  /* Most recent session. Replace this when the next one runs; set to null to hide the card. */
  latest: {
    title: 'Agentic AI at SVIT',
    where: 'Sai Vidya Institute of Technology, Bengaluru',
    when: 'December 2026',
    body: 'Our most recent session was a hands-on agentic AI workshop at Sai Vidya Institute of Technology. Students started with how a large language model actually works, learned to prompt it well, called it from their own Python code, and worked up to agents that use tools.',
    topics: ['How LLMs work', 'Prompting', 'API calls in Python', 'Agents & tools'],
  } as LatestWorkshop | null,
  tracks: [
    { title: 'Web Development', blurb: 'Build a front end and an API, then deploy both.' },
    { title: 'Agentic AI', blurb: 'How language models work, calling them from code, and building agents that use tools.' },
    { title: 'Cloud', blurb: 'Compute, storage, networking and scaling an app.' },
    { title: 'DevOps', blurb: 'CI/CD pipelines, containers and infrastructure as code.' },
    { title: 'Ethical Hacking', blurb: 'Recon, exploitation, and defending what you just broke.' },
    { title: 'Linux', blurb: 'The command line, shell scripting and system administration basics.' },
    { title: 'Blockchain', blurb: 'Smart contracts and decentralised apps.' },
  ] as WorkshopTrack[],
  speakers: [
    {
      name: 'Abhinav Gupta',
      role: 'Founder & CEO',
      bio: 'Founder of Earthling Aidtech. Builds AI agents, education platforms and client software the rest of the week.',
      focus: ['Agentic AI', 'Web Development', 'Cloud & DevOps'],
    },
    {
      name: 'Sai Kartik Ketha',
      role: 'Co-founder & CTO',
      bio: 'Runs the security and systems sessions, with labs students can take home and run again.',
      focus: ['Ethical Hacking', 'Linux', 'Blockchain'],
    },
  ] as Speaker[],
  /* Real photos from our campus sessions (/public/images/workshops). */
  /* Order matters: portrait, two landscape, portrait, two landscape fills the grid with no gaps. */
  gallery: [
    { src: '/images/workshops/ws-5.jpg', alt: 'Instructors presenting "What is an LLM?" during an agentic AI workshop in a packed computer lab', span: 'tall' },
    { src: '/images/workshops/ws-1.jpg', alt: 'Students working through hands-on coding exercises at their workstations' },
    { src: '/images/workshops/ws-2.jpg', alt: 'An instructor walking the room while students follow along on their machines' },
    { src: '/images/workshops/ws-6.jpg', alt: 'A full lab of students following a live demo on the projector', span: 'tall' },
    { src: '/images/workshops/ws-7.jpg', alt: 'An instructor presenting to a full room during a workshop' },
    { src: '/images/workshops/ws-8.jpg', alt: 'Mentors moving table to table while students build' },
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

/* ---- Tools we use most ---- */
export const tools: { label: string; items: string[] }[] = [
  { label: 'Web and mobile', items: ['React', 'Next.js', 'Node.js', 'Express', 'TypeScript', 'Astro', 'Three.js', 'Flutter', 'React Native'] },
  { label: 'Data and hosting', items: ['PostgreSQL', 'MongoDB', 'AWS', 'Microsoft Azure', 'Vercel', 'Docker', 'Nginx', 'GitHub Actions'] },
  { label: 'AI and automation', items: ['Python', 'Claude', 'OpenAI', 'Gemini', 'Ollama', 'n8n'] },
  { label: 'Hardware', items: ['Raspberry Pi'] },
];

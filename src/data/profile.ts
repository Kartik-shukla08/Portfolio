import type { ImageMetadata } from "astro";
import type { PixelStackIconId } from "./pixelStackIcons";
import oneclickCrmImg from "../assets/oneclick-crm.jpg";
import mindscribeUiImg from "../assets/mindscribe-ui.jpg";
import focusflowUiImg from "../assets/focusflow-ui.jpg";

export interface FeaturedWorkItem {
  index: number;
  num: string;
  title: string;
  year: string;
  tag: string;
  href: string;
  repoUrl?: string;
  confidential?: boolean;
  image: ImageMetadata;
  mobileImageAlt: string;
  stageImageAlt: string;
  stageAriaLabel: string;
  mobileSummary: string;
  idleSummary: string;
  idleCta: string;
  detailPosition: "bottom" | "split" | "top";
  detailCopy: string;
  detailCopySecondary?: string;
  detailStack: string;
  detailCta: string;
}

export interface CompactBuild {
  name: string;
  href?: string;
  summary: string;
  stack: string;
}

export interface ExperienceItem {
  period: string;
  organization: string;
  roleMeta: string;
  description: string;
  current?: boolean;
  link?: {
    href: string;
    label: string;
  };
}

export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  score: string;
  details?: string;
}

export interface CoreStackItem {
  id: PixelStackIconId;
  name: string;
  proof: string;
}

export interface StackLedgerRow {
  id: string;
  category: string;
  coreIcons: PixelStackIconId[];
  items: string[];
}

export const PROFILE = {
  name: "Kartik Shukla",
  greeting: "Hi, I’m Kartik.",
  siteDescription:
    "Kartik Shukla — Product Engineer (AI & Full-Stack) building real-time voice AI, fast full-stack products, and resilient backend infrastructure.",
  locationLine: "Mumbai, India",
  email: "kartiksshukla04@gmail.com",
  resumeUrl: "/Kartik_Shukla_Resume.pdf",
  githubUrl: "https://github.com/Kartik-shukla08",
  linkedinUrl: "https://linkedin.com/in/kartiksshukla04",
  heroLead:
    "I build full-stack products and real-time AI systems, currently **OneClick CRM** and **Eve** at **Markee Media**.",
  heroBody:
    "Drawn to low-latency pipelines, AI apps that actually feel fast, and backends built for messy, real-world traffic.",
  toolsLead:
    "**TypeScript & Python** (Next.js, React, FastAPI, Django) · PostgreSQL/Supabase, SQLite, Docker, AWS (EC2, S3) · WebSockets, WebRTC, Twilio Media Streams, S2S Voice AI, WebLLM/WebGPU, Web Crypto.",
  colophon:
    "Kartik Shukla · Static Astro & MDX, vanilla CSS, zero runtime bloat. No cards, no tracking.",
} as const;

export const FEATURED_WORK: FeaturedWorkItem[] = [
  {
    index: 0,
    num: "01",
    title: "OneClick CRM & Eve",
    year: "2026",
    tag: "Voice AI · Twilio · Grok S2S",
    href: "/writing/voice-ai-latency",
    confidential: true,
    image: oneclickCrmImg,
    mobileImageAlt: "OneClick CRM shared inbox preview",
    stageImageAlt:
      "OneClick CRM shared Twilio inbox preview with phone numbers blurred",
    stageAriaLabel: "Open OneClick CRM and Eve interactive essay",
    mobileSummary:
      "Shared Twilio SMS/MMS & WebRTC inbox paired with Eve, a sub-400 ms Speech-to-Speech voice agent handling live CRM tool calls and warm transfers.",
    idleSummary:
      "Shared Twilio SMS/MMS & WebRTC inbox paired with **Eve**, an autonomous sub-400 ms Speech-to-Speech voice agent handling live CRM tool calls, barge-in flushes, and zero-drop warm transfers.",
    idleCta: "Interactive voice pipeline",
    detailPosition: "bottom",
    detailCopy:
      "Built at **Markee Media**. Streams raw 8 kHz audio over bidirectional WebSockets (`Twilio Media Streams ↔ xAI Grok S2S`) so callers get natural sub-400 ms responses, live Supabase/Oscar AI tool execution, and seamless warm transfers into OneClick CRM.",
    detailStack: "Twilio Streams · Grok S2S · WebRTC",
    detailCta: "Voice pipeline →",
  },
  {
    index: 1,
    num: "02",
    title: "MindScribe",
    year: "2026",
    tag: "Local 3B WebLLM · AES-GCM",
    href: "/writing/local-first-webgpu",
    repoUrl: "https://github.com/ErDashrath/MindScribe",
    image: mindscribeUiImg,
    mobileImageAlt: "MindScribe local-first workspace preview",
    stageImageAlt: "MindScribe local-first journaling screen preview",
    stageAriaLabel: "Open MindScribe local-first WebGPU essay",
    mobileSummary:
      "Privacy-first journaling companion running quantized 3B+ LLMs directly on WebGPU with offline Whisper/Piper voice and AES-GCM encrypted IndexedDB.",
    idleSummary:
      "Privacy-first mental-health journaling companion running quantized **3B+** LLMs directly on WebGPU, paired with offline Whisper/Piper voice and `AES-GCM` encrypted IndexedDB storage.",
    idleCta: "Try live Web Crypto note",
    detailPosition: "split",
    detailCopy:
      "**MindScribe** keeps sensitive journal entries completely off third-party servers by running quantized **3B+** LLMs locally on WebGPU with offline Whisper & Piper WASM voice.",
    detailCopySecondary:
      "Every note encrypts client-side via `window.crypto.subtle` (`AES-GCM-256`) before touching IndexedDB.",
    detailStack: "WebLLM · WebGPU · AES-GCM",
    detailCta: "Web Crypto note →",
  },
  {
    index: 2,
    num: "03",
    title: "FocusFlow",
    year: "2025",
    tag: "Vercel Edge · Node Failover",
    href: "/writing/edge-audio-failover",
    repoUrl: "https://github.com/Kartik-shukla08/focusflow",
    image: focusflowUiImg,
    mobileImageAlt: "FocusFlow focus timer and ambient player preview",
    stageImageAlt: "FocusFlow focus timer and ambient audio player preview",
    stageAriaLabel: "Open FocusFlow edge audio failover essay",
    mobileSummary:
      "Serverless audio streaming engine on Vercel Edge Proxies routing traffic across rotating Invidious instances with automatic failover and Zustand isolation.",
    idleSummary:
      "Serverless audio streaming engine on Vercel Edge Proxies routing traffic across rotating Invidious instances with automatic node failover and playback state cleanly isolated in Zustand.",
    idleCta: "Play with failover simulator",
    detailPosition: "top",
    detailCopy:
      "**FocusFlow** pairs a calm focus timer with a serverless audio engine. Vercel Edge Proxies route streams across rotating Invidious nodes, failing over around `429` rate limits and CORS blocks while Zustand keeps playback steady.",
    detailStack: "Vercel Edge · Invidious · Zustand",
    detailCta: "Failover simulator →",
  },
];

export const COMPACT_BUILDS: CompactBuild[] = [
  {
    name: "AETHER",
    href: "https://github.com/Kartik-shukla08/AETHER",
    summary:
      "Dockerized LLM logging & telemetry monorepo with Redis/BullMQ queues and live WebSockets.",
    stack: "Next.js · Fastify · Redis · Postgres",
  },
  {
    name: "PayGuardAI",
    href: "https://github.com/Kartik-shukla08/PayGuardAI",
    summary:
      "Imbalanced UPI fraud classifier pairing XGBoost with GAN data augmentation.",
    stack: "Python · XGBoost · Scikit-learn",
  },
  {
    name: "Gita-RAG",
    href: "https://github.com/Kartik-shukla08/Gita-RAG",
    summary: "Citation-aware semantic QA over the Bhagavad Gita (web + CLI).",
    stack: "Gemini 2.0 · FAISS · Flask",
  },
  {
    name: "Analytica",
    summary: "NL-to-SQL BI assistant over 100K+ business records.",
    stack: "FastAPI · Gemini · FAISS",
  },
];

export const EXPERIENCE: ExperienceItem[] = [
  {
    period: "May\u00A02026 — now",
    organization: "Markee Media",
    roleMeta: "Product Engineer (AI & Full-Stack) · Remote",
    current: true,
    description:
      "Built OneClick CRM (Twilio SMS/MMS, WebRTC) and Eve (bidirectional Twilio ↔ Grok S2S voice agent with CRM tool calling, warm transfers, and Supabase/Oscar\u00A0AI webhooks).",
    link: {
      href: "/writing/voice-ai-latency",
      label: "Deep dive",
    },
  },
  {
    period: "Jun — Aug\u00A02025",
    organization: "Robokwik",
    roleMeta: "Software Engineering Intern · Remote",
    description:
      "Shipped 10+\u00A0Python/Django REST APIs, cut payment workflow latency by\u00A0**20%**, wired Razorpay webhooks, and deployed on AWS\u00A0EC2 &\u00A0S3.",
    link: {
      href: "/writing/idempotent-webhooks",
      label: "Webhook trace",
    },
  },
  {
    period: "Mar — May\u00A02025",
    organization: "HaforTech",
    roleMeta: "Machine Learning Intern · Remote",
    description:
      "Trained Python ML pipelines (`scikit-learn`, `TensorFlow`) hitting **85%+**\u00A0accuracy and wired model outputs into internal business dashboards.",
  },
];

export const EDUCATION: EducationItem[] = [
  {
    period: "2022 — 2026",
    degree: "B.E. in Computer Engineering",
    institution: "TERNA Engineering College, Nerul (Mumbai University)",
    score: "8.6\u00A0CGPA",
    details:
      "Coursework across Operating Systems, Computer Networks, DBMS, Data Structures & Algorithms, and Cloud Computing.",
  },
  {
    period: "2020 — 2022",
    degree: "Higher Secondary Certificate (HSC, 12th)",
    institution: "CHM College",
    score: "82%",
  },
  {
    period: "2020",
    degree: "Secondary School Certificate (SSC, 10th)",
    institution: "Petoxford High School",
    score: "92%",
  },
];

export const CORE_STACK: CoreStackItem[] = [
  { id: "python", name: "Python", proof: "Robokwik · PayGuardAI · Gita-RAG" },
  { id: "typescript", name: "TypeScript", proof: "OneClick CRM · MindScribe · AETHER" },
  { id: "react", name: "React", proof: "MindScribe · FocusFlow · OneClick" },
  { id: "nextjs", name: "Next.js", proof: "OneClick CRM · AETHER" },
  { id: "nodejs", name: "Node.js", proof: "OneClick CRM · Eve · AETHER" },
  { id: "fastapi", name: "FastAPI", proof: "Analytica · ML inference APIs" },
  { id: "postgresql", name: "PostgreSQL", proof: "AETHER · Supabase" },
  { id: "redis", name: "Redis", proof: "AETHER · BullMQ retry queues" },
  { id: "docker", name: "Docker", proof: "AETHER multi-service stack" },
  { id: "aws", name: "AWS", proof: "Robokwik · EC2 & S3" },
];

export const STACK_LEDGER: StackLedgerRow[] = [
  {
    id: "languages",
    category: "Languages",
    coreIcons: ["python", "typescript"],
    items: ["Python", "TypeScript", "JavaScript", "SQL", "C"],
  },
  {
    id: "frontend",
    category: "Frontend",
    coreIcons: ["typescript", "react", "nextjs"],
    items: [
      "React",
      "Next.js",
      "Astro",
      "Tailwind CSS",
      "Zustand",
      "WebRTC",
      "WebGPU",
      "Web Crypto API",
    ],
  },
  {
    id: "backend",
    category: "Backend",
    coreIcons: ["python", "nodejs", "fastapi"],
    items: [
      "Node.js",
      "Fastify",
      "FastAPI",
      "Django",
      "Flask",
      "Twilio APIs (Media Streams, Voice, SMS)",
      "WebSockets",
      "SSE",
      "Webhooks",
      "REST APIs",
    ],
  },
  {
    id: "ai-genai",
    category: "AI / GenAI",
    coreIcons: ["python", "fastapi"],
    items: [
      "Voice AI Agents (Realtime S2S, Grok)",
      "Function Calling / Tool Use",
      "LangChain",
      "RAG",
      "FAISS",
      "Gemini API",
      "WebLLM",
      "Whisper",
      "ElevenLabs",
    ],
  },
  {
    id: "data-queues",
    category: "Data & Queues",
    coreIcons: ["postgresql", "redis"],
    items: [
      "PostgreSQL",
      "Redis",
      "BullMQ",
      "Supabase",
      "Prisma",
      "SQLite",
      "MongoDB",
    ],
  },
  {
    id: "cloud-devops",
    category: "Cloud & DevOps",
    coreIcons: ["docker", "aws"],
    items: [
      "Docker",
      "Docker Compose",
      "AWS (EC2, S3)",
      "Git",
      "GitHub",
      "Railway",
      "Vercel",
      "Firebase",
    ],
  },
];

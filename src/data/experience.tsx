import type { ReactNode } from 'react';
import { Trophy } from 'lucide-react';

export interface Role {
  company: string;
  role: string;
  period: string;
  metrics: { value: ReactNode; label: string }[];
  highlights: string[];
  technologies: string[];
  current: boolean;
  /** the company's own logo file, untouched, on the plate it was drawn for; `show: false` leaves only the name */
  logo: { src: string; alt: string; width: number; height: number; plate: 'dark' | 'light'; show: boolean };
}

export const experiences: Role[] = [
  {
    company: "AMAZON",
    logo: { src: '/images/logos/amazon.svg', alt: 'Amazon logo', width: 136, height: 45, plate: 'dark', show: true },
    role: "Software Dev Engineer",
    period: "Nov 2026 – Present",
    metrics: [
      { value: "Kotlin", label: "Android Apps" },
      { value: "Swift", label: "iOS Apps" },
    ],
    highlights: [
      "Develop software for the Blink mobile apps, working across both the Android app in Kotlin and the iOS app in Swift to build and maintain customer-facing functionality.",
      "Take changes through the full development lifecycle, from technical design and implementation to code review, automated testing, and release.",
      "Collaborate with engineers, designers, and product partners to turn requirements into reliable app experiences that feel natural on each platform.",
      "Investigate and fix defects, look after app stability and responsiveness, and keep the codebase maintainable through refactoring and clear documentation.",
    ],
    technologies: ["Kotlin", "Swift", "Android", "iOS", "Mobile Development", "Code Review"],
    current: true,
  },
  {
    company: "UPLANE",
    logo: { src: '/images/logos/uplane.svg', alt: 'Uplane logo', width: 146, height: 36, plate: 'dark', show: true },
    role: "Full Stack Engineer",
    period: "Jan 2026 – Aug 2026",
    metrics: [
      { value: "60%", label: "Memory Reduced" },
      { value: "40%", label: "ROAS Improved" },
      { value: "10K+", label: "Ads Served" },
    ],
    highlights: [
      "Built full-stack asset management and campaign workflow system using TypeScript, Vue/Nuxt, and Express, reducing campaign setup time for users.",
      "Orchestrated AI-driven ad and landing page generation pipelines powering Uplane's core automation platform, building multi-step LangGraph workflows with Inngest, enabling 30-40% ROAS improvement.",
      "Architected scalable media infrastructure for high-volume creative generation using Cloudflare R2 and CDN-backed delivery, reducing memory overhead by 60%, serving 10K+ generated ads.",
      "Designed cross-workspace campaign portability system reducing manual setup effort by 70% and unblocking multi-tenant scaling.",
    ],
    technologies: ["TypeScript", "Vue/Nuxt", "Express", "LangGraph", "Cloudflare R2", "Inngest"],
    current: false,
  },
  {
    company: "MINEDCO",
    logo: { src: '/images/logos/minedco-light-bg.png', alt: 'Minedco logo', width: 143, height: 42, plate: 'light', show: true },
    role: "AI Software Engineer Intern",
    period: "Jun 2025 – Sep 2025",
    metrics: [
      { value: "35%", label: "Login Failures ↓" },
      { value: "400+", label: "Test Sessions" },
      { value: "50%", label: "Deploy Cycles ↓" },
    ],
    highlights: [
      "Owned the design and delivery of the React.js/Next.js frontend for the LiveOn MVP, implementing TailwindCSS to improve responsiveness by 40%.",
      "Integrated secure authentication flows with Google OAuth (JWT), reducing login failures by 35% and streamlining sign-in for 250+ test users.",
      "Partnered with product lead and AI/ML engineers to accelerate MVP launch using OpenAI APIs and LangChain, setting up CI/CD pipelines with GitHub Actions that cut deployment cycles in half.",
      "Mentored 2 junior interns leading to 400+ successful test sessions and zero critical defects at MVP launch.",
    ],
    technologies: ["React", "Next.js", "OpenAI API", "LangChain", "Google OAuth", "GitHub Actions"],
    current: false,
  },
  {
    company: "BOEING",
    logo: { src: '/images/logos/boeing.svg', alt: 'Boeing logo', width: 144, height: 33, plate: 'dark', show: true },
    role: "Software Developer",
    period: "Aug 2023 – Aug 2024",
    metrics: [
      { value: "3K+", label: "Daily Users" },
      { value: "25%", label: "Accuracy Boost" },
      { value: <Trophy size={28} aria-label="Award" />, label: "Top Talent Award" },
    ],
    highlights: [
      "Led full-stack development of the Critical Parts Tracking System (CPTS), architecting Spring Boot microservices and an Angular UI used daily by 3,000+ global operators, boosting reporting accuracy by 25%.",
      "Coordinated a 5-member team through sprints, performed end-to-end testing that cut defects by 30% and shortened reporting cycles by 2 days per week.",
      "Optimized the Wireless Business Management System (WBMS) used by 8,000+ engineers with React-based enhancements, introducing live data synchronization that lowered latency by 15%.",
      "Honored with Boeing's 'Top Talent Award' for Junior Engineers in Q1 2024 among 16 teams in the BDS Sector.",
    ],
    technologies: ["Spring Boot", "Angular", "React", "Microservices", "Agile", "Testing"],
    current: false,
  },
  {
    company: "BLOCMATRIX IT SOLUTIONS",
    logo: { src: '/images/logos/blocmatrix.png', alt: 'Blocmatrix logo', width: 58, height: 66, plate: 'light', show: true },
    role: "Software Developer Intern",
    period: "Feb 2023 – Jun 2023",
    metrics: [
      { value: "5K+", label: "Files Stored" },
      { value: "30%", label: "Coverage Raised" },
      { value: "30K+", label: "Users Served" },
    ],
    highlights: [
      "Deployed a distributed storage system using AWS Lambda and DynamoDB, enabling reliable storage and retrieval of over 5,000 files across distributed nodes.",
      "Introduced automated Python testing frameworks with property-based testing, raising code coverage by 30% and mitigating critical edge-case failures.",
      "Owned a core API feature with end-to-end lifecycle for client Tinker Labs (30k+ users), ensuring production-ready storage and retrieval functionality.",
    ],
    technologies: ["AWS Lambda", "DynamoDB", "Python", "RESTful APIs", "Property-based Testing"],
    current: false,
  },
];

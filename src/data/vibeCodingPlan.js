export const COURSE_OVERVIEW = [
  ["Course duration", "7 live sessions"],
  ["Session duration", "90 minutes each"],
  ["Total duration", "10.5 hours live"],
  ["Mode", "Live online (Sat 6–7:30 PM & Sun 2–3:30 PM IST)"],
  ["Course fee", "₹4,199 (Limited Time Offer — was ₹7,999, excl. 18% GST)"],
  ["Prerequisites", "Basic computer knowledge (no coding required)"],
  ["Teaching methodology", "20% concepts + 80% practical"],
  ["AI coding platform", "Google Antigravity"],
  ["Web stack", "React.js + Tailwind CSS"],
  ["Backend & database", "Supabase"],
  ["Version control & deploy", "Git, GitHub & Vercel"],
  ["Mobile bonus", "Flutter (introductory prototype)"],
  ["Extra software cost", "₹0 (free tiers)"],
];

export const COURSE_SCHEDULE = [
  {
    day: 1,
    date: "17 Jan (Sun)",
    title: "Introduction to Vibe Coding & Environment Setup",
    outcome: "First AI-generated website",
    objective:
      "Understand how software development works, introduce AI-assisted development, set up tools, and build your first website.",
    breakdown: [
      ["00–05 min", "Welcome and instructor introduction (8+ yrs industry & AI workflow)", "5 min"],
      ["05–15 min", "What is Vibe Coding? LLMs, AI coding agents & traditional vs AI coding", "10 min"],
      ["15–25 min", "Live demo: College Event Registration Website (TECHNOVA 2027) + iterative prompts", "10 min"],
      ["25–35 min", "How apps work: Frontend, Backend, Database, API, Hosting, Git & GitHub", "10 min"],
      ["35–45 min", "Intro to AI tools: Google Antigravity, Gemini, Supabase, Vercel & Flutter", "10 min"],
      ["45–65 min", "Software setup: Chrome, Git, Node.js LTS, Google Antigravity & workspace", "20 min"],
      ["65–80 min", "Hands-on Project 1: Personal Digital Business Card (HTML, CSS, JS)", "15 min"],
      ["80–85 min", "Modify theme, add dark/light mode & refine using prompts", "5 min"],
      ["85–90 min", "Day 1 Assignment & Q&A", "5 min"],
    ],
    topics: [
      "Traditional Coding vs Vibe Coding comparison",
      "Live Demo: TECHNOVA 2027 Symposium website built iteratively",
      "Application Architecture: User → React Frontend → API/Backend → Supabase DB",
      "Antigravity workspace, file explorer, AI agent, terminal & browser preview",
    ],
    project: "Personal Digital Business Card (Profile, Skills, Links, Dark/Light mode)",
    assignment:
      "Add education details, 3 project cards, resume download button, social links, custom theme & 1 extra feature.",
  },
  {
    day: 2,
    date: "23 Jan (Sat)",
    title: "Prompt Engineering & UI Development",
    outcome: "Personal portfolio website",
    objective:
      "Master structured prompting, plan with PRDs, and build modern responsive UIs using React.js and Tailwind CSS.",
    topics: [
      "7-Element Prompt Framework: Role, Objective, Context, Requirements, Tech, Constraints, Expected Output",
      "Zero-shot & few-shot prompting, context engineering & PRD writing",
      "Breaking large applications into smaller iterative tasks",
      "Introduction to React.js, Tailwind CSS, components, pages & navigation",
      "Responsive design & generating UI from reference screenshots",
    ],
    project: "Professional Portfolio Website using React.js + Tailwind CSS",
    assignment: "Recreate a selected website layout with your own original content and branding.",
  },
  {
    day: 3,
    date: "24 Jan (Sun)",
    title: "Building Interactive Web Applications",
    outcome: "Functional Smart Expense Tracker (Frontend)",
    objective:
      "Build interactive React applications with state management, forms, charts, filtering, and CRUD operations.",
    topics: [
      "React project structure, components, props & state management",
      "Buttons, event handling, forms, input fields & validation",
      "Conditional rendering, search, filter & sorting",
      "Local storage & full CRUD operations",
      "Dashboard design & expense charts",
    ],
    project: "Capstone Begins: Smart Expense Tracker (Income, Expenses, Categories, Charts)",
    assignment: "Add monthly budget limits and overspending alerts.",
  },
  {
    day: 4,
    date: "30 Jan (Sat)",
    title: "Backend & Database Integration",
    outcome: "Database-connected Expense Tracker",
    objective:
      "Connect React applications to a live Supabase PostgreSQL database with structured tables and persistent CRUD.",
    topics: [
      "Backend concepts, SQL & relational database fundamentals",
      "Supabase project setup: tables, rows, columns, primary & foreign keys",
      "Database schema: profiles, transactions, categories, budgets",
      "Connecting React with Supabase & managing environment variables",
      "Database access policies & persistent CRUD operations",
    ],
    project: "Upgrade Smart Expense Tracker with live Supabase database persistence",
    assignment: "Store and retrieve live transactions from Supabase.",
  },
  {
    day: 5,
    date: "31 Jan (Sun)",
    title: "Authentication & Full-Stack Development",
    outcome: "Multi-user Full-Stack Application",
    objective:
      "Implement secure user registration, login, protected routes, and Row-Level Security for multi-user isolation.",
    topics: [
      "Authentication vs authorization",
      "User registration, login, logout & password reset flows",
      "Session management, protected routes & personalized dashboards",
      "Row-Level Security (RLS) & protecting API credentials",
      "Handling loading and error states cleanly",
    ],
    project: "Complete Multi-User Expense Tracker with verified per-user data isolation",
    assignment: "Add profile editing and CSV export functionality.",
  },
  {
    day: 6,
    date: "6 Feb (Sat)",
    title: "Debugging, GitHub & Deployment",
    outcome: "Live public website URL",
    objective:
      "Debug errors systematically with AI, manage code with Git & GitHub, and deploy your full-stack app live on Vercel.",
    topics: [
      "AI-assisted debugging: Browser DevTools, console, network, dependency & build errors",
      "Git & GitHub: repo creation, init, commit, push, branches, .gitignore & README",
      "Production build & connecting GitHub with Vercel",
      "Configuring production environment variables & updating live deployments",
      "Custom domain intro & mobile device testing",
    ],
    project: "Deploy Smart Expense Tracker to Vercel with a live shareable URL",
    assignment: "Test your live URL on mobile and share your GitHub repo + live link.",
  },
  {
    day: 7,
    date: "7 Feb (Sun)",
    title: "Flutter Introduction & Project Showcase",
    outcome: "First mobile app prototype + Showcase",
    objective:
      "Explore cross-platform mobile development with Flutter, build a mobile prototype, and showcase student projects.",
    breakdown: [
      ["00–10 min", "Web vs Mobile apps, Flutter & Dart introduction", "10 min"],
      ["10–20 min", "Flutter environment verification & project structure", "10 min"],
      ["20–50 min", "AI-assisted mobile app build: Mobile Expense Tracker Prototype", "30 min"],
      ["50–65 min", "Running on Android & APK generation demonstration", "15 min"],
      ["65–80 min", "Student Project Showcase", "15 min"],
      ["80–90 min", "Career guidance, freelancing roadmap & Q&A", "10 min"],
    ],
    topics: [
      "Flutter widgets, screens, bottom navigation & mobile UI generation",
      "Intro to connecting Flutter with Supabase",
      "Running on Android & APK build demonstration",
      "Live Student Project Showcase & Career Guidance",
    ],
    project: "Mobile Expense Tracker Prototype (Dashboard, Add Expense, History, Bottom Nav)",
    assignment: "Finalize your portfolio & showcase links for your SkillOnGo Certificate.",
  },
];

export const PROJECTS_LIST = [
  { name: "Digital Business Card", tech: "HTML, CSS, JS", level: "Beginner" },
  { name: "Professional Portfolio", tech: "React, Tailwind CSS", level: "Beginner" },
  { name: "Smart Expense Tracker", tech: "React, Supabase (Full-Stack)", level: "Intermediate" },
  { name: "Mobile Expense Tracker Prototype", tech: "Flutter", level: "Beginner" },
];

export const BONUS_CLASSES = [
  ["1", "Complete Windows development environment setup", "30 min"],
  ["2", "Git and GitHub from scratch", "30 min"],
  ["3", "50 practical AI coding prompts", "20 min"],
  ["4", "Converting screenshots into working websites", "20 min"],
  ["5", "Connecting external APIs", "30 min"],
  ["6", "Custom domain and hosting setup", "20 min"],
  ["7", "Flutter and Android development setup", "40 min"],
  ["8", "How to handle AI usage limits", "15 min"],
  ["9", "Building a real client project using AI", "45 min"],
  ["10", "Freelancing and project pricing basics", "20 min"],
];

export const DELIVERABLES = [
  "7 live interactive sessions (10.5 hours)",
  "Session recordings & 10 bonus recorded classes",
  "4 guided real-world projects",
  "50+ reusable AI coding prompts",
  "Complete project source code",
  "Software installation guide",
  "GitHub cheat sheet & deployment checklist",
  "Product Requirement Document (PRD) template",
  "Debugging prompt collection",
  "SkillOnGo course completion certificate",
  "Student discussion & support group",
];

export const LIFECYCLE_STEPS = [
  "Idea",
  "Requirements",
  "PRD",
  "Plan with AI",
  "Generate Code",
  "Run & Test",
  "Debug with AI",
  "Commit",
  "Deploy",
];

export type DiagramNodeKind = "in" | "aws" | "ai" | "db" | "out";

export interface CaseStudy {
  id: string;
  tag: string;
  title: string;
  summary: string;
  problem: string;
  approach: string[];
  result: { value: string; label: string }[];
  stack: string[];
  diagram: { label: string; kind: DiagramNodeKind }[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  place: string;
  points: string[];
}

export interface ProjectItem {
  title: string;
  tag: string;
  description: string;
  stack: string[];
  repo: string;
  live: string;
  image: string;
}

export type BookKey =
  | "resume"
  | "about"
  | "work"
  | "projects"
  | "journey"
  | "skills"
  | "contact";

/**
 * Resolves files in /public through Vite's BASE_URL so the site keeps working
 * whether it is served from a domain root or from a repo subpath
 * (e.g. https://<user>.github.io/My_Portfolio/).
 * Guarded so this module also loads in Node (vite.config.ts imports `site`).
 */
const baseUrl: string =
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "/";

export const asset = (path: string) =>
  `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

export const profile = {
  name: "Viraj Hegde",
  first: "Viraj",
  role: "AI/ML & Full-Stack Engineer",
  stack: ["Python", "Flask", "scikit-learn", "MongoDB", "Docker"],
  location: "Bangalore, Karnataka, India",
  timezone: "Asia/Kolkata",
  timezoneLabel: "IST",
  intro:
    "MCA candidate at S-VYASA University crafting intelligent, data-driven applications—from hybrid recommendation engines to resilient full-stack systems.",
  links: {
    github: "https://github.com/virajshreedhar-max",
    linkedin: "https://www.linkedin.com/in/viraj-s-hegde",
    email: "viraj.shreedhar@gmail.com",
    resume: asset("/resume-v2.pdf"),
  },
};

export const site = {
  url: "https://virajshreedhar-max.github.io/My_Portfolio",
  title: "Viraj Hegde — Software Engineer | AI/ML & Full-Stack",
  description:
    "Interactive 3D Night Desk portfolio of Viraj Hegde — Software Engineer, MCA student at S-VYASA (CGPA 8.7), Tech Heist Winner, and builder of AI-powered full-stack products.",
};

export const signature = {
  text: "Viraj Hegde",
};

export const copy = {
  status: "Open to Software & AI/ML Internships",
  headline: "Turning Python, machine learning, and full-stack craft into intelligent products.",
  work: {
    heading: "Systems built end to end, from data pipeline to live UI.",
    intro:
      "Every project starts with a real bottleneck and ships as a complete, testable application rather than an isolated notebook.",
  },
  projects: {
    heading: "Code that lives on GitHub and ships to users.",
    moreTitle: "More repositories & experiments",
  },
  roadmapHeading: "From classroom curiosity to hackathon trophies.",
  skillsHeading: "Python is native. Shipping products is habit.",
  contactIntro: "",
  deskNote: "Winner — Tech Heist 2026 🏆 Always building intelligent tools.",
  photoCaption: "Viraj · Bangalore, India",
  year: "2026",
};

export const about = {
  paragraphs: [
    "I'm an MCA student (2025–2027) specializing in AI, Machine Learning, and Data Science at S-VYASA Deemed to be University, building practical software with Python, C, Java, Flask, JavaScript, MongoDB, and MySQL.",
    "Whether shipping CineAI's hybrid recommender or winning 1st Place at Tech Heist 2026 under hackathon pressure, I focus on clean APIs, analytical rigor, and interfaces people genuinely enjoy using.",
  ],
  values: [
    "Ship end-to-end products, not isolated notebooks.",
    "Pair ML precision with fast, resilient APIs.",
    "Stay calm and decisive under tight constraints.",
    "Collaborate clearly across English, Hindi & Kannada.",
  ],
  award: "1st Place Winner — Tech Heist 2026 (“Operation Blackout”, S-VYASA University)",
};

export const screenCode = {
  shipped: [
    { key: "cineAI", value: "94.7% hybrid precision" },
    { key: "techHeist", value: "1st Place · 2026" },
    { key: "latency", value: "42ms avg inference" },
  ],
};

export const metrics: { value: string; label: string }[] = [
  { value: "8.7", label: "MCA CGPA in AI, ML & Data Science at S-VYASA" },
  { value: "94.7%", label: "Hybrid recommendation precision on CineAI" },
  { value: "32", label: "Lexical URL features in Web Checker ML" },
  { value: "1st", label: "Place Winner at 5-round Tech Heist Sprint" },
];

export const caseStudies: CaseStudy[] = [
  {
    id: "cine-ai",
    tag: "AI / ML · Full-Stack OTT",
    title: "CineAI — Hybrid Movie Recommendation Platform",
    summary:
      "A Netflix-style full-stack OTT web application powered by a weighted hybrid ML engine, voice search, mood discovery, and live collaborative retraining.",
    problem:
      "Single-method recommenders suffer from cold-start gaps on new titles or repetitive filter bubbles when relying solely on user ratings, and rarely ship inside a complete authenticated product.",
    approach: [
      "Fused Content-Based Filtering (TF-IDF + Cosine Similarity + KNN) with Collaborative Filtering (Truncated SVD) into a 60/40 weighted hybrid engine.",
      "Engineered a Flask REST API with JWT + session auth, PBKDF2 password hashing, role-based admin analytics (Chart.js), voice search, and an AI movie chatbot.",
      "Built a MongoDB persistence layer (with zero-setup mongomock fallback) that live-retrains SVD on user ratings, containerized via Docker Compose.",
    ],
    result: [
      { value: "94.7%", label: "Hybrid precision" },
      { value: "42ms", label: "Avg query latency" },
      { value: "4.2k", label: "Titles indexed" },
    ],
    stack: ["Python", "Flask", "scikit-learn", "MongoDB", "JWT", "Docker", "Chart.js"],
    diagram: [
      { label: "User Ratings & Search", kind: "in" },
      { label: "Flask REST + JWT Auth", kind: "aws" },
      { label: "TF-IDF + SVD Hybrid ML", kind: "ai" },
      { label: "MongoDB Live Retrain", kind: "db" },
      { label: "Personalized OTT Stream", kind: "out" },
    ],
  },
  {
    id: "operation-blackout",
    tag: "Hackathon Winner · Tech Heist 2026",
    title: "Operation Blackout — Emergency Response Platform",
    summary:
      "1st-place hackathon platform built in a team of four to coordinate smart-city cyber-defense, citizen communication, and emergency triage during a grid blackout.",
    problem:
      "During a simulated cyber-physical attack on smart-city infrastructure, healthcare, power, and dispatch channels fail simultaneously unless gated by strict role-based security and live zone telemetry.",
    approach: [
      "Led the Identity & Access Control module with JWT + session RBAC separating Admin, Field Officer, and Citizen workflows under crisis load.",
      "Built the Real-Time Analytics dashboard visualizing affected city zones, active incident counts, and resource urgency in real time.",
      "Integrated Cyber Threat Detection alerts, Disaster Communication broadcasts, and Ambulance/Rescue Allocation—shipping 5 of 7 modules live.",
    ],
    result: [
      { value: "#1", label: "Place at S-VYASA" },
      { value: "5/7", label: "Live crisis modules" },
      { value: "3", label: "Secured RBAC roles" },
    ],
    stack: ["Python", "Flask", "JavaScript", "MongoDB", "JWT", "RBAC"],
    diagram: [
      { label: "Citizen & Sensor Reports", kind: "in" },
      { label: "Threat Detection + RBAC", kind: "aws" },
      { label: "Urgency Triage Engine", kind: "ai" },
      { label: "MongoDB Incident Store", kind: "db" },
      { label: "Live Dispatch & Alerts", kind: "out" },
    ],
  },
  {
    id: "phishing-dlftd",
    tag: "Cybersecurity ML & Systems",
    title: "Web-Checker — Offline Lexical Phishing Detector",
    summary:
      "Zero-network URL threat classifier extracting 32 lexical signals to catch malicious phishing domains safely offline with Random Forest and XGBoost.",
    problem:
      "Inspecting suspicious links by fetching remote pages exposes users to drive-by payloads and leaks telemetry, requiring fast, purely lexical offline classification.",
    approach: [
      "Engineered a 32-feature lexical extractor measuring URL entropy, subdomain depth, special-character ratios, and risky TLDs without network calls.",
      "Trained and benchmarked Random Forest and XGBoost pipelines with automated unit and end-to-end serialization tests.",
      "Deployed an interactive web verification interface on Vercel alongside a CLI and importable Python prediction API.",
    ],
    result: [
      { value: "32", label: "Lexical URL features" },
      { value: "0", label: "External network calls" },
      { value: "2", label: "Ensemble ML models" },
    ],
    stack: ["Python", "scikit-learn", "XGBoost", "HTML/CSS/JS", "Pytest", "Vercel"],
    diagram: [
      { label: "Untrusted Input URL", kind: "in" },
      { label: "Offline Parser Sandbox", kind: "aws" },
      { label: "32-Feature RF / XGBoost", kind: "ai" },
      { label: "Serialized Model Bundle", kind: "db" },
      { label: "Safe / Phishing Verdict", kind: "out" },
    ],
  },
];

export const experience: ExperienceItem[] = [
  {
    role: "Software Engineer · Projects & Leadership",
    company: "S-VYASA University · Tech Heist & NEXORA",
    period: "2025 — Present",
    place: "Bangalore, Karnataka",
    points: [
      "Built CineAI, a Dockerized Flask + MongoDB hybrid movie recommender combining TF-IDF + KNN content similarity with Truncated SVD.",
      "Won the 5-round Tech Heist sprint & hackathon in a 4-member team, building role-based Identity & Access Control and live emergency analytics.",
      "Served as Technical Team Member & Student Coordinator for the NEXORA 2026 tech sprint, managing technical execution and participant flow.",
      "Engineered Web Checker (32-feature Random Forest phishing URL detector on Vercel) and DLFTD (C task-pattern & priority engine).",
    ],
  },
  {
    role: "Master of Computer Applications (MCA — AI, ML & Data Science · CGPA 8.7)",
    company: "S-VYASA Deemed to be University",
    period: "2025 — 2027",
    place: "Bangalore, Karnataka",
    points: [
      "Specializing in Artificial Intelligence, Machine Learning, Generative AI, and Data Science with an 8.7 CGPA.",
    ],
  },
  {
    role: "Bachelor of Computer Applications (BCA · CGPA 7.0)",
    company: "MGM College, Udupi",
    period: "2022 — 2025",
    place: "Udupi, Karnataka",
    points: [
      "Built Seat&Screen full-stack movie ticket booking platform (2023) using PHP, MySQL, PDO, and CSS Grid.",
    ],
  },
];

export const projects: ProjectItem[] = [
  {
    title: "CineAI — AI Movie Platform",
    tag: "Featured · Python · ML · Docker",
    description:
      "Full-stack OTT streaming recommender fusing TF-IDF content similarity with Truncated SVD collaborative filtering, plus AI chat, mood filters, and voice search.",
    stack: ["Python", "Flask", "scikit-learn", "MongoDB", "JWT", "Docker"],
    repo: "https://github.com/virajshreedhar-max",
    live: "",
    image: "",
  },
  {
    title: "Operation Blackout — Tech Heist",
    tag: "1st Place Winner · Hackathon 2026",
    description:
      "Smart-city emergency response command center featuring 3-tier RBAC, cyber-threat detection, citizen broadcast alerts, and live rescue allocation.",
    stack: ["Python", "Flask", "MongoDB", "JWT", "RBAC", "Analytics"],
    repo: "https://github.com/virajshreedhar-max/My_Portfolio",
    live: "",
    image: asset("/images/project-sample.png"),
  },
  {
    title: "DLFTD — C HTTP Task Engine",
    tag: "Systems · C11 · Socket Server",
    description:
      "Desktop-style forgotten-task detector written in C with its own HTTP/1.1 server, linked-list merge sort, SHA-256 auth, and weighted priority scoring.",
    stack: ["C", "HTTP/1.1 Sockets", "SHA-256", "Binary I/O", "JavaScript"],
    repo: "https://github.com/virajshreedhar-max/daily-life-forgotten-task-detector",
    live: "",
    image: "",
  },
  {
    title: "Web-Checker — Phishing ML",
    tag: "Cybersecurity · XGBoost · Live",
    description:
      "Offline malicious URL detector analyzing 32 lexical features with Random Forest and XGBoost so suspicious links are classified without network risk.",
    stack: ["Python", "scikit-learn", "XGBoost", "HTML/CSS/JS"],
    repo: "https://github.com/virajshreedhar-max/Web-checker",
    live: "https://web-checker-kappa.vercel.app",
    image: "",
  },
];

export const moreRepos: { name: string; note: string }[] = [
  {
    name: "Seat&Screen",
    note: "Full-stack PHP + MySQL movie ticket booking app with PDO auth & seat grid",
  },
  {
    name: "daily-life-forgotten-task-detector",
    note: "C11 HTTP/1.1 server + binary storage detecting repeatedly missed tasks",
  },
  {
    name: "Web-checker",
    note: "32-feature lexical phishing URL classifier with RF & XGBoost",
  },
  {
    name: "My_Portfolio",
    note: "Editorial web portfolio & interactive “Ask V” assistant",
  },
];

export const bookCovers: Record<
  BookKey,
  { title: string; sub: string; color: string }
> = {
  resume: {
    title: "Curriculum Vitae",
    sub: "AI/ML & Full-Stack",
    color: "#1c2a5c",
  },
  about: {
    title: "About Viraj",
    sub: "Curiosity & Craft",
    color: "#22396e",
  },
  work: {
    title: "Selected Work",
    sub: "ML & Resilient Systems",
    color: "#8a6420",
  },
  projects: {
    title: "Side Projects",
    sub: "Python, C & Web",
    color: "#7a2a22",
  },
  journey: {
    title: "The Journey",
    sub: "BCA to S-VYASA",
    color: "#1f4a5e",
  },
  skills: {
    title: "The Toolbox",
    sub: "Languages & Stack",
    color: "#6b2433",
  },
  contact: {
    title: "Get in Touch",
    sub: "Let's Build Together",
    color: "#8f5a1e",
  },
};

export const journey: {
  year: string;
  title: string;
  place: string;
  text: string;
  tag: string;
}[] = [
  {
    year: "2022",
    title: "Started BCA Degree",
    place: "MGM College, Udupi",
    text: "Began Bachelor of Computer Applications, building strong foundations in programming, data structures, DBMS, and web technologies.",
    tag: "BCA",
  },
  {
    year: "2023",
    title: "Built Seat&Screen",
    place: "BCA Final Project",
    text: "Developed a full-stack movie ticket booking platform with real-time search, genre filtering, PDO security, and responsive CSS Grid UI.",
    tag: "Full-Stack",
  },
  {
    year: "2025",
    title: "Graduated BCA & Joined MCA",
    place: "S-VYASA Deemed to be University",
    text: "Completed BCA (7.0 CGPA) and enrolled in MCA (AI, Machine Learning & Data Science) in Bangalore, maintaining an 8.7 CGPA.",
    tag: "MCA · 8.7 CGPA",
  },
  {
    year: "2025",
    title: "Engineered CineAI",
    place: "AI/ML OTT Platform",
    text: "Shipped a Dockerized Netflix-style OTT app fusing TF-IDF + KNN with Truncated SVD, JWT RBAC, voice search, and live retraining.",
    tag: "Flagship ML",
  },
  {
    year: "2025",
    title: "Winner — Tech Heist",
    place: "5-Round Tech Sprint · S-VYASA",
    text: "Won the 5-round Tech Heist hackathon in a 4-member team by building role-based access control and live emergency analytics.",
    tag: "Winner 🏆",
  },
  {
    year: "2026",
    title: "Shipped Web Checker & DLFTD",
    place: "Cybersecurity ML & C Systems",
    text: "Deployed a 32-feature Random Forest phishing URL detector on Vercel and built a C forgotten-task pattern & priority engine.",
    tag: "ML & C",
  },
  {
    year: "2026",
    title: "NEXORA Tech Sprint Lead",
    place: "S-VYASA University",
    text: "Served as Technical Team Member and Student Coordinator for NEXORA 2026, managing event systems and participant flow.",
    tag: "Leadership",
  },
  {
    year: "Next",
    title: "Open to Software & AI/ML Roles",
    place: "Bangalore & Remote",
    text: "Seeking a Software Trainee or Engineer Intern opportunity to build data-driven products and apply machine learning at scale.",
    tag: "Available",
  },
];

export const skills: { group: string; items: string[] }[] = [
  {
    group: "Languages",
    items: ["Python", "JavaScript", "C", "C++", "SQL", "NoSQL"],
  },
  {
    group: "AI & Machine Learning",
    items: [
      "scikit-learn",
      "pandas & NumPy",
      "Random Forest & XGBoost",
      "Hybrid Recommenders",
      "Feature Engineering",
    ],
  },
  {
    group: "Web & Backend APIs",
    items: [
      "Flask",
      "REST APIs",
      "JWT & Session Auth",
      "RBAC & PBKDF2",
      "HTML5 / CSS3 / Jinja2",
      "Chart.js & Voice Search",
    ],
  },
  {
    group: "Databases & DevOps",
    items: [
      "MongoDB",
      "MySQL",
      "Docker & Compose",
      "Git & GitHub",
      "Linux / HTTP Sockets",
      "Vercel & Render",
    ],
  },
  {
    group: "Tools & Strengths",
    items: [
      "VS Code & Jupyter",
      "Postman",
      "Analytical Problem Solving",
      "Hackathon Rapid Prototyping",
    ],
  },
  {
    group: "Languages Known",
    items: ["English", "Hindi", "Kannada"],
  },
];

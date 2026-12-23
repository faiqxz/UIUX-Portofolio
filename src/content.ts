/** Everything the site says. Components only decide how it looks. */

const BASE = import.meta.env.BASE_URL;
const work = (slug: string, name: string) => `${BASE}images/work/${slug}/${name}.webp`;

export interface Metric {
  label: string;
  before: number;
  after: number;
  unit: string;
  isLowerBetter?: boolean;
}

export interface Study {
  subtitle: string;
  category: string;
  role: string;
  duration: string;
  problem: string;
  solution: string;
  process: string[];
  metrics: Metric[];
}

export interface Screen {
  src: string;
  w: number;
  h: number;
  /** What the screen shows; doubles as the alt text. */
  caption: string;
}

export interface Project {
  slug: string;
  title: string;
  /** One or two words for the grid. */
  kind: string;
  summary: string;
  link?: { href: string; label: string };
  /** phone = app screens, wide = one big picture, mixed = device renders with transparent edges */
  layout: "phone" | "wide" | "mixed";
  screens: Screen[];
  /** Screens shown on the card, by index (defaults to the first three). */
  cover?: number[];
  study: Study;
}

/** `name|caption` pairs, all the same size. */
const phones = (slug: string, w: number, h: number, list: string[]): Screen[] =>
  list.map(s => {
    const [name, caption] = s.split("|");
    return { src: work(slug, name), w, h, caption };
  });

const STUDIES: Record<string, Study> = {
  Clairo: {
    subtitle: "Teacher-in-the-Loop AI Learning Management System",
    category: "AI-Native EdTech Platform",
    role: "Lead Product Designer & Full-Stack AI Engineer",
    duration: "May 2026 - present",
    problem: "Existing AI educational tools bypass teacher oversight, generating generic content without curriculum alignment or pedagogical safety for Indonesian secondary schools (SMP/SMA).",
    solution: "Built a Teacher-in-the-Loop AI-LMS with architecturally enforced Firestore approval gates, 14 Gemini AI service functions (3-tier differentiation, automated rubric grading, RPP generator), and an Edpuzzle-style interactive video studio.",
    process: [
      "Framed Teacher-in-the-Loop human-centered AI thesis aligning with Indonesian Kurikulum Merdeka standards.",
      "Engineered 14 Gemini AI service functions for content differentiation (Easy/Standard/Advanced), RPP generator, and parent WhatsApp communication.",
      "Built Firestore security rules ensuring no AI output reaches students prior to explicit teacher approval.",
      "Integrated System Usability Scale (SUS) survey engine for HCI quantitative usability testing."
    ],
    metrics: [
      { label: "SUS Usability Score", before: 68, after: 86, unit: " pts" },
      { label: "Content Prep Time", before: 180, after: 35, unit: " min", isLowerBetter: true },
      { label: "AI Output Approval Rate", before: 0, after: 94, unit: "%" }
    ]
  },
  Yappy: {
    subtitle: "Language Learning Application with Interactive Conversational UI",
    category: "EdTech Mobile Application",
    role: "UX Researcher & UI Designer (Award Winning)",
    duration: "Oct - Nov 2024 (6 weeks)",
    problem: "Traditional language learning apps rely on static, textual flashcards. Users struggle to build conversational confidence due to a lack of interactive speech practice and real-time feedback.",
    solution: "Designed an interactive language learning app integrating bite-sized speech lessons with a real-time conversational AI chatbot. This allows users to practice spoken scenarios in a safe environment.",
    process: [
      "User research through interviews with 15 language learners to map out immersion pain points.",
      "Information Architecture mapping to structure courses, chatbot interface, and tutor booking flow.",
      "High-fidelity UI design in Figma with a custom, accessible design system.",
      "Two rounds of Maze Usability Testing with 20 participants to validate the speech interface."
    ],
    metrics: [
      { label: "SUS Usability Score", before: 70, after: 82, unit: " pts" },
      { label: "Avg. Task Completion Time", before: 122, after: 78, unit: "s", isLowerBetter: true },
      { label: "Maze Misclick Rate", before: 28, after: 9, unit: "%", isLowerBetter: true }
    ]
  },
  Neurofit: {
    subtitle: "End-to-End Structured Gym Workout Guidance App",
    category: "Fitness Mobile Application",
    role: "Lead UI/UX Designer & Researcher",
    duration: "Sep - Nov 2025 (8 weeks)",
    problem: "Beginner gym-goers experience friction tracking progressive overload and structuring weight routines, leading to early workout abandonment and inconsistent logs.",
    solution: "Developed a frictionless fitness tracking experience that models structured workout routines, custom exercises, and progressive overload metrics in a highly intuitive mobile interface.",
    process: [
      "Conducted 12 field interviews and competitor analysis of top-tier workout apps.",
      "Created target user personas and mapped out exercise logging flows to minimize tapping.",
      "Built a component-based Figma design system focused on high-contrast readability in bright gym lighting.",
      "Validated prototype flows with Maze usability testing to optimize active workout logging."
    ],
    metrics: [
      { label: "Routine Setup Speed", before: 180, after: 65, unit: "s", isLowerBetter: true },
      { label: "User Task Completion", before: 62, after: 95, unit: "%" },
      { label: "Design Consistency Rating", before: 72, after: 96, unit: "%" }
    ]
  },
  PrimaPlus: {
    subtitle: "Digital Health Consultation and Appointment Booking Platform",
    category: "HealthTech Mobile Application",
    role: "Information Architect & UI Designer",
    duration: "Jul - Aug 2025 (4 weeks)",
    problem: "Patients experience long wait times and visual confusion when trying to consult doctor directories, manage appointments, and access medical records.",
    solution: "Designed a clean, highly structured telehealth application that streamlines physician directories, simplifies appointments into a 4-step booking flow, and organizes medical summaries.",
    process: [
      "Card sorting exercises with users to group health categories logically.",
      "Sketched low-fidelity layouts and compared task steps between current booking flows.",
      "Designed a soft, reassuring visual system using custom icons and high-contrast clinical fonts.",
      "Conducted post-design prototype testing to ensure zero ambiguity in medical emergency alerts."
    ],
    metrics: [
      { label: "Doctor Booking Steps", before: 9, after: 4, unit: " steps", isLowerBetter: true },
      { label: "Booking Success Rate", before: 65, after: 94, unit: "%" },
      { label: "Navigation Clarity", before: 55, after: 88, unit: "%" }
    ]
  },
  FitMart: {
    subtitle: "Seamless Fitness Workout and E-Commerce Integration App",
    category: "Fitness & E-Commerce Mobile App",
    role: "End-to-End Product Designer",
    duration: "Oct - Nov 2025 (6 weeks)",
    problem: "Fitness enthusiasts are forced to toggle between shopping apps for workout nutrition and tracking apps for physical workouts, disrupting their athletic workflow.",
    solution: "Created an integrated ecosystem that houses a premium workout tracking tool and a curated supplement storefront under a unified navigation and design system.",
    process: [
      "Created joint user journey maps showing cross-domain flows (workout to post-workout checkout).",
      "Drafted interaction wireframes focusing on smooth tabs transitions.",
      "Engineered an extensive e-commerce grid and cart interface adhering to modern product display standards.",
      "Validated checkout flow speeds and shopping carts using Maze usability benchmarks."
    ],
    metrics: [
      { label: "Supplement Checkout Speed", before: 145, after: 62, unit: "s", isLowerBetter: true },
      { label: "Cross-Domain Task Success", before: 58, after: 89, unit: "%" },
      { label: "User Satisfaction Index", before: 60, after: 92, unit: "%" }
    ]
  },
  Travelin: {
    subtitle: "Integrated Flight & Lodging Booking App with Transparent Rescheduling",
    category: "GDGoC Mobile Application",
    role: "Lead UI/UX Designer",
    duration: "Dec 2024 (4 weeks)",
    problem: "Users face high anxiety and confusion when modifying or canceling travel reservations. Non-transparent fees and convoluted rescheduling forms lead to user frustration and support tickets.",
    solution: "Designed a simple, 3-step reschedule and refund flow highlighting cost transparency, and consolidated flight and hotel itineraries in a single unified dashboard.",
    process: [
      "Analyzed GDGoC company requirements to define target user flows for booking adjustments.",
      "Created detailed user persona mapping travelers who experience scheduling shifts.",
      "Designed low-fidelity paper wireframes exploring simplified rescheduling screens.",
      "Crafted a high-fidelity prototype in Figma focusing on step-by-step cancelation tracking and notification clarity."
    ],
    metrics: [
      { label: "Refund Transparency Score", before: 42, after: 90, unit: " %" },
      { label: "Time to Submit Reschedule", before: 240, after: 95, unit: "s", isLowerBetter: true },
      { label: "Customer Support Inquiries", before: 38, after: 12, unit: "%", isLowerBetter: true }
    ]
  },
  "UNSRI GO": {
    subtitle: "Academic Portal and Student Campus Life Assistant",
    category: "Academic Mobile Application",
    role: "Lead UI/UX Designer",
    duration: "Nov - Dec 2024 (5 weeks)",
    problem: "Students experience difficulty navigating campus academic systems, viewing grade transcripts (KHS) on mobile, and tracking real-time university shuttle buses.",
    solution: "Created a unified campus portal combining course schedules, direct academic transcript viewing, and an integrated shuttle bus tracker.",
    process: [
      "Surveyed 50+ UNSRI students to identify pain points in the legacy desktop academic portal.",
      "Developed student personas and user journeys representing freshman vs. senior academic tasks.",
      "Designed a mobile-first UI using UNSRI's brand colors (yellow/gold) with high-contrast accessibility.",
      "Conducted cognitive walkthroughs to validate grades view and route tracking task success."
    ],
    metrics: [
      { label: "Academic Task Speed", before: 190, after: 45, unit: "s", isLowerBetter: true },
      { label: "Portal Mobile Usability", before: 45, after: 88, unit: "%" },
      { label: "Student Satisfaction", before: 35, after: 92, unit: "%" }
    ]
  }
};

STUDIES["LMS UMMI"] = {
  subtitle: "One learning portal and one account for the students, teachers and parents of a vocational school",
  category: "School learning platform",
  role: "UI/UX Designer & Frontend Developer",
  duration: "Dec 2026 - present",
  problem: "Students, teachers and parents all need lessons, assignments, grades and the school calendar, and most of them will open it on a low-end Android phone.",
  solution: "A mobile-first learning portal designed at 360 px, so it holds up on small screens first and grows to tablet and web after that. Every role signs in with one account and sees only the lessons, tasks and grades that concern them.",
  process: [
    "Turned the product requirements into a screen inventory per role, starting with the student journey.",
    "Built the design system first: tokens, components, icons and illustrations shared by every screen.",
    "Designed each screen with its loading, empty, error and offline states, not just the happy path.",
    "Checked every layout from 320 to 430 px wide so nothing clips on small phones."
  ],
  metrics: []
};

STUDIES["Kos Nyaman"] = {
  subtitle: "Rental website for a boarding house in Palembang",
  category: "Property rental platform",
  role: "Property Manager & Designer",
  duration: "Sep 2024 - present",
  problem: "Prospective tenants had to ask about rooms, prices and location one chat at a time.",
  solution: "A responsive site that answers those questions up front with photos, prices and a map, then hands over to WhatsApp for booking. An occupancy dashboard with Firebase and an LLM support assistant is under development.",
  process: [
    "Put photos, prices, locations and a dynamic FAQ in front of the booking button.",
    "Designed and built the site in React with an AI-native design workflow.",
    "Launched it at kos-nyaman.vercel.app, where the FAQ cut onboarding questions from tenants by 35%."
  ],
  metrics: []
};

export const PROJECTS: Project[] = [
  {
    slug: "lms-ummi",
    title: "LMS SMK UMMI",
    kind: "School learning platform",
    summary: "A learning portal for a vocational school in Bogor: lessons, assignments, grades and the calendar behind one account, designed for low-end Android phones first.",
    layout: "phone",
    screens: [
      { src: work("lms-ummi", "beranda"), w: 360, h: 1793, caption: "Home: today's lessons, tasks and progress" },
      ...phones("lms-ummi", 360, 800, ["kalender|Calendar with the day's agenda", "mapel|Subject page with its modules"]),
      { src: work("lms-ummi", "progres"), w: 360, h: 946, caption: "Progress per subject" },
      ...phones("lms-ummi", 360, 800, ["masuk|Sign in with a school account", "splash|Splash screen"])
    ],
    cover: [0, 1, 2, 3],
    study: STUDIES["LMS UMMI"]
  },
  {
    slug: "yappy",
    title: "Yappy",
    kind: "Language learning app",
    summary: "3rd place at the SI FEST 2024 national UI/UX competition. Practice real conversations with an AI partner, backed by lessons, video and a community.",
    link: { href: "https://bit.ly/YappyPPT", label: "Presentation" },
    layout: "phone",
    screens: phones("yappy", 430, 932, ["lessons|My lessons", "vocabulary|Daily conversation, with an example in context", "video|Video library", "quiz|Choosing a language", "community|Community feed", "register|Sign up", "logo|Splash screen"]),
    study: STUDIES.Yappy
  },
  {
    slug: "neurofit",
    title: "Neurofit",
    kind: "Workout tracker",
    summary: "A gym log for beginners: structured routines, progressive overload and habits, readable under bright gym lights.",
    link: { href: "https://bit.ly/NeurofitPPT", label: "Presentation" },
    layout: "phone",
    screens: phones("neurofit", 430, 932, ["home|Home: calories, protein, water and quick actions", "workout|Active set with rest timer", "workout-done|Weekly routine", "habits|Daily habits and streaks", "profile|Weekly review", "register|Sign up", "logo|Splash screen"]),
    study: STUDIES.Neurofit
  },
  {
    slug: "clairo",
    title: "Clairo",
    kind: "AI learning platform",
    summary: "An AI-native LMS for Kurikulum Merdeka where nothing the AI writes reaches a student until a teacher approves it.",
    link: { href: "https://github.com/faiqxz", label: "GitHub" },
    layout: "wide",
    screens: [{ src: `${BASE}images/clairo-mockup.webp`, w: 1024, h: 617, caption: "Clairo on a laptop" }],
    study: STUDIES.Clairo
  },
  {
    slug: "travelin",
    title: "Travelin",
    kind: "Travel booking app",
    summary: "Flights and stays in one itinerary, with a three-step reschedule and refund flow that shows every fee before you commit.",
    link: { href: "https://bitly.cx/Travelin", label: "Presentation" },
    layout: "phone",
    screens: [
      { src: work("travelin", "home"), w: 430, h: 932, caption: "Home: destinations and tour packages" },
      { src: work("travelin", "detail"), w: 430, h: 932, caption: "Raja Ampat tour detail" },
      { src: work("travelin", "payment"), w: 430, h: 926, caption: "Payment details" },
      { src: work("travelin", "boarding-pass"), w: 430, h: 926, caption: "Flight boarding pass" },
      { src: work("travelin", "tours"), w: 430, h: 926, caption: "Hotel ticket and cancellation policy" },
      { src: work("travelin", "login"), w: 430, h: 932, caption: "Sign in" },
      { src: work("travelin", "logo"), w: 430, h: 932, caption: "Splash screen" }
    ],
    study: STUDIES.Travelin
  },
  {
    slug: "fitmart",
    title: "FitMart",
    kind: "Sports commerce app",
    summary: "A sports shop, workout tracking and open games to join, under one navigation and one design system.",
    link: { href: "https://bit.ly/Prototype-FitMart", label: "Prototype" },
    layout: "phone",
    screens: phones("fitmart", 430, 932, ["home|Home", "product|Product detail with virtual try-on", "lobby|Open lobby for a basketball game", "wishlist|Wishlist and recommendations", "personalise|Order confirmation", "register|Welcome", "splash|Splash screen"]),
    study: STUDIES.FitMart
  },
  {
    slug: "primaplus",
    title: "PrimaPlus",
    kind: "Health consultation app",
    summary: "Doctor directory, appointments and medical records, with booking cut from nine steps to four.",
    link: { href: "https://bit.ly/PrimaPLus", label: "Presentation" },
    layout: "phone",
    screens: phones("primaplus", 430, 932, ["doctors|Doctor directory", "doctor|Doctor profile", "reminder|Medicine reminder", "notifications|Notifications", "welcome|Three steps to a consultation", "verified|Account verified", "splash|Splash screen"]),
    study: STUDIES.PrimaPlus
  },
  {
    slug: "unsri-go",
    title: "UNSRI GO",
    kind: "Campus app",
    summary: "The campus shuttle and academic services of Universitas Sriwijaya in one app: live routes, seat booking and trip history.",
    link: { href: "https://unsri.ac.id", label: "Universitas Sriwijaya" },
    layout: "phone",
    screens: phones("unsri-go", 228, 495, ["screen-2|Home: book a bus", "screen-6|Route and available buses", "screen-1|Seat picker", "screen-5|Trip history", "screen-3|Sign in", "screen-4|Booking confirmed"]),
    study: STUDIES["UNSRI GO"]
  },
  {
    slug: "kos-nyaman",
    title: "Kos Nyaman",
    kind: "Property rental site",
    summary: "The website of a boarding house in Palembang: photos, prices and a map up front, booking over WhatsApp.",
    link: { href: "https://kos-nyaman.vercel.app/", label: "Live site" },
    layout: "mixed",
    screens: [
      { src: work("kos-nyaman", "laptop"), w: 386, h: 269, caption: "Kos Nyaman home page on a laptop" },
      { src: work("kos-nyaman", "phone-1"), w: 211, h: 307, caption: "Booking section on a phone" },
      { src: work("kos-nyaman", "phone-2"), w: 181, h: 276, caption: "Photo gallery on a phone" },
      { src: work("kos-nyaman", "phone-3"), w: 189, h: 276, caption: "Map of the locations on a phone" }
    ],
    study: STUDIES["Kos Nyaman"]
  }
];

export const EXPERIENCE = [
  {
    role: "Frontend Developer",
    company: "RS UMMI (medical records and SIMRS)",
    period: "Aug 2026 - present",
    description: "Design and slice the hospital's electronic medical record forms, from discharge planning to obstetric assessments, in CodeIgniter 3 and Bootstrap, with a custom print layout engine for signatures and page breaks. Also design and build pages for the main hospital management system (SIMRS) in Laravel and Livewire, including master data, accounting and fixed assets.",
    metrics: "Designed and sliced 200+ medical record forms."
  },
  {
    role: "UI/UX Designer",
    company: "RS UMMI (One Learning Ecosystem, LMS)",
    period: "Dec 2026 - present",
    description: "Designing a learning platform that gives students, teachers and parents one portal, starting with vocational schools. Mobile first, now extending to web: the design system, the flows for each role and a clickable Figma prototype.",
    metrics: "In progress: 370+ screens designed so far, across 7 roles.",
    link: "#work/lms-ummi",
    linkLabel: "See the LMS case study"
  },
  {
    role: "Property Manager & Designer",
    company: "Kos Nyaman",
    period: "Sep 2024 - present",
    description: "Built and deployed a responsive property rental platform using AI-native design systems in a React stack (published). Developing an occupancy dashboard integrating Firebase and LLM chatbot assistants for customer support (under development).",
    metrics: "Launched web platform; reduced tenant onboarding inquiries by 35% through dynamic FAQs.",
    link: "https://kos-nyaman.vercel.app/"
  },
  {
    role: "Community Service Lead, Website Design Training",
    company: "LPPM, Universitas Sriwijaya",
    period: "Aug 2025 - Oct 2025",
    description: "Initiated and taught a structured training program enabling non-technical participants to construct modern educational web interfaces utilizing AI-assisted UI tools.",
    metrics: "Mentored 20+ Teachers; achieved 92% training completion rating."
  },
  {
    role: "Lab Assistant",
    company: "Computer Networking Lab",
    period: "Aug 2024 - Mar 2025",
    description: "Delivered networking instruction (OSI model, TCP/IP, subnetting) and supervised Cisco Packet Tracer simulations and physical LAN router setups for undergraduate students.",
    metrics: "Instructed 60+ undergraduate students across 2 lab sections."
  },
  {
    role: "UI/UX Designer Intern",
    company: "PT Bukit Asam Tbk (Persero)",
    period: "Jun 2024 - Jul 2024",
    description: "Designed end-to-end Figma UI/UX interfaces for CISEA sub-application and APLB LB3 Waste Management system, translating engineering requirements into stakeholder-validated interaction flows.",
    metrics: "Delivered 2 complete design systems and interactive prototypes for production handoff."
  }
];

export const ORGANIZATIONS = [
  {
    organization: "GDG on Campus: Universitas Sriwijaya",
    role: "UI/UX Member",
    period: "Jan 2025 - Nov 2025",
    tagline: "Inspiring female tech leaders and building design systems",
    bullets: [
      "Led property design coordination for InspireHER 2025: BLOOM Event.",
      "Designed UI/UX prototypes for digital product case studies.",
      "Built design systems and reusable UI components using Figma.",
      "Created wireframes, prototypes, and micro-interaction flows.",
      "Conducted usability testing and iterative design refinement."
    ],
    image: `${BASE}images/gdg-experience.webp`
  },
  {
    organization: "Media Sistem Informasi Unsri",
    role: "Staff of Videography / Photography Division",
    period: "May 2024 - Jan 2025",
    tagline: "Capturing and editing visual stories for campus media",
    bullets: [
      "Served as video evaluation jury for the PKKMB Department program.",
      "Produced and edited video content for event documentation and promotional media.",
      "Created after-movie recap videos to summarize event activities and engagement."
    ],
    image: `${BASE}images/media-experience.webp`
  },
  {
    organization: "Intel Fasilkom Unsri",
    role: "Staff of Media and Information Department",
    period: "Mar 2024 - Jan 2025",
    tagline: "Structuring visual communications and print layouts",
    bullets: [
      "Led videography production for the International English Fest (IEF).",
      "Designed digital and printed media materials (proposal layouts, plaques, live report templates, pamphlets, banners).",
      "Produced and edited after-movie recap videos."
    ],
    image: `${BASE}images/intel-experience.webp`
  },
  {
    organization: "Comnets Research Group",
    role: "Member & Executive Committee Carnaval IMWORK 2024",
    period: "Jan 2024 - Jan 2025",
    tagline: "Collaborative networking research and event execution",
    bullets: [
      "Participated in research discussions and collaborative technical learning activities.",
      "Contributed to knowledge exchange on networking and technology topics.",
      "Served as Executive Committee member for the 6th Carnaval IMWORK 2024."
    ],
    image: `${BASE}images/comnets-experience.webp`
  }
];

export const PUBLICATIONS = [
  {
    title: "Hybrid Fine-Tuning of IndoBERT and Ensemble TF-IDF Logistic Regression for Sentiment Analysis of Zalora App Reviews",
    journal: "Rabit: Jurnal Teknologi dan Sistem Informasi Univrab",
    date: "Jan 2026",
    link: "https://ejournal.univrab.ac.id/index.php/rabit"
  },
  {
    title: "Applying Artificial Intelligence to Website Design as Innovative Learning Media",
    journal: "Jurnal Pembelajaran Pemberdayaan Masyarakat (JP2M)",
    date: "Nov 2025",
    link: "https://riset.unisma.ac.id/index.php/JP2M/article/view/24377"
  },
  {
    title: "Detecting User Sentiment of Application X Towards the Free Lunch Work Program Using LSTM",
    journal: "JATI (Jurnal Teknologi dan Informasi)",
    date: "May 2025",
    link: "https://ejournal.unikom.ac.id/index.php/jati"
  }
];

export const SKILLS = [
  {
    title: "Research and design",
    skills: ["User interviews", "Maze usability testing", "Design thinking", "Information architecture", "User personas", "Wireframing", "High-fidelity prototyping", "Design systems", "SUS usability analytics", "Print CSS"]
  },
  {
    title: "AI-native workflow",
    skills: ["Google Gemini API", "Claude API", "OpenAI GPT", "Teacher-in-the-loop AI", "Antigravity AI", "v0 by Vercel", "Cursor", "Google Stitch"]
  },
  {
    title: "Frontend development",
    skills: ["TypeScript", "React 19", "Next.js", "Vite", "Tailwind CSS v4", "CodeIgniter 3", "PHP", "Express.js", "Firebase Firestore", "SQL"]
  }
];

export const AWARDS = [
  { title: "3rd place, National UI/UX Design", detail: "SI FEST, Universitas Sriwijaya", year: "2024" },
  { title: "Finalist, Web Code Design", detail: "IFFEST, Universitas Sriwijaya", year: "2024" }
];

export const CREDENTIALS = [
  { title: "MikroTik Certified Network Associate", detail: "MTCNA" },
  { title: "EF SET English", detail: "C2 Proficient" },
  { title: "IELTS", detail: "6.5" }
];

export const LINKS = {
  email: "faiqsc@gmail.com",
  whatsapp: "https://wa.me/6287899677415",
  linkedin: "https://www.linkedin.com/in/alikhsanfaiq/",
  github: "https://github.com/faiqxz",
  resume: "https://drive.google.com/drive/folders/19sAP-y6eZ6nVmynZCHuWvek-VLisyvfa",
  portrait: `${BASE}images/al-ikhsan-faiq.jpg`,
  portraitLarge: `${BASE}images/al-ikhsan-faiq-large.webp`
};

export const STATUES = {
  poseidon: `${BASE}images/statues/poseidon.webp`,
  medusa: `${BASE}images/statues/medusa.webp`,
  david: `${BASE}images/statues/david.webp`
};

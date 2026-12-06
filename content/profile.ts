/**
 * Everything here comes from Ayush's résumé. No phone number on the site (email and LinkedIn only),
 * and nothing beyond what the résumé already states.
 */

export const SITE_URL = "https://ayush.templio.app";

export const PROFILE = {
  name: "Ayush Kakkar",
  credential: "MS",
  role: "Data Scientist",
  location: "Toronto, ON",
  email: "ayushkakkar87@gmail.com",
  linkedin: "https://www.linkedin.com/in/ayush-kakkarms-b66b591b8",
  /** one line, for the hero */
  line: "I turn messy operational data, from logs and comments to workflows, into models, pipelines and dashboards people act on.",
  now: "Currently at Sanofi, in regulated pharmaceutical manufacturing.",
  /** the hero's own, shorter versions of the two lines above */
  heroLine: "I turn messy operational data into models and dashboards people act on.",
  /** where he works, under his title in the hero */
  company: "Sanofi",
  companyNote: "Pharma manufacturing",
} as const;

/** The four numbers on the first screen (all from the Sanofi role). */
export const STATS = [
  { value: "73,000+", label: "comments analysed with NLP" },
  { value: "55,000+", label: "enterprise workflows" },
  { value: "8,700+", label: "action items classified" },
  { value: "5", label: "plant facilities modelled" },
] as const;

export type Entry = {
  n: string;
  org: string;
  title: string;
  location: string;
  from: string;
  to: string;
  status: "active" | "closed";
  points: string[];
};

/** Newest first, the way a logbook is read back. */
export const ENTRIES: Entry[] = [
  {
    n: "004",
    org: "Sanofi",
    title: "eLogbook Developer",
    location: "Toronto, ON",
    from: "2024-04",
    to: "Present",
    status: "active",
    points: [
      "Applied text analytics / NLP to 73,000+ unstructured execution comments across 55,000+ enterprise workflows, finding recurring failure patterns and root-cause categories. Built the Snowflake pipeline and the Streamlit app that put those insights in front of operations.",
      "Modelled statistical distributions and 12-month trends on execution logs from 5 plant facilities, turning them into enterprise data models and Power BI dashboards that helped leadership spot performance variance and prioritise site-level interventions.",
      "Designed feature-engineering logic and system specifications to digitise routine production activities: a query-optimised, ML-ready foundation, with exploratory feature selection, for predictive-maintenance and anomaly-detection work in development.",
      "Led end-to-end data validation and QA for enterprise reporting behind site project management and CAPEX/OPEX portfolio decisions.",
      "Built a classification framework for root-cause anomaly detection across 8,700+ open action items, automating real-time status tracking and anomaly-source segmentation.",
    ],
  },
  {
    n: "003",
    org: "NextStar Energy",
    title: "Quality Inspector",
    location: "Windsor, ON",
    from: "2024-02",
    to: "2024-04",
    status: "closed",
    points: [
      "Analysed physical and operational metrics during energy manufacturing, compiling defect data for root-cause analysis and quality control.",
      "Validated production outputs against engineering standards and compliance requirements.",
    ],
  },
  {
    n: "002",
    org: "University of Windsor",
    title: "MEng, Electrical & Computer Engineering",
    location: "Windsor, ON",
    from: "2022-09",
    to: "2023-12",
    status: "closed",
    points: ["Master of Engineering, Electrical and Computer Engineering."],
  },
  {
    n: "001",
    org: "Cognizant",
    title: "Junior Software Engineer",
    location: "Bangalore, India",
    from: "2021-08",
    to: "2022-08",
    status: "closed",
    points: [
      "Built, maintained and optimised backend microservices for enterprise clients with Java and Spring Boot.",
      "Designed scalable RESTful APIs connecting front-end interfaces to relational databases.",
      "Refactored SQL queries, indexes and transactional logic, cutting API response times and removing latency bottlenecks.",
      "Wrote unit and integration tests with JUnit and Mockito in cross-functional Agile/Scrum teams.",
    ],
  },
];

/** The spec sheet. */
export const SPEC: { area: string; items: string[] }[] = [
  {
    area: "Data science & ML",
    items: [
      "Statistical modelling",
      "ML foundations",
      "NLP / text analytics",
      "Predictive modelling",
      "Anomaly detection",
      "Feature engineering",
      "Distributions & trend analysis",
    ],
  },
  {
    area: "Languages",
    items: ["Python", "SQL", "Java", "JavaScript (Node.js)"],
  },
  { area: "Data & cloud", items: ["Snowflake", "AWS"] },
  {
    area: "Visualisation & BI",
    items: ["Power BI", "Streamlit", "Enterprise data modelling"],
  },
  {
    area: "Data engineering",
    items: [
      "ETL design",
      "Pipeline architecture",
      "Query optimisation",
      "Data validation & QA",
      "System specification",
    ],
  },
  {
    area: "Software engineering",
    items: [
      "Spring Boot",
      "REST API design",
      "Microservices",
      "JUnit",
      "Mockito",
      "Agile / Scrum",
    ],
  },
  { area: "Tools", items: ["Git", "GitHub"] },
];

export const CERTS = [
  { issuer: "AWS", name: "Certified Solutions Architect", level: "Associate" },
  {
    issuer: "AWS",
    name: "Certified Cloud Practitioner",
    level: "Foundational",
  },
] as const;

export const EDUCATION = [
  {
    degree: "MEng, Electrical & Computer Engineering",
    school: "University of Windsor",
    years: "2022 – 2023",
  },
  { degree: "BTech, Computer Science", school: "", years: "2017 – 2021" },
] as const;

export const LANGUAGES = [
  "English (professional)",
  "Punjabi (native)",
] as const;

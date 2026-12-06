/**
 * Case studies. The words come from the résumé; the charts are recreated with sample data
 * (labelled "Illustrative" on the page). No internal figures, names or categories from the employer.
 */
export type ChartKind = "causes" | "actions" | "plants" | "latency";

export type Case = {
  slug: string;
  n: string;
  org: string;
  when: string;
  title: string;
  /** one line on the card */
  line: string;
  headline: { value: string; label: string };
  context: string;
  did: string[];
  enabled: string;
  stack: string[];
  chart: ChartKind;
  chartTitle: string;
  chartNote: string;
};

export const CASES: Case[] = [
  {
    slug: "comment-root-causes",
    n: "01",
    org: "Sanofi",
    when: "2024 – now",
    title: "73,000 comments, sorted into causes",
    line: "NLP over free-text execution comments to find what keeps going wrong.",
    headline: { value: "73,000+", label: "unstructured comments" },
    context:
      "Across 55,000+ enterprise workflows, operators leave free-text comments when an execution step doesn't go to plan. Read one at a time, they're noise. Read together, they point at the same few failures.",
    did: [
      "Applied text analytics / NLP to the comments to surface recurring failure patterns and root-cause categories.",
      "Engineered the Snowflake data pipeline underneath.",
      "Built an interactive Streamlit application to put the findings in front of operational stakeholders.",
    ],
    enabled:
      "Operations can see which root causes recur, instead of rediscovering them comment by comment.",
    stack: ["Python", "NLP", "Snowflake", "Streamlit", "SQL"],
    chart: "causes",
    chartTitle: "Share of comments by root-cause category",
    chartNote: "Category names and shares are invented for illustration.",
  },
  {
    slug: "action-item-anomalies",
    n: "02",
    org: "Sanofi",
    when: "2024 – now",
    title: "8,700 open action items, auto-sorted",
    line: "A classification framework that tracks status and segments anomalies by source.",
    headline: { value: "8,700+", label: "open action items" },
    context:
      "Open action items pile up across a regulated manufacturing site. Knowing where each one stands, and where the anomaly behind it came from, used to mean manual tracking.",
    did: [
      "Built a categorisation / classification framework for root-cause anomaly detection across the open items.",
      "Automated real-time status tracking.",
      "Segmented items by anomaly source, so each source can be followed on its own.",
    ],
    enabled:
      "Status and anomaly source are tracked automatically, in a highly regulated environment.",
    stack: ["Python", "Classification", "Snowflake", "SQL"],
    chart: "actions",
    chartTitle: "Action items by anomaly source and status",
    chartNote: "Sources, counts and statuses are invented for illustration.",
  },
  {
    slug: "five-plant-trends",
    n: "03",
    org: "Sanofi",
    when: "2024 – now",
    title: "Five plants, twelve months",
    line: "Distributions and trend analysis that show leadership where performance varies.",
    headline: { value: "5", label: "plant facilities" },
    context:
      "Execution logs from five plant facilities told five different stories. Leadership needed one view to compare them and decide where to step in.",
    did: [
      "Modelled statistical distributions and 12-month trend analyses on the execution logs.",
      "Translated the raw operational data into enterprise data models.",
      "Built Power BI dashboards on top for leadership.",
    ],
    enabled:
      "Leadership can identify performance variance and prioritise site-level interventions.",
    stack: ["Python", "Statistics", "Power BI", "Data modelling", "Snowflake"],
    chart: "plants",
    chartTitle: "Monthly metric per plant, with its typical range",
    chartNote: "Plants, values and ranges are invented for illustration.",
  },
  {
    slug: "faster-apis",
    n: "04",
    org: "Cognizant",
    when: "2021 – 2022",
    title: "Faster APIs, fewer bottlenecks",
    line: "Backend microservices and SQL tuned until the latency bottlenecks went away.",
    headline: { value: "Java", label: "Spring Boot microservices" },
    context:
      "Enterprise client applications leaned on backend services and relational databases. Slow queries and heavy transactions were showing up as slow API responses.",
    did: [
      "Built, maintained and optimised backend microservices with Java and Spring Boot.",
      "Designed scalable RESTful APIs between front-end interfaces and relational databases.",
      "Refactored SQL queries, indexes and transactional logic.",
      "Covered the work with JUnit and Mockito unit and integration tests.",
    ],
    enabled:
      "Shorter API response times, with the latency bottlenecks removed.",
    stack: ["Java", "Spring Boot", "REST", "SQL", "JUnit", "Mockito"],
    chart: "latency",
    chartTitle: "API response times, before and after the refactor",
    chartNote:
      "Shape only: the times are invented for illustration, not measured results.",
  },
];

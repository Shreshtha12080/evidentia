export type ContentItem = {
  slug: string;
  title: string;
  summary: string;
  status: string;
  problem: string;
  approach: string;
  example: string;
};

export const solutions: ContentItem[] = [
  {
    slug: "literature-review",
    title: "Literature Review",
    summary: "Find and organise public research around a focused question.",
    status: "Public search available",
    problem: "Relevant papers are spread across large and changing research databases.",
    approach: "Start with an editable question strategy, search public records, then review titles, abstracts, dates, and study types before synthesis.",
    example: "Ask a focused clinical research question, inspect the retrieved records, and exclude papers that do not fit your scope.",
  },
  {
    slug: "evidence-synthesis",
    title: "Evidence Synthesis",
    summary: "Connect cautious summaries to the source passages that support them.",
    status: "Gemini setup required",
    problem: "A concise summary can hide uncertainty or make it hard to check where a statement came from.",
    approach: "The workspace extracts details from approved abstracts and checks generated claims against exact source passages.",
    example: "Review the included papers first. Synthesis is available after the backend Gemini key is configured.",
  },
  {
    slug: "contradiction-detection",
    title: "Contradiction Detection",
    summary: "Compare study context to understand why findings may differ.",
    status: "Planned",
    problem: "Apparently conflicting results may reflect different populations, exposures, outcomes, or study designs.",
    approach: "A future conflict explorer will make these differences easier to inspect without deciding which result is correct for you.",
    example: "Compare population, dose, follow-up, and design before treating two results as a direct contradiction.",
  },
  {
    slug: "research-gap-discovery",
    title: "Research Gap Discovery",
    summary: "Identify unanswered questions in a defined set of literature.",
    status: "Planned",
    problem: "A literature set can leave important populations, outcomes, or methods underrepresented.",
    approach: "A future evidence map will help researchers surface those gaps for human review.",
    example: "Describe a potential gap as a question to investigate, not proof that no study exists.",
  },
];

export const products: ContentItem[] = [
  {
    slug: "research-workspace",
    title: "Research Workspace",
    summary: "Search, review, and approve literature before asking for synthesis.",
    status: "Available",
    problem: "Research work is difficult to audit when questions, sources, and conclusions are scattered.",
    approach: "The workspace keeps the question strategy, retrieved records, review controls, agent progress, and evidence passages together.",
    example: "Submit a question, review the real public records, include or exclude papers, and then request synthesis.",
  },
  {
    slug: "study-comparator",
    title: "Study Comparator",
    summary: "A focused view for comparing study characteristics.",
    status: "Planned",
    problem: "Comparing methods and populations across papers takes careful manual review.",
    approach: "The planned comparator will organise extracted fields side by side for researcher inspection.",
    example: "Compare population, intervention, comparator, outcome, year, and study design.",
  },
  {
    slug: "evidence-map",
    title: "Evidence Map",
    summary: "A planned overview of the shape and coverage of a search set.",
    status: "Planned",
    problem: "A list of papers does not by itself show how the literature is distributed.",
    approach: "The planned map will help explore records by year, topic, and study type.",
    example: "Use a map to spot what your search retrieved, then check the underlying records.",
  },
  {
    slug: "report-builder",
    title: "Report Builder",
    summary: "A planned export flow for source-linked research reports.",
    status: "Planned",
    problem: "Draft reports need reviewable claims, clear limitations, and traceable sources.",
    approach: "The planned builder will format validated workspace output for researcher review.",
    example: "Review citations and limitations before sharing any exported document.",
  },
];

export type Insight = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  sections: { heading: string; paragraphs: string[] }[];
  sources: { label: string; url: string }[];
};

export const insights: Insight[] = [
  {
    slug: "reading-systematic-reviews",
    title: "Reading a systematic review: what to look for beyond the abstract",
    category: "Reading the evidence",
    summary: "A practical checklist for checking a review’s question, methods, and limits.",
    sections: [
      {
        heading: "Start with the question",
        paragraphs: [
          "Check whether the population, intervention or exposure, comparison, and outcomes match the question you need to answer.",
          "A review can be methodologically careful and still be indirect for a different population or outcome.",
        ],
      },
      {
        heading: "Inspect how studies were found and selected",
        paragraphs: [
          "Look for the databases and dates searched, the eligibility rules, and how the authors handled screening and excluded records.",
          "Then inspect the included study designs and limitations. A pooled estimate does not remove weaknesses in the underlying studies.",
        ],
      },
      {
        heading: "Keep uncertainty visible",
        paragraphs: [
          "Read the results alongside the certainty and limitations described by the review authors. Treat a short abstract as an entry point, not the whole review.",
        ],
      },
    ],
    sources: [
      { label: "PRISMA 2020 statement, BMJ", url: "https://www.bmj.com/content/372/bmj.n71" },
      { label: "PRISMA 2020 explanation and elaboration, BMJ", url: "https://www.bmj.com/content/372/bmj.n160" },
    ],
  },
  {
    slug: "when-studies-disagree",
    title: "When studies disagree, the differences matter",
    category: "Interpreting studies",
    summary: "Before choosing between results, compare the context and methods of the studies.",
    sections: [
      {
        heading: "Check whether the studies ask the same question",
        paragraphs: [
          "Compare populations, interventions or exposures, comparators, outcomes, and follow-up periods. Similar labels can hide meaningful differences.",
          "Also check study design and risk of bias. Observational associations and randomized comparisons answer different kinds of questions.",
        ],
      },
      {
        heading: "Treat disagreement as a prompt to investigate",
        paragraphs: [
          "Different estimates do not automatically mean one study is wrong. Differences may arise from chance, methods, populations, measurement, or limitations.",
          "A careful synthesis explains these possibilities and keeps the original study context available for review.",
        ],
      },
      {
        heading: "Avoid forced certainty",
        paragraphs: [
          "If the evidence remains inconsistent or indirect, report that uncertainty instead of selecting the most convenient result.",
        ],
      },
    ],
    sources: [
      { label: "Cochrane Handbook, Chapter 10: Analysing data and undertaking meta-analyses", url: "https://training.cochrane.org/handbook/current/chapter-10" },
      { label: "Cochrane Handbook, Chapter 13: Assessing risk of bias due to missing results", url: "https://training.cochrane.org/handbook/current/chapter-13" },
    ],
  },
  {
    slug: "what-rag-means",
    title: "What retrieval-augmented generation means for research",
    category: "How it works",
    summary: "Retrieval can ground a generated response in selected sources, but does not guarantee correctness.",
    sections: [
      {
        heading: "Retrieve before generating",
        paragraphs: [
          "Retrieval-augmented generation (RAG) combines a retrieval step with a language model. The system first selects relevant documents, then uses their content as context for a response.",
          "For research workflows, the retrieved records and passages should remain visible so a person can inspect what informed a statement.",
        ],
      },
      {
        heading: "Grounding is not proof",
        paragraphs: [
          "A citation can be irrelevant, incomplete, or fail to support the attached claim. Retrieval quality and source checking remain essential.",
          "Evidentia is designed to check quoted passages against retrieved abstracts and to show when full text was not available.",
        ],
      },
      {
        heading: "Keep a human in the loop",
        paragraphs: [
          "Review the search strategy and included papers before synthesis. A generated summary is an aid to research, not a medical recommendation or substitute for full-text appraisal.",
        ],
      },
    ],
    sources: [
      { label: "Lewis et al., Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", url: "https://arxiv.org/abs/2005.11401" },
      { label: "Europe PMC RESTful web service", url: "https://europepmc.org/RestfulWebService" },
    ],
  },
];

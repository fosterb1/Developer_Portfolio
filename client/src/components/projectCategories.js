// Classify by the project's PURPOSE, not by generic technology mentions.
// These are keyword rules (no manual CMS labels or per-project IDs).
//
// A keyword in a title or public summary carries more weight than one buried
// in technical details. Technologies are context only, never sufficient alone.
// A project can appear in multiple categories when its description clearly
// describes multiple kinds of work.
const KEYWORDS = {
  web: [
    /\b(?:full[- ]stack|front[- ]end|back[- ]end)\b/i,
    /\b(?:web(?:site| app| application)?|mobile app|react app|portfolio|collaboration platform)\b/i,
    /\b(?:django[- ]powered|api server|rest(?:ful)? api|user interface|cms)\b/i,
  ],
  data: [
    /\b(?:power\s?bi|business intelligence|dashboard|visuali[sz]ation|analytics|data analys[ei]s)\b/i,
    /\b(?:economic|demographic|macroeconomic|population|financial reporting|sales trends?|data mining)\b/i,
    /\b(?:machine learning|predictive model|statistical analysis)\b/i,
  ],
  automation: [
    /\b(?:automat(?:e|ed|ion|ing)|workflow|reconcil(?:e|iation)|rpa|scheduled job)\b/i,
    /\b(?:payroll automation|erp integration|data pipeline|etl pipeline|process automation|reporting automation)\b/i,
    /\b(?:chatbot|whatsapp bot|invoice processing|apps? script automation)\b/i,
  ],
  systems: [
    /\b(?:programming language|compiler|interpreter|virtual machine|bytecode|runtime|language tooling)\b/i,
    /\b(?:command[- ]line|cli tool|operating system|systems programming|developer toolkit|native compiler)\b/i,
    /\bkasa\b/i,
  ],
};

const CONTEXT = {
  web: /\b(?:react|django|next\.?js|vite|html|css|node\.?js)\b/i,
  data: /\b(?:sql|dax|power\s?bi|pandas|statistics)\b/i,
  automation: /\b(?:appscript|apps script|make\.com|airflow|n8n)\b/i,
  systems: /\b(?:c\+\+|llvm|wasm|webassembly|rust)\b/i,
};

function normalize(text) {
  return typeof text === 'string' ? text.replace(/[_–—]/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

export function projectCategories(project) {
  if (!project || typeof project !== 'object') return [];
  const title = normalize(project.title);
  const summary = normalize(project.shortDescription);
  const details = normalize(project.fullDescription);
  const tech = Array.isArray(project.techStack) ? project.techStack.map(normalize).join(' ') : '';
  const scores = Object.entries(KEYWORDS).map(([category, patterns]) => {
    const count = (text) => patterns.reduce((n, regex) => n + Number(regex.test(text)), 0);
    // The primary evidence is what the project says it is/does.
    const titleHits = count(title);
    const summaryHits = count(summary);
    const detailHits = count(details);
    const evidence = titleHits * 5 + summaryHits * 4 + Math.min(detailHits, 1);
    // Supporting technology can tip a project that already has a strong signal,
    // but can't turn every React or C++ mention into another project category.
    const score = evidence + (evidence >= 4 && CONTEXT[category].test(tech) ? 1 : 0);
    return { category, score, titleHits, summaryHits };
  });
  // Require an explicit match in the title or short summary. A passing
  // reference in a long description does not redefine a project's category.
  const selected = scores.filter(({ score, titleHits, summaryHits }) =>
    score >= 4 && (titleHits > 0 || summaryHits > 0));
  return selected.map(({ category }) => category);
}

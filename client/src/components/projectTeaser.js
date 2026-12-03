// Short, visitor-friendly card introductions. Detailed project pages keep
// the original CMS narrative unchanged.
const INTRODUCTIONS = new Map([
  ['kasa programming language', 'Learn to code in Twi. Explore the Kasa language, playground, and Academy.'],
  ['west africa economic & demographic outlook (1960 – present)', 'See how West African economies and populations have changed over time.'],
  ['powerbi-dashboard', 'Turn sales numbers into clear trends and useful business insights.'],
  ['connectflow', 'A Django backend built for real-time team collaboration.'],
  ['interactive developer-portfolio', 'This portfolio, with a built-in dashboard to manage projects and content.'],
]);

export function projectTeaser(project) {
  const title = String(project?.title || '').trim().toLowerCase();
  const fixed = INTRODUCTIONS.get(title);
  if (fixed) return fixed;

  const source = String(project?.shortDescription || '')
    .replace(/\*\*|__|\[|\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!source) return 'Explore this project and the ideas behind it.';
  if (source.length <= 115) return source;
  const firstSentence = source.match(/^.{12,115}?[.!?](?=\s|$)/)?.[0];
  if (firstSentence) return firstSentence;
  const words = source.slice(0, 115).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '');
  return (words || source.slice(0, 110).trim()) + '…';
}

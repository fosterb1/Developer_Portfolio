// Curated Kasa project template. Database import is opt-in, additive, and
// never edits existing records. Screenshots are actual captures from the
// public Kasa Academy, stored permanently in this repository.
const ACADEMY = 'https://kasa-learning-academy.vercel.app';

const kasaProject = Object.freeze({
  id: 'kasa',
  title: 'Kasa Programming Language',
  shortDescription: 'Learn programming in Twi with Kasa, its interactive playground, and free Academy.',
  fullDescription: `## The idea

Programming should be approachable for learners who are more comfortable with Ghanaian languages than English-first syntax. **Kasa** explores that idea through a Twi-first programming language and a companion learning platform.

## What I am building

- A **C++20 native compiler and virtual machine**, alongside a Python reference interpreter and browser-based JavaScript runtime.
- An **experimental KBC1 bytecode format** and cross-runtime verification work.
- A browser **Kasa Studio** where visitors can try introductory Kasa examples.
- A companion **Kasa Learning Academy** with lessons, hands-on coding challenges, and Ghana-focused practice projects.

## Try a little Kasa

\`\`\`text
ma edin = "Akosua"
ka "Maakye, " + edin
\`\`\`

## Why it matters

The goal is more than translating keywords: I want to make computational thinking feel culturally familiar while developing robust, independent language tooling and an accessible education experience.

## Current stage

**Experimental alpha / work in progress.** The compiler, bytecode, modules, browser runtime, cross-platform distribution, and safety model are still being developed and verified. Kasa is **not** a production-ready general-purpose language or a certified secure runtime.

**Explore the platform:** [Kasa Learning Academy](https://kasa-learning-academy.vercel.app/) · [Interactive Playground](https://kasa-learning-academy.vercel.app/playground) · [Learning Projects](https://kasa-learning-academy.vercel.app/projects) · [Academy code](https://github.com/fosterb1/kasa-learning-academy).`,
  techStack: ['C++20', 'Python', 'JavaScript', 'WebAssembly', 'Next.js', 'Payload CMS', 'PostgreSQL'],
  repoUrl: 'https://github.com/fosterb1/kasa_programming_language',
  liveUrl: ACADEMY + '/playground',
  images: [
    '/kasa/kasa-academy.png',
    '/kasa/kasa-studio.png',
    '/kasa/kasa-projects.png',
  ],
  published: true,
  createdAt: null,
  updatedAt: null,
});

function isKasaProject(project) {
  const repo = String(project?.repoUrl || '').toLowerCase().replace(/\/$/, '');
  const title = String(project?.title || '').toLowerCase().trim();
  return repo === 'https://github.com/fosterb1/kasa_programming_language' ||
    title === 'kasa programming language' || title === 'kasa';
}

module.exports = { kasaProject, isKasaProject };

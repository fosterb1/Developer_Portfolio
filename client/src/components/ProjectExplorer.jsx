import React, { useMemo, useState } from 'react';
import ProjectCard from './ProjectCard';

const FILTERS = [
  { id: 'all', label: 'All projects' },
  { id: 'web', label: 'Web & apps' },
  { id: 'data', label: 'Data & BI' },
  { id: 'automation', label: 'Automation' },
  { id: 'systems', label: 'Systems & tools' },
];

const RULES = {
  web: /react|django|javascript|typescript|next\.?js|node|full.stack|frontend|backend|website|web app|mobile|api/i,
  data: /power\s*bi|analytics|dashboard|data|sql|machine learning|reporting|visuali[sz]ation|statistics/i,
  automation: /automat|workflow|appscript|apps script|reconcil|integration|make\.com|bot|erp/i,
  systems: /compiler|programming language|kasa|system|c\+\+|java|cli|tool|library|interpreter/i,
};
function matchesFilter(project, category) {
  if (category === 'all') return true;
  const combined = [project.title, project.shortDescription, ...(Array.isArray(project.techStack) ? project.techStack : [])].filter((item) => typeof item === 'string').join(' ');
  return RULES[category].test(combined);
}

export default function ProjectExplorer({ projects }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const visible = useMemo(() => projects.filter((project) => {
    const text = [project.title, project.shortDescription, ...(Array.isArray(project.techStack) ? project.techStack : [])].filter((v) => typeof v === 'string').join(' ').toLowerCase();
    return matchesFilter(project, filter) && text.includes(query.trim().toLowerCase());
  }), [projects, filter, query]);

  return (
    <div className="portfolio-explorer">
      <div className="portfolio-explorer-intro">
        <div>
          <p className="portfolio-eyebrow">Pick your curiosity</p>
          <p className="portfolio-explorer-copy">Explore the problems, not just the tech stack. Filter my work by what interests you.</p>
        </div>
        <label className="portfolio-project-search">
          <span className="sr-only">Search projects</span>
          <i className="fas fa-search" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Search a project or skill…" aria-label="Search projects" />
        </label>
      </div>
      <div className="portfolio-filter-row" role="group" aria-label="Filter project categories">
        {FILTERS.map(({ id, label }) => (
          <button key={id} type="button" className={'portfolio-filter' + (filter === id ? ' is-selected' : '')} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      <p className="portfolio-result-count" aria-live="polite">
        Showing {visible.length} of {projects.length} project{projects.length === 1 ? '' : 's'}
      </p>
      {visible.length ? (
        <div className="projects-grid">{visible.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      ) : (
        <div className="portfolio-empty-results">
          <i className="fas fa-compass" aria-hidden="true" />
          <p>No projects match that combination.</p>
          <button type="button" onClick={() => { setFilter('all'); setQuery(''); }}>Show all projects</button>
        </div>
      )}
    </div>
  );
}

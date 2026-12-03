// Sections visitors can explore. The guide only targets real, existing IDs.
export const TOUR_STOPS = Object.freeze([
  { id: 'home', label: 'Welcome', title: 'Meet the builder', description: 'Start with the person behind the code: software, business thinking, and a love of solving problems.' },
  { id: 'about', label: 'About', title: 'The story behind the work', description: 'Discover the background, perspective, and skills that shape these projects.' },
  { id: 'experience', label: 'Experience', title: 'Skills in action', description: 'Explore the tools and experience behind the applications, reports, and systems.' },
  { id: 'projects', label: 'Projects', title: 'Choose your adventure', description: 'Search real projects or filter by Web & Apps, Data & BI, Automation, and Systems & Tools.' },
  { id: 'contact', label: 'Contact', title: 'Have a project in mind?', description: 'Reach out to talk about an idea, collaboration, or opportunity.' },
]);

export function getNextStop(index) {
  return (index + 1) % TOUR_STOPS.length;
}

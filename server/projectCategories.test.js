const test = require('node:test');
const assert = require('node:assert/strict');
const categories = import('../client/src/components/projectCategories.js');

test('all five live portfolio projects receive their correct primary categories', async () => {
  const { projectCategories } = await categories;
  const examples = [
    [{title:'Kasa Programming Language',shortDescription:'A Twi-first experimental programming language with a native compiler, browser playground, and free learning academy.',techStack:['C++20','Python','JavaScript','WebAssembly','Next.js','Payload CMS','PostgreSQL']}, ['systems']],
    [{title:'West Africa Economic & Demographic Outlook (1960 – Present)',shortDescription:'An interactive Power BI dashboard showing West African economic trends and population data using World Bank APIs.',techStack:['Power BI','REST API']}, ['data']],
    [{title:'PowerBI-Dashboard',shortDescription:'An interactive Power BI dashboard turning raw sales numbers into clear business insights.',techStack:['DAX','Power BI','SQL']}, ['data']],
    [{title:'ConnectFlow',shortDescription:'A Django-powered backend for a collaboration platform with real-time features and multi-tenant architecture.',techStack:['Python','Django','HTML','Redis']}, ['web']],
    [{title:'Interactive Developer-Portfolio',shortDescription:'Modern full-stack developer portfolio with a custom CMS and React interface.',techStack:['React','Vite','JavaScript']}, ['web']],
  ];
  for (const [project, expected] of examples) {
    assert.deepEqual(projectCategories(project), expected, project.title);
  }
});
test('generic tech stacks and incidental full descriptions do not miscategorize', async () => {
  const { projectCategories } = await categories;
  assert.deepEqual(projectCategories({
    title:'Community finance dashboard',
    shortDescription:'A dashboard visualizing community savings and household budgets.',
    fullDescription:'The project uses a React website, an API server, and a compiler-generated bundle to run.',
    techStack:['React','JavaScript','C++','SQL']
  }), ['data']);
  assert.deepEqual(projectCategories({
    title:'Kasa Programming Language',
    shortDescription:'A Twi-first programming language and compiler with a browser playground.',
    fullDescription:'The academy has analytics, a website, and automated tests.',
    techStack:['Next.js','JavaScript','SQL','C++']
  }), ['systems']);
});
test('new projects auto-classify with meaningful purpose keywords; multi-category when explicit', async () => {
  const { projectCategories } = await categories;
  assert.deepEqual(projectCategories({
    title:'Bank reconciliation automation',
    shortDescription:'An automated workflow for bank reconciliation and reporting.',
    techStack:['Python','React','SQL']
  }), ['automation']);
  assert.deepEqual(projectCategories({
    title:'Sales reporting dashboard and workflow automation',
    shortDescription:'A Power BI dashboard and automated reporting workflow for retail sales.',
    techStack:['Power BI','JavaScript']
  }), ['data','automation']);
  assert.deepEqual(projectCategories({
    title:'Desktop sound utility',
    shortDescription:'An experimental audio application.',
    techStack:['JavaScript','C++']
  }), []);
});
test('missing metadata is safe and does not label by tech alone', async () => {
  const { projectCategories } = await categories;
  assert.deepEqual(projectCategories(null), []);
  assert.deepEqual(projectCategories({title:'Untitled',techStack:['React','SQL','Python']}), []);
});

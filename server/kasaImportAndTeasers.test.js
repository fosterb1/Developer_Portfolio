const test = require('node:test');
const assert = require('node:assert/strict');
const { importKasaProject } = require('./kasaProjectImport');
const { kasaProject } = require('./kasaFeaturedProject');

test('Kasa import inserts only if neither title nor repo exists', async () => {
  let statements = [];
  const result = await importKasaProject({execute: async (stmt) => {
    statements.push(stmt);
    return {rowsAffected:1};
  }});
  assert.equal(result.rowsAffected, 1);
  assert.equal(statements.length, 1);
  const {sql,args} = statements[0];
  assert.match(sql,/INSERT INTO projects/);
  assert.match(sql,/WHERE NOT EXISTS/);
  assert.match(sql,/LOWER\(TRIM\(title\)\)/);
  assert.match(sql,/repo_url/);
  assert.doesNotMatch(sql,/\bUPDATE\b|\bDELETE\b|\bDROP\b/i);
  assert.equal(args[0], kasaProject.title);
  assert.deepEqual(JSON.parse(args[6]),kasaProject.images);
  assert.equal(args.at(-1),kasaProject.repoUrl.toLowerCase());
});

test('short card teasers do not modify source descriptions', async () => {
  const { projectTeaser } = await import('../client/src/components/projectTeaser.js');
  const original = {
    title:'West Africa Economic & Demographic Outlook (1960 – Present)',
    shortDescription:'This project is an interactive Power BI dashboard that connects to the World Bank REST API to automatically ingest and display long-term macroeconomic and demographic metrics across West Africa.'
  };
  const cardText = projectTeaser(original);
  assert.equal(cardText,'See how West African economies and populations have changed over time.');
  assert.match(original.shortDescription,/World Bank REST API/);
});

test('every known CMS card shows concise summary', async () => {
  const { projectTeaser } = await import('../client/src/components/projectTeaser.js');
  const titles=['PowerBI-Dashboard','ConnectFlow','Interactive Developer-Portfolio','Kasa Programming Language'];
  for(const title of titles) {
    const text = projectTeaser({title,shortDescription:'Long full explanation here '.repeat(12)});
    assert.ok(text.length < 100, title);
    assert.ok(!text.includes('Long full'), title);
  }
});

test('unknown project descriptions get safe concise fallback', async () => {
  const { projectTeaser } = await import('../client/src/components/projectTeaser.js');
  const summary=projectTeaser({title:'New CMS project',shortDescription:'This is an introduction. Extra explanation with details that should not be on the initial project card.'.repeat(5)});
  assert.equal(summary,'This is an introduction.');
  assert.equal(projectTeaser({title:'Empty'}),'Explore this project and the ideas behind it.');
});

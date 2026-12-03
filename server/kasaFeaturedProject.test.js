const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { kasaProject, isKasaProject } = require('./kasaFeaturedProject');

function withFakeDb(rows) {
  const storePath = require.resolve('./projectStore');
  const prior = Module._load;
  delete require.cache[storePath];
  Module._load = function(name, parent, isMain) {
    if (name === './db' && parent?.filename === storePath) {
      return { client: { execute: async () => ({ rows }) } };
    }
    return prior.apply(this, arguments);
  };
  try { return require('./projectStore'); }
  finally { Module._load = prior; delete require.cache[storePath]; }
}

test('Kasa project contains its actual source, alpha disclaimer and screenshot gallery', () => {
  assert.equal(kasaProject.id, 'kasa');
  assert.match(kasaProject.repoUrl, /fosterb1\/kasa_programming_language$/);
  assert.match(kasaProject.fullDescription, /Experimental alpha/);
  assert.equal(kasaProject.images.length, 3);
  assert.equal(kasaProject.images.every((url) => url.startsWith('https://image.thum.io/get/') && url.includes('kasa-learning-academy.vercel.app')), true);
  assert.match(kasaProject.liveUrl, /\/playground$/);
});

test('public project list prepends Kasa without altering existing CMS rows', async () => {
  const databaseRow = { id: 9, title:'Existing Project', published: 1, tech_stack:'[]', images:'[]' };
  const store = withFakeDb([databaseRow]);
  const list = await store.listProjects();
  assert.deepEqual(list.map((p) => p.id), ['kasa',9]);
  assert.equal((await store.listProjects({ includeDrafts: true })).length, 1);
});

test('existing editable Kasa CMS project prevents a duplicate featured item', async () => {
  const row = {id:3,title:'Kasa Programming Language',published:1,tech_stack:'[]',images:'[]'};
  const store = withFakeDb([row]);
  const publicProjects = await store.listProjects();
  assert.equal(publicProjects.length,1);
  assert.equal((await store.getProject('kasa')).id,3);
  assert.equal(isKasaProject(publicProjects[0]),true);
});

test('dedicated Kasa detail route returns curated project when no CMS record exists', async () => {
  const store=withFakeDb([]);
  assert.equal((await store.getProject('kasa')).id,'kasa');
  assert.equal((await store.getProject('kasa')).images.length,3);
});

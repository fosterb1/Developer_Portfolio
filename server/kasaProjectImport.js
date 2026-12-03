const { kasaProject } = require("./kasaFeaturedProject");

// One-time, additive import. The SQL INSERT .. WHERE NOT EXISTS avoids
// touching, re-publishing, or editing any other CMS project.
async function importKasaProject(client) {
  const p = kasaProject;
  return client.execute({
    sql: `INSERT INTO projects
      (title, short_description, full_description, tech_stack,
       repo_url, live_url, images, published, created_at, updated_at)
      SELECT ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      WHERE NOT EXISTS (
        SELECT 1 FROM projects
        WHERE LOWER(TRIM(title)) IN ('kasa', 'kasa programming language')
          OR LOWER(RTRIM(COALESCE(repo_url, ''), '/')) = ?
      )`,
    args: [
      p.title, p.shortDescription, p.fullDescription, JSON.stringify(p.techStack),
      p.repoUrl, p.liveUrl, JSON.stringify(p.images),
      p.repoUrl.toLowerCase(),
    ],
  });
}
module.exports = { importKasaProject };

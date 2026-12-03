const { createClient } = require("@libsql/client");
const dotenv = require("dotenv");
const path = require("path");
const { importKasaProject } = require("./kasaProjectImport");

dotenv.config({ path: path.join(__dirname, ".env") });

if (process.env.NODE_ENV === 'production' && !process.env.TURSO_DATABASE_URL) {
  console.warn("⚠️  WARNING: Running in production without TURSO_DATABASE_URL. The app is falling back to a local 'file:./data/portfolio.db' database, which WILL FAIL or be reset on serverless platforms like Vercel. Please configure TURSO_DATABASE_URL.");
}

const url = (process.env.TURSO_DATABASE_URL || "file:./data/portfolio.db").trim();
const authToken = (process.env.TURSO_AUTH_TOKEN || "").trim();

const client = createClient({
  url,
  authToken,
});

const initSchema = async () => {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      short_description TEXT,
      full_description TEXT,
      tech_stack TEXT,
      repo_url TEXT,
      live_url TEXT,
      images TEXT,
      published INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Run only in a specifically authorized production rollout. Existing Kasa
  // records are never altered; a duplicate-safe INSERT is the only write.
  if (process.env.KASA_CMS_IMPORT_ONCE === 'true' &&
      process.env.NODE_ENV === 'production' &&
      process.env.TURSO_DATABASE_URL) {
    await importKasaProject(client);
  }

  await client.execute(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT,
      title TEXT,
      hero_bio TEXT,
      about_bio TEXT,
      profile_image TEXT,
      resume_url TEXT,
      email TEXT,
      linkedin TEXT,
      github TEXT,
      twitter TEXT,
      facebook TEXT,
      experience_years TEXT,
      education_summary TEXT,
      hero_video_url TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const profileColumns = await client.execute("PRAGMA table_info(profile)");
  if (!profileColumns.rows.some((column) => column.name === "hero_video_url")) {
    try {
      await client.execute("ALTER TABLE profile ADD COLUMN hero_video_url TEXT");
    } catch (error) {
      if (!String(error.message).toLowerCase().includes("duplicate column")) throw error;
    }
  }

  await client.execute(`
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      level TEXT NOT NULL,
      percentage INTEGER NOT NULL,
      category TEXT NOT NULL, 
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

module.exports = { client, initSchema };

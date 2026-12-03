const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { Resend } = require("resend");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const { signToken, requireAuth } = require("./auth");
const {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  updateVisibility,
} = require("./projectStore");
const { getProfile, updateProfile } = require("./profileStore");
const { kasaProject, isKasaProject } = require("./kasaFeaturedProject");
const { listSkills, createSkill, deleteSkill } = require("./skillStore");
const { client, initSchema } = require("./db");
const { extractRegion } = require("./analyticsValidation");
const { validateEvent, recordEvent, getAnalytics, pruneOldEvents } = require("./analyticsStore");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 4000;

// Initialize DB schema
initSchema().catch(console.error);

// Cloudinary Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "portfolio",
    allowed_formats: ["jpg", "png", "jpeg", "pdf", "svg"],
    resource_type: "auto",
  },
});

const upload = multer({ storage });

// Flexible CORS for Vercel
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // In production, we typically want to allow the same domain
    // or specific origins from environment variables.
    const allowedOrigins = [process.env.CLIENT_ORIGIN].filter(Boolean);
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // Default to allow for Vercel preview/production domains
    if (origin.endsWith(".vercel.app")) {
      return callback(null, true);
    }

    callback(null, true); // Fallback to allow all during debug, change to restricted later
  },
  credentials: true 
}));
app.use(express.json({ limit: "10mb" }));
app.use("/assets", express.static(path.join(__dirname, "../assets"))); // Serve root assets

const normalizeArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).map((t) => t.trim());
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed))
        return parsed.filter(Boolean).map((t) => String(t).trim());
    } catch (_) {
      return value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const parseImages = (existing, files) => {
  const current = normalizeArray(existing);
  const uploads = (files || []).map((file) => file.path); // Cloudinary URL is in file.path
  return [...current, ...uploads];
};

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// --- PRIVACY-CONSCIOUS VISITOR ANALYTICS ---
// No analytics on admin routes; anonymous, session-scoped counts only.
// Do not rely on this public endpoint for audited or bot-proof metrics.
app.post("/api/analytics/visit", async (req, res) => {
  // Explicit opt-in: no analytics collection on previews or production by default.
  if (process.env.ANALYTICS_ENABLED !== "true") return res.status(204).end();
  if (req.headers.dnt === "1" || req.headers["sec-gpc"] === "1") {
    return res.status(204).end();
  }
  const event = validateEvent(req.body);
  if (!event) return res.status(400).json({ error: "Invalid visit event" });
  try {
    await recordEvent({ ...event, ...extractRegion(req.headers) });
    res.status(204).end();
  } catch (error) {
    console.error("Analytics recording failed:", error);
    res.status(503).json({ error: "Analytics unavailable" });
  }
});

app.get("/api/admin/analytics", requireAuth, async (req, res) => {
  if (process.env.ANALYTICS_ENABLED !== "true") {
    return res.status(503).json({ error: "Analytics is disabled until deployment configuration is verified." });
  }
  try {
    const days = req.query.days === "7" ? 7 : 30;
    // Expire records during administrator access; avoids a paid scheduler.
    await pruneOldEvents();
    res.json(await getAnalytics({ days }));
  } catch (error) {
    console.error("Analytics dashboard failed:", error);
    res.status(503).json({ error: "Analytics unavailable" });
  }
});

// --- PROFILE ENDPOINTS ---

app.post("/api/profile/video-signature", requireAuth, (req, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({ error: "Cloudinary video uploads are not configured" });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "portfolio";
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, apiSecret);
  res.json({ cloudName, apiKey, timestamp, folder, signature });
});

app.get("/api/profile", async (_req, res) => {
  try {
    const profile = await getProfile();
    res.json(profile || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put(
  "/api/profile",
  requireAuth,
  upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "resume", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const data = req.body;
      const files = req.files || {};

      if (files.profileImage?.[0]) {
        data.profileImage = files.profileImage[0].path;
      }
      if (files.resume?.[0]) {
        data.resumeUrl = files.resume[0].path;
      }

      const updated = await updateProfile(data);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// --- SKILL ENDPOINTS ---

app.get("/api/skills", async (_req, res) => {
  try {
    const skills = await listSkills();
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/skills", requireAuth, async (req, res) => {
  try {
    const { name, level, percentage, category } = req.body;
    if (!name || !level || !percentage || !category) {
      return res.status(400).json({ error: "Missing fields" });
    }
    const skill = await createSkill({ name, level, percentage, category });
    res.status(201).json(skill);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/skills/:id", requireAuth, async (req, res) => {
  try {
    await deleteSkill(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- AUTH ENDPOINTS ---

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    console.log("Login attempt for email:", email);

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Query the database for the admin user
    const result = await client.execute({
      sql: "SELECT * FROM users WHERE id = 1",
      args: []
    });
    
    const user = result.rows[0];
    console.log("User from DB:", user ? "Found" : "Not Found");

    if (!user) {
      return res.status(500).json({ error: "Server auth is not configured" });
    }

    if (email !== user.email) {
      console.log("Email mismatch. Provided:", email, "Expected:", user.email);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    console.log("Password valid:", valid);
    
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken({ email: user.email, role: "owner" });
    res.json({ token, user: { email: user.email, role: "owner" } });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: { email: req.user.email, role: req.user.role } });
});

app.put("/api/auth/update-credentials", requireAuth, async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email && !password) {
      return res.status(400).json({ error: "Email or password is required" });
    }

    const result = await client.execute("SELECT * FROM users WHERE id = 1");
    const user = result.rows[0];

    let newEmail = email || user.email;
    let newHash = user.password_hash;

    if (password) {
      newHash = await bcrypt.hash(password, 10);
    }

    await client.execute({
      sql: "UPDATE users SET email = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1",
      args: [newEmail, newHash]
    });

    res.json({ success: true, message: "Credentials updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/projects", async (_req, res) => {
  try {
    const projects = await listProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin-only optional import: makes the curated public Kasa case study editable
// through the existing CMS, without changing or deleting other project records.
app.post("/api/admin/projects/import-kasa", requireAuth, async (_req, res) => {
  try {
    const existing = (await listProjects({ includeDrafts: true })).find(isKasaProject);
    if (existing) return res.json({ project: existing, created: false });
    const project = await createProject(kasaProject);
    return res.status(201).json({ project, created: true });
  } catch (error) {
    console.error("Kasa project import failed:", error);
    return res.status(503).json({ error: "Could not import Kasa project." });
  }
});

app.get("/api/admin/projects", requireAuth, async (_req, res) => {
  try {
    const projects = await listProjects({ includeDrafts: true });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/projects/:id", async (req, res) => {
  try {
    const project = await getProject(req.params.id, { includeDrafts: false });
    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post(
  "/api/projects",
  requireAuth,
  upload.array("images", 5),
  async (req, res) => {
    try {
      const { title, shortDescription, fullDescription, repoUrl, liveUrl } =
        req.body;
      const techStack = normalizeArray(req.body.techStack);
      const published =
        req.body.published === "true" || req.body.published === true;

      if (!title) {
        return res.status(400).json({ error: "Title is required" });
      }

      const images = parseImages([], req.files);

      const project = await createProject({
        title,
        shortDescription,
        fullDescription,
        techStack,
        repoUrl,
        liveUrl,
        images,
        published,
      });

      res.status(201).json(project);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

app.put(
  "/api/projects/:id",
  requireAuth,
  upload.array("images", 5),
  async (req, res) => {
    try {
      const existing = await getProject(req.params.id, { includeDrafts: true });
      if (!existing) return res.status(404).json({ error: "Project not found" });

      const { title, shortDescription, fullDescription, repoUrl, liveUrl } =
        req.body;
      const techStack =
        req.body.techStack !== undefined
          ? normalizeArray(req.body.techStack)
          : undefined;
      const published =
        req.body.published !== undefined
          ? req.body.published === "true" || req.body.published === true
          : existing.published;
      const existingImages = normalizeArray(
        req.body.existingImages || existing.images || []
      );
      const images = parseImages(existingImages, req.files);

      const project = await updateProject(req.params.id, {
        title: title || existing.title,
        shortDescription: shortDescription ?? existing.shortDescription,
        fullDescription: fullDescription ?? existing.fullDescription,
        techStack: techStack !== undefined ? techStack : existing.techStack,
        repoUrl: repoUrl ?? existing.repoUrl,
        liveUrl: liveUrl ?? existing.liveUrl,
        images,
        published,
      });

      res.json(project);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

app.patch("/api/projects/:id/visibility", requireAuth, async (req, res) => {
  try {
    const { published } = req.body;
    if (published === undefined) {
      return res.status(400).json({ error: "published flag is required" });
    }
    const project = await updateVisibility(req.params.id, Boolean(published));
    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/projects/:id", requireAuth, async (req, res) => {
  try {
    const project = await getProject(req.params.id, { includeDrafts: true });
    if (!project) return res.status(404).json({ error: "Project not found" });

    await deleteProject(req.params.id);
    // Note: In a real app, you might want to delete images from Cloudinary here
    // but for now we'll just remove the DB record.
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- CONTACT ENDPOINT ---

app.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body;
  console.log("Contact form submission from:", name, `(${email})`);

  if (!name || !email || !message) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    console.error("RESEND_API_KEY is not configured");
    return res.status(500).json({ error: "Email service is not configured" });
  }

  try {
    const resend = new Resend(apiKey);
    // In Resend Testing Mode, the 'to' address MUST be the account email.
    const notificationEmail = "fosterboadi152@gmail.com";
    
    console.log("Sending notification to verified account email:", notificationEmail);

    const { data, error } = await resend.emails.send({
      from: "Portfolio <onboarding@resend.dev>",
      to: [notificationEmail],
      subject: `Portfolio Message: ${name}`,
      reply_to: email,
      html: `
        <div style="font-family: sans-serif; line-height: 1.5; color: #333;">
          <h2 style="color: #2563eb;">New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Message:</strong></p>
          <div style="background: #f3f4f6; padding: 1rem; border-radius: 8px;">
            ${message.replace(/\n/g, '<br/>')}
          </div>
          <hr style="margin-top: 2rem; border: none; border-top: 1px solid #eee;" />
          <p style="font-size: 0.8rem; color: #666;">Sent from your Developer Portfolio on Vercel.</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend API error:", error);
      return res.status(500).json({ error: error.message || "Failed to send email via Resend" });
    }

    console.log("Email sent successfully:", data.id);
    res.json({ success: true, message: "Message sent successfully!" });
  } catch (err) {
    console.error("Contact endpoint exception:", err);
    res.status(500).json({ error: "An unexpected error occurred while sending the email." });
  }
});

const clientBuildPath = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientBuildPath, "index.html"));
  });
}

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`API server listening on port ${PORT}`);
  });
}

module.exports = app;


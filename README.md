# Developer Portfolio — Interactive Showcase & CMS

A full-stack React and Express portfolio showcasing software engineering, data analytics, automation, and experimental language design. Visitors can explore real project case studies, filter by project purpose, or take an optional guided tour with a little walking robot. An authenticated CMS supports profile and project management.

**Live portfolio:** https://foster-boadi-mu-indol.vercel.app/  
**Kasa case study:** https://foster-boadi-mu-indol.vercel.app/project/11

## 🚀 Features

- **Interactive Public Portfolio:** Responsive editorial homepage, project search, and purpose-aware keyword filters (Web & Apps, Data & BI, Automation, Systems & Tools).
- **Walking Guide:** A small CSS-drawn robot can introduce Home, About, Experience, Projects, and Contact using optional, visitor-controlled animations and short descriptions.
- **Kasa Language Case Study:** Twi-first experimental language, compiler, Academy and live playground links with three first-party screenshots.
- **Admin CMS:** Secure dashboard to manage your entire portfolio.
- **Dynamic Projects:** CRUD operations for projects with support for multiple images and Markdown descriptions.
- **Skill Management:** Categorized skill tracking (Frontend/Backend) with proficiency levels.
- **Live Profile Editing:** Update your bio, social links, and profile picture through the CMS.
- **Audience Analytics:** Admin-only aggregated visitor trends, coarse traffic geography, referrals, project views and export. These are estimates, not identity-level tracking.
- **Contact System:** Integrated contact form that sends real-time email notifications.
- **Cloud Hosting:** Images stored on Cloudinary, Database on Turso (Edge SQLite), and Emails via Resend.

---

## 🤖 Walking Portfolio Guide

The homepage **immediately welcomes visitors** with a visible little robot and its speech bubble already open in the bottom-right corner. The greeting says **“Akwaaba!”**, invites visitors to explore, and waits without moving the page. After dismissal, a compact **Meet your guide** launcher remains available.

**Visitor flow:** the robot is already waiting with its greeting → click **Show me around** to begin → it walks to a section, highlights the heading, and describes what visitors can find → click **Next stop** to continue, or **Not now**, **End tour**, **×**, or **Escape** to dismiss. Dismissed visitors can reopen it using **Meet your guide**. The greeting appears automatically, but **the tour never scrolls or starts walking without a click**. Nothing is narrated aloud.

The current tour includes **Home → About → Experience → Projects → Contact**. On narrow screens the avatar stays in a compact safe position; visitors with the `prefers-reduced-motion` setting receive less movement.

Implementation files:
- `client/src/components/PortfolioGuide.jsx` — interactive tour component and movement behavior
- `client/src/components/PortfolioGuide.css` — robot illustration, animation, launcher and responsive styles
- `client/src/components/portfolioTour.js` — visitor-facing stop labels and descriptions
- `server/portfolioTour.test.js` — tour-stop and sequence tests

This is a **client-side guide**, not an AI chatbot. No external animation package, paid API, new database table, or visitor account is required.

## 🧭 Project Discovery

Project cards show short, plain-language previews; the full descriptions and screenshot galleries appear on project detail pages. The category buttons use **purpose-aware keyword matching** from titles and summaries, with technologies as supporting context. The CMS does not require manual category assignments.

The Kasa screenshots are committed under `client/public/kasa/` and its normal editable project record is managed through the authenticated CMS.

---

## 🛠️ Tech Stack

### Frontend

- **React (Vite):** Fast, modern UI development.
- **React Router 7:** Handling Single Page Application (SPA) routing.
- **Context API:** Global state management for Auth and Profile data.
- **CSS3:** Custom variables and responsive design (no heavy frameworks).

### Backend

- **Node.js & Express:** Lightweight and scalable API.
- **Turso (libSQL):** Edge-compatible SQLite database for ultra-low latency.
- **Cloudinary:** Cloud-based image management and optimization.
- **Resend:** Developer-first email API for contact form notifications.
- **JWT & Bcrypt:** Secure authentication and password hashing.

---

## 📂 Project Structure

```text
/
├── client/             # React Frontend (Vite)
├── server/             # Node.js API
├── vercel.json         # Vercel Deployment Config
└── package.json        # Root scripts for monorepo management
```

---

## ⚙️ Local Setup

### Prerequisites

- Node.js (v18+)
- A Cloudinary Account (Free)
- A Turso Account (Free)
- A Resend Account (Free)

### 1. Clone & Install

```bash
git clone https://github.com/fosterb1/Developer_Portfolio.git
cd Developer_Portfolio
npm run install:all
```

### 2. Environment Variables

Create a `.env` file in the `server/` directory:

```env
# Server Config
PORT=4000
JWT_SECRET=your_random_secret_string

# Admin Credentials
ADMIN_EMAIL=your@email.com
ADMIN_PASSWORD_HASH=your_bcrypt_hash (Use node server/hash.js to generate)

# Turso Database
TURSO_DATABASE_URL=libsql://your-db-name.turso.io
TURSO_AUTH_TOKEN=your_turso_token

# Cloudinary Storage
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Resend Email
RESEND_API_KEY=re_your_key
```

### 3. Initialize Database

```bash
cd server
npm run seed
```

### 4. Run Development Servers

Start the API and Vite frontend in separate terminals from the repository root:

```bash
npm run dev:server
```

```bash
npm run dev:client
```

The frontend normally opens at `http://localhost:5173` and the API at `http://localhost:4000`.

---

## ☁️ Deployment (Vercel)

### 1. Repository Setup

Push your code to a GitHub/GitLab repository.

### 2. Vercel Configuration

1. Import the project into Vercel.
2. Ensure the **Root Directory** is set to the project root.
3. Add all environment variables from your `server/.env` to the Vercel Dashboard.
4. Add `VITE_API_URL` and set it to an empty string `""` (this ensures the frontend uses relative API calls).

### 3. Build Settings

Vercel should automatically detect the settings from `vercel.json` and the root `package.json`.

---

## 🔐 Security Settings

The portfolio includes a **Security Tab** in the Admin Dashboard. This allows you to:

1. Change your Admin Email.
2. Update your Password.

The credentials are stored in the `users` table in your Turso database, making them independent of environment variables after the initial seed.

---

## 🤝 Contributing

Contributions are welcome! If you'd like to improve the UI or add features:

1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

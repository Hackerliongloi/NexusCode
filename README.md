# Nexus Code - Coding Contest Platform & Organiser Portal

![Nexus Code Banner](https://img.shields.io/badge/Platform-Nexus%20Code-indigo?style=for-the-badge&logo=nextdotjs)
![Deployment Status](https://img.shields.io/badge/Status-Live%20on%20Vercel-emerald?style=for-the-badge&logo=vercel)
![GitHub Repository](https://img.shields.io/badge/GitHub-Hackerliongloi%2FNexusCode-black?style=for-the-badge&logo=github)
![Tech Stack](https://img.shields.io/badge/Stack-Next.js%2015%20%7C%20Prisma%20%7C%20Turso%20%7C%20Tailwind-blue?style=for-the-badge)

A full-stack, end-to-end Competitive Programming and Contest Management ecosystem built with **Next.js**, **Prisma ORM**, **Turso (LibSQL)**, **NextAuth.js**, and **Tailwind CSS**.

---

## 🌐 Live Deployment & Repository Links

| Application / Resource | Description & Target Audience | Live Link |
| :--- | :--- | :--- |
| 🚀 **Nexus Code Platform** | Student & Contest Participant Portal | [https://nexus-code-theta.vercel.app](https://nexus-code-theta.vercel.app) |
| 🛠️ **Nexus Code Organiser** | Admin & Contest Organiser Dashboard | [https://nexus-code-organiser.vercel.app](https://nexus-code-organiser.vercel.app) |
| 📦 **GitHub Repository** | Source Code Repository | [https://github.com/Hackerliongloi/NexusCode.git](https://github.com/Hackerliongloi/NexusCode.git) |

---

## 📂 Workspace Structure

This repository is structured into two main sub-applications:

```
nexus-code/
├── nexus-code/             # Student & Contest Participant Application
│   ├── src/                # App Router pages, components, & API routes
│   ├── prisma/             # Database schema & migrations
│   └── package.json        # Platform dependencies & scripts
│
└── nexus-code-organiser/   # Admin & Organiser Management Dashboard
    ├── src/                # Organiser views, leaderboard, problem creator
    ├── prisma/             # Shared Prisma schema configuration
    └── package.json        # Organiser portal dependencies & scripts
```

---

## ✨ Key Features

### 💻 1. Nexus Code Platform (`/nexus-code`)
- **Interactive In-Browser IDE**: Integrated Monaco Code Editor supporting Python, C++, Java, and C.
- **Instant Code Execution**: Execution pipeline verifying test cases, memory, and runtime limits.
- **Contest Access**: Secure contest entry via access codes.
- **Google OAuth Authentication**: Seamless sign-in with NextAuth.js.
- **Responsive Dark Mode**: Sleek modern UI built with Tailwind CSS.

### 📊 2. Nexus Code Organiser (`/nexus-code-organiser`)
- **Contest Creator & Editor**: Full CRUD operations for creating coding competitions, setting timers, and configuring access codes.
- **Problem Management**: Add test cases, constraints, sample inputs/outputs, and point weightages.
- **Live Leaderboards**: Real-time participant rank update & dynamic submission scoring.
- **Submission Viewer**: Code inspector modal to review participant code submissions in real-time.
- **Analytics & Stats**: Statistics on participation, pass rates, and submission breakdowns.

---

## 🛠️ Tech Stack & Dependencies

- **Framework**: Next.js (App Router, Server Actions)
- **Database & ORM**: Turso Cloud (LibSQL) & Prisma ORM
- **Auth**: NextAuth.js (Google OAuth Adapter)
- **UI & Code Editing**: Tailwind CSS, `@monaco-editor/react`, Lucide Icons
- **Deployment**: Vercel Cloud Platform

---

## 🚀 Quickstart & Local Setup

### Prerequisites
- Node.js `v18.x` or higher
- npm, pnpm, or yarn

### 1. Clone & Navigate
```bash
git clone https://github.com/Hackerliongloi/NexusCode.git
cd NexusCode
```

### 2. Setup Environment Variables
Create a `.env` file in both `nexus-code/` and `nexus-code-organiser/`:

```env
# Auth
NEXTAUTH_SECRET="your-super-secret-key"
NEXTAUTH_URL="http://localhost:3000" # Use http://localhost:3001 for the organiser app

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Database (Turso / LibSQL Cloud)
DATABASE_URL="libsql://your-database.aws-ap-south-1.turso.io"
TURSO_DATABASE_URL="libsql://your-database.aws-ap-south-1.turso.io"
TURSO_AUTH_TOKEN="your-turso-auth-token"
```

### 3. Install Dependencies & Run Development Servers

#### Nexus Code Platform (Port 3000):
```bash
cd nexus-code
npm install
npx prisma generate
npm run dev
```

#### Nexus Code Organiser (Port 3001):
```bash
cd nexus-code-organiser
npm install
npx prisma generate
npm run dev -- -p 3001
```

---

## 📄 License & Credits

Built for competitive programming and algorithmic contests. Powered by Next.js & Vercel.

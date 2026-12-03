<p align="center">
  <img src="https://img.shields.io/badge/Orqiva-AI%20Workspace-D7FF38?style=for-the-badge&labelColor=101110" alt="Orqiva" />
</p>

<h1 align="center">◇ ORQIVA</h1>

<p align="center">
  <b>One interface. Multiple intelligent agents. Think beyond.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React_19-Vite_8-61DAFB?style=flat-square&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/LangGraph-LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Firebase-Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black" />
  <img src="https://img.shields.io/badge/Redis-Cloud-DC382D?style=flat-square&logo=redis&logoColor=white" />
  <img src="https://img.shields.io/badge/Razorpay-Billing-0C2451?style=flat-square&logo=razorpay&logoColor=white" />
</p>

---

## 📖 Overview

**Orqiva** is a full-stack AI workspace platform built on a microservices architecture. It provides a unified chat interface that intelligently routes user queries to specialized AI agents — from general conversation and web search to code generation, PDF/PPT creation, and image analysis — all powered by a LangGraph-based agentic workflow.

---

## 🖼 Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <b>🔐 Login</b><br/>
      <img src="./screenshots/login.png" alt="Login" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>💬 Chat</b><br/>
      <img src="./screenshots/chat.png" alt="Chat" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>🔍 Search Agent</b><br/>
      <img src="./screenshots/search.png" alt="Search Agent" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>💻 Coding Agent</b><br/>
      <img src="./screenshots/coding.png" alt="Coding Agent" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>🎨 Vision Agent</b><br/>
      <img src="./screenshots/vision.png" alt="Vision Agent" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>💳 Billing Dashboard</b><br/>
      <img src="./screenshots/billing_dashboard.png" alt="Billing Dashboard" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <b>💰 Razorpay Payment</b><br/>
      <img src="./screenshots/razorpay.png" alt="Razorpay" width="50%" />
    </td>
  </tr>
</table>

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React 19 + Vite)               │
│   SideBar │ ChatArea │ Artifact │ BillingDrawer                 │
│   Firebase Auth (Google) · Redux Toolkit · TailwindCSS v4       │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP (Axios)
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    API GATEWAY  (:8000)                          │
│   Express · CORS · Cookie-Parser · express-http-proxy · Morgan  │
│                                                                  │
│   /api/auth    ──▶  Auth Service   (:8001)                      │
│   /api/chat    ──▶  Chat Service   (:8002)   (protected)        │
│   /api/agent   ──▶  Agent Service  (:8003)   (protected)        │
│   /api/billing ──▶  Billing Service(:8004)   (protected)        │
│   /api/me      ──▶  Gateway (getCurrentUser) (protected)        │
└──────────────────────────────────────────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
   ┌───────────┐    ┌───────────────┐    ┌───────────┐
   │  MongoDB  │    │  Redis Cloud  │    │ GridFS    │
   │  (Atlas)  │    │  (redis.io)   │    │ (files,   │
   │           │    │               │    │  in Mongo)│
   └───────────┘    └───────────────┘    └───────────┘
```

### Microservices

| Service     | Port   | Responsibilities                                                         |
| ----------- | ------ | ------------------------------------------------------------------------ |
| **Gateway** | `8000` | API routing, CORS, auth middleware, request proxying                     |
| **Auth**    | `8001` | Firebase Admin token verification, user CRUD, Redis session management   |
| **Chat**    | `8002` | Conversation & message persistence (MongoDB)                             |
| **Agent**   | `8003` | LangGraph agentic workflow, multi-agent routing, file processing         |
| **Billing** | `8004` | Razorpay payment order creation & verification, payment history          |

---

## 🤖 AI Agent System

The Agent service uses **LangGraph** (`@langchain/langgraph`) to build a stateful, graph-based workflow that routes user queries to the appropriate specialized agent.

```mermaid
flowchart TD
    A([__start__]) --> B

    B["🔀 router\n(LLM Intent Classifier)"]

    B -->|chat| C[💬 chat]
    B -->|search| D[🔍 search]
    B -->|coding| E[💻 coding]
    B -->|pdf| F[📄 pdf]
    B -->|ppt| G[📊 ppt]
    B -->|vision| H[🎨 vision]
    B -->|pdfRag| I[📚 pdfRag]
    B -->|imageAnalyzer| J[🖼 imageAnalyzer]

    D -->|web results| C

    C --> Z([__end__])
    E --> Z
    F --> Z
    G --> Z
    H --> Z
    I --> Z
    J --> Z

    style A fill:#30363d,color:#fff,stroke:#484f58
    style Z fill:#30363d,color:#fff,stroke:#484f58
    style B fill:#D7FF38,color:#000,stroke:#b8d900,font-weight:bold
    style C fill:#1f6feb,color:#fff,stroke:#388bfd
    style D fill:#0e7490,color:#fff,stroke:#06b6d4
    style E fill:#7c3aed,color:#fff,stroke:#a78bfa
    style F fill:#c2410c,color:#fff,stroke:#fb923c
    style G fill:#b45309,color:#fff,stroke:#fbbf24
    style H fill:#be185d,color:#fff,stroke:#f472b6
    style I fill:#065f46,color:#fff,stroke:#34d399
    style J fill:#312e81,color:#fff,stroke:#818cf8
```

### Available Agents

| Agent              | Purpose                                              | Key Tools / Deps                                             |
| ------------------ | ---------------------------------------------------- | ------------------------------------------------------------ |
| **Chat**           | General conversation & explanations                  | LangChain LLM (Google GenAI / Groq / OpenRouter)            |
| **Search**         | Real-time web search → feeds results into Chat       | `@langchain/tavily`                                          |
| **Coding**         | Code generation, debugging, architecture design      | LLM with code-focused prompts                                |
| **PDF**            | PDF document generation                              | `pdfkit`                                                     |
| **PPT**            | PowerPoint presentation generation                   | `pptxgenjs`                                                  |
| **Vision**         | Image generation / creation                          | Google Generative AI                                         |
| **PDF RAG**        | Upload & query PDF documents via RAG (follow-ups work) | `pdf-parse`, `@langchain/textsplitters`, embeddings in MongoDB |
| **Image Analyzer** | Upload & analyze images                              | Multimodal LLM                                               |

> The **Router** uses an LLM to classify user intent, or falls back to file MIME-type detection for uploaded files (PDF → `pdfRag`, images → `imageAnalyzer`). Users can also manually select an agent to bypass auto-routing. The **Search** agent pipes web results into **Chat** before responding.

---

## 🖥 Frontend

| Technology                   | Usage                                        |
| ---------------------------- | -------------------------------------------- |
| **React 19**                 | UI framework                                 |
| **Vite 8**                   | Build tooling & dev server                   |
| **TailwindCSS v4**           | Utility-first styling                         |
| **Redux Toolkit**            | Global state (user, conversations, messages) |
| **Firebase**                 | Google OAuth sign-in (client-side)           |
| **Monaco Editor**            | Code artifact rendering                      |
| **React Markdown**           | Markdown message rendering with GFM          |
| **React Syntax Highlighter** | Code block highlighting                      |
| **Framer Motion**            | Animations & transitions                     |
| **Lucide React**             | Icon system                                  |
| **Axios**                    | HTTP client (with credentials)               |

### Key Components

- **`SideBar`** — Conversation list, new chat, agent selection
- **`ChatArea`** — Main message thread & input
- **`ChatInput`** — Message composer with file upload
- **`MessageBubble`** — Rendered AI/user messages with markdown
- **`Artifact`** — Side panel for generated artifacts (code, documents)
- **`BillingDrawer`** — Usage & payment management via Razorpay
- **`LoadingAnimation`** — AI thinking indicator

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB Atlas** account (or any MongoDB URI)
- **Redis Cloud** account at [redis.io](https://redis.io) (free tier works)
- **Firebase** project with Google sign-in enabled
- **Razorpay** account (for billing features — test mode is free)

> Everything runs on free tiers: MongoDB Atlas M0 (data, generated files via GridFS, PDF embeddings), Redis Cloud free, Groq / Gemini free API keys, Tavily free plan, Pollinations (free image generation, no key). AWS S3 and Qdrant are no longer needed.

> **INTERNAL_API_KEY** — generate one random secret (e.g. `node -e "console.log(crypto.randomUUID())"`) and use the same value in every backend service. It protects the service-to-service endpoints (credits, plan updates, saving messages).

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/Orqiva.git
cd Orqiva
```

### 2. Configure environment variables

Each service has its own `.env` file. Create/update the following:

<details>
<summary><b>backend/gateway/.env</b></summary>

```env
PORT=8000
AUTH_SERVICE=http://localhost:8001
CHAT_SERVICE=http://localhost:8002
AGENT_SERVICE=http://localhost:8003
BILLING_SERVICE=http://localhost:8004
FRONTEND_URL="http://localhost:5173"
REDIS_URL="redis://<username>:<password>@<host>:<port>"
INTERNAL_API_KEY=<shared-random-secret>
```

</details>

<details>
<summary><b>backend/services/auth/.env</b></summary>

```env
PORT=8001
MONGODB_URI=<your-mongodb-atlas-connection-string>
REDIS_URL="redis://<username>:<password>@<host>:<port>"
FIREBASE_PROJECT_ID=<your-firebase-project-id>
FIREBASE_CLIENT_EMAIL=<your-service-account-client-email>
FIREBASE_PRIVATE_KEY="<your-service-account-private-key>"
INTERNAL_API_KEY=<shared-random-secret>
```

> Store the Firebase private key with `\n` in place of line breaks and keep it quoted. Do not commit this file.

</details>

<details>
<summary><b>backend/services/chat/.env</b></summary>

```env
PORT=8002
MONGODB_URI=<your-mongodb-atlas-connection-string>
REDIS_URL="redis://<username>:<password>@<host>:<port>"
AGENT_SERVICE=http://localhost:8003   # optional: cleans up files/doc chunks of deleted chats
INTERNAL_API_KEY=<shared-random-secret>
```

</details>

<details>
<summary><b>backend/services/agent/.env</b></summary>

```env
PORT=8003
MONGODB_URI=<your-mongodb-atlas-connection-string>
REDIS_URL="redis://<username>:<password>@<host>:<port>"
GOOGLE_API_KEY=<your-google-genai-key>
GROQ_API_KEY=<your-groq-key>
TAVILY_API_KEY=<your-tavily-key>
AUTH_SERVICE=http://localhost:8001
CHAT_SERVICE=http://localhost:8002
INTERNAL_API_KEY=<shared-random-secret>

# Optional model settings (defaults shown)
GROQ_MODEL=openai/gpt-oss-120b
GEMINI_MODEL=gemini-2.5-flash
CODING_PROVIDER=groq            # groq | gemini | openrouter
OPENROUTER_MODEL=deepseek/deepseek-chat
OPENROUTER_API_KEY=<only-if-CODING_PROVIDER=openrouter>
```

> Generated PDFs, presentations and images are stored in MongoDB GridFS and served at `/api/agent/files/:id` (owner only, links never expire).

</details>

<details>
<summary><b>backend/services/billing/.env</b></summary>

```env
PORT=8004
MONGODB_URI=<your-mongodb-atlas-connection-string>
RAZORPAY_KEY_ID=<your-razorpay-key>
RAZORPAY_KEY_SECRET=<your-razorpay-secret>
AUTH_SERVICE=http://localhost:8001
INTERNAL_API_KEY=<shared-random-secret>
```

</details>

<details>
<summary><b>frontend/.env</b></summary>

```env
VITE_FIREBASE_API_KEY=<your-firebase-api-key>
VITE_SERVER_URL="http://localhost:8000"
VITE_RAZORPAY_KEY_ID=<your-razorpay-key-id>
```

</details>

> **Redis URL** — Get your connection string from the [Redis Cloud console](https://app.redis.io) under your database → **Connect**. The format is `redis://default:<password>@<host>:<port>`.

### 3. Install dependencies & start services

**Backend** — run each service in a separate terminal:

```bash
# Gateway
cd backend/gateway && npm install && npm run dev

# Auth Service
cd backend/services/auth && npm install && npm run dev

# Chat Service
cd backend/services/chat && npm install && npm run dev

# Agent Service
cd backend/services/agent && npm install && npm run dev

# Billing Service
cd backend/services/billing && npm install && npm run dev
```

**Frontend:**

```bash
cd frontend && npm install && npm run dev
```

The app will be available at **http://localhost:5173**.

---

## 📁 Project Structure

```
Orqiva/
├── backend/
│   ├── gateway/                    # API Gateway (port 8000)
│   │   ├── config/
│   │   │   └── redis.js            # Redis Cloud client
│   │   ├── controllers/
│   │   ├── middleware/             # Auth middleware (session check)
│   │   ├── utils/                  # Proxy helpers
│   │   └── index.js
│   └── services/
│       ├── auth/                   # Auth Service (port 8001)
│       │   ├── config/
│       │   │   ├── db.js
│       │   │   ├── firebase.js
│       │   │   └── redis.js        # Redis Cloud client
│       │   ├── controllers/
│       │   ├── models/             # User model
│       │   ├── routes/
│       │   └── index.js
│       ├── chat/                   # Chat Service (port 8002)
│       │   ├── config/
│       │   ├── controllers/
│       │   ├── models/             # Conversation, Message models
│       │   ├── routes/
│       │   └── index.js
│       ├── agent/                  # Agent Service (port 8003)
│       │   ├── agents/             # 8 specialized AI agents
│       │   ├── config/
│       │   │   ├── redis.js        # Redis Cloud client
│       │   │   ├── memory.js       # Conversation memory (Redis)
│       │   │   └── agentLimit.js   # Rate limiting (Redis)
│       │   ├── controllers/
│       │   ├── graph/              # LangGraph workflow
│       │   │   ├── graph.js        # StateGraph definition
│       │   │   ├── router.js       # Intent classifier
│       │   │   └── state.js        # Agent state schema
│       │   ├── routes/
│       │   ├── utils/
│       │   └── index.js
│       └── billing/                # Billing Service (port 8004)
│           ├── config/
│           ├── controllers/
│           ├── models/             # Payment model
│           ├── routes/
│           └── index.js
└── frontend/
    ├── public/
    ├── utils/                      # Firebase config, Axios instance
    ├── src/
    │   ├── components/             # UI components
    │   ├── features/               # API call functions
    │   ├── pages/                  # Page components
    │   ├── redux/                  # Store, slices (user, conversation, message)
    │   ├── styles/
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    └── vite.config.js
```

---

## 🔑 Key API Routes

| Method | Endpoint                                   | Auth | Service | Description                                   |
| ------ | ------------------------------------------ | ---- | ------- | --------------------------------------------- |
| POST   | `/api/auth/login`                          | ✗    | Auth    | Firebase token → session cookie               |
| GET    | `/api/auth/logout`                         | ✗    | Auth    | Clear session                                 |
| GET    | `/api/me`                                  | ✓    | Gateway | Current user (plan, credits)                  |
| GET    | `/api/chat/get-conversations`              | ✓    | Chat    | List conversations (pinned first)             |
| GET    | `/api/chat/create-conversation`            | ✓    | Chat    | Create conversation                           |
| POST   | `/api/chat/update-conversation`            | ✓    | Chat    | Rename / pin (`{id, title?, pinned?}`)        |
| GET    | `/api/chat/get-messages/:id`               | ✓    | Chat    | Messages of an owned conversation             |
| DELETE | `/api/chat/delete-conversation/:id`        | ✓    | Chat    | Delete a conversation and its messages        |
| DELETE | `/api/chat/delete-all-conversations`       | ✓    | Chat    | Delete all of the user's conversations        |
| POST   | `/api/agent/chat`                          | ✓    | Agent   | Send message (multipart, optional `file`)     |
| GET    | `/api/agent/files/:id`                     | ✓    | Agent   | Generated file (`?download=1` to download)    |
| POST   | `/api/billing/create`                      | ✓    | Billing | Create Razorpay order                         |
| POST   | `/api/billing/verify`                      | ✓    | Billing | Verify payment (idempotent)                   |
| GET    | `/api/billing/history`                     | ✓    | Billing | Payment history                               |

> Internal service-to-service endpoints (`/update-plan`, `/deduct-credits`, `/credits/:userId`, `/save-message`, agent `DELETE /conversation/:id`) are not reachable through the gateway and require the `x-internal-key` header.

---

## 🛠 Tech Stack Summary

| Layer        | Technologies                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------- |
| **Frontend** | React 19, Vite 8, TailwindCSS v4, Redux Toolkit, Firebase Auth, Monaco Editor                    |
| **Gateway**  | Express 5, express-http-proxy, cookie-parser, cors, morgan, ioredis                               |
| **Auth**     | Express 5, Firebase Admin SDK, Mongoose, ioredis                                                  |
| **Chat**     | Express 5, Mongoose                                                                                |
| **Agent**    | Express 5, LangGraph, LangChain (Google GenAI, Groq, OpenRouter, Tavily), pdfkit, pptxgenjs, MongoDB GridFS |
| **Billing**  | Express 5, Mongoose, Razorpay SDK                                                                  |
| **Infra**    | MongoDB Atlas (+ GridFS), Redis Cloud (redis.io)                                                  |

---

## 📄 License

ISC

---

<p align="center">
  <b>In production (Arpit Sharma) ... Deployed soon.....</b>
</p>

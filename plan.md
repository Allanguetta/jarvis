# StudyForge — AI-Powered Collaborative Learning Platform
### Evolved from JARVIS | March 2026 | Allan Ogweta

> AI-powered learning platform that generates personalized, bite-sized courses from any topic, uploaded document, or syllabus. Create, share, and study together.

---

## Current Status (March 2026)

### Completed
- [x] Auth (Clerk), PostgreSQL (pgvector), Redis, Claude API, Fastify backend, Next.js frontend
- [x] Document upload + PDF parsing + chunking pipeline
- [x] Curriculum generator (Claude-powered course outline + lesson generation)
- [x] Rich content block system (text, key_term, comparison, callout, diagram, terminal)
- [x] Content block renderer (scrollable lesson viewer)
- [x] Quiz engine (multiple choice + true/false with explanations)
- [x] Flashcard / knowledge card system (SM-2 spaced repetition)
- [x] Progress tracking, XP system, streaks
- [x] Web search (Tavily) + URL scraping (Firecrawl) for course enrichment
- [x] Chat AI assistant alongside learning
- [x] StudyForge design system (dark navy + gold + teal, Space Grotesk, dot-grid)
- [x] DB schema: courses, topics/sections, concepts/lessons, content_blocks JSONB, quiz_questions JSONB
- [x] Course sharing schema (share_code, enrollments, lesson_progress)
- [x] Lesson discussions schema

### In Progress
- [ ] Conversational course builder (multi-step chat flow for course creation)
- [ ] PDF-to-lessons pipeline (Duolingo-style bite-sized chunks from uploaded books)
- [ ] Course sharing UI (share codes, group progress view)
- [ ] Knowledge cards review page
- [ ] Streaks dashboard

### Planned
- [ ] Lesson discussion threads UI
- [ ] Course discovery feed (public courses)
- [ ] Mobile app (Expo/React Native)
- [ ] Voice-based lesson narration (ElevenLabs TTS)
- [ ] AI tutor chat per-lesson (contextual Q&A)
- [ ] Exam mode (timed practice tests)
- [ ] Gamification (leaderboards within friend groups)

---

## Design System

| Token | Value | Usage |
|-------|-------|-------|
| bg | #0B0E17 | Page background |
| surface | #111827 | Sidebar, cards |
| card | #1A1F35 | Elevated cards |
| text | #E8E4DE | Primary text |
| secondary | #8B8A95 | Body text |
| muted | #5A5966 | Labels |
| accent (gold) | #F5B742 | CTAs, highlights |
| teal | #2DD4BF | Secondary accent |
| coral | #F97066 | Warnings |

Fonts: Space Grotesk (body), JetBrains Mono (labels)
Texture: Dot-grid background (24px interval, gold-tinted)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router) + Tailwind CSS v4 |
| Backend | Node.js + Fastify |
| Database | PostgreSQL (pgvector) |
| Cache | Redis |
| AI | Claude Sonnet 4 (Anthropic API) |
| Embeddings | OpenAI text-embedding-3-small |
| Search | Tavily API + Meilisearch |
| Scraping | Firecrawl |
| Auth | Clerk |
| TTS | ElevenLabs |

---

# Legacy JARVIS Plan (Reference)

---

# JARVIS — Personal AI Operating System
### A Complete System Blueprint

> *"Just A Rather Very Intelligent System" — the AI that shows you, not just tells you. Visual-first intelligence for students, engineers, and anyone who learns by seeing.*

---

## Table of Contents

1. [Vision & Philosophy](#1-vision--philosophy)
2. [The Three Pillars](#2-the-three-pillars)
3. [Platform Strategy](#3-platform-strategy)
4. [System Architecture Overview](#4-system-architecture-overview)
5. [Core Modules](#5-core-modules)
   - 5.1 [Search Engine (Voice + Text)](#51-search-engine-voice--text)
   - 5.2 [Spatial Learning Canvas](#52-spatial-learning-canvas)
   - 5.3 [AI Brain (Reasoning Core)](#53-ai-brain-reasoning-core)
   - 5.4 [Memory & Context Engine](#54-memory--context-engine)
   - 5.5 [Tool & Agent Orchestrator](#55-tool--agent-orchestrator)
   - 5.6 [Knowledge Base](#56-knowledge-base)
   - 5.7 [App & API Integration Hub](#57-app--api-integration-hub)
   - 5.8 [AI Audiobook Reader](#58-ai-audiobook-reader)
   - 5.9 [Animation Engine](#59-animation-engine)
6. [Interface Designs](#6-interface-designs)
   - 6.1 [Web App (Windows — Deep Work Mode)](#61-web-app-windows--deep-work-mode)
   - 6.2 [Desktop App (Windows — Native HUD Mode)](#62-desktop-app-windows--native-hud-mode)
   - 6.3 [Android App (On-the-Go Mode)](#63-android-app-on-the-go-mode)
   - 6.4 [Shared UX Principles](#64-shared-ux-principles)
7. [Data Architecture](#7-data-architecture)
8. [Technology Stack](#8-technology-stack)
   - 8.1 [Build vs. Use Decision Map](#81-build-vs-use-decision-map)
   - 8.2 [Specialist Agents & Tools](#82-specialist-agents--tools)
9. [Build Phases (Roadmap)](#9-build-phases-roadmap)
10. [Security & Privacy](#10-security--privacy)
11. [Monetization & Scale](#11-monetization--scale)
12. [Sample Interactions](#12-sample-interactions)
13. [Appendix: Key Design Decisions](#13-appendix-key-design-decisions)

---

## 1. Vision & Philosophy

JARVIS is not a chatbot. It is a **visual-first AI intelligence layer** built for students and engineers — the people who learn complex things and build complex things.

Most AI tools answer in text by default. JARVIS asks a different question first: **can this be better understood if you see it?** If yes — and for most concepts in science, engineering, mathematics, biology, history, and systems thinking, the answer is yes — JARVIS generates a spatial, animated, narrated explanation instead of a paragraph.

This is what schools need. A teacher types "explain photosynthesis to a 10-year-old" — JARVIS returns a 45-second narrated animation of sunlight hitting a leaf, CO₂ flowing in, glucose flowing out. No textbook required. No animator required. No waiting.

This is what engineers need. You're debugging a system architecture, studying for an exam, or designing a new product — JARVIS is the ambient intelligence layer that knows your context, thinks with you spatially, and shows you what it means.

### Who JARVIS Is Built For

**Primary: Students** — from primary school to university. Any concept that can be shown, should be shown. JARVIS makes visual explanations the default, not the exception. Schools license JARVIS as a teaching engine. Students use it as their personal tutor.

**Secondary: Engineers and builders** — people designing systems, writing code, learning new domains, and making complex decisions. JARVIS wraps around their workflow: ambient on the desktop, voice-first on mobile, always connected to their knowledge and tools.

### Core Principles

| Principle | Description |
|-----------|-------------|
| **Visual-First** | Every response passes through a visual decision layer — animate if it can be shown, text only if it can't |
| **Dual Input** | Voice AND text — whichever is faster in the moment |
| **Spatial** | Ideas exist in space — canvas, not chat |
| **Ambient** | Always available — hotkey on desktop, mic button on mobile |
| **Contextual** | Knows your projects, goals, history, and preferences |
| **Proactive** | Surfaces insights and warnings without being asked |
| **Personal** | Learns and adapts to your unique thinking style |
| **Cross-platform** | One brain — three faces: Web, Desktop (Windows), Android |
| **Reader** | Narrates your books intelligently — skipping noise, emphasizing meaning |
| **Publisher** | Every animation is exportable to YouTube — JARVIS is a content engine |

### The Visual Decision Layer — JARVIS's Core Innovation

Every AI assistant today defaults to text. Text is fast to generate but slow to understand. For a student trying to grasp how a neuron fires, or an engineer trying to understand how TCP/IP works, a paragraph is the worst possible answer.

JARVIS runs every query through a visual decision layer before responding:

```
Query arrives (voice or text)
         │
         ▼
  ┌──────────────────────────────────────┐
  │  VISUAL DECISION LAYER               │
  │                                      │
  │  Can this concept be better          │
  │  understood visually?                │
  │                                      │
  │  Signals: process, system, flow,     │
  │  relationship, change over time,     │
  │  spatial structure, cause & effect,  │
  │  mathematical relationship,          │
  │  biological mechanism, cycle...      │
  └──────────┬───────────────────────────┘
             │
      ┌──────┴──────┐
      │             │
     YES            NO
      │             │
      ▼             ▼
  Generate       Text answer
  animation      (still fast,
  + narration    still great)
      │
      ▼
  ┌─────────────────────┐
  │  Live player        │
  │  Canvas node        │
  │  Export to YouTube  │
  └─────────────────────┘
```

This is the feature Anthropic recently introduced in Claude — determining whether something is better shown than told. JARVIS makes this the **default behavior of the entire platform**, applied systematically to every concept that passes through it. The animation engine is not a feature you invoke. It is the way JARVIS thinks.

### The Iron Man Analogy

Tony Stark's JARVIS didn't answer search queries — it *participated in his thinking*. When designing a suit, JARVIS rendered components in 3D space, ran stress simulations, flagged failures, and suggested alternatives. When he was stuck, JARVIS proactively surfaced options.

**That is exactly what we are building:**
- Ask by voice or by typing — whichever is faster in that moment
- JARVIS decides: text or animation — whichever is clearer
- Ideas assembled into explorable spatial structures
- Acts across your digital tools autonomously
- Every animation exportable — JARVIS turns students into YouTube educators

---

Everything in JARVIS is built around three core experiences. All other features exist to serve these three.

### Pillar 1 — Search Partner (Voice + Text)

```
┌─────────────────────────────────────────────────────────┐
│                   SEARCH PARTNER                        │
│                                                         │
│  Input:   🎤 Voice  ──OR──  ⌨️  Text                    │
│                                                         │
│  Sources: 🌐 Web  │  📁 Your Files  │  🧠 Your Memory  │
│                                                         │
│  Output:  🔊 Spoken answer (voice mode)                 │
│           📝 Written answer (text mode)                 │
│           🗺️ Visual answer (canvas mode)               │
│                                                         │
│  Feels like: Alexa × Google × a partner who knows you  │
└─────────────────────────────────────────────────────────┘
```

**How it works:**
- Say `"Hey JARVIS"` or press `Ctrl+Space` → instant activation
- Or just type in the search bar — no wake word needed
- JARVIS searches the web, your documents, and your memory simultaneously
- Speaks back (voice mode) or types back (text mode) — you control which
- Every answer is remembered and can be expanded into the canvas

**What makes it better than Alexa/Google:**
- Alexa answers and forgets. JARVIS remembers.
- Google shows 10 blue links. JARVIS synthesizes a direct answer.
- Neither knows your projects. JARVIS knows everything about what you're building.
- Neither can go deeper. JARVIS chains questions: "tell me more", "compare that to X", "put this on the canvas"

### Pillar 2 — Spatial Learning Canvas

```
┌─────────────────────────────────────────────────────────┐
│                  SPATIAL CANVAS                         │
│                                                         │
│  Input:   🎤 Voice  ──OR──  ⌨️  Text                    │
│                                                         │
│  Output:  Living map of your ideas in 2D/3D space       │
│                                                         │
│  Features:                                              │
│  • Nodes that expand on command                         │
│  • Connections drawn between related ideas              │
│  • Simulations run visually (cost models, timelines)    │
│  • Drag, zoom, annotate, export                         │
│                                                         │
│  Feels like: Tony Stark's holographic lab               │
└─────────────────────────────────────────────────────────┘
```

**The core loop:**
```
Speak/type an idea
        │
        ▼
JARVIS places it as a node on the canvas
        │
        ▼
"Expand this" → JARVIS adds sub-nodes with research
        │
        ▼
"Connect to my UgaPay project" → JARVIS draws relationships
        │
        ▼
"Simulate the cost" → JARVIS builds a model in a panel
        │
        ▼
"Export to Notion" → Done
```

**Why spatial matters for learning:**
Your brain is a spatial organ. It remembers *where* things were on a page, *which* idea connected to *which* other. A flat chat window destroys that structure. A canvas preserves and amplifies it. When learning something complex — a new technology, a business model, a system architecture — seeing it laid out spatially dramatically improves retention and understanding.

### Pillar 3 — Visual-First Animation Engine (The YouTube Competitor)

```
┌─────────────────────────────────────────────────────────┐
│               ANIMATION ENGINE                          │
│                                                         │
│  NOT a feature you turn on.                            │
│  The DEFAULT way JARVIS responds to any concept         │
│  that can be better understood visually.                │
│                                                         │
│  Student: "How does photosynthesis work?"               │
│  → 45-second narrated animation. Auto.                 │
│                                                         │
│  Engineer: "Explain the TCP/IP handshake"               │
│  → Animated flow diagram. Auto.                        │
│                                                         │
│  Teacher: "Show cell division to a 10-year-old"         │
│  → Age-appropriate narrated animation. Auto.           │
│                                                         │
│  Output:  ▶️  Live player (inside JARVIS)               │
│           📤 Export MP4 (→ YouTube, TikTok, Shorts)    │
│           🗺️ Embed as canvas node                      │
│                                                         │
│  Feels like: 3Blue1Brown + Kurzgesagt, in 45 seconds   │
└─────────────────────────────────────────────────────────┘
```

**The market this unlocks:**

Schools cannot afford to produce animations. Khan Academy has some but they're static, pre-made, and can't adapt to a specific question. JARVIS generates on-demand, grade-appropriate, narrated visual explanations for any concept a teacher or student asks about. A primary school teacher with JARVIS has a better visual library than a school with a full media production team.

**The content engine this creates:**

Every animation JARVIS generates is a publishable YouTube video. Students who use JARVIS to learn also become creators — their understanding turns into content. A student studying transformers generates an animation to understand it, exports it, uploads it. That's a YouTube channel running on the output of genuine learning.

**What makes this different from anything that exists:**

- **3Blue1Brown / Manim** — beautiful but requires coding every animation manually. Days per video.
- **Sora / RunwayML** — realistic video but not knowledge-accurate. Can't correctly animate a transformer attention mechanism.
- **Brilliant.org** — hand-crafted interactive lessons. Not generative, not on-demand.
- **Wondering (ex-NotebookLM)** — structured lesson cards. Text and static visuals. No animation generation.

JARVIS generates **pedagogically accurate, narrated, spatial animations in under 60 seconds from a single sentence.** Nothing like this exists at this accessibility level.

---

## 3. Platform Strategy

### One Brain, Three Faces

You don't build three separate systems. You build **one shared backend** and three client interfaces, each optimized for its context.

```
┌──────────────────────────────────────────────────┐
│                 JARVIS BACKEND                   │
│      Node.js API + Memory + Tools + LLM          │
│            Runs once, serves everything          │
│                 Hosted on Railway                │
└──────────┬───────────────┬──────────────────────┘
           │  WebSocket (real-time sync across all)
    ┌──────┴───────┐       │       ┌──────────────┐
    │              │       │       │              │
┌───▼─────┐  ┌────▼────┐  │  ┌────▼──────┐      │
│ WEB APP │  │DESKTOP  │  │  │ ANDROID   │      │
│(Next.js)│  │(Electron│  │  │(Expo/RN)  │      │
│         │  │+ React) │  │  │           │      │
│ Spatial │  │ System  │  │  │Voice-first│      │
│ Canvas  │  │ HUD     │  │  │Always rdy │      │
│ Research│  │ Always  │  │  │On the go  │      │
│ Browser │  │ on top  │  │  │Quick asks │      │
│ Voice + │  │ Hotkey  │  │  │Voice +    │      │
│ Text    │  │ Voice + │  │  │ Text      │      │
│         │  │ Text    │  │  │           │      │
└─────────┘  └─────────┘  │  └───────────┘      │
 Browser       Windows         Android           │
 (any OS)      native       pocket JARVIS        │
└─────────────────────────────────────────────────┘
```

All three share the same memory, conversation history, canvas state, and tools. Switch between them fluidly — start a canvas session in the browser, see it in the desktop HUD, continue researching by voice on Android. Everything stays in sync via WebSocket.

### Platform Feature Split

| Feature | Web (Browser) | Desktop (Electron) | Android |
|---|---|---|---|
| Voice search | ✅ Full | ✅ Full | ✅ Full |
| Text search | ✅ Full | ✅ Full | ✅ Full |
| Spatial Canvas | ✅ Primary | ✅ Full (overlay) | 🔸 View only |
| Deep research sessions | ✅ Primary | ✅ | Secondary |
| Always-on overlay | ❌ | ✅ Floating HUD | ❌ |
| Global hotkey (`Ctrl+Space`) | ❌ | ✅ System-wide | ❌ |
| Background listening | ❌ | ✅ Wake word | ✅ |
| Morning briefing | Secondary | ✅ System notification | ✅ Primary |
| Quick voice questions | ✅ | ✅ | ✅ |
| Document upload | ✅ | ✅ Drag & drop | 🔸 Camera scan |
| Home screen widget | ❌ | ❌ | ✅ |
| System tray icon | ❌ | ✅ | ❌ |
| Offline mode | ❌ | ✅ Local Whisper | ✅ Phase 3 |
| Multi-window support | ❌ | ✅ | ❌ |
| Auto-launch on startup | ❌ | ✅ | ❌ |

### Build Order

```
Week 1-3:   Backend + Web App (voice + text search working)
Week 4-6:   Spatial Canvas skeleton on Web
Week 5-8:   Android App (same backend, voice + text interface)
Week 9-12:  Memory system (JARVIS starts remembering you)
Week 13-20: Tools, agents, integrations
Week 21-26: Full spatial canvas + simulations
Week 27-32: Desktop App — Electron HUD (system-wide hotkey, overlay, tray)
Week 33+:   Audiobook reader, proactive intelligence, polish
```

---

## 4. System Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                         USER INTERFACES                          │
│                                                                  │
│  ┌──────────────────────────┐   ┌─────────────────────────────┐  │
│  │       WEB APP            │   │       ANDROID APP           │  │
│  │  (Next.js — Windows)     │   │   (Expo React Native)       │  │
│  │                          │   │                             │  │
│  │  🎤 Voice input          │   │  🎤 Voice input             │  │
│  │  ⌨️  Text search bar     │   │  ⌨️  Text search bar        │  │
│  │  🗺️ Spatial Canvas      │   │  🔔 Notifications           │  │
│  │  📊 Research panels      │   │  🏠 Home screen widget      │  │
│  └──────────────────────────┘   └─────────────────────────────┘  │
└───────────────────────────┬──────────────────────────────────────┘
                            │ HTTPS + WebSocket
┌───────────────────────────▼──────────────────────────────────────┐
│                      JARVIS GATEWAY                              │
│            Auth (Clerk) │ Rate Limiting │ Session Manager        │
└───────────┬─────────────┬──────────────────┬─────────────────────┘
            │             │                  │
┌───────────▼──┐  ┌───────▼──────┐  ┌───────▼──────────┐
│ SEARCH       │  │ AI REASONING │  │ TOOL/AGENT       │
│ ENGINE       │  │ CORE         │  │ ORCHESTRATOR     │
│              │  │              │  │                  │
│ Voice STT    │  │ LLM Router   │  │ Tool Registry    │
│ Text parser  │  │ Memory inject│  │ Agent Runner     │
│ Query router │  │ Chain-of-Tht │  │ Parallel exec    │
│ TTS output   │  │ Proactive AI │  │ Result merge     │
└──────┬───────┘  └───────┬──────┘  └───────┬──────────┘
       └──────────────────┼─────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────────────┐
│                       CORE DATA LAYER                            │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  ┌────────┐  │
│  │ MEMORY DB   │  │ KNOWLEDGE    │  │ CANVAS     │  │ SEARCH │  │
│  │             │  │ BASE         │  │ STATE      │  │ INDEX  │  │
│  │ pgvector    │  │ Docs + notes │  │ Nodes      │  │ Meili  │  │
│  │ Redis cache │  │ Web cache    │  │ Edges      │  │ search │  │
│  │ User profile│  │ File index   │  │ Simulations│  │        │  │
│  └─────────────┘  └──────────────┘  └────────────┘  └────────┘  │
└─────────────────────────┬────────────────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────────────┐
│                     INTEGRATION HUB                              │
│                                                                  │
│  ┌──────────────────────────┐  ┌──────────────────────────────┐  │
│  │  NATIVE INTEGRATIONS     │  │  SPECIALIST AGENTS           │  │
│  │                          │  │                              │  │
│  │  Tavily · Gmail · GCal   │  │  Firecrawl  — deep crawl     │  │
│  │  GitHub · Notion         │  │  Zerox      — PDF extract    │  │
│  │  Spotify · Maps          │  │  Composio   — 200+ app conns │  │
│  │  M-Pesa · ExchangeRate   │  │  E2B        — code sandbox   │  │
│  │  Your Expense Tracker    │  │  Browser Use— headless web   │  │
│  └──────────────────────────┘  └──────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 5. Core Modules

### 5.1 Search Engine (Voice + Text)

The search engine is the heartbeat of JARVIS. Every interaction — whether spoken or typed — flows through it. It is the Alexa-like experience, but orders of magnitude smarter.

#### Input Modes

**Voice Input**
- Wake word: `"Hey JARVIS"` (desktop) or mic button tap (mobile)
- Speech-to-Text: `Whisper.cpp` running locally on your machine for privacy
- Streaming transcription: starts processing before you finish speaking
- Fallback: `Deepgram API` for longer dictations on Android
- Noise cancellation built in — works in cafes, dorms, outdoors

**Text Input**
- Always-visible search bar (desktop: top of HUD, mobile: bottom bar)
- Instant-as-you-type suggestions from your memory and history
- Supports natural language queries: `"when did I decide about pgvector?"`
- Supports commands: `"/canvas add node React Native"`, `"/search web only"`
- Keyboard shortcut: `Ctrl+Space` to focus search from anywhere on Windows

#### Search Source Routing

When you search, JARVIS queries multiple sources simultaneously and merges results:

```
Your query: "best approach for mobile payment UX"
                │
    ┌───────────┼──────────────┐
    │           │              │
    ▼           ▼              ▼
Web Search   Your Docs    Your Memory
(Tavily API) (uploaded    (past convo
             PDFs/notes)  about UgaPay)
    │           │              │
    └───────────┼──────────────┘
                │
                ▼
        JARVIS synthesizes
        single smart answer
                │
          ┌─────┴─────┐
          │           │
        Voice       Text
       response   response
```

#### Output Modes

**Voice Output (TTS)**
- Technology: `ElevenLabs API` (cloud, best quality) or `Coqui TTS` (local, private)
- Custom JARVIS voice — calm, British, authoritative
- Streaming TTS: starts speaking before full response is generated
- Smart truncation: voice gives 2-3 sentence summary, full text shown on screen

**Text Output**
- Always shown alongside or instead of voice
- Markdown rendered: code blocks, tables, bullet points
- Source citations: `[Web]` `[Memory]` `[Your docs]` shown per claim
- "Expand on canvas" button on every response

**Hybrid Mode (Default)**
- Voice activates → voice answer + text shown simultaneously
- Text activates → text answer only (no voice, unless you ask)
- One toggle to switch between modes per session

#### Query Types JARVIS Handles

| Query Type | Example | Behavior |
|---|---|---|
| Factual | "What is pgvector?" | Web search → synthesized answer |
| Personal | "What did I decide about UgaPay's stack?" | Memory search → recall |
| Research | "Compare M-Pesa and MTN MoMo APIs" | Multi-source → structured comparison |
| Task | "Add a meeting to my calendar for tomorrow 3pm" | Tool execution |
| Exploration | "Help me understand blockchain" | Canvas mode |
| Math/Code | "Convert this SQL to TypeScript" | Code execution → result |
| Realtime | "What's the weather in Kampala?" | Live API → spoken answer |

---

### 5.2 Spatial Learning Canvas

The canvas is the Iron Man experience — a living, interactive map of your ideas and knowledge. Primary on web (Windows), view-only on Android.

#### What It Is

A 2D infinite canvas where JARVIS places, connects, and expands information visually. Built with `React Flow` for the node graph and `Three.js` for 3D visualization when needed.

#### Node Types

| Node Type | Visual | Content |
|---|---|---|
| Idea | 💡 Blue circle | Your raw idea or question |
| Research | 📄 White card | JARVIS's researched answer |
| Code | 💻 Dark panel | Code snippet with syntax highlighting |
| Simulation | 📊 Chart panel | Cost model, timeline, projections |
| Decision | 🔀 Diamond | A fork with pros/cons per path |
| Memory | 🧠 Purple dot | Something recalled from your past |
| Web result | 🌐 Bordered card | Result from web search |
| Warning | ⚠️ Red outline | Risk or issue JARVIS flagged |

#### Spatial Interactions

**By Voice:**
```
"Add a node about React Native performance"
→ JARVIS creates a Research node with content

"Expand the architecture section"
→ JARVIS spawns sub-nodes for each component

"Connect this to my expense app project"
→ JARVIS draws an edge to the relevant existing node

"Run a simulation of this business model"
→ JARVIS creates a Simulation panel with charts

"Zoom out and show me the full picture"
→ Canvas fits all nodes in view
```

**By Text/Click:**
- Type in search bar → result appears as node on canvas
- Double-click node → edit content inline
- Right-click node → context menu: Expand, Simulate, Export, Delete
- Drag nodes → reorganize spatially
- `Ctrl+scroll` → zoom in/out
- Minimap in corner for large canvases

#### Spatial Learning Example

```
"I want to learn how React Native navigation works"

JARVIS builds:
┌───────────────────────────────────────────────────┐
│   [React Native Navigation]                       │
│          │                                        │
│    ┌─────┴──────┐──────────────┐                 │
│    │            │              │                  │
│  [Stack      [Tab          [Drawer               │
│  Navigator]  Navigator]   Navigator]             │
│    │                                              │
│  [How it      [When to       [Code               │
│   works]       use it]       example]            │
│                                                   │
│   [💡 You use Expo → Expo Router is better       │
│    for your setup. Want me to add that?]         │
└───────────────────────────────────────────────────┘
```

JARVIS personalizes even the canvas — it knows you use Expo, so it surfaces Expo-specific advice automatically.

#### Simulation Engine

Inside the canvas, JARVIS runs simulations in dedicated panels:

- **Cost Model**: "If I hire 2 developers at €3,000/month, when do I break even?" → renders a chart
- **Timeline**: "What's a realistic 6-month roadmap for UgaPay?" → Gantt-style visual
- **Risk Matrix**: "What could go wrong with this architecture?" → probability × impact grid
- **Decision Tree**: "Should I use REST or GraphQL?" → branching comparison

---

### 5.3 AI Brain (Reasoning Core)

The brain is the intelligence layer — understanding, reasoning, and generating responses.

#### LLM Router

| Request Type | Model | Reason |
|---|---|---|
| Quick factual search | Claude Haiku | Fast, cheap, accurate |
| Complex reasoning | Claude Sonnet 4 | Best balance |
| Long document analysis | Gemini 1.5 Pro | 1M token context |
| Image / screenshot analysis | Claude (vision) | Native multimodal |
| Code generation | Codestral / DeepSeek | Code-specialized |
| Canvas node generation | Claude Sonnet 4 | Structured JSON output |

#### Context Injection Pipeline

Every LLM request is automatically enriched:

```
[SYSTEM PROMPT — JARVIS identity, tone, capabilities]
        +
[USER PROFILE — Allan, engineering student, projects, preferences]
        +
[LONG-TERM MEMORIES — relevant past conversations and decisions]
        +
[SHORT-TERM CONTEXT — what was said/searched in this session]
        +
[CANVAS STATE — what nodes currently exist, relevant to query]
        +
[RETRIEVED KNOWLEDGE — docs, notes, web results for this query]
        +
[TOOL RESULTS — API responses that ran for this query]
        +
[USER MESSAGE]
```

#### Proactive Intelligence

JARVIS runs background processes that alert you without being asked:

- **Calendar awareness**: 30 min before a meeting → spoken briefing on Android
- **Expense patterns**: anomaly detected → notification
- **Project deadlines**: you set a goal, JARVIS tracks and nudges
- **Learning streaks**: "You haven't reviewed your UgaPay canvas in 5 days"
- **News monitoring**: "A new React Native release dropped — relevant to your project"

---

### 5.4 Memory & Context Engine

This is what makes JARVIS feel alive across months and years of use.

#### Memory Architecture

```
MEMORY TYPES
│
├── Working Memory (current session, Redis)
│   └── Last 20 exchanges, current canvas state, active task
│
├── Episodic Memory (what happened, pgvector)
│   └── "On Feb 12 we discussed UgaPay's payment flow"
│   └── "You decided to use Expo Router over React Navigation"
│
├── Semantic Memory (facts about you, pgvector)
│   └── "You are an engineering student in Germany"
│   └── "Your expense tracker uses Next.js + Supabase"
│   └── "You prefer TypeScript over JavaScript"
│
└── Procedural Memory (how you like things done, pgvector)
    └── "For business ideas, always include market size and risks"
    └── "When explaining code, show a working example first"
    └── "For Canvas sessions, start with a summary node at the top"
```

#### Memory Commands

| What you say | What JARVIS does |
|---|---|
| "Remember this" | Stores explicitly with timestamp |
| "What do you know about UgaPay?" | Recalls all related memories |
| "Forget what I said about X" | Deletes from memory store |
| "What did we discuss last week?" | Retrieves episodic memories by time |
| "Update my stack — I switched to Prisma" | Overwrites outdated memory |

---

### 5.5 Tool & Agent Orchestrator

JARVIS doesn't just answer — it acts.

#### Available Tools

| Category | Tools |
|---|---|
| **Search** | Web search (Tavily), Wikipedia, arXiv, YouTube transcripts |
| **Productivity** | Create Google Doc, send email, add calendar event, Notion page |
| **Development** | Run Python/JS code, GitHub search, npm package lookup |
| **Finance** | Currency exchange rates, expense tracker API, bank statement parse |
| **Media** | Spotify play, weather, maps, news feed |
| **Canvas** | Add node, connect nodes, run simulation, export canvas |
| **Memory** | Store memory, recall memory, search personal docs |

#### Agent Mode

```
You: "Research top fintech APIs for East Africa, compare pricing 
      and documentation, then add a structured comparison to my canvas"

JARVIS agent plan:
  [1] web_search("East Africa fintech payment APIs 2025")
  [2] web_fetch(top 5 results for details)
  [3] web_search("M-Pesa API", "Flutterwave", "Paystack pricing")
  [4] synthesize_comparison(all results)
  [5] canvas_add_node("Fintech API Comparison", structured_data)
  [6] canvas_add_sub_nodes(each API with pros/cons)
  [7] speak("Done — Flutterwave has best docs, M-Pesa has 
             widest Uganda coverage. Canvas updated.")

Execution: ~30 seconds, fully autonomous
```

---

### 5.6 Knowledge Base

JARVIS builds and maintains a personal knowledge store.

#### Sources

**Your Personal Documents**
- PDF upload → parsed, chunked, embedded, searchable
- Google Drive sync → auto-indexes new files
- Screenshots → OCR'd and indexed
- Voice memos → transcribed and stored

**Web Knowledge Cache**
- Searched pages cached for 30 days
- Topic subscriptions: "Monitor news about React Native"
- Research sessions saved to your knowledge base automatically

**Canvas History**
- Every canvas session saved as a searchable document
- "Show me my canvas from when I planned the expense tracker" → recalled

#### Search Across All Sources

```
Query: "What did I learn about biometric auth?"

Memory search        +     Document search
(conversations)            (uploaded files)
         │                       │
         └──────────┬────────────┘
                    │
         Synthesized answer:
         "You researched this on [date] and chose
          expo-local-authentication for Expo projects.
          You also have a PDF on biometric UX patterns —
          want me to pull the relevant section?"
```

---

### 5.7 App & API Integration Hub

#### Communication
- Gmail — read, draft, send, summarize threads
- Google Calendar — schedule, reschedule, daily briefings
- WhatsApp (QR bridge) — read and send messages

#### Development
- GitHub — search code, read issues, check PR status
- Code execution sandbox — run Python and JavaScript safely
- npm registry — package lookups and comparisons

#### Finance
- Your expense tracker app (direct API integration)
- ExchangeRate-API — real-time currency conversion
- M-Pesa / Airtel Money APIs — East Africa focus
- Bank statement PDF parser → structured transactions

#### Knowledge & Productivity
- Notion — read and write pages and databases
- Google Drive — read and index documents
- Meilisearch — fast full-text search across all content

#### Media & Environment
- Spotify — play music by mood, activity, or name
- OpenWeatherMap — current and forecast weather
- Google Maps — directions, place lookup

---

### 5.8 AI Audiobook Reader

Old text-to-speech audiobook converters were dumb — they read everything literally: page numbers, headers, footnotes, copyright notices, publisher addresses, table of contents entries, all in the same flat robotic voice. JARVIS's audiobook reader is fundamentally different. It understands the document before it reads a single word, and it reads like a human narrator would.

#### How It Works

**Step 1 — Document Preprocessing (before playback)**

When you load a book (PDF, EPUB, or plain text), JARVIS runs a full AI analysis of the document structure before reading begins:

```
Book loaded → Claude analyzes the full document
                       │
        ┌──────────────┼──────────────────┐
        │              │                  │
        ▼              ▼                  ▼
  Build reading    Identify noise    Detect structure
  map              elements          elements
        │              │                  │
  What is pure    Page numbers      Chapter headings
  content to      Headers/footers   Section breaks
  be read?        Copyright pages   Definitions
                  Index/TOC         Pull quotes
                  Publisher info    Footnotes
                  ISBN / metadata   Tables / figures
```

The output is a **Reading Map** — a structured JSON document that marks every element in the book with a reading instruction: `READ`, `SKIP`, `SUMMARIZE`, `EMPHASIZE`, or `PAUSE`.

**Step 2 — Smart Reading Rules**

| Element | What JARVIS does |
|---|---|
| Page numbers | Skip silently |
| Running headers / footers | Skip silently |
| Chapter title | Pause 1.5s → read with emphasis → pause 1s |
| Section heading | Pause 0.5s → read clearly → continue |
| Body paragraphs | Read naturally at chosen speed |
| Footnotes | Skip by default, or say "footnote:" + brief version |
| Pull quotes / callouts | Read with slight emphasis |
| Tables | "There's a table here comparing X and Y" + summarize key data |
| Code blocks (tech books) | Read clearly at slower speed, or "code example — skipping" |
| Index | Skip entirely |
| Table of contents | Skip (JARVIS already has this as chapter navigation) |
| Copyright / ISBN page | Skip entirely |
| Bibliography entry | Skip unless you ask for it |
| Figure captions | "Figure: [caption text]" — brief, then continue |
| Definitions (bold terms) | Slight pause + emphasis on the term |
| Chapter epigraphs / quotes | Read beautifully, with a longer pause before and after |

**Step 3 — Narration Engine**

JARVIS uses ElevenLabs to produce a natural, warm narration voice — not the flat monotone of old TTS. The reading map tells the voice engine how to modulate:

```
[CHAPTER_BREAK]     → longer pause + lower pitch intro
[EMPHASIS]          → slightly slower, clearer pronunciation
[DEFINITION]        → pause before the term, emphasize it
[QUOTE]             → slightly softer tone, marked with "quote..."
[STANDARD]          → natural flowing pace at your chosen speed
[SKIP]              → silence, nothing played
[SUMMARIZE_TABLE]   → conversational summary in JARVIS's own words
```

#### Voice Controls During Playback

All controls work by voice — no need to touch the screen while walking, commuting, or working out:

| Command | Action |
|---|---|
| "Hey JARVIS, pause" | Pause playback |
| "Resume" / "Continue" | Resume from exact position |
| "Go back" | Replay last 30 seconds |
| "Skip ahead" | Skip forward 2 minutes |
| "Next chapter" | Jump to next chapter |
| "Previous chapter" | Go back to chapter start |
| "Slower" / "Faster" | Adjust speed (0.75x to 3x) |
| "Explain that" | JARVIS pauses and explains the last concept |
| "Summarize this chapter" | Brief recap of current chapter so far |
| "What chapter am I on?" | JARVIS tells you chapter title + progress |
| "Add to canvas" | Current passage added as a node to your canvas |
| "Remember this" | Bookmark saved with timestamp and quote |
| "Who is [name]?" | JARVIS looks up context about a character/person |
| "Sleep in 20 minutes" | Auto-stop timer set |

#### JARVIS-Specific Intelligence

This is what separates the JARVIS audiobook reader from every other solution:

**Contextual Connections**
As JARVIS reads, it quietly cross-references content with your memory and canvas:

```
Book: "...the concept of product-market fit, first 
       described by Marc Andreessen in 2007..."

JARVIS (brief aside, optional): "This connects to 
your UgaPay canvas — you noted PMF as a phase 2 
milestone. Want me to link this to that node?"
```

This is optional and toggled off by default — you control how interactive the reading experience is.

**Smart Footnote Mode**
Three modes for footnotes, switchable anytime:
- `Silent` — all footnotes skipped (default)
- `Brief` — JARVIS says "footnote: [one sentence summary]"
- `Full` — reads the complete footnote

**Intelligent Chapter Summaries**
At the end of each chapter, JARVIS offers: *"Chapter 4 complete. Want a 30-second summary before I continue?"* You say yes or no — it continues automatically if you don't respond within 5 seconds.

**Reading Memory**
JARVIS remembers exactly where you stopped — across devices. Stop listening on Android while commuting, resume on your PC later. Position is synced to the second.

**Book Notes Saved to Canvas**
At any point, say "add this to my notes" → the current passage, your bookmark, and JARVIS's explanation (if any) are saved as a structured node in your knowledge base, linked to the book.

After finishing a book, you can say "Show me my notes from Atomic Habits" → JARVIS opens a canvas with every bookmark, key concept, and connection you made while reading.

#### Supported Book Formats

| Format | Source | Notes |
|---|---|---|
| PDF | Upload directly | OCR'd if scanned, layout analyzed |
| EPUB | Upload directly | Best format — cleanest structure |
| Plain text (.txt) | Upload | Minimal structure, JARVIS infers chapters |
| Web articles | Paste URL | JARVIS strips ads, nav, and reads content only |
| Google Drive | Connected | Auto-syncs books from your Drive |

> **Note on copyright:** JARVIS reads books you upload yourself. It does not provide or source copyrighted books. You bring the book; JARVIS reads it intelligently.

#### Audiobook Reader UI

**On Android (primary — walking/commuting):**

```
┌─────────────────────────────┐
│  📖 Atomic Habits           │
│  James Clear                │
│                             │
│  Chapter 4 of 20            │
│  ████████░░░░░░░░  42%      │
│                             │
│  ┌───────────────────────┐  │
│  │                       │  │
│  │  "...every action you │  │
│  │   take is a vote for  │  │
│  │   the type of person  │  │
│  │   you wish to become" │  │
│  │                       │  │
│  └───────────────────────┘  │
│                             │
│  ◀◀   ⏸   ▶▶    1.3x  🔖  │
│                             │
│  [🎤 Voice command]         │
│                             │
│  💡 Add to canvas           │
│  📝 Chapter summary         │
└─────────────────────────────┘
```

**On Web (desktop — focused reading session):**

```
┌────────────────────────────────────────────────────────┐
│  📖 Atomic Habits  •  Chapter 4: The Man Who Didn't    │
│     Look Right                             42% ████░   │
├────────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────────────┐  ┌────────────────────────┐  │
│  │   NARRATION          │  │   MY NOTES             │  │
│  │                      │  │                        │  │
│  │  [Current paragraph  │  │  📌 Ch.2: habit loop   │  │
│  │   highlighted as     │  │  📌 identity-based     │  │
│  │   JARVIS reads]      │  │     habits             │  │
│  │                      │  │  📌 2-minute rule      │  │
│  │                      │  │                        │  │
│  │                      │  │  [+ Add to Canvas]     │  │
│  └──────────────────────┘  └────────────────────────┘  │
│                                                        │
│  ◀ Prev Ch   ◀◀ -30s   ⏸ Pause   +30s ▶▶   Next Ch ▶ │
│                                                        │
│  Speed: [0.75] [1.0] [1.3] [1.5] [2.0] [2.5] [3.0]  │
│  Footnotes: [Silent ✓] [Brief] [Full]                 │
│  Connections: [Off] [Notify] [Auto-add ✓]             │
└────────────────────────────────────────────────────────┘
```

#### Integration with the Rest of JARVIS

The audiobook reader is not isolated — it plugs into the full JARVIS system:

- **Memory**: Every book you read is logged. "What books have I read about habits?" → JARVIS recalls all of them with your notes.
- **Canvas**: Notes and bookmarks flow directly into your spatial canvas, linked to projects.
- **Search**: "What did the book say about identity?" → JARVIS searches your reading notes semantically.
- **Proactive**: "You bookmarked a concept from Zero to One last week that's relevant to what you're building now. Want me to surface it?"

---

### 5.9 Animation Engine

This is JARVIS's most powerful differentiator — and its most important module for the school and student market. It is not a feature you invoke. It is the default response behavior when JARVIS determines a concept is better understood visually than described in text.

The inspiration comes directly from what Anthropic built into Claude: the ability to determine whether a response should be shown rather than told. JARVIS applies this principle systematically at platform level, across every query, with full animation generation when the answer is yes.

#### Who This Is For

**Primary school students (ages 6-12):** Photosynthesis. The water cycle. How volcanoes work. Fractions. The solar system. These are concepts every child needs to understand and every teacher struggles to explain without video. JARVIS generates age-appropriate, narrated, simple animations on demand. A teacher asks. JARVIS delivers. No animator needed.

**Secondary and university students (ages 13-25):** Cell division. Fourier transforms. Newton's laws. The TCP/IP handshake. Compound interest. Transformer neural networks. Complex concepts that require seeing the mechanism, not reading about it. JARVIS generates accurate, narrated technical animations in under 60 seconds.

**Engineers and builders:** System architectures, API flows, algorithm visualizations, cost model simulations. JARVIS generates diagrams that move — showing how data flows through a system, how an algorithm sorts a list, how a business model scales.

#### The Visual Decision Layer

Before generating any response, JARVIS evaluates:

```
Is this concept better understood visually?

High-confidence YES signals:
  • Process or mechanism (how X works)
  • System with interconnected parts
  • Change over time (growth, decay, cycle)
  • Spatial relationship (inside, between, through)
  • Mathematical relationship (function, transformation)
  • Cause and effect chain
  • Biological or physical mechanism
  • Flow of data, energy, money, information
  • Comparison of structures or states

Examples → always animate:
  "How does a neuron fire?"
  "What is a Fourier transform?"
  "How does compound interest grow?"
  "Explain the water cycle"
  "Show me how quicksort works"
  "How does HTTPS encryption work?"
  "What happens during cell division?"

Examples → text answer:
  "What year did WWII end?"
  "Who wrote Atomic Habits?"
  "What is the capital of Uganda?"
```

#### Grade-Level Awareness

When JARVIS detects or is told the audience level, it adjusts the animation accordingly:

| Level | Language | Visual complexity | Narration pace | Example |
|---|---|---|---|---|
| Primary (6-12) | Simple words, analogies | Bold colors, big shapes | Slow, friendly | "Imagine the leaf is a little factory..." |
| Secondary (13-18) | Standard terms, some jargon | Labeled diagrams, flows | Moderate | "The chlorophyll molecule absorbs photons at..." |
| University | Full technical vocabulary | Dense, multi-layer | Normal | "The excited electron enters the electron transport chain..." |
| Engineer | Domain-specific | Architecture diagrams | Fast | "The L2 cache sits between the CPU registers and..." |

A teacher can say: *"Explain photosynthesis at primary school level"* and get a completely different animation than an undergraduate biology student asking the same question.

#### Concept Classification

Before generating anything, JARVIS classifies the concept to choose the right renderer:

| Concept Type | Examples | Renderer |
|---|---|---|
| Mathematical / formula | Fourier transform, eigenvalues, derivatives | Manim (Python) |
| Data visualization | Compound interest growth, population curves, sorting algorithms | D3.js |
| 3D spatial / science | DNA replication, black hole gravity, tectonic plates | Three.js |
| System / flow diagrams | TCP/IP handshake, how HTTP works, neural network layers | React Flow + Framer Motion |
| Mixed / narrative | How the internet works, evolution of AI | Custom compositor |

A concept like "explain how a transformer works" uses React Flow for the architecture diagram, D3.js for the attention weight heatmap, and Three.js for the embedding space visualization — all composed into a single multi-scene animation.

#### The Full Generation Pipeline

```
Step 1 — Pedagogical Reasoning (Claude Sonnet)
  Input:  "Explain how a Fourier transform works"
  Output: Lesson plan JSON
  {
    "core_intuition": "Any signal is a sum of sine waves",
    "scenes": [
      { "id": 1, "title": "The Problem", "duration": 18,
        "description": "Show a complex wave, ask: what is this made of?" },
      { "id": 2, "title": "Sine Wave Building Blocks", "duration": 22,
        "description": "Show individual sine waves at different frequencies" },
      { "id": 3, "title": "Decomposition", "duration": 28,
        "description": "Animate the wave breaking apart into components" },
      { "id": 4, "title": "Frequency Domain", "duration": 20,
        "description": "Show the frequency spectrum emerging" },
      { "id": 5, "title": "Real World Uses", "duration": 15,
        "description": "Audio compression, MRI scans, JPEG images" }
    ],
    "renderer": "manim",
    "total_duration": 103
  }

Step 2 — Narration Script (Claude Sonnet)
  Input:  Lesson plan JSON
  Output: Per-scene narration text, timed to animation beats

Step 3 — Animation Code Generation (Claude Sonnet)
  Input:  Scene descriptions + renderer type
  Output: Manim / Three.js / D3.js code per scene

Step 4 — Rendering
  Input:  Animation code
  Output: Rendered frames / video segments
  Method: E2B sandbox (Manim) or browser WebGL (Three.js / D3.js)

Step 5 — Narration Audio (ElevenLabs)
  Input:  Per-scene scripts + timing data
  Output: Audio files synced to animation beats

Step 6 — Composition
  Input:  Video segments + audio files
  Output: Final MP4 or live stream to player
  Method: FFmpeg (server-side) or Web Audio API (browser)
```

#### Generation Modes

**Auto Mode (simplest)**
You say: *"Explain how HTTPS works"*
→ JARVIS picks the concept type, designs all scenes, writes all code, renders, narrates, and plays — fully autonomous. Ready in 30-90 seconds.

**Guided Mode (more control)**
You describe the concept and guide the structure:
- *"Make it 5 scenes, start with a real-world analogy"*
- *"Use a 3D visualization for the encryption part"*
- *"Keep it under 2 minutes"*
→ JARVIS generates to your spec.

**Edit Mode (after generation)**
After watching, you can refine:
- *"Slow down scene 3 — the decomposition part"*
- *"Add a scene showing real-world examples"*
- *"Change the color scheme to blue and white"*
→ JARVIS regenerates only the modified scenes and recomposes.

**From Canvas (most integrated)**
You're building a canvas on transformer architectures. You click a node and say:
- *"Animate this node"*
→ JARVIS generates an animation specifically for that concept, pre-seeded with the context of your entire canvas. The animation is linked back to the node.

#### Animation Player UI

**Web App (primary animation surface):**

```
┌────────────────────────────────────────────────────────────┐
│  🎬 Fourier Transform — Visual Explanation          1:43  │
├────────────────────────────────────────────────────────────┤
│                                                            │
│                                                            │
│         [Animation renders here — full width]             │
│                                                            │
│       Sine waves combining into complex signal...          │
│                                                            │
│                                                            │
├────────────────────────────────────────────────────────────┤
│  Scene: 3 of 5 — "Decomposition"              0:41 / 1:43 │
│  ████████████████░░░░░░░░░░░░░░░░░░░░░░░░  39%            │
│                                                            │
│  [⏮] [◀◀ -10s] [⏸ Pause] [+10s ▶▶] [⏭]    🔊 1.0x      │
│                                                            │
│  [📤 Export MP4]  [🗺️ Add to Canvas]  [✏️ Edit]  [🔁]    │
├────────────────────────────────────────────────────────────┤
│  Scenes:  [1. Problem] [2. Sine Waves] [►3. Decomp]       │
│           [4. Frequency] [5. Real World]                  │
└────────────────────────────────────────────────────────────┘
```

**During playback voice controls:**

| Command | Action |
|---|---|
| "Hey JARVIS, pause" | Pause animation |
| "Explain that in more detail" | JARVIS pauses and elaborates verbally |
| "Redo that scene slower" | Regenerates current scene at 0.6x speed |
| "Skip to the real-world examples" | Jumps to the named scene |
| "Add this to my canvas" | Embeds current frame + full animation as a node |
| "Export this" | Triggers MP4 render and download |
| "Make a longer version" | Regenerates with more scenes and depth |

#### Export to MP4 / YouTube

Every animation can be exported as a production-quality MP4:

```
Export pipeline:
  Animation frames (WebGL / Manim) → FFmpeg compositing
  + Narration audio (ElevenLabs WAV)
  + Optional: background music (royalty-free)
  + Optional: subtitles (auto-generated from narration script)
  → MP4 at 1080p or 4K
  → Download to device
  → Optional: direct YouTube upload via YouTube Data API
```

Export options:
- Resolution: 720p / 1080p / 4K
- Aspect ratio: 16:9 (YouTube), 9:16 (Shorts / TikTok), 1:1 (Instagram)
- Subtitles: on / off / burned-in
- Background music: none / ambient / choose from library
- Branding: optional JARVIS watermark or your own channel branding

#### Canvas Node Integration

Every animation embeds into the spatial canvas as a rich node:

```
┌──────────────────────────────────┐
│  🎬 Fourier Transform            │
│  ┌────────────────────────────┐  │
│  │  [thumbnail — first frame] │  │
│  │        ▶ 1:43              │  │
│  └────────────────────────────┘  │
│  Generated: today                │
│  Linked to: Signal Processing    │
│  canvas node                     │
│  [▶ Play] [✏️ Edit] [📤 Export]  │
└──────────────────────────────────┘
```

Clicking plays inline. The node is linked to related research nodes, memory entries, and other animations on the same topic. Over time, your canvas becomes a rich, interconnected library of visual explanations you've generated and curated.

#### JARVIS as a YouTube Channel Engine

This is the long-term vision: JARVIS doesn't just make animations for your personal learning — it makes animations you can share with the world.

A complete content creation workflow:

```
1. You: "JARVIS, make a YouTube video explaining 
         how Bitcoin mining works"

2. JARVIS generates:
   - Full multi-scene animation (3-5 minutes)
   - Professional narration
   - Auto-generated subtitles
   - Thumbnail (AI-generated image)
   - Video title + description + tags (SEO-optimized)
   - Chapters with timestamps

3. You review, tweak any scenes by voice

4. JARVIS exports to 1080p MP4

5. "Upload to YouTube" → JARVIS uploads via YouTube API
   with the generated title, description, and tags
```

From concept to published YouTube video in under 30 minutes. With consistent output quality. At a cadence no individual creator can match manually.

#### Technical Stack for Animation Engine

| Component | Technology | Purpose |
|---|---|---|
| Concept classification | Claude Sonnet | Chooses renderer + structure |
| Lesson plan generation | Claude Sonnet | Pedagogical scene design |
| Narration script | Claude Sonnet | Per-scene timed scripts |
| Math animations | Manim (Python, via E2B) | 3Blue1Brown-style visuals |
| 3D scenes | Three.js (WebGL) | Spatial science animations |
| Data visualizations | D3.js | Charts, graphs, flows |
| Flow diagrams | React Flow + Framer Motion | System/architecture diagrams |
| Narration audio | ElevenLabs Streaming API | Synced voice narration |
| Video compositing | FFmpeg (server-side) | Merges scenes + audio |
| MP4 export | FFmpeg + Cloudflare R2 | Stores rendered videos |
| YouTube upload | YouTube Data API v3 | Direct channel publishing |
| Subtitle generation | Whisper (transcription) | Auto-captions from narration |
| Thumbnail generation | Claude vision + DALL-E 3 | Auto-generated thumbnails |
| Animation storage | Cloudflare R2 | Caches rendered animations |
| Scene editing | Custom React editor | Post-generation tweaks |

#### Integration with the Rest of JARVIS

- **Search**: "Show me an animation of how pgvector works" → retrieves from library if already generated, or creates new
- **Canvas**: animations embed as nodes, linked to related research and memory
- **Audiobook**: while reading a book, say "animate this concept" → JARVIS generates a visual explanation of what you just read
- **Memory**: every animation you generate is remembered — "show me all animations I've made about machine learning"
- **Agent mode**: JARVIS can plan, generate, and publish a full YouTube video autonomously

---

## 6. Interface Designs

### 6.1 Web App (Windows — Deep Work Mode)

The web app is your deep work environment. The spatial canvas lives here.

#### Layout

```
┌────────────────────────────────────────────────────────────────┐
│ ●  JARVIS                                      [Dark] [⚙] [×] │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  🎤  [───────── Search anything by voice or text ────]  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  ┌──────────────────┐  ┌──────────────────────────────────┐   │
│  │   SIDEBAR        │  │        MAIN PANEL                │   │
│  │                  │  │                                  │   │
│  │  Recent:         │  │  [Canvas / Chat / Research]      │   │
│  │  • UgaPay canvas │  │                                  │   │
│  │  • Expense app   │  │  Switches based on mode:         │   │
│  │  • React Native  │  │  🗺️  Canvas (spatial view)      │   │
│  │                  │  │  💬 Chat (conversation view)     │   │
│  │  Memory:         │  │  📊 Research (structured panels) │   │
│  │  • Projects      │  │                                  │   │
│  │  • Decisions     │  │                                  │   │
│  │  • Preferences   │  │                                  │   │
│  │                  │  │                                  │   │
│  └──────────────────┘  └──────────────────────────────────┘   │
│                                                                │
│  [🎤 Voice] [🗺️ Canvas] [💬 Chat] [📊 Research] [🎬 Animate] [⚡ Agent]   │
└────────────────────────────────────────────────────────────────┘
```

#### Design Language
- Dark background: `#0a0a0f`
- Blue electric accents: `#3b82f6` (Iron Man arc reactor blue)
- Glassmorphism panels with subtle blur
- Smooth animations via Framer Motion
- Monospace font for code, clean sans-serif for content

#### Hotkeys

| Shortcut | Action |
|---|---|
| `Ctrl + Space` | Focus search / activate voice |
| `Ctrl + K` | Command palette |
| `Ctrl + C` | Switch to Canvas mode |
| `Ctrl + R` | Switch to Research mode |
| `Ctrl + /` | Switch to Chat mode |
| `Escape` | Clear / cancel |

---

---

### 6.2 Desktop App (Windows — Native HUD Mode)

The desktop app is the most "Iron Man" experience of all three platforms. It is an always-on, always-visible floating overlay that lives above every other window on your screen. Built with **Electron + React**, it runs natively on Windows, shares the same backend as the web app, but gains capabilities no browser can offer: system-wide hotkeys, background listening, system tray presence, drag-and-drop file handling, and the ability to stay on top of every other window while you work.

#### What Makes It Different from the Web App

The web app is excellent for dedicated JARVIS sessions — when you open a browser tab to research or build a canvas. The desktop app is for **ambient, always-on use** — it's there while you're coding, writing, reading, or in a meeting. You never switch context to use it. You just press a key or speak.

```
You're coding in VS Code:
   Ctrl+Space → JARVIS overlay appears in corner
   "Hey JARVIS, what does useCallback do vs useMemo?"
   → JARVIS answers without you leaving VS Code
   Ctrl+Space → overlay dismisses
   Back to coding in 15 seconds
```

This is the workflow the Iron Man HUD enables — intelligence layered on top of your existing environment, not replacing it.

#### Layout — Compact HUD Mode (default)

Floats in the corner of your screen. Can be dragged anywhere.

```
┌──────────────────────────────────────────────┐
│  ⬡ JARVIS                          [—] [×]  │
├──────────────────────────────────────────────┤
│  🎤 [──── Ask anything ───────────────────]  │
├──────────────────────────────────────────────┤
│                                              │
│  Good afternoon. Currently tracking:        │
│  • EE402 assignment — due in 2 days         │
│  • UgaPay canvas — last updated 3h ago      │
│                                              │
│  Last: "React useCallback vs useMemo" ↗     │
│                                              │
├──────────────────────────────────────────────┤
│  [🗺️ Canvas] [💬 Chat] [📖 Read] [⚡ Agent] │
└──────────────────────────────────────────────┘
```

#### Layout — Expanded Canvas Mode

One click expands JARVIS into a large side panel alongside your other work:

```
┌─────────────────┐  ┌──────────────────────────────┐
│   YOUR WORK     │  │  ⬡ JARVIS — Canvas Mode      │
│  (VS Code /     │  ├──────────────────────────────┤
│   browser /     │  │  🎤 [── Search / command ──]  │
│   anything)     │  ├──────────────────────────────┤
│                 │  │                              │
│                 │  │   [Spatial canvas here]      │
│                 │  │                              │
│                 │  │   Nodes, research, sims      │
│                 │  │   all live beside your work  │
│                 │  │                              │
│                 │  ├──────────────────────────────┤
│                 │  │  Speed: 1.3x  📖 Ch.4/20    │
└─────────────────┘  └──────────────────────────────┘
```

#### Layout — Full Screen Mode

For deep work sessions — canvas fills the whole screen, same as the web app.

#### Exclusive Desktop Features

**System-Wide Global Hotkey**
- `Ctrl+Space` works from *anywhere* on Windows — inside VS Code, Chrome, Word, games, anywhere
- No need to Alt+Tab to JARVIS — it comes to you
- Configurable to any key combination you prefer

**Always-On-Top Mode**
- JARVIS floats above every other window
- Compact HUD stays visible while you work
- Toggle on/off with one click

**System Tray Presence**
- JARVIS icon in Windows system tray (bottom right)
- Right-click → quick actions: mute, settings, last response, open canvas
- Shows status: listening (blue pulse), thinking (spinning), idle (solid)
- Auto-starts with Windows on login

**Background Wake Word Listening**
- Say `"Hey JARVIS"` from anywhere — even with another app in focus
- Completely local (Porcupine runs on-device) — no cloud processing for wake word
- Visual + audio feedback when triggered
- Toggle off when you need silence (gaming, calls)

**Drag-and-Drop File Handling**
- Drag any file onto the JARVIS HUD → instantly analyzed
- Drop a PDF → JARVIS reads it or adds it to your audiobook queue
- Drop an image → JARVIS describes, extracts text, or adds to canvas
- Drop a code file → JARVIS reviews it and gives feedback

**Native System Notifications**
- Morning briefing appears as a Windows notification at 8am
- Click notification → JARVIS opens and reads the full briefing
- Proactive alerts integrate with Windows Action Center
- Do Not Disturb mode syncs with Windows Focus Assist

**Local Whisper STT — Always Available**
- Whisper.cpp runs locally on your Windows machine
- Fastest STT of all three platforms (no network round-trip)
- Works completely offline
- Lower latency than cloud STT — feels more responsive

**Multi-Window Awareness (Phase 2)**
- JARVIS can see which app is currently in focus
- Context-aware suggestions: coding in VS Code → JARVIS offers code help
- Can read text from your clipboard with permission
- Offers to explain selected text with one shortcut

#### Desktop Audiobook Player

The desktop HUD has a persistent mini-player that floats while you work:

```
┌────────────────────────────────────────────┐
│  📖 Atomic Habits — Ch.4          42% ████ │
│  ⏮  ◀◀  ⏸  ▶▶  ⏭    1.3x    🔖  [×]  │
└────────────────────────────────────────────┘
```

Listen to audiobooks while coding, writing, or browsing — the player is always accessible without switching windows.

#### Electron Architecture

```
┌──────────────────────────────────────────────────┐
│                ELECTRON MAIN PROCESS             │
│                                                  │
│  System tray │ Global hotkeys │ Auto-launch      │
│  File watchers │ Window manager │ IPC bridge     │
└────────────────────────┬─────────────────────────┘
                         │ IPC
┌────────────────────────▼─────────────────────────┐
│              ELECTRON RENDERER                   │
│           (React — same codebase as web)         │
│                                                  │
│  HUD UI │ Canvas │ Chat │ Audiobook player       │
│  Reuses web app components (max code sharing)    │
└────────────────────────┬─────────────────────────┘
                         │ HTTPS + WebSocket
┌────────────────────────▼─────────────────────────┐
│              JARVIS BACKEND (Railway)            │
│         Same backend as web and Android          │
└──────────────────────────────────────────────────┘
```

**Key principle:** The Electron renderer reuses as much of the Next.js/React web app as possible. You're not building a third UI from scratch — you're wrapping the existing web UI in a native shell and adding system-level capabilities on top.

---

### 6.3 Android App (On-the-Go Mode)

The Android app is your pocket JARVIS — always ready, voice-first, quick interactions.

#### Layout

```
┌─────────────────────────┐
│  JARVIS          ⚙  🔔  │
├─────────────────────────┤
│                         │
│  Good morning, Allan.   │
│  3 things for today:    │
│  • EE402 assignment due │
│  • Weather: 18°C        │
│  • UgaPay canvas cont.  │
│                         │
├─────────────────────────┤
│                         │
│  Recent searches:       │
│  ┌─────────────────┐    │
│  │ "React Native   │    │
│  │  navigation"    │    │
│  └─────────────────┘    │
│  ┌─────────────────┐    │
│  │ "UgaPay costs"  │    │
│  └─────────────────┘    │
│                         │
├─────────────────────────┤
│                         │
│  ┌───────────────────┐  │
│  │ 🔍 Search JARVIS  │  │
│  └───────────────────┘  │
│                         │
│      ┌────────┐         │
│      │   🎤   │         │
│      │ JARVIS │         │
│      └────────┘         │
│                         │
└─────────────────────────┘
```

#### Key Mobile Features

**Voice-First Interaction**
- Tap the big mic button → speak → hear the answer in your earpiece
- Background listening mode: optional always-on (battery-conscious, processes locally)
- Answers are short and spoken by default — full text with one tap

**Text Search**
- Tap search bar → keyboard → type query
- Results in clean cards, expandable
- "Open in Canvas" sends result to your web app canvas

**Home Screen Widget**
- Small widget with mic button and last JARVIS message
- Quick access without opening the app

**Notifications**
- Morning briefing: 8am spoken summary → tap to hear full version
- Proactive alerts: meeting reminders, deadline nudges, project updates

**Session Continuity**
- Start research on Android → continue on web, full canvas shows mobile research
- Conversation history synced in real-time via WebSocket

---

### 6.4 Shared UX Principles

- **Zero friction**: Voice or text, results in under 2 seconds for cached/memory queries
- **Always show sources**: Every answer shows `[Web]` `[Memory]` `[Docs]`
- **Progressive disclosure**: Short answer first, details on request
- **Consistent memory**: JARVIS always knows who you are and what you're building
- **Dark by default**: Eyes-friendly across all hours

---

## 7. Data Architecture

### Databases

| Data | Database | Why |
|---|---|---|
| User accounts | PostgreSQL | Relational, reliable |
| Conversation history | PostgreSQL | Persistent, queryable |
| Memory embeddings | PostgreSQL + pgvector | Vector search, co-located |
| Canvas state (nodes/edges) | PostgreSQL (JSONB) | Flexible structure |
| Session cache | Redis | Sub-millisecond reads |
| Full-text search index | Meilisearch | Fast, typo-tolerant |
| Files and documents | Cloudflare R2 | Cheap object storage |
| Web search cache | Redis (TTL: 30 days) | Avoid repeat API calls |

### Data Flow — Search Query

```
User speaks/types query
        │
        ▼
Query → embedding vector
        │
    ┌───┴──────────────────────────────┐
    │           │              │       │
    ▼           ▼              ▼       ▼
pgvector    Meilisearch    Web API   Redis
(memory)    (full-text)   (Tavily)  (cache)
    │           │              │       │
    └───┬───────┴──────────────┘───────┘
        │
        ▼
LLM synthesizes unified answer
        │
        ▼
TTS (if voice mode) + text rendered
        │
        ▼
New memory stored (embedding + text)
```

---

## 8. Technology Stack

### 8.1 Build vs. Use Decision Map

JARVIS is an agent in and of itself — it reasons, plans, uses tools, and executes tasks autonomously. That is the definition of an agent. But being an agent doesn't mean building every capability from scratch. The smartest approach is: **build your core differentiators natively, and use specialist agents as tools for everything else.**

Tony Stark didn't build his own steel mill. He used the best materials available and focused his genius on the suit. Same principle here.

```
WHAT JARVIS BUILDS NATIVELY          WHAT JARVIS USES AS TOOLS
─────────────────────────────        ──────────────────────────────────
Voice engine (STT + TTS)             Firecrawl    — deep web crawling
Memory & context system              Zerox/ZeroClaw — PDF/doc extraction
Spatial learning canvas              Composio     — 200+ app integrations
AI reasoning core & LLM routing      E2B          — secure code sandbox
Audiobook reader intelligence        Browser Use  — headless browsing
Search orchestration layer           Tavily       — web search API
Proactive intelligence agents        ElevenLabs   — voice narration
Personal user profile & memory       Deepgram     — cloud STT fallback
Tool & agent orchestrator            Picovoice    — wake word detection
Desktop HUD (Electron shell)         electron-builder — app packaging
Web App (Next.js)                    electron-updater — auto updates
Android App (Expo)
```

**The rule:** If it's about knowing YOU, understanding YOUR context, or creating the JARVIS experience → build it natively. If it's a solved technical problem (scraping, integrations, sandboxing) → use the best specialist tool and ship faster.

---

### 8.2 Specialist Agents & Tools

These are the external agents and specialist tools JARVIS uses internally. To the user, these are invisible — everything still feels like JARVIS. Under the hood, JARVIS is orchestrating the best tool for each job.

#### Firecrawl — Deep Web Crawling

**What it does:** Crawls entire websites and returns clean, structured markdown. Unlike a simple web search that returns snippets, Firecrawl can traverse a full site, follow links, and extract everything.

**Where JARVIS uses it:**
- Deep research mode: "Research everything about Uganda's fintech regulations" → Firecrawl crawls gov sites, news archives, and official documents
- Competitive research: "Map out all of Flutterwave's product offerings" → crawls their full site
- Documentation indexing: "Index the full React Native docs into my knowledge base"

**Why not build it:** Reliable web crawling with JS rendering, rate limiting, anti-bot bypass, and clean markdown extraction is a genuinely hard engineering problem. Firecrawl has already solved it.

```javascript
// How JARVIS calls Firecrawl internally
const result = await firecrawl.crawlUrl('https://bou.or.ug', {
  limit: 50,
  scrapeOptions: { formats: ['markdown'] }
});
// Returns clean markdown → fed to Claude for synthesis
```

---

#### Zerox / ZeroClaw — Intelligent Document Extraction

**What it does:** Uses vision models to extract clean, structured text from PDFs and scanned documents — even complex ones with tables, multi-column layouts, footnotes, and mixed content.

**Where JARVIS uses it:**
- Audiobook preprocessing: extracts clean reading-ready text from uploaded books
- Bank statement parsing: pulls transactions from PDF statements into structured data
- Academic paper processing: handles complex layouts with equations and figures
- Contract/document analysis: accurately extracts clauses from legal PDFs

**Why not build it:** Standard PDF parsers (pdf-parse, pdfjs) fail on scanned documents, complex layouts, and tables. Zerox uses GPT-4V / Claude Vision to understand the document visually — dramatically higher accuracy.

```javascript
// JARVIS uses Zerox for book preprocessing
const { text, structure } = await zerox.process(bookPdf, {
  model: 'claude-sonnet',
  extractStructure: true,  // identifies headers, footnotes, page numbers
  outputFormat: 'markdown'
});
// Clean text → Claude builds Reading Map → ElevenLabs narrates
```

---

#### Composio — App Integration Layer

**What it does:** Provides pre-built, OAuth-handled integrations for 200+ apps including Gmail, Google Calendar, Notion, GitHub, Slack, Linear, Asana, Salesforce, and more. Composio handles the auth flows, token refresh, API versioning, and exposes each integration as a clean tool JARVIS can call.

**Where JARVIS uses it:**
- All productivity integrations: Gmail, Calendar, Notion, GitHub
- Reduces weeks of integration work to hours
- Handles OAuth token management — you never touch refresh tokens manually
- Automatic reconnection when tokens expire

**Why not build it:** Building a robust Gmail integration alone takes 2-3 weeks (OAuth, token refresh, pagination, rate limits, webhook handling). With Composio, it's a few lines. Multiply that across 10+ integrations — Composio saves months.

```javascript
// JARVIS uses Composio for all app integrations
const composio = new ComposioToolSet({ apiKey: process.env.COMPOSIO_KEY });

// All tools available to JARVIS's LLM
const tools = await composio.getTools({
  actions: [
    'GMAIL_SEND_EMAIL',
    'GOOGLECALENDAR_CREATE_EVENT',
    'NOTION_CREATE_PAGE',
    'GITHUB_CREATE_ISSUE',
  ]
});

// Pass directly to Claude — it decides when and how to use them
const response = await claude.messages.create({
  model: 'claude-sonnet-4-20250514',
  tools: tools,
  messages: [{ role: 'user', content: userMessage }]
});
```

---

#### E2B — Secure Code Execution Sandbox

**What it does:** Provides isolated, secure cloud sandboxes where JARVIS can safely execute code — Python, JavaScript, Bash — without any risk to your machine or other users' data.

**Where JARVIS uses it:**
- Running Python code that JARVIS writes for data analysis
- Executing JavaScript snippets for quick computations
- Testing code before showing it to you
- Running simulation calculations (cost models, projections)
- Data transformations on uploaded files (CSV processing, JSON manipulation)

**Why not build it:** Code sandboxing is a serious security problem. Running arbitrary code safely requires containerization, resource limits, network isolation, and timeout handling. E2B has built this infrastructure and provides a simple API. Building it yourself would take months and introduce security risks.

```javascript
// JARVIS runs code safely via E2B
const sandbox = await Sandbox.create({ template: 'base' });

const result = await sandbox.process.startAndWait(
  `python3 -c "
  revenue = 10000 * 12  # 10k users, $12/month
  costs = 3000 + 500    # infra + API costs
  profit = revenue - costs
  print(f'Monthly profit: ${profit}')
  "`
);

await sandbox.kill();
// result.stdout → "Monthly profit: $116500"
// JARVIS speaks this back to you
```

---

#### Browser Use — Headless AI Browsing

**What it does:** An AI-controlled browser that can navigate websites, fill forms, click buttons, and extract information from sites that have no API. It sees websites the way a human does.

**Where JARVIS uses it:**
- Accessing data from sites with no public API
- Checking live prices, availability, or status pages
- Filling out web forms on your behalf
- Monitoring competitor websites for changes
- Accessing content behind simple login walls (with your credentials)

**Why not build it:** Building a reliable AI browser agent with visual understanding, dynamic content handling, and anti-detection measures is extremely complex. Browser Use has solved this.

```javascript
// JARVIS uses Browser Use for sites without APIs
const browser = new BrowserUse();
const result = await browser.run(
  'Go to Uganda Revenue Authority website and find the current VAT rate for fintech services'
);
// Returns extracted data → JARVIS synthesizes answer
```

---

#### The Orchestration Philosophy

JARVIS's Tool Orchestrator treats all of these — native tools AND specialist agents — as interchangeable tools in a unified registry. When you make a request, JARVIS decides which tools to use:

```
User: "Research fintech regulations in Uganda, parse this 
       PDF I uploaded, and add a summary to my Notion"

JARVIS reasoning:
  → Web research needed → use Firecrawl (deep crawl gov sites)
  → PDF uploaded → use Zerox (accurate extraction)
  → Notion write needed → use Composio (NOTION_CREATE_PAGE)
  → Synthesis needed → use Claude Sonnet (native)
  → Memory storage → native pgvector

Execution: all run in parallel where possible
Result: synthesized, stored, and in Notion in ~45 seconds
```

The user never knows which tools ran. It all feels like JARVIS.

---

### Backend (Shared Brain)

| Component | Technology | Notes |
|---|---|---|
| API Server | Node.js + Fastify | Fast, lightweight |
| Realtime | Socket.io (WebSocket) | Web ↔ Android sync |
| Task Queue | BullMQ on Redis | Background agents |
| Database | PostgreSQL + pgvector | Memory + canvas state |
| Cache | Redis | Sessions, search cache |
| Search | Meilisearch | Full-text across all content |
| File Storage | Cloudflare R2 | Documents, voice memos |
| Auth | Clerk | Handles web + mobile auth |
| Hosting | Railway | Easy deploy, WebSocket support |

### AI / ML

| Component | Technology | Notes |
|---|---|---|
| Primary LLM | Claude Sonnet 4 | Best reasoning |
| Fast LLM | Claude Haiku | Quick factual queries |
| Long context | Gemini 1.5 Pro | Document analysis |
| Embeddings | OpenAI text-embedding-3-small | Memory vectors |
| Web Search | Tavily API | Designed for LLM use |
| STT (local) | Whisper.cpp | Runs on Windows PC |
| STT (cloud) | Deepgram | Android fallback |
| TTS | ElevenLabs API | Custom JARVIS voice |
| Wake Word | Picovoice Porcupine | 100% local, sub-50ms |

### Web App (Windows)

| Component | Technology | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | React, SSR capable |
| Styling | Tailwind CSS + Framer Motion | Dark HUD aesthetic |
| Canvas | React Flow + Three.js | 2D nodes + 3D when needed |
| State | Zustand + React Query | Local + server state |
| Voice (browser) | Web Speech API + MediaRecorder | Mic access |
| Charts | Recharts | Simulation panels |
| Markdown | react-markdown + Prism | Code rendering |

### Desktop App (Windows — Electron)

| Component | Technology | Notes |
|---|---|---|
| Shell | Electron 28+ | Native Windows wrapper |
| UI | React (shared with web app) | Maximum code reuse |
| Build | electron-builder | Produces .exe installer |
| Auto-update | electron-updater | Seamless background updates |
| Global hotkey | electron globalShortcut | System-wide `Ctrl+Space` |
| System tray | Electron Tray API | Icon + right-click menu |
| Always-on-top | `win.setAlwaysOnTop(true)` | Floats above all windows |
| Wake word | Picovoice Porcupine (Node binding) | Local, sub-50ms |
| STT | Whisper.cpp (Node binding) | 100% local, fast |
| Notifications | electron-notifications | Windows Action Center |
| Auto-launch | electron-auto-launch | Starts with Windows |
| Drag & drop | Electron `dragover` + `drop` events | File handling |
| IPC | Electron ipcMain / ipcRenderer | Main ↔ Renderer bridge |

### Android App

| Component | Technology | Notes |
|---|---|---|
| Framework | Expo (React Native) | One codebase, easy deploy |
| Voice | expo-av + expo-speech | Mic + TTS |
| Notifications | expo-notifications | Morning briefings |
| Widget | React Native Android widget | Home screen quick access |
| Offline cache | expo-sqlite | Recent queries cached |
| Camera | expo-camera | Document scanning |
| Navigation | Expo Router | File-based routing |
| Audio playback | expo-av | Audiobook streaming + lockscreen controls |

### Animation Engine

| Component | Technology | Purpose |
|---|---|---|
| Concept classification | Claude Sonnet 4 | Chooses renderer + scene structure |
| Lesson plan + script | Claude Sonnet 4 | Pedagogical design + narration text |
| Math animations | Manim via E2B sandbox | 3Blue1Brown-style visuals |
| 3D scenes | Three.js (WebGL, browser) | Spatial science animations |
| Data visualizations | D3.js (browser) | Charts, graphs, flows |
| Flow diagrams | React Flow + Framer Motion | System/architecture animations |
| Narration audio | ElevenLabs Streaming API | Synced voice narration |
| Video compositing | FFmpeg (server, Railway) | Merges scenes + audio → MP4 |
| MP4 storage | Cloudflare R2 | Caches rendered animations |
| YouTube upload | YouTube Data API v3 | Direct channel publishing |
| Subtitles | Whisper (auto-transcription) | Auto-captions from narration |
| Thumbnail generation | DALL-E 3 / Flux | AI-generated video thumbnails |

### AI Audiobook Reader

| Component | Technology | Notes |
|---|---|---|
| PDF parsing | Zerox / ZeroClaw | Vision-based, handles complex layouts |
| EPUB parsing | epub.js | Clean structured extraction |
| Document analysis | Claude Sonnet 4 | Builds the Reading Map |
| Narration | ElevenLabs Streaming API | Natural voice, real-time |
| Reading Map storage | PostgreSQL (JSONB) | Per-book structure cache |
| Position sync | Redis | Cross-device bookmark sync |
| Book storage | Cloudflare R2 | User-uploaded books |
| Lockscreen controls | Android MediaSession API | Hardware button support |

### Specialist Agents (Used as Tools)

| Agent | Provider | Role in JARVIS | Replaces |
|---|---|---|---|
| **Firecrawl** | firecrawl.dev | Deep web crawling for research | Building a custom crawler |
| **Zerox / ZeroClaw** | zerox / zeroclaw | PDF + scanned doc extraction | pdf-parse (far less accurate) |
| **Composio** | composio.dev | 200+ app integrations (Gmail, Notion, GitHub…) | Building each OAuth integration manually |
| **E2B** | e2b.dev | Secure cloud code execution sandbox | Building containerized sandbox infra |
| **Browser Use** | browser-use.com | AI-controlled headless browser for sites with no API | Building a custom Playwright agent |

---

## 9. Build Phases (Roadmap)

### Phase 1 — Search Partner, Both Platforms (Weeks 1-6)
*Goal: Working voice + text JARVIS on web AND Android*

**Week 1-2: Backend Foundation**
- [ ] Node.js + Fastify API server on Railway
- [ ] Claude API integration (text responses)
- [ ] PostgreSQL setup + basic user auth (Clerk)
- [ ] Redis setup for sessions
- [ ] Tavily web search tool integration
- [ ] Composio setup + Gmail and Google Calendar connections
- [ ] E2B sandbox connected to tool registry

**Week 3-4: Web App**
- [ ] Next.js setup with dark HUD design
- [ ] Text search bar → Claude answer → displayed with source tags
- [ ] Voice input via Web Speech API → answer
- [ ] ElevenLabs TTS → spoken answer
- [ ] Hybrid mode toggle (voice + text simultaneously)

**Week 5-6: Android App**
- [ ] Expo project setup
- [ ] Mobile UI with large voice button + text search bar
- [ ] Push notifications setup
- [ ] Real-time session sync (web ↔ Android via WebSocket)
- [ ] Home screen widget (basic)

**Milestone:** You can ask JARVIS anything by voice OR text on both Windows and Android — and get a spoken + written answer with web search

---

### Phase 2 — Memory + Canvas Skeleton (Weeks 7-12)
*Goal: JARVIS remembers you; canvas starts appearing*

- [ ] pgvector memory store with embedding pipeline
- [ ] Long-term memory injection into every query
- [ ] User profile builder (name, projects, preferences)
- [ ] Document upload + PDF parsing + indexing
- [ ] Meilisearch full-text search across personal docs
- [ ] Canvas skeleton on web (React Flow, basic nodes)
- [ ] "Add to canvas" button on every search result
- [ ] Canvas history saved and searchable
- [ ] Android canvas viewer (read-only, pan/zoom)
- [ ] Morning briefing notification (Android, 8am)

**Milestone:** JARVIS knows your projects, remembers past conversations, and you can build basic idea maps on web

---

### Phase 3 — Tool Power + Agent Mode (Weeks 13-20)
*Goal: JARVIS acts, not just answers — using both native tools and specialist agents*

- [ ] Full tool registry system (unified native + specialist agents)
- [ ] Agent mode: autonomous multi-step task execution with planning
- [ ] Firecrawl integration for deep research crawling
- [ ] Composio integrations: Google Calendar, Gmail, Notion, GitHub (all via Composio)
- [ ] E2B code execution sandbox for safe Python/JS running
- [ ] Browser Use for headless browsing of sites with no API
- [ ] Zerox connected to document pipeline for bank statements + uploaded docs
- [ ] Your expense tracker API integration (native)
- [ ] M-Pesa exchange rate + transaction tools (native)
- [ ] Real-time currency conversion across all queries
- [ ] Parallel tool execution (multiple tools run simultaneously)

**Milestone:** Say "Research X using Firecrawl, summarize into Notion via Composio, run the cost model in a sandbox" → JARVIS orchestrates all specialist agents invisibly and delivers the result

---

### Phase 4 — Full Spatial Canvas + AI Audiobook Reader (Weeks 21-30)
*Goal: The Iron Man ideation experience + intelligent reading*

**Canvas (Weeks 21-26):**
- [ ] Full node type system (Idea, Research, Code, Simulation, Decision, Warning)
- [ ] Voice commands to manipulate canvas in real time
- [ ] Simulation engine: cost models, timelines, risk matrix
- [ ] Decision tree builder (voice-driven)
- [ ] System architecture builder (drag-and-drop)
- [ ] Canvas to Notion / PDF export
- [ ] Shared canvases (collaborate with others)
- [ ] 3D view mode (Three.js) for complex node graphs

**AI Audiobook Reader (Weeks 25-30):**
- [ ] PDF + EPUB parser with layout analysis
- [ ] Claude-powered document preprocessing → Reading Map generation
- [ ] Smart skip/read/emphasize rules engine
- [ ] ElevenLabs narration with pacing and tone modulation
- [ ] Voice playback controls (pause, resume, skip, speed)
- [ ] Android audiobook player UI (full-screen, lockscreen controls)
- [ ] Web audiobook player UI (highlighted text + notes panel)
- [ ] Voice commands during playback ("explain that", "add to canvas")
- [ ] Chapter summary generation on demand
- [ ] Reading position sync across Android and web
- [ ] Bookmark → canvas node pipeline
- [ ] Footnote modes (silent / brief / full)
- [ ] Book reading history in memory

**Milestone:** Speak an idea → JARVIS builds a full visual breakdown. Load a book → JARVIS reads it like a human narrator, skipping noise, connecting ideas to your canvas

---

### Phase 4.5 — Desktop App (Weeks 27-32)
*Goal: Native Windows HUD — JARVIS lives above every window on your screen*

- [ ] Electron project setup wrapping the existing React web app
- [ ] System tray icon + right-click quick actions menu
- [ ] Global hotkey `Ctrl+Space` — works from any app, system-wide
- [ ] Always-on-top floating HUD window (compact mode, draggable)
- [ ] Side-panel expanded mode that sits alongside other windows
- [ ] Full-screen canvas mode
- [ ] Background wake word listening via Porcupine (Node.js binding)
- [ ] Local Whisper.cpp STT (Node.js binding) — fastest STT, fully offline
- [ ] Drag-and-drop file handling onto HUD (PDFs, images, code files)
- [ ] Windows system notifications (morning briefings, proactive alerts)
- [ ] Auto-launch on Windows startup
- [ ] Persistent audiobook mini-player pinned to HUD
- [ ] electron-builder packaging → signed .exe installer
- [ ] electron-updater for seamless background auto-updates
- [ ] Full real-time sync with web and Android (same backend, same canvas)

**Milestone:** Press `Ctrl+Space` from anywhere on Windows → JARVIS HUD appears instantly. Say "Hey JARVIS" while coding in VS Code → it answers without you leaving the editor. Your canvas, memory, and audiobook are always one keypress away
*Goal: JARVIS surprises you with useful insights every day*

- [ ] Background monitoring agents
- [ ] Personalized morning briefing (spoken + visual summary)
- [ ] Expense anomaly detection and alerts
- [ ] Project deadline tracking with nudges
- [ ] News curation by your interests (web monitoring)
- [ ] Learning streak tracking for canvas sessions
- [ ] GitHub PR and issue monitoring
- [ ] "What should I focus on today?" daily planner mode

**Milestone:** Every morning, JARVIS gives you a briefing you didn't ask for that's actually useful

---

### Phase 6 — Animation Engine (Weeks 41-54)
*Goal: JARVIS generates spatial animations that compete with YouTube explainers*

**Core engine (Weeks 41-46):**
- [ ] Concept classifier — detects type and picks renderer automatically
- [ ] Pedagogical lesson planner — Claude designs scene structure and flow
- [ ] Narration script generator — per-scene timed scripts
- [ ] Manim integration via E2B sandbox — mathematical animations
- [ ] Three.js scene generator — Claude writes 3D scenes from descriptions
- [ ] D3.js visualization generator — data animations and charts
- [ ] React Flow + Framer animation composer — flow and system diagrams
- [ ] ElevenLabs narration sync — audio locked to animation timing
- [ ] FFmpeg compositor (server-side) — merges scenes + audio → MP4
- [ ] Live animation player UI in web app
- [ ] Scene navigation (jump to any scene by name or number)

**Voice control + editing (Weeks 45-48):**
- [ ] Voice commands during playback (pause, skip, explain, slow down)
- [ ] Post-generation scene editing by voice ("redo scene 3 slower")
- [ ] "Animate this node" command in canvas — generates from canvas context
- [ ] Animation embedded as canvas node with thumbnail + play button

**Export + publishing (Weeks 47-50):**
- [ ] MP4 export pipeline (720p / 1080p / 4K)
- [ ] Aspect ratio options (16:9, 9:16 Shorts, 1:1)
- [ ] Auto-generated subtitles (Whisper)
- [ ] Thumbnail generation (DALL-E 3 / Flux)
- [ ] YouTube title + description + tags generation (SEO-optimized)
- [ ] YouTube Data API upload — direct from JARVIS to your channel
- [ ] Animation library in memory — search all animations you've made

**From audiobook (Weeks 49-52):**
- [ ] "Animate this concept" while listening to a book → generates visual
- [ ] Reading + animation sync — book passage linked to generated animation
- [ ] Animation embedded in book notes in canvas

**Milestone:** Say "Explain how HTTPS works" → JARVIS generates a narrated 90-second spatial animation and plays it live. Say "Export to YouTube" → it uploads with auto-generated title, description, thumbnail, and subtitles. You are now a content creator.

---

### Phase 7 — Polish, Offline, Scale (Weeks 55-65)
*Goal: Product-grade quality across all three platforms, ready to share*

- [ ] Play Store release (Android)
- [ ] Desktop app public release (.exe installer + auto-update)
- [ ] Chrome extension (JARVIS anywhere in any browser, any OS)
- [ ] Custom JARVIS voice clone (ElevenLabs)
- [ ] Offline mode on Android (local Whisper + cached responses)
- [ ] Desktop offline mode (already has local Whisper, extend to full offline)
- [ ] Multi-language: Luganda, Swahili
- [ ] Self-hosting option (Docker Compose — run your own JARVIS backend)
- [ ] Invite friends / multi-user support
- [ ] API for third-party integrations
- [ ] Animation sharing marketplace — share your animations with other JARVIS users

---

## 10. Security & Privacy

### Core Principles

- **Local-first STT** — Whisper runs on your Windows PC; voice never sent to cloud unless you choose
- **Wake word is 100% local** — Porcupine never hits the internet
- **Encrypted at rest** — AES-256 for all stored data
- **Encrypted in transit** — TLS 1.3 everywhere
- **Your data is yours** — never shared with third parties

### Authentication

- Clerk handles auth — Google OAuth + email magic link
- Mobile: biometric unlock (fingerprint on Android)
- API keys in Railway environment variables — never in code

### Voice Privacy

- Voice recordings transcribed and immediately discarded (audio not stored)
- Toggle to switch between local Whisper and cloud STT
- Visual indicator always shows when JARVIS is listening

### Data Ownership

- One-click export of all your data (JSON + markdown)
- Delete account → all data purged within 24 hours
- Self-hosting option for maximum control

---

## 11. Monetization & Scale

### Target Markets

**Market 1 — Students (B2C)**
Individual students at secondary and university level. Personal tutor that shows, not just tells. Generates visual explanations of anything they're studying, helps them build knowledge canvases, exports animations for revision or YouTube.

**Market 2 — Schools and Institutions (B2B)**
The highest-value market. Schools license JARVIS as a teaching engine. Teachers use it to generate visual explanations for any concept, at any grade level, on demand. Replaces expensive media production workflows. Every school that can't afford a full animation team — which is almost all of them — is a potential customer.

**Market 3 — Engineers and Builders (B2C/B2B)**
Individual engineers and technical teams. Ambient AI layer for their workflow. Canvas for architecture and planning. Animation for explaining systems to stakeholders.

### Personal Use (Your Own Instance)

- Free to run if self-hosted on Railway (~$5/month infra)
- API costs: ~$15-40/month (Claude + ElevenLabs + Tavily) for personal use

### Product Tiers (Consumer)

| Tier | Price | Features |
|---|---|---|
| Free | $0 | 50 queries/day, basic memory, text only, 3 animations/month |
| Student | $8/month | Unlimited queries, voice, canvas, 20 animations/month, MP4 export |
| Pro | $20/month | Unlimited animations, audiobook reader, agent mode, YouTube upload |
| Creator | $35/month | All Pro + custom voice, animation library, Shorts export, branding |

### School & Institution Tiers (B2B)

| Tier | Price | Who |
|---|---|---|
| Classroom | $49/month | 1 teacher + up to 35 students |
| School | $299/month | Up to 20 teachers + 600 students, admin panel |
| District | $999/month | Unlimited teachers + students, custom curriculum integration |
| Enterprise / University | Custom | White-label, SSO, LMS integration, dedicated support |

**School features:**
- Teacher dashboard — monitor student queries, save class animations
- Curriculum mode — pre-load syllabus topics, grade-level locked
- Animation library — shared across the school, searchable
- Safe mode — content filtered for age group
- Export packs — teachers export animations as lesson materials
- LMS integration — embeds into Google Classroom, Moodle, Canvas

### Revenue Levers

- School and institution subscriptions (highest LTV, most scalable)
- Consumer subscriptions (student market — high volume, lower price)
- Animation credits (pay-per-animation for free tier)
- Animation marketplace (schools share and sell animation packs)
- API for EdTech companies building on JARVIS animation engine
- White-label animation engine for textbook publishers and EdTech platforms

---

## 12. Sample Interactions

### Voice Search (Alexa Mode — Android)
```
[Walking to class]

Allan: "Hey JARVIS, what's the difference between 
        REST and GraphQL for a mobile app backend?"

JARVIS (spoken, 8 seconds): "For mobile apps, GraphQL 
        is better when your UI needs flexible, nested 
        data — like a social feed. REST is simpler and 
        more cacheable, better for straightforward CRUD. 
        For your expense tracker, REST is probably fine. 
        Want me to add this to your canvas?"

Allan: "Yes, add it to canvas"

JARVIS: "Done — added a comparison node to your 
         Architecture canvas. You'll see it on your PC."
```

### Text Search (Desktop)
```
[Studying on Windows]

Allan types: "best VO2 max training protocols 2025"

JARVIS shows:
  ┌──────────────────────────────────────────┐
  │ 🌐 Web  📊 VO2 Max Training Protocols   │
  │                                          │
  │ The most effective approach combines:    │
  │ • Zone 2 base (3-4x/week, 45-60min)     │
  │ • 4x4 intervals (Norwegian method)       │
  │ • Long slow distance (1x/week)           │
  │                                          │
  │ Sources: [Web: PubMed 2024] [Web: Attia] │
  │                                          │
  │ [🗺️ Open in Canvas] [🔊 Read aloud]     │
  └──────────────────────────────────────────┘
```

### Spatial Ideation (Desktop Canvas)
```
Allan: "JARVIS, I want to plan my UgaPay app. 
        Open a canvas session."

JARVIS: [Canvas opens]
        "UgaPay planning session started. 
         What aspect should we begin with?"

Allan: "Start with the business model"

JARVIS: [Central node + branching sub-nodes appear]
        "I've mapped three revenue models: 
         transaction fee (1.5%), subscription (€2/month), 
         and freemium. Want me to simulate each?"

Allan: "Yes, simulate revenue at 10,000 users"

JARVIS: [Simulation panel with chart appears]
        "At 10,000 active users:
         Transaction fee: €3,200/month
         Subscription: €14,000/month
         Freemium (20% convert): €2,800/month
         
         Subscription wins. Want me to model 
         the acquisition cost next?"
```

### Primary School — Teacher Using JARVIS
```
Teacher: "JARVIS, explain the water cycle 
          to a 9-year-old class."

JARVIS: "Generating — primary level, 
         45 seconds."

[Visual decision layer: YES — cycle, process,
 spatial movement of water through environment]

[Animation: bright colors, friendly narration,
 simple labels — rain falls, soaks into ground,
 rivers flow to ocean, sun heats ocean,
 water rises as vapor, clouds form, rain again]

JARVIS (narrating simply): 
  "Water is always on a journey! 
   When it rains, water falls from clouds
   and soaks into the ground or flows into rivers...
   The sun heats up the ocean and lakes,
   turning water into invisible vapor that floats up...
   High in the sky it cools and forms clouds again.
   And then? It rains! The cycle starts over."

Teacher: "Perfect. Export this for my lesson slides."

JARVIS: "Exported — 'Water Cycle Primary.mp4'
         Also saved to your class animation library."
```

### University Student — Visual-First Response
```
Student: "JARVIS, how does a Fourier transform work?"

[Visual decision layer: YES — mathematical
 transformation, spatial, change over time]

JARVIS: "This one's better shown. Generating..."

[40 seconds later — 5-scene Manim animation plays:
 Complex wave → "what is this made of?" →
 individual sine waves → decomposition →
 frequency spectrum emerging]

JARVIS (narrating): 
  "Any signal — sound, light, radio waves —
   is secretly just a mix of simple sine waves
   at different frequencies. The Fourier transform
   is how we find out which ones, and how much of each..."

Student: "Add that to my signals canvas 
          and export for my study group."

JARVIS: "Canvas node added. MP4 exported.
         [study-group-fourier.mp4 — 1080p, 1:43]"
```

### Animation Engine — Auto Mode
```
Allan: "Hey JARVIS, explain how a transformer 
        neural network works. Make it visual."

JARVIS: "On it — generating a 5-scene animation.
         This will take about 40 seconds."

[Claude classifies: system diagram + data viz
 Designs 5 scenes, writes Three.js + D3.js code,
 E2B renders Manim scenes, ElevenLabs narrates,
 FFmpeg composes → live player opens]

JARVIS: "Ready. 1 minute 43 seconds.
         Scene 1 of 5 — The Attention Problem."

[Animation plays: tokens float as nodes,
 attention weights animate as glowing arrows,
 narration syncs perfectly with each visual]

Allan: "Pause. Explain the attention mechanism more."

JARVIS: [pauses]
        "The attention mechanism lets every token
         'look at' every other token and decide how
         much to focus on it. The query, key, value
         metaphor: imagine you're searching a library.
         Your query is the question, keys are the
         book titles, values are the actual content.
         Dot products measure similarity.
         Resume?"

Allan: "Yes. And add this to my ML canvas."

JARVIS: "Resuming... Canvas node added —
         linked to your Neural Networks section."

[After playback]

Allan: "Export this to YouTube."

JARVIS: "Generating 1080p MP4...
         Creating thumbnail...
         Writing title and description...
         
         Done. Uploading to your YouTube channel.
         
         Title: 'How Transformer Neural Networks Work
                  — Visual Explanation'
         Tags: transformers, neural networks, AI, deep learning
         
         Published: [youtube.com/watch?v=...]"
```

### Animation from Canvas Node
```
[Allan has a canvas node: "Fourier Transform"]

Allan: "Animate this node"

JARVIS: "Generating visual explanation for
         Fourier Transform — using Manim for
         the mathematical visualization."

[40 seconds later — animation appears as
 a sub-node linked to the Fourier Transform node]

JARVIS: "Done — 1 minute 52 seconds.
         Added to your canvas. 
         [▶ Play inline] [📤 Export]"
```
```
[Allan coding in VS Code, studying for EE402]

[Ctrl+Space — HUD appears in corner]

Allan (typing in HUD): "quick — what's the difference 
                        between eigenvalues and singular values?"

JARVIS (text, 2 seconds): "Eigenvalues apply to square matrices 
        and describe how the matrix stretches its own eigenvectors.
        Singular values apply to ANY matrix and describe how it
        stretches space in general — they're the square roots of 
        the eigenvalues of AᵀA. For your EE402 context: 
        eigenvalues for stability analysis, SVD for signal processing.
        [🗺️ Add to canvas]"

[Ctrl+Space — HUD dismisses, back to VS Code in 8 seconds]

---

[Later — drag a PDF onto the HUD]

JARVIS: "Got it — 'Control Systems Lecture 8.pdf' (42 pages).
         Add to knowledge base, open in audiobook reader, 
         or summarize key concepts?"

Allan: "Summarize key concepts"

JARVIS: "Summarizing..." [30 seconds]
        "Lecture 8 covers PID controller tuning: 
         Ziegler-Nichols method for setting Kp, Ki, Kd.
         Main insight: increasing Kd reduces overshoot 
         but amplifies noise. Added to your EE402 canvas.
         [View canvas node]"
```
```
Allan: "JARVIS, deep research Uganda's mobile money 
        regulations, parse this Bank of Uganda PDF 
        I uploaded, run a compliance cost simulation, 
        and put everything in a Notion doc."

JARVIS: "On it — this will take about a minute."

[Behind the scenes:]
  → Firecrawl crawls bou.or.ug + related gov sites
  → Zerox extracts clean text from the uploaded PDF
  → Claude synthesizes both into structured findings
  → E2B runs the compliance cost simulation in Python
  → Composio writes a formatted Notion page
  → pgvector stores all findings in JARVIS memory

JARVIS (60 seconds later): 
  "Done. Here's what I found:

   Uganda's Mobile Money regulations fall under the 
   National Payment Systems Act 2020. Key compliance 
   costs: BoU licensing fee ~$4,500, annual audit ~$2,000,
   escrow requirement 100% of float value.
   
   The simulation shows compliance adds ~$8,200 in 
   year-1 costs to your UgaPay model — pushing 
   break-even to Month 16 instead of 14.
   
   Full report is in your Notion: [link]
   I've also added this to your UgaPay canvas."
```

### Memory Recall
```
Allan: "JARVIS, what did I decide about the 
        authentication approach for my expense app?"

JARVIS: "You decided on Clerk in early February — 
        specifically because it handles both web and 
        mobile from one SDK, and you didn't want to 
        build auth from scratch. You also noted you 
        might switch to Supabase Auth later if you 
        move everything to the Supabase stack.
        
        Want me to pull up the full conversation 
        or add this to your current canvas?"
```

### AI Audiobook Reading
```
[Android, commuting — earphones in]

Allan: "Hey JARVIS, continue Atomic Habits"

JARVIS: "Resuming Chapter 4, The Man Who Didn't 
         Look Right. You're 42% through the book."

[JARVIS begins narrating — skipping page numbers, 
 headers, reading naturally with emphasis on key terms]

JARVIS (narrating): "...every action you take is a 
         vote for the type of person you wish to become.
         No single instance will transform your beliefs,
         but as the votes build up, so does the evidence
         of your new identity..."

Allan: "Hey JARVIS, explain that"

JARVIS: [pauses narration]
        "Clear is saying that identity change comes 
         from accumulated evidence, not a single decision.
         Each small habit is like casting a vote — do it 
         once and it means little, but repeat it 50 times 
         and your brain starts to believe 'this is who I am.'
         It's the opposite of relying on motivation —
         the identity comes after the reps, not before.
         Resume?"

Allan: "Yes, and add that to my canvas"

JARVIS: "Added to your canvas under 'Mental Models.'
         Resuming..."

---

[Later, end of chapter]

JARVIS: "Chapter 4 complete. Want a 30-second summary 
         before I continue?"

Allan: "Yes"

JARVIS: "Chapter 4 argued that the most effective way 
         to change behavior is to focus on who you want 
         to become, not what you want to achieve. Goals 
         are outcomes; identity is the system. Each habit 
         reinforces a self-image — so choose habits that 
         vote for the identity you're building.
         
         Continuing to Chapter 5..."
```

---

## 13. Appendix: Key Design Decisions

### Why Both Voice AND Text?

Voice is fastest when your hands are busy or you're thinking out loud. Text is fastest when you need precision, are in a quiet environment, or want to copy-paste output. Alexa fails because it forces voice-only. Google fails because it's text-only with no memory. JARVIS gives you both, seamlessly, switching between them based on context.

### Why Web + Android (Not iOS First)?

You use Windows + Android. iOS first would be wasted effort and requires a $99 Apple developer fee. Android allows direct APK installation for testing — no review delays. When ready for iOS, Expo builds both from the same codebase with near-zero extra code.

### Why Spatial Canvas?

Because memory is spatial. When you saw Tony Stark interact with JARVIS, what made it feel powerful wasn't the voice — it was that information had *place*. Ideas existed in space, could be grabbed, moved, and connected. That spatial quality transforms research from a list of facts into genuine understanding. Flat chat doesn't create knowledge structures. Canvas does.

### Why Build Your Own vs Using Existing Tools?

No existing tool combines: voice + text search with full web + personal memory, a spatial canvas for ideas, deep personal context (your projects, decisions, preferences), Windows ↔ Android sync, tool execution and agent mode, and East Africa financial integrations (M-Pesa, etc.). You'd need 6 different apps for these features separately. JARVIS makes it one unified system that knows you.

### Why Visual-First Is the Core Innovation, Not Just a Feature

Every AI assistant today defaults to text. This is a product decision, not a technical constraint — text is fast to generate and easy to display. But for learning, text is often the worst format.

A student asking "how does a neuron fire?" learns nothing from a paragraph they have to decode. They learn immediately from watching a neuron fire — the signal traveling down the axon, the synapse releasing neurotransmitters, the next neuron activating. The understanding is instant because the brain processes spatial, animated information differently than sequential text.

Anthropic recognized this and began building Claude to determine whether something is better shown than told. JARVIS takes this insight and makes it the **architectural default of the entire platform** — a visual decision layer that runs on every query before any response is generated.

This is not a feature. It is a philosophy. JARVIS shows you, not just tells you.

### Why Schools Are the Right Market

Schools are the clearest product-market fit for the animation engine. The problem is acute: teachers need visual explanations for hundreds of concepts across a curriculum, they have no time to produce them, and the tools that exist (YouTube, Khan Academy) are static libraries — not on-demand generators.

JARVIS solves this completely. A teacher asks for any concept, at any grade level, and gets a narrated animation in under 60 seconds. The school builds a searchable animation library over time. Students can ask their own questions. The product gets better the more it's used.

The B2B school market also has high LTV, low churn (school-year contracts), and strong word-of-mouth (teachers talk to other teachers). A single district deal is worth more than hundreds of individual consumer subscriptions.

### Why the Animation Engine Can Compete with YouTube

YouTube's best educational channels — 3Blue1Brown, Kurzgesagt, Veritasium — produce content that takes days or weeks per video. The quality is extraordinary but the throughput is low and the cost (human time) is extremely high.

JARVIS's animation engine inverts this. The key insight: animations are code, and Claude can write code. Manim, Three.js, D3.js all render from source code. What previously required "animator writes code by hand" becomes "Claude generates code from a concept description." The bottleneck shifts from creative labor to rendering infrastructure — which is an engineering problem, not a talent problem.

The result: pedagogically accurate, narrated, spatial animations generated in under 60 seconds from a single sentence. The quality won't match a hand-crafted 3Blue1Brown video today — but it will be better than most educational content on YouTube, generated in 1% of the time.

The YouTube angle is also a distribution strategy. Every animation JARVIS generates is a potential piece of content. A single active JARVIS user could publish 5-10 educational videos per week with near-zero marginal effort. That's a content volume no individual creator can sustain manually — but JARVIS makes it trivial.

### Why a Desktop App on Top of the Web App?

The web app requires you to switch context — Alt+Tab to a browser, find the tab, interact. For quick questions while deep in work, that context switch costs 30-60 seconds of focus recovery.

The desktop app eliminates that entirely. `Ctrl+Space` from anywhere is a fundamentally different experience — it's the difference between having a tool you reach for versus an assistant that's always present. The global hotkey + always-on-top HUD is what makes JARVIS feel like the Iron Man system rather than just a good web app.

The Electron approach means you write the UI once (React, shared with the web app) and gain all native Windows capabilities: global hotkeys, system tray, drag-and-drop, local Whisper STT, wake word detection, and auto-launch. The marginal effort is small; the experiential difference is enormous.

### Why JARVIS Is an Agent, Not Just a Chatbot

JARVIS reasons, plans, uses tools, executes tasks autonomously, and loops back on results — that is precisely the definition of an AI agent. The difference from a chatbot is that JARVIS has agency: it can decide *what* to do, *which tools* to use, in *what order*, and *act* — without you specifying each step.

### Why Use Specialist Agents Instead of Building Everything

The core question is: what is your actual competitive advantage? It's not web crawling. It's not OAuth token management. It's not sandboxed code execution. Those are solved engineering problems.

Your competitive advantage is: the memory system that knows you, the spatial canvas that organizes your thinking, the voice experience that feels like your personal JARVIS, the audiobook reader that understands what to skip, and the intelligence that connects all of it to your specific context.

Firecrawl, Composio, E2B, Zerox, and Browser Use exist precisely because these are hard, commodity problems. Using them means you can build 6 months of functionality in 6 weeks — and focus your creative energy on the 20% of JARVIS that no one else can build for you.

### Why Meilisearch for Full-Text Search?

Meilisearch is self-hosted, extremely fast (sub-50ms), typo-tolerant, and free. It handles text search across your documents and conversation history where pgvector handles semantic/vector search. The two complement each other: Meilisearch finds exact keyword matches, pgvector finds conceptually similar content. Both run in parallel on every query.

### Why Railway for Hosting?

WebSocket support out of the box (required for real-time Android ↔ web sync), automatic deploys from GitHub, PostgreSQL and Redis built-in as managed services, affordable for side projects (~$5-20/month), and easy to scale when needed. No Kubernetes configuration required.

---

*Document version: 6.0 | Updated: March 2026 | Author: Allan × Claude*
*Vision: Visual-first AI intelligence for students and engineers*
*Target markets: Schools (B2B) + Students + Engineers*
*Core pillars: Visual-First Animation Engine + Spatial Canvas + Voice+Text Search*
*Platforms: Web + Desktop (Windows) + Android*

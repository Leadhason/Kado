# Kado — Product Specification

---

## 1. Problem Statement

Studying on a laptop requires constant context-switching between a document reader, a music player, a timer, and an AI assistant. That switching is itself a source of distraction and cognitive overhead. StudyOS consolidates all of these into a single application so that the study environment is contained, focused, and uninterrupted.

---

## 2. Core Features

| Feature | Description |
|---|---|
| Document reader | Read uploaded study material inside the app |
| Notes scratchpad | Write and store notes tied to the document being read |
| Music widget | Embed YouTube or Spotify playlists without building a player |
| Pomodoro timer | Simple countdown timer with configurable work/break intervals |
| AI assistant | Q&A, Feynman technique sessions, and concept testing grounded in the uploaded material |

The AI assistant is the primary differentiator. Everything else is commodity; the Feynman/testing loop grounded in the user's own material is what makes StudyOS distinct from having these tools open in separate tabs.

---

## 3. Design Principles

- **Lean over bloated.** Every feature must earn its place. Consolidation is the point; adding features that require their own context defeats the purpose.
- **No gamification.** No streaks, badges, or punitive failure states. Mastery tracking exists to surface what you don't know, not to reward engagement.
- **Understanding over completion.** Progress is measured by concept mastery, not by pages read or sessions logged.

---

## 4. Supported Document Formats

| Format | Rendering approach | Fidelity |
|---|---|---|
| PDF | pdf.js with virtualization for large files | Near-exact; OCR fallback for scanned pages |
| EPUB | epub.js (EPUB is structured HTML, handles reflow natively) | Faithful but reflowable by design, not fixed-layout |
| DOCX | Converted to normalized HTML/JSON via mammoth at parse time | Accurate in content, approximate in layout |
| PPTX | Converted to normalized HTML/JSON at parse time | Accurate in content and slide order, approximate in visual styling |

**Rendering modes:** Large documents (PDFs, EPUBs) require virtualization — only the visible portion is rendered at any time. Small documents (5-slide PPTX) do not. Two rendering modes exist under the hood behind a unified reader UI.

**OCR:** Tesseract.js as a fallback for scanned/image-based PDFs where the text layer is absent or unreadable.

---

## 5. Tech Stack

| Resource | Technology | Reasoning |
|---|---|---|
| File storage | Supabase Storage | Already in use across projects; handles arbitrary file uploads with signed URLs |
| Document parsing | pdf-parse / pdf.js, mammoth (DOCX), pptx XML parser, epub.js | No single library covers all four formats |
| OCR | Tesseract.js | Avoids external API dependency for an edge-case flow |
| Chunking | Application logic (custom) | Hierarchical chunking written in-house; no library needed |
| Embedding | Voyage AI embeddings (via API) | Pairs well with Claude; strong retrieval performance |
| Vector storage | Supabase pgvector extension | Keeps relational data and vectors in one database; avoids Pinecone/Weaviate |
| Relational database | Neon PostgreSQL via Prisma | Existing pattern across all projects |
| LLM inference | Claude via Anthropic API | Long-context support; strong structured evaluation for Feynman sessions |
| Authentication | Clerk | Already in use across projects |
| Frontend rendering | pdf.js, epub.js, normalized HTML for PPTX/DOCX | Format-appropriate rendering per document type |
| Music embeds | YouTube Embed API / Spotify Embed API (iframes) | No player infrastructure needed |
| Background jobs | Vercel Cron (migrate to Inngest or Railway worker if timeouts occur on large documents) | Parsing and embedding are async; UI must not block on them |
| Hosting | Vercel | Consistent with all other projects |

---

## 6. Organizational Structure

### Subjects
The top-level container. A Subject represents one area of study (e.g. "Database design", "Economics"). Everything in the app belongs to a Subject.

### Documents
Each document belongs to exactly one Subject (1:1 relationship via `subject_id` foreign key). No join table. A Subject can have many Documents.

### Notes
Each note belongs to exactly one Document. Since a Document belongs to a Subject, notes are implicitly scoped to both. Notes are free-floating within a document — they record that a note was taken while reading that material, but do not anchor to a specific page or position.

---

## 7. Document Processing Pipeline

```
Upload
  │
  ▼
Store raw file (Supabase Storage) + create DB record (status: processing)
  │
  ▼
Parse & extract (format-specific parser + OCR fallback)
  → Output: structured intermediate representation (JSON tree: document → sections → paragraphs/slides)
  │
  ▼
Chunk & embed
  → Hierarchical chunking (document → section → paragraph level)
  → Each chunk embedded via Voyage AI
  → Chunks stored in pgvector with metadata: document_id, subject_id, position
  → Concept extraction runs on each chunk (LLM call, 2–5 concepts per chunk)
  → Near-duplicate concept check via cosine similarity (threshold ~0.88–0.92)
  → New or merged concepts stored; chunk linked to concept via ConceptChunk join table
  → Document status flips to: ready
  │
  ├── Render path: structured JSON rendered in-browser (pdf.js / epub.js / normalized HTML)
  │   Reading position and progress tracked per session and persisted to Document record
  │
  └── AI path: vector similarity search scoped by document_id or subject_id
      → Top matching chunks assembled into prompt context
      → Claude responds grounded in retrieved chunks
```

**Key principle:** The reader and the AI both consume the same underlying structured content. Reading position (tracked via the reader) constrains what the AI is allowed to retrieve — concepts from material you haven't read yet are excluded from testing scope.

---

## 8. Memory and Retrieval Scoping

One vector store (pgvector) with metadata tagging. No separate stores per scope.

| Context | Retrieval scope | When used |
|---|---|---|
| Reading / Q&A | `document_id` | Default; answers stay grounded in exactly what you're reading |
| Feynman / Testing (single doc) | `document_id` | When session scope is set to document |
| Feynman / Testing (cross-doc) | `subject_id` | When session scope is set to subject; AI can connect ideas across documents |

User can toggle scope manually within a session. Default scope is document (configurable in user preferences).

---

## 9. Concept Layer

### Why concepts, not chunks
Chunks are arbitrary text spans. The same concept (e.g. "ACID properties") can appear across multiple chunks in multiple documents. Mastery tracking at the chunk level would fragment scores and make "do I understand X" unanswerable. Concepts are the correct unit.

### Concept extraction
- Runs at ingestion time alongside chunking, as a one-time LLM call per chunk
- Each chunk yields 2–5 concepts (a short human-readable label per concept)
- Concepts are embedded (same embedding model as chunks) for near-duplicate detection
- Before saving a new concept, a cosine similarity check runs against existing concepts in that subject
- If similarity exceeds the threshold (~0.88–0.92), the new concept is merged into the existing one
- The chunk is linked to the existing (or newly created) concept via the `ConceptChunk` join table

### Concept granularity
Concepts sit at the level of a distinct, testable idea. Not so broad it covers half a chapter ("database design"), not so narrow it's just a definition ("the word ACID stands for..."). The right level: something you could explain completely in a focused Feynman session. Example: "ACID properties and what each guarantees."

### Cross-document consistency
Since all documents within a Subject share one concept pool (scoped by `subject_id`), a concept extracted from a textbook and the same concept from a lecture slide will be merged automatically if their embeddings are close enough. Mastery then accumulates from both.

---

## 10. AI Interaction Modes

### Q&A (reading aid only)
Casual back-and-forth where the user asks the AI a question and it answers, grounded in the current document's chunks. **Q&A does not affect mastery scores.** The AI is doing the demonstrating, not the user. Q&A is purely a reading comprehension aid.

### Feynman sessions (strongest mastery signal)
1. User starts a Feynman session and picks a scope (document or subject)
2. AI selects a concept to work on, prioritizing: weak score, decaying score, or unreviewed
3. AI prompts user to explain the concept in their own words without looking at the source
4. User responds
5. AI evaluates the explanation against the source chunk: **Strong / Partial / Weak**, plus specific feedback on what was right and what was missing
6. If **Strong**: mastery score updates, session moves to next concept
7. If **Partial or Weak**: AI gives targeted feedback on the gap and asks the user to try again — drilling continues until the user reaches Strong or explicitly quits the concept
8. Quitting a concept counts as **Weak** for scoring (no incentive to game it)
9. User can end the session at any time
10. Session ends with a summary: concepts covered, how many reached Strong, how many were quit

### Quick tests (medium mastery signal)
1. Same concept selection logic as Feynman
2. AI generates a question in one of three formats: **multiple choice**, **short answer**, or **fill in the blank**
3. Question format is chosen by the AI based on concept type
4. Multiple choice options are generated fresh each time (prevents pattern memorization)
5. AI evaluates answer: correct / partially correct / incorrect
6. **Unlike Feynman**, quick test does not re-drill on the same concept if wrong — it marks it Weak, updates the score, and moves on
7. A wrong quick test answer is a signal to schedule a Feynman session on that concept, not to repeat the question

### Session concept count
No fixed limit. The user decides when to stop. Session ends whenever the user chooses to end it.

---

## 11. Mastery Scoring Logic

### The score
A float between 0 and 100, stored per user per concept in `MasteryRecord`. Alongside the score is a `status` field:
- `unreviewed` — concept exists but has never been tested. Score is null.
- `active` — at least one Feynman or test interaction has occurred. Score is meaningful.

A concept starts as `unreviewed` (null score) when extracted at ingestion. Status flips to `active` on first interaction.

### Performance ratings
| Result | Performance value |
|---|---|
| Strong | 1.0 |
| Partial | 0.5 |
| Weak | 0.1 |

### Blend formula
Each interaction blends the new performance into the existing score rather than replacing it. History is always preserved.

```
new_score = (current_score × (1 - weight)) + (performance × 100 × weight)
```

| Interaction type | Weight |
|---|---|
| Feynman | 0.4 (higher weight; stronger signal) |
| Quick test | 0.25 (lower weight; weaker signal) |

**Example:** Score is 60. Feynman result is Strong (performance = 1.0, weight = 0.4):
```
(60 × 0.6) + (1.0 × 100 × 0.4) = 36 + 40 = 76
```

**Example:** Same score, Weak result (performance = 0.1):
```
(60 × 0.6) + (0.1 × 100 × 0.4) = 36 + 4 = 40
```

### First interaction
On first interaction (status flips from unreviewed to active), there is no prior score to blend against. First interaction uses a higher weight of **0.6** so the score lands meaningfully rather than barely moving. From the second interaction onward, standard weights apply.

### Decay logic
Decay activates after a concept hasn't been reviewed for a threshold period. Threshold and rate vary by current mastery level.

| Mastery level | Score range | Decay starts after | Rate |
|---|---|---|---|
| Strong | ≥ 75 | 7 days | ~3 pts/day |
| Partial | 40–74 | 4 days | ~4 pts/day |
| Weak | < 40 | 2 days | ~5 pts/day |

**Score floor:** 5. Decay never reaches 0 — you can't completely un-know something you've studied.

**Unreviewed concepts do not decay.** Decay only runs on concepts with status = `active`.

**Decay runs as a background job** (Vercel Cron, daily).

**Decay surfaces in the UI** as "due for review" on the Reviews screen. The user reviews the concept, the score recovers, and the interval resets. This is the spaced repetition loop: strong mastery → longer interval → decay triggers → review → score restored → interval resets.

---

## 12. Notes

- Free-floating within a document (no position anchoring to specific pages or paragraphs)
- Always tied to a document (`document_id` required, not nullable)
- Implicitly tied to a subject through the document
- Subject can be derived via `document.subject_id`; no redundant `subject_id` field on notes
- Displayed in the Notes screen filtered by subject or document
- Also accessible from within the study session view via a collapsible panel

---

## 13. Session Tracking

Each study session (Feynman, test, or reading) creates a `StudySession` record. Reading sessions are created when the user opens a document to read. Feynman and test sessions are created when the user starts a session from the Reviews screen.

**Pomodoro cycles are logged.** Each time a Pomodoro cycle completes within a session, `pomodoro_cycles` on the session record increments. This feeds into Analytics ("you completed 3 Pomodoro cycles this session").

---

## 14. User Preferences (Defaults)

| Preference | Default |
|---|---|
| Default session scope | Document |
| Pomodoro work interval | 30 minutes |
| Pomodoro break interval | 10 minutes |
| Default music player | YouTube |

All preferences are adjustable in the Settings page.

---

## 15. UI Screens

### Onboarding (3 steps)
1. **Welcome** — brief explanation of what the app does, single CTA to get started
2. **Create first subject** — text input for subject name, required before anything else works
3. **Upload first document** — drag-and-drop upload area with skip option; skipping lands the user on the dashboard with an empty-state prompt to upload

### Overview (Dashboard)
- Greeting hero card with a resume CTA for the most recently active document
- Stat row: overall mastery score, active subjects count, sessions this week
- Mastery trend line (weekly)
- Concept strength breakdown (Strong / Partial / Weak / Unreviewed)
- Mastery by subject (horizontal bars)
- Upcoming reviews list (concepts due for review, sorted by urgency)
- Concepts to revisit (weak and overdue)
- Session history log

**Empty state:** stat cards dimmed (showing — not 0), hero card shows document processing status or prompt to upload, no spurious zeros anywhere.

### Subjects
- Continue studying card (most recently active subject, gold-accented border)
- Subject card grid: subject name, document count, mastery progress bar, last-studied timestamp
- New subject affordance (dashed card)

### Document library (inside a subject)
- Flat list (not grid; faster to scan with many documents)
- Each row: format icon, title, format label, page/slide count, last-opened timestamp, read-progress bar
- Processing state shown inline (document not yet openable)
- Upload button

### Study session view
- **Reader** takes the dominant left panel
- **Right rail** stacks (top to bottom): Pomodoro timer (always visible), music widget (always visible), AI assistant (collapsed button, expands on click), Notes (collapsed button, expands on click)
- Breadcrumb at top: Subject → Document title
- Page navigation and progress bar at bottom of reader

### Notes
- Search bar + subject filter dropdown
- Flat list of notes, each showing: subject tag (colour-coded), note content preview, source document and page reference, timestamp

### Reviews & Testing
- Two session launchers: Feynman (dark card, primary) and Quick test (light card, secondary)
- Due for review list: concepts sorted by urgency (overdue in red, due today in amber), each with a Review button and a "Review all" shortcut
- Recent results: concept name, session type, subject, result badge (Strong / Partial / Weak)

### Analytics
- Stat row: overall mastery (with delta), study time, concepts reviewed (of total), streak
- Mastery trend line (weekly, with gradient fill)
- Concept strength breakdown (horizontal bars: Strong / Partial / Weak / Unreviewed)
- Mastery by subject (horizontal bars per subject)
- Session history log

### Settings
- Adjustable user preferences (session scope, Pomodoro intervals, default player)

---

## 16. Data Model

### Enums

```prisma
enum DocumentFormat  { pdf, epub, docx, pptx }
enum DocumentStatus  { processing, ready, failed }
enum SessionType     { feynman, test, reading }
enum SessionScope    { document, subject }
enum SessionStatus   { active, completed }
enum InteractionResult { strong, partial, weak }
enum MasteryStatus   { unreviewed, active }
enum DefaultPlayer   { youtube, spotify }
enum DefaultSessionScope { document, subject }
```

### Tables

#### users
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | Clerk user ID |
| email | String (unique) | |
| name | String | |
| created_at | DateTime | |

#### user_preferences
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| user_id | String (unique FK) | |
| default_session_scope | DefaultSessionScope | default: document |
| pomodoro_work_minutes | Int | default: 30 |
| pomodoro_break_minutes | Int | default: 10 |
| default_player | DefaultPlayer | default: youtube |
| updated_at | DateTime | |

#### subjects
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| user_id | String (FK) | |
| name | String | |
| created_at | DateTime | |
| updated_at | DateTime | |

#### documents
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| subject_id | String (FK) | |
| user_id | String (FK) | |
| title | String | |
| format | DocumentFormat | |
| file_url | String | Supabase Storage reference |
| status | DocumentStatus | default: processing |
| page_count | Int? | null until parsing completes |
| structured_content | Json? | normalized intermediate rep from parser |
| reading_position | Json? | `{ page?, slide?, paragraph? }` |
| reading_progress | Float | default: 0.0 |
| created_at | DateTime | |
| updated_at | DateTime | |

#### chunks
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| document_id | String (FK) | |
| subject_id | String | denormalized for scoped vector queries |
| content | String | raw text of the chunk |
| position | Json | `{ chapter?, section?, page?, slide?, paragraph? }` |
| embedding | vector(1536) | pgvector; queried via $queryRaw |
| created_at | DateTime | |

#### concepts
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| subject_id | String (FK) | |
| name | String | short human-readable label from AI extraction |
| embedding | vector(1536) | used for near-duplicate detection at ingestion |
| created_at | DateTime | |

#### concept_chunks (many-to-many)
| Field | Type | Notes |
|---|---|---|
| concept_id | String (PK, FK) | |
| chunk_id | String (PK, FK) | |

Composite PK on `[concept_id, chunk_id]`.

#### mastery_records
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| user_id | String (FK) | |
| concept_id | String (FK) | |
| status | MasteryStatus | default: unreviewed |
| score | Float? | null when status is unreviewed |
| interaction_count | Int | default: 0 |
| last_reviewed_at | DateTime? | |
| last_decayed_at | DateTime? | |
| created_at | DateTime | |
| updated_at | DateTime | |

Unique constraint on `[user_id, concept_id]` — one record per user per concept.

#### notes
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| user_id | String (FK) | |
| document_id | String (FK) | required; subject derived through document |
| content | String | |
| created_at | DateTime | |
| updated_at | DateTime | |

#### study_sessions
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| user_id | String (FK) | |
| type | SessionType | |
| scope | SessionScope | |
| document_id | String? (FK) | nullable; set when scope is document |
| subject_id | String (FK) | always set |
| status | SessionStatus | default: active |
| pomodoro_cycles | Int | default: 0; increments on each completed cycle |
| started_at | DateTime | |
| ended_at | DateTime? | null while session is active |

#### session_interactions
| Field | Type | Notes |
|---|---|---|
| id | String (PK) | |
| session_id | String (FK) | |
| concept_id | String (FK) | |
| prompt | String | what the AI asked |
| user_response | String | what the user typed |
| ai_evaluation | String | AI feedback text |
| result | InteractionResult | strong / partial / weak |
| attempts | Int | default: 1; Feynman only — tries before Strong or quit |
| quit | Boolean | default: false; true if user bailed instead of reaching Strong |
| score_before | Float? | mastery score before this interaction |
| score_after | Float? | mastery score after this interaction |
| created_at | DateTime | |

---

## 17. Key Architectural Decisions Summary

| Decision | Choice | Reason |
|---|---|---|
| Vector store | pgvector (Supabase) | Avoids a separate vector DB; relational + vectors in one place |
| Retrieval scope | Metadata tags on chunks (document_id + subject_id) | One store, two scopes, no duplication |
| Mastery unit | Concepts (not chunks) | Chunks are text spans; concepts are testable ideas |
| Concept dedup | Cosine similarity at ingestion (~0.88–0.92 threshold) | Prevents near-duplicate concept splintering |
| Score updates | Weighted blend (not replacement) | Preserves history; one bad session doesn't erase good ones |
| Q&A and scoring | Q&A has zero scoring impact | AI is demonstrating, not the user |
| Feynman drilling | Repeats until Strong or user quits | Quitting = Weak; no incentive to game |
| Notes anchoring | Tied to document, not position | "I took this while reading X" is enough context |
| Decay floor | 5 (not 0) | You can't completely un-know something studied |
| Background jobs | Vercel Cron (Inngest/Railway if timeouts occur) | Parsing/embedding/decay are all async |
| Document rendering | Format-specific (pdf.js / epub.js / normalized HTML) | No single renderer covers all four formats faithfully |
| PPTX/DOCX rendering | Convert to normalized HTML/JSON at parse time | Native browser rendering of these formats is not viable |

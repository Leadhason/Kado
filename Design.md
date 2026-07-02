# Kado — UI/UX Design Specification
### Instructions for the AI Development Agent

This document is the single source of truth for how Kado looks, feels, and behaves. Follow every rule here precisely. Do not introduce components, patterns, colors, or layouts that are not specified. When in doubt, do less — this app's value is in restraint.

---

## 1. Design Philosophy

**The material is the hero.** Every screen exists to support studying, not to impress the user with its own complexity. The UI should recede into the background and let the content (documents, AI responses, notes) come forward.

**Flat and smooth.** No gradients, no drop shadows, no glass morphism, no neumorphism. Depth is communicated through subtle background fills and typographic hierarchy only.

**Elegant restraint.** One accent color used sparingly. Structure through spacing and typography, not decorative elements. If something can be removed without losing meaning, remove it.

**Not an AI toy, not a dashboard.** Do not make this look like a generic SaaS dashboard or an AI chatbot product. It should feel like a premium reading and learning environment that happens to have intelligence built in.

---

## 2. Color System

### Light Mode

| Token | Value | Usage |
|---|---|---|
| `--base` | `#F7F5F0` | Page background |
| `--surface` | `#EDEBE5` | Cards, panels, inputs, rows |
| `--surface-hover` | `#E5E2DB` | Card/row hover state |
| `--border` | `#E0DDD6` | All borders and dividers |
| `--border-strong` | `#D0CEC8` | Dashed borders, stronger dividers |
| `--text-primary` | `#1A1917` | Headings, body text, active nav |
| `--text-secondary` | `#3D3B37` | Document body text |
| `--text-muted` | `#888680` | Metadata, timestamps, placeholders |
| `--text-faint` | `#AAA89F` | Labels, inactive nav, hints |
| `--accent` | `#C4940A` | Ochre — progress fills, active states, CTAs, links |
| `--accent-dark` | `#1A1917` | Primary buttons, dark pill elements |
| `--success` | `#0F6E56` | Strong mastery, correct answers, completed |
| `--warning` | `#C4940A` | Partial mastery, due concepts |
| `--danger` | `#D85A30` | Weak mastery, overdue, wrong answers |

### Dark Mode

| Token | Value | Usage |
|---|---|---|
| `--base` | `#0E0E0C` | Page background |
| `--surface` | `#111110` | Sidebar, secondary surfaces |
| `--surface-2` | `#1C2422` | Cards, active states |
| `--border` | `#252522` | All borders and dividers |
| `--border-strong` | `#2E2E2A` | Stronger dividers |
| `--text-primary` | `#F0EDE6` | Headings, body text, active nav |
| `--text-secondary` | `#9E9B94` | Document body text |
| `--text-muted` | `#4A4A45` | Metadata, timestamps |
| `--text-faint` | `#3A3A36` | Labels, inactive nav |
| `--accent` | `#5B8A7A` | Sage — progress fills, active states, links |
| `--accent-dark` | `#F0EDE6` | Primary buttons in dark mode |
| `--success` | `#2D9E7A` | Strong mastery, correct |
| `--warning` | `#C4940A` | Partial mastery, due concepts |
| `--danger` | `#D85A30` | Weak mastery, overdue, wrong |

### Rules
- Never use pure black (`#000`) or pure white (`#FFF`) anywhere.
- The accent color (`--accent`) must appear on no more than 2–3 elements per screen at any time.
- Never use the accent color for decorative purposes — only for interactive or meaningful signal elements.
- Status colors (success, warning, danger) are used only for mastery/result indicators, never for general UI decoration.

---

## 3. Typography

### Font Stack
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```
Use Inter. Fall back to system sans-serif. Never use a serif or monospace font anywhere in the UI (document content is an exception if EPUB/PDF uses embedded fonts, but all UI chrome stays sans-serif).

### Scale

| Role | Size | Weight | Color | Usage |
|---|---|---|---|---|
| Page title | 16px | 500 | `--text-primary` | Screen headings (Subjects, Notes, etc.) |
| Section heading | 15px | 500 | `--text-primary` | Card headings, widget titles |
| Document heading | 17px | 500 | `--text-primary` | Chapter/section titles inside the reader |
| Body | 13px | 400 | `--text-secondary` | Document body text, card content |
| UI body | 13px | 400 | `--text-primary` | General interface text |
| Small | 12px | 400 | `--text-muted` | Metadata, timestamps, secondary info |
| Micro | 11px | 400 | `--text-faint` | Hints, character counts, tertiary info |
| Label | 10px | 500 | `--text-faint` | Section labels, uppercase category tags |
| Nav link | 12px | 400 | `--text-faint` | Inactive nav items |
| Nav link active | 12px | 400 | `--text-primary` | Active nav item |

### Rules
- Section labels (e.g. "In progress", "Database design" as a category) are always `10px / 500 / uppercase / letter-spacing: 0.07em`.
- Line heights: headings `1.4`, body text `1.7–1.8`, UI elements `1.0`.
- Never use font weights below 400 or above 500 in the UI (600+ reads as heavy and loud).
- Numeric values (timer, scores, counts) use `font-variant-numeric: tabular-nums` to prevent layout shift.

---

## 4. Spacing System

Use an 8px base unit. All padding, margin, and gap values must be multiples of 4px.

| Token | Value | Usage |
|---|---|---|
| `xs` | 4px | Tight internal gaps (icon to label) |
| `sm` | 8px | Gap between list items, internal card padding |
| `md` | 12px | Standard gap between cards, form elements |
| `lg` | 14–16px | Card padding, section spacing |
| `xl` | 20–24px | Page padding, section separation |
| `2xl` | 28–32px | Reader padding, major section breaks |

---

## 5. Border Radius

| Element | Radius |
|---|---|
| Page container / app shell | 12px |
| Cards | 10px |
| Buttons | 8px |
| Pills / badges / tags | 20px (fully round) |
| Inputs | 6–8px |
| Small elements (dots, icons) | 50% (circle) or 6px |
| Progress bars | 2px |

---

## 6. Navigation

### Global Top Nav
Present on all screens except active study sessions (reader, Feynman, quick test).

**Structure (left to right):**
1. Logo — "StudyOS" — `13px / 500 / --text-primary / letter-spacing: 0.02em`
2. Nav links — `Overview | Subjects | Notes | Reviews | Analytics` — `12px`, inactive `--text-faint`, active item gets `background: --surface` and `color: --text-primary`, `border-radius: 6px`, `padding: 5px 12px`
3. Right side — AI pill + Settings icon

**AI pill:**
- Background `--text-primary`, text `--base`, `font-size: 11px`, `padding: 4px 12px`, `border-radius: 20px`
- Contains a sparkles icon + "AI" label
- Clicking the AI pill from any screen opens a global AI assistant modal (scoped to the current subject if one is active, otherwise general)

**Settings icon:**
- `28px × 28px` circle, `border: 0.5px solid --border`, icon color `--text-faint`

**Nav height:** 44px. `border-bottom: 0.5px solid --border`.

### Session Nav (study session screens only)
Replaces the global nav during active reading, Feynman, quick test, and session summary.

**Structure:**
- Left: breadcrumb — `Subject name → Document/screen name` — `12px`, subject in `--text-faint`, current page in `--text-primary / 500`
- Right: timer pill + optional controls + End session/test button

**Timer pill:**
- Dark pill `background: --text-primary`, `color: --base`, shows `MM:SS`
- Contains a pause/play icon that toggles on click
- Paused state: icon changes to play, pill stays dark

**End session/test button:**
- `font-size: 11px`, `color: --text-faint`, `border: 0.5px solid --border`, `border-radius: 6px`, `padding: 4px 10px`

---

## 7. Component Library

### Buttons

**Primary button:**
- `background: --text-primary`, `color: --base`, `font-size: 12px`, `padding: 10px 16px`, `border-radius: 8px`, `border: none`
- Hover: slight opacity reduction (0.9)
- Used for the single most important action on a screen

**Secondary button:**
- `background: --base`, `color: --text-primary`, `font-size: 12px`, `padding: 10px 16px`, `border-radius: 8px`, `border: 0.5px solid --border`
- Hover: `background: --surface`

**Ghost/text button:**
- No background, no border, `color: --text-faint`, `font-size: 11–12px`
- Used for skip, quit, cancel actions

**Upload button:**
- Same as primary button but with an upload icon prefix

**Never use:**
- Colored buttons (blue, green, red) — color is reserved for status signals, not interactive controls
- Buttons with gradients or shadows

### Inputs

```css
font-size: 13px;
padding: 8px 12px;
border-radius: 6–8px;
border: 0.5px solid var(--border);
background: var(--base);
color: var(--text-primary);
outline: none;
```
Focus state: `border-color: --text-primary`.
Placeholder: `color: --text-faint`.

### Textareas
Same as inputs. `resize: none`. `min-height` defined per context (AI input: 80px, Feynman answer: 120px).

### Select / Dropdown
Same visual as inputs. Native `<select>` element styled to match. `color: --text-muted` when showing default option.

### Cards
```css
background: var(--surface);
border-radius: 10px;
padding: 14px;
```
No border by default. Hover state on clickable cards: `background: --surface-hover`. No shadows.

### Format Badges
Colour-coded pill labels showing document format. Always `font-size: 10px / 500 / padding: 2px 7px / border-radius: 4px`.

| Format | Background | Text |
|---|---|---|
| PDF | `#FEF6E7` | `#C4940A` |
| EPUB | `#EDFAF5` | `#0F6E56` |
| PPTX | `#EEF0FE` | `#4A5CC4` |
| DOCX | `#F0EFFF` | `#6E5CC4` |

### Mastery / Result Badges
Pill badges used in session summaries, review lists, and concept tracking.

| Result | Background | Text |
|---|---|---|
| Strong | `#EDFAF5` | `#0F6E56` |
| Partial | `#FEF6E7` | `#C4940A` |
| Weak | `#FDECEA` | `#D85A30` |
| Unreviewed | `--surface` | `--text-faint` |

### Progress Bars
- `height: 2px` (thin, in reader and cards)
- `height: 3px` (medium, in analytics)
- `height: 6px` (thick, in analytics breakdowns)
- `background: --border` (track), fill color varies by context
- `border-radius` matching height ÷ 2

### Section Labels
Uppercase micro-labels used above groups of content:
```css
font-size: 10px;
font-weight: 500;
color: var(--text-faint);
text-transform: uppercase;
letter-spacing: 0.07em;
margin-bottom: 8px;
```

### Concept Tag
Inline tag showing which concept a question or evaluation is about:
```css
display: inline-flex;
align-items: center;
gap: 5px;
background: var(--surface);
border-radius: 20px;
padding: 3px 10px;
font-size: 11px;
color: var(--text-muted);
```
Contains a small tag icon.

### Attempt Dots (Feynman only)
A row of small circles indicating how many attempts have been made on a concept.
- `width: 7px / height: 7px / border-radius: 50%`
- Empty: `background: --border`
- Completed attempt: `background: --accent`
- Current attempt: `background: --text-primary`

### Panel Toggle (Study session rail)
A collapsible section header used for AI assistant and Notes in the study session right rail.
```
[icon] Label name          [chevron]
```
- `padding: 10px 14px`
- `border-bottom: 0.5px solid --border`
- `cursor: pointer`
- Hover: `background: --surface` (very subtle)
- Chevron rotates 180° when panel is open
- Clicking toggles the panel open/closed with an inline expand (no separate modal)

### Stat Cards
Small data display cards used in the dashboard and session summary.
```
[value — 20px / 500]
[label — 10px / uppercase / --text-faint]
```
`background: --surface`, `border-radius: 10px`, `padding: 12–14px`.

### Dividers
Always `height: 0.5px / background: --border`. Never use `<hr>` styling with full height or color.

---

## 8. Icons

Use **Tabler Icons** exclusively. Import via CDN:
```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css"/>
```

Icon sizes:
- Nav icons: 15px
- Card/UI icons: 18px
- Tool rail icons: 18px
- Inline text icons: 13–14px

Icon colors follow the text color of their context. Active icons use `--accent`. Inactive/decorative icons use `--text-faint` or `--border-strong`.

Key icon mappings:
| Element | Icon |
|---|---|
| Overview/Dashboard | `ti-layout-dashboard` |
| Subjects | `ti-books` |
| Notes | `ti-notes` |
| Reviews | `ti-refresh` |
| Analytics | `ti-chart-bar` |
| Settings | `ti-settings` |
| Logout | `ti-logout` |
| AI assistant | `ti-sparkles` |
| Upload | `ti-upload` |
| Add/New | `ti-plus` |
| Timer | `ti-timer` |
| Music | `ti-music` |
| YouTube | `ti-brand-youtube` |
| Spotify | `ti-brand-spotify` |
| PDF | `ti-file-description` |
| EPUB | `ti-book` |
| PPTX | `ti-presentation` |
| DOCX | `ti-file-text` |
| Feynman/bulb | `ti-bulb` |
| Quick test | `ti-writing` |
| Strong | `ti-check` |
| Partial | `ti-circle-half-2` |
| Weak | `ti-x` |
| Overdue | `ti-alert-circle` |
| Due today | `ti-clock` |
| Back arrow | `ti-arrow-left` |
| Chevron right | `ti-chevron-right` |
| Chevron down | `ti-chevron-down` |
| Tag | `ti-tag` |
| Pause | `ti-player-pause` |
| Play | `ti-player-play` |

---

## 9. Onboarding Flow

Three sequential steps. No sidebar or global nav — just the step content centered on the page. Background is `--base`. Progress indicated by a row of 3 dot-pills below each step's CTA (`width: 20px / height: 4px / border-radius: 2px`, active dot in `--accent`, inactive in `--border`).

### Step 1 — Welcome
- Icon: `ti-books` in a `48px` circle with `background: --surface`
- Heading: "Welcome to StudyOS" — `17px / 500`
- Subtext: One sentence explaining what the app does. `14px / --text-muted / max-width: 320px / line-height: 1.6`
- CTA: Primary button "Get started →"

### Step 2 — Create first subject
- Icon: `ti-folder-plus` in same circle
- Heading: "Create your first subject"
- Subtext: Brief explanation of what a subject is. `14px / --text-muted`
- Input: Centered text input, `placeholder: "e.g. Database design"`, full width
- CTA: Primary button "Create subject →"
- Back link: `12px / --text-faint / cursor: pointer` — "← Back"

### Step 3 — Upload first document
- Icon: `ti-upload`
- Heading: "Upload your first document"
- Subtext: Lists supported formats. `14px / --text-muted`
- Upload zone: `border: 1.5px dashed --border-strong / border-radius: 12px / padding: 24px`, centered file icon + "Click to upload or drag and drop" + format label, all in `--text-faint`
- CTA: Primary button "Go to dashboard →"
- Skip link: `12px / --text-faint` — "Skip for now"

---

## 10. Overview (Dashboard)

**Layout:** Global top nav + two content rows below.

### Row 1 — Welcome + Metrics
Two columns side by side with `gap: 12px`.

**Welcome card (flex: 1.4):**
- `background: --surface / border-radius: 10px / padding: 16px`
- Greeting: "Good [time of day], [name]" — `16px / 500 / --text-primary`
- Subtext: Resume prompt — current document and chapter — `12px / --text-muted / line-height: 1.5 / max-width: 300px`
- Resume link: `12px / 500 / --accent` with right arrow icon. Clicking opens the study session for that document.

**Metrics column (flex: 1):**
- 2×2 grid of stat cards with `gap: 10px`
- Four stats: Mastery score, Active subjects, Sessions this week, Concepts due
- "Concepts due" value uses `--accent` color (not `--text-primary`) since it's an action signal

### Row 2 — Progress + Concepts
Two columns side by side with `gap: 12px`.

**Progress by subject card (flex: 1):**
- Title: "Progress by subject" — `12px / 500`
- One row per subject: subject name left, percentage right (`11px / --text-muted`), then a `3px` progress bar
- Bar fill: `--accent`

**Concepts to revisit card (flex: 1):**
- Title: "Concepts to revisit" — `12px / 500`
- List of concept names, each with a colored dot indicator:
  - Overdue: `--danger` dot
  - Due today: `--accent` dot
  - Recently mastered: `--success` dot
- `font-size: 12px / --text-primary`

### Empty state (new user, no data)
- Stat cards that have no data yet show `—` instead of `0` and are dimmed to `opacity: 0.5`
- The welcome card shows either "your document is processing" (if they uploaded) or a direct CTA to upload
- The bottom two cards are replaced by a single dashed-border empty state card: centered icon + "No sessions yet" heading + brief explanation + primary CTA button

---

## 11. Subjects Page

**Layout:** Global top nav + page header + search/filter row + subject grid.

### Page header
- Left: "Subjects" — `16px / 500 / --text-primary`
- Right: Upload/New button — dark primary button style with `ti-plus` icon

### Subject card grid
- `display: grid / grid-template-columns: repeat(3, 1fr) / gap: 12px`
- On narrower screens collapse to 2 columns

**Subject card:**
```
[icon — 32px circle with --base background]
[Subject name — 13px / 500 / --text-primary]
[doc count · last studied — 11px / --text-faint]
[progress bar — 2px, --accent fill]
```
- `background: --surface / border-radius: 10px / padding: 14px`
- Hover: `background: --surface-hover`
- Cursor: pointer

**Icon inside card:** `ti-[subject-type]` at `15px`, color `--accent`. Pick a contextually appropriate icon per subject.

**Add new subject card:**
- Same grid position, same size
- `border: 0.5px dashed --border-strong / background: transparent`
- Centered: `ti-plus` at `18px / --text-faint` + "New subject" label at `12px / --text-faint`
- Hover: `background: --surface`

### Continue studying card
If there is a recently active subject, show a highlighted card above the grid:
- `border: 2px solid --accent / border-radius: 12px / padding: 14px 18px`
- Small eyebrow label: "Continue studying" — `11px / 500 / --accent`
- Subject name: `16px / 500 / --text-primary`
- Meta: "X of Y documents read · last session Z ago" — `12px / --text-muted`
- Resume button (secondary style) on the right

---

## 12. Document Library (inside a Subject)

**Layout:** Global top nav + breadcrumb + page header + search/filter row + grouped document list.

### Breadcrumb
`← Subjects › Subject name` — `12px / --text-faint`. Back arrow is clickable to return to Subjects. Separator `›` is `ti-chevron-right` at `11px`.

### Page header
- Left: Subject name — `16px / 500 / --text-primary`
- Right: Upload button — dark primary button with `ti-upload` icon

### Search and filter row
Three elements in a row with `gap: 8px`:
- Search input (flex: 1), `placeholder: "Search documents…"`
- Format filter dropdown: "All formats / PDF / EPUB / PPTX / DOCX"
- Progress filter dropdown: "All progress / Not started / In progress / Complete"

### Document list
A flat list (not grid) with `gap: 6px` between rows. Documents grouped into sections with section labels above each group:

**Sections (in order):** In progress → Not started → Complete → Processing

**Document row:**
```
[format icon — 32px circle, --base bg]   [title — 13px/500] [format badge]   [progress bar + %]
                                          [meta — 11px/--text-faint]
```
- `background: --surface / border-radius: 8px / padding: 11px 14px`
- `display: flex / align-items: center / gap: 14px`
- Hover: `background: --surface-hover / cursor: pointer`
- Title truncates with ellipsis if too long
- Meta line: `X pages/slides · opened Y ago` or `never opened`
- Progress bar: `width: 72px / height: 2px`
- Completed documents: progress fill uses `--success` color, label shows "Done" in `--success`
- Progress percentage: `10px / --text-faint`, right-aligned below the bar

**Processing row:**
- `opacity: 0.55 / cursor: default`
- No progress bar — replaced by `ti-loader-2` icon + "Processing" label in `--text-faint`

---

## 13. Study Session View

**Layout:** Session nav + two-column body (reader left, tool rail right).

### Session nav
See Section 6. Breadcrumb shows `Subject › Document title`. Controls: timer pill (pause/resume on click) + music icon button + "End session" ghost button.

**Music icon button:** `28px` circle, border. Clicking toggles the music strip open/closed inside the rail.

### Reader (left panel)
`flex: 1 / padding: 28px 40px / overflow-y: auto`

```
[Page X of Y — 11px / --text-faint / letter-spacing: 0.03em]
[Chapter/section heading — 17px / 500 / --text-primary]
[Body paragraphs — 13px / --text-secondary / line-height: 1.8]
```

**Reader footer:**
- `border-top: 0.5px solid --border / padding-top: 14px / margin-top: 20px`
- Left: "← Prev" ghost button
- Center: progress bar `height: 2px / flex: 1 / --accent fill`
- Right: "Next →" ghost button

### Tool rail (right panel)
`width: 220px / flex-shrink: 0 / border-left: 0.5px solid --border / display: flex / flex-direction: column`

**Music strip (hidden by default, toggled via music icon in nav):**
- `padding: 10px 14px / border-bottom: 0.5px solid --border / display: flex / align-items: center / gap: 10px`
- YouTube/Spotify icon (`14px / --accent`) in a `28px` square with `--surface` background + `border-radius: 6px`
- Playlist name (`11px / 500 / --text-primary`) + source label (`10px / --text-faint`)
- Play/pause icon on the right (`16px / --text-faint`)

**AI assistant toggle:**
```
[ti-sparkles icon]  AI assistant          [chevron]
```
- Clicking expands the AI panel below it

**AI panel (collapsed by default):**
```
[mode buttons row: Feynman | Quick test | Ask]
[chat messages]
[text input — placeholder: "Ask about this page…"]
```
Mode buttons: three equal-width ghost buttons in a row. `font-size: 10px / padding: 5px 6px / border-radius: 6px / border: 0.5px solid --border`. Clicking Feynman or Quick test navigates to the respective session screen. Clicking Ask enables Q&A mode.

Chat messages:
- User message: `background: --surface / border-radius: 6px / padding: 8px 10px / font-size: 12px / color: --text-secondary`
- AI message: `background: --text-primary / border-radius: 6px / padding: 8px 10px / font-size: 12px / color: --base`

**Notes toggle:**
```
[ti-notes icon]  Notes                    [chevron]
```

**Notes panel (collapsed by default):**
- Existing notes rendered as `background: --surface / border-radius: 6px / padding: 8px 10px / font-size: 12px / --text-secondary` blocks
- Note meta below note content: `10px / --text-faint`
- "Add note" dashed button at bottom: `border: 0.5px dashed --border-strong / border-radius: 6px / font-size: 11px / --text-faint`

Both panels animate open/closed with the chevron rotating 180°. Panels close independently — both can be open simultaneously.

---

## 14. Quick Test Session

**Layout:** Session nav + centered single-column content (`max-width: 580px / margin: 0 auto / padding: 28px 40px`).

### Header
- Progress line: "Question X of Y" (left) + "X correct" (right) — both `11px / --text-faint`
- Progress bar: `height: 2px` below the header, `--accent` fill advancing per question

### Concept tag
Above each question: inline concept tag (see Component Library).

### Question type label
`10px / uppercase / letter-spacing: 0.07em / --text-faint / margin-bottom: 8px`

### Question text
`15px / 500 / --text-primary / line-height: 1.5 / margin-bottom: 20px`

### Multiple choice options
```
[letter circle]  [option text]
```
- `display: flex / align-items: flex-start / gap: 10px / padding: 10px 14px / border-radius: 8px / border: 0.5px solid --border / background: --base / font-size: 13px`
- Letter circle: `20px × 20px / border-radius: 50% / background: --border / font-size: 10px / 500 / color: --text-muted`
- Hover: `background: --surface / border-color: --border-strong`
- Selected: `background: --surface / border-color: --text-primary`, letter circle `background: --text-primary / color: --base`
- After submit — correct option: `background: #EDFAF5 / border-color: --success / color: --success`, letter circle `background: --success / color: white`
- After submit — wrong selected option: `background: #FDECEA / border-color: --danger / color: --danger`, letter circle `background: --danger / color: white`
- Do not allow re-selection after submit

### Short answer
- Textarea, `min-height: 80px`, standard input styling

### Fill in the blank
- Sentence with a blank rendered as an underline (`display: inline-block / width: 140px / height: 2px / background: --text-primary / vertical-align: bottom`)
- Text input below the sentence

### Feedback block (shown after submit)
- Correct: `background: #EDFAF5 / border: 0.5px solid #A8E4D0 / color: --success / border-radius: 8px / padding: 12px 14px / font-size: 12px / line-height: 1.6`
- Wrong: `background: #FDECEA / border: 0.5px solid #F4B8B0 / color: --danger / border-radius: 8px`
- Always includes a brief explanation grounded in the source material

### Action row
- Left: "Skip" ghost button
- Right: Primary button — "Submit" before submit, "Next question →" after submit

---

## 15. Feynman Session

**Layout:** Session nav + centered single-column content (`max-width: 600px / margin: 0 auto / padding: 28px 40px`).

### Header
- "Concept X of Y" (left) + "Attempt X" (right) — `11px / --text-faint`
- Progress bar below

### Concept tag
Same as quick test.

### Stage 1 — Prompt

**Prompt card:**
```css
background: var(--text-primary);
border-radius: 12px;
padding: 20px 22px;
margin-bottom: 20px;
```
- Eyebrow: "Feynman prompt" — `10px / --success / uppercase / letter-spacing: 0.08em`
- Prompt text: `14px / --base (light text on dark bg) / line-height: 1.7`
- Rule text below: `11px / --text-faint (dark mode faint on dark bg) / line-height: 1.5` — instructs the user not to look at the material

**Answer area:**
- Textarea: `min-height: 120px / font-size: 13px / line-height: 1.7`
- Hint below: "Take your time — depth matters more than speed" — `10px / --text-faint / text-align: right`

**Action row:**
- Left: "Quit concept" ghost button
- Right: Primary button "Submit explanation"

### Stage 2 — Evaluation

**Evaluation badge (top):**
See mastery/result badges. Large pill format.

**Sub-label:** One-line summary of the evaluation — `12px / --text-muted`

**Attempt dots:** Row of 7px circles (see Component Library).

**Your explanation block:**
```css
background: var(--base);
border: 0.5px solid var(--border);
border-radius: 8px;
padding: 10px 14px;
font-size: 12px;
color: var(--text-muted);
font-style: italic;
```

**What you got right:**
Section label + card with `background: --surface`

**What's missing:**
Section label + card with `background: #FEF6E7 / border: 0.5px solid #F0D49A` (warm amber tint)
Hidden when result is Strong.

**Retry prompt card (hidden when Strong):**
```css
background: var(--text-primary);
border-radius: 12px;
padding: 16px 20px;
```
- Eyebrow: "Try again" — `10px / --accent / uppercase`
- Text rephrasing the gap specifically — `13px / --base / line-height: 1.6`

**Action row:**
- Left: "Quit concept" ghost button
- Right: Primary button — "Try again" (Partial/Weak) or "Next concept →" (Strong)

When result is Strong: hide "What's missing", hide retry prompt card, change button to "Next concept →".

---

## 16. Session Summary

**Layout:** Session nav (breadcrumb shows `Subject › Session summary`) + centered content (`max-width: 560px / margin: 0 auto / padding: 28px 40px`).

### Summary header
- Centered icon: `ti-check` in a `48px` circle, `background: --surface`, icon color `--accent`
- Title: "Session complete" — `17px / 500 / --text-primary`
- Sub: "Subject · Document · Date" — `12px / --text-muted`

### Stat row
Four stat cards in a horizontal row:
- Duration, Pomodoros, Concepts touched, Due for review
- "Due for review" value colored `--accent`

### Concepts this session
Section label + a card `background: --surface / border-radius: 10px / padding: 12px 14px`:
- One row per concept
- Left: concept name (`13px / 500 / --text-primary`) + meta below it (`11px / --text-muted` — session type, attempt count or "quit")
- Right: result badge (Strong/Partial/Weak)
- Rows separated by `0.5px --border` dividers

### Action row
Two buttons side by side:
- Left: Secondary button — "Dashboard" with `ti-layout-dashboard` icon
- Right: Primary button — "Review weak concepts" with `ti-refresh` icon (only shown if any Weak results exist)

---

## 17. Notes Screen

**Layout:** Global top nav + page header + search/filter row + note list.

### Page header
- Left: "Notes" — `16px / 500`
- Right: Primary button "New note" with `ti-plus`

### Search and filter row
- Search input (flex: 1) + Subject filter dropdown (side by side, `gap: 8px`)

### Note list
Flat list, `gap: 8px`.

**Note card:**
```
[subject tag]                    [timestamp — 11px / --text-faint]
[note content — 13px / --text-secondary / line-height: 1.6]
[source document + page — 11px / --text-faint]
```
- `background: --surface / border-radius: 12px / padding: 12px 14px / cursor: pointer`
- Hover: `background: --surface-hover`

**Subject tag:** Coloured pill, `font-size: 11px / 500 / padding: 3px 9px / border-radius: 20px`. Assign a consistent background/text color pair per subject. Suggested pairs (not using status colors):
- Subject 1: `background: #FAEEDA / color: #854F0B` (warm amber)
- Subject 2: `background: #EAF3DE / color: #3B6D11` (green)
- Subject 3: `background: #EEEDFE / color: #3C3489` (indigo)
- Subject 4: `background: #FDE8E4 / color: #8B2A1A` (clay)
- Generate additional pairs as needed — always muted, never saturated

**Source line:** Small document icon + "Document title · p.X" or "slide X"

---

## 18. Reviews & Testing Screen

**Layout:** Global top nav + page header + session launchers + due concepts list + recent results list.

### Page header
- Left: "Reviews & testing" — `16px / 500`
- Right: Subject filter dropdown

### Session launchers
Two cards side by side, `gap: 12px`.

**Feynman card (primary, dark):**
```css
background: var(--text-primary);
border-radius: 12px;
padding: 16px;
display: flex;
flex-direction: column;
gap: 8px;
cursor: pointer;
```
- Icon: `ti-bulb` in a `36px` circle with `background: --accent`, icon color inverted
- Title: "Feynman session" — `14px / 500 / --base`
- Description: `12px / --text-faint` (on dark)
- Link: "Start session →" — `12px / --accent`

**Quick test card (secondary, light):**
- Same structure but `background: --surface / border: 0.5px solid --border`
- Colors use normal light-mode values
- Link: "Start test →" — `12px / --accent`

### Due for review
Section heading row: "Due for review" (left, `13px / 500`) + count badge (right — `background: --surface / --accent text / 11px / 500 / pill`) + "Review all →" link in `--accent`.

**Concept row:**
```
[urgency icon]   [concept name — 13px / 500]           [Review button]
                 [subject · overdue/due info — 11px / --text-faint]
```
- `background: --surface / border-radius: 8px / padding: 10px 12px`
- Overdue: `ti-alert-circle` in `--danger`
- Due today: `ti-clock` in `--accent`
- Review button: secondary style, `font-size: 11px / padding: 4px 10px`

### Recent results
Section label + flat list.

**Result row:**
```
[status icon]  [concept name — flex: 1 — 12px]  [type · subject — 12px / --text-muted]  [result badge]
```
- Status icon: `ti-check` (`--success`), `ti-minus` (`--accent`), `ti-x` (`--danger`)
- Rows separated by `0.5px --border` dividers
- No background card — clean list on `--base`

---

## 19. Analytics Screen

**Layout:** Global top nav + page header + stat row + two-column chart row + two-column detail row.

### Page header
- Left: "Analytics" — `16px / 500`
- Right: Time range dropdown — "Last 7 days / Last 30 days / All time"

### Stat row
Four stat cards in a horizontal row:
- Overall mastery (with `↑X%` delta in `--success` if positive)
- Study time (in hours)
- Concepts reviewed (X of Y total)
- Study streak (X days)

### Chart row
Two columns, `gap: 12px`.

**Mastery trend card (flex: 1.6):**
- Title: "Mastery trend" — `13px / 500`
- Line chart (SVG): single line in `--accent` with a subtle gradient fill beneath it (`--accent` at 0.18 opacity fading to 0). X-axis shows day labels. Current value labeled at the end point.

**Concept strength card (flex: 1):**
- Title: "Concept strength" — `13px / 500`
- Four horizontal bar rows: Strong / Partial / Weak / Unreviewed
- Each row: label (left) + count (right, `--text-muted`) + `6px` progress bar below
- Bar colors: `--success / --accent / --danger / --border`

### Detail row
Two columns, `gap: 12px`.

**Mastery by subject (flex: 1):**
- Title: "Mastery by subject"
- One row per subject: name (left) + percentage (right, `--text-muted`) + `6px` bar in `--accent`

**Session history (flex: 1):**
- Title: "Session history"
- Flat list: session type + subject (left, `12px / --text-primary`) + timestamp + duration (right, `12px / --text-muted`)
- Rows separated by `0.5px --border` dividers

---

## 20. Settings Screen

**Layout:** Global top nav + page content.

### Page header
"Settings" — `16px / 500`

### Settings sections
Group settings into labeled sections with section labels above each group.

**Study defaults:**
- Default session scope: toggle or select — Document / Subject
- Pomodoro work interval: number input (minutes)
- Pomodoro break interval: number input (minutes)

**Music:**
- Default player: toggle — YouTube / Spotify

**Appearance:**
- Color mode: toggle — Light / Dark / System

Each setting row:
```
[Setting label — 13px / 500 / --text-primary]     [control — right aligned]
[Description — 12px / --text-muted]
```
`padding: 12px 0 / border-bottom: 0.5px solid --border`

**Save button:** Primary button, bottom of settings content.

---

## 21. Empty States

Every screen that can have zero data must have a well-designed empty state. Never show blank space or zero counts.

**Empty state pattern:**
```
[Icon — 44px circle with --surface background, icon in --accent]
[Heading — 14px / 500 / --text-primary]
[Explanation — 13px / --text-muted / max-width: 280px / text-align: center / line-height: 1.6]
[Primary CTA button if action is available]
```
Centered in the content area. `border: 1.5px dashed --border-strong / border-radius: 12px / padding: 2rem`.

**Screen-specific empty states:**
- Dashboard (new user): "No sessions yet" + upload CTA
- Subjects: "No subjects yet" + create CTA
- Document library: "No documents yet" + upload CTA
- Notes: "No notes yet" + instruction to take notes while reading
- Reviews: "Nothing due for review" + note that concepts will appear after sessions
- Analytics: "No data yet" + instruction to complete a study session

**Stat cards with no data:** Show `—` instead of `0`. Dim to `opacity: 0.5`. Never show `0` for a stat that has no real data.

---

## 22. Loading and Processing States

**Document processing (in document library row):**
- Row shown at `opacity: 0.55`
- `cursor: default` (not clickable)
- No progress bar — instead: `ti-loader-2` icon + "Processing" or "Extracting concepts…" label in `--text-faint`

**Page loading (general):**
- Skeleton screens preferred over spinners
- Skeleton: `background: --surface / border-radius: 6px` blocks in the shape of the content they replace, with a subtle pulse animation (`opacity: 0.7 → 1.0, duration: 1.2s, ease-in-out`)

**Button loading state:**
- Replace button text with a small spinner icon
- Keep button dimensions identical to prevent layout shift

---

## 23. Dark Mode Implementation

All CSS values must use the CSS custom property tokens defined in Section 2. Never hardcode colors.

Apply dark mode by toggling a class on the root element (`<html>` or `<body>`):
```css
:root { /* light mode tokens */ }
[data-theme="dark"] { /* dark mode tokens */ }
```

**Key dark mode differences to implement carefully:**
- The AI assistant message bubble (normally `--text-primary` background in light mode) should become `--surface-2` in dark mode to differentiate it from the page background
- Format badges retain their same background/text values in dark mode (they're already muted enough)
- Subject color tags retain their values in dark mode
- The Feynman prompt card (`--text-primary` background in light) becomes `#181816` in dark mode — still dark, but differentiated from the page

**Mode toggle:**
- Available in Settings under Appearance: Light / Dark / System
- "System" follows `prefers-color-scheme`
- Mode persists in `user_preferences` table

---

## 24. Interaction and Animation Rules

**Hover transitions:** `transition: background 0.1s ease` on all clickable cards and rows. No other transitions on hover.

**Panel expand/collapse:** Chevron rotates `180deg` with `transition: transform 0.15s ease`. Panel content appears immediately (no height animation needed — simplicity over polish here).

**Progress bar fills:** `transition: width 0.3s ease` when value changes.

**Page transitions:** None. Navigation is instant. Do not add route transition animations — they conflict with the "smooth and calm" aesthetic by drawing attention to the navigation itself.

**No micro-animations** on load, no entrance animations, no element stagger. Content appears immediately.

**Cursor:** `cursor: pointer` on all interactive elements. `cursor: default` on disabled or processing elements.

---

## 25. Responsive Behavior

This is primarily a desktop application (laptop screen). Target viewport: 1280px+.

- Minimum supported width: 960px
- Below 960px: not supported (show a message asking the user to use a wider screen)
- Do not build a mobile layout

**At 960–1100px:**
- Subject grid collapses from 3 columns to 2
- Dashboard rows stack vertically
- Tool rail in study session narrows to 180px

---

## 26. What Not To Do

This list is as important as everything above.

- **No gradients** anywhere — backgrounds, buttons, progress bars, cards
- **No box shadows** — not even subtle ones
- **No glass morphism** or blur effects
- **No rounded corners above 12px** on any container
- **No colored primary buttons** — primary buttons are always `--text-primary` background
- **No emojis** in the UI
- **No animations on page load** or route change
- **No skeleton loaders with shimmer** effects — plain pulse opacity only
- **No confirmation modals for every action** — only destructive actions need confirmation (deleting a subject, deleting a note)
- **No toast notifications stacked more than one at a time**
- **No streaks, badges, XP, levels, or gamification elements** of any kind
- **No "great job!" copy** or congratulatory language anywhere — the feedback system is honest, not cheerful
- **No cluttered stat dashboards** — every data point shown must be directly actionable or meaningful to learning
- **No AI avatar or persona** — the AI is a tool, not a character. No bot face, no name, no personality branding
- **No blue color** anywhere in the UI (blue reads as generic SaaS)
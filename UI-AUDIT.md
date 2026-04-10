# UI Audit — boss-ceo-app UntitledUI Migration

_Generated: 2026-04-08_

## Available UntitledUI Components (`components/ui/`)
- `Button` — primary/secondary/tertiary/link/destructive + size variants (xs–xl)
- `Input` — with label, hint, leading icon, password toggle
- `Badge` / `BadgeWithDot` / `BadgeWithIcon` — gray/brand/teal/success/warning/error/purple/blue colors
- `FeaturedIcon` — light/dark/modern/outline themes, brand/teal/gray/purple colors, sm–xl sizes
- `Avatar` — image + status indicator
- `Select` — labeled dropdown with ChevronDown icon
- `cx` — class merger utility

## Brand Colors
- Primary teal: `#0F8A8A`
- Secondary teal: `#5DCAA5`
- Accent purple: `#6B5CE7`
- Destructive: `#EF4444` / `#D85A30`

---

## Per-Tool Audit

### draw — SKIP (iframe embed, no UI to upgrade)
- Complexity: N/A | Priority: N/A
- Notes: Pure `<iframe>` to diagrams.net — nothing to upgrade.

### research — HIGH PRIORITY
- Current: Raw `<button>`, raw `<input>`, inline Tailwind
- Upgrade: `Input` for search box, `Button` for Search/mode/focus buttons, `Badge` for focus mode pills, `FeaturedIcon` for Atlas agent avatar
- Complexity: Simple | Priority: HIGH

### domains — HIGH PRIORITY
- Current: Raw `<input>`, raw `<button>`, inline Tailwind for all badges
- Upgrade: `Input` for domain search, `Button` for Get/WHOIS/Clear/history actions, `Badge`/`BadgeWithDot` for available/taken/unknown status
- Complexity: Medium | Priority: HIGH

### capture — HIGH PRIORITY  
- Current: Raw `<button>` for tabs/modes, raw selects, raw inputs
- Upgrade: `Button` for record/stop, `Select` for resolution/fps/expiry, `Badge` for status
- Complexity: Complex | Priority: HIGH

### scribe — MEDIUM
- Current: Raw `<button>` for start/stop/clear, raw `<select>` for language
- Upgrade: `Button` (primary for record, secondary for others), `Select` for language
- Complexity: Simple | Priority: MEDIUM

### calc — MEDIUM
- Current: Raw tab buttons, raw `<input>`, raw `<select>`
- Upgrade: Tab `Button` group, `Input` for expressions, `Select` for base/unit types
- Complexity: Simple | Priority: MEDIUM

### code — MEDIUM
- Current: Raw `<button>` for templates/copy/run, raw `<textarea>`, raw `<select>` for language
- Upgrade: `Button` for actions, `Select` for language, `Badge` for template labels
- Complexity: Medium | Priority: MEDIUM

### leads — HIGH PRIORITY
- Current: Raw `<input>`, raw `<button>` (orange branding), emoji initials avatar, inline badge spans
- Upgrade: `Input`, `Button`, `Avatar` (initials), `Badge` for industry/size/location, `FeaturedIcon` for lead items
- Complexity: Medium | Priority: HIGH

### notes — MEDIUM
- Current: Raw sidebar buttons, raw `<textarea>`, raw action buttons
- Upgrade: `Button` for new/delete/download/preview toggle, `Input` (inline), raw textarea is acceptable for editor
- Complexity: Medium | Priority: MEDIUM

### qr — MEDIUM
- Current: Raw tab buttons, raw `<textarea>`, raw `<select>`, raw action buttons
- Upgrade: `Button` for generate/download/copy/scan, `Select` for size, `Input`/textarea for URL
- Complexity: Simple | Priority: MEDIUM

### timer — LOW
- Current: Raw mode buttons, raw inputs for minutes, raw start/stop buttons
- Upgrade: `Button` for controls, `Input` for minute settings
- Complexity: Simple | Priority: LOW

### diff — MEDIUM
- Current: Raw `<textarea>` pair, raw Compare/Swap/Reset buttons
- Upgrade: `Button` for actions, `Badge` for diff stats
- Complexity: Simple | Priority: MEDIUM

### image — MEDIUM
- Current: Raw drag-zone, raw `<input type=number>`, raw `<select>`, raw `<input type=range>`
- Upgrade: `Button` for process/download, `Select` for format, `Input` for dimensions
- Complexity: Medium | Priority: MEDIUM

### csv — MEDIUM
- Current: Raw drag-zone, raw `<input>` for search, raw action buttons, raw table
- Upgrade: `Input` for search, `Button` for actions, `Badge` for column headers
- Complexity: Complex | Priority: MEDIUM

### pdf — MEDIUM
- Current: Raw tab buttons, raw drag-zone, raw file list
- Upgrade: `Button` for tabs/actions, `Badge` for file type labels
- Complexity: Simple | Priority: MEDIUM

### office — MEDIUM
- Current: Raw `<button>` for doc types and file actions
- Upgrade: `Button`, `FeaturedIcon` for doc type indicators, `Badge` for doc type labels
- Complexity: Medium | Priority: MEDIUM

### prompts — HIGH PRIORITY (complex)
- Current: Raw tab buttons, raw `<input>`, raw `<textarea>`, raw `<select>`, many raw button variants
- Upgrade: `Button` for all actions, `Input` for name/filter, `Select` for mode/category, `Badge` for categories/mode labels
- Complexity: Complex | Priority: HIGH

### repos — HIGH PRIORITY (complex)
- Current: Raw tab navigation, raw `<input>`, raw `<select>`, raw status badges (emoji icons), raw pipeline buttons
- Upgrade: `Button`, `Input` for search, `Select` for category/status filters, `BadgeWithDot` for status (discovered/approved/forked/integrated/rejected), `FeaturedIcon` for repo items
- Complexity: Complex | Priority: HIGH

### linkedin-intel — HIGH PRIORITY
- Current: Raw tab buttons, raw `<input>`, emoji icons for categories, raw filter buttons
- Upgrade: `Button` for tabs/filters/search, `Input`, `Badge`/`BadgeWithDot` for categories/type filters
- Complexity: Complex | Priority: HIGH

### video — HIGH PRIORITY
- Current: Raw tab buttons, template cards with raw badges (free/basic/premium tier), raw `<textarea>`, pipeline/tier badges
- Upgrade: `Button`, `Badge` for tier labels (success=free, warning=basic, error=premium), `FeaturedIcon` for pipeline type icons
- Complexity: Complex | Priority: HIGH

### social — MISSING
- No page.tsx found at `app/(tools)/social/page.tsx` — tool may not exist yet

---

## Root Pages

### settings
- Being handled by Agent 1
- Priority: HIGH (already in progress)

### onboarding
- Needs review — upgrade CTA buttons and form inputs
- Priority: MEDIUM

### s/[code] (share page)
- Public-facing share redirect — minimal UI
- Priority: LOW

### capture/view/[id]
- Public view of captured recordings
- Priority: MEDIUM

### prompts/view/[id]
- Public view of saved prompts
- Priority: LOW

---

## Upgrade Order (This Session)

1. **research** — simple, high-impact search UI
2. **leads** — high-impact B2B tool, medium complexity  
3. **domains** — frequently used, medium complexity
4. **video** — high visibility, template badges
5. **repos** — power user, status badges (BadgeWithDot)
6. **linkedin-intel** — complex, high-impact

Deferred to next session: prompts, capture, code, notes, qr, timer, diff, image, csv, pdf, office, scribe, calc

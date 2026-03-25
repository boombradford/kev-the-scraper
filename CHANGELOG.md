# Kevin News — Changelog

## 2026-03-25 — Bold Minimalist Redesign + Gemini API Migration

### Design Overhaul

**Header.jsx**
- Title: 38px, weight 800, -0.04em tracking
- More breathing room below (pb-6)
- Subtitle meta pushed quieter (quaternary, 14px, weight 500)
- Increased gap between title and date

**ArticleCard.jsx**
- Title-first hierarchy (bold, tighter tracking)
- Description below title, dimmer (label-tertiary, 14px)
- Meta row moved to bottom — uppercase source labels, quieter
- Tag integrated into meta row
- Separator lines between cards instead of rounded backgrounds
- Removed hover glow/shadow effects
- Read state: opacity-40
- Thumbnails: rounded-lg, no shadow, smaller (80px/56px)

**FeedView.jsx**
- Content padding: px-5
- Search/filter: cleaner spacing, removed top padding
- Catch Up button: uppercase bold, no glow
- Tag filters: minimal pill buttons, rounded-full, uppercase, no backdrop blur
- Article list: space-y-0 (cards own their spacing via padding + separator)
- Header action buttons: removed glows, separators — just quiet icons
- Empty state CTA: uppercase bold, smaller text

**BottomNav.jsx**
- Active tab: white (label) instead of blue tint
- Inactive: quaternary (very quiet)
- Badge: tint blue instead of red
- Labels: uppercase bold with tracking
- Background: rgba(0,0,0,0.92), stronger blur, 0.5px hairline border

**SearchBar.jsx**
- Stripped backdrop blur, box-shadows, inner glow
- Simple fill background, clean border on focus
- Height: 44px

**KevinLogo.jsx**
- Hero wordmark: 80px, tighter line-height
- Tagline: 12px, 0.15em letter-spacing, quaternary — whisper-quiet

**SwipeableArticleCard.jsx**
- Removed rounded-2xl wrapper
- Keyboard selection: subtle blue tint background instead of ring

**SavedView.jsx**
- Padding: px-5, pb-6
- Article list: space-y-0

### API Migration (Anthropic → Gemini)

All 6 endpoints switched from Claude to Gemini 2.5 Flash:
- `api/summarize.js`
- `api/briefing.js`
- `api/tag.js`
- `api/scrape.js`
- `api/quick-save.js`
- `api/suggestions.js`

Key changes:
- Removed `@anthropic-ai/sdk` dependency
- All endpoints use raw fetch to Gemini REST API
- Added `thinkingConfig: { thinkingBudget: 0 }` (Gemini 2.5 Flash thinking tokens were eating output budgets)
- Increased maxOutputTokens across the board
- `responseMimeType: 'application/json'` for structured endpoints
- `tts.js` unchanged (still uses ElevenLabs)

### Local Dev Setup

- `.env` with `GEMINI_API_KEY` (gitignored)
- `vite.config.js`: added `localApiPlugin` that serves serverless functions locally — no need for `vercel dev`
- Removed old production proxy to `kevin.cheap`

### Repo

- Pushed to `github.com/boombradford/kev-the-scraper`

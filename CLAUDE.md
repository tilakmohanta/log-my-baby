# Log My Baby

A baby-care logger (feeds, diapers, burping, sleep, Vitamin D) built as an installable
web app (PWA). It runs full screen in landscape on a dedicated Android phone mounted on
the wall, always on and always plugged in. One device, one family: no accounts, no
server, no sync.

- Behaviour: `docs/specs.md` is the source of truth.
- Look: `docs/design/*.png` are the screens to match (layout, colours, sizes).
- Mockup source: `docs/design/*.html` are the HTML mockups behind those screens. Read them
  for exact colours, font sizes, spacing, radii, labels and screen steps (for example the
  feeding flow: choose → timer → details). They are reference only: do NOT copy their
  markup, scripts or runtime into the app. Rebuild each screen as proper React components
  using `theme.css` variables and the shared components.
- If a PNG and an HTML mockup disagree, ask me which one is right.

## Tech stack

| Area | Choice |
|---|---|
| Language | TypeScript (strict mode) |
| UI framework | React (function components + hooks only) |
| Build tool | Vite |
| Package manager | pnpm only (never npm or yarn); commit `pnpm-lock.yaml` |
| Styling | Plain CSS with CSS variables for theme colours (one `theme.css`), CSS modules per component |
| Font | Nunito, bundled locally in `src/assets/fonts` (must work offline) |
| Icons | Inline SVG components (stroke style), no icon library |
| App state | Zustand (small global store: running timers, settings cache) |
| Database | IndexedDB via Dexie (all log entries + settings) |
| Routing | React Router (screens: setup, home, feeding, diaper, burp, sleep, today, settings) |
| Dates/times | Native `Date` + `Intl.DateTimeFormat`; store everything as UTC timestamps (ms) |
| PWA | vite-plugin-pwa: manifest + offline service worker |
| Hosting | Vercel (HTTPS), deployed with `pnpm dlx vercel --prod` |
| Testing | Vitest + React Testing Library for logic and key flows |
| Linting/format | ESLint + Prettier (default Vite config) |

Do NOT add any library not in this table without asking me first.

## PWA and wall-device rules

- Manifest: `display: "fullscreen"`, `orientation: "landscape"`, dark `background_color`
  and `theme_color`, app name "Log My Baby", icons 192 and 512 px.
- Service worker caches the whole app so it runs fully offline after the first load.
- On first run, call `navigator.storage.persist()` so the browser never clears the data.
- First launch shows a big "Tap to start" screen. That one tap unlocks sound and requests
  the Screen Wake Lock. Re-request the wake lock whenever the page becomes visible again.
- Feed-due alert = a full-screen in-app overlay plus a chime (Web Audio). Do not rely on
  push notifications.
- Night mode: dim the UI automatically during the night hours from settings (default
  20:00–07:00).
- Glance mode: after 60 s with no touch, show only the next-feed countdown and the last
  feed in huge text. One tap returns to Home.
- Daily automatic JSON backup (downloaded file) plus a manual "Export" in Settings.

## Data rules

- Timers are stored as a start timestamp (and an end timestamp when stopped). Elapsed time
  is always calculated from `Date.now()`, never counted in memory.
- On app load, restore any running timer from the database.
- One `entries` table: `id, type (feed | diaper | sleep | burp | medicine | other),
  startAt, endAt?, details (type-specific object), linkedEntryId?, createdAt, updatedAt`.
  See SPEC section 5 for the detail fields.
- One `settings` record: baby name, date of birth, time of birth, gender, feed interval,
  count-from (start or end), units, Vitamin D time and dose, night hours.

## Layout and UI rules

- Landscape first. Target 915×412 (the wall phone) but adapt to any landscape size
  (tablets and a custom device later). Never assume portrait.
- Main buttons are very large; every touch target is at least 56 px.
- Dark night theme. Activity colours: feeding `#8EC0FF`, diaper `#84D6A5`, sleep
  `#B4A8FF`, burp `#6FD3CD`, Vitamin D `#F5C063`, stop `#FF7A6B`, background `#14161F`.
- Use an Undo snackbar instead of "Are you sure?" dialogs.
- Use real `<button>` and `<input>` elements with labels (accessible, keyboard works).

## Code structure

```
src/
  app/          App shell, router, theme.css, providers
  features/     one folder per feature: setup, home, feeding, diaper, burp, sleep, today, settings
                each holds its screen components, hooks and feature logic
  db/           Dexie database, table types, queries
  store/        Zustand stores
  lib/          shared helpers (time formatting, age calculation, audio, wake lock, backup)
  components/   shared UI (BigButton, Chip, Stepper, Snackbar, Timer)
  assets/       fonts, icons, sounds
```

## How to work

- Work on one feature per task, in small steps.
- After every change, run `pnpm build` and `pnpm lint` and fix all errors before stopping.
- Add or update Vitest tests for logic you write (timers, age calculation, next-feed time).
- Test in desktop Chrome with DevTools device toolbar set to 915×412 landscape.
- Ask me before changing the spec's behaviour or the design's layout.

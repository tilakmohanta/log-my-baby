# Log My Baby 👶

**A free, open-source baby-care logger for an old phone mounted on the nursery wall.**
Log feeds, diapers, burping, sleep and Vitamin D with one tap and one hand, at 3 AM.

No accounts. No server. No subscription. Your data stays on your device.

![Home screen](docs/screenshots/home.png)

## Why

Every baby logger I tried wanted a paid subscription. As a new dad, I only needed something
quick and reliable that works while I'm holding a baby in the other arm. So I built one,
with [Claude](https://claude.ai) as my pair programmer, and I'm sharing it so no parent has
to pay for this.

## Features

- **One tap to start, details later.** Start a feed, sleep or burp timer right away and fill in
  the details after you stop. Every question has a sensible default, so "Save" alone always works.
- **Next-feed countdown** that you can read from across the room. It turns amber before the
  feed is due, and a **full-screen alert with a chime** shows when it's due. No phone
  notifications needed.
- **Breastfeeding side tracking.** Tap LEFT / RIGHT during the feed, and the app tells you which
  side to start with next time. Bottle feeds record milk type and ml, with an optional top-up.
- **Diaper log in 2 taps**: pee, poop, both or dry, plus colour and texture.
- **Vitamin D in one tap**, with a daily reminder and a check before a second dose.
- **Today timeline** with day totals: feeds, ml, wet and dirty diapers, sleep. That's what the
  paediatrician asks for.
- **Undo instead of "Are you sure?"** after every log, and every time can be edited later.
- **Wall-device friendly:** landscape only, big buttons (56 px+), screen stays on, glance mode
  when idle, automatic night dimming (20:00–07:00 by default).
- **Timers survive everything.** They're stored as start times, so a reload or a phone restart
  doesn't lose them.
- **Works offline** after the first load. Daily automatic JSON backup, plus JSON / CSV export.

| Live feed timer | Diaper log | Today |
|---|---|---|
| ![Feed timer](docs/screenshots/feed-timer.png) | ![Diaper](docs/screenshots/diaper.png) | ![Today](docs/screenshots/today.png) |

## Use it

1. Open **[APP URL]** in Chrome on an Android phone. A spare old phone works best.
2. Tap **⋮ → Add to Home screen** (or **Install app**).
3. Open it in landscape and tap **Tap to start**. This keeps the screen on and enables the chime.
4. Enter your baby's name, date of birth and feeding interval (2 h / 3 h / custom).
5. Optional: turn on Android **App pinning** so the phone stays locked to the app.
6. Mount the phone on the wall and keep it plugged in.

All data lives in the browser's IndexedDB on that one device. Export a backup from
**Settings → Data** from time to time.

## Run it locally

You need Node.js 22+ and [pnpm](https://pnpm.io). Use pnpm only, not npm or yarn.

```bash
git clone https://github.com/tilakmohanta/log-my-baby.git
cd log-my-baby
pnpm install
pnpm dev
```

Open the app in desktop Chrome with DevTools device toolbar set to **915 × 412 landscape**.

Dev-only helpers (these only work in `pnpm dev`):

- `http://localhost:5173/home?seed` fills the database with a realistic demo day.
- `http://localhost:5173/home?due` makes the next feed due in 1 minute (`?due=5` for 5 minutes),
  to test the feed-due alert.

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Type-check and build for production |
| `pnpm test` | Run the Vitest tests |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format with Prettier |

## Tech stack

React 19 + TypeScript (strict) · Vite · Zustand · Dexie (IndexedDB) · React Router ·
vite-plugin-pwa · plain CSS with CSS variables · Vitest + React Testing Library ·
deployed on Vercel.

```
src/
  app/          App shell, router, theme
  features/     One folder per feature: setup, home, feeding, diaper, burp, sleep, today, settings…
  db/           Dexie database, types, queries
  store/        Zustand stores
  lib/          Helpers: time, age, audio, wake lock, backup
  components/   Shared UI: BigButton, Chip, Stepper, Snackbar…
```

The full behaviour spec is in [`docs/specs.md`](docs/specs.md), and the design screens are in
[`docs/design/`](docs/design/).

## Contributing 🙌

Dad (and mom) developers, you know this problem better than anyone. Contributions are welcome.

**Ideas we'd love help with:**

- Insights dashboard: feeds and ml per day, time between feeds, sleep trends, left / right balance
- More medicines, with their own doses and schedules
- Growth charts (weight, length) by age and sex
- Syncing with a second device for the other parent
- Testing on more phones, tablets and screen sizes
- Translations

**How to contribute:**

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Fork the repo and create a branch.
3. Keep to the stack above. Please ask in the issue before adding a new library.
4. Run `pnpm build`, `pnpm lint` and `pnpm test` before opening a PR, and add tests for any new logic.
5. Check your change in landscape at 915 × 412, with touch targets of at least 56 px.

Not a developer? Try it at 3 AM and [open an issue](https://github.com/tilakmohanta/log-my-baby/issues)
about whatever annoyed you. That helps just as much.

## Disclaimer

Log My Baby is a logging tool, not medical advice. If you're worried about your baby, talk to
your paediatrician.

## License

[MIT](LICENSE)

---

Built by a sleep-deprived dad, for sleep-deprived parents. 💙 If it helps your family, please ⭐ the repo.
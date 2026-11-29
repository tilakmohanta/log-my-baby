# Log My Baby – Spec

Log My Baby is a baby-care logger for feeds, diapers, burping, sleep and Vitamin D.
It is an installable web app (PWA) that runs full screen in landscape on a dedicated
Android phone mounted on the wall, always on and always plugged in. One device, one
family: no accounts, no server, no sync. Everything is one tap, one-handed, at 3 AM.

- Tech stack and coding rules: see `CLAUDE.md`.
- Screens to match: `docs/design/*.png` and the HTML mockups in `docs/design/`.

## 1. Design principles (apply to every screen)

- **One tap to start, details later.** Tapping a big button starts a timer or logs right
  away. Feeding asks one question first (breast or bottle); every other question comes
  after you stop, and every question has a sensible default, so "Save" alone always works.
- **Big targets, one hand.** Main buttons are very large; every touch target is at least
  56 px. You are holding a baby in the other arm.
- **Landscape only.** Designed for 915×412 (the wall phone) but must adapt to any
  landscape size (tablet or custom device later).
- **Readable from across the room.** The next-feed countdown and "last fed" are the
  largest things on screen.
- **Undo instead of "Are you sure?"** After any log, show a snackbar: "Diaper logged ·
  UNDO".
- **Night friendly.** Dark, warm colours, no pure white. The screen dims automatically
  during night hours (default 20:00–07:00).
- **Timers survive everything.** A timer is stored as its start time, so it keeps the
  right time if the page reloads, the app is closed or the phone restarts.
- **Every time is editable.** You will forget to tap Start. Every entry lets you change
  its start and end times afterwards.

## 2. Wall-device behaviour

The app replaces a phone app with a small always-on device on the wall.

- **Tap to start (S0).** On every fresh launch, a full-screen "Tap to start" screen. That
  one tap unlocks sound (needed for the chime) and turns on the screen wake lock.
- **Screen always on.** Use the Screen Wake Lock API and request it again whenever the
  app becomes visible.
- **Feed-due alert (S14).** When the next feed is due, a full-screen in-app alert with a
  chime. It does not depend on phone notifications.
- **Glance mode (S15).** After 60 seconds with no touch, show only the countdown and the
  last feed in huge text. One tap returns to Home. The feed-due alert still appears over
  glance mode.
- **Night dimming.** During night hours the whole UI dims (lower brightness overlay and
  softer colours). Alerts still show at full strength.
- **Offline.** After the first load, the app works with no internet.
- **Data safety.** Ask the browser to keep data permanently (`navigator.storage.persist()`).
  Make a daily automatic JSON backup and offer a manual export in Settings.
- **Locking the phone to the app** is done with Android's App pinning (a phone setting,
  not app code).

## 3. Screen list

| # | Screen | Type | Purpose |
|---|---|---|---|
| S0 | Tap to start | Full screen (every launch) | Unlock sound and keep the screen on |
| S1 | Setup | Full screen (first launch only) | Baby details, feeding defaults, reminders |
| S2 | Home | Main screen | Big buttons, next-feed countdown, "last done" info |
| S3 | Feeding – Choose + Live timer | Full screen | Pick breast or bottle, then the timer |
| S4 | Feeding – Details | Step after Stop | Bottle amount or breast side times, top-up, next feed |
| S5 | Burping – Timer + Details | Full screen | Burp timer, burp counter, result |
| S6 | Diaper – Quick log | Full screen | Pee / poop / both / dry, amount, poop details |
| S7 | Sleep – Timer + Details | Full screen | Sleep timer, where she slept |
| S8 | Vitamin D – Quick log | One tap + snackbar | Log the daily dose |
| S9 | Next-feed countdown | Card on Home | Countdown to the next feed |
| S10 | Today / Timeline | Main tab | All logs of a day, newest first, with day totals |
| S11 | Add / Edit entry | Full screen | Fix times, add something you forgot to log |
| S12 | Settings | Main tab | Everything from Setup, plus display and data |
| S13 | Dashboard (later) | Main tab | Day-by-day totals and trends |
| S14 | Feed-due alert | Full-screen overlay | Next feed is due: chime + Start feeding |
| S15 | Glance mode | Full-screen overlay | Huge countdown when idle |

**Navigation:** a slim navigation rail on the left with **Home · Today · Settings** (add
**Insights** when the dashboard comes).

## 4. Screens in detail

### S0. Tap to start

- Full screen, dark. App name "Log My Baby", the baby's name, and one huge button:
  **Tap to start**.
- The tap unlocks audio and requests the wake lock, then goes to Home (or to Setup on the
  very first launch).

### S1. Setup (first launch only, all editable later in Settings)

Three short steps with a progress list on the left (Baby → Feeding → Reminders), Back and
Next buttons, and "Start logging" at the end.

1. **Baby**
   - Baby's name
   - Date of birth, plus an optional time of birth
   - Gender: **Girl / Boy / Prefer not to say**. Used for wording ("She is 10 days old",
     "He is…", or the name) and later for growth charts, which differ by sex.
   - A live preview line: "She is 10 days old".
   - Age format: days up to 2 weeks, then weeks and days up to 3 months, then months.
2. **Feeding**
   - Default next feed in: **2 h / 3 h / Custom**
   - Count the next feed from: **Start of feed** (default; most doctors count this way) or
     End of feed
   - Milk units: **ml** / oz
3. **Reminders**
   - Vitamin D reminder time (default 10:00) and dose text as written on the label
     (for example "1 drop / 400 IU")
   - Night dimming hours: from (default 20:00) until (default 07:00)

### S2. Home (one-touch hub)

Left to right: the navigation rail, an info column, and the big button grid.

**Info column (top to bottom):**

1. **Header:** baby's name and age ("10 days old").
2. **Next-feed card (S9):** a progress ring with the countdown ("1:42"), "Next feed in
   1 h 42 m", "Due 6:40 AM · every 3 h", and "Start with: Right" (the breast side to start
   next). The card turns amber 15 minutes before it's due and red when overdue
   ("Overdue by 10 min").
3. **"Last" tiles (2 × 2):**
   - Fed: "1 h 18 m ago · 60 ml bottle"
   - Diaper: "40 m ago · Pee heavy"
   - Slept: "25 m ago · 2 h 20 m" (or "Sleeping 0:25" while the sleep timer runs)
   - Vitamin D: "Given 10:05 AM ✓" or "Not given · Due 10:00 AM" (amber)

**Big button grid (3 × 2):**

| Button | Tap does |
|---|---|
| **Feeding** | Opens S3: choose Breast or Bottle, then the timer starts |
| **Diaper** | Opens the quick log (S6) |
| **Sleep** | Starts the sleep timer (S7) |
| **Burping** | Starts the burp timer (S5) |
| **Vitamin D** | Logs the dose right away (S8) |
| **+ Other** | Manual entry (S11): pumping, bath, temperature, weight, note |

- While a timer runs, its button turns into a **STOP** button showing the running time, so
  starting and stopping is the same button in the same place. An active-timer banner also
  shows at the top ("Feeding · 12:34 · Left breast"); tapping it opens the live timer.
- Long-press any button to log something that already happened ("fed 20 min ago"); that
  opens S11 with the type already picked.

### S3. Feeding – Choose type, then Live timer

**Step 1 – Choose** (opens when you tap Feeding on Home):

- Title "How is she feeding?" and a line with the last feed ("Last feed: Bottle · 60 ml ·
  1 h 18 m ago").
- Two very large buttons: **Breast (direct)** and **Bottle**. Tapping either one starts the
  timer right away. Both look the same every time (the app does not remember or highlight
  the last type).
- The Breast button shows which side to start with ("start with Right").
- Back arrow returns to Home.

**Step 2 – Live timer:**

- A very large running timer, with "Started at 4:58 AM" and an edit link, in case you
  started late.
- A status chip with the type: "Feeding · Breast" or "Feeding · Bottle".
- **Breast only:** two big buttons, **LEFT | RIGHT**, with time counted per side. The active
  side is highlighted ("FEEDING NOW"); tapping the other side switches.
- **Bottle:** no side buttons. A simple "Bottle feed" panel says you'll add what was in the
  bottle and how much after you stop.
- **Pause / Resume**, and a big red **STOP** → S4.
- The back arrow returns to Step 1 to change the type.

### S4. Feeding – Details (after Stop)

It does not ask breast or bottle again. The left side shows the type and duration
("Bottle feed done · 18 min · 4:58–5:16 AM") and a small **"Was it a bottle? Change"** (or
"Was it breast? Change") button for mistakes. Then:

1. If **Bottle**:
   - What was in it: **Pumped breast milk** | **Formula** | **Mixed**
   - How much she drank: a large number with **− / +** buttons (steps of 5 ml) and quick
     chips **30 · 60 · 90 · 120 ml**. Defaults to the last bottle amount.
   - Optional: amount left over, so the app records how much she actually drank.
2. If **Breast (direct)**:
   - Time on each side, pre-filled from the timer and editable.
   - "Next time start with: **Right**", worked out automatically (the side used less) and
     shown on Home.
   - **Top-up bottle after?** **No top-up** (default) | **Pumped milk** | **Formula**.
     Picking a milk shows an amount stepper with quick chips **10 · 20 · 30 · 60 ml**. The
     top-up is saved as part of the same feed, so the day's ml total includes it.
3. **Next feed in:** **2 h / 3 h / Custom** (the default from Settings is pre-selected).
4. Notes (optional, collapsed): spit-up, fussy, sleepy feed.
5. **Save** (big).

After **Save**:

- The next-feed countdown starts (S9).
- The app goes to the burping timer (S5), which has a **Skip** button.

### S5. Burping – Timer + Details

- A banner: "Feed saved · next feed due 8:16 AM".
- A large running timer.
- A big **"Burped!"** counter button; each tap adds one (1, 2, 3…).
- How it went: **Good burp** | **Small burp** | **No burp**
- Spit-up: **None** | **A little** | **A lot**
- **Skip** and **Stop & save**.
- The burp entry is linked to the feed it followed, so the timeline shows them together.

### S6. Diaper – Quick log

Designed so most changes take **2 taps**:

1. **What?** — 4 big tiles: **Pee** | **Poop** | **Both** | **Dry**
2. **How much pee?** (if pee or both): **Light** | **Medium** | **Heavy**
3. **Poop colour and texture** (if poop or both, optional):
   - Colour swatches: mustard yellow, green, brown, black, red, white/pale
   - Texture: **Runny** | **Seedy** | **Soft** | **Formed**
4. Time: "Now", tap to change.
5. Rash cream applied? (small toggle)
6. A big **Save** button.

Safety note: if you pick **red, black (after the first few days) or white/pale**, show a
gentle line: "This colour can be worth checking with your paediatrician."

### S7. Sleep – Timer + Details

- An extra-dark screen (night style) with a large timer ("Asleep for 0:45:12") and "Fell
  asleep 5:20 AM · Edit".
- Where is she sleeping: **Crib | Bassinet | In arms | Pram | Car seat**
- A big **Woke up** button that stops the timer and saves.
- Optional detail: how she fell asleep (Feeding | Rocking | On her own).
- If you start a **Feeding** timer while sleep is running, ask: "End sleep now?"
  [Yes] [Keep both].

### S8. Vitamin D – Quick log

- One tap on the **Vitamin D** button logs it immediately (dose and time).
- Snackbar: "Vitamin D logged at 10:05 AM · UNDO".
- If it's already been given today, ask first: "Already given at 10:05 AM. Log another
  dose?" This prevents a double dose.
- At the reminder time, if not yet given, the Vitamin D tile turns amber and a small
  in-app banner appears ("Vitamin D due · Mark as given"). No phone notification needed.
- The Home tile shows ✓ or "Not given" for today.

### S9. Next-feed countdown

- Lives as the big card on Home (see S2).
- Starts automatically after a feed is saved, using the 2 h / 3 h / custom choice, counted
  from the start or end of the feed (Settings).
- 15 minutes before: the card turns amber.
- When due: the feed-due alert (S14) appears.
- Tapping the card lets you change it to 2 h / 3 h, set a custom time, or turn it off for
  this round.
- If you start a feed early, the countdown resets when you save.

### S10. Today / Timeline

- Day picker at the top (◀ Today ▶, with the date).
- **Day totals:** feeds (count, total ml, breast minutes), diapers (wet and dirty counts),
  sleep (total and longest stretch), Vitamin D (given or due).
  - Wet and dirty diaper counts matter at this age; doctors often ask for them.
- Filter chips: **All | Feeds | Diapers | Sleep | Medicine**.
- List of entries, newest first: coloured dot, time, title, detail.
  - 5:16 AM · Bottle · 60 ml · Pumped breast milk · 18 min
  - ↳ 5:20 AM · Burp · Good · 2 burps · 4 min (indented under its feed)
  - 4:40 AM · Pee · Heavy
  - 2:10 AM · Sleep · 2 h 20 m · Bassinet
- Tap an entry → S11 to edit. Swipe left to delete (with Undo).

### S11. Add / Edit entry

- Type selector: Feeding, Diaper, Sleep, Burp, Vitamin D, Pumping, Other.
- **Start time** and **end time** pickers (or a single time for diaper / medicine).
- The same fields as that type's screen (S4–S8).
- Notes.
- **Save** · Delete.
- Used for: fixing times, logging something after the fact, and "Other" items such as
  pumping sessions, bath, temperature or weight.
- After adding or editing a feed, ask: "Restart next-feed countdown from this feed?"
  [Yes] [No].

### S12. Settings

- **Baby:** name, date of birth, time of birth, gender.
- **Feeding:** default next-feed interval, count from start or end, default bottle amount,
  units (ml / oz).
- **Alerts:** feed-due alert on/off, how early to warn (default 15 min), chime sound and
  volume.
- **Medicines:** Vitamin D (time and dose). Later: add more medicines with name, dose and
  schedule.
- **Display:** night dimming hours (auto / always / off), glance-mode delay (default 60 s),
  big-text mode.
- **Data:** export to JSON / CSV (handy for the paediatrician), import a backup, see the
  date of the last automatic backup.

### S13. Dashboard (later)

- Feeds per day and ml per day
- Average time between feeds
- Wet / dirty diapers per day
- Sleep per day, longest stretch
- Breast side balance (left vs right)
- Vitamin D streak (days in a row)

### S14. Feed-due alert

- Full-screen overlay over whatever is showing (including glance mode and night dimming).
- Large text: "Feed due" with the time since the last feed ("Last fed 3 h ago · 60 ml
  bottle").
- Amber when due, red after 15 minutes overdue ("Overdue by 15 min").
- A gentle chime that repeats every 2 minutes until handled.
- Buttons: **Start feeding** (opens S3 Step 1) · **Snooze 15 min** · **Dismiss**.

### S15. Glance mode

- Appears after 60 seconds with no touch (setting).
- Shows only: the next-feed countdown in huge text, "Last fed 1 h 18 m ago · 60 ml", and a
  small line with any running timer ("Sleeping 0:45").
- Very dark, low brightness. Content shifts by a few pixels every few minutes to avoid
  screen burn-in.
- One tap anywhere returns to Home.

## 5. User flows

### Flow A – Feeding (the main loop)

1. Home → tap **Feeding** → choose **Breast (direct)** or **Bottle** → the timer starts
   immediately (S3).
2. Breast: tap **LEFT** / **RIGHT** to switch sides. Bottle: no sides, just let it run.
3. Tap **STOP** → S4 details.
4. Bottle: what was in it and how much. Breast: check the time per side, add a top-up if
   any. Then next feed in **2 h / 3 h** → **Save**.
5. The next-feed countdown starts on Home (S9).
6. Burping timer (S5) → result → **Stop & save** (or **Skip**).
7. Back on Home: "Last fed" updates, the countdown is running.
8. When the next feed is due: feed-due alert (S14) → **Start feeding** → back to step 1.

```
Home ─[Feeding]→ Breast or Bottle? ─[tap one]→ Live timer (L/R only for breast)
     ─[Stop]→ Details ─[Save]→ countdown starts → Burp timer ─[Stop & save / Skip]→ Home
     … countdown reaches 0 → Feed-due alert ─[Start feeding]→ Breast or Bottle? …
```

### Flow B – Diaper (2 taps)

1. Home → **Diaper** → S6.
2. Tap **Pee** → **Heavy** → **Save**. (For poop: tap Poop → optionally colour and texture
   → Save.)
3. Snackbar with Undo. Home "Diaper" tile updates.

### Flow C – Sleep

1. Home → **Sleep** → the timer starts; the Home button becomes "Sleeping 0:00 · STOP".
2. She wakes → **Woke up** → saved.
3. If a feed starts while sleep is running → "End sleep now?"

### Flow D – Vitamin D

1. At the reminder time the tile turns amber with an in-app banner. Tap **Vitamin D** (or
   **Mark as given** on the banner).
2. Logged at once, snackbar with Undo.
3. A second tap the same day asks before logging again.

### Flow E – "I forgot to log it"

1. Home → long-press **Feeding** (or Today → **+**) → S11 with Feeding selected.
2. Set start and end time and details → **Save**.
3. The app asks: "Restart next-feed countdown from this feed?" [Yes] [No].

### Flow F – Started the timer late / forgot to stop

- On S3, tap "Started at…" to move the start time back.
- If a feed timer runs for over 60 minutes, show an in-app prompt: "Feeding timer still
  running (1 h 05 m). Still feeding?" [Stop now] [Stop at…] [Still feeding].

### Flow G – First launch and every launch

1. Very first launch: S0 Tap to start → S1 Setup (3 steps) → Home.
2. Every later launch (page reload, phone restart): S0 Tap to start → Home, with any
   running timer restored from the database.

## 6. Data to store

All times are stored as UTC timestamps in milliseconds.

- **settings** (one record): baby name, date of birth, time of birth, gender, default feed
  interval, count from (start | end), units, default bottle amount, Vitamin D time and
  dose, night hours, alert lead time, glance delay, last backup time.
- **entries**: `id, type (feed | diaper | sleep | burp | medicine | pump | other), startAt,
  endAt (empty while a timer is running), details, linkedEntryId (burp → feed), notes,
  createdAt, updatedAt`.
  - Feed details: method (breast | bottle); for breast: seconds on left, seconds on right,
    last side, top-up milk (none | pumped | formula) and top-up ml; for bottle: milk type
    (pumped | formula | mixed), amount ml, leftover ml; paused intervals.
  - Diaper details: kind (pee | poop | both | dry), pee amount (light | medium | heavy),
    poop colour, poop texture, cream applied.
  - Sleep details: location, how she fell asleep.
  - Burp details: result (good | small | none), count, spit-up (none | little | lot).
  - Medicine details: name, dose.
  - Other details: label (pumping, bath, temperature, weight, note), value, unit.
- **nextFeed**: due time, interval used, snoozed until, turned off for this round.

## 7. Build order

1. **Project setup:** PWA, theme, Nunito font, navigation rail, empty screens, S0 Tap to
   start, wake lock.
2. **S1 Setup and S12 Settings basics** (settings saved in the database).
3. **S2 Home** with real data and **S8 Vitamin D** one-tap log with Undo.
4. **Feeding flow:** S3 choose and timer, S4 details with top-up.
5. **S9 countdown and S14 feed-due alert** with chime.
6. **S6 Diaper**, **S5 Burping**, **S7 Sleep**.
7. **S10 Today timeline** and **S11 Add / Edit entry**.
8. **Wall-device polish:** S15 glance mode, night dimming, daily backup and export.
9. **Later:** S13 dashboard, more medicines, a second device or sync.

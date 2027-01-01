# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.6.2] - 2027-01-01

### Changed

- Updated open root string indicators on the **Scales** fretboard to match the translucent amber ring style used on the **Chords** fretboard.

## [2.6.1] - 2027-01-01

### Changed

- Updated open root and muted string indicators on the **Chords** fretboard to match the translucent ring style of open non-root indicators (amber for open roots, slate for muted strings).

## [2.6.0] - 2027-01-01

### Added

- Added **Learn** sub-mode (**Scale Explorer & Positions**) inside the renamed **Scales** tab (`#/scales`), matching the **Chords** screen design: interactive 6-string fretboard (`Frets 0–15/17`), **Notes / Intervals / Fingers** display toggle, **Show Full Neck** ghost overlay, **Show Fret Numbers**, unified toolbar with `← Prev` / `Next →` and `Pos 1`–`Pos 5` chips, **Play** (`Space`) with **Asc & Desc** toggle animated Web Audio playback with speed and auto-play options, synchronized vertical SVG box diagram, clickable **Scale Formula** audition pills, 12 chromatic roots, 8 scale types (**Minor Pentatonic**, **Major Pentatonic**, **Major (Ionian)**, **Natural Minor**, **Blues**, **Dorian**, **Mixolydian**, **Harmonic Minor**), and 5 clickable neck-position thumbnails.
- Added **Blues**, **Dorian**, **Mixolydian**, and **Harmonic Minor** scales to **Free** practice and **Routines**.
- Added a dedicated **Chords** tab (`#/chords`) with **Learn** and **Practice** sub-modes:
  - **Chords — Learn (Chord Explorer & Voicings):** Interactive 6-string fretboard (`Frets 0–15`) with open (`○`) / muted (`×`) string markers, root and chord-tone pucks, **Fingers / Notes / Intervals** display switch, **Peek All Voicings**, synchronized vertical SVG chord box diagram with barre arcs, clickable chord formula pills to audition individual tones, 12 chromatic roots, 10 chord qualities (**Major**, **Minor**, **7**, **maj7**, **m7**, **sus2**, **sus4**, **add9**, **dim**, **5 (Power)**), Open + movable **CAGED** voicing navigation and thumbnail strip, and **Strum** (`Space`) / **Arpeggio** Web Audio playback with configurable strum speed.
  - **Chords — Practice (Chord Switching & Progressions):** Metronome-synced chord switching deck with beat-synced fretboard + translucent next-chord ghost rings, side-by-side **Now Playing** and **Next Up** vertical chord diagrams with beat countdown, beat indicator pads, progression timeline presets (**Pop I–V–vi–IV**, **Classic I–IV–V**, **50s I–vi–IV–V**, **Jazz ii–V–I**, **Minor i–VI–III–VII**, **2-Chord Switch**), **Custom Chord Drill** builder modal (2–8 slots + quick 2-chord drills), **Bars / Chord** selector (`1`, `2`, `4`), live BPM slider/steppers/**Tap Tempo**, **Auto-Strum Guide**, **1-Bar Count-in**, and optional **Tempo Ramp**.

### Changed

- Consolidated the **Learn** and **Test** screens into a single **Notes** tab (`#/notes`) as the first tab with **Learn** (flash drill & free exploration) and **Practice** (bidirectional Note ↔ Fret quizzes) sub-modes matching **Scales** and **Chords**; legacy `#/learn` and `#/test` links redirect cleanly to **Notes** in the corresponding sub-mode.
- Renamed the **Practice** tab (`#/practice`) to **Scales** (`#/scales`) with **Learn** and **Practice** sub-modes matching **Chords**; existing **Free** practice and saved **Routines** remain inside **Scales → Practice** and legacy `#/practice` links redirect cleanly to **Scales**.
- Updated top-bar navigation to 5 tabs (**Notes**, **Scales**, **Chords**, **Tuner**, **Metronome**) with **Notes** first (amber indicator light), **Chords** using a distinct teal indicator light, and live background pulse when scales or chord practice is running.

## [2.5.0] - 2026-12-31

### Added

- Added 9 selectable fretboard position inlay styles (**Dots**, **Acrylic Trapezoids**, **MOP Blocks**, **Super Split Blocks** with authentic alternating 3-piece and 2-piece diagonal cuts, **Split Parallelograms**, **Thumbnails**, **Sharkfins**, **Crowns**, and **Offset Dots**) across **Practice**, **Learn**, and **Test**, with wood-matched contrast and persistent preference saving (including automatic migration from earlier inlay IDs).
- Added 12 iconic **Guitar Presets** with brand filtering (**All**, **Gibson**, **Fender**, **More**) — **Les Paul Junior**, **Les Paul Studio**, **Les Paul Studio Session**, **Les Paul Custom**, **Les Paul Supreme**, **Fender Stratocaster (Rosewood)**, **Fender Stratocaster (Maple)**, **Gibson ES-345**, **Gretsch G6120 Nashville**, **Jackson Soloist SL1**, **Gibson SJ-200**, and **Ibanez RG Prestige** — plus a true-to-scale **Frets 1 – 12 Preview** in **Settings**.

### Changed

- Redesigned **Settings** as a tabbed **Split Guitar Browser + Mix & Match** modal (**Fretboard** and **About StringHabit** tabs) pairing the brand-filtered preset browser with a 5-swatch **Fretboard Wood** picker and a 3×3 visual **Position Inlays** grid rendered on the active wood grain.
- Aligned the sharp and flat accidental buttons in the **Test** mode note answer pad directly under their corresponding natural notes.

## [2.4.0] - 2026-12-29

### Added

- Added **Free Practice** mode inside the **Practice** tab so you can immediately pick any scale or spider/finger warmup, choose a key or finger pattern, direction, playback order (**Linear** or **Sequenced**: **3s (1-2-3)**, **4s (1-2-3-4)**, **Thirds (1-3)**), live tempo (`40–220 BPM` slider, steppers, presets, and **Tap Tempo**), and toggle continuous **Loop** playback with the beat-synced fretboard—without creating a routine.
- Added a **Save as Routine…** button in Free Practice to turn your current pattern, playback order, and tempo directly into a saved routine.
- Added a per-exercise **Linear / Sequenced** playback order toggle for scale steps in the **Routine Editor**, with selectable **3s (1-2-3)**, **4s (1-2-3-4)**, and **Thirds (1-3)** melodic sequence patterns and live routine badges.
- Added a **Show Fret Numbers** toggle button next to **Peek Notes** on the **Practice**, **Learn**, and **Test** screens (fret numbers are hidden by default and the preference persists across reloads) while keeping inlays, string badges, and interactive frets visible.

### Changed

- Added a **Mode** switch (**Free Practice** / **Routines**) to the **Practice** toolbar and updated the **Practice** tab tag and Quick Guide copy accordingly.
- Redesigned **Practice** mode (both **Free Practice** and **Routines**) into a compact fretboard-first layout with the fretboard directly below the header bar (removed redundant pattern/fret-range header pills and helper text, moved **Peek Notes** bottom-left and the legend bottom-right), above a single-row controls toolbar (with an upward-opening metronome options popover for Time Signature, Subdivision, Accent Beat 1, Count-in, and Guide Tone) and a streamlined 2-band playback deck (Free Practice pairs Transport with an expanded live BPM control) so the full neck fits cleanly above the fold on 1440×900 displays.
- Changed **Practice** screen defaults so **Accent Beat 1** starts off (independent of the **Metronome** tab) and **Guide Tone** starts on.
- Changed the default direction for **Spider / Finger Warmup** exercises (including the built-in **Morning Warmup** routine and new warmup steps) to **Asc & Desc**.
- Applied the compact fretboard-first **Practice** layout to the **Learn** and **Test** screens: placed the fretboard directly below the header bar (removing the redundant `Focusing:` pill and helper copy, moving **All 6**, **Peek Notes** [Learn only], and **Show Fret Numbers** to the bottom-left bar with a mode-aware legend on the bottom-right, and collapsing the fret-number header row completely when hidden), moved **Test** prompt/stats into the single-row middle controls toolbar, and compacted both playback/quiz decks (with inline answered feedback in **Test**, roving arrow-key navigation, and focus-preserving string plucks).

## [2.3.0] - 2026-12-24

### Added

- Added the StringHabit fretboard favicon (`favicon.svg`, `favicon.ico`), Apple touch icon, and web app manifest icons.
- Added selectable fretboard wood color options (**Ebony**, **Rosewood**, **Pau Ferro**, **Roasted Maple**, and **Maple**) in **Settings → Fretboard** with wood-grain textures, matched inlay styles, high-contrast string tuning on lighter woods, and persistent preference saving.
- Added a dedicated **Practice** tab (placed before **Learn**) for **Practice Routines**, including a built-in **Morning Warmup** template (spider warmup, G–E Major scales, Pentatonics, and C Ionian 3NPS across `110 → 176 → 220 BPM`), custom routine builder/editor, beat-synced fretboard note tracking (`Frets 0–15`/`17`) with optional **Peek Notes**, **1-Bar Count-in**, and **Guide Tone** audio.

### Changed

- Replaced the top-bar `?` Quick Guide button with a **Settings** gear icon containing collapsible **About StringHabit** and **Fretboard** sections.
- Changed the top-bar **Sound On** / **Muted** toggle to a compact speaker icon (with a slash through the speaker when muted).
- Restricted the **Metronome** keyboard shortcut to **`M`** only (removed `Space` from Metronome so `Space` stays dedicated to Learn and Practice drills).
- Removed the focused string row background wash across all fretboard wood themes; focused strings remain highlighted by the amber string wire and string toggle badges.

### Fixed

- Repositioned the 12th-fret double inlay markers to sit centered between strings 2–3 and strings 4–5 instead of directly behind strings 2 and 5.

## [2.2.0] - 2026-12-23

### Changed

- Renamed the app from **FretFlow** to **StringHabit** and configured the `stringhabit.com` custom domain.

## [2.1.0] - 2026-12-22

### Added

- Added a subtle footer showing the app version (and branch name + short commit SHA on branch preview builds).
- Added the [Apache License 2.0](LICENSE), [NOTICE](NOTICE), and project license metadata.

### Changed

- Gave **Tuner** mode a distinct **violet** accent and top-bar indicator light so all four modes (**Learn** amber, **Test** cyan, **Tuner** violet, **Metronome** emerald) have unique colors.
- Removed the **Open (0)** filter selector in **Learn** and **Test** modes; open strings are now always included.

### Fixed

- Fixed concatenated CSS class names in the fretboard (and hardened tuner tick classes) that broke wound-string wires, string badge alignment, note puck visibility, clickable fret hover indicators, and string pluck animations after Prettier formatting.

## [2.0.0] - 2026-12-20

### Added

- Dedicated **Tuner** view with multi-tuning presets (**Standard**, **Drop D**, **Half-Step Down (E♭)**, and **Open G**), **Guitar Strings** and **Chromatic** modes, Auto String detection, 12-note chromatic reference grid, live mic input meter, and real-time YIN pitch detection.
- Dedicated **Metronome** view with **Quarter**, **Eighth**, and **Triplet** subdivisions, **Accent Beat 1** toggle, visual beat pads, **Tap Tempo**, `40–220 BPM` slider with `−5` / `−1` / `+1` / `+5` steppers, and quick **Tempo Presets** (**Largo** through **Presto**).
- Hash-based view routing (`#/learn`, `#/test`, `#/tuner`, `#/metronome`) with background metronome playback across tabs and pulsing live status indicator in the header.
- Synced Stitch v2 prototype assets and extracted style guide in `.stitch/`.

### Changed

- Redesigned the UI from the Stitch **FretFlow — Clickable Prototype (Clean & Intuitive)** with unified 4-tab navigation (**Learn**, **Test**, **Tuner**, **Metronome**), streamlined note filter toolbar, and inline string-focus toggles (`1`–`6` and `All 6`) directly on the fretboard.
- Simplified **Learn Mode** pace and active-recall delay controls from logarithmic detent sliders to crisp preset pills (**Flash Pace**: `5s`, `3s`, `1.7s`, `1s`, `.65s`; **Recall Delay**: `Off`, `1.5s`, `2.5s`, `4s`).
- Migrated frontend architecture from vanilla HTML5/CSS/JS to **React 19 + Vite + TypeScript + Tailwind CSS v4** while keeping Web Audio synthesis, YIN pitch detection, `ShuffledDeck` randomization, and `localStorage` preferences intact.

## [1.0.0] - 2026-12-20

### Added

- Interactive 6-string guitar fretboard trainer covering open strings (`0`) through the `12th` fret, with tapered fret proportions, bone nut, inlay markers (`3, 5, 7, 9`, double `12`), accurate string gauges, and Web Audio plucked string synthesis.
- Multi-string focus selection (`6th · Low E` through `1st · High e`, plus `All 6 Strings`) with Note Set filters (**All 12**, **Naturals (A–G)**, **♯ / ♭ Only**, **Markers**), accidental display styles (`♯`, `♭`, `♯/♭`), and optional **Open Strings (`0`)**.
- **Learn Mode**: non-repeating shuffled momentary note flash drills with logarithmic magnetic-detent sliders for Flash Speed (`5.0s` → `0.65s`) and active-recall **Show `'?'` First** delay (`5.0s` → `0.4s`, enabled by default), **Peek Notes** overlay, and click-to-hear free fretboard exploration.
- **Test Mode**: bidirectional quizzes (**Given Fret → Name Note**, **Given Note → Find Fret**, and **Mixed**), chromatic note pad, fret pad, keyboard input, and live Score, Accuracy, Streak, and Best Streak tracking.
- **Global Guitar Tuner Companion** (`T` shortcut): real-time YIN fundamental pitch detection (`A4 = 440 Hz`) with `52–1400 Hz` bandpass filtering, Standard (`E A D G B e`) and Chromatic modes, precision `−50¢` to `+50¢` cents gauge with `±5¢` sweet spot, auto/manual string lock, live top-bar status LED, and playable open-string reference tones.
- **Global Metronome Companion** (`M` shortcut): sample-accurate Web Audio lookahead scheduler (`40–240 BPM`), `−` / `+` steppers (`Shift+Click` for `±5 BPM`), Tap Tempo, `2/4`, `3/4`, `4/4`, and `6/8` time signatures with accented visual beat dots, and live top-bar BPM/beat LED.
- Responsive layouts for tablet and phone viewports, welcome onboarding modal with Help button, Feedback dialog with GitHub issue templates, and GitHub Actions workflow for GitHub Pages deployment.
- Extracted Stitch design system (`.stitch/DESIGN.md`), project metadata (`.stitch/metadata.json`), and static UI state snapshots for v2 design iteration.

[unreleased]: https://github.com/nulldriver/stringhabit/compare/v2.6.2...HEAD
[2.6.2]: https://github.com/nulldriver/stringhabit/compare/v2.6.1...v2.6.2
[2.6.1]: https://github.com/nulldriver/stringhabit/compare/v2.6.0...v2.6.1
[2.6.0]: https://github.com/nulldriver/stringhabit/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/nulldriver/stringhabit/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/nulldriver/stringhabit/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/nulldriver/stringhabit/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/nulldriver/stringhabit/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/nulldriver/stringhabit/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/nulldriver/stringhabit/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/nulldriver/stringhabit/releases/tag/v1.0.0

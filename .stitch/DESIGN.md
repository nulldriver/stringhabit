---
name: StringHabit
colors:
  background: '#0b0e14'
  on-background: '#f3f6fc'
  surface: '#121722'
  surface-dim: '#0c1018'
  surface-bright: '#1b2336'
  surface-container-lowest: '#0b0f17'
  surface-container-low: '#0d111a'
  surface-container: '#121722'
  surface-container-high: '#181f2e'
  surface-container-highest: '#20293d'
  surface-variant: '#221610'
  on-surface: '#f3f6fc'
  on-surface-variant: '#9aa6be'
  inverse-surface: '#f3f6fc'
  inverse-on-surface: '#0b0e14'
  outline: '#8c9ab5'
  outline-variant: '#2b3447'
  surface-tint: '#f59e0b'
  primary: '#f59e0b'
  on-primary: '#11151c'
  primary-container: '#2f2416'
  on-primary-container: '#fbbf24'
  inverse-primary: '#fbbf24'
  secondary: '#38bdf8'
  on-secondary: '#062235'
  secondary-container: '#162a3a'
  on-secondary-container: '#e0f2fe'
  tertiary: '#10b981'
  on-tertiary: '#052e16'
  tertiary-container: '#112a27'
  on-tertiary-container: '#a7f3d0'
  error: '#f43f5e'
  on-error: '#ffffff'
  error-container: '#2d1823'
  on-error-container: '#fecdd3'
  violet: '#a78bfa'
  on-violet: '#1e1b4b'
  coral: '#f43f5e'
typography:
  display-note:
    fontFamily: Inter
    fontSize: 26px
    fontWeight: '800'
    lineHeight: 32px
    letterSpacing: -0.03em
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.02em
  title-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 22px
    letterSpacing: -0.015em
  body-base:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0em
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '650'
    lineHeight: 14px
    letterSpacing: 0.07em
  mono-metric:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '700'
    lineHeight: 18px
    letterSpacing: 0em
  mono-micro:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 8px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  full: 9999px
spacing:
  unit: 4px
  xs: 6px
  sm: 10px
  md: 14px
  lg: 18px
  xl: 24px
  gutter: 14px
  margin-mobile: 10px
  margin-desktop: 22px
---

# Design System: StringHabit

## 1. Visual Theme & Atmosphere

StringHabit embodies a **nocturnal recording-studio aesthetic**—a calm, focused, hardware-inspired workspace modeled after high-end guitar pedals, rack-mounted tuners, and digital audio workstations. Set against a deep obsidian-navy canvas illuminated by a subtle top-center ambient spotlight, every panel feels like anodized dark aluminum with razor-thin translucent borders and softly glowing LED indicators. The mood is disciplined, tactile, and distraction-free, engineered so a guitarist can glance up from their instrument in a dimly lit practice room and immediately read note names, fret positions, and tuning pitch without visual glare.

What gives StringHabit its unmistakable warmth and craft is the deliberate contrast between **cool slate digital precision** and **organic instrument materiality**. Sitting directly beneath the header bar in **Practice**, **Learn**, and **Test** modes is a customizable 6-string guitar neck (**Ebony**, **Rosewood**, **Pau Ferro**, **Roasted Maple**, or **Maple**) paired with **9 selectable fretboard position inlay styles** (**Dots**, **Acrylic Trapezoids**, **MOP Blocks**, **Super Split Blocks**, **Split Parallelograms**, **Thumbnails**, **Sharkfins**, **Crowns**, and **Offset Dots**) and **12 iconic Guitar Presets** configurable in Settings. Each neck renders with subtle wood grain, an ivory bone nut, brushed nickel-silver fret wires, and bronze-wound bass strings. Purposeful, color-coded luminous accents identify each mode—Coral for Practice, Warm Tube Amber for Learn, Electric Studio Cyan for Test, Studio Violet for Tuner, and Signal Emerald for Metronome and active-play highlights.

---

## 2. Color Palette & Roles

### Primary Foundation
Cool, blue-tinted obsidian and midnight-slate neutrals create a layered depth hierarchy without relying on heavy drop shadows.

- **Deep Studio Obsidian (`#0b0e14`)** — Base application canvas (`--bg-canvas`), paired with a radial top-center spotlight glow of **Ambient Navy Haze (`#1b2336`)** fading into the canvas.
- **Recessed Instrument Well (`#0d111a` / `#0c1018` / `#0b0f17`)** — Sunken inner containers for segmented control tracks (`--color-recessed`), the tuner cents gauge card, learn/test readout cards, stat pills, live fretboard preview wells, and inputs.
- **Midnight Slate Surface (`#121722`)** — Primary deck and panel container fill (`--bg-surface`), also used at 88% opacity with a 12px backdrop blur on the top navigation bar.
- **Elevated Rack Slate (`#181f2e`)** — Raised interactive surfaces (`--bg-surface-elevated`) for buttons, string pills, utility toggles, active segmented tabs, and fretboard string badges.
- **Hover Steel Slate (`#20293d`)** — Interactive hover fill (`--color-hover`) for elevated controls.
- **Hairline Translucent Borders (`rgba(255, 255, 255, 0.08)` subtle / `rgba(255, 255, 255, 0.16)` strong)** — Crisp 1px structural framing (`--border-subtle`, `--border-strong`) that separates dark surfaces cleanly.

### Accent & Interactive
Each accent color carries a distinct semantic identity across modes and companion instruments, paired with translucent matching glows (`rgba(..., 0.34–0.38)`).

- **Warm Tube Amber (`#f59e0b`) & Glowing Gold (`#fbbf24`)** — Primary brand and Learn Mode accent (`--accent-amber`, `--accent-amber-bright`). Used for the primary "Start Flash" CTA, active Focus String pills, focused guitar strings, momentary flash pucks, metronome Beat 1 downbeats, active Flash Pace pills, and Settings modal active selections (`Done` button, selected wood/inlay/preset highlights, and live preview caption).
- **Studio Electric Cyan (`#38bdf8`)** — Secondary interactive and active-recall accent (`--accent-cyan`). Used for Test Mode tab dot and eyebrows, "Show '?' First" mystery pucks, active Recall Delay cues, the "Start Mic" tuner CTA, detected guitar strings, clickable fret hover rings, and input focus rings.

### Typography & Text Hierarchy
- **Crisp Chalk White (`#f3f6fc`)** — Primary headings, active control labels, note names, and stat values (`--text-primary`).
- **Cool Studio Silver (`#9aa6be`)** — Secondary descriptions, inactive tabs/buttons, status text, and hints (`--text-secondary`).
- **Muted Slate Gray (`#8c9ab5`)** — Uppercase section labels, fret numbers, legend copy, tick marks, and idle badges (`--color-ink-muted`).
- **High-Contrast Dark Inks (`#11151c`, `#062235`, `#052e16`)** — Used exclusively as button and puck text on top of bright Amber, Cyan, and Emerald gradients to guarantee effortless contrast.

### Functional States
- **Studio Violet (`#a78bfa`)** — Dedicated **Tuner** tab mode indicator accent, ensuring all five primary mode tabs have distinct semantic LED colors (**Practice** coral `#f43f5e`, **Learn** amber `#f59e0b`, **Test** cyan `#38bdf8`, **Tuner** violet `#a78bfa`, **Metronome** emerald `#10b981`).
- **In-Tune Signal Emerald (`#10b981`, bright `#34d399`, tint `#a7f3d0`)** — Success, active-beat, and rhythm state (`--accent-emerald`). Powers the Practice and Metronome Start buttons, normal beat pulses, correct quiz answers, the tuner's `±5¢` in-tune sweet spot, locked-in tuner badge/LEDs, and tuned-string indicator dots.
- **Alert Rose Coral (`#f43f5e`, bright `#fb7185`, tint `#fecdd3`)** — Practice mode tab dot, Delete actions, error, and far-off-pitch state (`--accent-coral`). Highlights wrong quiz guesses, error feedback banners, microphone error messages, and far flat/sharp tuner warnings.

### Instrument & Tactile Materiality (Fretboard)
- **Selectable Fretboard Wood Themes (`data-wood`)** — Configured in **Settings → Fretboard**:
  - **Ebony** (`#1b1d22` → `#131519` → `#0d0e11`)
  - **Rosewood (default)** (`#2b1d16` → `#21150f` → `#1b110c`)
  - **Pau Ferro** (`#5c3825` → `#4a2c1c` → `#3b2114`)
  - **Roasted Maple** (`#8b5c34` → `#764c29` → `#613c1e`)
  - **Maple** (`#d1ab72` → `#c1965a` → `#ad8045`)
- **Selectable Position Inlays (`data-inlay`)** — Configured independently or via **Guitar Presets** in **Settings → Fretboard**, rendered with wood-matched contrast (pearlescent light gradients on dark woods; dark-ink contrast on **Maple** and **Roasted Maple**):
  - **Dots** (`dots`) & **Offset Dots** (`offset-dots`): frets `3, 5, 7, 9, 15, 17` + double markers at fret `12`.
  - **MOP Blocks** (`mop-blocks`) & **Super Split Blocks** (`super-split-blocks`): frets `1, 3, 5, 7, 9, 12, 15, 17`; Super Split Blocks use authentic alternating 3-piece diagonal cuts (`1, 5, 9, 15`) and 2-piece cuts (`3, 7, 12, 17`).
  - **Acrylic Trapezoids** (`acrylic-trapezoids`), **Split Parallelograms** (`split-parallelograms`), **Thumbnails** (`thumbnails`), **Sharkfins** (`sharkfins`), & **Crowns** (`crowns`): frets `3, 5, 7, 9, 12, 15, 17`.
- **Bone Ivory Nut (`#e8dec8`, gradient `#cfc3ab` → `#efe6d5` → `#b9ad96`)** — 9px tactile separator between the open-string zone and Fret 1 (`--nut-ivory`).
- **Nickel-Silver Fret Wire (`#b6c0cf`, gradient `#6e7785` → `#e2e8f0` → `#58606e`)** — 3.5px metallic dividers marking frets (`--fret-metal`).
- **Wound Bronze & Steel Strings** — Realistic string gauges that glow warm gold (`#fde68a` → `#f59e0b` → `#b45309`) when focused, without a background row wash.

---

## 3. Typography Rules

### Font Families
- **UI & Display Sans (`Inter`, system-ui fallback)** — Clean, geometric-humanist sans-serif for crisp legibility in dense control strips and musical note names (`F♯`, `B♭`).
- **Technical Monospace (`JetBrains Mono`, ui-monospace fallback)** — Used for precision data: fret numbers, string numbers, BPM readouts, cents offsets (`+3¢`), frequencies (`440 Hz`), keyboard shortcut caps (`Space`, `T`, `M`), quiz scores, and preset metadata. Paired with `font-variant-numeric: tabular-nums` on live readouts so values never jitter.

### Hierarchy & Weights
| Role | Font Family | Size | Weight | Line Height / Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Note Badge** | Inter | `1.52rem–1.65rem` (24–26px) | `800` (ExtraBold) | Tight (`-0.03em`) | Big note readout in Learn Mode, Quiz target badge, Tuner note badge |
| **Brand & Section Heading** | Inter | `1.1rem–1.15rem` (17.5–18.4px) | `700–750` (Bold) | Tight (`-0.02em`) | Brand title (`StringHabit`), Settings/Dialog titles |
| **Readout Title** | Inter | `1.04rem` (16.6px) | `700` (Bold) | Default | Flash position title (`6th String · Fret 5`) |
| **Primary Controls & Tabs** | Inter | `0.85rem–0.95rem` (13.6–15px) | `600–750` (SemiBold–Bold) | Default | Mode tabs, primary/secondary buttons, chromatic answer pad buttons |
| **Body & Hints** | Inter | `0.78rem–0.90rem` (12.5–14.4px) | `400–550` (Regular–Medium) | Relaxed (`1.35–1.5`) | Utility buttons, hints, tips, status text, dialog copy |
| **Monospace Metrics** | JetBrains Mono | `0.72rem–0.90rem` (11.5–14.4px) | `650–750` (Bold) | Tabular numerals | Stats (`Score`, `Streak`), cents pill, BPM pill, fret pad, Settings footer summary |
| **Uppercase Micro-Labels** | Inter | `0.68rem–0.72rem` (10.9–11.5px) | `650–700` (SemiBold–Bold) | Wide (`0.06em–0.08em`) | Control group labels (`FOCUS STRINGS`, `GUITAR PRESETS`), deck eyebrows, stat labels |
| **Instrument Scale Marks** | JetBrains Mono | `0.65rem–0.75rem` (10.4–12px) | `500–700` | Tight (`1.0–1.1`) | Fret numbers (`0–12`), tuner scale (`−50¢` to `+50¢`), pace/recall preset pills (`1.0s`, `2.5s`) |

---

## 4. Component Stylings

### Buttons
- **Primary Transport CTAs**: `10px` corner radius, diagonal `135deg` metallic-luminous gradients with dark high-contrast ink and a soft colored glow shadow:
  - *Learn Flash / Settings Done*: Amber gradient (`#fbbf24` → `#f59e0b`), `#11151c` text, amber glow.
  - *Tuner Mic*: Cyan gradient (`#38bdf8` → `#0284c7`), `#062235` text, cyan glow.
  - *Practice / Metronome Start*: Emerald gradient (`#34d399` → `#10b981`), `#052e16` text, emerald glow.
  - *Running / Active Stop State*: Cool neutral slate gradient (`#334155` → `#1e293b`) with `#f8fafc` text and no glow.
  - *Key Hints*: Embedded `<kbd>` pills (`5px` radius, `JetBrains Mono`) hidden automatically on touch devices.
- **Secondary & Ghost Buttons**: Elevated slate (`--bg-surface-elevated`) with `--border-strong` for secondary actions; transparent with subtle `rgba(255,255,255,0.06)` hover tint for ghost actions.

### Navigation (`TopBar`)
- **Primary 5-Tab Mode Switcher**: Recessed pill-well (`#0d111a`, `11px` radius, `4px` padding) housing **Practice** (coral dot), **Learn** (amber dot), **Test** (cyan dot), **Tuner** (violet dot), and **Metronome** (emerald dot). The active tab elevates to `--bg-surface-elevated` (`#181f2e`) with a subtle top inner highlight.
- **Top-Right Utilities**: Compact icon-only **Sound On / Muted** speaker toggle and a **Settings** gear button opening the tabbed **Settings** modal (**Fretboard** and **About StringHabit** tabs).

### Mode Decks & Views
- **Practice Mode Deck**: Compact fretboard-first stack directly below `TopBar`. Single-row middle toolbar houses `[Free Practice | Routines]`, inline Pattern / Direction / Scale Playback Order (`Linear`, `Seq: 3s`, `Seq: 4s`, `Seq: Thirds`) or Routine selector/actions, `Save as Routine…`, and an upward-opening **Practice Options** popover (`4/4 · Quarter ▾`) for Time Signature, Subdivision, Accent Beat 1, Count-in, and Guide Tone. Below sits a 2-band playback deck (12-key strip + beat pads; `Start`/`Space`, `Restart`, `Loop` + live BPM slider/steppers/Tap Tempo/chips).
- **Learn Mode Deck**: Shares the fretboard-first stack. Band 1 pairs crisp preset pills for **Flash Pace** (`5s`, `3s`, `1.7s`, `1s`, `.65s`) and **Recall Delay** (`Off`, `1.5s`, `2.5s`, `4s`) with live readout labels. Band 2 houses the recessed readout card (`—` / `?` / revealed note badge + position title) alongside `Start Flash` (`Space`) and `Next` transport controls.
- **Test Mode Deck**: Shares the fretboard-first stack with prompt type and score/streak stats in the single-row middle toolbar. Band 1 is a compact prompt / inline feedback arena (cyan when asking, emerald when correct, coral when wrong). Band 2 provides the chromatic note answer pad (with sharp/flat accidental buttons aligned directly beneath their corresponding natural notes) or the `0–12` fret answer pad.
- **Dedicated Tuner View**: Full-width studio deck with 4 tuning presets (**Standard**, **Drop D**, **Half-Step Down (E♭)**, **Open G**), **Guitar Strings** / **Chromatic** toggle, live mic level bar, recessed `−50¢` to `+50¢` cents gauge with `±5¢` emerald sweet spot and glowing vertical needle, Auto String detection, and playable open-string / 12-note chromatic reference pads.
- **Dedicated Metronome View**: Full-width studio deck with **Time Signature** (`4/4`, `3/4`, `6/8`, `2/4`), **Subdivision** (`Quarter`, `Eighth`, `Triplet`), **Accent Beat 1** toggle, visual beat pads (`metroBeatPop`), **Tap Tempo**, `40–220 BPM` slider with `−5 / −1 / +1 / +5` steppers, and quick **Tempo Presets** (**Largo** through **Presto**).
- **Settings Modal (`SettingsModal`)**: Tabbed `max-w-[53.75rem]` (`860px`) studio dialog (`[Fretboard | About StringHabit]`) with hairline border and deep backdrop shadow:
  - **Live Preview**: Full-width true-to-scale **Frets 1 – 12 Preview** strip in a recessed well showing the active wood grain and position inlays with highlighted fret numbers (`1, 3, 5, 7, 9`, amber `12`).
  - **Split Guitar Browser + Mix & Match** (`grid-cols-[290px_1fr]` on desktop): Left column lists the **12 Guitar Presets** with `All / Gibson / Fender / More` filter chips and mini wood/inlay badges; right column provides the 5-swatch **Fretboard Wood** picker and a 3×3 visual **Position Inlays** grid rendered on the active wood grain.
  - **Footer**: Recessed bar displaying the active preset name or `Custom · <Wood> · <Inlay>` summary in monospace alongside the amber **Done** button.
- **Footer (`AppFooter`)**: Subtle centered monospace footer showing the app version link (and a compact amber `preview` branch + short commit SHA pill on branch preview builds).

### Domain-Specific Components
- **6-String Tapered Fretboard (`.fretboard-wood`)**: CSS Grid with an open-string zone, `9px` ivory nut, and realistically tapered fret columns (`0–12` in Learn/Test; `0–15`/`17` in Practice). Bottom-left bar holds `All 6` (Learn/Test), `Peek Notes` (Practice/Learn), and `Show Fret Numbers` (hidden by default); bottom-right holds a mode-aware legend. Circular `31px` **Note Pucks** render in 5 semantic styles: Ghost Peek, Amber Flash, Pulsing Cyan Mystery `?`, Emerald Correct, and Coral Wrong.

---

## 5. Layout Principles

### Grid & Structure
- **Centered Studio Rack Shell**: Single vertical flex stack constrained to `max-width: 1240px`, centered with `20px 24px 36px` desktop padding and `12px–16px` vertical gaps between decks.
- **Shared Fretboard-First Stack (Practice, Learn, Test)**:
  1. **TopBar** (5-tab navigation, speaker toggle, Settings gear).
  2. **Hero: Fretboard Stage** directly below `TopBar`, with bottom-left utility toggles and bottom-right legend (collapsing the fret-number header row cleanly when fret numbers are hidden).
  3. **Single-Row Middle Controls Toolbar** tailored to the active mode.
  4. **Compact Mode Deck** sized so the entire workflow fits comfortably above the fold on `1440×900` displays.
- **Whitespace & Alignment**: `4px` base rhythm; tight `6px–10px` internal control clusters inside decks separated by `14px` outer gaps. Center-balanced symmetry for precision gauges (`0¢` tuner scale) and mirrored horizontal alignment across topbars and toolbars.
- **Responsive & Touch**: Stacks gracefully at `≤1060px`, `≤900px`, and `≤640px` (2-column tabs, scrollable fretboard stage, single-column Settings modal). Touch devices enforce `38px–44px` minimum hit targets and hide desktop `<kbd>` shortcut hints.

---

## 6. Design System Notes for Stitch Generation

### Language to Use
Describe screens as a **dark studio hardware interface**, **nocturnal musician's workbench**, or **modern DAW / guitar pedal UI**. Emphasize **anodized midnight-slate panels (`#121722`)**, **recessed dark instrument wells (`#0c1018`)**, **hairline translucent borders**, **soft LED glow indicators**, **tactile guitar wood-and-inlay materiality**, and **tabular monospace precision metrics**. Avoid bright SaaS gradients, pure `#000000` flat blacks, or heavy drop shadows.

### Component Prompts
- **Top Navigation**: *"Dark recording-studio topbar on Midnight Slate (`#121722`) with 1px translucent border and 16px radius. Left: amber fretboard icon, bold 'StringHabit' title, and mode tag. Center: recessed `#0d111a` segmented pill with 'Practice' (coral dot), 'Learn' (amber dot), 'Test' (cyan dot), 'Tuner' (violet dot), and 'Metronome' (emerald dot). Right: icon-only speaker toggle and Settings gear."*
- **Fretboard-First Mode Layout (1440×900)**: *"Place the tapered 6-string guitar neck card directly under the topbar with customizable wood grain and position inlays, 'All 6' / 'Peek Notes' / 'Show Fret Numbers' bottom-left, and mode-aware legend bottom-right. Below sits a single-row dark slate controls toolbar, followed by the compact 2-band mode deck fitting cleanly above the fold."*
- **Dedicated Tuner View**: *"Full-width Midnight Slate (`#121722`) studio tuner deck featuring a tuning preset selector (Standard, Drop D, Half-Step Down, Open G), Guitar Strings / Chromatic toggle, cyan gradient 'Start Mic' CTA with input level bar, recessed `#0c1018` cents gauge with bold central note badge, `−50¢` to `+50¢` tick scale, dashed emerald `±5¢` sweet spot, glowing vertical needle, and playable reference pads."*
- **Settings Modal (Split Guitar Browser + Mix & Match)**: *"Centered `860px` dark studio modal with `[Fretboard | About StringHabit]` segmented tabs. Top: full-width recessed 'Frets 1 – 12 Preview' strip rendering live wood grain and inlays. Below: two-column split — left `290px` column with `All / Gibson / Fender / More` chips and scrollable list of 12 Guitar Presets with mini wood/inlay badges; right column with 5-swatch Fretboard Wood picker and 3×3 visual Position Inlays grid rendered on active wood grain. Recessed footer with monospace active build summary and amber 'Done' button."*

### Incremental Iteration
- Keep **semantic color separation strict**: Coral for Practice/errors, Amber for Learn/focus/Settings selection, Cyan for Test/recall/mic, Violet for Tuner, and Emerald for Metronome/in-tune/correct.
- Preserve **surface hierarchy**: interactive controls on Elevated Rack Slate (`#181f2e`), data displays/tracks/previews inside Recessed Instrument Wells (`#0c1018`), hosted in Midnight Slate (`#121722`) decks.

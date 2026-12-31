import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FRETBOARD_INLAY,
  FRETBOARD_INLAY_OPTIONS,
  FRETBOARD_WOOD_OPTIONS,
  FRET_NUMBERS,
  GUITAR_BUILD_PRESETS,
  QUICK_GUIDE_ITEMS,
  type FretboardInlayId,
  type FretboardWoodId,
} from '../data/presets';
import { FretboardInlay, FretboardInlayThumb } from './FretboardInlay';

type SettingsTab = 'fretboard' | 'about';
type BrandFilter = 'all' | 'Gibson' | 'Fender' | 'more';

const BRAND_FILTER_OPTIONS: readonly { readonly id: BrandFilter; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Gibson', label: 'Gibson' },
  { id: 'Fender', label: 'Fender' },
  { id: 'more', label: 'More' },
];

const PREVIEW_STRING_STYLES: readonly React.CSSProperties[] = [
  { height: '1px', opacity: 0.65 },
  { height: '1.25px', opacity: 0.72 },
  { height: '1.5px', opacity: 0.78 },
  { height: '1.8px', opacity: 0.84 },
  { height: '2.2px', opacity: 0.9 },
  { height: '2.6px', opacity: 0.95 },
];

const STANDARD_HIGHLIGHT_FRETS = new Set([1, 3, 5, 7, 9]);

export interface SettingsModalProps {
  readonly open: boolean;
  readonly fretboardWood: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly fretboardPreset?: string | null;
  readonly defaultAboutOpen?: boolean;
  readonly onChangeFretboardWood: (wood: FretboardWoodId) => void;
  readonly onChangeFretboardInlay?: (inlay: FretboardInlayId) => void;
  readonly onSelectBuild?: (
    wood: FretboardWoodId,
    inlay: FretboardInlayId,
    presetId?: string,
  ) => void;
  readonly onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  fretboardWood,
  fretboardInlay = DEFAULT_FRETBOARD_INLAY,
  fretboardPreset = null,
  defaultAboutOpen = false,
  onChangeFretboardWood,
  onChangeFretboardInlay,
  onSelectBuild,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fretboardTabRef = useRef<HTMLButtonElement | null>(null);
  const aboutTabRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const fretboardTabId = useId();
  const aboutTabId = useId();
  const fretboardPanelId = useId();
  const aboutPanelId = useId();
  const [activeTab, setActiveTab] = useState<SettingsTab>(defaultAboutOpen ? 'about' : 'fretboard');
  const [brandFilter, setBrandFilter] = useState<BrandFilter>('all');
  const [localPresetId, setLocalPresetId] = useState<string | null>(fretboardPreset);
  const preferredPresetId = fretboardPreset ?? localPresetId;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const activeWoodOption =
    FRETBOARD_WOOD_OPTIONS.find((w) => w.id === fretboardWood) ?? FRETBOARD_WOOD_OPTIONS[1];
  const activeInlayOption =
    FRETBOARD_INLAY_OPTIONS.find((i) => i.id === fretboardInlay) ?? FRETBOARD_INLAY_OPTIONS[0];

  const matchedPreset = useMemo(() => {
    if (preferredPresetId) {
      const preferred = GUITAR_BUILD_PRESETS.find((p) => p.id === preferredPresetId);
      if (preferred && preferred.wood === fretboardWood && preferred.inlay === fretboardInlay) {
        return preferred;
      }
    }
    return GUITAR_BUILD_PRESETS.find((p) => p.wood === fretboardWood && p.inlay === fretboardInlay);
  }, [preferredPresetId, fretboardWood, fretboardInlay]);

  const filteredPresets = useMemo(() => {
    if (brandFilter === 'all') return GUITAR_BUILD_PRESETS;
    if (brandFilter === 'more') {
      return GUITAR_BUILD_PRESETS.filter((p) => p.brand !== 'Gibson' && p.brand !== 'Fender');
    }
    return GUITAR_BUILD_PRESETS.filter((p) => p.brand === brandFilter);
  }, [brandFilter]);

  const handleSelectPreset = (id: string, wood: FretboardWoodId, inlay: FretboardInlayId) => {
    setLocalPresetId(id);
    if (onSelectBuild) {
      onSelectBuild(wood, inlay, id);
    } else {
      onChangeFretboardWood(wood);
      onChangeFretboardInlay?.(inlay);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextTab: SettingsTab | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      nextTab = activeTab === 'fretboard' ? 'about' : 'fretboard';
    } else if (e.key === 'Home') {
      nextTab = 'fretboard';
    } else if (e.key === 'End') {
      nextTab = 'about';
    }
    if (!nextTab) return;
    e.preventDefault();
    setActiveTab(nextTab);
    if (nextTab === 'fretboard') {
      fretboardTabRef.current?.focus();
    } else {
      aboutTabRef.current?.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="app-dialog bg-surface text-ink-primary dark:bg-surface dark:text-ink-primary m-auto max-h-[calc(100dvh-2rem)] w-[min(53.75rem,calc(100%-2rem))] overflow-hidden rounded-lg border border-white/16 p-0 shadow-[0_24px_60px_rgba(0,0,0,0.62)] dark:border-white/16"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        {/* Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-3.5">
          <h2 id={titleId} className="m-0 text-[1.1rem] font-bold tracking-[-0.02em]">
            Settings
          </h2>

          <div
            className="bg-recessed inline-flex gap-0.5 rounded-[9px] border border-white/8 p-[3px]"
            role="tablist"
            aria-label="Settings Sections"
          >
            <button
              ref={fretboardTabRef}
              id={fretboardTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'fretboard'}
              aria-controls={fretboardPanelId}
              tabIndex={activeTab === 'fretboard' ? 0 : -1}
              onClick={() => setActiveTab('fretboard')}
              onKeyDown={handleTabKeyDown}
              className={`rounded-[6px] px-3 py-1.25 text-[0.78rem] font-semibold transition-all ${
                activeTab === 'fretboard'
                  ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-ink-secondary hover:text-ink-primary bg-transparent'
              }`}
            >
              Fretboard
            </button>
            <button
              ref={aboutTabRef}
              id={aboutTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'about'}
              aria-controls={aboutPanelId}
              tabIndex={activeTab === 'about' ? 0 : -1}
              onClick={() => setActiveTab('about')}
              onKeyDown={handleTabKeyDown}
              className={`rounded-[6px] px-3 py-1.25 text-[0.78rem] font-semibold transition-all ${
                activeTab === 'about'
                  ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-ink-secondary hover:text-ink-primary bg-transparent'
              }`}
            >
              About StringHabit
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            title="Close Settings"
            className="bg-elevated text-ink-secondary hover:text-ink-primary inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/10 transition-colors hover:border-white/25"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div
            id={fretboardPanelId}
            role="tabpanel"
            aria-labelledby={fretboardTabId}
            hidden={activeTab !== 'fretboard'}
            className="flex flex-col gap-4"
          >
            {/* Full-width true-to-scale Frets 1 - 12 Live Preview */}
            <div
              className="bg-recessed flex flex-col gap-2 rounded-md border border-white/8 px-3.5 py-3"
              aria-label="Frets 1 to 12 Preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink-muted text-[0.68rem] font-bold tracking-[0.07em] uppercase">
                  Frets 1 – 12 Preview
                </span>
                <span className="text-amber-bright font-mono text-[0.72rem] font-semibold">
                  {activeWoodOption.label} · {activeInlayOption.label}
                </span>
              </div>

              <div
                className="fretboard-wood settings-mini-neck"
                data-wood={fretboardWood}
                data-inlay={fretboardInlay}
              >
                <div className="settings-mini-nut" aria-hidden="true" />
                {FRET_NUMBERS.map((fret) => (
                  <div key={fret} className="settings-mini-fret">
                    <FretboardInlay fret={fret} inlay={fretboardInlay} />
                  </div>
                ))}
                <div className="settings-mini-strings" aria-hidden="true">
                  {PREVIEW_STRING_STYLES.map((style, idx) => (
                    <span key={idx} className="settings-mini-string" style={style} />
                  ))}
                </div>
              </div>

              <div className="settings-mini-fret-nums" aria-hidden="true">
                <span />
                {FRET_NUMBERS.map((fret) => (
                  <span
                    key={fret}
                    className={
                      fret === 12
                        ? 'text-amber-bright font-bold'
                        : STANDARD_HIGHLIGHT_FRETS.has(fret)
                          ? 'text-ink-secondary font-semibold'
                          : 'text-ink-muted font-medium'
                    }
                  >
                    {fret}
                  </span>
                ))}
              </div>
            </div>

            {/* Two-Column Split: Guitar Presets Browser + Customize Wood & Inlays */}
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[290px_1fr]">
              {/* Left Column: Guitar Presets (12) */}
              <div className="flex flex-col gap-2">
                <p className="text-ink-muted m-0 text-[0.68rem] font-bold tracking-[0.07em] uppercase">
                  Guitar Presets ({GUITAR_BUILD_PRESETS.length})
                </p>

                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filter Guitar Presets"
                >
                  {BRAND_FILTER_OPTIONS.map((chip) => {
                    const active = brandFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBrandFilter(chip.id)}
                        className={`focus-visible:ring-amber/70 rounded-full border px-2.5 py-0.75 text-[0.68rem] font-semibold transition-all focus:outline-none focus-visible:ring-2 ${
                          active
                            ? 'border-amber/60 bg-amber/14 text-amber-bright'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/24'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="bg-recessed flex max-h-[274px] flex-col gap-1 overflow-y-auto rounded-[11px] border border-white/8 p-1.5"
                  role="group"
                  aria-label="Guitar Presets"
                >
                  {filteredPresets.map((preset) => {
                    const active = matchedPreset?.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectPreset(preset.id, preset.wood, preset.inlay)}
                        className={`focus-visible:ring-amber/70 flex w-full items-center gap-2.5 rounded-[8px] border px-2 py-1.5 text-left transition-all focus:outline-none focus-visible:ring-2 ${
                          active
                            ? 'border-amber/60 bg-amber/12 shadow-[0_0_12px_rgba(245,158,11,0.14)]'
                            : 'border-transparent bg-transparent hover:border-white/12 hover:bg-white/4'
                        }`}
                      >
                        <span
                          className="fretboard-wood inlay-preset-badge"
                          data-wood={preset.wood}
                          aria-hidden="true"
                        >
                          <FretboardInlayThumb inlay={preset.inlay} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-[0.78rem] leading-[1.25] font-semibold ${
                              active ? 'text-amber-bright' : 'text-ink-primary'
                            }`}
                          >
                            {preset.label}
                          </span>
                          <span className="text-ink-muted block truncate text-[0.68rem] leading-[1.25]">
                            {preset.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Mix & Match Wood + Position Inlays */}
              <div className="flex flex-col gap-3.5">
                <div>
                  <p className="text-ink-muted m-0 mb-2 text-[0.68rem] font-bold tracking-[0.07em] uppercase">
                    Customize · Fretboard Wood
                  </p>
                  <div
                    className="grid grid-cols-2 gap-2 sm:grid-cols-5"
                    role="group"
                    aria-label="Fretboard Wood"
                  >
                    {FRETBOARD_WOOD_OPTIONS.map((wood) => {
                      const active = wood.id === fretboardWood;
                      return (
                        <button
                          key={wood.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setLocalPresetId(null);
                            onChangeFretboardWood(wood.id);
                          }}
                          className={`focus-visible:ring-amber/70 flex flex-col items-start gap-1.5 rounded-[9px] border p-2 text-left text-[0.72rem] leading-[1.2] font-semibold transition-all focus:outline-none focus-visible:ring-2 ${
                            active
                              ? 'border-amber bg-amber/11 text-ink-primary shadow-[0_0_12px_rgba(245,158,11,0.18)]'
                              : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/24'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            style={{ background: wood.swatch }}
                            className="h-5 w-full rounded-[5px] border border-white/15"
                          />
                          <span>{wood.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-ink-muted m-0 mb-2 text-[0.68rem] font-bold tracking-[0.07em] uppercase">
                    Customize · Position Inlays
                  </p>
                  <div
                    className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                    role="group"
                    aria-label="Position Inlays"
                  >
                    {FRETBOARD_INLAY_OPTIONS.map((option) => {
                      const active = option.id === fretboardInlay;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setLocalPresetId(null);
                            onChangeFretboardInlay?.(option.id);
                          }}
                          className={`focus-visible:ring-amber/70 flex items-center gap-2 rounded-[9px] border p-1.5 text-left text-[0.72rem] leading-[1.2] font-semibold transition-all focus:outline-none focus-visible:ring-2 ${
                            active
                              ? 'border-amber bg-amber/11 text-ink-primary shadow-[0_0_12px_rgba(245,158,11,0.18)]'
                              : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/24'
                          }`}
                        >
                          <span
                            className="fretboard-wood inlay-thumb-well"
                            data-wood={fretboardWood}
                            aria-hidden="true"
                          >
                            <FretboardInlayThumb inlay={option.id} />
                          </span>
                          <span className="min-w-0 leading-[1.18]">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            id={aboutPanelId}
            role="tabpanel"
            aria-labelledby={aboutTabId}
            hidden={activeTab !== 'about'}
            className="bg-recessed/75 rounded-md border border-white/8 p-4"
          >
            <p className="text-ink-secondary m-0 mb-3 text-[0.88rem] leading-[1.5]">
              Master guitar fretboard note locations from open strings through the 12th fret.
            </p>
            <ul className="text-ink-secondary m-0 list-disc space-y-2 pl-5 text-[0.85rem] leading-[1.5]">
              {QUICK_GUIDE_ITEMS.map((item) => (
                <li key={item.title}>
                  <strong className="text-ink-primary">{item.title}:</strong> {item.body}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-recessed/55 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/8 px-5 py-3">
          <span className="text-ink-muted font-mono text-[0.74rem]">
            {activeTab === 'fretboard'
              ? matchedPreset
                ? `${matchedPreset.label} · ${matchedPreset.subtitle}`
                : `Custom · ${activeWoodOption.label} · ${activeInlayOption.label}`
              : 'Changes apply immediately'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-amber-primary inline-flex items-center rounded-[10px] px-5 py-2 text-[0.88rem] font-bold transition-all"
          >
            Done
          </button>
        </footer>
      </div>
    </dialog>
  );
};

export default SettingsModal;

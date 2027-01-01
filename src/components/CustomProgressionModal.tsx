import React, { useEffect, useRef, useState } from 'react';
import { guitarAudio } from '../engine/audio';
import {
  CHORD_QUALITIES,
  QUICK_DRILL_TEMPLATES,
  formatChordSymbol,
  getChordAccidentalStyle,
  getChordVoicings,
  type ChordQualityId,
  type CustomChordSlot,
} from '../engine/chords';
import { PITCH_CLASSES, formatPitchClass, type AccidentalStyle } from '../engine/theory';

export interface CustomProgressionModalProps {
  readonly open: boolean;
  readonly slots: readonly CustomChordSlot[];
  readonly accidentalStyle: AccidentalStyle;
  readonly onSave: (slots: CustomChordSlot[]) => void;
  readonly onClose: () => void;
}

export const CustomProgressionModal: React.FC<CustomProgressionModalProps> = ({
  open,
  slots,
  accidentalStyle,
  onSave,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [draft, setDraft] = useState<CustomChordSlot[]>(() => [...slots]);

  useEffect(() => {
    if (open) {
      setDraft([...slots]);
    }
  }, [open, slots]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const updateSlot = (index: number, patch: Partial<CustomChordSlot>) => {
    setDraft((prev) =>
      prev.map((slot, idx) => {
        if (idx !== index) return slot;
        const nextRoot = patch.rootPc ?? slot.rootPc;
        const nextQuality = patch.quality ?? slot.quality;
        const maxIdx = Math.max(
          0,
          getChordVoicings(nextRoot, nextQuality, accidentalStyle).length - 1,
        );
        const nextVoicingIdx = Math.min(patch.voicingIndex ?? slot.voicingIndex, maxIdx);
        return {
          ...slot,
          ...patch,
          rootPc: nextRoot,
          quality: nextQuality,
          voicingIndex: nextVoicingIdx,
        };
      }),
    );
  };

  const addSlot = () => {
    setDraft((prev) => {
      if (prev.length >= 8) return prev;
      return [
        ...prev,
        {
          id: `slot-${Date.now().toString(36)}-${prev.length + 1}`,
          rootPc: 0,
          quality: 'major',
          voicingIndex: 0,
        },
      ];
    });
  };

  const removeSlot = (index: number) => {
    setDraft((prev) => (prev.length <= 2 ? prev : prev.filter((_, idx) => idx !== index)));
  };

  const moveSlot = (index: number, delta: -1 | 1) => {
    setDraft((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const applyTemplate = (templateSlots: readonly CustomChordSlot[]) => {
    setDraft(
      templateSlots.map((slot, idx) => ({
        ...slot,
        id: `tpl-${Date.now().toString(36)}-${idx}`,
      })),
    );
  };

  const previewSlot = (slot: CustomChordSlot) => {
    const voicings = getChordVoicings(slot.rootPc, slot.quality, accidentalStyle);
    const voicing = voicings[Math.min(slot.voicingIndex, voicings.length - 1)];
    if (voicing) {
      guitarAudio.strum(
        voicing.notes.map((n) => n.freq),
        { speed: 'medium' },
      );
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Custom Chord Drill"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="app-dialog bg-surface text-ink-primary m-auto w-[min(640px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-white/14 p-0 shadow-[0_28px_80px_rgba(0,0,0,0.68)]"
    >
      <div className="flex flex-col">
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
          <div>
            <h2 className="text-ink-primary m-0 text-[1.05rem] font-bold">Custom Chord Drill</h2>
            <p className="text-ink-secondary m-0 mt-0.5 text-[0.78rem]">
              Build a 2–8 chord switching loop or load a quick drill template.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-sm border border-white/10 px-2.5 py-1 text-[0.8rem] font-semibold"
          >
            ✕
          </button>
        </div>

        <div className="flex max-h-[62vh] flex-col gap-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
              Quick 2-Chord Drills
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_DRILL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.slots)}
                  className="bg-recessed text-ink-secondary hover:border-amber/55 hover:text-amber-bright rounded-[7px] border border-white/12 px-2.5 py-1 font-mono text-[0.76rem] font-bold transition-all"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
                Chord Sequence ({draft.length} / 8)
              </span>
              <button
                type="button"
                disabled={draft.length >= 8}
                onClick={addSlot}
                className="bg-recessed text-ink-secondary hover:border-emerald/55 hover:text-emerald rounded-[7px] border border-dashed border-white/20 px-2.5 py-1 text-[0.74rem] font-semibold"
              >
                + Add Chord
              </button>
            </div>

            {draft.map((slot, idx) => {
              const acc = getChordAccidentalStyle(slot.rootPc, slot.quality, accidentalStyle);
              const voicings = getChordVoicings(slot.rootPc, slot.quality, acc);
              const symbol = formatChordSymbol(slot.rootPc, slot.quality, acc);

              return (
                <div
                  key={slot.id}
                  className="bg-recessed flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/10 px-3 py-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-elevated text-ink-muted inline-flex h-6 w-6 items-center justify-center rounded-[6px] font-mono text-[0.72rem] font-bold">
                      {idx + 1}
                    </span>

                    <select
                      aria-label={`Chord ${idx + 1} root`}
                      value={slot.rootPc}
                      onChange={(e) => updateSlot(idx, { rootPc: Number(e.target.value) })}
                      className="bg-elevated text-ink-primary focus:border-amber rounded-[6px] border border-white/12 px-2 py-1 font-mono text-[0.78rem] font-bold outline-none"
                    >
                      {PITCH_CLASSES.map((p) => (
                        <option key={p.pc} value={p.pc}>
                          {formatPitchClass(p.pc, acc)}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Chord ${idx + 1} quality`}
                      value={slot.quality}
                      onChange={(e) =>
                        updateSlot(idx, { quality: e.target.value as ChordQualityId })
                      }
                      className="bg-elevated text-ink-primary focus:border-amber rounded-[6px] border border-white/12 px-2 py-1 text-[0.78rem] font-semibold outline-none"
                    >
                      {CHORD_QUALITIES.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.label}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Chord ${idx + 1} voicing`}
                      value={Math.min(slot.voicingIndex, Math.max(0, voicings.length - 1))}
                      onChange={(e) => updateSlot(idx, { voicingIndex: Number(e.target.value) })}
                      className="bg-elevated text-ink-secondary focus:border-cyan rounded-[6px] border border-white/12 px-2 py-1 font-mono text-[0.74rem] outline-none"
                    >
                      {voicings.map((v, vIdx) => (
                        <option key={v.id} value={vIdx}>
                          {v.isOpen && v.baseFret === 1 ? 'Open' : `${v.baseFret}fr · ${v.name}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={`Strum ${symbol}`}
                      aria-label={`Strum ${symbol}`}
                      onClick={() => previewSlot(slot)}
                      className="bg-elevated text-amber-bright hover:bg-hover rounded-[6px] border border-white/12 px-2 py-1 font-mono text-[0.72rem] font-bold"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move chord ${idx + 1} up`}
                      onClick={() => moveSlot(idx, -1)}
                      className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-[6px] border border-white/10 px-1.5 py-1 text-[0.72rem]"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.length - 1}
                      aria-label={`Move chord ${idx + 1} down`}
                      onClick={() => moveSlot(idx, 1)}
                      className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-[6px] border border-white/10 px-1.5 py-1 text-[0.72rem]"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={draft.length <= 2}
                      aria-label={`Remove chord ${idx + 1}`}
                      onClick={() => removeSlot(idx)}
                      className="bg-elevated text-coral/85 hover:text-coral rounded-[6px] border border-white/10 px-2 py-1 text-[0.72rem]"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-recessed flex items-center justify-end gap-2 border-t border-white/8 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-[8px] border border-white/12 px-3.5 py-1.75 text-[0.82rem] font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="btn-amber-primary rounded-[8px] px-4 py-1.75 text-[0.82rem] font-bold"
          >
            Use Drill
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default CustomProgressionModal;

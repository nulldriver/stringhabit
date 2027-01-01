import React from 'react';
import type { FretboardInlayId, FretboardWoodId, NotesSubMode, QuizType } from '../data/presets';
import type { AccidentalStyle, FretNote, NoteFilter } from '../engine/theory';
import type { LearnDrillState } from '../hooks/useLearnDrill';
import type { QuizQuestion, QuizStats } from '../hooks/useQuiz';
import { FilterToolbar } from './FilterToolbar';
import { FretboardStage } from './FretboardStage';
import { LearnDeck } from './LearnDeck';
import { TestDeck } from './TestDeck';

export interface NotesViewProps {
  readonly subMode: NotesSubMode;
  readonly selectedStrings: readonly number[];
  readonly noteFilter: NoteFilter;
  readonly accidentalStyle: AccidentalStyle;
  readonly fretboardWood: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly showFretNumbers: boolean;
  readonly peekNotes: boolean;
  // Learn props
  readonly learnDrill: LearnDrillState;
  readonly flashDurationMs: number;
  readonly recallMs: number;
  // Practice (quiz) props
  readonly quizType: QuizType;
  readonly quizQuestion: QuizQuestion | null;
  readonly quizStats: QuizStats;
  readonly quizPluckedStringNumber: number | null;
  readonly quizPluckSeq: number;
  // Handlers
  readonly onChangeSubMode: (mode: NotesSubMode) => void;
  readonly onToggleString: (stringNumber: number) => void;
  readonly onSelectAllStrings: () => void;
  readonly onTogglePeek: () => void;
  readonly onToggleShowFretNumbers: () => void;
  readonly onFretClick: (note: FretNote) => void;
  readonly onChangeNoteFilter: (filter: NoteFilter) => void;
  readonly onChangeAccidental: (style: AccidentalStyle) => void;
  readonly onToggleLearnRun: () => void;
  readonly onStepLearnNext: () => void;
  readonly onChangeFlashPace: (ms: number) => void;
  readonly onChangeRecallDelay: (ms: number) => void;
  readonly onChangeQuizType: (quizType: QuizType) => void;
  readonly onResetStats: () => void;
  readonly onSubmitNote: (pc: number) => void;
  readonly onSubmitFret: (fret: number) => void;
  readonly onReplayTone: () => void;
  readonly onNextQuestion: () => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  subMode,
  selectedStrings,
  noteFilter,
  accidentalStyle,
  fretboardWood,
  fretboardInlay,
  showFretNumbers,
  peekNotes,
  learnDrill,
  flashDurationMs,
  recallMs,
  quizType,
  quizQuestion,
  quizStats,
  quizPluckedStringNumber,
  quizPluckSeq,
  onChangeSubMode,
  onToggleString,
  onSelectAllStrings,
  onTogglePeek,
  onToggleShowFretNumbers,
  onFretClick,
  onChangeNoteFilter,
  onChangeAccidental,
  onToggleLearnRun,
  onStepLearnNext,
  onChangeFlashPace,
  onChangeRecallDelay,
  onChangeQuizType,
  onResetStats,
  onSubmitNote,
  onSubmitFret,
  onReplayTone,
  onNextQuestion,
}) => {
  return (
    <div className="flex flex-col gap-3" aria-label="Notes Mode">
      <FretboardStage
        mode={subMode}
        selectedStrings={selectedStrings}
        noteFilter={noteFilter}
        accidentalStyle={accidentalStyle}
        fretboardWood={fretboardWood}
        fretboardInlay={fretboardInlay}
        showFretNumbers={showFretNumbers}
        peekNotes={peekNotes}
        learnRunning={learnDrill.isRunning}
        learnPhase={learnDrill.phase}
        learnActiveNote={learnDrill.activeNote}
        quizQuestion={quizQuestion}
        pluckedStringNumber={
          subMode === 'practice' ? quizPluckedStringNumber : learnDrill.pluckedStringNumber
        }
        pluckSeq={subMode === 'practice' ? quizPluckSeq : learnDrill.pluckSeq}
        onToggleString={onToggleString}
        onSelectAllStrings={onSelectAllStrings}
        onTogglePeek={onTogglePeek}
        onToggleShowFretNumbers={onToggleShowFretNumbers}
        onFretClick={onFretClick}
      />

      <FilterToolbar
        subMode={subMode}
        noteFilter={noteFilter}
        accidentalStyle={accidentalStyle}
        learnRound={learnDrill.round}
        learnIndexInRound={learnDrill.indexInRound}
        learnTotalInRound={learnDrill.totalInRound}
        quizType={quizType}
        quizStats={quizStats}
        onChangeSubMode={onChangeSubMode}
        onChangeNoteFilter={onChangeNoteFilter}
        onChangeAccidental={onChangeAccidental}
        onChangeQuizType={onChangeQuizType}
        onResetStats={onResetStats}
      />

      {subMode === 'learn' ? (
        <LearnDeck
          drill={learnDrill}
          accidentalStyle={accidentalStyle}
          flashDurationMs={flashDurationMs}
          recallMs={recallMs}
          onToggleRun={onToggleLearnRun}
          onStepNext={onStepLearnNext}
          onChangeFlashPace={onChangeFlashPace}
          onChangeRecallDelay={onChangeRecallDelay}
        />
      ) : (
        <TestDeck
          question={quizQuestion}
          noteFilter={noteFilter}
          accidentalStyle={accidentalStyle}
          onSubmitNote={onSubmitNote}
          onSubmitFret={onSubmitFret}
          onReplayTone={onReplayTone}
          onNextQuestion={onNextQuestion}
        />
      )}
    </div>
  );
};

export default NotesView;

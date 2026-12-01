export type OptionLetter = "A" | "B" | "C" | "D";

export type QuestionType = "theory" | "application";

export type QuestionSection = "Cơ bản" | "Nâng cao";

export interface Question {
  id: string;
  chapterId: number;
  number: number;
  sharedContext: string;
  stem: string;
  options: Record<OptionLetter, string>;
  optionsType: "text" | "image";
  optionFigure: string | null;
  figures: string[];
  correctAnswer: OptionLetter;
  type: QuestionType;
  section: QuestionSection;
  topic: string;
  explanationImage: string;
  explanationNote: string;
}

export interface Chapter {
  id: number;
  code: string;
  title: string;
  shortTitle: string;
  topics: string[];
  questions: Question[];
}

export interface ChaptersDataset {
  chapters: Chapter[];
}

export interface QuestionAttempt {
  selected: OptionLetter;
  isCorrect: boolean;
  updatedAt: number;
}

export type ProgressMap = Record<string, QuestionAttempt>;
export type HighlightMap = Record<string, boolean>;

export type TypeFilter = "all" | QuestionType;
export type StatusFilter =
  | "all"
  | "unanswered"
  | "correct"
  | "incorrect"
  | "highlighted";

export type AppRoute = "home" | "practice" | "progress" | "settings";
export type ThemeMode = "light" | "dark" | "system";
export type FontScale = "sm" | "md" | "lg";

export interface AppSettings {
  showAnswersGlobally: boolean;
  autoExpandExplanation: boolean;
  showQuestionTags: boolean;
  fontScale: FontScale;
  theme: ThemeMode;
}

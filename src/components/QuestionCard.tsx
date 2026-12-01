import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { OptionLetter, Question, QuestionAttempt } from "../types";
import { MathText } from "./MathText";

interface QuestionCardProps {
  question: Question;
  attempt?: QuestionAttempt;
  isHighlighted: boolean;
  showAnswersGlobally: boolean;
  autoExpandExplanation: boolean;
  showQuestionTags: boolean;
  onSelectOption: (question: Question, option: OptionLetter) => void;
  onClearAttempt: (questionId: string) => void;
  onToggleHighlight: (questionId: string) => void;
}

const LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

export function QuestionCard({
  question,
  attempt,
  isHighlighted,
  showAnswersGlobally,
  autoExpandExplanation,
  showQuestionTags,
  onSelectOption,
  onClearAttempt,
  onToggleHighlight,
}: QuestionCardProps) {
  const [localExpOverride, setLocalExpOverride] = useState<boolean | null>(null);

  useEffect(() => {
    setLocalExpOverride(null);
  }, [showAnswersGlobally, question.id]);

  const isAnswerRevealed = showAnswersGlobally || Boolean(attempt);
  const isExplanationOpen =
    localExpOverride !== null ? localExpOverride : showAnswersGlobally;

  const handleOptionClick = (letter: OptionLetter) => {
    onSelectOption(question, letter);
    if (autoExpandExplanation && localExpOverride === null) {
      setLocalExpOverride(true);
    }
  };

  const getOptionStateClasses = (letter: OptionLetter) => {
    const isSelected = attempt?.selected === letter;
    const isCorrect = question.correctAnswer === letter;

    if (!isAnswerRevealed) {
      return "hover-option border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]";
    }
    if (isCorrect) {
      return "border-emerald-500/70 bg-emerald-500/10 text-[var(--text-primary)] ring-1 ring-emerald-500/20";
    }
    if (isSelected && !isCorrect) {
      return "border-rose-500/70 bg-rose-500/10 text-[var(--text-primary)] ring-1 ring-rose-500/20";
    }
    return "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[var(--text-tertiary)]";
  };

  const getBadgeClasses = (letter: OptionLetter) => {
    const isSelected = attempt?.selected === letter;
    const isCorrect = question.correctAnswer === letter;

    if (!isAnswerRevealed) {
      return "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]";
    }
    if (isCorrect) {
      return "border-emerald-600 bg-emerald-600 text-white";
    }
    if (isSelected && !isCorrect) {
      return "border-rose-500 bg-rose-500 text-white";
    }
    return "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-tertiary)]";
  };

  return (
    <article
      id={question.id}
      className={`minimal-card scroll-mt-24 rounded-[22px] p-6 transition-colors duration-200 sm:p-8 ${
        isHighlighted
          ? "!border-amber-400/75 !bg-amber-50/45 dark:!border-amber-500/45 dark:!bg-amber-500/[0.06] ring-1 ring-amber-400/20"
          : ""
      }`}
    >
      {/* Header: Left = Question number + Type tag + Status; Right = Topic tag + Highlight */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`tabular-nums rounded-lg px-2.5 py-1 text-xs font-semibold ${
              isHighlighted
                ? "bg-amber-500 text-white"
                : "bg-[var(--text-primary)] text-[var(--bg-surface)]"
            }`}
          >
            Câu {question.number}
          </span>

          {showQuestionTags && (
            <>
              {question.type === "theory" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-[11.5px] font-medium text-indigo-600 dark:text-indigo-400">
                  <BookOpen className="h-3 w-3" />
                  Lý thuyết
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-3 py-1 text-[11.5px] font-medium text-amber-700 dark:text-amber-400">
                  <Sparkles className="h-3 w-3" />
                  Vận dụng
                </span>
              )}

              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-tertiary)]">
                {question.section}
              </span>
            </>
          )}

          {attempt && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                attempt.isCorrect
                  ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/12 text-rose-600 dark:text-rose-400"
              }`}
            >
              {attempt.isCorrect ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Đúng
                </>
              ) : (
                <>
                  <XCircle className="h-3 w-3" />
                  Sai
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showQuestionTags && (
            <span className="max-w-full rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-secondary)]">
              {question.topic}
            </span>
          )}

          <button
            type="button"
            aria-pressed={isHighlighted}
            onClick={() => onToggleHighlight(question.id)}
            title={
              isHighlighted
                ? "Bỏ đánh dấu câu hỏi này (H)"
                : "Đánh dấu câu hỏi để dễ xem lại (H)"
            }
            className={`pressable inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold cursor-pointer ${
              isHighlighted
                ? "bg-amber-500/18 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/35"
                : "hover-subtle bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isHighlighted ? "fill-current" : ""}`}
            />
            <span>{isHighlighted ? "Đã đánh dấu" : "Đánh dấu"}</span>
          </button>
        </div>
      </header>

      {/* Shared Context */}
      {question.sharedContext && (
        <div className="mb-5 rounded-2xl border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
          <MathText text={question.sharedContext} />
        </div>
      )}

      {/* Question stem & diagrams */}
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="type-body flex-1 text-[var(--text-primary)]">
          <MathText text={question.stem} />
        </div>

        {question.figures.length > 0 && (
          <div className="flex shrink-0 flex-col gap-3 md:max-w-[240px]">
            {question.figures.map((figUrl, idx) => (
              <figure
                key={figUrl}
                className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-white p-2.5"
              >
                <img
                  src={figUrl}
                  alt={`Hình minh họa Câu ${question.number} (${idx + 1})`}
                  loading="lazy"
                  className="mx-auto max-h-52 w-auto object-contain"
                />
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Options */}
      {question.optionsType === "image" && question.optionFigure ? (
        <div className="mt-6 space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-white p-4">
            <img
              src={question.optionFigure}
              alt={`Các phương án đồ thị Câu ${question.number}`}
              loading="lazy"
              className="mx-auto max-h-52 w-auto object-contain"
            />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {LETTERS.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => handleOptionClick(letter)}
                className={`pressable flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-semibold cursor-pointer ${getOptionStateClasses(
                  letter
                )}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg border text-xs font-bold ${getBadgeClasses(
                    letter
                  )}`}
                >
                  {letter}
                </span>
                <span>{letter}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
          {LETTERS.map((letter) => {
            const optText = question.options[letter];
            const isSelected = attempt?.selected === letter;
            const isCorrect = question.correctAnswer === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => handleOptionClick(letter)}
                className={`pressable flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-[15px] leading-relaxed cursor-pointer ${getOptionStateClasses(
                  letter
                )}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold ${getBadgeClasses(
                    letter
                  )}`}
                >
                  {letter}
                </span>
                <span className="flex-1 pt-0.5">
                  <MathText text={optText} />
                </span>
                {isAnswerRevealed && isCorrect && (
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                {isAnswerRevealed && isSelected && !isCorrect && (
                  <XCircle className="mt-1 h-4 w-4 shrink-0 text-rose-500" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLocalExpOverride(!isExplanationOpen)}
            aria-expanded={isExplanationOpen}
            className="pressable hover-subtle inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <span>{isExplanationOpen ? "Ẩn lời giải" : "Xem lời giải"}</span>
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform duration-200"
              style={{
                transform: isExplanationOpen ? "rotate(180deg)" : "rotate(0deg)",
                transitionTimingFunction: "var(--ease-out)",
              }}
            />
          </button>

          {attempt && (
            <button
              type="button"
              onClick={() => {
                onClearAttempt(question.id);
                if (!showAnswersGlobally) setLocalExpOverride(false);
              }}
              className="pressable inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Làm lại
            </button>
          )}
        </div>

        {isAnswerRevealed && (
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Đáp án:{" "}
            <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
              {question.correctAnswer}
            </strong>
          </span>
        )}
      </div>

      {/* Interruptible Smooth Explanation Accordion */}
      <AnimatePresence initial={false}>
        {isExplanationOpen && (
          <motion.div
            key="explanation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              height: { duration: 0.26, ease: [0.23, 1, 0.32, 1] },
              opacity: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
            }}
            className="overflow-hidden"
          >
            <div className="pt-5">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Lời giải chi tiết — Đáp án {question.correctAnswer}
                  </span>
                  {question.explanationNote && (
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      {question.explanationNote}
                    </span>
                  )}
                </div>
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white p-1.5">
                  <img
                    src={question.explanationImage}
                    alt={`Giải thích Câu ${question.number}`}
                    loading="lazy"
                    className="h-auto w-full object-contain"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

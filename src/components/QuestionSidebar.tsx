import { useState } from "react";
import { Compass, Grid2X2 } from "lucide-react";
import type { HighlightMap, ProgressMap, Question } from "../types";
import { FilterSheet } from "./FilterSheet";

interface QuestionSidebarProps {
  questions: Question[];
  allChapterCount: number;
  progress: ProgressMap;
  highlights: HighlightMap;
  currentIndex: number;
  onSelectIndex: (index: number) => void;
}

export function QuestionSidebar({
  questions,
  allChapterCount,
  progress,
  highlights,
  currentIndex,
  onSelectIndex,
}: QuestionSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let highlightedCount = 0;

  for (const q of questions) {
    if (highlights[q.id]) highlightedCount += 1;
    const attempt = progress[q.id];
    if (!attempt) {
      unansweredCount += 1;
    } else if (attempt.isCorrect) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  let nextUnansweredIdx = -1;
  if (questions.length > 0) {
    for (let offset = 1; offset <= questions.length; offset++) {
      const idx = (currentIndex + offset) % questions.length;
      if (!progress[questions[idx].id]) {
        nextUnansweredIdx = idx;
        break;
      }
    }
  }

  const renderGridContent = (onAfterSelect?: () => void) => (
    <div className="flex flex-col gap-4">
      {/* Header & quick-jump to next unanswered */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            Danh sách câu
          </h2>
          <p className="tabular-nums mt-0.5 text-[11px] text-[var(--text-tertiary)]">
            {questions.length === allChapterCount
              ? `${questions.length} câu hỏi`
              : `Đang lọc ${questions.length}/${allChapterCount} câu`}
          </p>
        </div>

        {nextUnansweredIdx !== -1 && (
          <button
            type="button"
            onClick={() => {
              onSelectIndex(nextUnansweredIdx);
              onAfterSelect?.();
            }}
            title={`Nhảy tới Câu ${questions[nextUnansweredIdx].number} chưa làm`}
            className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
          >
            <Compass className="h-3 w-3" />
            <span className="tabular-nums">
              Câu {questions[nextUnansweredIdx].number}
            </span>
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--bg-subtle-hover)]" />
          <span className="tabular-nums">Chưa ({unansweredCount})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/75" />
          <span className="tabular-nums">Đúng ({correctCount})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/75" />
          <span className="tabular-nums">Sai ({incorrectCount})</span>
        </span>
        {highlightedCount > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="tabular-nums">Đánh dấu ({highlightedCount})</span>
          </span>
        )}
      </div>

      {/* Number grid */}
      {questions.length === 0 ? (
        <p className="py-6 text-center text-xs text-[var(--text-tertiary)]">
          Không có câu nào khớp bộ lọc.
        </p>
      ) : (
        <div className="grid max-h-[calc(100vh-300px)] grid-cols-5 gap-1.5 overflow-y-auto p-0.5">
          {questions.map((q, idx) => {
            const attempt = progress[q.id];
            const isActive = idx === currentIndex;
            const isHl = Boolean(highlights[q.id]);

            let toneClass =
              "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-transparent";
            if (attempt) {
              toneClass = attempt.isCorrect
                ? "bg-emerald-500/16 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-rose-500/16 text-rose-700 dark:text-rose-300 border-rose-500/30";
            } else if (isHl) {
              toneClass =
                "bg-amber-500/14 text-amber-800 dark:text-amber-300 border-amber-400/45";
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  onSelectIndex(idx);
                  onAfterSelect?.();
                }}
                aria-current={isActive ? "step" : undefined}
                title={`Câu ${q.number}${isHl ? " (Đã đánh dấu)" : ""} — ${
                  attempt
                    ? attempt.isCorrect
                      ? "Đã làm đúng"
                      : "Đã làm sai"
                    : "Chưa làm"
                }`}
                className={`pressable hover-subtle relative tabular-nums flex h-9 items-center justify-center rounded-xl border text-xs font-semibold cursor-pointer ${toneClass} ${
                  isActive
                    ? "ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-surface)]"
                    : ""
                }`}
              >
                {q.number}
                {isHl && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Mục lục trạng thái câu hỏi"
        className="hidden w-[272px] shrink-0 lg:block"
      >
        <div className="minimal-card sticky top-20 rounded-[22px] p-5">
          {renderGridContent()}
        </div>
      </aside>

      {/* Mobile Floating Quick-Jump Pill */}
      <div className="fixed right-5 bottom-5 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="glass-popover pressable inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
        >
          <Grid2X2 className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="tabular-nums">
            Câu hỏi ({correctCount + incorrectCount}/{questions.length})
          </span>
        </button>
      </div>

      {/* Mobile / Tablet Overlay Sheet */}
      {mobileOpen && (
        <div className="lg:hidden">
          <div className="sm:hidden">
            <FilterSheet
              open={mobileOpen}
              title="Danh sách câu hỏi"
              onClose={() => setMobileOpen(false)}
            >
              {renderGridContent(() => setMobileOpen(false))}
            </FilterSheet>
          </div>

          <div className="fixed inset-0 z-50 hidden items-center justify-center p-6 sm:flex">
            <div
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <div className="glass-popover relative z-10 w-full max-w-sm rounded-3xl p-6">
              {renderGridContent(() => setMobileOpen(false))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, XCircle } from "lucide-react";
import type { Chapter, HighlightMap, ProgressMap, StatusFilter } from "../types";

interface ProgressViewProps {
  chapters: Chapter[];
  progress: ProgressMap;
  highlights: HighlightMap;
  onJumpToChapter: (chapterId: number, status?: StatusFilter, topic?: string) => void;
  onBackToPractice: () => void;
}

export function ProgressView({
  chapters,
  progress,
  highlights,
  onJumpToChapter,
  onBackToPractice,
}: ProgressViewProps) {
  let overallTotal = 0;
  let overallDone = 0;
  let overallCorrect = 0;

  for (const ch of chapters) {
    overallTotal += ch.questions.length;
    for (const q of ch.questions) {
      const a = progress[q.id];
      if (a) {
        overallDone += 1;
        if (a.isCorrect) overallCorrect += 1;
      }
    }
  }

  const overallIncorrect = overallDone - overallCorrect;
  const overallPct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;
  const overallAcc = overallDone > 0 ? Math.round((overallCorrect / overallDone) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToPractice}
            className="pressable mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Luyện tập
          </button>
          <h1 className="type-title text-[var(--text-primary)]">
            Tiến độ học tập
          </h1>
        </div>
      </div>

      {/* Summary card */}
      <section className="minimal-card rounded-[22px] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="type-micro font-semibold text-[var(--text-tertiary)] uppercase">
              Tổng quan 5 chương
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="tabular-nums text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                {overallDone}
              </span>
              <span className="tabular-nums text-sm text-[var(--text-tertiary)]">
                / {overallTotal} câu ({overallPct}%)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span className="tabular-nums">{overallCorrect} đúng</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-rose-500/12 px-3 py-1.5 font-semibold text-rose-600 dark:text-rose-400">
              <XCircle className="h-3.5 w-3.5" />
              <span className="tabular-nums">{overallIncorrect} sai</span>
            </div>
            {overallDone > 0 && (
              <span className="tabular-nums text-[var(--text-secondary)]">
                Chính xác <strong className="text-[var(--text-primary)]">{overallAcc}%</strong>
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="progress-fill h-full w-full rounded-full bg-[var(--accent)]"
            style={{ transform: `scaleX(${overallTotal > 0 ? overallDone / overallTotal : 0})` }}
          />
        </div>
      </section>

      {/* Per-chapter cards */}
      <div className="grid grid-cols-1 gap-5">
        {chapters.map((ch) => {
          const total = ch.questions.length;
          let done = 0;
          let correct = 0;
          let theoryTotal = 0;
          let theoryDone = 0;
          let appTotal = 0;
          let appDone = 0;
          let highlightedCount = 0;

          for (const q of ch.questions) {
            if (highlights[q.id]) highlightedCount += 1;
            const a = progress[q.id];
            if (q.type === "theory") {
              theoryTotal += 1;
              if (a) theoryDone += 1;
            } else {
              appTotal += 1;
              if (a) appDone += 1;
            }
            if (a) {
              done += 1;
              if (a.isCorrect) correct += 1;
            }
          }
          const incorrect = done - correct;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          return (
            <section
              key={ch.id}
              className="minimal-card rounded-[22px] p-6 sm:p-7"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="type-micro rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-[var(--text-secondary)] uppercase">
                      {ch.code}
                    </span>
                    <span className="tabular-nums text-xs text-[var(--text-tertiary)]">
                      {done}/{total} câu ({pct}%)
                    </span>
                  </div>
                  <h2 className="type-heading mt-1 text-[var(--text-primary)]">
                    {ch.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {highlightedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onJumpToChapter(ch.id, "highlighted")}
                      className="pressable inline-flex items-center gap-1 rounded-full bg-amber-500/14 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer"
                    >
                      <Bookmark className="h-3 w-3 fill-current" />
                      <span className="tabular-nums">{highlightedCount} đánh dấu</span>
                    </button>
                  )}
                  {incorrect > 0 && (
                    <button
                      type="button"
                      onClick={() => onJumpToChapter(ch.id, "incorrect")}
                      className="pressable rounded-full bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Ôn {incorrect} câu sai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onJumpToChapter(ch.id, "all")}
                    className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] cursor-pointer"
                  >
                    <span>{done > 0 ? "Tiếp tục" : "Bắt đầu"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="progress-fill h-full w-full rounded-full bg-emerald-500"
                  style={{ transform: `scaleX(${total > 0 ? done / total : 0})` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span>
                  Lý thuyết:{" "}
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {theoryDone}/{theoryTotal}
                  </strong>
                </span>
                <span>
                  Vận dụng:{" "}
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {appDone}/{appTotal}
                  </strong>
                </span>
                {done > 0 && (
                  <span className="tabular-nums">
                    Đúng {correct} · Sai {incorrect}
                  </span>
                )}
              </div>

              {/* Topic pills */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {ch.topics.map((topic) => {
                  const topicQs = ch.questions.filter((q) => q.topic === topic);
                  const topicDone = topicQs.filter((q) => progress[q.id]).length;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onJumpToChapter(ch.id, "all", topic)}
                      className="pressable hover-subtle inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] cursor-pointer"
                    >
                      <span className="max-w-[220px] truncate">{topic}</span>
                      <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                        {topicDone}/{topicQs.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

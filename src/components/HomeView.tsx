import { ArrowRight, Bookmark, FolderOpen } from "lucide-react";
import type { Chapter, HighlightMap, ProgressMap } from "../types";

interface HomeViewProps {
  chapters: Chapter[];
  progress: ProgressMap;
  highlights: HighlightMap;
  onOpenChapter: (chapterId: number) => void;
  onOpenProgress: () => void;
}

const FOLDER_TONES: Record<
  number,
  { iconBg: string; iconText: string; bar: string }
> = {
  4: {
    iconBg: "bg-sky-500/12",
    iconText: "text-sky-600 dark:text-sky-400",
    bar: "bg-sky-500",
  },
  5: {
    iconBg: "bg-amber-500/12",
    iconText: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  6: {
    iconBg: "bg-indigo-500/12",
    iconText: "text-indigo-600 dark:text-indigo-400",
    bar: "bg-indigo-500",
  },
  7: {
    iconBg: "bg-emerald-500/12",
    iconText: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  8: {
    iconBg: "bg-violet-500/12",
    iconText: "text-violet-600 dark:text-violet-400",
    bar: "bg-violet-500",
  },
};

export function HomeView({
  chapters,
  progress,
  highlights,
  onOpenChapter,
  onOpenProgress,
}: HomeViewProps) {
  let totalQuestions = 0;
  let totalDone = 0;
  for (const ch of chapters) {
    totalQuestions += ch.questions.length;
    for (const q of ch.questions) {
      if (progress[q.id]) totalDone += 1;
    }
  }

  return (
    <div className="space-y-10">
      {/* Calm Hero Header */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="type-micro font-semibold text-[var(--accent)] uppercase">
            Thư viện bài tập
          </p>
          <h1 className="type-title text-[var(--text-primary)]">
            Vật Lý Đại Cương A1
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            Chọn một thư mục chương bên dưới để bắt đầu luyện tập trắc nghiệm,
            lọc theo lý thuyết/vận dụng và xem lời giải chi tiết.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProgress}
          className="pressable hover-subtle inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] sm:self-auto cursor-pointer"
        >
          <span className="tabular-nums">
            Tổng tiến độ:{" "}
            <strong className="text-[var(--text-primary)]">
              {totalDone}/{totalQuestions}
            </strong>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" />
        </button>
      </section>

      {/* 5 Chapter Folders Grid */}
      <section aria-label="Danh sách 5 chương bài tập">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {chapters.map((ch) => {
            const total = ch.questions.length;
            let done = 0;
            let correct = 0;
            let theoryCount = 0;
            let highlightedCount = 0;
            for (const q of ch.questions) {
              if (q.type === "theory") theoryCount += 1;
              if (highlights[q.id]) highlightedCount += 1;
              const a = progress[q.id];
              if (a) {
                done += 1;
                if (a.isCorrect) correct += 1;
              }
            }
            const appCount = total - theoryCount;
            const ratio = total > 0 ? done / total : 0;
            const pct = Math.round(ratio * 100);
            const tone = FOLDER_TONES[ch.id] ?? FOLDER_TONES[4];

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenChapter(ch.id)}
                className="pressable minimal-card hover-subtle group relative flex flex-col justify-between rounded-[22px] p-6 text-left cursor-pointer"
              >
                <div>
                  {/* Folder Top Row */}
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone.iconBg} ${tone.iconText}`}
                    >
                      <FolderOpen className="h-6 w-6" />
                    </span>

                    <span className="tabular-nums rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                      {ch.code}
                    </span>
                  </div>

                  {/* Chapter Title */}
                  <h2 className="type-heading text-[var(--text-primary)]">
                    {ch.title}
                  </h2>

                  {/* Sub-info */}
                  <p className="tabular-nums mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-tertiary)]">
                    <span>{total} câu · {ch.topics.length} chủ đề</span>
                    {highlightedCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                        <Bookmark className="h-3 w-3 fill-current" />
                        {highlightedCount} đánh dấu
                      </span>
                    )}
                  </p>
                  <p className="tabular-nums mt-1 text-[11.5px] text-[var(--text-tertiary)]">
                    {theoryCount} Lý thuyết · {appCount} Vận dụng
                  </p>
                </div>

                {/* Progress Footer */}
                <div className="mt-6 space-y-2.5 pt-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className={`progress-fill h-full w-full rounded-full ${tone.bar}`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="tabular-nums font-medium text-[var(--text-secondary)]">
                      {done > 0
                        ? `Đã làm ${done}/${total} (${pct}%)`
                        : "Chưa bắt đầu"}
                      {done > 0 && ` · ${correct} đúng`}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      Mở
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

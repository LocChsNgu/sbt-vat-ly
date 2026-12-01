import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface QuestionStepNavProps {
  currentIndex: number;
  totalCount: number;
  currentQuestionNumber: number;
  onPrev: () => void;
  onNext: () => void;
  onJumpToQuestionNumber: (num: number) => void;
}

export function QuestionStepNav({
  currentIndex,
  totalCount,
  currentQuestionNumber,
  onPrev,
  onNext,
  onJumpToQuestionNumber,
}: QuestionStepNavProps) {
  const [jumpValue, setJumpValue] = useState("");

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpValue.trim(), 10);
    if (!Number.isNaN(num) && num > 0) {
      onJumpToQuestionNumber(num);
      setJumpValue("");
    }
  };

  return (
    <div className="minimal-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
      <button
        type="button"
        disabled={currentIndex <= 0}
        onClick={onPrev}
        className="pressable hover-subtle inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>Câu trước</span>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <span className="tabular-nums text-xs font-medium text-[var(--text-secondary)]">
          Câu <strong className="text-[var(--text-primary)]">{currentQuestionNumber}</strong>{" "}
          <span className="text-[var(--text-tertiary)]">
            ({currentIndex + 1}/{totalCount})
          </span>
        </span>

        <form onSubmit={handleJumpSubmit} className="hidden items-center gap-1.5 sm:flex">
          <input
            type="number"
            min={1}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder="Đi tới..."
            aria-label="Đi tới số câu"
            className="tabular-nums w-20 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </form>
      </div>

      <button
        type="button"
        disabled={currentIndex >= totalCount - 1}
        onClick={onNext}
        className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-surface)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
      >
        <span>Câu tiếp</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

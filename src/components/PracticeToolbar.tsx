import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import type { Chapter, ProgressMap, StatusFilter, TypeFilter } from "../types";
import { FilterSheet } from "./FilterSheet";

interface PracticeToolbarProps {
  chapter: Chapter;
  progress: ProgressMap;
  typeFilter: TypeFilter;
  onChangeTypeFilter: (value: TypeFilter) => void;
  selectedTopic: string;
  onChangeTopic: (value: string) => void;
  statusFilter: StatusFilter;
  onChangeStatusFilter: (value: StatusFilter) => void;
  searchQuery: string;
  onChangeSearchQuery: (value: string) => void;
  filteredCount: number;
  onClearFilters: () => void;
  onOpenProgress: () => void;
  onBackToHome: () => void;
}

export function PracticeToolbar({
  chapter,
  progress,
  typeFilter,
  onChangeTypeFilter,
  selectedTopic,
  onChangeTopic,
  statusFilter,
  onChangeStatusFilter,
  searchQuery,
  onChangeSearchQuery,
  filteredCount,
  onClearFilters,
  onOpenProgress,
  onBackToHome,
}: PracticeToolbarProps) {
  const [topicOpen, setTopicOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const topicRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  let done = 0;
  let correct = 0;
  for (const q of chapter.questions) {
    const a = progress[q.id];
    if (a) {
      done += 1;
      if (a.isCorrect) correct += 1;
    }
  }
  const total = chapter.questions.length;
  const accuracy = done > 0 ? Math.round((correct / done) * 100) : 0;

  const hasActiveFilter =
    typeFilter !== "all" ||
    selectedTopic !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim() !== "";

  const activeFilterCount =
    (typeFilter !== "all" ? 1 : 0) +
    (selectedTopic !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0);

  useEffect(() => {
    setTopicOpen(false);
    setStatusOpen(false);
  }, [chapter.id]);

  useEffect(() => {
    if (!topicOpen && !statusOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (topicRef.current && !topicRef.current.contains(e.target as Node)) {
        setTopicOpen(false);
      }
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTopicOpen(false);
        setStatusOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [topicOpen, statusOpen]);

  const topicCounts = chapter.topics.map((t) => ({
    topic: t,
    count: chapter.questions.filter((q) => q.topic === t).length,
  }));

  const statusLabels: Record<StatusFilter, string> = {
    all: "Trạng thái",
    unanswered: "Chưa làm",
    correct: "Đã đúng",
    incorrect: "Làm sai",
    highlighted: "Đã đánh dấu",
  };

  return (
    <section className="space-y-5">
      {/* Chapter headline + back to folders + quiet progress link */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBackToHome}
            className="pressable mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Thư mục các chương
          </button>
          <h1 className="type-title text-[var(--text-primary)]">
            {chapter.code}: {chapter.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenProgress}
          className="pressable hover-subtle inline-flex items-center gap-2 rounded-full bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
        >
          <span className="tabular-nums">
            <strong className="text-[var(--text-primary)]">{done}/{total}</strong>
            {done > 0 ? ` · ${accuracy}% đúng` : " đã làm"}
          </span>
          <ArrowRight className="h-3 w-3 text-[var(--accent)]" />
        </button>
      </div>

      {/* Minimal single-row control bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search pill */}
        <div className="relative min-w-[200px] flex-1 sm:max-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Tìm số câu hoặc từ khóa..."
            className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pr-8 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearchQuery("")}
              aria-label="Xóa tìm kiếm"
              className="pressable absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-[var(--text-tertiary)] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Mobile single Filter sheet trigger */}
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className={`pressable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium sm:hidden cursor-pointer ${
            activeFilterCount > 0
              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Bộ lọc</span>
          {activeFilterCount > 0 && (
            <span className="tabular-nums rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Desktop inline filters */}
        <div className="hidden flex-wrap items-center gap-2.5 sm:flex">
          {/* Type segmented pills with interruptible spring background */}
          <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "theory", label: "Lý thuyết" },
                { id: "application", label: "Vận dụng" },
              ] as const
            ).map((item) => {
              const active = typeFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTypeFilter(item.id)}
                  className={`pressable relative rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="type-filter-pill"
                      transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                      className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Topic Popover */}
          <div ref={topicRef} className="relative">
            <button
              type="button"
              aria-expanded={topicOpen}
              onClick={() => {
                setTopicOpen((v) => !v);
                setStatusOpen(false);
              }}
              className={`pressable inline-flex max-w-[230px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                selectedTopic !== "all"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "hover-subtle border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              <span className="truncate">
                {selectedTopic === "all" ? "Chủ đề" : selectedTopic}
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                style={{
                  transform: topicOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transitionTimingFunction: "var(--ease-out)",
                }}
              />
            </button>

            <AnimatePresence>
              {topicOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -2 }}
                  transition={{ type: "spring", duration: 0.24, bounce: 0 }}
                  style={{ transformOrigin: "top left" }}
                  className="glass-popover absolute top-full left-0 z-30 mt-2 w-80 rounded-2xl p-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTopic("all");
                      setTopicOpen(false);
                    }}
                    className={`pressable flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs cursor-pointer ${
                      selectedTopic === "all"
                        ? "bg-[var(--accent)] font-semibold text-white"
                        : "hover-subtle text-[var(--text-primary)]"
                    }`}
                  >
                    <span>Tất cả chủ đề</span>
                    <span className="tabular-nums opacity-75">{total}</span>
                  </button>
                  <div className="my-1.5 h-px bg-[var(--border-hairline)]" />
                  <div className="max-h-64 space-y-0.5 overflow-y-auto">
                    {topicCounts.map(({ topic, count }) => {
                      const isSel = selectedTopic === topic;
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            onChangeTopic(topic);
                            setTopicOpen(false);
                          }}
                          className={`pressable flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs cursor-pointer ${
                            isSel
                              ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                              : "hover-subtle text-[var(--text-secondary)]"
                          }`}
                        >
                          <span className="leading-snug">{topic}</span>
                          <span className="shrink-0 tabular-nums opacity-75">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Status Popover */}
          <div ref={statusRef} className="relative">
            <button
              type="button"
              aria-expanded={statusOpen}
              onClick={() => {
                setStatusOpen((v) => !v);
                setTopicOpen(false);
              }}
              className={`pressable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                statusFilter !== "all"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "hover-subtle border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              <span>{statusLabels[statusFilter]}</span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                style={{
                  transform: statusOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transitionTimingFunction: "var(--ease-out)",
                }}
              />
            </button>

            <AnimatePresence>
              {statusOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -2 }}
                  transition={{ type: "spring", duration: 0.24, bounce: 0 }}
                  style={{ transformOrigin: "top right" }}
                  className="glass-popover absolute top-full right-0 z-30 mt-2 w-48 rounded-2xl p-2"
                >
                  {(
                    [
                      "all",
                      "unanswered",
                      "correct",
                      "incorrect",
                      "highlighted",
                    ] as const
                  ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          onChangeStatusFilter(st);
                          setStatusOpen(false);
                        }}
                        className={`pressable flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs cursor-pointer ${
                          statusFilter === st
                            ? "bg-[var(--accent)] font-semibold text-white"
                            : "hover-subtle text-[var(--text-secondary)]"
                        }`}
                      >
                        <span>
                          {st === "all" ? "Mọi trạng thái" : statusLabels[st]}
                        </span>
                      </button>
                    )
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Filtered count & clear */}
        <div className="ml-auto flex items-center gap-2.5 text-xs text-[var(--text-tertiary)]">
          <span className="tabular-nums">
            <strong className="text-[var(--text-primary)]">{filteredCount}</strong>/{total} câu
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onClearFilters}
              className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="h-3 w-3" />
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* Mobile Draggable Filter Sheet */}
      <FilterSheet
        open={mobileSheetOpen}
        title="Bộ lọc câu hỏi"
        onClose={() => setMobileSheetOpen(false)}
      >
        <div className="space-y-5">
          <div>
            <div className="type-micro mb-2.5 font-semibold text-[var(--text-tertiary)] uppercase">
              Loại câu hỏi
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "theory", label: "Lý thuyết" },
                  { id: "application", label: "Vận dụng" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTypeFilter(item.id)}
                  className={`pressable rounded-lg py-2 text-xs font-medium cursor-pointer ${
                    typeFilter === item.id
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="type-micro mb-2.5 font-semibold text-[var(--text-tertiary)] uppercase">
              Trạng thái
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  "all",
                  "unanswered",
                  "correct",
                  "incorrect",
                  "highlighted",
                ] as const
              ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChangeStatusFilter(st)}
                    className={`pressable rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                      statusFilter === st
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {st === "all" ? "Mọi trạng thái" : statusLabels[st]}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <div className="type-micro mb-2.5 font-semibold text-[var(--text-tertiary)] uppercase">
              Chủ đề
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onChangeTopic("all")}
                className={`pressable flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                  selectedTopic === "all"
                    ? "bg-[var(--accent)] font-semibold text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                }`}
              >
                <span>Tất cả chủ đề</span>
                <span className="tabular-nums opacity-75">{total}</span>
              </button>
              {topicCounts.map(({ topic, count }) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onChangeTopic(topic)}
                  className={`pressable flex w-full items-start justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                    selectedTopic === topic
                      ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span>{topic}</span>
                  <span className="shrink-0 tabular-nums opacity-75">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileSheetOpen(false)}
            className="pressable w-full rounded-xl bg-[var(--accent)] py-3 text-xs font-semibold text-white cursor-pointer"
          >
            Xem {filteredCount} câu hỏi
          </button>
        </div>
      </FilterSheet>
    </section>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import rawDataset from "./data/chapters.json";
import type {
  ChaptersDataset,
  HighlightMap,
  OptionLetter,
  ProgressMap,
  Question,
  StatusFilter,
  TypeFilter,
} from "./types";
import { useRouter } from "./hooks/useRouter";
import { useSettings } from "./hooks/useSettings";
import { TopNav } from "./components/TopNav";
import { PracticeToolbar } from "./components/PracticeToolbar";
import { QuestionCard } from "./components/QuestionCard";
import { QuestionStepNav } from "./components/QuestionStepNav";
import { ProgressView } from "./components/ProgressView";
import { SettingsView } from "./components/SettingsView";
import { QuestionSidebar } from "./components/QuestionSidebar";
import { HomeView } from "./components/HomeView";

const STORAGE_PROGRESS_KEY = "sbt-physics-progress-v1";
const STORAGE_HIGHLIGHTS_KEY = "sbt-physics-highlights-v1";
const STORAGE_CHAPTER_KEY = "sbt-physics-active-chapter-v1";

const dataset = rawDataset as ChaptersDataset;

function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

function loadHighlights(): HighlightMap {
  try {
    const raw = localStorage.getItem(STORAGE_HIGHLIGHTS_KEY);
    return raw ? (JSON.parse(raw) as HighlightMap) : {};
  } catch {
    return {};
  }
}

function loadActiveChapterId(): number {
  try {
    const raw = localStorage.getItem(STORAGE_CHAPTER_KEY);
    const id = raw ? parseInt(raw, 10) : 4;
    return Number.isNaN(id) ? 4 : id;
  } catch {
    return 4;
  }
}

export function App() {
  const { route, navigate } = useRouter();
  const { settings, updateSetting, resetSettings } = useSettings();

  const [activeChapterId, setActiveChapterId] = useState<number>(
    loadActiveChapterId
  );
  const [progress, setProgress] = useState<ProgressMap>(loadProgress);
  const [highlights, setHighlights] = useState<HighlightMap>(loadHighlights);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HIGHLIGHTS_KEY, JSON.stringify(highlights));
    } catch {
      // ignore storage errors
    }
  }, [highlights]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHAPTER_KEY, String(activeChapterId));
    } catch {
      // ignore storage errors
    }
  }, [activeChapterId]);

  const activeChapter = useMemo(
    () =>
      dataset.chapters.find((c) => c.id === activeChapterId) ??
      dataset.chapters[0],
    [activeChapterId]
  );

  const clearFilters = useCallback(() => {
    setTypeFilter("all");
    setSelectedTopic("all");
    setStatusFilter("all");
    setSearchQuery("");
    setCurrentIndex(0);
  }, []);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    const numMatch = qLower.match(/^(?:câu\s*)?(\d+)$/i);

    return activeChapter.questions.filter((q) => {
      if (typeFilter !== "all" && q.type !== typeFilter) return false;
      if (selectedTopic !== "all" && q.topic !== selectedTopic) return false;

      const attempt = progress[q.id];
      if (statusFilter === "unanswered" && attempt) return false;
      if (statusFilter === "correct" && (!attempt || !attempt.isCorrect))
        return false;
      if (statusFilter === "incorrect" && (!attempt || attempt.isCorrect))
        return false;
      if (statusFilter === "highlighted" && !highlights[q.id]) return false;

      if (qLower) {
        if (numMatch) {
          return q.number === parseInt(numMatch[1], 10);
        }
        const hay = `${q.stem} ${q.sharedContext} ${q.topic}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [activeChapter, typeFilter, selectedTopic, statusFilter, searchQuery, progress, highlights]);

  // Reset to first question when filter criteria change
  useEffect(() => {
    setCurrentIndex(0);
  }, [typeFilter, selectedTopic, statusFilter, searchQuery]);

  const safeIndex =
    filteredQuestions.length > 0
      ? Math.min(currentIndex, filteredQuestions.length - 1)
      : 0;
  const currentQuestion = filteredQuestions[safeIndex] ?? null;

  const handleSelectOption = useCallback(
    (question: Question, option: OptionLetter) => {
      setProgress((prev) => ({
        ...prev,
        [question.id]: {
          selected: option,
          isCorrect: option === question.correctAnswer,
          updatedAt: Date.now(),
        },
      }));
    },
    []
  );

  const handleClearAttempt = useCallback((questionId: string) => {
    setProgress((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }, []);

  const handleResetChapter = useCallback((chapterId: number) => {
    const ch = dataset.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    const ids = new Set(ch.questions.map((q) => q.id));
    setProgress((prev) => {
      const next: ProgressMap = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!ids.has(k)) next[k] = v;
      }
      return next;
    });
  }, []);

  const handleResetAllProgress = useCallback(() => {
    setProgress({});
  }, []);

  const handleToggleHighlight = useCallback((questionId: string) => {
    setHighlights((prev) => {
      const next = { ...prev };
      if (next[questionId]) {
        delete next[questionId];
      } else {
        next[questionId] = true;
      }
      return next;
    });
  }, []);

  const handleClearAllHighlights = useCallback(() => {
    setHighlights({});
  }, []);

  const handleImportBackup = useCallback(
    (data: { progress: ProgressMap; highlights?: HighlightMap }) => {
      setProgress(data.progress);
      if (data.highlights) {
        setHighlights(data.highlights);
      }
    },
    []
  );

  const handlePrev = useCallback(() => {
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((idx) =>
      Math.min(Math.max(0, filteredQuestions.length - 1), idx + 1)
    );
  }, [filteredQuestions.length]);

  const handleJumpToQuestion = useCallback(
    (qNum: number) => {
      const idx = filteredQuestions.findIndex((q) => q.number === qNum);
      if (idx !== -1) {
        setCurrentIndex(idx);
        return;
      }
      const rawIdx = activeChapter.questions.findIndex((q) => q.number === qNum);
      if (rawIdx !== -1) {
        clearFilters();
        setCurrentIndex(rawIdx);
      }
    },
    [filteredQuestions, activeChapter.questions, clearFilters]
  );

  const handleJumpFromProgress = useCallback(
    (chapterId: number, status: StatusFilter = "all", topic = "all") => {
      setActiveChapterId(chapterId);
      setTypeFilter("all");
      setStatusFilter(status);
      setSelectedTopic(topic);
      setSearchQuery("");
      setCurrentIndex(0);
      navigate("practice");
    },
    [navigate]
  );

  // Instant keyboard shortcuts: Left/Right to navigate, 1-4 / A-D to answer
  useEffect(() => {
    if (route !== "practice" || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "1" || e.key.toLowerCase() === "a") {
        handleSelectOption(currentQuestion, "A");
      } else if (e.key === "2" || e.key.toLowerCase() === "b") {
        handleSelectOption(currentQuestion, "B");
      } else if (e.key === "3" || e.key.toLowerCase() === "c") {
        handleSelectOption(currentQuestion, "C");
      } else if (e.key === "4" || e.key.toLowerCase() === "d") {
        handleSelectOption(currentQuestion, "D");
      } else if (e.key.toLowerCase() === "h") {
        handleToggleHighlight(currentQuestion.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    route,
    currentQuestion,
    handlePrev,
    handleNext,
    handleSelectOption,
    handleToggleHighlight,
  ]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <TopNav
          route={route}
          onNavigate={navigate}
          showAnswersGlobally={settings.showAnswersGlobally}
          onToggleShowAnswers={() =>
            updateSetting("showAnswersGlobally", !settings.showAnswersGlobally)
          }
        />

        <main
          className={`scroll-edge-mask mx-auto px-5 pt-8 pb-24 sm:px-8 sm:pt-10 ${
            route === "practice"
              ? "max-w-[1160px]"
              : route === "home"
                ? "max-w-[1040px]"
                : "max-w-[880px]"
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {route === "home" && (
              <motion.div
                key="route-home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              >
                <HomeView
                  chapters={dataset.chapters}
                  progress={progress}
                  highlights={highlights}
                  onOpenChapter={(id) => handleJumpFromProgress(id, "all", "all")}
                  onOpenProgress={() => navigate("progress")}
                />
              </motion.div>
            )}

            {route === "practice" && (
              <motion.div
                key="route-practice"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="flex items-start gap-8">
                  <div className="min-w-0 flex-1 space-y-6">
                    <PracticeToolbar
                      chapter={activeChapter}
                      progress={progress}
                      typeFilter={typeFilter}
                      onChangeTypeFilter={setTypeFilter}
                      selectedTopic={selectedTopic}
                      onChangeTopic={setSelectedTopic}
                      statusFilter={statusFilter}
                      onChangeStatusFilter={setStatusFilter}
                      searchQuery={searchQuery}
                      onChangeSearchQuery={setSearchQuery}
                      filteredCount={filteredQuestions.length}
                      onClearFilters={clearFilters}
                      onOpenProgress={() => navigate("progress")}
                      onBackToHome={() => navigate("home")}
                    />

                    {!currentQuestion ? (
                      <div className="minimal-card rounded-3xl px-8 py-16 text-center">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          Không tìm thấy câu hỏi nào khớp với bộ lọc hiện tại.
                        </p>
                        <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                          Hãy thử đổi chủ đề, trạng thái hoặc xóa từ khóa tìm kiếm.
                        </p>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="pressable mt-6 inline-flex items-center rounded-full bg-[var(--text-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--bg-surface)] cursor-pointer"
                        >
                          Xóa toàn bộ bộ lọc
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-5">
                        <QuestionStepNav
                          currentIndex={safeIndex}
                          totalCount={filteredQuestions.length}
                          currentQuestionNumber={currentQuestion.number}
                          onPrev={handlePrev}
                          onNext={handleNext}
                          onJumpToQuestionNumber={handleJumpToQuestion}
                        />

                        <QuestionCard
                          key={currentQuestion.id}
                          question={currentQuestion}
                          attempt={progress[currentQuestion.id]}
                          isHighlighted={Boolean(highlights[currentQuestion.id])}
                          showAnswersGlobally={settings.showAnswersGlobally}
                          autoExpandExplanation={settings.autoExpandExplanation}
                          showQuestionTags={settings.showQuestionTags}
                          onSelectOption={handleSelectOption}
                          onClearAttempt={handleClearAttempt}
                          onToggleHighlight={handleToggleHighlight}
                        />

                        <QuestionStepNav
                          currentIndex={safeIndex}
                          totalCount={filteredQuestions.length}
                          currentQuestionNumber={currentQuestion.number}
                          onPrev={handlePrev}
                          onNext={handleNext}
                          onJumpToQuestionNumber={handleJumpToQuestion}
                        />

                        <p className="hidden text-center text-[11px] text-[var(--text-tertiary)] sm:block">
                          Mẹo: dùng phím <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px]">←</kbd> / <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px]">→</kbd> để chuyển câu, <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px]">A</kbd>–<kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px]">D</kbd> chọn đáp án, <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px]">H</kbd> để đánh dấu.
                        </p>
                      </div>
                    )}
                  </div>

                  <QuestionSidebar
                    questions={filteredQuestions}
                    allChapterCount={activeChapter.questions.length}
                    progress={progress}
                    highlights={highlights}
                    currentIndex={safeIndex}
                    onSelectIndex={setCurrentIndex}
                  />
                </div>
              </motion.div>
            )}

            {route === "progress" && (
              <motion.div
                key="route-progress"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              >
                <ProgressView
                  chapters={dataset.chapters}
                  progress={progress}
                  highlights={highlights}
                  onJumpToChapter={handleJumpFromProgress}
                  onBackToPractice={() => navigate("practice")}
                />
              </motion.div>
            )}

            {route === "settings" && (
              <motion.div
                key="route-settings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              >
                <SettingsView
                  settings={settings}
                  onUpdateSetting={updateSetting}
                  onResetSettings={resetSettings}
                  chapters={dataset.chapters}
                  progress={progress}
                  highlights={highlights}
                  onResetChapter={handleResetChapter}
                  onResetAllProgress={handleResetAllProgress}
                  onClearAllHighlights={handleClearAllHighlights}
                  onImportBackup={handleImportBackup}
                  onBackToPractice={() => navigate("practice")}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}

export default App;

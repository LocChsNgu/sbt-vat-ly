import { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from "lucide-react";
import type {
  AppSettings,
  Chapter,
  FontScale,
  HighlightMap,
  ProgressMap,
  ThemeMode,
} from "../types";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => void;
  onResetSettings: () => void;
  chapters: Chapter[];
  progress: ProgressMap;
  highlights: HighlightMap;
  onResetChapter: (chapterId: number) => void;
  onResetAllProgress: () => void;
  onClearAllHighlights: () => void;
  onImportBackup: (data: {
    progress: ProgressMap;
    highlights?: HighlightMap;
  }) => void;
  onBackToPractice: () => void;
}

const HOLD_MS = 1800;

function SwitchControl({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`pressable relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
        checked ? "bg-emerald-500" : "bg-[var(--bg-subtle-hover)]"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", duration: 0.28, bounce: 0.12 }}
        className={`h-6 w-6 rounded-full bg-white shadow-sm ${
          checked ? "ml-auto" : "mr-auto"
        }`}
      />
    </button>
  );
}

function HoldResetButton({
  disabled,
  idleLabel,
  onConfirm,
}: {
  disabled: boolean;
  idleLabel: string;
  onConfirm: () => void;
}) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  const cancel = () => {
    setHolding(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = () => {
    if (disabled) return;
    cancel();
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      setHolding(false);
      timerRef.current = null;
      onConfirm();
    }, HOLD_MS);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      data-holding={holding}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      title="Nhấn giữ 2 giây để xác nhận xóa"
      className="hold-confirm-btn inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-rose-600 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span
        aria-hidden="true"
        className="hold-confirm-overlay pointer-events-none absolute inset-0 bg-rose-600"
      />
      <RotateCcw className="relative z-10 h-3 w-3" />
      <span className={`relative z-10 ${holding ? "text-white" : ""}`}>
        {holding ? "Đang giữ..." : idleLabel}
      </span>
    </button>
  );
}

export function SettingsView({
  settings,
  onUpdateSetting,
  onResetSettings,
  chapters,
  progress,
  highlights,
  onResetChapter,
  onResetAllProgress,
  onClearAllHighlights,
  onImportBackup,
  onBackToPractice,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string>("");

  const totalAnswered = Object.keys(progress).length;
  const totalHighlighted = Object.keys(highlights).length;

  const handleExport = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      progress,
      highlights,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vat-ly-a1-tien-do-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Đã xuất file sao lưu tiến độ & câu đánh dấu.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const nextProgress = (parsed.progress ?? parsed) as ProgressMap;
      if (typeof nextProgress !== "object" || nextProgress === null) {
        throw new Error("Invalid format");
      }
      const nextHighlights =
        parsed.highlights && typeof parsed.highlights === "object"
          ? (parsed.highlights as HighlightMap)
          : undefined;
      onImportBackup({ progress: nextProgress, highlights: nextHighlights });
      setStatusMsg(
        `Đã khôi phục ${Object.keys(nextProgress).length} câu đã làm${
          nextHighlights
            ? ` và ${Object.keys(nextHighlights).length} câu đánh dấu`
            : ""
        }.`
      );
    } catch {
      setStatusMsg("File sao lưu không hợp lệ.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header with clear Back Wayfinding */}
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
          <h1 className="type-title text-[var(--text-primary)]">Cài đặt</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetSettings();
            setStatusMsg("Đã khôi phục tùy chọn hiển thị về mặc định.");
          }}
          className="pressable hover-subtle rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
        >
          Khôi phục mặc định
        </button>
      </div>

      {/* Group 1: Practice Behavior */}
      <section className="space-y-3">
        <h2 className="type-micro px-2 font-semibold text-[var(--text-tertiary)] uppercase">
          Chế độ luyện tập
        </h2>
        <div className="minimal-card divide-y divide-[var(--border-hairline)] rounded-[22px]">
          <div className="flex items-center justify-between gap-6 px-5 py-4.5">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Hiện sẵn đáp án & lời giải
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Hiển thị ngay đáp án đúng và thẻ lời giải dưới mỗi câu để ôn tập nhanh.
              </div>
            </div>
            <SwitchControl
              checked={settings.showAnswersGlobally}
              onChange={(v) => onUpdateSetting("showAnswersGlobally", v)}
              label="Hiện sẵn đáp án và lời giải"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Tự mở lời giải sau khi chọn đáp án
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Khi ở chế độ tự luyện, tự động mở thẻ giải thích ngay sau khi bạn chọn A/B/C/D.
              </div>
            </div>
            <SwitchControl
              checked={settings.autoExpandExplanation}
              onChange={(v) => onUpdateSetting("autoExpandExplanation", v)}
              label="Tự mở lời giải sau khi chọn đáp án"
            />
          </div>

          <div className="flex items-center justify-between gap-6 px-5 py-4.5">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Hiện thẻ phân loại & chủ đề trên mỗi câu
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Hiển thị nhãn Lý thuyết / Vận dụng và Chủ đề ở đầu mỗi thẻ câu hỏi.
              </div>
            </div>
            <SwitchControl
              checked={settings.showQuestionTags}
              onChange={(v) => onUpdateSetting("showQuestionTags", v)}
              label="Hiện thẻ phân loại và chủ đề"
            />
          </div>
        </div>
      </section>

      {/* Group 2: Display & Typography */}
      <section className="space-y-3">
        <h2 className="type-micro px-2 font-semibold text-[var(--text-tertiary)] uppercase">
          Hiển thị & Đọc đề
        </h2>
        <div className="minimal-card divide-y divide-[var(--border-hairline)] rounded-[22px]">
          {/* Theme */}
          <div className="flex flex-col justify-between gap-4 px-5 py-4.5 sm:flex-row sm:items-center">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Giao diện
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Chọn chế độ Sáng, Tối hoặc tự động theo thiết bị.
              </div>
            </div>
            <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "light", label: "Sáng", icon: Sun },
                  { id: "dark", label: "Tối", icon: Moon },
                  { id: "system", label: "Hệ thống", icon: Monitor },
                ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSetting("theme", opt.id)}
                    className={`pressable relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                      active
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-theme-pill"
                        transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                        className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font scale */}
          <div className="flex flex-col justify-between gap-4 px-5 py-4.5 sm:flex-row sm:items-center">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Cỡ chữ đề bài
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Điều chỉnh kích thước chữ và công thức toán học cho dễ đọc.
              </div>
            </div>
            <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "sm", label: "Nhỏ" },
                  { id: "md", label: "Chuẩn" },
                  { id: "lg", label: "Lớn" },
                ] as { id: FontScale; label: string }[]
              ).map((opt) => {
                const active = settings.fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSetting("fontScale", opt.id)}
                    className={`pressable relative rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                      active
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-font-pill"
                        transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                        className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Group 3: Progress & Data Management */}
      <section className="space-y-3">
        <h2 className="type-micro px-2 font-semibold text-[var(--text-tertiary)] uppercase">
          Tiến độ & Dữ liệu ({totalAnswered} câu đã lưu)
        </h2>
        <div className="minimal-card divide-y divide-[var(--border-hairline)] rounded-[22px]">
          {/* Backup / Restore */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4.5">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Sao lưu & Khôi phục tiến độ
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Lưu tiến độ làm bài ra file JSON hoặc nhập lại từ thiết bị khác.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="pressable hover-subtle inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pressable hover-subtle inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Nhập JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {/* Per-chapter reset */}
          {chapters.map((ch) => {
            const done = ch.questions.filter((q) => progress[q.id]).length;
            return (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {ch.code}: {ch.shortTitle}
                  </span>
                  <span className="tabular-nums ml-2 text-xs text-[var(--text-tertiary)]">
                    ({done}/{ch.questions.length} đã làm)
                  </span>
                </div>
                <HoldResetButton
                  disabled={done === 0}
                  idleLabel="Giữ để xóa"
                  onConfirm={() => {
                    onResetChapter(ch.id);
                    setStatusMsg(`Đã đặt lại tiến độ ${ch.code}.`);
                  }}
                />
              </div>
            );
          })}

          {/* Clear highlights */}
          <div className="flex items-center justify-between gap-3 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Xóa tất cả câu đã đánh dấu
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Hiện có {totalHighlighted} câu đang được highlight.
              </div>
            </div>
            <HoldResetButton
              disabled={totalHighlighted === 0}
              idleLabel="Giữ để bỏ đánh dấu"
              onConfirm={() => {
                onClearAllHighlights();
                setStatusMsg("Đã bỏ đánh dấu toàn bộ câu hỏi.");
              }}
            />
          </div>

          {/* Reset all */}
          <div className="flex items-center justify-between gap-3 px-5 py-3.5">
            <div>
              <div className="text-sm font-medium text-rose-600">
                Đặt lại toàn bộ 5 chương
              </div>
              <div className="text-xs text-[var(--text-tertiary)]">
                Nhấn giữ 2 giây để xóa sạch lịch sử làm bài hiện tại.
              </div>
            </div>
            <HoldResetButton
              disabled={totalAnswered === 0}
              idleLabel="Giữ để xóa tất cả"
              onConfirm={() => {
                onResetAllProgress();
                setStatusMsg("Đã xóa toàn bộ tiến độ làm bài.");
              }}
            />
          </div>
        </div>

        {statusMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            {statusMsg}
          </div>
        )}
      </section>
    </div>
  );
}

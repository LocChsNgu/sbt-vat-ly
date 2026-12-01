import { motion } from "motion/react";
import { Atom, BarChart3, BookOpen, Eye, EyeOff, Home, Settings } from "lucide-react";
import type { AppRoute } from "../types";

interface TopNavProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  showAnswersGlobally: boolean;
  onToggleShowAnswers: () => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Trang chủ", icon: Home },
  { id: "practice", label: "Luyện tập", icon: BookOpen },
  { id: "progress", label: "Tiến độ", icon: BarChart3 },
  { id: "settings", label: "Cài đặt", icon: Settings },
];

export function TopNav({
  route,
  onNavigate,
  showAnswersGlobally,
  onToggleShowAnswers,
}: TopNavProps) {
  return (
    <header className="glass-chrome sticky top-0 z-40">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
        {/* Minimal Brand */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="pressable flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--text-primary)] text-[var(--bg-surface)]">
            <Atom className="h-4 w-4" />
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-[var(--text-primary)] md:inline">
            Vật Lý A1
          </span>
        </button>

        {/* Center Segmented Route Control with interruptible spring pill */}
        <nav aria-label="Điều hướng chính">
          <div className="inline-flex items-center gap-0.5 rounded-full bg-[var(--bg-subtle)] p-1 sm:gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  onClick={() => onNavigate(item.id)}
                  className={`pressable relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium select-none cursor-pointer sm:px-4 ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-nav-pill"
                      transition={{ type: "spring", duration: 0.32, bounce: 0 }}
                      className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className={`relative z-10 ${active ? "inline" : "hidden sm:inline"}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right: Quick Answer Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={showAnswersGlobally}
          onClick={onToggleShowAnswers}
          title={
            showAnswersGlobally
              ? "Đang hiện sẵn đáp án & lời giải (nhấn để tắt)"
              : "Đang ẩn đáp án để tự luyện (nhấn để hiện sẵn)"
          }
          className={`pressable inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer sm:px-3.5 ${
            showAnswersGlobally
              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "hover-subtle border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          {showAnswersGlobally ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {showAnswersGlobally ? "Đáp án: Hiện" : "Đáp án: Ẩn"}
          </span>
        </button>
      </div>
    </header>
  );
}

import { useCallback, useEffect, useState } from "react";
import type { AppSettings, FontScale } from "../types";

const SETTINGS_KEY = "sbt-physics-settings-v1";

export const DEFAULT_SETTINGS: AppSettings = {
  showAnswersGlobally: false,
  autoExpandExplanation: true,
  showQuestionTags: true,
  fontScale: "md",
  theme: "light",
};

const FONT_SCALE_CSS: Record<FontScale, string> = {
  sm: "0.9375rem",
  md: "1rem",
  lg: "1.09375rem",
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--question-font-size", FONT_SCALE_CSS[settings.fontScale]);

    const applyTheme = () => {
      const resolved =
        settings.theme === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : settings.theme;
      root.setAttribute("data-theme", resolved);
    };

    applyTheme();
    if (settings.theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", applyTheme);
    return () => mq.removeEventListener("change", applyTheme);
  }, [settings.theme, settings.fontScale]);

  const updateSetting = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, updateSetting, resetSettings };
}

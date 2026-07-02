"use client";

import React, { useState, useEffect, useTransition } from "react";
import Navbar from "@/app/components/Navbar";
import { updatePreferences, UserPreferencesData } from "@/app/actions/settings";

interface SettingsClientProps {
  initialPreferences: UserPreferencesData;
}

type ThemeMode = "light" | "dark" | "system";

export default function SettingsClient({ initialPreferences }: SettingsClientProps) {
  // Preferences State
  const [defaultSessionScope, setDefaultSessionScope] = useState<"document" | "subject">(
    initialPreferences.defaultSessionScope
  );
  const [pomodoroWorkMinutes, setPomodoroWorkMinutes] = useState(
    initialPreferences.pomodoroWorkMinutes
  );
  const [pomodoroBreakMinutes, setPomodoroBreakMinutes] = useState(
    initialPreferences.pomodoroBreakMinutes
  );
  const [defaultPlayer, setDefaultPlayer] = useState<"youtube" | "spotify">(
    initialPreferences.defaultPlayer
  );

  // Appearance State (Theme)
  const [colorMode, setColorMode] = useState<ThemeMode>("system");
  
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(true);

  // Load theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("kado-theme") as ThemeMode || "system";
    setColorMode(savedTheme);
  }, []);

  // Update theme dynamically when toggled
  const handleThemeChange = (mode: ThemeMode) => {
    setColorMode(mode);
    const root = document.documentElement;
    if (mode === "system") {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.setAttribute("data-theme", systemTheme);
    } else {
      root.setAttribute("data-theme", mode);
    }
    localStorage.setItem("kado-theme", mode);
  };

  // Submit preferences
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    startTransition(async () => {
      try {
        const res = await updatePreferences({
          defaultSessionScope,
          pomodoroWorkMinutes,
          pomodoroBreakMinutes,
          defaultPlayer,
        });

        if (res.success) {
          setIsSuccess(true);
          setMessage("Settings saved successfully.");
        } else {
          setIsSuccess(false);
          setMessage("Failed to save settings.");
        }
      } catch (err) {
        console.error(err);
        setIsSuccess(false);
        setMessage("An unexpected error occurred.");
      }
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[560px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 select-none">
        
        {/* Page Title */}
        <h1 className="text-[16px] font-medium text-[var(--text-primary)] border-b border-[var(--border)] pb-3">
          Settings
        </h1>

        <form onSubmit={handleSave} className="flex flex-col gap-6">
          
          {/* Section: Study Defaults */}
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em] mb-1">
              Study defaults
            </span>

            {/* Default Session Scope Row */}
            <div className="py-3 border-b border-[var(--border)] flex items-center justify-between text-left">
              <div className="flex flex-col max-w-[320px]">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Default session scope
                </span>
                <span className="text-[12px] text-[var(--text-muted)] mt-0.5">
                  Scope AI grounding to the active document or cross-document subject level.
                </span>
              </div>
              <select
                value={defaultSessionScope}
                onChange={(e) => setDefaultSessionScope(e.target.value as "document" | "subject")}
                className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] text-[13px] outline-none focus:border-[var(--text-primary)] cursor-pointer"
              >
                <option value="document">Document</option>
                <option value="subject">Subject</option>
              </select>
            </div>

            {/* Pomodoro Work Interval Row */}
            <div className="py-3 border-b border-[var(--border)] flex items-center justify-between text-left">
              <div className="flex flex-col max-w-[320px]">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Pomodoro work interval
                </span>
                <span className="text-[12px] text-[var(--text-muted)] mt-0.5">
                  Length of study focus cycles (in minutes).
                </span>
              </div>
              <input
                type="number"
                value={pomodoroWorkMinutes}
                onChange={(e) => setPomodoroWorkMinutes(parseInt(e.target.value) || 25)}
                min={1}
                max={180}
                className="w-[80px] text-[13px] px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] text-right font-numeric"
              />
            </div>

            {/* Pomodoro Break Interval Row */}
            <div className="py-3 border-b border-[var(--border)] flex items-center justify-between text-left">
              <div className="flex flex-col max-w-[320px]">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Pomodoro break interval
                </span>
                <span className="text-[12px] text-[var(--text-muted)] mt-0.5">
                  Length of rest cycles between study blocks (in minutes).
                </span>
              </div>
              <input
                type="number"
                value={pomodoroBreakMinutes}
                onChange={(e) => setPomodoroBreakMinutes(parseInt(e.target.value) || 5)}
                min={1}
                max={60}
                className="w-[80px] text-[13px] px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] text-right font-numeric"
              />
            </div>
          </div>

          {/* Section: Music */}
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em] mb-1">
              Music
            </span>

            {/* Default Player Row */}
            <div className="py-3 border-b border-[var(--border)] flex items-center justify-between text-left">
              <div className="flex flex-col max-w-[320px]">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Default music player
                </span>
                <span className="text-[12px] text-[var(--text-muted)] mt-0.5">
                  Default player platform embedded in study rails.
                </span>
              </div>
              <select
                value={defaultPlayer}
                onChange={(e) => setDefaultPlayer(e.target.value as "youtube" | "spotify")}
                className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] text-[13px] outline-none focus:border-[var(--text-primary)] cursor-pointer"
              >
                <option value="youtube">YouTube</option>
                <option value="spotify">Spotify</option>
              </select>
            </div>
          </div>

          {/* Section: Appearance */}
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em] mb-1">
              Appearance
            </span>

            {/* Color Mode Row */}
            <div className="py-3 border-b border-[var(--border)] flex items-center justify-between text-left">
              <div className="flex flex-col max-w-[320px]">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Color mode
                </span>
                <span className="text-[12px] text-[var(--text-muted)] mt-0.5">
                  Set theme appearance to light, dark, or sync with system preferences.
                </span>
              </div>
              <div className="flex rounded-lg border border-[var(--border)] overflow-hidden shrink-0 text-[12px]">
                {(["light", "dark", "system"] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleThemeChange(mode)}
                    className={`px-3 py-1.5 capitalize cursor-pointer transition-colors ${
                      colorMode === mode
                        ? "bg-[var(--text-primary)] text-[var(--base)]"
                        : "bg-[var(--base)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Save Status Messages */}
          {message && (
            <p className={`text-[12px] font-medium leading-normal mt-2 ${
              isSuccess ? "text-[var(--success)]" : "text-[var(--danger)]"
            }`}>
              {message}
            </p>
          )}

          {/* Save Action Button */}
          <button
            type="submit"
            disabled={isPending}
            className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer mt-4 flex items-center justify-center self-start min-w-[120px]"
          >
            {isPending ? (
              <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
            ) : (
              "Save settings"
            )}
          </button>

        </form>

      </main>
    </div>
  );
}

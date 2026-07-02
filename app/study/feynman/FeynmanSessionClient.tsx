"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startStudySession, endStudySession } from "@/app/actions/study";
import { evaluateFeynmanAttempt, ConceptItem } from "@/app/actions/active-recall";

interface FeynmanSessionClientProps {
  initialConcepts: ConceptItem[];
  docId?: string;
  conceptId?: string;
}

interface ConceptSessionLog {
  name: string;
  attempts: number;
  result: "strong" | "partial" | "weak";
  quit: boolean;
}

export default function FeynmanSessionClient({
  initialConcepts,
  docId,
  conceptId,
}: FeynmanSessionClientProps) {
  const router = useRouter();
  
  // Filter queue to target specific concept if requested
  const conceptQueue = conceptId 
    ? initialConcepts.filter(c => c.id === conceptId)
    : initialConcepts;

  // Session states
  const [concepts, setConcepts] = useState<ConceptItem[]>(conceptQueue);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attemptCount, setAttemptCount] = useState(1);
  const [userExplanation, setUserExplanation] = useState("");
  const [stage, setStage] = useState<1 | 2>(1); // 1 = Prompt, 2 = Evaluation
  const [error, setError] = useState("");
  
  // Database Session ID
  const [dbSessionId, setDbSessionId] = useState<string | null>(null);

  // Timer states
  const [seconds, setSeconds] = useState(0);
  const [isTimerPlaying, setIsTimerPlaying] = useState(true);
  const [pomodoroCycles, setPomodoroCycles] = useState(0);

  // Evaluation results
  const [evaluation, setEvaluation] = useState<{
    result: "strong" | "partial" | "weak";
    aiFeedback: string;
    whatRight: string;
    whatMissing: string;
    retryPrompt: string;
    scoreBefore: number | null;
    scoreAfter: number;
  } | null>(null);

  // Session summary logs
  const [sessionLogs, setSessionLogs] = useState<ConceptSessionLog[]>([]);
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  const [isPending, startTransition] = useTransition();

  // Create database session on mount
  useEffect(() => {
    const initializeDbSession = async () => {
      if (concepts.length > 0) {
        const subjectId = concepts[0].subjectId;
        try {
          const res = await startStudySession(docId || "feynman_doc", subjectId);
          if (res.success && res.sessionId) {
            setDbSessionId(res.sessionId);
          }
        } catch (err) {
          console.error(err);
        }
      }
    };
    initializeDbSession();
  }, [docId, concepts]);

  // Timer Ticker
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerPlaying && !isSessionComplete) {
      interval = setInterval(() => {
        setSeconds((prev) => {
          const nextSec = prev + 1;
          if (nextSec > 0 && nextSec % 1800 === 0) {
            setPomodoroCycles((c) => c + 1);
          }
          return nextSec;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerPlaying, isSessionComplete]);

  const formatTime = (totalSec: number) => {
    const m = Math.floor(totalSec / 60).toString().padStart(2, "0");
    const s = (totalSec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const currentConcept = concepts[currentIndex] || null;

  // Submit Explanation
  const handleSubmitExplanation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userExplanation.trim() || !currentConcept) return;

    startTransition(async () => {
      try {
        const res = await evaluateFeynmanAttempt(
          currentConcept.id,
          userExplanation,
          attemptCount,
          dbSessionId || undefined
        );

        if (res.success) {
          setEvaluation({
            result: res.result,
            aiFeedback: res.aiFeedback,
            whatRight: res.whatRight,
            whatMissing: res.whatMissing,
            retryPrompt: res.retryPrompt,
            scoreBefore: res.scoreBefore,
            scoreAfter: res.scoreAfter,
          });
          setStage(2);
        }
      } catch (err) {
        console.error(err);
      }
    });
  };

  // Try Again Trigger
  const handleTryAgain = () => {
    setAttemptCount((prev) => Math.min(prev + 1, 7)); // max 7 dots
    setUserExplanation("");
    setStage(1);
    setEvaluation(null);
  };

  // Next Concept Trigger
  const handleNextConcept = (quit: boolean = false, finalResult?: "strong" | "partial" | "weak") => {
    if (!currentConcept) return;

    // Log this concept's summary details
    const resultTag = finalResult || evaluation?.result || "weak";
    const log: ConceptSessionLog = {
      name: currentConcept.name,
      attempts: quit ? attemptCount : attemptCount,
      result: quit ? "weak" : resultTag,
      quit,
    };
    setSessionLogs((prev) => [...prev, log]);

    // Check if queue has more concepts
    if (currentIndex + 1 < concepts.length) {
      setCurrentIndex((prev) => prev + 1);
      setAttemptCount(1);
      setUserExplanation("");
      setStage(1);
      setEvaluation(null);
    } else {
      // End session
      setIsSessionComplete(true);
      if (dbSessionId) {
        endStudySession(dbSessionId, pomodoroCycles);
      }
    }
  };

  // End Session prematurely
  const handleEndSessionEarly = () => {
    if (dbSessionId) {
      endStudySession(dbSessionId, pomodoroCycles);
    }
    setIsSessionComplete(true);
  };

  // Result Badge Style mapping
  const badgeStyles: Record<string, { bg: string; text: string; label: string }> = {
    strong: { bg: "#EDFAF5", text: "#0F6E56", label: "Strong" },
    partial: { bg: "#FEF6E7", text: "#C4940A", label: "Partial" },
    weak: { bg: "#FDECEA", text: "#D85A30", label: "Weak" },
  };

  const currentBadge = evaluation ? badgeStyles[evaluation.result] : null;

  // Render Session Complete summary
  if (isSessionComplete) {
    const totalDurationMinutes = Math.max(1, Math.floor(seconds / 60));
    
    return (
      <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)] select-none">
        {/* Session Complete Nav */}
        <nav className="h-[44px] border-b border-[var(--border)] bg-[var(--base)] px-6 flex items-center justify-between text-[13px] shrink-0">
          <div className="flex items-center text-[12px]">
            <span className="text-[var(--text-faint)]">
              {concepts[0]?.subjectName || "Subject"}
            </span>
            <i className="ti ti-chevron-right text-[11px] text-[var(--text-faint)] mx-2"></i>
            <span className="text-[var(--text-primary)] font-medium">
              Session summary
            </span>
          </div>
          <Link
            href="/"
            className="text-[11px] text-[var(--text-faint)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] rounded-md py-1 px-2.5 transition-colors cursor-pointer"
          >
            Go to dashboard
          </Link>
        </nav>

        {/* Summary Content */}
        <main className="flex-1 max-w-[560px] w-full mx-auto px-6 py-10 flex flex-col gap-6 text-center">
          
          {/* Summary Header */}
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-check text-[20px]"></i>
            </div>
            <h2 className="text-[17px] font-medium text-[var(--text-primary)]">
              Session complete
            </h2>
            <p className="text-[11px] text-[var(--text-faint)] mt-1 font-numeric uppercase tracking-wider font-semibold">
              {concepts[0]?.subjectName} · {new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </p>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-2.5">
            <div className="bg-[var(--surface)] rounded-[10px] p-2.5 flex flex-col justify-between min-h-[64px] text-left">
              <span className="text-[9px] font-medium text-[var(--text-faint)] uppercase tracking-[0.05em]">
                Duration
              </span>
              <span className="text-[15px] font-medium mt-1 font-numeric tabular-nums">
                {totalDurationMinutes}m
              </span>
            </div>
            <div className="bg-[var(--surface)] rounded-[10px] p-2.5 flex flex-col justify-between min-h-[64px] text-left">
              <span className="text-[9px] font-medium text-[var(--text-faint)] uppercase tracking-[0.05em]">
                Pomodoros
              </span>
              <span className="text-[15px] font-medium mt-1 font-numeric tabular-nums">
                {pomodoroCycles}
              </span>
            </div>
            <div className="bg-[var(--surface)] rounded-[10px] p-2.5 flex flex-col justify-between min-h-[64px] text-left">
              <span className="text-[9px] font-medium text-[var(--text-faint)] uppercase tracking-[0.05em]">
                Touched
              </span>
              <span className="text-[15px] font-medium mt-1 font-numeric tabular-nums">
                {sessionLogs.length}
              </span>
            </div>
            <div className="bg-[var(--surface)] rounded-[10px] p-2.5 flex flex-col justify-between min-h-[64px] text-left">
              <span className="text-[9px] font-medium text-[var(--text-faint)] uppercase tracking-[0.05em]">
                Due left
              </span>
              <span className="text-[15px] font-medium mt-1 text-[var(--accent)] font-numeric tabular-nums">
                {concepts.length - sessionLogs.filter(l => l.result === "strong").length}
              </span>
            </div>
          </div>

          {/* Concepts covered panel */}
          <div className="flex flex-col gap-2 text-left mt-2">
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Concepts covered
            </span>
            <div className="bg-[var(--surface)] rounded-[10px] p-3 flex flex-col divide-y divide-[var(--border)]">
              {sessionLogs.map((log, idx) => {
                const badge = badgeStyles[log.result];
                return (
                  <div key={idx} className="flex justify-between items-center py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <h4 className="text-[13px] font-medium text-[var(--text-primary)]">
                        {log.name}
                      </h4>
                      <span className="text-[10px] text-[var(--text-faint)] block mt-0.5 font-numeric">
                        Feynman session · {log.quit ? "quit" : `${log.attempts} attempt${log.attempts !== 1 ? "s" : ""}`}
                      </span>
                    </div>

                    <span
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full select-none"
                      style={{ backgroundColor: badge.bg, color: badge.text }}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex gap-2.5 justify-center mt-4">
            <Link
              href="/"
              className="bg-[var(--base)] border border-[var(--border)] text-[var(--text-primary)] text-[12px] font-medium py-2 px-4 rounded-lg hover:bg-[var(--surface)] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <i className="ti ti-layout-dashboard text-[13px]"></i>
              <span>Dashboard</span>
            </Link>
            
            {sessionLogs.some(l => l.result === "weak" || l.result === "partial") && (
              <button
                onClick={() => {
                  // Retry weak concepts: reset state to weak concepts only
                  const weakNames = sessionLogs.filter(l => l.result === "weak" || l.result === "partial").map(l => l.name);
                  const weakQueue = concepts.filter(c => weakNames.includes(c.name));
                  setConcepts(weakQueue);
                  setCurrentIndex(0);
                  setAttemptCount(1);
                  setUserExplanation("");
                  setStage(1);
                  setEvaluation(null);
                  setSessionLogs([]);
                  setIsSessionComplete(false);
                  setSeconds(0);
                }}
                className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
              >
                <i className="ti ti-refresh text-[13px]"></i>
                <span>Review weak concepts</span>
              </button>
            )}
          </div>

        </main>
      </div>
    );
  }

  // Fallback if queue empty
  if (!currentConcept) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[var(--base)] text-[var(--text-primary)]">
        <p className="text-[13px] text-[var(--text-muted)]">No concepts available for testing.</p>
        <Link href="/" className="text-xs text-[var(--accent)] underline mt-2">Back to Dashboard</Link>
      </div>
    );
  }

  const completionPercent = Math.round(((currentIndex) / concepts.length) * 100);

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)] select-none">
      
      {/* Session Navbar */}
      <nav className="h-[44px] border-b border-[var(--border)] bg-[var(--base)] px-6 flex items-center justify-between text-[13px] shrink-0">
        <div className="flex items-center text-[12px]">
          <span className="text-[var(--text-faint)] truncate max-w-[120px]">
            {currentConcept.subjectName}
          </span>
          <i className="ti ti-chevron-right text-[11px] text-[var(--text-faint)] mx-2 shrink-0"></i>
          <span className="text-[var(--text-primary)] font-medium">
            Feynman session
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Timer Pill */}
          <div 
            onClick={() => setIsTimerPlaying(!isTimerPlaying)}
            className="bg-[var(--text-primary)] dark:bg-[#181816] text-[var(--base)] text-[11px] font-medium h-[28px] px-3.5 rounded-full flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity font-numeric"
          >
            <i className={`ti ${isTimerPlaying ? "ti-player-pause" : "ti-player-play"} text-[10px] text-[var(--accent)]`}></i>
            <span className="tabular-nums">{formatTime(seconds)}</span>
          </div>

          <button
            onClick={handleEndSessionEarly}
            className="text-[11px] text-[var(--text-faint)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] rounded-md py-1 px-2.5 transition-colors cursor-pointer"
          >
            End session
          </button>
        </div>
      </nav>

      {/* Main Single Column Container */}
      <main className="flex-1 max-w-[600px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6">
        
        {/* Header progress line */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[11px] text-[var(--text-faint)]">
            <span>Concept {currentIndex + 1} of {concepts.length}</span>
            <span>Attempt {attemptCount}</span>
          </div>
          <div className="h-[2px] bg-[var(--border)] rounded-[1px] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Concept Tag */}
        <div className="self-start">
          <div className="inline-flex items-center gap-1.5 bg-[var(--surface)] rounded-[20px] px-3 py-1 text-[11px] text-[var(--text-muted)] font-medium">
            <i className="ti ti-tag text-[12px] text-[var(--text-faint)]"></i>
            <span>{currentConcept.name}</span>
          </div>
        </div>

        {stage === 1 ? (
          /* Stage 1: Prompt Input View */
          <form onSubmit={handleSubmitExplanation} className="flex flex-col gap-5 text-left">
            
            {/* Prompt Card */}
            <div className="bg-[var(--text-primary)] dark:bg-[#181816] rounded-xl p-5">
              <span className="text-[10px] font-semibold text-[var(--success)] uppercase tracking-[0.08em] block mb-1">
                Feynman prompt
              </span>
              <p className="text-[14px] text-[var(--base)] dark:text-[var(--text-primary)] leading-[1.7]">
                Explain <span className="font-semibold text-white dark:text-[var(--accent)]">{currentConcept.name}</span> in your own words, as if you were teaching it to a beginner.
              </p>
              <span className="text-[11px] text-[var(--text-faint)] block mt-3 leading-[1.5]">
                Rule: Explain the core mechanics and properties clearly without looking at source materials.
              </span>
            </div>

            {/* Answer Textarea */}
            <div className="flex flex-col gap-1.5">
              <textarea
                value={userExplanation}
                onChange={(e) => setUserExplanation(e.target.value)}
                placeholder="Explain the concept..."
                disabled={isPending}
                rows={6}
                className="w-full text-[13px] px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] resize-none leading-[1.7] transition-colors"
                autoFocus
              />
              <span className="text-[10px] text-[var(--text-faint)] text-right">
                Take your time — depth matters more than speed
              </span>
            </div>

            {error && (
              <p className="text-[11px] text-[var(--danger)] leading-normal">
                {error}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between items-center mt-2 text-[12px]">
              <button
                type="button"
                onClick={() => handleNextConcept(true)}
                className="text-[var(--text-faint)] hover:text-[var(--text-muted)] cursor-pointer py-1.5 transition-colors"
              >
                Quit concept
              </button>

              <button
                type="submit"
                disabled={!userExplanation.trim() || isPending}
                className="bg-[var(--text-primary)] text-[var(--base)] font-medium py-2 px-5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[120px]"
              >
                {isPending ? (
                  <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
                ) : (
                  "Submit explanation"
                )}
              </button>
            </div>

          </form>
        ) : (
          /* Stage 2: Evaluation Feedback View */
          <div className="flex flex-col gap-5 text-left animate-fade-in">
            {evaluation && currentBadge && (
              <>
                {/* Evaluation Header */}
                <div className="flex justify-between items-center border-b border-[var(--border)] pb-4.5">
                  <div className="flex flex-col">
                    <span
                      className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full select-none self-start"
                      style={{ backgroundColor: currentBadge.bg, color: currentBadge.text }}
                    >
                      {currentBadge.label}
                    </span>
                    <span className="text-[12px] text-[var(--text-muted)] mt-1.5">
                      {evaluation.result === "strong" 
                        ? "Mastery achieved!" 
                        : evaluation.result === "partial"
                        ? "Correct focus, but lacks details."
                        : "Key details are missing."
                      }
                    </span>
                  </div>

                  {/* Attempt Dots */}
                  <div className="flex gap-1.5 shrink-0">
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <div
                        key={dot}
                        className={`w-1.5 h-1.5 rounded-full ${
                          dot < attemptCount
                            ? "bg-[var(--accent)]"
                            : dot === attemptCount
                            ? "bg-[var(--text-primary)]"
                            : "bg-[var(--border)]"
                        }`}
                      ></div>
                    ))}
                  </div>
                </div>

                {/* Typed Explanation Block */}
                <div className="bg-[var(--base)] border border-[var(--border)] rounded-lg p-3 text-[12px] text-[var(--text-muted)] italic leading-[1.6]">
                  "{userExplanation}"
                </div>

                {/* What you got right */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-semibold text-[var(--text-faint)] uppercase tracking-[0.07em]">
                    What you got right
                  </span>
                  <div className="bg-[var(--surface)] rounded-[10px] p-3 text-[12.5px] text-[var(--text-secondary)] leading-[1.6]">
                    {evaluation.whatRight}
                  </div>
                </div>

                {/* What's missing */}
                {evaluation.result !== "strong" && evaluation.whatMissing && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-semibold text-[var(--text-faint)] uppercase tracking-[0.07em]">
                      What's missing
                    </span>
                    <div className="bg-[#FEF6E7] border border-[#F0D49A] rounded-[10px] p-3 text-[12.5px] text-[#854F0B] leading-[1.6]">
                      {evaluation.whatMissing}
                    </div>
                  </div>
                )}

                {/* Try again card */}
                {evaluation.result !== "strong" && evaluation.retryPrompt && (
                  <div className="bg-[var(--text-primary)] dark:bg-[#181816] rounded-xl p-4.5 mt-2">
                    <span className="text-[10px] font-semibold text-[var(--accent)] uppercase tracking-[0.08em] block mb-1">
                      Try again
                    </span>
                    <p className="text-[13px] text-[var(--base)] dark:text-[var(--text-primary)] leading-[1.6]">
                      {evaluation.retryPrompt}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-between items-center mt-4 text-[12px] border-t border-[var(--border)] pt-4.5">
                  <button
                    onClick={() => handleNextConcept(true)}
                    className="text-[var(--text-faint)] hover:text-[var(--text-muted)] cursor-pointer py-1.5 transition-colors"
                  >
                    Quit concept
                  </button>

                  {evaluation.result === "strong" ? (
                    <button
                      onClick={() => handleNextConcept(false, "strong")}
                      className="bg-[var(--text-primary)] text-[var(--base)] font-medium py-2 px-5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Next concept</span>
                      <i className="ti ti-arrow-right text-[13px]"></i>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleNextConcept(false, evaluation.result)}
                        className="bg-[var(--base)] border border-[var(--border)] text-[var(--text-primary)] font-medium py-2 px-4 rounded-lg hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      >
                        Skip retry
                      </button>
                      <button
                        onClick={handleTryAgain}
                        className="bg-[var(--text-primary)] text-[var(--base)] font-medium py-2 px-5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer"
                      >
                        Try again
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

      </main>
    </div>
  );
}

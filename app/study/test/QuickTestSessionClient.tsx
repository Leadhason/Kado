"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startStudySession, endStudySession } from "@/app/actions/study";
import { submitQuickTestAnswer, ConceptItem } from "@/app/actions/active-recall";

interface QuickTestSessionClientProps {
  initialConcepts: ConceptItem[];
  docId?: string;
  conceptId?: string;
}

interface Question {
  type: "MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER";
  text: string;
  options?: string[];
  correctIndex?: number;
  blankText?: string;
  correctKeywords?: string[];
  explanation: string;
}

interface ConceptTestLog {
  name: string;
  type: string;
  result: "strong" | "weak"; // correct = strong, wrong = weak
}

// Mock question generator based on concept name
function generateQuestionsForConcept(conceptName: string): Question[] {
  return [
    {
      type: "MULTIPLE_CHOICE",
      text: `Which of the following best describes the core guarantee of "${conceptName}"?`,
      options: [
        "It guarantees that all operations within a transaction succeed or all fail together.",
        "It optimizes database read query latencies using cached indexing algorithms.",
        "It restricts incoming network connections using firewalls and route checks.",
        "It defines the syntax structures for compiling static typescript files."
      ],
      correctIndex: 0,
      explanation: `The core principle of "${conceptName}" guarantees absolute transactional consistency, ensuring that sub-actions are grouped atomicly, preventing partial execution states.`,
    },
    {
      type: "FILL_IN_THE_BLANK",
      text: `In standard terms, "${conceptName}" ensures data integrity and transaction safety by providing isolated environments, atomic groupings, and ______________ storage.`,
      blankText: "durable",
      explanation: `Durability ensures that once a transaction completes successfully, its changes are persisted to non-volatile storage and survive system failures.`,
    },
    {
      type: "SHORT_ANSWER",
      text: `Briefly explain the primary goal of "${conceptName}" and how it handles concurrency.`,
      correctKeywords: ["isolation", "consistency", "atomic", "database", "integrity", "transactions", "concurrency", "safety", "guarantee"],
      explanation: `The primary goal of "${conceptName}" is to guarantee data safety during database operations, resolving concurrency using isolation lock tables or optimistic verification.`,
    }
  ];
}

export default function QuickTestSessionClient({
  initialConcepts,
  docId,
  conceptId,
}: QuickTestSessionClientProps) {
  const router = useRouter();

  // Filter queue to target specific concept if requested
  const conceptQueue = conceptId
    ? initialConcepts.filter(c => c.id === conceptId)
    : initialConcepts;

  // Session states
  const [concepts, setConcepts] = useState<ConceptItem[]>(conceptQueue);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // Question Answer States
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState(false);

  // Database Session ID
  const [dbSessionId, setDbSessionId] = useState<string | null>(null);

  // Timer states
  const [seconds, setSeconds] = useState(0);
  const [isTimerPlaying, setIsTimerPlaying] = useState(true);
  const [pomodoroCycles, setPomodoroCycles] = useState(0);

  // Session summary logs
  const [sessionLogs, setSessionLogs] = useState<ConceptTestLog[]>([]);
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  const [isPending, startTransition] = useTransition();

  // Initialize questions when concept changes
  useEffect(() => {
    if (concepts[currentIndex]) {
      const qs = generateQuestionsForConcept(concepts[currentIndex].name);
      setQuestions(qs);
      setQuestionIndex(0);
    }
  }, [currentIndex, concepts]);

  // Create database session on mount
  useEffect(() => {
    const initializeDbSession = async () => {
      if (concepts.length > 0) {
        const subjectId = concepts[0].subjectId;
        try {
          const res = await startStudySession(docId || "test_doc", subjectId);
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
  const currentQuestion = questions[questionIndex] || null;

  // Submit Answer
  const handleSubmit = () => {
    if (!currentQuestion || !currentConcept) return;

    let isCorrect = false;

    if (currentQuestion.type === "MULTIPLE_CHOICE") {
      isCorrect = selectedOption === currentQuestion.correctIndex;
    } else if (currentQuestion.type === "FILL_IN_THE_BLANK") {
      isCorrect = textAnswer.trim().toLowerCase() === currentQuestion.blankText?.toLowerCase();
    } else if (currentQuestion.type === "SHORT_ANSWER") {
      // Check if answer contains at least 3 keywords
      const keywords = currentQuestion.correctKeywords || [];
      const userWords = textAnswer.toLowerCase();
      const matchCount = keywords.filter(kw => userWords.includes(kw)).length;
      isCorrect = matchCount >= 2; // pass if matches 2 or more keywords
    }

    setIsAnswerCorrect(isCorrect);
    setIsSubmitted(true);
    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
    }

    startTransition(async () => {
      await submitQuickTestAnswer(
        currentConcept.id,
        currentQuestion.type,
        currentQuestion.type === "MULTIPLE_CHOICE" ? `Option ${selectedOption}` : textAnswer,
        isCorrect,
        dbSessionId || undefined
      );
    });
  };

  // Next Question or Next Concept
  const handleNext = () => {
    if (!currentConcept || !currentQuestion) return;

    const currentLog: ConceptTestLog = {
      name: currentConcept.name,
      type: currentQuestion.type === "MULTIPLE_CHOICE" ? "Multiple Choice" : currentQuestion.type === "FILL_IN_THE_BLANK" ? "Fill Blank" : "Short Answer",
      result: isAnswerCorrect ? "strong" : "weak",
    };
    
    // Check if there's another question for this concept
    if (questionIndex + 1 < questions.length) {
      setSessionLogs(prev => [...prev, currentLog]);
      setQuestionIndex(prev => prev + 1);
      setSelectedOption(null);
      setTextAnswer("");
      setIsSubmitted(false);
    } else {
      // Log final concept state and check if there are more concepts
      setSessionLogs(prev => [...prev, currentLog]);
      if (currentIndex + 1 < concepts.length) {
        setCurrentIndex(prev => prev + 1);
        setSelectedOption(null);
        setTextAnswer("");
        setIsSubmitted(false);
      } else {
        // Complete session
        setIsSessionComplete(true);
        if (dbSessionId) {
          endStudySession(dbSessionId, pomodoroCycles);
        }
      }
    }
  };

  // Skip Question
  const handleSkip = () => {
    setIsAnswerCorrect(false);
    setIsSubmitted(true);
    // Acts as incorrect, but goes to feedback or immediately next
    handleSubmit();
  };

  // End Session Early
  const handleEndSessionEarly = () => {
    if (dbSessionId) {
      endStudySession(dbSessionId, pomodoroCycles);
    }
    setIsSessionComplete(true);
  };

  // Result Badge Style mapping
  const badgeStyles: Record<string, { bg: string; text: string; label: string }> = {
    strong: { bg: "#EDFAF5", text: "#0F6E56", label: "Strong" },
    weak: { bg: "#FDECEA", text: "#D85A30", label: "Weak" },
  };

  // Render Session Complete summary
  if (isSessionComplete) {
    const totalDurationMinutes = Math.max(1, Math.floor(seconds / 60));
    
    // Group logs by concept to display one row per concept in summary
    const uniqueConceptLogs = Array.from(new Set(sessionLogs.map(l => l.name))).map(name => {
      const logsForConcept = sessionLogs.filter(l => l.name === name);
      const correctCountForConcept = logsForConcept.filter(l => l.result === "strong").length;
      const passed = correctCountForConcept >= 2; // passed if 2/3 correct
      return {
        name,
        result: passed ? ("strong" as const) : ("weak" as const),
        attempts: logsForConcept.length,
        correctCountForConcept,
      };
    });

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
              Test complete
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
                Correct
              </span>
              <span className="text-[15px] font-medium mt-1 text-[var(--success)] font-numeric tabular-nums">
                {correctCount}
              </span>
            </div>
            <div className="bg-[var(--surface)] rounded-[10px] p-2.5 flex flex-col justify-between min-h-[64px] text-left">
              <span className="text-[9px] font-medium text-[var(--text-faint)] uppercase tracking-[0.05em]">
                Total Qs
              </span>
              <span className="text-[15px] font-medium mt-1 font-numeric tabular-nums">
                {sessionLogs.length}
              </span>
            </div>
          </div>

          {/* Concepts covered panel */}
          <div className="flex flex-col gap-2 text-left mt-2">
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Concepts covered
            </span>
            <div className="bg-[var(--surface)] rounded-[10px] p-3 flex flex-col divide-y divide-[var(--border)]">
              {uniqueConceptLogs.map((log, idx) => {
                const badge = badgeStyles[log.result];
                return (
                  <div key={idx} className="flex justify-between items-center py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <h4 className="text-[13px] font-medium text-[var(--text-primary)]">
                        {log.name}
                      </h4>
                      <span className="text-[10px] text-[var(--text-faint)] block mt-0.5 font-numeric">
                        Quick test · {log.correctCountForConcept} / {log.attempts} correct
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

            {uniqueConceptLogs.some(l => l.result === "weak") && (
              <button
                onClick={() => {
                  // Retry weak concepts
                  const weakNames = uniqueConceptLogs.filter(l => l.result === "weak").map(l => l.name);
                  const weakQueue = concepts.filter(c => weakNames.includes(c.name));
                  setConcepts(weakQueue);
                  setCurrentIndex(0);
                  setQuestionIndex(0);
                  setSelectedOption(null);
                  setTextAnswer("");
                  setIsSubmitted(false);
                  setCorrectCount(0);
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

  if (!currentConcept || !currentQuestion) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[var(--base)] text-[var(--text-primary)]">
        <p className="text-[13px] text-[var(--text-muted)]">No questions available for testing.</p>
        <Link href="/" className="text-xs text-[var(--accent)] underline mt-2">Back to Dashboard</Link>
      </div>
    );
  }

  // Calculate overall test progress (total questions across all concepts)
  const totalQuestions = concepts.length * 3;
  const currentTotalQuestionIdx = currentIndex * 3 + questionIndex;
  const progressPercentage = Math.round((currentTotalQuestionIdx / totalQuestions) * 100);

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
            Quick test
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
            End test
          </button>
        </div>
      </nav>

      {/* Main Single Column Container */}
      <main className="flex-1 max-w-[580px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 text-left">
        
        {/* Header progress line */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[11px] text-[var(--text-faint)] font-numeric">
            <span>Question {currentTotalQuestionIdx + 1} of {totalQuestions}</span>
            <span>{correctCount} correct</span>
          </div>
          <div className="h-[2px] bg-[var(--border)] rounded-[1px] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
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

        {/* Question Panel */}
        <div className="flex flex-col">
          <span className="text-[10px] font-semibold text-[var(--text-faint)] uppercase tracking-[0.07em] mb-2">
            {currentQuestion.type.replace(/_/g, " ")}
          </span>
          <h2 className="text-[15px] font-medium text-[var(--text-primary)] leading-[1.5] mb-5">
            {currentQuestion.text}
          </h2>

          {/* Form Options based on Question Type */}
          
          {/* Format 1: Multiple Choice */}
          {currentQuestion.type === "MULTIPLE_CHOICE" && currentQuestion.options && (
            <div className="flex flex-col gap-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                const alphabet = ["A", "B", "C", "D"][idx] || "";
                
                let cardStyle = "border-[var(--border)] bg-[var(--base)] hover:bg-[var(--surface)] hover:border-[var(--border-strong)]";
                let circleStyle = "bg-[var(--border)] text-[var(--text-muted)]";

                if (isSubmitted) {
                  if (isCorrect) {
                    cardStyle = "bg-[#EDFAF5] border-[var(--success)] text-[var(--success)]";
                    circleStyle = "bg-[var(--success)] text-white";
                  } else if (isSelected) {
                    cardStyle = "bg-[#FDECEA] border-[var(--danger)] text-[var(--danger)]";
                    circleStyle = "bg-[var(--danger)] text-white";
                  } else {
                    cardStyle = "border-[var(--border)] bg-[var(--base)] opacity-60";
                  }
                } else if (isSelected) {
                  cardStyle = "bg-[var(--surface)] border-[var(--text-primary)]";
                  circleStyle = "bg-[var(--text-primary)] text-[var(--base)]";
                }

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (isSubmitted) return;
                      setSelectedOption(idx);
                    }}
                    className={`flex items-start gap-3 p-3.5 rounded-lg border transition-all select-none text-[13px] leading-[1.5] ${
                      isSubmitted ? "cursor-default" : "cursor-pointer"
                    } ${cardStyle}`}
                  >
                    <div className={`w-[20px] h-[20px] rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 ${circleStyle}`}>
                      {alphabet}
                    </div>
                    <span>{option}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Format 2: Fill in the Blank */}
          {currentQuestion.type === "FILL_IN_THE_BLANK" && (
            <div className="flex flex-col gap-4 mt-2">
              <input
                type="text"
                value={textAnswer}
                onChange={(e) => {
                  if (isSubmitted) return;
                  setTextAnswer(e.target.value);
                }}
                placeholder="Type the blank word..."
                disabled={isSubmitted || isPending}
                className="w-full text-[13px] px-3.5 py-2.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] transition-colors text-center"
                autoFocus
              />
            </div>
          )}

          {/* Format 3: Short Answer */}
          {currentQuestion.type === "SHORT_ANSWER" && (
            <div className="flex flex-col gap-2 mt-2">
              <textarea
                value={textAnswer}
                onChange={(e) => {
                  if (isSubmitted) return;
                  setTextAnswer(e.target.value);
                }}
                placeholder="Write your explanation..."
                disabled={isSubmitted || isPending}
                rows={4}
                className="w-full text-[13px] px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] resize-none leading-[1.6] transition-colors"
                autoFocus
              />
            </div>
          )}

        </div>

        {/* Feedback Block */}
        {isSubmitted && (
          <div 
            className={`border rounded-lg p-3.5 text-[12px] leading-[1.6] animate-fade-in ${
              isAnswerCorrect 
                ? "bg-[#EDFAF5] border-[#A8E4D0] text-[var(--success)]" 
                : "bg-[#FDECEA] border-[#F4B8B0] text-[var(--danger)]"
            }`}
          >
            <div className="font-semibold flex items-center gap-1 mb-1">
              <i className={`ti ${isAnswerCorrect ? "ti-check" : "ti-x"} text-[14px]`}></i>
              <span>{isAnswerCorrect ? "Correct" : "Incorrect"}</span>
            </div>
            <p className="opacity-95">{currentQuestion.explanation}</p>
          </div>
        )}

        {/* Action Row */}
        <div className="flex justify-between items-center mt-4 border-t border-[var(--border)] pt-4.5 text-[12px]">
          {!isSubmitted ? (
            <>
              <button
                onClick={handleSkip}
                className="text-[var(--text-faint)] hover:text-[var(--text-muted)] cursor-pointer py-1.5 transition-colors"
              >
                Skip question
              </button>
              
              <button
                onClick={handleSubmit}
                disabled={
                  (currentQuestion.type === "MULTIPLE_CHOICE" && selectedOption === null) ||
                  (currentQuestion.type !== "MULTIPLE_CHOICE" && !textAnswer.trim()) ||
                  isPending
                }
                className="bg-[var(--text-primary)] text-[var(--base)] font-medium py-2 px-6 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[90px]"
              >
                {isPending ? (
                  <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
                ) : (
                  "Submit"
                )}
              </button>
            </>
          ) : (
            <>
              <div></div>
              <button
                onClick={handleNext}
                className="bg-[var(--text-primary)] text-[var(--base)] font-medium py-2 px-5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer flex items-center gap-1"
              >
                <span>Next question</span>
                <i className="ti ti-arrow-right text-[13px]"></i>
              </button>
            </>
          )}
        </div>

      </main>
    </div>
  );
}

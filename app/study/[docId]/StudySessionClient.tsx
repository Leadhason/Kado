"use client";

import React, { useState, useEffect, useTransition, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  startStudySession, 
  updateReadingPosition, 
  endStudySession, 
  addDocumentNoteInline 
} from "@/app/actions/study";

interface PageData {
  pageNumber: number;
  title: string;
  paragraphs: string[];
}

interface StudyDocumentData {
  id: string;
  title: string;
  format: string;
  subjectId: string;
  subjectName: string;
  pageCount: number;
  readingPosition: any;
  readingProgress: number;
  pages: PageData[];
}

interface NoteItem {
  id: string;
  content: string;
  createdAt: Date | string;
}

interface StudySessionClientProps {
  documentData: StudyDocumentData;
  initialNotes: NoteItem[];
  defaultPlayer: "youtube" | "spotify";
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
}

// Relative time formatting helper
function formatRelativeTime(dateInput: Date | string | null) {
  if (!dateInput) return "never";
  const date = new Date(dateInput);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  }
  
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  if (diffHours > 0) {
    return `${diffHours} hr${diffHours > 1 ? "s" : ""} ago`;
  }
  
  const diffMins = Math.floor(diffTime / (1000 * 60));
  if (diffMins > 0) {
    return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;
  }
  
  return "just now";
}

export default function StudySessionClient({
  documentData,
  initialNotes,
  defaultPlayer,
}: StudySessionClientProps) {
  const router = useRouter();
  
  // Session states
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(
    documentData.readingPosition?.page || 1
  );
  
  // Timer States
  const [seconds, setSeconds] = useState(0);
  const [isTimerPlaying, setIsTimerPlaying] = useState(false); // default: paused
  const [pomodoroCycles, setPomodoroCycles] = useState(0);

  const readerContainerRef = useRef<HTMLDivElement>(null);

  // Infinite scroll observer to track current page visibility
  useEffect(() => {
    const container = readerContainerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const pageNum = parseInt(entry.target.getAttribute("data-page") || "1");
            setCurrentPage(pageNum);

            // Save reading progress back to database
            const progress = parseFloat((pageNum / documentData.pageCount).toFixed(3));
            startTransition(async () => {
              await updateReadingPosition(documentData.id, pageNum, progress);
            });
          }
        });
      },
      {
        root: container,
        rootMargin: "-25% 0px -40% 0px", // Trigger when page occupies middle-upper section
        threshold: 0.05,
      }
    );

    const pageElements = container.querySelectorAll(".page-section");
    pageElements.forEach((el) => observer.observe(el));

    // Scroll to the saved page position on initial mount
    const savedPage = documentData.readingPosition?.page || 1;
    if (savedPage > 1) {
      setTimeout(() => {
        const targetEl = container.querySelector(`[data-page="${savedPage}"]`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }, 150);
    }

    return () => {
      pageElements.forEach((el) => observer.unobserve(el));
    };
  }, [documentData.pages, documentData.id, documentData.pageCount]);

  // Widget Toggles
  const [isMusicOpen, setIsMusicOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);

  // Music Player States
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  // AI Assistant States
  const [aiMode, setAiMode] = useState<"ask" | "feynman" | "test">("ask");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { sender: "ai", text: "Ask me anything about the content on this page." },
  ]);
  const [aiInput, setAiInput] = useState("");

  // Notes States
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");

  const [isPending, startTransition] = useTransition();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isTimerOpen, setIsTimerOpen] = useState(true);
  const [activePlayer, setActivePlayer] = useState<"youtube" | "spotify">(defaultPlayer);

  // Create study session on mount
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const res = await startStudySession(documentData.id, documentData.subjectId);
        if (res.success && res.sessionId) {
          setSessionId(res.sessionId);
        }
      } catch (err) {
        console.error(err);
      }
    };
    initializeSession();
  }, [documentData.id, documentData.subjectId]);

  const handleResetTimer = () => {
    setSeconds(0);
    setIsTimerPlaying(false);
  };

  // Timer Tick Interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerPlaying) {
      interval = setInterval(() => {
        setSeconds((prev) => {
          const nextSec = prev + 1;
          // Trigger a completed Pomodoro cycle every 30 minutes (1800 seconds)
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
  }, [isTimerPlaying]);

  // Format timer output (MM:SS)
  const formatTime = (totalSec: number) => {
    const m = Math.floor(totalSec / 60).toString().padStart(2, "0");
    const s = (totalSec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // Handle Page Turn
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > documentData.pageCount) return;
    setCurrentPage(newPage);

    // Save progress to database
    const progress = parseFloat((newPage / documentData.pageCount).toFixed(3));
    startTransition(async () => {
      await updateReadingPosition(documentData.id, newPage, progress);
    });
  };

  // End Study Session
  const handleEndSession = async () => {
    if (!sessionId) {
      router.push(`/subjects/${documentData.subjectId}`);
      return;
    }

    startTransition(async () => {
      const res = await endStudySession(sessionId, pomodoroCycles);
      router.push(`/subjects/${res.subjectId || documentData.subjectId}`);
    });
  };

  // Handle AI grounded prompt submission
  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userText = aiInput.trim();
    setChatMessages((prev) => [...prev, { sender: "user", text: userText }]);
    setAiInput("");

    // Simulate grounded AI reply based on current page paragraphs
    setTimeout(() => {
      const currentPageData = documentData.pages[currentPage - 1];
      const pageText = currentPageData?.paragraphs.join(" ") || "";
      
      let replyText = "";
      if (userText.toLowerCase().includes("summarize") || userText.toLowerCase().includes("summary")) {
        replyText = `Here is a summary of Page ${currentPage}:\n"${currentPageData?.title || "Page Content"}" discusses how conceptual learning and active recall ground study material. Key takeaways: spacing out sessions and using Feynman recall drills are primary drivers for knowledge retention.`;
      } else {
        replyText = `Based on the content of page ${currentPage} ("${currentPageData?.title || "Overview"}"): The material highlights that consolidation is key to focus, and active testing is more effective than passive reading. Is there any specific concept in the text you'd like me to explain?`;
      }

      setChatMessages((prev) => [...prev, { sender: "ai", text: replyText }]);
    }, 600);
  };

  // Handle Note Save
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    const content = newNoteContent.trim();
    setNewNoteContent("");
    setIsAddingNote(false);

    startTransition(async () => {
      const res = await addDocumentNoteInline(documentData.id, content);
      if (res.success && res.note) {
        setNotes((prev) => [res.note!, ...prev]);
        router.refresh();
      }
    });
  };

  // Page paragraphs rendered sequentially for infinite scroll

  return (
    <div className="flex flex-col h-screen bg-[var(--base)] text-[var(--text-primary)] select-none">
      
      {/* Session Navbar */}
      <nav className="h-[44px] border-b border-[var(--border)] bg-[var(--base)] px-6 flex items-center justify-between text-[13px] shrink-0">
        
        {/* Left: Breadcrumbs */}
        <div className="flex items-center text-[12px] min-w-0">
          <Link
            href={`/subjects/${documentData.subjectId}`}
            className="text-[var(--text-faint)] truncate max-w-[120px] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {documentData.subjectName}
          </Link>
          <i className="ti ti-chevron-right text-[11px] text-[var(--text-faint)] mx-2 shrink-0"></i>
          <span className="text-[var(--text-primary)] font-medium truncate max-w-[200px]">
            {documentData.title}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          {/* Header Music Pill - Shows ONLY if music is open AND sidebar is collapsed */}
          {isMusicOpen && isCollapsed && (
            <div 
              className="bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] text-[11px] font-medium h-[28px] px-3 rounded-full flex items-center gap-2 select-none animate-fade-in"
            >
              <i className={`ti ${activePlayer === "spotify" ? "ti-brand-spotify text-[#1ED760]" : "ti-brand-youtube text-[#FF0000]"} text-[13px] shrink-0`}></i>
              <span 
                onClick={() => setIsCollapsed(false)}
                className="cursor-pointer font-medium hover:text-[var(--accent)] truncate max-w-[80px]"
                title="Lofi Study Beats - Click to expand tools"
              >
                Lofi Beats
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMusicPlaying(!isMusicPlaying);
                }}
                className="text-[var(--text-faint)] hover:text-[var(--text-primary)] cursor-pointer flex items-center justify-center w-4 h-4 rounded-full hover:bg-[var(--surface-hover)] shrink-0 transition-colors"
                title={isMusicPlaying ? "Pause music" : "Play music"}
              >
                <i className={`ti ${isMusicPlaying ? "ti-player-pause" : "ti-player-play"} text-[9px]`}></i>
              </button>
            </div>
          )}

          {/* Header Timer Pill - Shows ONLY if timer is running AND sidebar is collapsed */}
          {isTimerPlaying && isCollapsed && (
            <div 
              onClick={() => setIsCollapsed(false)}
              className="bg-[var(--text-primary)] dark:bg-[#181816] text-[var(--base)] text-[11px] font-medium h-[28px] px-3.5 rounded-full flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity font-numeric animate-fade-in select-none"
              title="Click to open timer widget"
            >
              {/* Play/Pause icon instead of timer clock icon */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsTimerPlaying(false);
                }}
                className="text-[var(--accent)] hover:opacity-85 flex items-center justify-center cursor-pointer shrink-0"
                title="Pause focus block"
              >
                <i className="ti ti-player-pause text-[10px]"></i>
              </button>
              <span className="tabular-nums font-semibold">{formatTime(seconds)}</span>
            </div>
          )}

          {/* End Session Button */}
          <button
            onClick={handleEndSession}
            disabled={isPending}
            className="text-[11px] text-[var(--text-faint)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] rounded-md py-1 px-2.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            End session
          </button>
        </div>
      </nav>

      {/* Main Two-Column Body */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        
        {/* Left Column: Reader Panel */}
        <div ref={readerContainerRef} className="flex-1 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
          
          {/* Document Content - Infinite Scroll List */}
          <div className="max-w-[640px] w-full mx-auto flex flex-col text-left gap-12 pb-16">
            {documentData.pages.map((page) => (
              <div
                key={page.pageNumber}
                data-page={page.pageNumber}
                className="page-section flex flex-col pt-4 border-b border-[var(--border)] last:border-0 pb-12 last:pb-4"
              >
                <span className="text-[11px] text-[var(--text-faint)] uppercase tracking-[0.05em] mb-4 block">
                  Page {page.pageNumber} of {documentData.pageCount}
                </span>
                <h2 className="text-[17px] font-medium text-[var(--text-primary)] leading-[1.4] mb-5">
                  {page.title}
                </h2>
                <div className="flex flex-col gap-4 text-[13px] text-[var(--text-secondary)] leading-[1.8]">
                  {page.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Reader Footer Progress Info */}
          <div className="max-w-[640px] w-full mx-auto border-t border-[var(--border)] pt-4 mt-4 flex items-center justify-between text-[12px] shrink-0">
            <span className="text-[var(--text-faint)]">
              {currentPage === documentData.pageCount ? "End of document" : `Reading page ${currentPage} of ${documentData.pageCount}`}
            </span>

            {/* Reading progress bar */}
            <div className="h-[2px] bg-[var(--border)] rounded-[1px] flex-1 mx-6 overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${(currentPage / documentData.pageCount) * 100}%` }}
              ></div>
            </div>

            <span className="text-[var(--text-faint)] font-numeric tabular-nums">
              {Math.round((currentPage / documentData.pageCount) * 100)}% complete
            </span>
          </div>
        </div>

        {/* Right Column: Tool Rail Panel */}
        <div 
          className={`border-l border-[var(--border)] bg-[var(--base)] flex flex-col shrink-0 select-none transition-all duration-200 overflow-y-auto ${
            isCollapsed ? "w-[48px]" : "w-[240px]"
          }`}
        >
          {isCollapsed ? (
            /* Collapsed State: Narrow Rail showing only icons */
            <div className="flex flex-col items-center py-4 gap-5 h-full">
              {/* Expand Toggle */}
              <button
                onClick={() => setIsCollapsed(false)}
                className="w-7 h-7 rounded-md hover:bg-[var(--surface)] text-[var(--text-faint)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                title="Expand sidebar"
              >
                <i className="ti ti-layout-sidebar-right-expand text-[16px]"></i>
              </button>

              <div className="w-6 border-b border-[var(--border)] my-1"></div>

              {/* Action Icons */}
              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setIsTimerOpen(true);
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isTimerPlaying 
                    ? "bg-[var(--surface-2)] text-[var(--accent)]" 
                    : "text-[var(--text-faint)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                }`}
                title="Timer widget"
              >
                <i className="ti ti-clock text-[16px]"></i>
              </button>

              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setIsMusicOpen(true);
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isMusicOpen 
                    ? "bg-[var(--surface-2)] text-[var(--accent)]" 
                    : "text-[var(--text-faint)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                }`}
                title="Music player"
              >
                <i className="ti ti-music text-[16px]"></i>
              </button>

              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setIsAiOpen(true);
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isAiOpen 
                    ? "bg-[var(--surface-2)] text-[var(--accent)]" 
                    : "text-[var(--text-faint)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                }`}
                title="AI assistant"
              >
                <i className="ti ti-sparkles text-[16px]"></i>
              </button>

              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setIsNotesOpen(true);
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isNotesOpen 
                    ? "bg-[var(--surface-2)] text-[var(--accent)]" 
                    : "text-[var(--text-faint)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                }`}
                title="Notes"
              >
                <i className="ti ti-notes text-[16px]"></i>
              </button>
            </div>
          ) : (
            /* Expanded State: Full Accoridon Panels */
            <div className="flex flex-col h-full divide-y divide-[var(--border)]">
              
              {/* Sidebar Header toggle */}
              <div className="px-3.5 py-3 flex justify-between items-center bg-[var(--base)]">
                <span className="text-[12px] font-medium text-[var(--text-primary)]">Workspace Tools</span>
                <button
                  onClick={() => setIsCollapsed(true)}
                  className="text-[var(--text-faint)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
                  title="Collapse sidebar"
                >
                  <i className="ti ti-layout-sidebar-right-collapse text-[16px]"></i>
                </button>
              </div>

              {/* Timer Section (Redesigned, Large, Pleasing) */}
              <div className="flex flex-col">
                <div
                  onClick={() => setIsTimerOpen(!isTimerOpen)}
                  className="px-3.5 py-2.5 flex justify-between items-center cursor-pointer hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-primary)]">
                    <i className="ti ti-clock text-[15px] text-[var(--text-faint)]"></i>
                    <span>Timer</span>
                  </div>
                  <i className={`ti ti-chevron-down text-[13px] text-[var(--text-faint)] transition-transform duration-150 ${
                    isTimerOpen ? "rotate-180" : ""
                  }`}></i>
                </div>

                {isTimerOpen && (
                  <div className="p-4 border-t border-[var(--border)] bg-[var(--base)] flex flex-col items-center gap-3">
                    <span className="text-[32px] font-semibold tracking-tight font-numeric tabular-nums text-[var(--text-primary)] leading-none select-none">
                      {formatTime(seconds)}
                    </span>
                    
                    <div className="flex items-center justify-center gap-3">
                      {/* Play/Pause Button */}
                      <button
                        type="button"
                        onClick={() => setIsTimerPlaying(!isTimerPlaying)}
                        className="w-9 h-9 rounded-full bg-[var(--text-primary)] text-[var(--base)] flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-95 transition-all shadow-sm"
                        title={isTimerPlaying ? "Pause" : "Start"}
                      >
                        <i className={`ti ${isTimerPlaying ? "ti-player-pause" : "ti-player-play"} text-[14px]`}></i>
                      </button>

                      {/* Reset Button - Only appears when paused */}
                      {!isTimerPlaying && (
                        <button
                          type="button"
                          onClick={handleResetTimer}
                          className="w-7 h-7 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                          title="Reset timer"
                        >
                          <i className="ti ti-rotate-clockwise text-[13px]"></i>
                        </button>
                      )}
                    </div>

                    {/* Glowing active cycle completed indicators - Only appears after end of first session */}
                    {pomodoroCycles > 0 && (
                      <div className="flex flex-col items-center gap-1.5 mt-1.5 animate-fade-in">
                        <div className="flex gap-1 justify-center">
                          {Array.from({ length: pomodoroCycles }).map((_, idx) => (
                            <div 
                              key={idx} 
                              className="w-2 h-2 rounded-full bg-[var(--success)] shadow-[0_0_8px_rgba(15,110,86,0.5)] animate-pulse"
                            ></div>
                          ))}
                        </div>
                        <span className="text-[10px] text-[var(--success)] font-medium uppercase tracking-wider flex items-center gap-1">
                          <span>✨</span>
                          <span>{pomodoroCycles} Focus Session{pomodoroCycles > 1 ? "s" : ""} Completed</span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Music Section (Redesigned with switches) */}
              <div className="flex flex-col">
                <div
                  onClick={() => setIsMusicOpen(!isMusicOpen)}
                  className="px-3.5 py-2.5 flex justify-between items-center cursor-pointer hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-primary)]">
                    <i className={`ti ${activePlayer === "spotify" ? "ti-brand-spotify" : "ti-brand-youtube"} text-[15px] text-[var(--accent)]`}></i>
                    <span>Music player</span>
                  </div>
                  <i className={`ti ti-chevron-down text-[13px] text-[var(--text-faint)] transition-transform duration-150 ${
                    isMusicOpen ? "rotate-180" : ""
                  }`}></i>
                </div>

                {isMusicOpen && (
                  <div className="p-3 border-t border-[var(--border)] bg-[var(--base)] flex flex-col gap-3">
                    
                    {/* Platform Selector Tabs */}
                    <div className="flex rounded-md border border-[var(--border)] overflow-hidden text-[10px] select-none">
                      <button
                        type="button"
                        onClick={() => setActivePlayer("youtube")}
                        className={`flex-1 py-1 font-medium transition-colors cursor-pointer ${
                          activePlayer === "youtube"
                            ? "bg-[var(--text-primary)] text-[var(--base)]"
                            : "bg-[var(--base)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        YouTube
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePlayer("spotify")}
                        className={`flex-1 py-1 font-medium transition-colors cursor-pointer ${
                          activePlayer === "spotify"
                            ? "bg-[var(--text-primary)] text-[var(--base)]"
                            : "bg-[var(--base)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        Spotify
                      </button>
                    </div>

                    {/* Active Embed Player */}
                    {activePlayer === "spotify" ? (
                      <iframe
                        src="https://open.spotify.com/embed/playlist/37i9dQZF1DX8UebgpwzsRz?utm_source=generator&theme=0"
                        width="100%"
                        height="80"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="rounded-md border-0 bg-transparent shrink-0"
                      ></iframe>
                    ) : (
                      <iframe
                        src="https://www.youtube.com/embed/jfKfPfyJRdk?controls=1&showinfo=0&rel=0"
                        width="100%"
                        height="80"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        loading="lazy"
                        className="rounded-md border-0 bg-transparent shrink-0"
                      ></iframe>
                    )}
                  </div>
                )}
              </div>

              {/* AI Assistant Section */}
              <div className="flex flex-col">
                <div
                  onClick={() => setIsAiOpen(!isAiOpen)}
                  className="px-3.5 py-2.5 flex justify-between items-center cursor-pointer hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-primary)]">
                    <i className="ti ti-sparkles text-[15px] text-[var(--accent)]"></i>
                    <span>AI assistant</span>
                  </div>
                  <i className={`ti ti-chevron-down text-[13px] text-[var(--text-faint)] transition-transform duration-150 ${
                    isAiOpen ? "rotate-180" : ""
                  }`}></i>
                </div>

                {isAiOpen && (
                  <div className="p-3 flex flex-col gap-3.5 border-t border-[var(--border)] bg-[var(--base)]">
                    {/* Launcher Mode Tabs */}
                    <div className="grid grid-cols-3 gap-1 text-[10px]">
                      <Link
                        href={`/study/feynman?docId=${documentData.id}`}
                        className="border border-[var(--border)] py-1.5 rounded-[6px] text-center hover:bg-[var(--surface)] text-[var(--text-secondary)] font-medium"
                      >
                        Feynman
                      </Link>
                      <Link
                        href={`/study/test?docId=${documentData.id}`}
                        className="border border-[var(--border)] py-1.5 rounded-[6px] text-center hover:bg-[var(--surface)] text-[var(--text-secondary)] font-medium"
                      >
                        Test
                      </Link>
                      <button
                        onClick={() => setAiMode("ask")}
                        className={`border py-1.5 rounded-[6px] text-center font-medium cursor-pointer ${
                          aiMode === "ask"
                            ? "bg-[var(--text-primary)] border-[var(--text-primary)] text-[var(--base)]"
                            : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        Ask
                      </button>
                    </div>

                    {/* AI Chat History */}
                    <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1 text-[11.5px] leading-[1.5]">
                      {chatMessages.map((msg, index) => (
                        <div
                          key={index}
                          className={`p-2 rounded-lg text-left ${
                            msg.sender === "user"
                              ? "bg-[var(--surface)] text-[var(--text-secondary)] self-end max-w-[85%]"
                              : "bg-[var(--text-primary)] dark:bg-[var(--surface-2)] text-[var(--base)] dark:text-[var(--text-primary)] self-start max-w-[85%]"
                          }`}
                        >
                          {msg.text}
                        </div>
                      ))}
                    </div>

                    {/* Input Prompt Box */}
                    <form onSubmit={handleAiSubmit} className="flex flex-col gap-1.5">
                      <textarea
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="Ask about this page…"
                        rows={2}
                        className="w-full text-[12px] px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] resize-none"
                      />
                      <button
                        type="submit"
                        className="bg-[var(--text-primary)] text-[var(--base)] text-[10px] font-medium py-1 px-2.5 rounded-md hover:opacity-90 active:opacity-95 self-end cursor-pointer"
                      >
                        Submit
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* Notes Section */}
              <div className="flex flex-col">
                <div
                  onClick={() => setIsNotesOpen(!isNotesOpen)}
                  className="px-3.5 py-2.5 flex justify-between items-center cursor-pointer hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-primary)]">
                    <i className="ti ti-notes text-[15px] text-[var(--text-faint)]"></i>
                    <span>Notes</span>
                  </div>
                  <i className={`ti ti-chevron-down text-[13px] text-[var(--text-faint)] transition-transform duration-150 ${
                    isNotesOpen ? "rotate-180" : ""
                  }`}></i>
                </div>

                {isNotesOpen && (
                  <div className="p-3 flex flex-col gap-3 border-t border-[var(--border)] bg-[var(--base)]">
                    
                    {/* Notes List */}
                    <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1">
                      {notes.length === 0 ? (
                        <p className="text-[11px] text-[var(--text-faint)] italic text-left">
                          No notes taken on this document yet.
                        </p>
                      ) : (
                        notes.map((note) => (
                          <div
                            key={note.id}
                            className="bg-[var(--surface)] rounded-md p-2 text-left text-[11px]"
                          >
                            <p className="text-[var(--text-secondary)] leading-[1.5] whitespace-pre-wrap">
                              {note.content}
                            </p>
                            <span className="text-[9px] text-[var(--text-faint)] block mt-1.5">
                              {formatRelativeTime(note.createdAt)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Inline Add Note Controls */}
                    {isAddingNote ? (
                      <form onSubmit={handleAddNote} className="flex flex-col gap-2">
                        <textarea
                          value={newNoteContent}
                          onChange={(e) => setNewNoteContent(e.target.value)}
                          placeholder="Write your notes..."
                          rows={3}
                          disabled={isPending}
                          className="w-full text-[12px] px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] resize-none"
                          autoFocus
                        />
                        <div className="flex justify-end gap-1.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingNote(false);
                              setNewNoteContent("");
                            }}
                            disabled={isPending}
                            className="px-2 py-1 text-[var(--text-muted)] cursor-pointer hover:text-[var(--text-primary)]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isPending}
                            className="bg-[var(--text-primary)] text-[var(--base)] font-medium px-3 py-1 rounded-md hover:opacity-90 active:opacity-95 cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setIsAddingNote(true)}
                        className="border border-dashed border-[var(--border-strong)] rounded-md py-1.5 text-[11px] text-[var(--text-faint)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      >
                        Add note
                      </button>
                    )}
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}

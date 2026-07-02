import React from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { getDashboardData } from "@/app/actions/dashboard";

export default async function DashboardPage() {
  const data = await getDashboardData();

  // Get current time of day for greeting
  const hour = new Date().getHours();
  let timeGreeting = "Good evening";
  if (hour < 12) {
    timeGreeting = "Good morning";
  } else if (hour < 17) {
    timeGreeting = "Good afternoon";
  }

  const { stats, resumeDoc, subjectProgress, conceptsToRevisit } = data;

  // Determine if user is new (has no mastery record or sessions)
  const isNewUser = stats.averageMastery === null && stats.sessionsThisWeekCount === 0;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 select-none animate-fade-in">
        
        {/* Row 1: Welcome Card + Metrics Grid */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch">
          
          {/* Welcome Card (flex: 1.4) */}
          <div className="flex-[1.4] bg-[var(--surface)] rounded-[10px] p-4 flex flex-col justify-between min-h-[140px]">
            <div>
              <h2 className="text-[16px] font-medium leading-[1.4] text-[var(--text-primary)]">
                {timeGreeting}, {data.userName}
              </h2>
              {resumeDoc ? (
                <p className="text-[12px] text-[var(--text-secondary)] leading-[1.5] max-w-[300px] mt-2">
                  Ready to continue studying? Pick up where you left off on <span className="font-medium text-[var(--text-primary)]">{resumeDoc.subjectName}</span>.
                </p>
              ) : (
                <p className="text-[12px] text-[var(--text-secondary)] leading-[1.5] max-w-[300px] mt-2">
                  Get started by uploading your first document or creating a subject to organize your studying.
                </p>
              )}
            </div>

            <div className="mt-4">
              {resumeDoc ? (
                <Link
                  href={`/study/${resumeDoc.id}`}
                  className="text-[12px] font-medium text-[var(--accent)] hover:opacity-80 active:opacity-90 inline-flex items-center gap-1 transition-opacity"
                >
                  <span>Resume studying</span>
                  <i className="ti ti-arrow-right text-[13px]"></i>
                </Link>
              ) : (
                <Link
                  href="/subjects"
                  className="text-[12px] font-medium text-[var(--accent)] hover:opacity-80 active:opacity-90 inline-flex items-center gap-1 transition-opacity"
                >
                  <span>Go to Subjects</span>
                  <i className="ti ti-arrow-right text-[13px]"></i>
                </Link>
              )}
            </div>
          </div>

          {/* Metrics Column (flex: 1) */}
          <div className="flex-1 grid grid-cols-2 gap-2.5">
            {/* Stat: Overall Mastery */}
            <div 
              className={`bg-[var(--surface)] rounded-[10px] p-3 flex flex-col justify-between ${
                stats.averageMastery === null ? "opacity-50" : ""
              }`}
            >
              <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                Mastery Score
              </span>
              <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
                {stats.averageMastery !== null ? `${stats.averageMastery}%` : "—"}
              </span>
            </div>

            {/* Stat: Active Subjects */}
            <div 
              className={`bg-[var(--surface)] rounded-[10px] p-3 flex flex-col justify-between ${
                stats.subjectsCount === 0 ? "opacity-50" : ""
              }`}
            >
              <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                Active Subjects
              </span>
              <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
                {stats.subjectsCount > 0 ? stats.subjectsCount : "—"}
              </span>
            </div>

            {/* Stat: Sessions This Week */}
            <div 
              className={`bg-[var(--surface)] rounded-[10px] p-3 flex flex-col justify-between ${
                stats.sessionsThisWeekCount === 0 ? "opacity-50" : ""
              }`}
            >
              <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                Sessions This Week
              </span>
              <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
                {stats.sessionsThisWeekCount > 0 ? stats.sessionsThisWeekCount : "—"}
              </span>
            </div>

            {/* Stat: Concepts Due */}
            <div 
              className={`bg-[var(--surface)] rounded-[10px] p-3 flex flex-col justify-between ${
                stats.conceptsDueCount === 0 ? "opacity-50" : ""
              }`}
            >
              <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                Concepts Due
              </span>
              <span className={`text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums ${
                stats.conceptsDueCount > 0 ? "text-[var(--accent)]" : ""
              }`}>
                {stats.conceptsDueCount > 0 ? stats.conceptsDueCount : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Row 2: Progress by Subject + Concepts to Revisit (or Empty State) */}
        {isNewUser ? (
          /* Empty State for New Users */
          <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-refresh text-[20px]"></i>
            </div>
            <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
              No sessions yet
            </h3>
            <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6] mb-4">
              Complete your first reading, Feynman, or testing session to view study statistics and concepts due for review.
            </p>
            <Link 
              href="/subjects"
              className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity"
            >
              Start studying
            </Link>
          </div>
        ) : (
          /* Main Progress Data Panels */
          <div className="flex flex-col md:flex-row gap-3 items-stretch">
            
            {/* Progress by Subject Card (flex: 1) */}
            <div className="flex-1 bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4">
              <h3 className="text-[12px] font-medium text-[var(--text-primary)]">
                Progress by subject
              </h3>
              
              <div className="flex flex-col gap-3.5">
                {subjectProgress.length > 0 ? (
                  subjectProgress.map((subj) => (
                    <div key={subj.id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[11px] font-medium">
                        <span className="text-[var(--text-primary)]">{subj.name}</span>
                        <span className="text-[var(--text-muted)] font-numeric tabular-nums">{subj.progress}%</span>
                      </div>
                      <div className="h-[3px] bg-[var(--border)] rounded-[1.5px] overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] transition-all duration-300"
                          style={{ width: `${subj.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] text-[var(--text-muted)] italic">No active subjects yet.</p>
                )}
              </div>
            </div>

            {/* Concepts to Revisit Card (flex: 1) */}
            <div className="flex-1 bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4">
              <h3 className="text-[12px] font-medium text-[var(--text-primary)]">
                Concepts to revisit
              </h3>
              
              <div className="flex flex-col gap-3">
                {conceptsToRevisit.length > 0 ? (
                  conceptsToRevisit.map((concept) => (
                    <div key={concept.id} className="flex items-center justify-between text-[12px]">
                      <div className="flex items-center gap-2">
                        {/* Status Dot */}
                        <div 
                          className={`w-2.5 h-2.5 rounded-full ${
                            concept.statusTag === "overdue"
                              ? "bg-[var(--danger)]"
                              : concept.statusTag === "recently_mastered"
                              ? "bg-[var(--success)]"
                              : "bg-[var(--accent)]"
                          }`}
                        ></div>
                        <span className="font-medium text-[var(--text-primary)]">
                          {concept.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {concept.subjectName}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] text-[var(--text-muted)] italic">
                    No concepts due for review. Take a quick test to review your learning.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}

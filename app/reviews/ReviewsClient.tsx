"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { getReviewsData, ReviewConcept, RecentResult } from "@/app/actions/reviews";

interface SubjectItem {
  id: string;
  name: string;
}

interface ReviewsClientProps {
  initialSubjects: SubjectItem[];
  initialDueConcepts: ReviewConcept[];
  initialRecentResults: RecentResult[];
}

export default function ReviewsClient({
  initialSubjects,
  initialDueConcepts,
  initialRecentResults,
}: ReviewsClientProps) {
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [dueConcepts, setDueConcepts] = useState<ReviewConcept[]>(initialDueConcepts);
  const [recentResults, setRecentResults] = useState<RecentResult[]>(initialRecentResults);
  const [isPending, startTransition] = useTransition();

  // Handle subject filter change
  const handleSubjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedSubject(value);

    startTransition(async () => {
      try {
        const res = await getReviewsData(value);
        if (res.success) {
          setDueConcepts(res.dueConcepts || []);
          setRecentResults(res.recentResults || []);
        }
      } catch (err) {
        console.error(err);
      }
    });
  };

  // Result badge styling mapper
  const badgeStyles: Record<string, { bg: string; text: string; label: string; icon: string; iconColor: string }> = {
    strong: { bg: "#EDFAF5", text: "#0F6E56", label: "Strong", icon: "ti-check", iconColor: "text-[var(--success)]" },
    partial: { bg: "#FEF6E7", text: "#C4940A", label: "Partial", icon: "ti-circle-half-2", iconColor: "text-[var(--warning)]" },
    weak: { bg: "#FDECEA", text: "#D85A30", label: "Weak", icon: "ti-x", iconColor: "text-[var(--danger)]" },
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-8 select-none">
        
        {/* Page Header */}
        <div className="flex justify-between items-center h-[32px]">
          <h1 className="text-[16px] font-medium text-[var(--text-primary)]">
            Reviews & testing
          </h1>
          
          <select
            value={selectedSubject}
            onChange={handleSubjectChange}
            disabled={isPending}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] text-[13px] outline-none focus:border-[var(--text-primary)] cursor-pointer"
          >
            <option value="all">All subjects</option>
            {initialSubjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>
        </div>

        {/* Session Launchers Column */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          
          {/* Feynman Session Card (Primary, Dark BG) */}
          <Link
            href="/study/feynman"
            className="bg-[var(--text-primary)] dark:bg-[#181816] text-[var(--base)] rounded-xl p-4 flex flex-col justify-between gap-4 cursor-pointer hover:opacity-95 active:opacity-90 transition-opacity min-h-[140px] text-left"
          >
            <div className="flex items-start gap-4">
              <div className="w-[36px] h-[36px] rounded-full bg-[var(--accent)] flex items-center justify-center shrink-0">
                <i className="ti ti-bulb text-[18px] text-[var(--base)]"></i>
              </div>
              <div>
                <h3 className="text-[14px] font-medium text-[var(--base)]">
                  Feynman session
                </h3>
                <p className="text-[12px] text-[var(--text-faint)] leading-[1.6] mt-1.5 max-w-[400px]">
                  Explain concepts in your own words. The AI evaluates what you got right and what was missing to test your understanding.
                </p>
              </div>
            </div>
            <span className="text-[12px] font-medium text-[var(--accent)] text-right self-end">
              Start session →
            </span>
          </Link>

          {/* Quick Test Card (Secondary, Light BG) */}
          <Link
            href="/study/test"
            className="bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] rounded-xl p-4 flex flex-col justify-between gap-4 cursor-pointer hover:bg-[var(--surface-hover)] transition-colors min-h-[140px] text-left"
          >
            <div className="flex items-start gap-4">
              <div className="w-[36px] h-[36px] rounded-full bg-[var(--base)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
                <i className="ti ti-writing text-[18px]"></i>
              </div>
              <div>
                <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                  Quick test
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)] leading-[1.6] mt-1.5 max-w-[400px]">
                  Take a fast quiz consisting of multiple-choice, short-answer, and fill-in-the-blank questions to refresh your memory.
                </p>
              </div>
            </div>
            <span className="text-[12px] font-medium text-[var(--accent)] text-right self-end">
              Start test →
            </span>
          </Link>

        </div>

        {/* Due for Review Section */}
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center h-[24px]">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--text-primary)]">
                Due for review
              </span>
              <span className="bg-[var(--surface)] text-[var(--accent)] text-[10px] font-medium px-2 py-0.5 rounded-full font-numeric tabular-nums shrink-0">
                {dueConcepts.length}
              </span>
            </div>

            {dueConcepts.length > 0 && (
              <Link
                href="/study/feynman?all=true"
                className="text-[12px] font-medium text-[var(--accent)] hover:opacity-80 transition-opacity"
              >
                Review all →
              </Link>
            )}
          </div>

          {dueConcepts.length === 0 ? (
            /* Empty State for Reviews */
            <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center">
              <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
                <i className="ti ti-clock text-[20px]"></i>
              </div>
              <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
                Nothing due for review
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6]">
                Concepts will appear here as they decay based on spaced repetition review intervals.
              </p>
            </div>
          ) : (
            /* Due Concepts List */
            <div className="flex flex-col gap-1.5">
              {dueConcepts.map((concept) => {
                const isOverdue = concept.statusTag === "overdue";
                return (
                  <div
                    key={concept.id}
                    className="bg-[var(--surface)] rounded-lg p-3 flex items-center justify-between gap-4 text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-8 h-8 rounded-full bg-[var(--base)] flex items-center justify-center shrink-0 ${
                        isOverdue ? "text-[var(--danger)]" : "text-[var(--accent)]"
                      }`}>
                        <i className={`ti ${isOverdue ? "ti-alert-circle" : "ti-clock"} text-[16px]`}></i>
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {concept.name}
                        </h4>
                        <p className="text-[11px] text-[var(--text-faint)] mt-0.5">
                          {concept.subjectName} · {
                            isOverdue 
                              ? `overdue by ${concept.dueDaysAgo} day${concept.dueDaysAgo > 1 ? "s" : ""}` 
                              : "due today"
                          }
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/study/feynman?conceptId=${concept.conceptId}`}
                      className="bg-[var(--base)] text-[var(--text-primary)] border border-[var(--border)] text-[11px] font-medium py-1 px-2.5 rounded-md hover:bg-[var(--surface-hover)] transition-colors shrink-0 text-center"
                    >
                      Review
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Results Section */}
        <div className="flex flex-col gap-3">
          <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
            Recent results
          </span>

          {recentResults.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)] italic pl-1">
              No recent test results recorded.
            </p>
          ) : (
            <div className="flex flex-col">
              {recentResults.map((result) => {
                const badge = badgeStyles[result.result] || badgeStyles.weak;
                return (
                  <div
                    key={result.id}
                    className="flex items-center justify-between py-2.5 border-b border-[var(--border)] text-[12px] last:border-b-0"
                  >
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <i className={`ti ${badge.icon} ${badge.iconColor} text-[15px] shrink-0`}></i>
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {result.conceptName}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 ml-4">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {result.sessionType === "feynman" ? "Feynman" : "Test"} · {result.subjectName}
                      </span>
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: badge.bg, color: badge.text }}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}

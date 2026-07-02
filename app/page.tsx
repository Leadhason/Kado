import React from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function LandingPage() {
  const { userId } = await auth();

  // Redirect returning authenticated users to the dashboard
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)] select-none">
      
      {/* Landing Navbar */}
      <header className="h-[52px] border-b border-[var(--border)] bg-[var(--base)] px-6 flex items-center justify-between text-[13px] shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[15px] tracking-wide">Kado</span>
        </div>
        
        <div className="flex items-center gap-4">
          <Link 
            href="/sign-in" 
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors font-medium cursor-pointer"
          >
            Sign in
          </Link>
          <Link 
            href="/sign-up" 
            className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-1.5 px-3 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer"
          >
            Get started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 max-w-[800px] w-full mx-auto px-6 py-12 md:py-20 flex flex-col items-center justify-center text-center gap-6 animate-fade-in">
        
        {/* Animated Feature Badge */}
        <div className="inline-flex items-center gap-1.5 bg-[var(--surface)] border border-[var(--border)] rounded-full px-3 py-1 text-[11px] text-[var(--accent)] font-medium select-none">
          <i className="ti ti-sparkles text-[12px]"></i>
          <span>AI-Powered Active Recall Workspace</span>
        </div>

        {/* Hero Headline */}
        <h1 className="text-[32px] md:text-[44px] font-semibold tracking-tight leading-[1.15] text-[var(--text-primary)] max-w-[620px]">
          Consolidate your learning. <br />
          <span className="bg-gradient-to-r from-[var(--accent)] to-[#854F0B] bg-clip-text text-transparent">
            Master your subjects.
          </span>
        </h1>

        {/* Hero Paragraph */}
        <p className="text-[14px] md:text-[15px] text-[var(--text-secondary)] leading-[1.7] max-w-[500px]">
          Kado unites textbooks, lecture slides, and notes in a single distraction-free focus workspace with automated Feynman active recall drills, spaced repetition testing, and detailed mastery analytics.
        </p>

        {/* Main CTA */}
        <div className="flex items-center gap-3 mt-2">
          <Link 
            href="/sign-up" 
            className="bg-[var(--text-primary)] text-[var(--base)] text-[13px] font-medium py-2.5 px-6 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer shadow-sm"
          >
            Create free account
          </Link>
          <Link 
            href="/sign-in" 
            className="border border-[var(--border)] text-[var(--text-primary)] text-[13px] font-medium py-2.5 px-6 rounded-lg hover:bg-[var(--surface)] transition-colors cursor-pointer"
          >
            Sign in
          </Link>
        </div>

        {/* Features Grid Headline */}
        <div className="w-full border-t border-[var(--border)] pt-12 mt-10 text-left">
          <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.08em] block mb-6">
            Core capabilities
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Feature 1 */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4.5 flex flex-col gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--base)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)]">
                <i className="ti ti-file-text text-[16px]"></i>
              </div>
              <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                Interactive Document Reader
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] leading-[1.6]">
                Read textbooks and slides with infinite scroll, take inline notes, and stream lofi study audio in a single window.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4.5 flex flex-col gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--base)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)]">
                <i className="ti ti-bulb text-[16px]"></i>
              </div>
              <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                Feynman Active Recall
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] leading-[1.6]">
                Explain concepts in your own words. The grading engine evaluates details, highlights gaps, and schedules retries.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4.5 flex flex-col gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--base)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)]">
                <i className="ti ti-chart-bar text-[16px]"></i>
              </div>
              <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                Mastery Analytics
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] leading-[1.6]">
                Track concept decay, weekly study duration, consecutive day streaks, and subject progress bars.
              </p>
            </div>
          </div>
        </div>

      </section>

      {/* Simple Footer */}
      <footer className="h-[48px] border-t border-[var(--border)] px-6 flex items-center justify-between text-[11px] text-[var(--text-faint)] shrink-0">
        <span>© {new Date().getFullYear()} Kado Inc. All rights reserved.</span>
        <span>Made for focused learners</span>
      </footer>

    </div>
  );
}

"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/Navbar";
import { createNewSubject } from "@/app/actions/subject";

interface SubjectItem {
  id: string;
  name: string;
  docCount: number;
  lastStudiedAt: Date | string | null;
  progress: number;
}

interface ContinueSubject {
  id: string;
  name: string;
  totalDocs: number;
  readDocs: number;
  lastStudiedAt: Date | string | null;
}

interface SubjectsClientProps {
  initialSubjects: SubjectItem[];
  initialContinueSubject: ContinueSubject | null;
}

// Relative time formatting helper
function formatRelativeTime(dateInput: Date | string | null) {
  if (!dateInput) return "never studied";
  const date = new Date(dateInput);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  }
  
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  }
  
  const diffMins = Math.floor(diffTime / (1000 * 60));
  if (diffMins > 0) {
    return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  }
  
  return "just now";
}

export default function SubjectsClient({
  initialSubjects,
  initialContinueSubject,
}: SubjectsClientProps) {
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectItem[]>(initialSubjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // Filter subjects based on query
  const filteredSubjects = subjects.filter((subj) =>
    subj.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle New Subject submission
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) {
      setError("Subject name is required.");
      return;
    }

    setError("");
    
    startTransition(async () => {
      try {
        const res = await createNewSubject(newSubjectName);
        if (res.success && res.subjectId) {
          // Instantly add to client state to be responsive
          const newSubj: SubjectItem = {
            id: res.subjectId,
            name: newSubjectName.trim(),
            docCount: 0,
            lastStudiedAt: new Date(),
            progress: 0,
          };
          setSubjects((prev) => [newSubj, ...prev]);
          setNewSubjectName("");
          setIsModalOpen(false);
          router.refresh();
        } else {
          setError(res.error || "Failed to create subject.");
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred.");
      }
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 select-none">
        
        {/* Page Header */}
        <div className="flex justify-between items-center h-[32px]">
          <h1 className="text-[16px] font-medium text-[var(--text-primary)]">
            Subjects
          </h1>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-1.5 px-3 rounded-lg flex items-center gap-1 hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer h-full"
          >
            <i className="ti ti-plus text-[13px]"></i>
            <span>New subject</span>
          </button>
        </div>

        {/* Continue Studying Highlight Card */}
        {initialContinueSubject && (
          <div className="border-2 border-[var(--accent)] rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-[11px] font-medium text-[var(--accent)] uppercase tracking-[0.08em] block mb-1">
                Continue studying
              </span>
              <h2 className="text-[16px] font-medium text-[var(--text-primary)]">
                {initialContinueSubject.name}
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)] mt-1.5">
                {initialContinueSubject.readDocs} of {initialContinueSubject.totalDocs} documents read · studied {formatRelativeTime(initialContinueSubject.lastStudiedAt)}
              </p>
            </div>
            
            <Link
              href={`/subjects/${initialContinueSubject.id}`}
              className="bg-[var(--base)] text-[var(--text-primary)] border border-[var(--border)] text-[12px] font-medium py-2 px-4 rounded-lg hover:bg-[var(--surface)] transition-colors inline-block text-center cursor-pointer"
            >
              Resume studying
            </Link>
          </div>
        )}

        {/* Search Bar */}
        <div className="w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects…"
            className="w-full text-[13px] px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] transition-colors"
          />
        </div>

        {/* Subjects Grid or Empty State */}
        {subjects.length === 0 ? (
          /* Empty State */
          <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-books text-[20px]"></i>
            </div>
            <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
              No subjects yet
            </h3>
            <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6] mb-4">
              Add your first subject areas (e.g. History or Computer Networks) to begin tracking your mastery and organizing files.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer"
            >
              Add subject
            </button>
          </div>
        ) : (
          /* Subject Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredSubjects.map((subj) => (
              <Link
                key={subj.id}
                href={`/subjects/${subj.id}`}
                className="bg-[var(--surface)] rounded-[10px] p-4.5 flex flex-col justify-between hover:bg-[var(--surface-hover)] transition-[background] duration-100 cursor-pointer min-h-[120px]"
              >
                <div>
                  <div className="w-8 h-8 rounded-full bg-[var(--base)] flex items-center justify-center text-[var(--accent)] mb-3">
                    <i className="ti ti-book-2 text-[15px]"></i>
                  </div>
                  <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                    {subj.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-faint)] mt-1">
                    {subj.docCount} document{subj.docCount !== 1 ? "s" : ""} · studied {formatRelativeTime(subj.lastStudiedAt)}
                  </p>
                </div>

                <div className="h-[2px] bg-[var(--border)] rounded-[1px] overflow-hidden mt-4">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${subj.progress}%` }}
                  ></div>
                </div>
              </Link>
            ))}

            {/* Dashed Add Affordance */}
            <div
              onClick={() => setIsModalOpen(true)}
              className="border border-dashed border-[var(--border-strong)] bg-transparent hover:bg-[var(--surface)] transition-[background] duration-100 rounded-[10px] p-4.5 flex flex-col items-center justify-center cursor-pointer min-h-[120px]"
            >
              <i className="ti ti-plus text-[18px] text-[var(--text-faint)] mb-1"></i>
              <span className="text-[12px] text-[var(--text-faint)] font-medium">
                New subject
              </span>
            </div>
          </div>
        )}

      </main>

      {/* Creation Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="bg-[var(--base)] border border-[var(--border)] rounded-xl p-5 w-full max-w-[340px] flex flex-col gap-4 select-none">
            <div>
              <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                Create new subject
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Enter the name of your new study topic.
              </p>
            </div>

            <form onSubmit={handleCreateSubject} className="flex flex-col gap-3">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="e.g. Chemistry"
                disabled={isPending}
                className="w-full text-[13px] px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] transition-colors"
                autoFocus
              />

              {error && (
                <p className="text-[11px] text-[var(--danger)] leading-normal">
                  {error}
                </p>
              )}

              <div className="flex gap-2 justify-end mt-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setError("");
                    setNewSubjectName("");
                  }}
                  disabled={isPending}
                  className="px-3 py-1.5 text-[var(--text-muted)] cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-[var(--text-primary)] text-[var(--base)] font-medium px-4.5 py-1.5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer flex items-center justify-center min-w-[70px]"
                >
                  {isPending ? (
                    <i className="ti ti-loader-2 animate-spin text-[14px]"></i>
                  ) : (
                    "Create"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

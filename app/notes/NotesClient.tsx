"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/Navbar";
import { createNewNote, deleteNote, getNotesData, NoteItem, DocumentSelectOption } from "@/app/actions/note";

interface SubjectItem {
  id: string;
  name: string;
}

interface NotesClientProps {
  initialSubjects: SubjectItem[];
  initialNotes: NoteItem[];
  initialDocumentOptions: DocumentSelectOption[];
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
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  }
  
  const diffMins = Math.floor(diffTime / (1000 * 60));
  if (diffMins > 0) {
    return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;
  }
  
  return "just now";
}

export default function NotesClient({
  initialSubjects,
  initialNotes,
  initialDocumentOptions,
}: NotesClientProps) {
  const router = useRouter();
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("all");
  
  // Modal states
  const [isNewNoteOpen, setIsNewNoteOpen] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [selectedDocId, setSelectedDocId] = useState("");
  const [error, setError] = useState("");
  
  // Deletion modal states
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Color mapping configurations per subject (muted, never saturated)
  const subjectColors = [
    { bg: "#FAEEDA", text: "#854F0B" }, // warm amber
    { bg: "#EAF3DE", text: "#3B6D11" }, // green
    { bg: "#EEEDFE", text: "#3C3489" }, // indigo
    { bg: "#FDE8E4", text: "#8B2A1A" }, // clay
    { bg: "#FCE8F3", text: "#99154E" }, // rose
    { bg: "#E3FAF5", text: "#0A7E64" }, // teal
  ];

  const getSubjectColor = (subjectId: string) => {
    const idx = initialSubjects.findIndex((s) => s.id === subjectId);
    if (idx === -1) return { bg: "#EDEBE5", text: "#1A1917" };
    return subjectColors[idx % subjectColors.length];
  };

  // Filter notes on search change or transition subject change
  const handleSubjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedSubject(value);
    
    startTransition(async () => {
      try {
        const res = await getNotesData(value);
        if (res.success) {
          setNotes(res.notes || []);
        }
      } catch (err) {
        console.error(err);
      }
    });
  };

  const filteredNotes = notes.filter((note) =>
    note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // New Note triggers
  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocId) {
      setError("Please select a document reference.");
      return;
    }
    if (!noteContent.trim()) {
      setError("Note content cannot be empty.");
      return;
    }

    setError("");
    startTransition(async () => {
      try {
        const res = await createNewNote(selectedDocId, noteContent);
        if (res.success && res.noteId) {
          const docOption = initialDocumentOptions.find((d) => d.id === selectedDocId);
          const subjItem = initialSubjects.find((s) => s.name === docOption?.subjectName);

          const newNote: NoteItem = {
            id: res.noteId,
            content: noteContent.trim(),
            createdAt: new Date(),
            documentId: selectedDocId,
            documentTitle: docOption?.title || "Document",
            subjectId: subjItem?.id || "subject_id",
            subjectName: docOption?.subjectName || "Subject",
          };

          setNotes((prev) => [newNote, ...prev]);
          setNoteContent("");
          setSelectedDocId("");
          setIsNewNoteOpen(false);
          router.refresh();
        } else {
          setError(res.error || "Failed to save note.");
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred.");
      }
    });
  };

  // Deletion triggers
  const triggerDeleteNote = (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation();
    setNoteToDelete(noteId);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!noteToDelete) return;

    startTransition(async () => {
      try {
        const res = await deleteNote(noteToDelete);
        if (res.success) {
          setNotes((prev) => prev.filter((n) => n.id !== noteToDelete));
          setIsDeleteOpen(false);
          setNoteToDelete(null);
          router.refresh();
        } else {
          alert(res.error || "Failed to delete note.");
        }
      } catch (err) {
        console.error(err);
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
            Notes
          </h1>
          <button
            onClick={() => {
              if (initialDocumentOptions.length === 0) {
                alert("Upload a document first to attach notes to it.");
                return;
              }
              setIsNewNoteOpen(true);
            }}
            className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-1.5 px-3 rounded-lg flex items-center gap-1 hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer h-full"
          >
            <i className="ti ti-plus text-[13px]"></i>
            <span>New note</span>
          </button>
        </div>

        {/* Search & Filter Row */}
        <div className="flex gap-2 items-center text-[13px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes…"
            className="flex-1 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] transition-colors"
          />

          <select
            value={selectedSubject}
            onChange={handleSubjectChange}
            disabled={isPending}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] cursor-pointer"
          >
            <option value="all">All subjects</option>
            {initialSubjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>
        </div>

        {/* Notes list */}
        {filteredNotes.length === 0 ? (
          /* Empty State */
          <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-notes text-[20px]"></i>
            </div>
            <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
              No notes yet
            </h3>
            <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6]">
              Take notes on pages while reading documents in-app. Notes will appear consolidated here.
            </p>
          </div>
        ) : (
          /* Note Card List */
          <div className="flex flex-col gap-2">
            {filteredNotes.map((note) => {
              const color = getSubjectColor(note.subjectId);
              return (
                <div
                  key={note.id}
                  className="bg-[var(--surface)] hover:bg-[var(--surface-hover)] rounded-xl p-3.5 transition-[background] duration-100 flex flex-col gap-2.5 text-left relative group"
                >
                  {/* Card Header (Subject Tag + Time + Delete Button) */}
                  <div className="flex justify-between items-center">
                    <span
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full select-none"
                      style={{ backgroundColor: color.bg, color: color.text }}
                    >
                      {note.subjectName}
                    </span>
                    
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[var(--text-faint)] font-numeric tabular-nums">
                        {formatRelativeTime(note.createdAt)}
                      </span>
                      
                      <button
                        onClick={(e) => triggerDeleteNote(e, note.id)}
                        className="text-[var(--text-faint)] hover:text-[var(--danger)] cursor-pointer p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete note"
                      >
                        <i className="ti ti-x text-[13px]"></i>
                      </button>
                    </div>
                  </div>

                  {/* Note Content */}
                  <p className="text-[13px] text-[var(--text-secondary)] leading-[1.6] whitespace-pre-wrap">
                    {note.content}
                  </p>

                  {/* Note Footer Reference */}
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-faint)]">
                    <i className="ti ti-file-text text-[13px]"></i>
                    <span className="truncate max-w-[240px]">
                      {note.documentTitle}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>

      {/* New Note Modal Overlay */}
      {isNewNoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="bg-[var(--base)] border border-[var(--border)] rounded-xl p-5 w-full max-w-[360px] flex flex-col gap-4 select-none">
            <div>
              <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                Create new note
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Attach a note directly to a study document.
              </p>
            </div>

            <form onSubmit={handleCreateNote} className="flex flex-col gap-3">
              {/* Document Select */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  Document Reference
                </label>
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  disabled={isPending}
                  className="w-full text-[13px] px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] cursor-pointer"
                >
                  <option value="">Select a document...</option>
                  {initialDocumentOptions.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.subjectName} — {doc.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Note Content Textarea */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  Content
                </label>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Type your notes here..."
                  disabled={isPending}
                  rows={4}
                  className="w-full text-[13px] px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] resize-none transition-colors"
                />
              </div>

              {error && (
                <p className="text-[11px] text-[var(--danger)] leading-normal">
                  {error}
                </p>
              )}

              <div className="flex gap-2 justify-end mt-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewNoteOpen(false);
                    setError("");
                    setNoteContent("");
                    setSelectedDocId("");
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

      {/* Delete Note Confirmation Modal */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="bg-[var(--base)] border border-[var(--border)] rounded-xl p-5 w-full max-w-[320px] flex flex-col gap-4 select-none">
            <div>
              <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                Delete note
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Are you sure you want to delete this note? This action cannot be undone.
              </p>
            </div>

            <div className="flex gap-2 justify-end mt-2 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteOpen(false);
                  setNoteToDelete(null);
                }}
                disabled={isPending}
                className="px-3 py-1.5 text-[var(--text-muted)] cursor-pointer hover:text-[var(--text-primary)] transition-colors"
              >
                No, cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isPending}
                className="bg-[var(--danger)] text-white font-medium px-4.5 py-1.5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer flex items-center justify-center min-w-[80px]"
              >
                {isPending ? (
                  <i className="ti ti-loader-2 animate-spin text-[14px]"></i>
                ) : (
                  "Yes, delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

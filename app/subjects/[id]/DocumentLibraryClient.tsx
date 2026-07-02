"use client";

import React, { useState, useTransition, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/Navbar";
import { uploadFirstDocument } from "@/app/actions/document";

interface DocumentItem {
  id: string;
  title: string;
  format: string; // pdf, epub, docx, pptx (lowercase)
  fileUrl: string;
  status: string; // processing, ready, failed
  pageCount: number | null;
  readingProgress: number; // 0.0 - 1.0
  lastOpened: Date | string | null;
}

interface DocumentLibraryClientProps {
  subjectId: string;
  subjectName: string;
  initialDocuments: DocumentItem[];
}

// Relative time formatting helper
function formatRelativeTime(dateInput: Date | string | null) {
  if (!dateInput) return "never opened";
  const date = new Date(dateInput);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays > 0) {
    return `opened ${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  }
  
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  if (diffHours > 0) {
    return `opened ${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  }
  
  const diffMins = Math.floor(diffTime / (1000 * 60));
  if (diffMins > 0) {
    return `opened ${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  }
  
  return "opened just now";
}

export default function DocumentLibraryClient({
  subjectId,
  subjectName,
  initialDocuments,
}: DocumentLibraryClientProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  
  // Upload modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  // Filter logic
  const filteredDocs = documents.filter((doc) => {
    // 1. Search Query
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    // 2. Format filter
    const matchesFormat = formatFilter === "all" || doc.format.toLowerCase() === formatFilter;

    // 3. Progress filter
    let matchesProgress = true;
    if (progressFilter === "not_started") {
      matchesProgress = doc.readingProgress === 0 && doc.status !== "processing";
    } else if (progressFilter === "in_progress") {
      matchesProgress = doc.readingProgress > 0 && doc.readingProgress < 1 && doc.status !== "processing";
    } else if (progressFilter === "complete") {
      matchesProgress = doc.readingProgress >= 1 && doc.status !== "processing";
    }

    return matchesSearch && matchesFormat && matchesProgress;
  });

  // Group documents by reading progress/status
  // Sections: In progress -> Not started -> Complete -> Processing
  const inProgressDocs = filteredDocs.filter(
    (doc) => doc.readingProgress > 0 && doc.readingProgress < 1 && doc.status !== "processing"
  );
  const notStartedDocs = filteredDocs.filter(
    (doc) => (doc.readingProgress === 0 || !doc.readingProgress) && doc.status !== "processing"
  );
  const completedDocs = filteredDocs.filter(
    (doc) => doc.readingProgress >= 1 && doc.status !== "processing"
  );
  const processingDocs = filteredDocs.filter((doc) => doc.status === "processing");

  // Format badge rendering config
  const formatBadges: Record<string, { bg: string; text: string; label: string; icon: string }> = {
    pdf: { bg: "#FEF6E7", text: "#C4940A", label: "PDF", icon: "ti-file-description" },
    epub: { bg: "#EDFAF5", text: "#0F6E56", label: "EPUB", icon: "ti-book" },
    pptx: { bg: "#EEF0FE", text: "#4A5CC4", label: "PPTX", icon: "ti-presentation" },
    docx: { bg: "#F0EFFF", text: "#6E5CC4", label: "DOCX", icon: "ti-file-text" },
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (selectedFile: File) => {
    setError("");
    const allowed = ["pdf", "epub", "docx", "pptx"];
    const ext = selectedFile.name.split(".").pop()?.toLowerCase();
    
    if (!ext || !allowed.includes(ext)) {
      setError("Unsupported file format. Please upload a PDF, EPUB, DOCX, or PPTX file.");
      return;
    }
    setFile(selectedFile);
  };

  // Upload trigger
  const handleUpload = async () => {
    if (!file) return;

    setError("");
    setUploadProgress(0);

    startTransition(async () => {
      try {
        // Simulated progress loader
        let progress = 0;
        const interval = setInterval(() => {
          progress += 20;
          if (progress >= 100) {
            clearInterval(interval);
            setUploadProgress(100);
          } else {
            setUploadProgress(progress);
          }
        }, 100);

        await new Promise((resolve) => setTimeout(resolve, 600));
        clearInterval(interval);

        const ext = file.name.split(".").pop() || "pdf";
        const mockUrl = `https://supabase.storage/documents/${Date.now()}_${file.name}`;
        
        const res = await uploadFirstDocument(subjectId, file.name, ext, mockUrl);
        
        if (res.success && res.documentId) {
          const newDoc: DocumentItem = {
            id: res.documentId,
            title: file.name,
            format: ext.toLowerCase(),
            fileUrl: mockUrl,
            status: "ready", // ready for client use
            pageCount: 12, // mock pages count
            readingProgress: 0,
            lastOpened: new Date(),
          };
          setDocuments((prev) => [newDoc, ...prev]);
          setFile(null);
          setIsModalOpen(false);
          router.refresh();
        } else {
          setError(res.error || "Failed to upload document.");
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred during upload.");
      }
    });
  };

  // Document list row renderer
  const renderDocRow = (doc: DocumentItem) => {
    const isProcessing = doc.status === "processing";
    const badge = formatBadges[doc.format.toLowerCase()] || {
      bg: "#EDEBE5",
      text: "#1A1917",
      label: doc.format.toUpperCase(),
      icon: "ti-file-description",
    };

    if (isProcessing) {
      return (
        <div
          key={doc.id}
          className="bg-[var(--surface)] rounded-lg p-3 flex items-center gap-3.5 opacity-55 cursor-default"
        >
          <div className="w-8 h-8 rounded-full bg-[var(--base)] flex items-center justify-center text-[var(--text-faint)]">
            <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-[13px] font-medium text-[var(--text-primary)] truncate">
              {doc.title}
            </h4>
            <p className="text-[11px] text-[var(--text-faint)] mt-0.5">
              Processing document...
            </p>
          </div>
        </div>
      );
    }

    const percentage = Math.round(doc.readingProgress * 100);
    const isComplete = percentage >= 100;

    return (
      <Link
        key={doc.id}
        href={`/study/${doc.id}`}
        className="bg-[var(--surface)] rounded-lg p-3 flex items-center justify-between hover:bg-[var(--surface-hover)] transition-[background] duration-100 cursor-pointer text-left"
      >
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[var(--base)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
            <i className={`ti ${badge.icon} text-[16px]`}></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                {doc.title}
              </h4>
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0"
                style={{ backgroundColor: badge.bg, color: badge.text }}
              >
                {badge.label}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-faint)] mt-0.5">
              {doc.pageCount ? `${doc.pageCount} pages` : "EPUB"} · {formatRelativeTime(doc.lastOpened)}
            </p>
          </div>
        </div>

        {/* Progress Bar Column */}
        <div className="flex flex-col items-end shrink-0 gap-1.5 ml-4">
          <div className="h-[2px] bg-[var(--border)] rounded-[1px] w-[72px] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isComplete ? "bg-[var(--success)]" : "bg-[var(--accent)]"
              }`}
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <span 
            className={`text-[10px] font-medium ${
              isComplete ? "text-[var(--success)]" : "text-[var(--text-faint)]"
            }`}
          >
            {isComplete ? "Done" : `${percentage}%`}
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 select-none">
        
        {/* Breadcrumb navigation */}
        <div className="flex items-center text-[12px] text-[var(--text-faint)]">
          <Link href="/subjects" className="hover:text-[var(--text-primary)] flex items-center transition-colors">
            <i className="ti ti-arrow-left text-[13px] mr-1"></i>
            <span>Subjects</span>
          </Link>
          <i className="ti ti-chevron-right text-[11px] mx-2"></i>
          <span className="text-[var(--text-primary)] font-medium">
            {subjectName}
          </span>
        </div>

        {/* Page Header */}
        <div className="flex justify-between items-center h-[32px]">
          <h1 className="text-[16px] font-medium text-[var(--text-primary)]">
            {subjectName}
          </h1>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-1.5 px-3 rounded-lg flex items-center gap-1 hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer h-full"
          >
            <i className="ti ti-upload text-[13px]"></i>
            <span>Upload document</span>
          </button>
        </div>

        {/* Search & Filter Row */}
        <div className="flex gap-2 items-center text-[13px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents…"
            className="flex-1 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] transition-colors"
          />

          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] cursor-pointer"
          >
            <option value="all">All formats</option>
            <option value="pdf">PDF</option>
            <option value="epub">EPUB</option>
            <option value="pptx">PPTX</option>
            <option value="docx">DOCX</option>
          </select>

          <select
            value={progressFilter}
            onChange={(e) => setProgressFilter(e.target.value)}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)] cursor-pointer"
          >
            <option value="all">All progress</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="complete">Complete</option>
          </select>
        </div>

        {/* Document Flat List */}
        {filteredDocs.length === 0 ? (
          /* Empty State */
          <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-file-text text-[20px]"></i>
            </div>
            <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
              No documents yet
            </h3>
            <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6] mb-4">
              Add study material (textbooks, lecture slides, notes) to read in-app and start generating mastery tests.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer"
            >
              Upload document
            </button>
          </div>
        ) : (
          /* Flat Grouped Document List */
          <div className="flex flex-col gap-6">
            
            {/* Section: In Progress */}
            {inProgressDocs.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  In progress
                </span>
                <div className="flex flex-col gap-1.5">
                  {inProgressDocs.map(renderDocRow)}
                </div>
              </div>
            )}

            {/* Section: Not Started */}
            {notStartedDocs.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  Not started
                </span>
                <div className="flex flex-col gap-1.5">
                  {notStartedDocs.map(renderDocRow)}
                </div>
              </div>
            )}

            {/* Section: Complete */}
            {completedDocs.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  Complete
                </span>
                <div className="flex flex-col gap-1.5">
                  {completedDocs.map(renderDocRow)}
                </div>
              </div>
            )}

            {/* Section: Processing */}
            {processingDocs.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
                  Processing
                </span>
                <div className="flex flex-col gap-1.5">
                  {processingDocs.map(renderDocRow)}
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* Document Upload Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="bg-[var(--base)] border border-[var(--border)] rounded-xl p-5 w-full max-w-[340px] flex flex-col gap-4 select-none">
            <div>
              <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                Upload study document
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Select a document to parse and study inside Kado.
              </p>
            </div>

            {/* Upload Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => {
                if (!file) fileInputRef.current?.click();
              }}
              className={`border-1.5 border-dashed rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                isDragOver
                  ? "border-[var(--text-primary)] bg-[var(--surface-hover)]"
                  : "border-[var(--border-strong)] bg-transparent hover:bg-[var(--surface)]"
              } ${file ? "border-solid bg-[var(--surface)]" : ""}`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.epub,.docx,.pptx"
                className="hidden"
                disabled={isPending}
              />
              
              {file ? (
                /* Visually appealing file preview card */
                (() => {
                  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
                  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
                  const formatConfigs: Record<string, { icon: string; color: string; label: string }> = {
                    pdf: { icon: "ti-file-description", color: "#FDE8E4", label: "PDF Document" },
                    epub: { icon: "ti-book", color: "#EEEDFE", label: "EPUB eBook" },
                    docx: { icon: "ti-file-text", color: "#EBF3FE", label: "Word Document" },
                    pptx: { icon: "ti-presentation", color: "#FEF6E7", label: "Slideshow" },
                  };
                  const config = formatConfigs[ext] || { icon: "ti-file", color: "#EDEBE5", label: ext.toUpperCase() };

                  return (
                    <div className="w-full flex items-center justify-between text-left select-none animate-fade-in">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div 
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-[18px] shrink-0"
                          style={{ backgroundColor: config.color }}
                        >
                          <i className={`ti ${config.icon}`} style={{ color: "var(--text-primary)" }}></i>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[13px] font-medium text-[var(--text-primary)] truncate max-w-[160px]">
                            {file.name}
                          </h4>
                          <span className="text-[10px] text-[var(--text-faint)] block mt-0.5 font-numeric">
                            {config.label} · {sizeMb} MB
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        disabled={isPending}
                        className="w-7 h-7 rounded-full bg-[var(--base)] hover:bg-[var(--surface-hover)] border border-[var(--border)] flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--danger)] cursor-pointer transition-colors shrink-0"
                        title="Remove file"
                      >
                        <i className="ti ti-x text-[13px]"></i>
                      </button>
                    </div>
                  );
                })()
              ) : (
                /* Unselected file placeholder states */
                <>
                  <i className="ti ti-file-description text-[22px] text-[var(--text-faint)] mb-1.5"></i>
                  <p className="text-[12px] text-[var(--text-faint)] font-medium mb-0.5 max-w-[220px] truncate text-center">
                    Click to select or drag & drop
                  </p>
                  <p className="text-[9px] text-[var(--text-faint)] uppercase tracking-wider font-semibold">
                    PDF, EPUB, DOCX, PPTX
                  </p>
                </>
              )}
            </div>

            {/* Upload Progress Loader */}
            {isPending && file && (
              <div className="w-full">
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] mb-1">
                  <span>Uploading file...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-[2px] bg-[var(--border)] rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-100"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {error && (
              <p className="text-[11px] text-[var(--danger)] leading-normal">
                {error}
              </p>
            )}

            <div className="flex gap-2 justify-end mt-1.5 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setError("");
                  setFile(null);
                }}
                disabled={isPending}
                className="px-3 py-1.5 text-[var(--text-muted)] cursor-pointer hover:text-[var(--text-primary)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || isPending}
                className="bg-[var(--text-primary)] text-[var(--base)] font-medium px-4.5 py-1.5 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[70px]"
              >
                {isPending ? (
                  <i className="ti ti-loader-2 animate-spin text-[14px]"></i>
                ) : (
                  "Upload"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

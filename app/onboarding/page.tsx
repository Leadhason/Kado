"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createFirstSubject } from "@/app/actions/subject";
import { uploadFirstDocument } from "@/app/actions/document";

type Step = 1 | 2 | 3;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [subjectName, setSubjectName] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  // Step 3 Upload states
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle Step 2: Create Subject
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      setError("Please enter a subject name.");
      return;
    }

    setIsLoading(true);
    setError("");
    setWarning("");

    try {
      const res = await createFirstSubject(subjectName);
      if (res.success && res.subjectId) {
        setSubjectId(res.subjectId);
        if (res.warning) setWarning(res.warning);
        setStep(3);
      } else {
        setError(res.error || "Failed to create subject. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Drag & Drop / File Select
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
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (selectedFile: File) => {
    setError("");
    const allowedExtensions = ["pdf", "epub", "docx", "pptx"];
    const fileExtension = selectedFile.name.split(".").pop()?.toLowerCase();

    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      setError("Unsupported file format. Please upload a PDF, EPUB, DOCX, or PPTX file.");
      return;
    }

    setFile(selectedFile);
  };

  // Handle Step 3: Upload Document and Complete
  const handleUploadDocument = async () => {
    if (!file) {
      // If no file is selected, this button acts as "Go to dashboard"
      router.push("/dashboard");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Simulate file upload progress
      let progress = 0;
      const interval = setInterval(() => {
        progress += 15;
        if (progress >= 100) {
          clearInterval(interval);
          setUploadProgress(100);
        } else {
          setUploadProgress(progress);
        }
      }, 100);

      // Wait for progress simulation to finish
      await new Promise((resolve) => setTimeout(resolve, 800));

      const fileExtension = file.name.split(".").pop() || "pdf";
      
      // Call document register Server Action (with a mock Supabase reference url)
      const mockStorageUrl = `https://supabase.storage/documents/${Date.now()}_${file.name}`;
      const res = await uploadFirstDocument(subjectId, file.name, fileExtension, mockStorageUrl);

      clearInterval(interval);

      if (res.success) {
        router.push("/dashboard");
      } else {
        setError(res.error || "Failed to register document.");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during document upload.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--base)] px-6 py-12 select-none text-[var(--text-primary)]">
      <div className="w-full max-w-[360px] flex flex-col items-center text-center">
        
        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="flex flex-col items-center w-full">
            <div className="w-12 h-12 rounded-full bg-[var(--surface)] flex items-center justify-center mb-6">
              <i className="ti ti-books text-[20px] text-[var(--text-primary)]"></i>
            </div>
            <h1 className="text-[17px] font-medium leading-[1.4] mb-3 text-[var(--text-primary)]">
              Welcome to Kado
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] leading-[1.7] max-w-[320px] mb-8">
              Kado consolidates your documents, notes, focus timers, playlist widgets, and conceptual AI testing in one distraction-free space.
            </p>
            <button
              onClick={() => setStep(2)}
              className="w-full bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer mb-8"
            >
              Get started →
            </button>
          </div>
        )}

        {/* Step 2: Create first subject */}
        {step === 2 && (
          <form onSubmit={handleCreateSubject} className="flex flex-col items-center w-full">
            <div className="w-12 h-12 rounded-full bg-[var(--surface)] flex items-center justify-center mb-6">
              <i className="ti ti-folder-plus text-[20px] text-[var(--text-primary)]"></i>
            </div>
            <h1 className="text-[17px] font-medium leading-[1.4] mb-3 text-[var(--text-primary)]">
              Create your first subject
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] leading-[1.7] max-w-[320px] mb-6">
              Subjects act as root folders to organize your documents, notes, and mastery progress (e.g., Chemistry or Microeconomics).
            </p>
            
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g. Database design"
              disabled={isLoading}
              className="w-full text-[13px] px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-none focus:border-[var(--text-primary)] mb-4 transition-colors"
              autoFocus
            />

            {error && (
              <p className="text-[12px] text-[var(--danger)] mb-4 w-full text-left leading-normal">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer mb-4 flex items-center justify-center"
            >
              {isLoading ? (
                <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
              ) : (
                "Create subject →"
              )}
            </button>

            <span
              onClick={() => {
                setError("");
                setStep(1);
              }}
              className="text-[11px] text-[var(--text-faint)] cursor-pointer hover:text-[var(--text-muted)] transition-colors mb-8"
            >
              ← Back
            </span>
          </form>
        )}

        {/* Step 3: Upload first document */}
        {step === 3 && (
          <div className="flex flex-col items-center w-full">
            <div className="w-12 h-12 rounded-full bg-[var(--surface)] flex items-center justify-center mb-6">
              <i className="ti ti-upload text-[20px] text-[var(--text-primary)]"></i>
            </div>
            <h1 className="text-[17px] font-medium leading-[1.4] mb-3 text-[var(--text-primary)]">
              Upload your first document
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] leading-[1.7] max-w-[320px] mb-6">
              Upload study materials to kickstart learning. Supports PDF, EPUB, DOCX, and PPTX formats.
            </p>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => {
                if (!file) fileInputRef.current?.click();
              }}
              className={`w-full border-1.5 border-dashed rounded-xl p-5 mb-4 flex flex-col items-center justify-center cursor-pointer transition-colors ${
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
                disabled={isLoading}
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
                          <h4 className="text-[13px] font-medium text-[var(--text-primary)] truncate max-w-[200px]">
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
                        disabled={isLoading}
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
                  <i className="ti ti-file-description text-[24px] text-[var(--text-faint)] mb-2"></i>
                  <p className="text-[12px] text-[var(--text-faint)] font-medium mb-1">
                    Click to upload or drag & drop
                  </p>
                  <p className="text-[10px] text-[var(--text-faint)] uppercase tracking-wider font-semibold">
                    PDF, EPUB, DOCX, PPTX
                  </p>
                </>
              )}
            </div>

            {/* Progress Bar */}
            {isLoading && file && (
              <div className="w-full mb-4">
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] mb-1">
                  <span>Uploading document...</span>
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

            {warning && !error && (
              <p className="text-[11px] text-[var(--warning)] mb-4 text-left leading-normal">
                {warning}
              </p>
            )}

            {error && (
              <p className="text-[12px] text-[var(--danger)] mb-4 w-full text-left leading-normal">
                {error}
              </p>
            )}

            <button
              onClick={handleUploadDocument}
              disabled={isLoading}
              className="w-full bg-[var(--text-primary)] text-[var(--base)] text-[12px] font-medium py-2.5 px-4 rounded-lg hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer mb-4 flex items-center justify-center"
            >
              {isLoading ? (
                <i className="ti ti-loader-2 animate-spin text-[16px]"></i>
              ) : file ? (
                "Continue to Dashboard"
              ) : (
                "Go to dashboard →"
              )}
            </button>

            <span
              onClick={() => {
                if (isLoading) return;
                router.push("/dashboard");
              }}
              className="text-[11px] text-[var(--text-faint)] cursor-pointer hover:text-[var(--text-muted)] transition-colors mb-8"
            >
              Skip for now
            </span>
          </div>
        )}

        {/* Step Dot-Pills Indicator */}
        <div className="flex gap-1.5 justify-center mt-2">
          <div
            className={`h-1 rounded-[2px] transition-all duration-200 ${
              step === 1 ? "w-5 bg-[var(--accent)]" : "w-1 bg-[var(--border)]"
            }`}
          ></div>
          <div
            className={`h-1 rounded-[2px] transition-all duration-200 ${
              step === 2 ? "w-5 bg-[var(--accent)]" : "w-1 bg-[var(--border)]"
            }`}
          ></div>
          <div
            className={`h-1 rounded-[2px] transition-all duration-200 ${
              step === 3 ? "w-5 bg-[var(--accent)]" : "w-1 bg-[var(--border)]"
            }`}
          ></div>
        </div>

      </div>
    </div>
  );
}

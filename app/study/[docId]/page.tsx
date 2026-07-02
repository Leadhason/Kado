import React from "react";
import { notFound } from "next/navigation";
import StudySessionClient from "./StudySessionClient";
import { getStudyDocument, getDocumentNotesInline } from "@/app/actions/study";
import { getPreferences } from "@/app/actions/settings";

interface PageProps {
  params: Promise<{ docId: string }>;
}

export default async function StudySessionPage({ params }: PageProps) {
  const resolvedParams = await params;
  const docRes = await getStudyDocument(resolvedParams.docId);

  if (!docRes.success || !docRes.data) {
    notFound();
  }

  const notesRes = await getDocumentNotesInline(resolvedParams.docId);
  const prefsRes = await getPreferences();
  const defaultPlayer = prefsRes.preferences?.defaultPlayer || "youtube";

  return (
    <StudySessionClient
      documentData={docRes.data}
      initialNotes={notesRes.notes || []}
      defaultPlayer={defaultPlayer}
    />
  );
}

import React from "react";
import { notFound } from "next/navigation";
import DocumentLibraryClient from "./DocumentLibraryClient";
import { getSubjectDocuments } from "@/app/actions/document";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SubjectDocumentsPage({ params }: PageProps) {
  const resolvedParams = await params;
  const data = await getSubjectDocuments(resolvedParams.id);

  if (!data.success) {
    notFound();
  }

  return (
    <DocumentLibraryClient
      subjectId={resolvedParams.id}
      subjectName={data.subjectName || "Subject"}
      initialDocuments={data.documents || []}
    />
  );
}

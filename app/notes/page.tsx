import React from "react";
import NotesClient from "./NotesClient";
import { getNotesData } from "@/app/actions/note";

export default async function NotesPage() {
  const initialData = await getNotesData();

  return (
    <NotesClient
      initialSubjects={initialData.subjects || []}
      initialNotes={initialData.notes || []}
      initialDocumentOptions={initialData.documentOptions || []}
    />
  );
}

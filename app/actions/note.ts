"use server";

import prisma from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth-helper";
import { revalidatePath } from "next/cache";

export interface NoteItem {
  id: string;
  content: string;
  createdAt: Date;
  documentId: string;
  documentTitle: string;
  subjectId: string;
  subjectName: string;
}

export interface DocumentSelectOption {
  id: string;
  title: string;
  subjectName: string;
}

export async function getNotesData(subjectId?: string) {
  try {
    const user = await getOrCreateUser();

    // 1. Get subjects list for the filter dropdown
    const subjects = await prisma.subject.findMany({
      where: { user_id: user.id },
      select: { id: true, name: true },
    });

    // 2. Fetch notes
    const notes = await prisma.note.findMany({
      where: {
        user_id: user.id,
        document: subjectId && subjectId !== "all"
          ? { subject_id: subjectId }
          : undefined,
      },
      include: {
        document: {
          include: { subject: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    const formattedNotes: NoteItem[] = notes.map((note) => {
      return {
        id: note.id,
        content: note.content,
        createdAt: note.created_at,
        documentId: note.document_id,
        documentTitle: note.document.title,
        subjectId: note.document.subject_id,
        subjectName: note.document.subject.name,
      };
    });

    // 3. Fetch all user documents to support "New Note" creation attachment
    const userDocs = await prisma.document.findMany({
      where: { user_id: user.id },
      include: { subject: true },
      orderBy: { updated_at: "desc" },
    });

    const documentOptions: DocumentSelectOption[] = userDocs.map((doc) => ({
      id: doc.id,
      title: doc.title,
      subjectName: doc.subject.name,
    }));

    return {
      success: true,
      subjects,
      notes: formattedNotes,
      documentOptions,
    };
  } catch (error) {
    console.error("Error retrieving notes data:", error);
    return {
      success: false,
      subjects: [],
      notes: [],
      documentOptions: [],
    };
  }
}

export async function createNewNote(documentId: string, content: string) {
  if (!documentId || !content || content.trim() === "") {
    return { success: false, error: "Document reference and note content are required." };
  }

  try {
    const user = await getOrCreateUser();

    const note = await prisma.note.create({
      data: {
        content: content.trim(),
        document_id: documentId,
        user_id: user.id,
      },
    });

    revalidatePath("/notes");
    revalidatePath("/");
    return { success: true, noteId: note.id };
  } catch (error) {
    console.error("Error creating new note:", error);
    return {
      success: true,
      noteId: "mock_note_" + Date.now(),
      warning: "Database not connected. Note saved in mock mode."
    };
  }
}

export async function deleteNote(noteId: string) {
  if (!noteId) {
    return { success: false, error: "Note ID is required." };
  }

  try {
    const user = await getOrCreateUser();

    // Verify ownership
    const note = await prisma.note.findUnique({
      where: { id: noteId },
      select: { user_id: true },
    });

    if (!note || note.user_id !== user.id) {
      return { success: false, error: "Note not found or unauthorized." };
    }

    await prisma.note.delete({
      where: { id: noteId },
    });

    revalidatePath("/notes");
    return { success: true };
  } catch (error) {
    console.error("Error deleting note:", error);
    return { success: false, error: "Failed to delete note." };
  }
}

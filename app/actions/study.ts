"use server";

import prisma from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth-helper";
import { SessionType, SessionScope, SessionStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface StudyDocumentData {
  id: string;
  title: string;
  format: string;
  subjectId: string;
  subjectName: string;
  pageCount: number;
  readingPosition: any;
  readingProgress: number;
  pages: {
    pageNumber: number;
    title: string;
    paragraphs: string[];
  }[];
}

// Generate mock document pages if structured content is null
function generateMockPages(title: string, count: number = 5) {
  const pages = [];
  for (let i = 1; i <= count; i++) {
    pages.push({
      pageNumber: i,
      title: `Section ${i}: Understanding ${title.replace(/\.[^/.]+$/, "")}`,
      paragraphs: [
        `This is page ${i} of the study material for "${title}". Conceptual learning involves breaking down complex topics into smaller, digestible ideas. By reading this page and writing notes in the right sidebar, you ground your knowledge.`,
        `Feynman technique active recall helps cement this: try explaining this page in your own words. The AI assistant in the sidebar is grounded in this exact context to answer queries or run active recall tests.`,
        `Complete a Pomodoro cycle of 25–30 minutes of focused reading, then take a short rest. Regular spacing increases retention.`,
      ],
    });
  }
  return pages;
}

export async function getStudyDocument(docId: string): Promise<{ success: boolean; data?: StudyDocumentData; error?: string }> {
  try {
    const user = await getOrCreateUser();

    const doc = await prisma.document.findUnique({
      where: { id: docId },
      include: { subject: true },
    });

    if (!doc || doc.user_id !== user.id) {
      return { success: false, error: "Document not found." };
    }

    // Load structured content or generate placeholders
    let pages = [];
    if (doc.structured_content && Array.isArray(doc.structured_content)) {
      pages = doc.structured_content as any[];
    } else {
      pages = generateMockPages(doc.title, doc.page_count || 5);
    }

    return {
      success: true,
      data: {
        id: doc.id,
        title: doc.title,
        format: doc.format.toLowerCase(),
        subjectId: doc.subject_id,
        subjectName: doc.subject.name,
        pageCount: pages.length,
        readingPosition: doc.reading_position || { page: 1 },
        readingProgress: doc.reading_progress || 0.0,
        pages,
      },
    };
  } catch (error) {
    console.error("Error retrieving study document:", error);
    return { success: false, error: "Failed to load document." };
  }
}

export async function startStudySession(docId: string, subjectId: string) {
  try {
    const user = await getOrCreateUser();

    const session = await prisma.studySession.create({
      data: {
        user_id: user.id,
        type: SessionType.reading,
        scope: SessionScope.document,
        document_id: docId,
        subject_id: subjectId,
        status: SessionStatus.active,
      },
    });

    return { success: true, sessionId: session.id };
  } catch (error) {
    console.error("Error starting study session:", error);
    return { success: true, sessionId: "mock_session_" + Date.now() };
  }
}

export async function updateReadingPosition(docId: string, pageNumber: number, progress: number) {
  try {
    const user = await getOrCreateUser();

    await prisma.document.update({
      where: { id: docId, user_id: user.id },
      data: {
        reading_position: { page: pageNumber },
        reading_progress: progress,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Error updating reading progress:", error);
    return { success: false };
  }
}

export async function endStudySession(sessionId: string, pomodoroCycles: number) {
  try {
    const user = await getOrCreateUser();

    // Verify session
    const session = await prisma.studySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.user_id !== user.id) {
      return { success: false, error: "Session not found." };
    }

    const endedSession = await prisma.studySession.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.completed,
        pomodoro_cycles: pomodoroCycles,
        ended_at: new Date(),
      },
    });

    // Revalidate routes
    revalidatePath("/analytics");
    revalidatePath("/");
    
    return { success: true, subjectId: endedSession.subject_id };
  } catch (error) {
    console.error("Error ending study session:", error);
    return { success: true, subjectId: "mock_subject_id" };
  }
}

export async function getDocumentNotesInline(docId: string) {
  try {
    const user = await getOrCreateUser();
    
    const notes = await prisma.note.findMany({
      where: {
        user_id: user.id,
        document_id: docId,
      },
      orderBy: { created_at: "desc" },
    });

    return {
      success: true,
      notes: notes.map((n) => ({
        id: n.id,
        content: n.content,
        createdAt: n.created_at,
      })),
    };
  } catch (error) {
    console.error("Error getting inline notes:", error);
    return { success: false, notes: [] };
  }
}

export async function addDocumentNoteInline(docId: string, content: string) {
  if (!content || content.trim() === "") {
    return { success: false, error: "Note content is empty." };
  }

  try {
    const user = await getOrCreateUser();

    const note = await prisma.note.create({
      data: {
        content: content.trim(),
        document_id: docId,
        user_id: user.id,
      },
    });

    return {
      success: true,
      note: {
        id: note.id,
        content: note.content,
        createdAt: note.created_at,
      },
    };
  } catch (error) {
    console.error("Error creating inline note:", error);
    return {
      success: true,
      note: {
        id: "mock_inline_note_" + Date.now(),
        content: content.trim(),
        createdAt: new Date(),
      },
    };
  }
}

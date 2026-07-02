"use server";

import prisma from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth-helper";

export interface DashboardData {
  success: boolean;
  userName: string;
  resumeDoc: {
    id: string;
    title: string;
    progress: number; // 0.0 - 1.0
    subjectName: string;
  } | null;
  stats: {
    averageMastery: number | null;
    subjectsCount: number;
    sessionsThisWeekCount: number;
    conceptsDueCount: number;
  };
  subjectProgress: {
    id: string;
    name: string;
    progress: number; // 0 - 100
  }[];
  conceptsToRevisit: {
    id: string;
    name: string;
    subjectName: string;
    score: number;
    statusTag: "overdue" | "due_today" | "recently_mastered";
  }[];
}

export async function getDashboardData(): Promise<DashboardData> {
  try {
    const user = await getOrCreateUser();

    // 1. Get most recently active document/session for Resume CTA
    const lastSession = await prisma.studySession.findFirst({
      where: { user_id: user.id },
      orderBy: { started_at: "desc" },
      include: { document: { include: { subject: true } } },
    });

    let resumeDoc = null;
    if (lastSession?.document) {
      resumeDoc = lastSession.document;
    } else {
      resumeDoc = await prisma.document.findFirst({
        where: { user_id: user.id },
        orderBy: { updated_at: "desc" },
        include: { subject: true },
      });
    }

    // 2. Count Active Subjects
    const subjectsCount = await prisma.subject.count({
      where: { user_id: user.id },
    });

    // 3. Count Sessions this week (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sessionsThisWeekCount = await prisma.studySession.count({
      where: {
        user_id: user.id,
        started_at: { gte: sevenDaysAgo },
      },
    });

    // 4. Calculate Overall Mastery Score (average of active mastery scores)
    const masteryRecords = await prisma.masteryRecord.findMany({
      where: {
        user_id: user.id,
        status: "active",
        score: { not: null },
      },
    });

    const averageMastery = masteryRecords.length > 0
      ? Math.round(masteryRecords.reduce((acc, rec) => acc + (rec.score || 0), 0) / masteryRecords.length)
      : null;

    // 5. Concepts Due & Revisit List
    const allMasteryRecords = await prisma.masteryRecord.findMany({
      where: { user_id: user.id },
      include: { 
        concept: { 
          include: { 
            subject: true 
          } 
        } 
      },
    });

    let conceptsDueCount = 0;
    const conceptsToRevisit: any[] = [];
    const now = new Date();
    
    allMasteryRecords.forEach((record) => {
      if (record.status !== "active" || record.score === null) return;

      const lastReviewed = record.last_reviewed_at 
        ? new Date(record.last_reviewed_at) 
        : new Date(record.created_at);
      
      const diffTime = Math.abs(now.getTime() - lastReviewed.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      // Threshold and rate vary by current mastery level
      let dueInterval = 2; // Weak default
      if (record.score >= 75) {
        dueInterval = 7; // Strong
      } else if (record.score >= 40) {
        dueInterval = 4; // Partial
      }

      const isDue = diffDays >= dueInterval;
      if (isDue) {
        conceptsDueCount++;
      }

      // Add to revisit list if weak or due
      if (record.score < 40 || isDue) {
        let statusTag: "overdue" | "due_today" | "recently_mastered" = "due_today";
        if (record.score >= 75) {
          statusTag = "recently_mastered";
        } else if (diffDays > dueInterval) {
          statusTag = "overdue";
        }

        conceptsToRevisit.push({
          id: record.id,
          name: record.concept.name,
          subjectName: record.concept.subject.name,
          score: record.score,
          statusTag,
        });
      }
    });

    // 6. Progress by subject (Average concept mastery per subject)
    const subjects = await prisma.subject.findMany({
      where: { user_id: user.id },
      include: {
        concepts: {
          include: {
            mastery_records: {
              where: { user_id: user.id },
            },
          },
        },
      },
    });

    const subjectProgress = subjects.map((subj) => {
      const scores = subj.concepts
        .flatMap((c) => c.mastery_records)
        .filter((r) => r.status === "active" && r.score !== null)
        .map((r) => r.score as number);

      const progress = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

      return {
        id: subj.id,
        name: subj.name,
        progress,
      };
    });

    return {
      success: true,
      userName: user.name,
      resumeDoc: resumeDoc ? {
        id: resumeDoc.id,
        title: resumeDoc.title,
        progress: resumeDoc.reading_progress || 0,
        subjectName: (resumeDoc as any).subject?.name || "Subject",
      } : null,
      stats: {
        averageMastery,
        subjectsCount,
        sessionsThisWeekCount,
        conceptsDueCount,
      },
      subjectProgress,
      conceptsToRevisit: conceptsToRevisit.slice(0, 5),
    };
  } catch (error) {
    console.error("Error fetching dashboard database records:", error);
    return {
      success: false,
      userName: "Guest Learner",
      resumeDoc: null,
      stats: {
        averageMastery: null,
        subjectsCount: 0,
        sessionsThisWeekCount: 0,
        conceptsDueCount: 0,
      },
      subjectProgress: [],
      conceptsToRevisit: [],
    };
  }
}

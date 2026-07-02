"use server";

import prisma from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth-helper";

export interface ReviewConcept {
  id: string;
  conceptId: string;
  name: string;
  subjectId: string;
  subjectName: string;
  score: number;
  lastReviewedAt: Date | null;
  statusTag: "overdue" | "due_today";
  dueDaysAgo: number;
}

export interface RecentResult {
  id: string;
  conceptName: string;
  subjectName: string;
  sessionType: "feynman" | "test";
  result: "strong" | "partial" | "weak";
  date: Date;
}

export async function getReviewsData(subjectId?: string) {
  try {
    const user = await getOrCreateUser();

    // 1. Get subjects list for the filter
    const subjects = await prisma.subject.findMany({
      where: { user_id: user.id },
      select: { id: true, name: true },
    });

    // 2. Fetch active mastery records
    const masteryRecords = await prisma.masteryRecord.findMany({
      where: {
        user_id: user.id,
        status: "active",
        score: { not: null },
        concept: subjectId && subjectId !== "all" 
          ? { subject_id: subjectId }
          : undefined,
      },
      include: {
        concept: {
          include: { subject: true },
        },
      },
    });

    const now = new Date();
    const dueConcepts: ReviewConcept[] = [];

    masteryRecords.forEach((record) => {
      if (record.score === null) return;

      const lastReviewed = record.last_reviewed_at 
        ? new Date(record.last_reviewed_at) 
        : new Date(record.created_at);

      const diffTime = Math.abs(now.getTime() - lastReviewed.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let dueInterval = 2; // Weak
      if (record.score >= 75) {
        dueInterval = 7; // Strong
      } else if (record.score >= 40) {
        dueInterval = 4; // Partial
      }

      if (diffDays >= dueInterval) {
        const dueDaysAgo = diffDays - dueInterval;
        dueConcepts.push({
          id: record.id,
          conceptId: record.concept_id,
          name: record.concept.name,
          subjectId: record.concept.subject_id,
          subjectName: record.concept.subject.name,
          score: record.score,
          lastReviewedAt: record.last_reviewed_at,
          statusTag: dueDaysAgo > 0 ? "overdue" : "due_today",
          dueDaysAgo,
        });
      }
    });

    // Sort due concepts: overdue first, then by score asc (weakest first)
    dueConcepts.sort((a, b) => {
      if (a.statusTag === "overdue" && b.statusTag === "due_today") return -1;
      if (a.statusTag === "due_today" && b.statusTag === "overdue") return 1;
      return a.score - b.score;
    });

    // 3. Fetch recent session interactions
    const interactions = await prisma.sessionInteraction.findMany({
      where: {
        session: {
          user_id: user.id,
          subject_id: subjectId && subjectId !== "all" ? subjectId : undefined,
        },
      },
      include: {
        concept: {
          include: { subject: true },
        },
        session: true,
      },
      orderBy: { created_at: "desc" },
      take: 10,
    });

    const recentResults: RecentResult[] = interactions.map((item) => {
      return {
        id: item.id,
        conceptName: item.concept.name,
        subjectName: item.concept.subject.name,
        sessionType: item.session.type === "feynman" ? "feynman" : "test",
        result: item.result === "strong" ? "strong" : item.result === "partial" ? "partial" : "weak",
        date: item.created_at,
      };
    });

    return {
      success: true,
      subjects,
      dueConcepts,
      recentResults,
    };
  } catch (error) {
    console.error("Error retrieving reviews data:", error);
    return {
      success: false,
      subjects: [],
      dueConcepts: [],
      recentResults: [],
    };
  }
}

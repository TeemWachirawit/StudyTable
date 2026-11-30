import { asc, eq } from "drizzle-orm";
import { db } from "./index";
import { chapters, dailyTodos, examPracticeLogs, exams, studyBlocks, subjects } from "./schema";
import type { StudyState } from "@/types/study";

export async function getUserStudyState(userId: string): Promise<StudyState | null> {
  if (!db) return null;

  const [subjectRows, chapterRows, blockRows, examRows, todoRows, practiceLogRows] =
    await Promise.all([
      db
        .select()
        .from(subjects)
        .where(eq(subjects.userId, userId))
        .orderBy(asc(subjects.position), asc(subjects.createdAt)),
      db
        .select()
        .from(chapters)
        .where(eq(chapters.userId, userId))
        .orderBy(asc(chapters.position)),
      db.select().from(studyBlocks).where(eq(studyBlocks.userId, userId)),
      db.select().from(exams).where(eq(exams.userId, userId)),
      db
        .select()
        .from(dailyTodos)
        .where(eq(dailyTodos.userId, userId))
        .orderBy(asc(dailyTodos.position)),
      db.select().from(examPracticeLogs).where(eq(examPracticeLogs.userId, userId)),
    ]);

  const chaptersBySubject = new Map<string, typeof chapterRows>();
  for (const ch of chapterRows) {
    const list = chaptersBySubject.get(ch.subjectId) ?? [];
    list.push(ch);
    chaptersBySubject.set(ch.subjectId, list);
  }

  return {
    subjects: subjectRows.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      emoji: s.emoji || undefined,
      studySeconds: s.studySeconds ?? 0,
      chapters: (chaptersBySubject.get(s.id) ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        done: c.done,
      })),
    })),
    blocks: blockRows.map((b) => {
      const sMin = b.startMinute ?? 0;
      const eHour = b.endHour ?? (b.startHour + b.duration);
      const eMin = b.endMinute ?? 0;
      const durationHours = Math.round(((eHour * 60 + eMin) - (b.startHour * 60 + sMin)) / 6) / 10;
      return {
        id: b.id,
        subjectId: b.subjectId,
        day: b.day,
        startHour: b.startHour,
        startMinute: sMin,
        endHour: eHour,
        endMinute: eMin,
        duration: durationHours > 0 ? durationHours : b.duration,
        topic: b.topic,
        type: (b.type as "study" | "class") || "study",
        location: b.location || "",
      };
    }),
    exams: examRows.map((e) => ({
      id: e.id,
      subjectId: e.subjectId ?? "",
      title: e.title,
      date: e.date,
      time: e.time,
      chapterIds: e.chapterIds ?? [],
      extraTopics: e.extraTopics ?? [],
      notes: e.notes,
    })),
    todos: todoRows.map((t) => ({
      id: t.id,
      date: t.date,
      subjectId: t.subjectId ?? "",
      chapterIds: t.chapterIds ?? [],
      title: t.title,
      done: t.done,
      sourceBlockId: t.sourceBlockId || undefined,
    })),
    practiceLogs: practiceLogRows.map((p) => ({
      id: p.id,
      paperId: p.paperId,
      score: p.score ?? null,
      maxScore: p.maxScore,
      practicedAt: p.practicedAt,
      customUrl: p.customUrl || undefined,
      notes: p.notes || undefined,
    })),
  };
}

export async function saveUserStudyState(userId: string, state: StudyState): Promise<void> {
  if (!db) throw new Error("DATABASE_NOT_CONFIGURED");

  await db.transaction(async (tx) => {
    await tx.delete(examPracticeLogs).where(eq(examPracticeLogs.userId, userId));
    await tx.delete(dailyTodos).where(eq(dailyTodos.userId, userId));
    await tx.delete(exams).where(eq(exams.userId, userId));
    await tx.delete(studyBlocks).where(eq(studyBlocks.userId, userId));
    await tx.delete(chapters).where(eq(chapters.userId, userId));
    await tx.delete(subjects).where(eq(subjects.userId, userId));

    if (state.subjects.length > 0) {
      await tx.insert(subjects).values(
        state.subjects.map((s, idx) => ({
          id: s.id,
          userId,
          name: s.name,
          color: s.color,
          emoji: s.emoji || null,
          studySeconds: Math.max(0, Math.floor(s.studySeconds ?? 0)),
          position: idx,
        }))
      );

      const allChapters = state.subjects.flatMap((s) =>
        s.chapters.map((c, idx) => ({
          id: c.id,
          subjectId: s.id,
          userId,
          title: c.title,
          done: Boolean(c.done),
          position: idx,
        }))
      );

      if (allChapters.length > 0) {
        await tx.insert(chapters).values(allChapters);
      }
    }

    if (state.blocks.length > 0) {
      await tx.insert(studyBlocks).values(
        state.blocks.map((b) => {
          const sMin = b.startMinute ?? 0;
          const eHour = b.endHour ?? (b.startHour + Math.ceil(b.duration));
          const eMin = b.endMinute ?? 0;
          const totalMins = (eHour * 60 + eMin) - (b.startHour * 60 + sMin);
          const wholeHours = Math.max(1, Math.round(totalMins / 60));
          return {
            id: b.id,
            userId,
            subjectId: b.subjectId,
            day: b.day,
            startHour: b.startHour,
            startMinute: sMin,
            endHour: eHour,
            endMinute: eMin,
            duration: wholeHours,
            topic: b.topic ?? "",
            type: b.type ?? "study",
            location: b.location ?? "",
          };
        })
      );
    }

    if (state.exams.length > 0) {
      await tx.insert(exams).values(
        state.exams.map((e) => ({
          id: e.id,
          userId,
          subjectId: e.subjectId || null,
          title: e.title,
          date: e.date,
          time: e.time ?? "",
          chapterIds: Array.isArray(e.chapterIds) ? e.chapterIds : [],
          extraTopics: Array.isArray(e.extraTopics) ? e.extraTopics : [],
          notes: e.notes ?? "",
        }))
      );
    }

    const todos = state.todos ?? [];
    if (todos.length > 0) {
      await tx.insert(dailyTodos).values(
        todos.map((t, idx) => ({
          id: t.id,
          userId,
          date: t.date,
          subjectId: t.subjectId || null,
          chapterIds: Array.isArray(t.chapterIds) ? t.chapterIds : [],
          title: t.title,
          done: Boolean(t.done),
          sourceBlockId: t.sourceBlockId || null,
          position: idx,
        }))
      );
    }

    const practiceLogs = state.practiceLogs ?? [];
    if (practiceLogs.length > 0) {
      await tx.insert(examPracticeLogs).values(
        practiceLogs.map((p) => ({
          id: p.id,
          userId,
          paperId: p.paperId,
          score: p.score === null || p.score === undefined ? null : Math.round(p.score),
          maxScore: Math.max(1, Math.round(p.maxScore || 100)),
          practicedAt: p.practicedAt,
          customUrl: p.customUrl ?? "",
          notes: p.notes ?? "",
        }))
      );
    }
  });
}


import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isDatabaseConfigured } from "@/db";
import { getUserStudyState, saveUserStudyState } from "@/db/study-service";
import { FIRST_HOUR, LAST_HOUR } from "@/lib/study";
import type { StudyState } from "@/types/study";

const MAX_SUBJECTS = 100;
const MAX_CHAPTERS_PER_SUBJECT = 300;
const MAX_BLOCKS = 500;
const MAX_EXAMS = 200;
const MAX_TODOS = 300;
const MAX_PRACTICE_LOGS = 500;

function isValidStudyState(state: unknown): state is StudyState {
  if (!state || typeof state !== "object") return false;
  const s = state as Partial<StudyState>;
  if (
    !Array.isArray(s.subjects) ||
    !Array.isArray(s.blocks) ||
    !Array.isArray(s.exams) ||
    s.subjects.length > MAX_SUBJECTS ||
    s.blocks.length > MAX_BLOCKS ||
    s.exams.length > MAX_EXAMS
  ) {
    return false;
  }

  const subjectIds = new Set<string>();

  for (const subj of s.subjects) {
    if (
      !subj ||
      typeof subj.id !== "string" ||
      !subj.id ||
      subj.id.length > 100 ||
      subjectIds.has(subj.id) ||
      typeof subj.name !== "string" ||
      !subj.name.trim() ||
      subj.name.length > 120 ||
      typeof subj.color !== "string" ||
      !subj.color ||
      subj.color.length > 64 ||
      (subj.emoji !== undefined && (typeof subj.emoji !== "string" || subj.emoji.length > 16)) ||
      (subj.studySeconds !== undefined &&
        (typeof subj.studySeconds !== "number" ||
          !Number.isInteger(subj.studySeconds) ||
          subj.studySeconds < 0 ||
          subj.studySeconds > 100_000_000)) ||
      !Array.isArray(subj.chapters) ||
      subj.chapters.length > MAX_CHAPTERS_PER_SUBJECT
    ) {
      return false;
    }
    subjectIds.add(subj.id);

    for (const ch of subj.chapters) {
      if (
        !ch ||
        typeof ch.id !== "string" ||
        !ch.id ||
        ch.id.length > 100 ||
        typeof ch.title !== "string" ||
        !ch.title.trim() ||
        ch.title.length > 200 ||
        typeof ch.done !== "boolean"
      ) {
        return false;
      }
    }
  }

  for (const b of s.blocks) {
    if (
      !b ||
      typeof b.id !== "string" ||
      !b.id ||
      b.id.length > 100 ||
      typeof b.subjectId !== "string" ||
      !subjectIds.has(b.subjectId) ||
      typeof b.day !== "number" ||
      !Number.isInteger(b.day) ||
      b.day < 0 ||
      b.day > 6 ||
      typeof b.startHour !== "number" ||
      !Number.isInteger(b.startHour) ||
      b.startHour < FIRST_HOUR ||
      b.startHour >= LAST_HOUR ||
      (b.startMinute !== undefined &&
        (typeof b.startMinute !== "number" || !Number.isInteger(b.startMinute) || b.startMinute < 0 || b.startMinute > 59)) ||
      (b.endHour !== undefined &&
        (typeof b.endHour !== "number" || !Number.isInteger(b.endHour) || b.endHour < FIRST_HOUR || b.endHour > LAST_HOUR)) ||
      (b.endMinute !== undefined &&
        (typeof b.endMinute !== "number" || !Number.isInteger(b.endMinute) || b.endMinute < 0 || b.endMinute > 59)) ||
      typeof b.duration !== "number" ||
      isNaN(b.duration) ||
      b.duration <= 0 ||
      (b.endHour !== undefined
        ? b.endHour * 60 + (b.endMinute ?? 0) > LAST_HOUR * 60 ||
          b.endHour * 60 + (b.endMinute ?? 0) <= b.startHour * 60 + (b.startMinute ?? 0)
        : b.startHour + b.duration > LAST_HOUR) ||
      (b.topic !== undefined && (typeof b.topic !== "string" || b.topic.length > 200)) ||
      (b.type !== undefined && b.type !== "study" && b.type !== "class") ||
      (b.location !== undefined && (typeof b.location !== "string" || b.location.length > 200))
    ) {
      return false;
    }
  }

  for (const e of s.exams) {
    if (
      !e ||
      typeof e.id !== "string" ||
      !e.id ||
      e.id.length > 100 ||
      typeof e.subjectId !== "string" ||
      (e.subjectId !== "" && !subjectIds.has(e.subjectId)) ||
      typeof e.title !== "string" ||
      !e.title.trim() ||
      e.title.length > 200 ||
      typeof e.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
      (e.time !== undefined && (typeof e.time !== "string" || e.time.length > 20)) ||
      (e.notes !== undefined && (typeof e.notes !== "string" || e.notes.length > 2000)) ||
      (e.chapterIds !== undefined &&
        (!Array.isArray(e.chapterIds) ||
          e.chapterIds.length > MAX_CHAPTERS_PER_SUBJECT ||
          e.chapterIds.some((id) => typeof id !== "string" || id.length > 100))) ||
      (e.extraTopics !== undefined &&
        (!Array.isArray(e.extraTopics) ||
          e.extraTopics.length > 100 ||
          e.extraTopics.some((t) => typeof t !== "string" || t.length > 200)))
    ) {
      return false;
    }
  }

  if (s.todos !== undefined) {
    if (!Array.isArray(s.todos) || s.todos.length > MAX_TODOS) return false;
    const todoIds = new Set<string>();
    for (const t of s.todos) {
      if (
        !t ||
        typeof t.id !== "string" ||
        !t.id ||
        t.id.length > 100 ||
        todoIds.has(t.id) ||
        typeof t.date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date) ||
        typeof t.subjectId !== "string" ||
        (t.subjectId !== "" && !subjectIds.has(t.subjectId)) ||
        (t.chapterIds !== undefined &&
          (!Array.isArray(t.chapterIds) ||
            t.chapterIds.length > MAX_CHAPTERS_PER_SUBJECT ||
            t.chapterIds.some((id) => typeof id !== "string" || id.length > 100))) ||
        typeof t.title !== "string" ||
        t.title.length > 200 ||
        typeof t.done !== "boolean" ||
        (t.sourceBlockId !== undefined &&
          (typeof t.sourceBlockId !== "string" || t.sourceBlockId.length > 100))
      ) {
        return false;
      }
      todoIds.add(t.id);
    }
  }

  if (s.practiceLogs !== undefined) {
    if (!Array.isArray(s.practiceLogs) || s.practiceLogs.length > MAX_PRACTICE_LOGS) return false;
    const logIds = new Set<string>();
    for (const p of s.practiceLogs) {
      if (
        !p ||
        typeof p.id !== "string" ||
        !p.id ||
        p.id.length > 100 ||
        logIds.has(p.id) ||
        typeof p.paperId !== "string" ||
        !p.paperId ||
        p.paperId.length > 120 ||
        (p.score !== null &&
          (typeof p.score !== "number" ||
            !Number.isFinite(p.score) ||
            p.score < 0 ||
            p.score > 1000)) ||
        typeof p.maxScore !== "number" ||
        !Number.isFinite(p.maxScore) ||
        p.maxScore <= 0 ||
        p.maxScore > 1000 ||
        typeof p.practicedAt !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(p.practicedAt) ||
        (p.customUrl !== undefined &&
          (typeof p.customUrl !== "string" ||
            p.customUrl.length > 500 ||
            (p.customUrl !== "" && !/^https?:\/\//i.test(p.customUrl)))) ||
        (p.notes !== undefined && (typeof p.notes !== "string" || p.notes.length > 2000))
      ) {
        return false;
      }
      logIds.add(p.id);
    }
  }

  return true;
}

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  try {
    const state = await getUserStudyState(userId);
    return NextResponse.json({ state });
  } catch (err) {
    console.error("[GET /api/study]", err);
    return NextResponse.json(
      { error: "Failed to load study state from database" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { state?: unknown };
    if (!isValidStudyState(body.state)) {
      return NextResponse.json({ error: "Invalid study state payload" }, { status: 400 });
    }

    await saveUserStudyState(userId, body.state);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/study]", err);
    return NextResponse.json(
      { error: "Failed to save study state to database" },
      { status: 500 }
    );
  }
}


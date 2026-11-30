"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import type { Exam, ExamPracticeLog, StudyBlock, StudyState } from "@/types/study";
import type { SubjectColor } from "@/lib/colors";
import { createSeedState, uid } from "@/lib/study";

const BASE_STORAGE_KEY = "studytable:v1";

type Action =
  | { type: "hydrate"; state: StudyState }
  | { type: "reset" }
  | { type: "saveSubject"; id?: string; name: string; color: SubjectColor; emoji?: string }
  | {
    type: "importLibrarySubject";
    name: string;
    color: SubjectColor;
    emoji?: string;
    chapters: string[];
    mergeIntoSubjectId?: string;
  }
  | { type: "deleteSubject"; id: string }
  | { type: "addStudyTime"; subjectId: string; seconds: number }
  | { type: "resetStudyTime"; subjectId: string }
  | { type: "addChapter"; subjectId: string; title: string }
  | { type: "updateChapter"; subjectId: string; chapterId: string; title: string }
  | { type: "toggleChapter"; subjectId: string; chapterId: string }
  | { type: "deleteChapter"; subjectId: string; chapterId: string }
  | { type: "saveBlock"; block: StudyBlock }
  | { type: "deleteBlock"; id: string }
  | { type: "saveExam"; exam: Exam }
  | { type: "saveExams"; exams: Exam[] }
  | { type: "deleteExam"; id: string }
  | { type: "addTodo"; date: string; subjectId: string; title: string; chapterIds?: string[] }
  | { type: "toggleTodo"; id: string }
  | { type: "toggleBlockTodo"; date: string; blockId: string; subjectId: string; title: string }
  | { type: "deleteTodo"; id: string }
  | { type: "savePracticeLog"; log: ExamPracticeLog }
  | { type: "deletePracticeLog"; paperId: string };

const empty: StudyState = { subjects: [], blocks: [], exams: [], todos: [], practiceLogs: [] };

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

function reducer(state: StudyState, action: Action): StudyState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "reset":
      return createSeedState();

    case "saveSubject": {
      if (action.id) {
        return {
          ...state,
          subjects: state.subjects.map((s) =>
            s.id === action.id ? { ...s, name: action.name, color: action.color, emoji: action.emoji } : s
          ),
        };
      }
      return {
        ...state,
        subjects: [
          ...state.subjects,
          { id: uid(), name: action.name, color: action.color, emoji: action.emoji, chapters: [] },
        ],
      };
    }
    case "importLibrarySubject": {
      const normalize = (t: string) => t.trim().toLowerCase().replace(/\s+/g, " ");
      const seenIncoming = new Set<string>();
      const cleanChapters: string[] = [];
      for (const raw of action.chapters) {
        const title = raw.trim();
        const key = normalize(title);
        if (!title || seenIncoming.has(key)) continue;
        seenIncoming.add(key);
        cleanChapters.push(title);
      }

      if (action.mergeIntoSubjectId) {
        const target = state.subjects.find((s) => s.id === action.mergeIntoSubjectId);
        if (target) {
          const existingKeys = new Set(target.chapters.map((c) => normalize(c.title)));
          const chaptersToAppend = cleanChapters
            .filter((title) => !existingKeys.has(normalize(title)))
            .map((title) => ({ id: uid(), title, done: false }));

          if (chaptersToAppend.length === 0) return state;

          return {
            ...state,
            subjects: state.subjects.map((s) =>
              s.id === target.id
                ? { ...s, chapters: [...s.chapters, ...chaptersToAppend] }
                : s
            ),
          };
        }
      }

      const trimmedName = action.name.trim();
      if (!trimmedName) return state;

      return {
        ...state,
        subjects: [
          ...state.subjects,
          {
            id: uid(),
            name: trimmedName,
            color: action.color,
            emoji: action.emoji,
            chapters: cleanChapters.map((title) => ({ id: uid(), title, done: false })),
          },
        ],
      };
    }
    case "deleteSubject":
      return {
        subjects: state.subjects.filter((s) => s.id !== action.id),
        blocks: state.blocks.filter((b) => b.subjectId !== action.id),
        exams: state.exams.filter((e) => e.subjectId !== action.id),
        todos: (state.todos ?? []).map((t) =>
          t.subjectId === action.id ? { ...t, subjectId: "", chapterIds: [] } : t
        ),
      };
    case "addStudyTime": {
      const add = Math.max(0, Math.floor(action.seconds));
      if (add <= 0) return state;
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId
            ? { ...s, studySeconds: (s.studySeconds ?? 0) + add }
            : s
        ),
      };
    }
    case "resetStudyTime":
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId ? { ...s, studySeconds: 0 } : s
        ),
      };

    case "addChapter":
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId
            ? {
              ...s,
              chapters: [...s.chapters, { id: uid(), title: action.title, done: false }],
            }
            : s
        ),
      };
    case "updateChapter": {
      const targetSubject = state.subjects.find((s) => s.id === action.subjectId);
      const oldChapter = targetSubject?.chapters.find((c) => c.id === action.chapterId);
      const oldTitle = oldChapter?.title;

      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId
            ? {
              ...s,
              chapters: s.chapters.map((c) =>
                c.id === action.chapterId ? { ...c, title: action.title } : c
              ),
            }
            : s
        ),
        blocks:
          oldTitle && oldTitle !== action.title
            ? state.blocks.map((b) =>
              b.subjectId === action.subjectId && b.topic === oldTitle
                ? { ...b, topic: action.title }
                : b
            )
            : state.blocks,
      };
    }
    case "toggleChapter":
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId
            ? {
              ...s,
              chapters: s.chapters.map((c) =>
                c.id === action.chapterId ? { ...c, done: !c.done } : c
              ),
            }
            : s
        ),
      };
    case "deleteChapter":
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.subjectId
            ? { ...s, chapters: s.chapters.filter((c) => c.id !== action.chapterId) }
            : s
        ),
        exams: state.exams.map((e) => ({
          ...e,
          chapterIds: e.chapterIds.filter((id) => id !== action.chapterId),
        })),
        todos: (state.todos ?? []).map((t) =>
          t.chapterIds?.includes(action.chapterId)
            ? { ...t, chapterIds: t.chapterIds.filter((id) => id !== action.chapterId) }
            : t
        ),
      };

    case "saveBlock":
      return { ...state, blocks: upsert(state.blocks, action.block) };
    case "deleteBlock":
      return { ...state, blocks: state.blocks.filter((b) => b.id !== action.id) };

    case "saveExam":
      return { ...state, exams: upsert(state.exams, action.exam) };
    case "saveExams": {
      if (action.exams.length === 0) return state;
      let nextExams = state.exams;
      for (const exam of action.exams) {
        nextExams = upsert(nextExams, exam);
      }
      return { ...state, exams: nextExams };
    }
    case "deleteExam":
      return { ...state, exams: state.exams.filter((e) => e.id !== action.id) };

    case "addTodo": {
      const title = action.title.trim();
      if (!title) return state;
      const todos = state.todos ?? [];
      const cleanChapterIds = Array.isArray(action.chapterIds)
        ? Array.from(new Set(action.chapterIds.filter(Boolean)))
        : [];
      return {
        ...state,
        todos: [
          ...todos,
          {
            id: uid(),
            date: action.date,
            subjectId: action.subjectId,
            chapterIds: action.subjectId ? cleanChapterIds : [],
            title,
            done: false,
          },
        ],
      };
    }
    case "toggleTodo":
      return {
        ...state,
        todos: (state.todos ?? []).map((t) =>
          t.id === action.id ? { ...t, done: !t.done } : t
        ),
      };
    case "toggleBlockTodo": {
      const todos = state.todos ?? [];
      const existing = todos.find(
        (t) => t.date === action.date && t.sourceBlockId === action.blockId
      );
      if (existing) {
        return {
          ...state,
          todos: todos.map((t) =>
            t.id === existing.id ? { ...t, done: !t.done } : t
          ),
        };
      }
      return {
        ...state,
        todos: [
          ...todos,
          {
            id: uid(),
            date: action.date,
            subjectId: action.subjectId,
            title: action.title,
            done: true,
            sourceBlockId: action.blockId,
          },
        ],
      };
    }
    case "deleteTodo":
      return {
        ...state,
        todos: (state.todos ?? []).filter((t) => t.id !== action.id),
      };

    case "savePracticeLog": {
      const logs = state.practiceLogs ?? [];
      const exists = logs.some((l) => l.paperId === action.log.paperId);
      return {
        ...state,
        practiceLogs: exists
          ? logs.map((l) => (l.paperId === action.log.paperId ? action.log : l))
          : [...logs, action.log],
      };
    }
    case "deletePracticeLog":
      return {
        ...state,
        practiceLogs: (state.practiceLogs ?? []).filter((l) => l.paperId !== action.paperId),
      };
  }
}

export type SyncStatus = "idle" | "saving" | "saved" | "error";

interface StoreValue {
  state: StudyState;
  dispatch: React.Dispatch<Action>;
  /** false until initial state has been loaded */
  hydrated: boolean;
  syncStatus: SyncStatus;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StudyStoreProvider({ children }: { children: ReactNode }) {
  const { data: session, status: sessionStatus } = useSession();
  const userId = session?.user?.id;
  const storageKey = userId ? `${BASE_STORAGE_KEY}:${userId}` : BASE_STORAGE_KEY;

  const [state, rawDispatch] = useReducer(reducer, empty);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const isDirtyRef = useRef(false);

  const dispatch: React.Dispatch<Action> = (action) => {
    if (action.type !== "hydrate") {
      isDirtyRef.current = true;
    }
    rawDispatch(action);
  };

  useEffect(() => {
    if (sessionStatus === "loading") return;

    let cancelled = false;
    isDirtyRef.current = false;

    async function loadInitialState() {
      // 1. Read local cache first for fast fallback
      let localLoaded: StudyState | null = null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) localLoaded = JSON.parse(raw) as StudyState;
      } catch {
        localLoaded = null;
      }

      // 2. If signed in, fetch from PostgreSQL database
      if (userId) {
        try {
          const res = await fetch("/api/study", { cache: "no-store" });
          if (res.ok) {
            const data = (await res.json()) as { state?: StudyState | null };
            if (!cancelled && data.state) {
              rawDispatch({ type: "hydrate", state: data.state });
              setHydrated(true);
              setSyncStatus("saved");
              try {
                localStorage.setItem(storageKey, JSON.stringify(data.state));
              } catch {
                /* ignore storage errors */
              }
              return;
            }
          }
        } catch {
          // Fall back to local cache if offline
        }
      }

      if (!cancelled) {
        rawDispatch({ type: "hydrate", state: localLoaded ?? createSeedState() });
        setHydrated(true);
      }
    }

    loadInitialState();

    return () => {
      cancelled = true;
    };
  }, [userId, sessionStatus, storageKey]);

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* storage full or disabled — keep working in memory */
    }

    if (!userId || !isDirtyRef.current) return;

    const controller = new AbortController();
    setSyncStatus("saving");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/study", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state }),
          signal: controller.signal,
        });
        if (res.ok) {
          isDirtyRef.current = false;
          setSyncStatus("saved");
        } else {
          setSyncStatus("error");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setSyncStatus("error");
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [state, hydrated, userId, storageKey]);

  return (
    <StoreContext.Provider value={{ state, dispatch, hydrated, syncStatus }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStudyStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStudyStore must be used inside <StudyStoreProvider>");
  return ctx;
}

"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock,
  ExternalLink,
  FileText,
  Search,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import { getSubjectColor } from "@/lib/colors";
import {
  EXAM_BANK_CATEGORIES,
  EXAM_BANK_SUBJECTS,
  filterExamBankSubjects,
  getExamBankStats,
  type ExamBankCategory,
  type ExamBankPaper,
  type ExamBankSubject,
} from "@/lib/exam-bank";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import type { ExamPracticeLog } from "@/types/study";
import { PracticeExamModal } from "./PracticeExamModal";
import { MiniQuizModal } from "./MiniQuizModal";

export function ExamBankView() {
  const { state, dispatch } = useStudyStore();
  const [category, setCategory] = useState<ExamBankCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [activePaper, setActivePaper] = useState<{
    subject: ExamBankSubject;
    paper: ExamBankPaper;
  } | null>(null);
  const [quizSubject, setQuizSubject] = useState<ExamBankSubject | null>(null);

  const practiceLogs = state.practiceLogs ?? [];
  const logByPaperId = useMemo(
    () => new Map<string, ExamPracticeLog>(practiceLogs.map((l) => [l.paperId, l])),
    [practiceLogs]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<ExamBankCategory | "all", number> = {
      all: EXAM_BANK_SUBJECTS.length,
      tgat: 0,
      tpat: 0,
      alevel: 0,
    };
    for (const item of EXAM_BANK_SUBJECTS) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredSubjects = useMemo(
    () => filterExamBankSubjects(EXAM_BANK_SUBJECTS, category, query),
    [category, query]
  );

  const stats = useMemo(
    () => getExamBankStats(EXAM_BANK_SUBJECTS, practiceLogs),
    [practiceLogs]
  );

  return (
    <div>
      {/* Stats Strip */}
      <dl className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-line-strong bg-sheet px-5 py-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.1)]">
          <dt className="flex items-center gap-2 text-xs font-medium text-ink-muted sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-sage" aria-hidden="true" />
            ฝึกทำข้อสอบแล้ว
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold text-ink sm:text-3xl">
            {stats.practicedCount}
            <span className="text-sm font-normal text-ink-muted">/{stats.totalPapers} ชุด</span>
          </dd>
        </div>

        <div className="rounded-xl border border-line-strong bg-sheet px-5 py-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.1)]">
          <dt className="flex items-center gap-2 text-xs font-medium text-ink-muted sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />
            คะแนนเฉลี่ยรวม
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold text-ink sm:text-3xl">
            {stats.avgPct !== null ? `${stats.avgPct}%` : "–"}
          </dd>
        </div>

        <div className="rounded-xl border border-line-strong bg-sheet px-5 py-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.1)]">
          <dt className="flex items-center gap-2 text-xs font-medium text-ink-muted sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-mustard" aria-hidden="true" />
            คะแนนสูงสุดที่เคยทำได้
          </dt>
          <dd className="mt-1.5 flex items-center gap-2 font-mono text-2xl font-semibold text-ink sm:text-3xl">
            {stats.bestPct !== null ? (
              <>
                <Trophy className="h-5 w-5 text-mustard" />
                {stats.bestPct}%
              </>
            ) : (
              "–"
            )}
          </dd>
        </div>
      </dl>

      {/* Filter & Search Bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-line-strong bg-sheet p-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.1)] lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="กรองหมวดคลังข้อสอบ"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              category === "all"
                ? "border-ink bg-ink text-sheet shadow-2xs"
                : "border-line bg-paper text-ink-soft hover:border-line-strong hover:text-ink"
            )}
          >
            ทั้งหมด ({categoryCounts.all})
          </button>
          {EXAM_BANK_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? cn(cat.badgeClass, "shadow-2xs")
                    : "border-line bg-paper text-ink-soft hover:border-line-strong hover:text-ink"
                )}
              >
                {cat.label} ({categoryCounts[cat.id]})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาวิชาข้อสอบ เช่น TGAT2, TPAT3, ฟิสิกส์..."
            aria-label="ค้นหาวิชาในคลังข้อสอบ"
            className={cn(inputClass, "h-9 pl-9 pr-8 text-sm")}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="ล้างคำค้นหา"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Exam Subject Cards */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-sheet px-6 py-16 text-center">
          <p className="font-display text-lg font-bold text-ink">ไม่พบวิชาข้อสอบที่ค้นหา</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setCategory("all");
              setQuery("");
            }}
          >
            แสดงทุกวิชา
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredSubjects.map((subject) => {
            const color = getSubjectColor(subject.color);
            const catMeta = EXAM_BANK_CATEGORIES.find((c) => c.id === subject.category);
            const doneCount = subject.papers.filter((p) => logByPaperId.has(p.id)).length;

            return (
              <article
                key={subject.id}
                className="flex flex-col overflow-hidden rounded-xl border border-line-strong bg-sheet shadow-[0_10px_26px_-22px_rgba(15,23,42,0.14)]"
              >
                <div className={cn("h-1.5", color.solidClass)} style={color.solidStyle} />
                <div className="flex flex-1 flex-col p-5">
                  {/* Top metadata badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {catMeta && (
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            catMeta.badgeClass
                          )}
                        >
                          {catMeta.label}
                        </span>
                      )}
                      <span className="rounded-md bg-paper-deep px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-soft">
                        {subject.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                        <Clock className="h-3 w-3" /> {subject.durationMinutes} นาที
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-ink-muted">
                      ทำแล้ว {doneCount}/{subject.papers.length} ชุด
                    </span>
                  </div>

                  {/* Title & description */}
                  <div className="mt-3 flex items-start gap-2.5">
                    <span className="mt-0.5 text-2xl leading-none select-none" aria-hidden="true">
                      {subject.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg leading-snug font-bold text-ink">
                        {subject.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-soft">{subject.description}</p>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {subject.questionCount} · เต็ม {subject.maxScore} คะแนน
                      </p>
                    </div>
                  </div>

                  {/* Quick action: Interactive Mini-Quiz + Verified Resource Links */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => setQuizSubject(subject)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      ฝึกทำโจทย์จำลอง ({subject.quizQuestions.length} ข้อ)
                    </Button>
                    {subject.resourceLinks.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-paper px-2.5 text-xs font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                      >
                        {res.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>

                  {/* Yearly Papers Tracker */}
                  <div className="mt-4 border-t border-line pt-3.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                      <FileText className="h-3.5 w-3.5" />
                      ชุดข้อสอบรายปี (คลิกเพื่อจับเวลา / บันทึกคะแนน)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {subject.papers.map((paper) => {
                        const log = logByPaperId.get(paper.id);
                        return (
                          <button
                            key={paper.id}
                            type="button"
                            onClick={() => setActivePaper({ subject, paper })}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta",
                              log
                                ? "border-sage/40 bg-sage-tint text-sage-deep hover:bg-sage-tint/80"
                                : "border-line-strong bg-paper text-ink-soft hover:border-terracotta/45 hover:bg-terracotta-tint/35 hover:text-ink"
                            )}
                          >
                            {log && <Check className="h-3 w-3 shrink-0" strokeWidth={3} />}
                            <span>{paper.yearTag}</span>
                            {log && log.score !== null && (
                              <span className="rounded bg-sheet/80 px-1 font-mono text-[11px] font-bold text-sage-deep">
                                {log.score}/{log.maxScore}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activePaper && (
        <PracticeExamModal
          subject={activePaper.subject}
          paper={activePaper.paper}
          existingLog={logByPaperId.get(activePaper.paper.id) ?? null}
          onClose={() => setActivePaper(null)}
          onSave={(log) => {
            dispatch({ type: "savePracticeLog", log });
            setActivePaper(null);
          }}
          onDelete={(paperId) => {
            dispatch({ type: "deletePracticeLog", paperId });
            setActivePaper(null);
          }}
        />
      )}

      {quizSubject && (
        <MiniQuizModal subject={quizSubject} onClose={() => setQuizSubject(null)} />
      )}
    </div>
  );
}

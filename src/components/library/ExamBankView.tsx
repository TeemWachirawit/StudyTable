"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Search,
  X,
} from "lucide-react";
import { useStudyStore } from "@/hooks/use-study-store";
import { getSubjectColor } from "@/lib/colors";
import {
  EXAM_BANK_CATEGORIES,
  EXAM_BANK_SUBJECTS,
  filterExamBankSubjects,
  resolvePaperPdfSource,
  type ExamBankCategory,
  type ExamBankPaper,
  type ExamBankSubject,
} from "@/lib/exam-bank";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import type { ExamPracticeLog } from "@/types/study";
import { ExamPaperWorkspace } from "./ExamPaperWorkspace";

export function ExamBankView() {
  const { state } = useStudyStore();
  const [category, setCategory] = useState<ExamBankCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [activePaper, setActivePaper] = useState<{
    subject: ExamBankSubject;
    paper: ExamBankPaper;
  } | null>(null);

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

  const catalogSummary = useMemo(() => {
    let totalPapers = 0;
    let officialPdfCount = 0;
    for (const s of EXAM_BANK_SUBJECTS) {
      totalPapers += s.papers.length;
      for (const p of s.papers) {
        if (p.pdfUrl) officialPdfCount += 1;
      }
    }
    return {
      totalSubjects: EXAM_BANK_SUBJECTS.length,
      totalPapers,
      officialPdfCount,
    };
  }, []);

  return (
    <div>
      {/* Compact Catalog Summary + Filter & Search Bar */}
      <div className="mb-8 space-y-3 rounded-2xl border border-line bg-sheet p-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.1)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs text-ink-soft">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              ทั้งหมด <strong className="font-mono text-ink">{catalogSummary.totalSubjects}</strong> วิชา
            </span>
            <span className="hidden h-3 w-px bg-line sm:inline-block" aria-hidden="true" />
            <span>
              ชุดข้อสอบ <strong className="font-mono text-ink">{catalogSummary.totalPapers}</strong> ชุด
            </span>
            <span className="hidden h-3 w-px bg-line sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-terracotta-deep">
              <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              PDF จริงพร้อมเฉลย <strong className="font-mono">{catalogSummary.officialPdfCount}</strong> ชุด (TCAS69)
            </span>
          </div>
          <span className="hidden text-[11px] text-ink-muted md:inline">
            กดที่การ์ดข้อสอบเพื่อเปิด PDF เต็มจอพร้อมนาฬิกาจับเวลา
          </span>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="กรองหมวดคลังข้อสอบ"
          className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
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
                  "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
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
            placeholder="ค้นหาวิชาหรือชุดข้อสอบ เช่น TGAT2, ฟิสิกส์..."
            aria-label="ค้นหาวิชาในคลังข้อสอบ"
            className={cn(inputClass, "h-10 pl-9 pr-8 text-base sm:h-9 sm:text-sm")}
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
      </div>

      {/* Subject Shelf Rows (1 row per subject, PDF-style Exam Cards underneath) */}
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
        <div className="divide-y divide-line">
          {filteredSubjects.map((subject) => {
            const color = getSubjectColor(subject.color);
            const catMeta = EXAM_BANK_CATEGORIES.find((c) => c.id === subject.category);
            const doneCount = subject.papers.filter((p) => logByPaperId.has(p.id)).length;

            return (
              <section
                key={subject.id}
                aria-labelledby={`exam-subject-${subject.id}`}
                className="space-y-4 py-8 first:pt-0 last:pb-0"
              >
                {/* Subject Row Header */}
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn("mt-1 h-8 w-1.5 shrink-0 rounded-full", color.solidClass)}
                      style={color.solidStyle}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xl leading-none select-none" aria-hidden="true">
                          {subject.emoji}
                        </span>
                        <h2
                          id={`exam-subject-${subject.id}`}
                          className="font-display text-lg font-bold text-ink sm:text-xl"
                        >
                          {subject.name}
                        </h2>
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
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-muted">
                        <span className="text-ink-soft">{subject.description}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3" /> {subject.durationMinutes} นาที
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {subject.questionCount} ({subject.maxScore} คะแนน)
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-4 sm:pl-0">
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      ทำแล้ว <strong className="text-ink">{doneCount}</strong>/{subject.papers.length} ชุด
                    </span>
                    {subject.resourceLinks.slice(0, 2).map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-sheet px-2.5 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                      >
                        {res.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* Exam Cards Row */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {subject.papers.map((paper) => {
                    const log = logByPaperId.get(paper.id) ?? null;
                    const hasPdf = Boolean(resolvePaperPdfSource(paper, log));

                    return (
                      <button
                        key={paper.id}
                        type="button"
                        onClick={() => setActivePaper({ subject, paper })}
                        className={cn(
                          "group relative flex flex-col justify-between overflow-hidden rounded-xl border bg-sheet text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta",
                          log
                            ? "border-sage/45 shadow-[0_8px_20px_-18px_rgba(13,148,136,0.35)]"
                            : "border-line-strong shadow-[0_8px_20px_-18px_rgba(15,23,42,0.14)] hover:border-terracotta/50"
                        )}
                      >
                        {/* Top color accent bar */}
                        <div className={cn("h-1 w-full", color.solidClass)} style={color.solidStyle} />

                        {/* PDF-style miniature paper preview */}
                        <div className="flex flex-1 flex-col p-3.5">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                                hasPdf
                                  ? "border-terracotta/30 bg-terracotta-tint text-terracotta-deep"
                                  : paper.isOfficialBlueprint
                                    ? "border-mustard/35 bg-mustard-tint text-mustard-deep"
                                    : "border-line bg-paper text-ink-soft group-hover:border-terracotta/30 group-hover:text-terracotta-deep"
                              )}
                            >
                              <FileText className="h-4.5 w-4.5" />
                            </span>

                            <span
                              className={cn(
                                "rounded-md px-1.5 py-0.5 font-mono text-[11px] leading-none font-bold",
                                hasPdf
                                  ? "bg-terracotta-tint text-terracotta-deep"
                                  : paper.isOfficialBlueprint
                                    ? "bg-mustard-tint text-mustard-deep"
                                    : "bg-paper-deep text-ink-muted"
                              )}
                            >
                              {hasPdf ? "PDF" : paper.isOfficialBlueprint ? "ทปอ." : "Mock"}
                            </span>
                          </div>

                          <div className="mt-3">
                            <p className="font-display text-base leading-tight font-bold text-ink group-hover:text-terracotta-deep">
                              {paper.yearTag}
                            </p>
                            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-soft">
                              {paper.label}
                            </p>
                          </div>

                          {/* Subtle paper lines decoration */}
                          <div className="mt-3 space-y-1 opacity-40" aria-hidden="true">
                            <div className="h-1 w-4/5 rounded-full bg-line-strong" />
                            <div className="h-1 w-3/5 rounded-full bg-line" />
                          </div>
                        </div>

                        {/* Bottom footer status */}
                        <div
                          className={cn(
                            "flex items-center justify-between gap-1.5 border-t px-3.5 py-2 text-[11px] font-semibold",
                            log
                              ? "border-sage/25 bg-sage-tint/60 text-sage-deep"
                              : "border-line bg-paper/70 text-ink-muted group-hover:bg-terracotta-tint/40 group-hover:text-terracotta-deep"
                          )}
                        >
                          {log ? (
                            <>
                              <span className="inline-flex items-center gap-1">
                                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />
                                ทำแล้ว
                              </span>
                              {log.score !== null && (
                                <span className="font-mono font-bold">
                                  {log.score}/{log.maxScore}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <span>เปิดข้อสอบ</span>
                              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {activePaper && (
        <ExamPaperWorkspace
          subject={activePaper.subject}
          paper={activePaper.paper}
          existingLog={logByPaperId.get(activePaper.paper.id) ?? null}
          onClose={() => setActivePaper(null)}
        />
      )}
    </div>
  );
}

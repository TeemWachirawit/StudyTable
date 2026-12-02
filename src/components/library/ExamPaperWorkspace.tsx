"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  FileUp,
  Link2,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Timer,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { formatClock } from "@/lib/study";
import {
  resolvePaperPdfSource,
  toEmbeddablePdfUrl,
  type ExamBankPaper,
  type ExamBankSubject,
} from "@/lib/exam-bank";
import { cn } from "@/lib/utils";
import type { ExamPracticeLog } from "@/types/study";
import { PdfCanvasViewer } from "./PdfCanvasViewer";

interface Props {
  subject: ExamBankSubject;
  paper: ExamBankPaper;
  existingLog?: ExamPracticeLog | null;
  onClose: () => void;
}

type WorkspaceMode = "paper" | "pdf";
const CHOICE_LABELS = ["ก", "ข", "ค", "ง", "จ"];

const ZOOM_LEVELS = [85, 100, 115, 130] as const;

export function ExamPaperWorkspace({
  subject,
  paper,
  existingLog = null,
  onClose,
}: Props) {
  const initialEmbed = resolvePaperPdfSource(paper, existingLog);
  const [mode, setMode] = useState<WorkspaceMode>(initialEmbed ? "pdf" : "paper");
  const [zoom, setZoom] = useState<number>(100);

  // Countdown timer (real exam duration — paused by default until user starts)
  const initialSeconds = subject.durationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);

  // Paper mode interactive answers
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  // Local PDF upload & URL embed
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string>("");
  const [customUrl, setCustomUrl] = useState(existingLog?.customUrl ?? "");
  const [urlError, setUrlError] = useState("");
  const [showPdfControls, setShowPdfControls] = useState(!initialEmbed);
  const [headerHidden, setHeaderHidden] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lock body scroll & Escape to close
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Cleanup local object URL on unmount or replace
  useEffect(() => {
    return () => {
      if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    };
  }, [localPdfUrl]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  const activePdfUrl = useMemo(() => {
    if (localPdfUrl) return localPdfUrl;
    const fromCustom = toEmbeddablePdfUrl(customUrl);
    if (fromCustom) return fromCustom;
    return paper.pdfUrl ? toEmbeddablePdfUrl(paper.pdfUrl) : null;
  }, [localPdfUrl, customUrl, paper.pdfUrl]);

  const iframePdfUrl = useMemo(() => {
    if (!activePdfUrl) return null;
    // Hide left thumbnail sidebar & fit width in Chrome/Edge native PDF viewer
    if (
      !activePdfUrl.includes("drive.google.com") &&
      !activePdfUrl.startsWith("blob:") &&
      !activePdfUrl.includes("#")
    ) {
      return `${activePdfUrl}#navpanes=0&view=FitH`;
    }
    return activePdfUrl;
  }, [activePdfUrl]);

  const questions = subject.quizQuestions;
  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const quizPct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const handleLocalFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    const objectUrl = URL.createObjectURL(file);
    setLocalPdfUrl(objectUrl);
    setLocalPdfName(file.name);
    setMode("pdf");
    setShowPdfControls(false);
  };

  const handleGradePaper = () => {
    setSubmitted(true);
    setRunning(false);
  };

  const handleResetPaper = () => {
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(initialSeconds);
    setRunning(true);
  };

  const isLowTime = secondsLeft > 0 && secondsLeft <= 300; // <= 5 mins

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ห้องทำข้อสอบ ${subject.name} ${paper.yearTag}`}
      className="fixed inset-0 z-[100] flex flex-col bg-paper"
    >
      {/* ── Sticky Top Exam Bar with Live Timer (collapsible for full-screen PDF) ── */}
      {headerHidden ? (
        <div className="pointer-events-none fixed top-2 left-1/2 z-20 -translate-x-1/2 print:hidden">
          <button
            type="button"
            onClick={() => setHeaderHidden(false)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-line-strong bg-sheet/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-md backdrop-blur-md transition-colors hover:bg-paper"
          >
            <Timer className="h-3.5 w-3.5 text-terracotta" />
            <span className="font-mono font-bold">{formatClock(secondsLeft)}</span>
            <span className="text-ink-muted">·</span>
            <span>แสดงแถบ</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
      <header className="flex flex-nowrap items-center justify-between gap-2 border-b border-line bg-sheet px-2.5 py-2 shadow-xs sm:px-5 print:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-[16rem] sm:flex-initial lg:max-w-sm">
          <span className="shrink-0 text-base leading-none select-none sm:text-xl" aria-hidden="true">
            {subject.emoji}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-xs font-bold text-ink sm:text-base">
              {subject.name} · <span className="text-terracotta-deep">{paper.yearTag}</span>
            </h2>
            <p className="hidden truncate text-[11px] text-ink-muted xl:block">
              {paper.label} · {subject.questionCount} · เต็ม {subject.maxScore} คะแนน
            </p>
          </div>
        </div>

        {/* Center: Live Countdown Timer */}
        <div
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1 sm:gap-2 sm:px-3",
            secondsLeft === 0
              ? "border-danger/40 bg-danger-tint text-danger-deep"
              : isLowTime
                ? "border-mustard/50 bg-mustard-tint text-mustard-deep"
                : "border-line bg-paper text-ink"
          )}
        >
          <Timer className="hidden h-4 w-4 shrink-0 text-terracotta sm:block" />
          <span className="font-mono text-sm font-bold tracking-tight sm:text-lg">
            {formatClock(secondsLeft)}
          </span>
          <div className="flex items-center gap-1 border-l border-line pl-1.5 sm:ml-1 sm:pl-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              disabled={secondsLeft === 0}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-terracotta px-2 text-xs font-semibold text-sheet transition-opacity hover:opacity-90 disabled:opacity-40 sm:px-2.5"
              aria-label={running ? "หยุดเวลาชั่วคราว" : "เริ่มจับเวลา"}
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{running ? "พัก" : "เริ่ม"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(initialSeconds);
              }}
              className="hidden rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-paper-deep hover:text-ink sm:inline-flex"
              aria-label="รีเซ็ตเวลาสอบ"
              title="รีเซ็ตเวลาสอบ"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Mode Toggle + PDF Controls + Hide Bar + Close */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {mode === "pdf" && activePdfUrl && (
            <>
              <button
                type="button"
                onClick={() => setShowPdfControls((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors sm:px-2.5",
                  showPdfControls
                    ? "border-terracotta/40 bg-terracotta-tint text-terracotta-deep"
                    : "border-line bg-paper text-ink-soft hover:bg-paper-deep hover:text-ink"
                )}
              >
                <FileUp className="h-3.5 w-3.5" />
                <span className="hidden md:inline">เปลี่ยน PDF</span>
              </button>
              {!localPdfUrl && (
                <a
                  href={activePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="เปิดไฟล์ PDF ในแท็บใหม่"
                  className="hidden h-8 items-center gap-1 rounded-lg border border-line bg-paper px-2 text-xs font-semibold text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink sm:inline-flex"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </>
          )}

          <div className="hidden items-center rounded-lg bg-paper-deep/80 p-0.5 text-xs sm:flex">
            <button
              type="button"
              onClick={() => setMode("paper")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors",
                mode === "paper" ? "bg-sheet text-ink shadow-2xs" : "text-ink-muted hover:text-ink"
              )}
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">กระดาษข้อสอบ</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("pdf")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors",
                mode === "pdf" ? "bg-sheet text-ink shadow-2xs" : "text-ink-muted hover:text-ink"
              )}
            >
              <FileUp className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">PDF</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHeaderHidden(true)}
            title="ซ่อนแถบด้านบนเพื่อดูเต็มจอ"
            aria-label="ซ่อนแถบด้านบน"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-paper-deep hover:text-ink"
          >
            <ChevronUp className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-paper-deep hover:text-ink"
            aria-label="ออกจากห้องทำข้อสอบ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>
      )}

      {/* ── Main Workspace ────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Main: A4 Exam Paper Reader OR Full-bleed Embedded PDF Viewer */}
        <div
          className={cn(
            "min-w-0 flex-1 overflow-y-auto bg-zinc-200/80 dark:bg-zinc-950/85",
            mode === "pdf" && activePdfUrl ? "flex flex-col p-0" : "p-4 sm:p-6 lg:p-8"
          )}
        >
          {mode === "paper" ? (
            <div className="mx-auto max-w-3xl space-y-3">
              {/* PDF Reader-style floating toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line-strong bg-sheet/95 px-3.5 py-2 text-xs shadow-xs backdrop-blur-sm print:hidden">
                <div className="flex items-center gap-1.5 text-ink-soft">
                  <FileText className="h-3.5 w-3.5 text-terracotta" />
                  <span className="font-mono font-semibold text-ink">
                    {subject.code}-{paper.yearTag}.pdf
                  </span>
                  <span className="hidden text-ink-muted sm:inline">· หน้า 1 / 1</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5 rounded-lg border border-line bg-paper p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => {
                          const idx = ZOOM_LEVELS.indexOf(z as (typeof ZOOM_LEVELS)[number]);
                          return idx > 0 ? ZOOM_LEVELS[idx - 1] : z;
                        })
                      }
                      disabled={zoom <= ZOOM_LEVELS[0]}
                      aria-label="ซูมออก"
                      className="rounded p-1 text-ink-soft hover:bg-sheet hover:text-ink disabled:opacity-40"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono text-[11px] font-semibold text-ink">
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => {
                          const idx = ZOOM_LEVELS.indexOf(z as (typeof ZOOM_LEVELS)[number]);
                          return idx >= 0 && idx < ZOOM_LEVELS.length - 1 ? ZOOM_LEVELS[idx + 1] : z;
                        })
                      }
                      disabled={zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
                      aria-label="ซูมเข้า"
                      className="rounded p-1 text-ink-soft hover:bg-sheet hover:text-ink disabled:opacity-40"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1.5 font-semibold text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">พิมพ์ / PDF</span>
                  </button>
                </div>
              </div>

              <div
                className="origin-top rounded-sm border border-zinc-300 bg-white p-6 text-slate-900 shadow-xl transition-transform sm:p-10"
                style={{
                  transform: zoom === 100 ? undefined : `scale(${zoom / 100})`,
                }}
              >
              {/* Official-style Thai Exam Cover Header */}
              <div className="border-b-2 border-slate-900 pb-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold tracking-widest text-slate-500 uppercase">
                      STUDYTABLE EXAM SHEET · {subject.code}
                    </p>
                    <h1 className="mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
                      แบบทดสอบแนวข้อสอบ {subject.name}
                    </h1>
                    <p className="mt-1 text-xs text-slate-600">
                      ชุด: {paper.label} ({paper.yearTag}) · เวลาสอบมาตรฐาน {subject.durationMinutes} นาที ·
                      คะแนนเต็ม {subject.maxScore} คะแนน
                    </p>
                  </div>

                  <div className="flex items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" /> พิมพ์ / PDF
                    </button>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <strong>คำชี้แจง:</strong> กดเลือกตัวเลือกคำตอบที่ถูกต้องที่สุดในแต่ละข้อได้เลยบนหน้ากระดาษนี้
                  เมื่อทำครบแล้วกดปุ่ม <strong>&ldquo;ส่งกระดาษคำตอบและตรวจเฉลย&rdquo;</strong> ด้านล่าง
                  หรือสลับไปแท็บ <strong>&ldquo;เปิดไฟล์ PDF&rdquo;</strong> หากต้องการเปิดไฟล์ข้อสอบ PDF ของตัวเองคู่กับนาฬิกาจับเวลา
                </div>
              </div>

              {/* Submitted Result Banner inside Paper */}
              {submitted && (
                <div
                  className={cn(
                    "mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3.5",
                    quizPct >= 70
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-amber-300 bg-amber-50 text-amber-900"
                  )}
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide">ผลการตรวจกระดาษคำตอบ</p>
                    <p className="mt-0.5 font-mono text-2xl font-bold">
                      ได้ {correctCount}/{questions.length} ข้อ ({quizPct}%)
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleResetPaper} className="gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" /> ทำชุดนี้อีกครั้ง
                  </Button>
                </div>
              )}

              {/* Exam Questions — A4 PDF Paper Layout */}
              <ol className="mt-6 space-y-7">
                {questions.map((q, qIdx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;

                  return (
                    <li
                      key={q.id}
                      className="border-b border-slate-200 pb-6 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm leading-relaxed font-semibold text-slate-900 sm:text-[15px]">
                          <span className="mr-2 inline-block font-mono font-bold text-slate-500">
                            {qIdx + 1}.
                          </span>
                          <span className="whitespace-pre-line">{q.prompt}</span>
                        </p>
                        <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {q.topic}
                        </span>
                      </div>

                      <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
                        {q.choices.map((choice, cIdx) => {
                          const isSelected = chosen === cIdx;
                          const isRightChoice = cIdx === q.correctIndex;

                          let styleClass =
                            "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50";
                          if (submitted) {
                            if (isRightChoice) {
                              styleClass =
                                "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950";
                            } else if (isSelected && !isRightChoice) {
                              styleClass =
                                "border-rose-400 bg-rose-50 text-rose-900 line-through";
                            } else {
                              styleClass = "border-slate-200 bg-white text-slate-400";
                            }
                          } else if (isSelected) {
                            styleClass =
                              "border-terracotta bg-terracotta-tint/50 font-semibold text-slate-950 ring-1 ring-terracotta/40";
                          }

                          return (
                            <button
                              key={cIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: cIdx }))
                              }
                              className={cn(
                                "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                                styleClass
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                                  submitted && isRightChoice
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : submitted && isSelected && !isRightChoice
                                      ? "border-rose-500 bg-rose-500 text-white"
                                      : isSelected
                                        ? "border-terracotta bg-terracotta text-white"
                                        : "border-slate-300 bg-slate-50 text-slate-600"
                                )}
                              >
                                {CHOICE_LABELS[cIdx] ?? cIdx + 1}
                              </span>
                              <span className="leading-snug">{choice}</span>
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                          <span className="mr-2 inline-flex items-center gap-1 font-bold">
                            {isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" /> ถูกต้อง
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-700">
                                <XCircle className="h-3.5 w-3.5" /> เฉลย ({CHOICE_LABELS[q.correctIndex]})
                              </span>
                            )}
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {/* Paper Footer Submit Bar */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 print:hidden">
                <p className="text-xs text-slate-500">
                  ตอบแล้ว <strong className="font-mono text-slate-900">{answeredCount}/{questions.length}</strong> ข้อ
                </p>
                {!submitted ? (
                  <Button onClick={handleGradePaper} disabled={answeredCount === 0}>
                    ส่งกระดาษคำตอบและตรวจเฉลย
                  </Button>
                ) : (
                  <Button variant="outline" onClick={handleResetPaper} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" /> ทำใหม่อีกครั้ง
                  </Button>
                )}
              </div>
            </div>
            </div>
          ) : (
            /* ── Full-bleed Embedded PDF Viewer Mode ──────────────────── */
            <div
              className={cn(
                "flex h-full flex-col",
                activePdfUrl ? "w-full" : "mx-auto max-w-4xl gap-3"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={handleLocalFilePick}
                className="hidden"
              />

              {/* PDF Source Controls (hidden by default when PDF is already loaded) */}
              {(showPdfControls || !activePdfUrl) && (
                <div
                  className={cn(
                    "flex flex-col gap-2.5 border-line-strong bg-sheet px-4 py-3",
                    activePdfUrl ? "border-b" : "rounded-xl border"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="gap-1.5"
                      >
                        <FileUp className="h-4 w-4" />
                        เลือกไฟล์ PDF จากเครื่อง
                      </Button>
                      {localPdfName && (
                        <span className="rounded-md bg-sage-tint px-2 py-1 text-xs font-semibold text-sage-deep">
                          📄 {localPdfName}
                        </span>
                      )}
                      {activePdfUrl && !localPdfUrl && (
                        <a
                          href={activePdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-terracotta/35 bg-terracotta-tint px-2.5 text-xs font-semibold text-terracotta-deep transition-colors hover:bg-terracotta-tint/80"
                        >
                          เปิดไฟล์ PDF เต็มจอ
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {subject.resourceLinks.map((res) => (
                        <a
                          key={res.url}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink-soft transition-colors hover:text-ink"
                        >
                          {res.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Inline Google Drive / PDF URL input */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                    <div className="relative min-w-0 flex-1">
                      <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                      <input
                        type="url"
                        placeholder="หรือวางลิงก์ Google Drive / ลิงก์ไฟล์ .pdf ที่นี่เพื่อเปิดอ่าน..."
                        aria-label="ลิงก์ PDF หรือ Google Drive"
                        value={customUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomUrl(val);
                          if (localPdfUrl) {
                            URL.revokeObjectURL(localPdfUrl);
                            setLocalPdfUrl(null);
                            setLocalPdfName("");
                          }
                          if (val.trim() && !toEmbeddablePdfUrl(val)) {
                            setUrlError("กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ http://");
                          } else {
                            setUrlError("");
                          }
                        }}
                        className={cn(inputClass, "h-8 pl-8 text-xs")}
                      />
                    </div>
                    {urlError && <p className="w-full text-xs font-medium text-danger-deep">{urlError}</p>}
                  </div>
                </div>
              )}

              {activePdfUrl ? (
                activePdfUrl.includes("drive.google.com") ? (
                  <div className="relative min-h-0 flex-1 bg-zinc-900">
                    <iframe
                      src={iframePdfUrl ?? activePdfUrl}
                      title={`PDF ข้อสอบ ${subject.name} ${paper.yearTag}`}
                      className="h-full w-full border-0"
                    />
                  </div>
                ) : (
                  <div className="min-h-0 flex-1">
                    <PdfCanvasViewer
                      url={activePdfUrl}
                      title={`${subject.code} · ${paper.yearTag}`}
                      isBlob={Boolean(localPdfUrl)}
                    />
                  </div>
                )
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line-strong bg-sheet px-6 py-16 text-center">
                  <FileUp className="h-10 w-10 text-terracotta/80" />
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">
                    เปิดไฟล์ PDF ข้อสอบคู่กับนาฬิกาจับเวลา
                  </h3>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-soft">
                    กดปุ่ม <strong>&ldquo;เลือกไฟล์ PDF จากเครื่อง&rdquo;</strong> เพื่อเปิดไฟล์ข้อสอบ PDF ของคุณตรงนี้ทันที
                    หรือวางลิงก์ <strong>Google Drive / PDF</strong> ในช่องด้านบน แล้วจับเวลาทำข้อสอบได้เลย
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button onClick={() => fileInputRef.current?.click()} className="gap-1.5">
                      <FileUp className="h-4 w-4" /> เลือกไฟล์ PDF
                    </Button>
                    <Button variant="outline" onClick={() => setMode("paper")}>
                      กลับไปทำแบบทดสอบในเว็บ
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

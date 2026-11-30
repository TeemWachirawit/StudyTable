"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/study";
import type { ExamBankSubject } from "@/lib/exam-bank";
import { cn } from "@/lib/utils";

interface Props {
  subject: ExamBankSubject;
  onClose: () => void;
}

const CHOICE_LABELS = ["ก", "ข", "ค", "ง", "จ"];

export function MiniQuizModal({ subject, onClose }: Props) {
  const questions = subject.quizQuestions;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const selectChoice = (choiceIdx: number) => {
    if (submitted || !currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceIdx }));
  };

  const resetQuiz = () => {
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
    setElapsedSeconds(0);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${subject.emoji} ฝึกทำโจทย์จำลอง · ${subject.code}`}
      footer={
        submitted ? (
          <>
            <Button variant="outline" onClick={resetQuiz} className="mr-auto gap-1.5">
              <RotateCcw className="h-4 w-4" /> ทำใหม่อีกครั้ง
            </Button>
            <Button onClick={onClose}>เสร็จสิ้น</Button>
          </>
        ) : (
          <>
            <div className="mr-auto flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> ก่อนหน้า
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === questions.length - 1}
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                ถัดไป <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button onClick={() => setSubmitted(true)} disabled={answeredCount === 0}>
              ส่งคำตอบ ({answeredCount}/{questions.length})
            </Button>
          </>
        )
      }
    >
      {submitted ? (
        <div className="space-y-4">
          {/* Score summary banner */}
          <div
            className={cn(
              "rounded-xl border p-4 text-center",
              scorePct >= 70
                ? "border-sage/35 bg-sage-tint text-sage-deep"
                : "border-mustard/40 bg-mustard-tint text-mustard-deep"
            )}
          >
            <p className="text-xs font-semibold uppercase tracking-wide">ผลคะแนนฝึกทำโจทย์จำลอง</p>
            <p className="mt-1 font-mono text-3xl font-bold text-ink">
              {correctCount}/{questions.length} ข้อ ({scorePct}%)
            </p>
            <p className="mt-1 text-xs opacity-85">ใช้เวลา {formatClock(elapsedSeconds)}</p>
          </div>

          {/* Detailed review list */}
          <ol className="space-y-3">
            {questions.map((q, idx) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <li
                  key={q.id}
                  className="rounded-xl border border-line bg-paper/60 p-3.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-paper-deep px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                      ข้อ {idx + 1} · {q.topic}
                    </span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage-deep">
                        <CheckCircle2 className="h-4 w-4" /> ถูกต้อง
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger-deep">
                        <XCircle className="h-4 w-4" />{" "}
                        {userChoice === undefined ? "ไม่ได้ตอบ" : "ยังไม่ถูก"}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-line font-medium text-ink">{q.prompt}</p>
                  <div className="mt-2 space-y-1 text-xs">
                    {userChoice !== undefined && !isCorrect && (
                      <p className="text-danger-deep">
                        คำตอบของคุณ: ({CHOICE_LABELS[userChoice]}) {q.choices[userChoice]}
                      </p>
                    )}
                    <p className="font-semibold text-sage-deep">
                      เฉลย: ({CHOICE_LABELS[q.correctIndex]}) {q.choices[q.correctIndex]}
                    </p>
                  </div>
                  <p className="mt-2 rounded-lg border border-line bg-sheet px-3 py-2 text-xs leading-relaxed text-ink-soft">
                    💡 {q.explanation}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-4">
          {/* Top bar: question nav + elapsed clock */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const hasAns = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors",
                      isCurrent
                        ? "border-terracotta bg-terracotta text-sheet"
                        : hasAns
                          ? "border-sage/40 bg-sage-tint text-sage-deep"
                          : "border-line-strong bg-paper text-ink-soft hover:text-ink"
                    )}
                    aria-label={`ไปข้อที่ ${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-paper-deep px-2.5 py-1 font-mono text-xs font-medium text-ink-soft">
              <Clock className="h-3.5 w-3.5 text-terracotta" />
              {formatClock(elapsedSeconds)}
            </span>
          </div>

          {/* Question card */}
          <div className="rounded-xl border border-line bg-paper/60 p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-deep">
              <Sparkles className="h-3.5 w-3.5" />
              ข้อ {currentIndex + 1} จาก {questions.length} · {currentQuestion.topic}
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed font-semibold text-ink">
              {currentQuestion.prompt}
            </p>
          </div>

          {/* Choices */}
          <div className="space-y-2">
            {currentQuestion.choices.map((choice, idx) => {
              const selected = answers[currentQuestion.id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectChoice(idx)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta",
                    selected
                      ? "border-terracotta bg-terracotta-tint/50 font-semibold text-ink"
                      : "border-line-strong bg-sheet text-ink-soft hover:border-ink-muted hover:bg-paper hover:text-ink"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold",
                      selected
                        ? "border-terracotta bg-terracotta text-sheet"
                        : "border-line-strong bg-paper text-ink-soft"
                    )}
                  >
                    {CHOICE_LABELS[idx] ?? idx + 1}
                  </span>
                  <span className="leading-snug">{choice}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

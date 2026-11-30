"use client";

import { useEffect, useState } from "react";
import {
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, inputClass, textareaClass } from "@/components/ui/field";
import { formatClock, toISODate, uid } from "@/lib/study";
import type { ExamBankPaper, ExamBankSubject } from "@/lib/exam-bank";
import type { ExamPracticeLog } from "@/types/study";

interface Props {
  subject: ExamBankSubject;
  paper: ExamBankPaper;
  existingLog: ExamPracticeLog | null;
  onClose: () => void;
  onSave: (log: ExamPracticeLog) => void;
  onDelete: (paperId: string) => void;
}

export function PracticeExamModal({
  subject,
  paper,
  existingLog,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const initialSeconds = subject.durationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);

  const [scoreText, setScoreText] = useState(
    existingLog && existingLog.score !== null ? String(existingLog.score) : ""
  );
  const [practicedAt, setPracticedAt] = useState(
    existingLog?.practicedAt ?? toISODate(new Date())
  );
  const [customUrl, setCustomUrl] = useState(existingLog?.customUrl ?? "");
  const [notes, setNotes] = useState(existingLog?.notes ?? "");
  const [urlError, setUrlError] = useState("");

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

  const parsedScore =
    scoreText.trim() === "" ? null : Number.parseFloat(scoreText.trim());
  const scoreValid =
    parsedScore === null ||
    (!Number.isNaN(parsedScore) && parsedScore >= 0 && parsedScore <= subject.maxScore);
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(practicedAt);

  const handleSubmit = () => {
    const trimmedUrl = customUrl.trim();
    if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
      setUrlError("กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ http://");
      return;
    }
    setUrlError("");
    if (!scoreValid || !dateValid) return;

    onSave({
      id: existingLog?.id ?? uid(),
      paperId: paper.id,
      score: parsedScore === null ? null : Math.round(parsedScore),
      maxScore: subject.maxScore,
      practicedAt,
      customUrl: trimmedUrl || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${subject.emoji} ${subject.name} · ${paper.yearTag}`}
      footer={
        <>
          {existingLog && (
            <Button
              variant="ghost"
              size="sm"
              className="mr-auto text-danger-deep hover:bg-danger-tint hover:text-danger-deep"
              onClick={() => onDelete(paper.id)}
            >
              <Trash2 className="h-4 w-4" /> ลบประวัติ
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className={!existingLog ? "ml-auto" : undefined}>
            ยกเลิก
          </Button>
          <Button onClick={handleSubmit} disabled={!scoreValid || !dateValid}>
            บันทึกผลฝึกทำ
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Paper info & links */}
        <div className="rounded-xl border border-line bg-paper px-4 py-3 text-xs text-ink-soft">
          <p className="font-semibold text-ink">{paper.label}</p>
          <p className="mt-1">
            เวลาสอบจริง <strong className="font-mono text-ink">{subject.durationMinutes} นาที</strong> ·{" "}
            {subject.questionCount} · เต็ม <strong className="font-mono text-ink">{subject.maxScore}</strong> คะแนน
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {subject.resourceLinks.map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-sheet px-2 py-1 text-[11px] font-semibold text-ink-soft transition-colors hover:border-terracotta/40 hover:text-terracotta-deep"
              >
                {res.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
            {existingLog?.customUrl && (
              <a
                href={existingLog.customUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-sage/35 bg-sage-tint px-2 py-1 text-[11px] font-semibold text-sage-deep hover:underline"
              >
                เปิดไฟล์ของฉัน
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {/* Built-in Exam Countdown Timer */}
        <div className="rounded-xl border border-line-strong bg-sheet p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta">
                <Timer className="h-3.5 w-3.5" />
                จับเวลาทำข้อสอบจริง ({subject.durationMinutes} นาที)
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-ink">
                {formatClock(secondsLeft)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setRunning((r) => !r)}
                disabled={secondsLeft === 0}
              >
                {running ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> พัก
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> {secondsLeft < initialSeconds ? "ทำต่อ" : "เริ่มจับเวลา"}
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(initialSeconds);
                }}
                aria-label="รีเซ็ตเวลา"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Score & notes form */}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={`คะแนนที่ได้ (เต็ม ${subject.maxScore})`}
              htmlFor="practice-score"
              hint="เว้นว่างได้หากต้องการติ๊กแค่ว่าทำแล้ว"
            >
              <input
                id="practice-score"
                type="number"
                min={0}
                max={subject.maxScore}
                step="1"
                placeholder={`0 – ${subject.maxScore}`}
                value={scoreText}
                onChange={(e) => setScoreText(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="วันที่ฝึกทำ" htmlFor="practice-date">
              <input
                id="practice-date"
                type="date"
                value={practicedAt}
                onChange={(e) => setPracticedAt(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field
            label="ลิงก์ไฟล์ข้อสอบ / เฉลยส่วนตัว (ไม่บังคับ)"
            htmlFor="practice-url"
            hint="แปะลิงก์ Google Drive หรือ PDF เพื่อกลับมาเปิดทบทวนง่ายขึ้น"
          >
            <input
              id="practice-url"
              type="url"
              placeholder="https://drive.google.com/..."
              value={customUrl}
              onChange={(e) => {
                setCustomUrl(e.target.value);
                if (urlError) setUrlError("");
              }}
              className={inputClass}
            />
            {urlError && <p className="mt-1 text-xs font-medium text-danger-deep">{urlError}</p>}
          </Field>

          <Field label="โน้ตจุดที่ผิด / บทที่ต้องทวนเพิ่ม" htmlFor="practice-notes">
            <textarea
              id="practice-notes"
              rows={2}
              placeholder="เช่น พลาดเรื่องความน่าจะเป็นกับแคลคูลัส ทำไม่ทัน 3 ข้อสุดท้าย"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={textareaClass}
            />
          </Field>
        </form>
      </div>
    </Modal>
  );
}

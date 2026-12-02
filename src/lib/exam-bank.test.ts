import { describe, expect, it } from "vitest";
import {
  EXAM_BANK_SUBJECTS,
  filterExamBankSubjects,
  getExamBankStats,
  resolvePaperPdfSource,
  toEmbeddablePdfUrl,
  type ExamBankPaper,
} from "./exam-bank";
import type { ExamPracticeLog } from "@/types/study";

describe("exam-bank", () => {
  it("contains unique subjects, unique paper IDs, valid links, and valid quiz questions", () => {
    const subjectIds = new Set<string>();
    const paperIds = new Set<string>();

    expect(EXAM_BANK_SUBJECTS.length).toBeGreaterThanOrEqual(15);

    for (const s of EXAM_BANK_SUBJECTS) {
      expect(subjectIds.has(s.id)).toBe(false);
      subjectIds.add(s.id);
      expect(s.durationMinutes).toBeGreaterThan(0);
      expect(s.maxScore).toBeGreaterThan(0);
      expect(s.blueprintUrl).toMatch(/^https:\/\//);

      for (const link of s.resourceLinks) {
        expect(link.url).toMatch(/^https:\/\//);
      }

      expect(s.papers.length).toBeGreaterThanOrEqual(5);
      for (const p of s.papers) {
        expect(paperIds.has(p.id)).toBe(false);
        paperIds.add(p.id);
      }

      expect(s.quizQuestions.length).toBeGreaterThanOrEqual(3);
      for (const q of s.quizQuestions) {
        expect(q.choices.length).toBeGreaterThanOrEqual(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.choices.length);
        expect(q.explanation.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("filters exam bank subjects by category and search query", () => {
    const tgatOnly = filterExamBankSubjects(EXAM_BANK_SUBJECTS, "tgat", "");
    expect(tgatOnly.every((s) => s.category === "tgat")).toBe(true);
    expect(tgatOnly.length).toBe(3);

    const physicsSearch = filterExamBankSubjects(EXAM_BANK_SUBJECTS, "all", "ฟิสิกส์");
    expect(physicsSearch.some((s) => s.id === "alevel-physics")).toBe(true);
  });

  it("computes practice stats accurately", () => {
    const logs: ExamPracticeLog[] = [
      { id: "l1", paperId: "tgat1-68", score: 80, maxScore: 100, practicedAt: "2026-11-30" },
      { id: "l2", paperId: "alevel-math1-68", score: 60, maxScore: 100, practicedAt: "2026-11-30" },
      { id: "l3", paperId: "tpat3-bp", score: null, maxScore: 100, practicedAt: "2026-11-30" },
    ];
    const stats = getExamBankStats(EXAM_BANK_SUBJECTS, logs);
    expect(stats.practicedCount).toBe(3);
    expect(stats.scoredCount).toBe(2);
    expect(stats.avgPct).toBe(70);
    expect(stats.bestPct).toBe(80);
  });

  it("converts Google Drive links and safe local /exams/ paths to embeddable URLs and rejects unsafe schemes", () => {
    expect(
      toEmbeddablePdfUrl("https://drive.google.com/file/d/1AbCdEfGh123/view?usp=sharing")
    ).toBe("https://drive.google.com/file/d/1AbCdEfGh123/preview");
    expect(toEmbeddablePdfUrl("https://example.com/exam.pdf")).toBe("https://example.com/exam.pdf");
    expect(toEmbeddablePdfUrl("/exams/tgat1-68.pdf")).toBe("/exams/tgat1-68.pdf");
    expect(toEmbeddablePdfUrl("/exams/../secret.pdf")).toBeNull();
    expect(toEmbeddablePdfUrl("javascript:alert(1)")).toBeNull();
    expect(toEmbeddablePdfUrl("")).toBeNull();
  });

  it("resolves paper PDF source with user customUrl taking priority over static paper.pdfUrl", () => {
    const paperWithStaticPdf: ExamBankPaper = {
      id: "tgat1-68",
      label: "ชุดข้อสอบ ปี 68",
      yearTag: "ปี 68",
      examType: "past",
      pdfUrl: "/exams/tgat1-68.pdf",
    };
    const paperWithoutPdf: ExamBankPaper = {
      id: "tgat1-69",
      label: "ชุดข้อสอบ ปี 69",
      yearTag: "ปี 69",
      examType: "mock",
    };
    const logWithDrive: ExamPracticeLog = {
      id: "log-1",
      paperId: "tgat1-68",
      score: 75,
      maxScore: 100,
      practicedAt: "2026-12-01",
      customUrl: "https://drive.google.com/file/d/XYZ987/view",
    };

    expect(resolvePaperPdfSource(paperWithStaticPdf, null)).toBe("/exams/tgat1-68.pdf");
    expect(resolvePaperPdfSource(paperWithStaticPdf, logWithDrive)).toBe(
      "https://drive.google.com/file/d/XYZ987/preview"
    );
    expect(resolvePaperPdfSource(paperWithoutPdf, null)).toBeNull();
  });

  it("wires official myTCAS PDF URLs for both TCAS68 and TCAS69 on all A-Level subjects", () => {
    const alevelSubjects = EXAM_BANK_SUBJECTS.filter((s) => s.category === "alevel");
    expect(alevelSubjects.length).toBe(9);
    for (const s of alevelSubjects) {
      const p69 = s.papers.find((p) => p.id === `${s.id}-69`);
      const p68 = s.papers.find((p) => p.id === `${s.id}-68`);
      expect(p69?.pdfUrl).toMatch(/^https:\/\/assets\.mytcas\.com\/69\/answer\/tcas69-.+-a-level\.pdf$/);
      expect(p68?.pdfUrl).toMatch(/^https:\/\/assets\.mytcas\.com\/68\/answer\/tcas68-.+-a-level\.pdf$/);
    }
  });
});

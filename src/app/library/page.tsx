import { Suspense } from "react";
import type { Metadata } from "next";
import { LibraryBoard } from "@/components/library/LibraryBoard";
import { LoadingDesk } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Library — StudyTable",
  description:
    "คลังรวบรวมเนื้อหาที่จะออกสอบและคลังข้อสอบ TGAT, TPAT, A-Level พร้อมจับเวลาและฝึกทำโจทย์จำลอง",
};

export default function LibraryPage() {
  return (
    <main>
      <Suspense fallback={<LoadingDesk />}>
        <LibraryBoard />
      </Suspense>
    </main>
  );
}

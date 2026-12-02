# Static Exam PDFs (`public/exams/`)

วางไฟล์ข้อสอบ `.pdf` ในโฟลเดอร์นี้ (เช่น `tgat1-68.pdf`, `alevel-math1-67.pdf`)
แล้วเพิ่มฟิลด์ `pdfUrl: "/exams/tgat1-68.pdf"` ในชุดข้อสอบนั้นที่ `src/lib/exam-bank.ts`

การ์ดข้อสอบในหน้า `/library?tab=exams` จะขึ้นป้าย **PDF** และเปิดเป็นตัวอ่าน PDF อัตโนมัติเมื่อคลิก

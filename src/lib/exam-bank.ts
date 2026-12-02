import type { SubjectColor } from "@/lib/colors";
import { normalizeTitle } from "@/lib/library-catalog";
import type { ExamPracticeLog } from "@/types/study";

export type ExamBankCategory = "tgat" | "tpat" | "alevel";

export interface ExamBankCategoryMeta {
  id: ExamBankCategory;
  label: string;
  badgeClass: string;
}

export const EXAM_BANK_CATEGORIES: ExamBankCategoryMeta[] = [
  {
    id: "tgat",
    label: "TGAT",
    badgeClass: "border-terracotta/30 bg-terracotta-tint text-terracotta-deep",
  },
  {
    id: "tpat",
    label: "TPAT",
    badgeClass: "border-plum/30 bg-plum-tint text-plum-deep",
  },
  {
    id: "alevel",
    label: "A-Level",
    badgeClass: "border-slate/30 bg-slate-tint text-slate-deep",
  },
];

export interface ExamResourceLink {
  label: string;
  url: string;
}

export type ExamPaperType = "blueprint" | "past" | "mock";

export interface ExamBankPaper {
  /** Unique paper ID stored in ExamPracticeLog.paperId */
  id: string;
  label: string;
  yearTag: string;
  examType?: ExamPaperType;
  isOfficialBlueprint?: boolean;
  /** Optional static PDF path under /exams/<file>.pdf or https:// URL */
  pdfUrl?: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  choices: string[];
  /** 0-based index of the correct choice */
  correctIndex: number;
  explanation: string;
}

export interface ExamBankSubject {
  id: string;
  category: ExamBankCategory;
  code: string;
  name: string;
  emoji: string;
  color: SubjectColor;
  description: string;
  /** Official exam duration in minutes */
  durationMinutes: number;
  /** Typical question count */
  questionCount: string;
  maxScore: number;
  blueprintUrl: string;
  resourceLinks: ExamResourceLink[];
  papers: ExamBankPaper[];
  quizQuestions: QuizQuestion[];
}

const MYTCAS_BLUEPRINT_URL = "https://student.mytcas.com/blueprint";
const MONKEY_URL = "https://www.monkeyeveryday.com";
const SMARTMATHPRO_URL = "https://online.smartmathpro.com";
const RATHCENTER_URL = "https://www.rathcenter.com";

const TCAS69_PDF_BY_SUBJECT: Record<string, string> = {
  "alevel-math1": "https://assets.mytcas.com/69/answer/tcas69-math1-a-level.pdf",
  "alevel-math2": "https://assets.mytcas.com/69/answer/tcas69-math2-a-level.pdf",
  "alevel-physics": "https://assets.mytcas.com/69/answer/tcas69-phy-a-level.pdf",
  "alevel-chem": "https://assets.mytcas.com/69/answer/tcas69-chem-a-level.pdf",
  "alevel-bio": "https://assets.mytcas.com/69/answer/tcas69-bio-a-level.pdf",
  "alevel-eng": "https://assets.mytcas.com/69/answer/tcas69-eng-a-level.pdf",
  "alevel-thai": "https://assets.mytcas.com/69/answer/tcas69-thai-a-level.pdf",
  "alevel-social": "https://assets.mytcas.com/69/answer/tcas69-soc-a-level.pdf",
  "alevel-sci": "https://assets.mytcas.com/69/answer/tcas69-sci-a-level.pdf",
};

const TCAS68_PDF_BY_SUBJECT: Record<string, string> = {
  "alevel-math1": "https://assets.mytcas.com/68/answer/tcas68-math1-a-level.pdf",
  "alevel-math2": "https://assets.mytcas.com/68/answer/tcas68-math2-a-level.pdf",
  "alevel-physics": "https://assets.mytcas.com/68/answer/tcas68-phy-a-level.pdf",
  "alevel-chem": "https://assets.mytcas.com/68/answer/tcas68-chem-a-level.pdf",
  "alevel-bio": "https://assets.mytcas.com/68/answer/tcas68-bio-a-level.pdf",
  "alevel-eng": "https://assets.mytcas.com/68/answer/tcas68-eng-a-level.pdf",
  "alevel-thai": "https://assets.mytcas.com/68/answer/tcas68-thai-a-level.pdf",
  "alevel-social": "https://assets.mytcas.com/68/answer/tcas68-soc-a-level.pdf",
  "alevel-sci": "https://assets.mytcas.com/68/answer/tcas68-sci-a-level.pdf",
};

function makeStandardPapers(prefix: string): ExamBankPaper[] {
  const pdf69 = TCAS69_PDF_BY_SUBJECT[prefix];
  const pdf68 = TCAS68_PDF_BY_SUBJECT[prefix];
  return [
    {
      id: `${prefix}-69`,
      label: pdf69 ? "ข้อสอบพร้อมเฉลยจริง TCAS69 (ทปอ.)" : "ชุดข้อสอบ / แนวข้อสอบ ปี 69",
      yearTag: "ปี 69",
      examType: pdf69 ? "past" : "mock",
      pdfUrl: pdf69,
    },
    {
      id: `${prefix}-68`,
      label: pdf68 ? "ข้อสอบพร้อมเฉลยจริง TCAS68 (ทปอ.)" : "ชุดข้อสอบ / แนวข้อสอบ ปี 68",
      yearTag: "ปี 68",
      examType: pdf68 ? "past" : "mock",
      pdfUrl: pdf68,
    },
    { id: `${prefix}-67`, label: "ชุดข้อสอบ / แนวข้อสอบ ปี 67", yearTag: "ปี 67", examType: "past" },
    { id: `${prefix}-66`, label: "ชุดข้อสอบ / แนวข้อสอบ ปี 66", yearTag: "ปี 66", examType: "past" },
    {
      id: `${prefix}-bp`,
      label: "Blueprint & ตัวอย่างข้อสอบ ทปอ.",
      yearTag: "Blueprint",
      examType: "blueprint",
      isOfficialBlueprint: true,
    },
  ];
}

export const EXAM_BANK_SUBJECTS: ExamBankSubject[] = [
  // ── TGAT ──────────────────────────────────────────────────────────────
  {
    id: "tgat1",
    category: "tgat",
    code: "TGAT1",
    name: "TGAT1 การสื่อสารภาษาอังกฤษ",
    emoji: "🇬🇧",
    color: "terracotta",
    description: "Speaking Skill (ถาม-ตอบ, บทสนทนา) และ Reading Skill (เติมคำ, อ่านจับใจความ)",
    durationMinutes: 60,
    questionCount: "60 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
      { label: "SmartMathPro", url: SMARTMATHPRO_URL },
    ],
    papers: makeStandardPapers("tgat1"),
    quizQuestions: [
      {
        id: "tgat1-q1",
        topic: "Question-Response",
        prompt: "A: Would you mind turning down the music a little? I have an exam tomorrow.\nB: _______________",
        choices: [
          "Yes, I will turn it down right away.",
          "Not at all. Sorry for bothering you.",
          "Never mind, I like this song too.",
          "You're welcome. Good luck!",
        ],
        correctIndex: 1,
        explanation: "คำถามที่ขึ้นต้นด้วย 'Would you mind...?' หากยินดีทำให้ต้องตอบเชิงปฏิเสธว่าไม่รังเกียจ เช่น 'Not at all.' หรือ 'No, not at all.'",
      },
      {
        id: "tgat1-q2",
        topic: "Text Completion",
        prompt: "Despite _____ for hours before the presentation, Pim still felt nervous when stepping onto the stage.",
        choices: ["rehearse", "rehearsed", "rehearsing", "to rehearse"],
        correctIndex: 2,
        explanation: "หลังบุพบท 'Despite' ต้องตามด้วยคำนามหรือ Gerund (V-ing) จึงตอบ 'rehearsing'",
      },
      {
        id: "tgat1-q3",
        topic: "Vocabulary in Context",
        prompt: "The new policy aims to _____ single-use plastics by encouraging students to bring reusable tumblers.",
        choices: ["curb", "boost", "ignore", "duplicate"],
        correctIndex: 0,
        explanation: "'curb' แปลว่า ควบคุม/ลดลง สอดคล้องกับบริบทที่ต้องการลดพลาสติกแบบใช้ครั้งเดียว",
      },
    ],
  },
  {
    id: "tgat2",
    category: "tgat",
    code: "TGAT2",
    name: "TGAT2 การคิดอย่างมีเหตุผล",
    emoji: "🧠",
    color: "mustard",
    description: "ความสามารถทางภาษา, ตัวเลข, มิติสัมพันธ์ และเหตุผลเชิงตรรกะ",
    durationMinutes: 60,
    questionCount: "80 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "SmartMathPro", url: SMARTMATHPRO_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tgat2"),
    quizQuestions: [
      {
        id: "tgat2-q1",
        topic: "อนุกรมตัวเลข",
        prompt: "จงหาตัวเลขถัดไปในลำดับ: 3, 7, 15, 31, 63, ...",
        choices: ["95", "115", "127", "129"],
        correctIndex: 2,
        explanation: "รูปแบบคือ (ตัวก่อนหน้า × 2) + 1: 3→7→15→31→63 ดังนั้นตัวถัดไปคือ (63 × 2) + 1 = 127",
      },
      {
        id: "tgat2-q2",
        topic: "อุปมาอุปไมย",
        prompt: "เข็มทิศ : ทิศทาง :: เทอร์มอมิเตอร์ : ?",
        choices: ["ความดัน", "อุณหภูมิ", "ความชื้น", "ระยะทาง"],
        correctIndex: 1,
        explanation: "เข็มทิศเป็นเครื่องมือวัด/บอกทิศทาง เช่นเดียวกับเทอร์มอมิเตอร์ที่เป็นเครื่องมือวัดอุณหภูมิ",
      },
      {
        id: "tgat2-q3",
        topic: "เหตุผลเชิงตรรกะ",
        prompt: "เหตุ: (1) นักเรียนทุกคนในชมรมหุ่นยนต์เขียนโค้ดเป็น (2) ต้นเขียนโค้ดเป็น\nข้อสรุปใดถูกต้องแน่นอน?",
        choices: [
          "ต้นอยู่ชมรมหุ่นยนต์",
          "ต้นไม่ได้อยู่ชมรมหุ่นยนต์",
          "ไม่สามารถสรุปได้ว่าต้นอยู่ชมรมหุ่นยนต์หรือไม่",
          "นักเรียนที่เขียนโค้ดเป็นทุกคนอยู่ชมรมหุ่นยนต์",
        ],
        correctIndex: 2,
        explanation: "การที่ 'A → B' และ 'B เป็นจริง' ไม่สามารถสรุปกลับได้ว่า 'A เป็นจริง' (Affirming the consequent) ต้นอาจเขียนโค้ดเป็นโดยไม่อยู่ชมรมหุ่นยนต์ก็ได้",
      },
    ],
  },
  {
    id: "tgat3",
    category: "tgat",
    code: "TGAT3",
    name: "TGAT3 สมรรถนะการทำงาน",
    emoji: "💼",
    color: "sage",
    description: "การสร้างคุณค่าและนวัตกรรม, การแก้ปัญหาที่ซับซ้อน, บริหารอารมณ์ และการเป็นพลเมือง",
    durationMinutes: 60,
    questionCount: "60 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tgat3"),
    quizQuestions: [
      {
        id: "tgat3-q1",
        topic: "Design Thinking",
        prompt: "ขั้นตอนแรกของกระบวนการคิดเชิงออกแบบ (Design Thinking) ที่มุ่งทำความเข้าใจปัญหาและความต้องการที่แท้จริงของผู้ใช้งานคือข้อใด?",
        choices: ["Ideate", "Prototype", "Empathize", "Test"],
        correctIndex: 2,
        explanation: "Design Thinking มี 5 ขั้นตอน: Empathize → Define → Ideate → Prototype → Test โดย Empathize คือการเข้าใจผู้ใช้งานอย่างลึกซึ้ง",
      },
      {
        id: "tgat3-q2",
        topic: "การบริหารจัดการอารมณ์",
        prompt: "เมื่อเพื่อนร่วมทีมเสนองานที่ไม่ตรงกับแนวคิดของคุณในที่ประชุม แนวทางปฏิบัติใดสะท้อนความฉลาดทางอารมณ์ (EQ) ดีที่สุด?",
        choices: [
          "ขัดจังหวะทันทีเพื่ออธิบายว่าแนวคิดของตนดีกว่า",
          "รับฟังจนจบ ตั้งคำถามเพื่อเข้าใจมุมมอง และชวนเปรียบเทียบข้อดี-ข้อจำกัดร่วมกัน",
          "เงียบไม่แสดงความเห็นแล้วค่อยไปบ่นกับเพื่อนหลังประชุม",
          "ยอมตามทุกอย่างเพื่อหลีกเลี่ยงความขัดแย้งแม้เห็นข้อผิดพลาดชัดเจน",
        ],
        correctIndex: 1,
        explanation: "การรับฟังอย่างตั้งใจและแลกเปลี่ยนด้วยเหตุผลอย่างสร้างสรรค์ช่วยแก้ปัญหาและรักษาความสัมพันธ์ในทีมได้ดีที่สุด",
      },
      {
        id: "tgat3-q3",
        topic: "การเป็นพลเมืองที่มีส่วนร่วม",
        prompt: "แนวคิดเศรษฐกิจหมุนเวียน (Circular Economy) มุ่งเน้นสิ่งใดเป็นสำคัญ?",
        choices: [
          "ผลิตสินค้าให้ราคาถูกที่สุดและใช้แล้วทิ้งเพื่อกระตุ้นยอดขาย",
          "ออกแบบและใช้ทรัพยากรให้เกิดการซ่อมแซม ใช้ซ้ำ และรีไซเคิลอย่างคุ้มค่าที่สุด",
          "งดการผลิตสินค้าอุตสาหกรรมทุกประเภท",
          "นำเข้าสินค้าจากต่างประเทศแทนการผลิตในประเทศ",
        ],
        correctIndex: 1,
        explanation: "Circular Economy เน้นลดของเสียตั้งแต่การออกแบบ ส่งเสริม Reuse, Repair, Refurbish และ Recycle",
      },
    ],
  },

  // ── TPAT ──────────────────────────────────────────────────────────────
  {
    id: "tpat1",
    category: "tpat",
    code: "TPAT1",
    name: "TPAT1 วิชาเฉพาะ กสพท",
    emoji: "🩺",
    color: "plum",
    description: "พาร์ตเชาวน์ปัญญา, พาร์ตจริยธรรมทางการแพทย์ และพาร์ตความคิดเชื่อมโยง",
    durationMinutes: 240,
    questionCount: "3 ฉบับ (ฉบับละ 100 คะแนน)",
    maxScore: 300,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tpat1"),
    quizQuestions: [
      {
        id: "tpat1-q1",
        topic: "จริยธรรมทางการแพทย์",
        prompt: "หลักจริยธรรมทางการแพทย์ที่ว่าด้วย 'การเคารพสิทธิในการตัดสินใจของผู้ป่วยหลังได้รับข้อมูลครบถ้วน' ตรงกับหลักการใด?",
        choices: ["Beneficence", "Non-maleficence", "Autonomy", "Justice"],
        correctIndex: 2,
        explanation: "Autonomy คือการเคารพสิทธิและเอกสิทธิ์ในการตัดสินใจของผู้ป่วย (เช่น Informed Consent)",
      },
      {
        id: "tpat1-q2",
        topic: "เชาวน์ปัญญา",
        prompt: "ถ้า 2 คนทาสีห้อง 2 ห้องใช้เวลา 2 ชั่วโมง แล้ว 6 คนทาสีห้อง 6 ห้อง (ขนาดเท่ากัน) จะใช้เวลากี่ชั่วโมง?",
        choices: ["2 ชั่วโมง", "3 ชั่วโมง", "6 ชั่วโมง", "12 ชั่วโมง"],
        correctIndex: 0,
        explanation: "อัตราการทำงานคือ 1 คนทาสี 1 ห้องใช้เวลา 2 ชั่วโมง ดังนั้น 6 คนช่วยกันทาสี 6 ห้องพร้อมกันก็ใช้เวลา 2 ชั่วโมงเท่าเดิม",
      },
      {
        id: "tpat1-q3",
        topic: "ความคิดเชื่อมโยง",
        prompt: "ข้อความ: 'การพักผ่อนไม่เพียงพอส่งผลให้ภูมิคุ้มกันลดลง' ความสัมพันธ์ระหว่าง 'การพักผ่อนไม่เพียงพอ (01)' กับ 'ภูมิคุ้มกันลดลง (02)' เป็นแบบใด?",
        choices: [
          "01 เป็นเหตุส่งผลโดยตรงให้เกิด 02 (A)",
          "01 เป็นองค์ประกอบของ 02 (D)",
          "01 ยับยั้งหรือลด 02 (F)",
          "ไม่มีความสัมพันธ์กัน",
        ],
        correctIndex: 0,
        explanation: "คำว่า 'ส่งผลให้' แสดงความสัมพันธ์เชิงเหตุและผลโดยตรง (สัญลักษณ์ A ในข้อสอบเชื่อมโยง)",
      },
    ],
  },
  {
    id: "tpat2",
    category: "tpat",
    code: "TPAT2",
    name: "TPAT2 ความถนัดศิลปกรรมศาสตร์",
    emoji: "🎨",
    color: "#db2777",
    description: "ทัศนศิลป์, ดนตรี และนาฏศิลป์ ครอบคลุมทฤษฎีสี องค์ประกอบศิลป์ และวัฒนธรรม",
    durationMinutes: 180,
    questionCount: "150 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tpat2"),
    quizQuestions: [
      {
        id: "tpat2-q1",
        topic: "ทฤษฎีสี (ทัศนศิลป์)",
        prompt: "คู่สีใดต่อไปนี้เป็น 'สีคู่ตรงข้าม' (Complementary Colors) ในวงจรสีมาตรฐาน?",
        choices: ["แดง – ส้ม", "น้ำเงิน – ส้ม", "เหลือง – เขียว", "ม่วง – น้ำเงิน"],
        correctIndex: 1,
        explanation: "ในวงจรสีมาตรฐาน 3 คู่สีตรงข้ามหลักคือ แดง–เขียว, น้ำเงิน–ส้ม และ เหลือง–ม่วง",
      },
      {
        id: "tpat2-q2",
        topic: "ดนตรีสากล",
        prompt: "เครื่องหมายกำหนดจังหวะ (Time Signature) 3/4 หมายความว่าอย่างไร?",
        choices: [
          "1 ห้องมี 4 จังหวะ โน้ตตัวดำเท่ากับ 3 จังหวะ",
          "1 ห้องมี 3 จังหวะ โน้ตตัวดำ (Quarter note) เท่ากับ 1 จังหวะ",
          "1 ห้องมี 3 จังหวะ โน้ตตัวขาวเท่ากับ 1 จังหวะ",
          "เล่นด้วยความเร็ว 34 ครั้งต่อนาที",
        ],
        correctIndex: 1,
        explanation: "เลขบน (3) บอกจำนวนจังหวะใน 1 ห้อง เลขล่าง (4) บอกว่าโน้ตตัวดำ (1/4) มีค่าเท่ากับ 1 จังหวะ",
      },
      {
        id: "tpat2-q3",
        topic: "นาฏศิลป์ไทย",
        prompt: "ภาษาท่าทางนาฏศิลป์ไทยที่สื่อถึงอารมณ์ 'โกรธ' มักใช้กิริยาใดประกอบ?",
        choices: ["จีบส่งหลังและยิ้ม", "ถูมือที่หลังใบหูแล้วกระชากลง", "ประสานมือระดับอก", "ผายมือออกด้านข้างอย่างนุ่มนวล"],
        correctIndex: 1,
        explanation: "ท่าโกรธในนาฏศิลป์ไทยใช้ฝ่ามือถูบริเวณหลังใบหูแล้วกระชากลงอย่างแรง พร้อมสีหน้าขึงขัง",
      },
    ],
  },
  {
    id: "tpat3",
    category: "tpat",
    code: "TPAT3",
    name: "TPAT3 ความถนัดวิทย์-เทคโนโลยี-วิศวะ",
    emoji: "⚙️",
    color: "#4f46e5",
    description: "ความถนัดด้านตัวเลข, มิติสัมพันธ์, เชิงกล-ฟิสิกส์ และความคิดเชิงวิทยาศาสตร์-เทคโนโลยี",
    durationMinutes: 180,
    questionCount: "70 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "SmartMathPro", url: SMARTMATHPRO_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tpat3"),
    quizQuestions: [
      {
        id: "tpat3-q1",
        topic: "เชิงกลและฟิสิกส์",
        prompt: "เฟือง A มี 20 ฟัน ขบกับเฟือง B ที่มี 40 ฟัน หากเฟือง A หมุนตามเข็มนาฬิกาด้วยความเร็ว 60 รอบ/นาที เฟือง B จะหมุนอย่างไร?",
        choices: [
          "ทวนเข็มนาฬิกา 30 รอบ/นาที",
          "ตามเข็มนาฬิกา 30 รอบ/นาที",
          "ทวนเข็มนาฬิกา 120 รอบ/นาที",
          "ตามเข็มนาฬิกา 120 รอบ/นาที",
        ],
        correctIndex: 0,
        explanation: "เฟืองขบกันหมุนทิศตรงข้าม (ทวนเข็ม) และ N₁ω₁ = N₂ω₂ → 20×60 = 40×ω₂ → ω₂ = 30 รอบ/นาที",
      },
      {
        id: "tpat3-q2",
        topic: "ความถนัดด้านตัวเลข",
        prompt: "ท่อ A เติมน้ำเต็มถังใน 6 ชม. ท่อ B เติมน้ำเต็มถังใน 3 ชม. ถ้าเปิดพร้อมกันทั้งสองท่อจะเต็มถังในกี่ชั่วโมง?",
        choices: ["1.5 ชั่วโมง", "2 ชั่วโมง", "4.5 ชั่วโมง", "9 ชั่วโมง"],
        correctIndex: 1,
        explanation: "อัตราการเติมรวม = 1/6 + 1/3 = 3/6 = 1/2 ถังต่อชั่วโมง ดังนั้นเต็มถังใน 2 ชั่วโมง",
      },
      {
        id: "tpat3-q3",
        topic: "วิทยาศาสตร์และเทคโนโลยี",
        prompt: "พลังงานหมุนเวียนชนิดใดที่อาศัยหลักการเปลี่ยนพลังงานแสงเป็นพลังงานไฟฟ้าโดยตรงผ่านปรากฏการณ์โฟโตโวลตาอิก?",
        choices: ["กังหันลม", "โซลาร์เซลล์", "โรงไฟฟ้าชีวมวล", "พลังงานความร้อนใต้พิภพ"],
        correctIndex: 1,
        explanation: "โซลาร์เซลล์ (Solar Cell) ใช้ปรากฏการณ์ Photovoltaic เปลี่ยนพลังงานแสงเป็นกระแสไฟฟ้าตรง",
      },
    ],
  },
  {
    id: "tpat4",
    category: "tpat",
    code: "TPAT4",
    name: "TPAT4 ความถนัดสถาปัตยกรรมศาสตร์",
    emoji: "🏛️",
    color: "#0284c7",
    description: "ความรู้ทั่วไปด้านศิลปะ-สถาปัตยกรรม, การคิดเชิงตรรกะ-มิติสัมพันธ์ และทฤษฎีการออกแบบ",
    durationMinutes: 180,
    questionCount: "40 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tpat4"),
    quizQuestions: [
      {
        id: "tpat4-q1",
        topic: "การออกแบบเขตร้อนชื้น",
        prompt: "การออกแบบบ้านพักอาศัยในประเทศไทย (ภูมิอากาศร้อนชื้น) ควรวางผนังทึบหรือพื้นที่บริการ (เช่น ห้องน้ำ/บันได) ไว้ด้านใดเพื่อช่วยกันความร้อนเข้าสู่ห้องนั่งเล่น?",
        choices: ["ทิศเหนือ", "ทิศตะวันออกเฉียงเหนือ", "ทิศตะวันตก", "ทิศใต้"],
        correctIndex: 2,
        explanation: "ทิศตะวันตกรับแดดบ่ายที่ร้อนจัดที่สุด การวางพื้นที่บริการหรือผนังทึบไว้ทิศตะวันตกช่วยลดความร้อนสะสมในพื้นที่พักผ่อนได้มาก",
      },
      {
        id: "tpat4-q2",
        topic: "มาตราส่วน (Scale)",
        prompt: "แบบแปลนใช้มาตราส่วน 1:100 หากวัดความยาวผนังบนแบบได้ 5.5 เซนติเมตร ผนังจริงยาวกี่เมตร?",
        choices: ["0.55 เมตร", "5.5 เมตร", "55 เมตร", "550 เมตร"],
        correctIndex: 1,
        explanation: "มาตราส่วน 1:100 หมายถึง 1 ซม. บนแบบ = 100 ซม. (1 เมตร) ของจริง ดังนั้น 5.5 ซม. = 5.5 เมตร",
      },
      {
        id: "tpat4-q3",
        topic: "สถาปัตยกรรมไทย",
        prompt: "ส่วนประกอบใดของเรือนไทยภาคกลางที่ช่วยระบายอากาศและลดความชื้นใต้พื้นบ้านรวมถึงป้องกันน้ำท่วม?",
        choices: ["ช่อฟ้า", "ใต้ถุนสูง", "บัวหัวเสา", "ซุ้มประตูโขง"],
        correctIndex: 1,
        explanation: "การยกใต้ถุนสูงช่วยให้อากาศไหลเวียนใต้พื้นเรือน ป้องกันความชื้น สัตว์เลื้อยคลาน และน้ำหลากในฤดูฝน",
      },
    ],
  },
  {
    id: "tpat5",
    category: "tpat",
    code: "TPAT5",
    name: "TPAT5 ความถนัดครุศาสตร์-ศึกษาศาสตร์",
    emoji: "🍎",
    color: "#ea580c",
    description: "ความสามารถพื้นฐานทางวิชาชีพครู และคุณลักษณะความเป็นครู",
    durationMinutes: 180,
    questionCount: "100 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("tpat5"),
    quizQuestions: [
      {
        id: "tpat5-q1",
        topic: "การจัดการเรียนรู้",
        prompt: "การประเมินผลระหว่างเรียน (Formative Assessment) มีวัตถุประสงค์หลักเพื่อสิ่งใด?",
        choices: [
          "ตัดสินเกรดปลายภาคและจัดอันดับนักเรียน",
          "ตรวจสอบความเข้าใจและให้ข้อมูลป้อนกลับเพื่อปรับปรุงการเรียนรู้ทันที",
          "คัดเลือกนักเรียนเข้าแข่งขันระดับประเทศ",
          "ประเมินเงินเดือนของครูผู้สอน",
        ],
        correctIndex: 1,
        explanation: "Formative Assessment เน้นการพัฒนาผู้เรียนระหว่างทาง ให้ feedback ทันที ไม่ใช่เพื่อตัดสินเกรด (Summative)",
      },
      {
        id: "tpat5-q2",
        topic: "จรรยาบรรณวิชาชีพครู",
        prompt: "หากนักเรียนไม่กล้าตอบคำถามในห้องเพราะกลัวเพื่อนหัวเราะ ครูควรดำเนินการอย่างไรเหมาะสมที่สุด?",
        choices: [
          "เรียกนักเรียนคนนั้นตอบทุกคาบเพื่อให้ชิน",
          "สร้างบรรยากาศห้องเรียนที่ปลอดภัย ชื่นชมความพยายามในการคิด และกำหนดกติกาเคารพความเห็นกัน",
          "ไม่ต้องถามนักเรียนคนนั้นอีกเพื่อไม่ให้กดดัน",
          "หักคะแนนนักเรียนที่ไม่ยอมยกมือตอบ",
        ],
        correctIndex: 1,
        explanation: "การสร้าง Psychological Safety และเสริมแรงทางบวกช่วยให้ผู้เรียนกล้าแสดงออกอย่างยั่งยืน",
      },
      {
        id: "tpat5-q3",
        topic: "Active Learning",
        prompt: "กิจกรรมใดสะท้อนการเรียนรู้เชิงรุก (Active Learning) ได้ชัดเจนที่สุด?",
        choices: [
          "นักเรียนนั่งฟังครูบรรยายและจดตามสไลด์ทั้งคาบ",
          "นักเรียนแบ่งกลุ่มวิเคราะห์ปัญหาจริง ออกแบบทางแก้ และนำเสนอแลกเปลี่ยนความเห็น",
          "นักเรียนคัดลอกเนื้อหาจากหนังสือเรียนลงสมุด",
          "ครูเปิดคลิปวิดีโอให้ดูจนหมดเวลาโดยไม่มีการอภิปราย",
        ],
        correctIndex: 1,
        explanation: "Active Learning เปิดโอกาสให้ผู้เรียนได้ลงมือคิด วิเคราะห์ สร้างองค์ความรู้ และแลกเปลี่ยนด้วยตนเอง",
      },
    ],
  },

  // ── A-Level ───────────────────────────────────────────────────────────
  {
    id: "alevel-math1",
    category: "alevel",
    code: "Math 1",
    name: "A-Level คณิตศาสตร์ประยุกต์ 1",
    emoji: "📐",
    color: "terracotta",
    description: "คณิตศาสตร์พื้นฐาน + เพิ่มเติม (เซต, ตรรกศาสตร์, แคลคูลัส, เวกเตอร์, สถิติ, ความน่าจะเป็น)",
    durationMinutes: 90,
    questionCount: "30 ข้อ (ปรนัย 25 + เติมคำ 5)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "RATH Center", url: RATHCENTER_URL },
      { label: "SmartMathPro", url: SMARTMATHPRO_URL },
    ],
    papers: makeStandardPapers("alevel-math1"),
    quizQuestions: [
      {
        id: "math1-q1",
        topic: "แคลคูลัส",
        prompt: "กำหนดให้ f(x) = x³ - 3x² + 2 ค่าของ f'(2) เท่ากับเท่าใด?",
        choices: ["-2", "0", "2", "4"],
        correctIndex: 1,
        explanation: "f'(x) = 3x² - 6x ดังนั้น f'(2) = 3(4) - 6(2) = 12 - 12 = 0",
      },
      {
        id: "math1-q2",
        topic: "ลอการิทึม",
        prompt: "ค่าของ log₂(8) + log₃(9) เท่ากับเท่าใด?",
        choices: ["4", "5", "6", "17"],
        correctIndex: 1,
        explanation: "log₂(2³) = 3 และ log₃(3²) = 2 ดังนั้น 3 + 2 = 5",
      },
      {
        id: "math1-q3",
        topic: "ความน่าจะเป็น",
        prompt: "โยนเหรียญเที่ยงตรง 3 เหรียญพร้อมกัน ความน่าจะเป็นที่จะออกหัวอย่างน้อย 2 เหรียญเท่ากับเท่าใด?",
        choices: ["1/4", "3/8", "1/2", "5/8"],
        correctIndex: 2,
        explanation: "ผลลัพธ์ทั้งหมด = 2³ = 8 แบบ; ออกหัว 2 เหรียญ (3 แบบ) + ออกหัว 3 เหรียญ (1 แบบ) = 4/8 = 1/2",
      },
    ],
  },
  {
    id: "alevel-math2",
    category: "alevel",
    code: "Math 2",
    name: "A-Level คณิตศาสตร์ประยุกต์ 2",
    emoji: "📊",
    color: "#0284c7",
    description: "คณิตศาสตร์พื้นฐาน (เซต, ตรรกศาสตร์, เลขยกกำลัง, ฟังก์ชัน, ลำดับ-อนุกรม, ดอกเบี้ย, สถิติ)",
    durationMinutes: 90,
    questionCount: "30 ข้อ (ปรนัย 25 + เติมคำ 5)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "RATH Center", url: RATHCENTER_URL },
      { label: "SmartMathPro", url: SMARTMATHPRO_URL },
    ],
    papers: makeStandardPapers("alevel-math2"),
    quizQuestions: [
      {
        id: "math2-q1",
        topic: "ลำดับเลขคณิต",
        prompt: "ลำดับเลขคณิตมีพจน์แรก a₁ = 5 และผลต่างร่วม d = 4 พจน์ที่ 10 (a₁₀) มีค่าเท่าใด?",
        choices: ["37", "41", "45", "49"],
        correctIndex: 1,
        explanation: "aₙ = a₁ + (n - 1)d → a₁₀ = 5 + 9(4) = 5 + 36 = 41",
      },
      {
        id: "math2-q2",
        topic: "สถิติ",
        prompt: "ข้อมูลชุดหนึ่งประกอบด้วย 4, 8, 6, 10, 12 ค่ามัธยฐาน (Median) เท่ากับเท่าใด?",
        choices: ["6", "8", "9", "10"],
        correctIndex: 1,
        explanation: "เรียงจากน้อยไปมากได้ 4, 6, 8, 10, 12 ค่ากึ่งกลางตำแหน่งที่ 3 คือ 8",
      },
      {
        id: "math2-q3",
        topic: "เซต",
        prompt: "กำหนด n(A) = 20, n(B) = 15 และ n(A ∩ B) = 6 ค่าของ n(A ∪ B) เท่ากับเท่าใด?",
        choices: ["29", "35", "41", "21"],
        correctIndex: 0,
        explanation: "n(A ∪ B) = n(A) + n(B) - n(A ∩ B) = 20 + 15 - 6 = 29",
      },
    ],
  },
  {
    id: "alevel-physics",
    category: "alevel",
    code: "Phy",
    name: "A-Level ฟิสิกส์",
    emoji: "⚡",
    color: "slate",
    description: "กลศาสตร์, คลื่นแสงเสียง, ไฟฟ้า-แม่เหล็ก, ความร้อน-แก๊ส-ของไหล และฟิสิกส์แผนใหม่",
    durationMinutes: 90,
    questionCount: "30 ข้อ (ปรนัย 25 + เติมคำ 5)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-physics"),
    quizQuestions: [
      {
        id: "phy-q1",
        topic: "กฎของนิวตัน",
        prompt: "วัตถุมวล 4 kg วางบนพื้นลื่น ถูกแรงคงที่ 20 N ดึงในแนวขนานพื้น วัตถุจะเคลื่อนที่ด้วยความเร่งกี่ m/s²?",
        choices: ["2 m/s²", "4 m/s²", "5 m/s²", "80 m/s²"],
        correctIndex: 2,
        explanation: "จาก F = ma → 20 = 4a → a = 5 m/s²",
      },
      {
        id: "phy-q2",
        topic: "ไฟฟ้ากระแส",
        prompt: "ตัวต้านทาน 6 Ω และ 3 Ω ต่อขนานกัน ความต้านทานสมมูล (Rรวม) เท่ากับกี่โอห์ม?",
        choices: ["2 Ω", "4.5 Ω", "9 Ω", "18 Ω"],
        correctIndex: 0,
        explanation: "1/Rรวม = 1/6 + 1/3 = 3/6 = 1/2 → Rรวม = 2 Ω",
      },
      {
        id: "phy-q3",
        topic: "คลื่น",
        prompt: "คลื่นขบวนหนึ่งมีความถี่ 50 Hz และความยาวคลื่น 0.4 m อัตราเร็วของคลื่นนี้เท่ากับกี่ m/s?",
        choices: ["12.5 m/s", "20 m/s", "50.4 m/s", "125 m/s"],
        correctIndex: 1,
        explanation: "v = fλ = 50 × 0.4 = 20 m/s",
      },
    ],
  },
  {
    id: "alevel-chem",
    category: "alevel",
    code: "Chem",
    name: "A-Level เคมี",
    emoji: "🧪",
    color: "plum",
    description: "อะตอม-พันธะเคมี, ปริมาณสารสัมพันธ์, อัตรา-สมดุล, กรด-เบส, ไฟฟ้าเคมี และเคมีอินทรีย์",
    durationMinutes: 90,
    questionCount: "35 ข้อ (ปรนัย 30 + เติมคำ 5)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-chem"),
    quizQuestions: [
      {
        id: "chem-q1",
        topic: "กรด-เบส",
        prompt: "สารละลายกรดแก่ HCl เข้มข้น 0.01 mol/dm³ ที่อุณหภูมิ 25°C มีค่า pH เท่ากับเท่าใด?",
        choices: ["1", "2", "3", "12"],
        correctIndex: 1,
        explanation: "HCl แตกตัว 100% ได้ [H⁺] = 10⁻² M ดังนั้น pH = -log(10⁻²) = 2",
      },
      {
        id: "chem-q2",
        topic: "ปริมาณสารสัมพันธ์",
        prompt: "แก๊ส CO₂ (มวลโมลาร์ 44 g/mol) จำนวน 22 กรัม คิดเป็นกี่โมล?",
        choices: ["0.25 โมล", "0.5 โมล", "2 โมล", "22 โมล"],
        correctIndex: 1,
        explanation: "จำนวนโมล n = g / MW = 22 / 44 = 0.5 โมล",
      },
      {
        id: "chem-q3",
        topic: "เคมีอินทรีย์",
        prompt: "หมู่ฟังก์ชัน -COOH (หมู่คาร์บอกซิล) เป็นลักษณะเฉพาะของสารประกอบอินทรีย์ประเภทใด?",
        choices: ["แอลกอฮอล์", "อัลดีไฮด์", "กรดคาร์บอกซิลิก", "เอสเทอร์"],
        correctIndex: 2,
        explanation: "หมู่ -COOH คือหมู่คาร์บอกซิล (Carboxyl group) ซึ่งเป็นหมู่ฟังก์ชันของกรดคาร์บอกซิลิก",
      },
    ],
  },
  {
    id: "alevel-bio",
    category: "alevel",
    code: "Bio",
    name: "A-Level ชีววิทยา",
    emoji: "🧬",
    color: "sage",
    description: "เซลล์, พันธุศาสตร์, ระบบร่างกายมนุษย์, พืช, วิวัฒนาการ และระบบนิเวศ",
    durationMinutes: 90,
    questionCount: "40 ข้อ (ปรนัย 35 + เชิงซ้อน 5)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-bio"),
    quizQuestions: [
      {
        id: "bio-q1",
        topic: "เซลล์และการหายใจระดับเซลล์",
        prompt: "ออร์แกเนลล์ใดเป็นแหล่งสร้างพลังงาน ATP หลักผ่านกระบวนการหายใจระดับเซลล์แบบใช้ออกซิเจน?",
        choices: ["ไรโบโซม", "ไมโทคอนเดรีย", "กอลจิบอดี", "ไลโซโซม"],
        correctIndex: 1,
        explanation: "ไมโทคอนเดรีย (Mitochondria) เป็นแหล่งเกิดวัฏจักรเครบส์และการถ่ายทอดอิเล็กตรอนที่สร้าง ATP มากที่สุด",
      },
      {
        id: "bio-q2",
        topic: "พันธุศาสตร์โมเลกุล",
        prompt: "หากสาย DNA แม่แบบมีลำดับเบส 3'-TAC GGA-5' สาย mRNA ที่ได้จากการถอดรหัส (Transcription) จะมีลำดับเบสใด?",
        choices: ["5'-AUG CCU-3'", "5'-ATG CCT-3'", "3'-AUG CCU-5'", "5'-UAC GGA-3'"],
        correctIndex: 0,
        explanation: "การถอดรหัสสร้าง mRNA ทิศ 5'→3' คู่สมกับ 3'→5' (T→A, A→U, C→G, G→C) จึงได้ 5'-AUG CCU-3'",
      },
      {
        id: "bio-q3",
        topic: "พืช",
        prompt: "เนื้อเยื่อลำเลียงใดของพืชที่ทำหน้าที่ลำเลียงน้ำและแร่ธาตุจากรากขึ้นสู่ลำต้นและใบ?",
        choices: ["โฟลเอ็ม (Phloem)", "ไซเล็ม (Xylem)", "พาเรงคิมา (Parenchyma)", "เอพิเดอร์มิส (Epidermis)"],
        correctIndex: 1,
        explanation: "ไซเล็ม (Xylem) ลำเลียงน้ำและแร่ธาตุ ส่วนโฟลเอ็ม (Phloem) ลำเลียงอาหาร (ซูโครส)",
      },
    ],
  },
  {
    id: "alevel-eng",
    category: "alevel",
    code: "Eng",
    name: "A-Level ภาษาอังกฤษ",
    emoji: "📚",
    color: "mustard",
    description: "Listening & Speaking, Reading Passages และ Writing (Cloze Test & Paragraph Organization)",
    durationMinutes: 90,
    questionCount: "80 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-eng"),
    quizQuestions: [
      {
        id: "eng-q1",
        topic: "Grammar & Structure",
        prompt: "Not only _____ the scholarship, but she also graduated with first-class honors.",
        choices: ["she won", "did she win", "she did win", "won she"],
        correctIndex: 1,
        explanation: "เมื่อขึ้นต้นประโยคด้วยคำเชิงปฏิเสธ 'Not only' ต้องใช้รูป Inversion (กริยาช่วย + ประธาน + กริยาแท้) → 'did she win'",
      },
      {
        id: "eng-q2",
        topic: "Paragraph Organization",
        prompt: "Which transition word best introduces a contrasting idea between two sentences?",
        choices: ["Furthermore", "Consequently", "Nevertheless", "Similarly"],
        correctIndex: 2,
        explanation: "'Nevertheless' (อย่างไรก็ตาม) ใช้เชื่อมความคิดที่ขัดแย้งกัน",
      },
      {
        id: "eng-q3",
        topic: "Reading Inference",
        prompt: "If an author describes a new technology as a 'double-edged sword', what does the author imply?",
        choices: [
          "It is extremely sharp and dangerous to touch.",
          "It brings both significant benefits and potential drawbacks.",
          "It is outdated and should be replaced immediately.",
          "It is twice as fast as previous versions.",
        ],
        correctIndex: 1,
        explanation: "สำนวน 'double-edged sword' (ดาบสองคม) หมายถึงสิ่งที่มีทั้งข้อดีและข้อเสียควบคู่กัน",
      },
    ],
  },
  {
    id: "alevel-thai",
    category: "alevel",
    code: "Thai",
    name: "A-Level ภาษาไทย",
    emoji: "📖",
    color: "#ea580c",
    description: "การอ่านจับใจความ, การเขียนเชิงเหตุผล, การพูด-ฟัง และหลักการใช้ภาษาไทย",
    durationMinutes: 90,
    questionCount: "50 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-thai"),
    quizQuestions: [
      {
        id: "thai-q1",
        topic: "การใช้คำและสะกดคำ",
        prompt: "ข้อใดสะกดคำถูกต้องทุกคำ?",
        choices: [
          "อนุญาต, สังเกต, กะเพรา",
          "อนุญาติ, สังเกตุ, กระเพรา",
          "อนุญาต, สังเกตุ, กะเพรา",
          "อนุญาติ, สังเกต, กระเพรา",
        ],
        correctIndex: 0,
        explanation: "คำที่สะกดถูกต้องตามพจนานุกรมคือ 'อนุญาต' (ไม่มีสระอิ), 'สังเกต' (ไม่มีสระอุ) และ 'กะเพรา' (ไม่มี ร)",
      },
      {
        id: "thai-q2",
        topic: "โวหารการเขียน",
        prompt: "ข้อความที่มุ่งอธิบายชี้แจงเรื่องราวให้ผู้อ่านเข้าใจอย่างกระจ่างแจ้งตรงตามข้อเท็จจริง จัดเป็นโวหารประเภทใด?",
        choices: ["บรรยายโวหาร", "พรรณนาโวหาร", "เทศนาโวหาร", "อธิบายโวหาร"],
        correctIndex: 3,
        explanation: "อธิบายโวหารมุ่งชี้แจงเหตุผล ขั้นตอน หรือนิยามให้ผู้อ่านเกิดความเข้าใจชัดเจน",
      },
      {
        id: "thai-q3",
        topic: "ประโยคกำกวม",
        prompt: "ข้อใดเป็นประโยคที่มีความหมายกำกวม?",
        choices: [
          "นักเรียนชั้น ม.6 ทุกคนเข้าห้องประชุมแล้ว",
          "คนขับรถของคุณพ่อป่วยตั้งแต่เมื่อวาน",
          "แม่ซื้อส้มโอจากตลาดมาสองลูก",
          "ฝนตกหนักทำให้การจราจรติดขัด",
        ],
        correctIndex: 1,
        explanation: "'คนขับรถของคุณพ่อ' ตีความได้ 2 แบบ คือ คนขับรถที่เป็นลูกจ้างของคุณพ่อ หรือ คนที่ขับรถคันที่เป็นของคุณพ่อ",
      },
    ],
  },
  {
    id: "alevel-social",
    category: "alevel",
    code: "Soc",
    name: "A-Level สังคมศึกษา",
    emoji: "🌏",
    color: "#16a34a",
    description: "ครบทั้ง 5 สาระ: ศาสนา, หน้าที่พลเมือง, เศรษฐศาสตร์, ประวัติศาสตร์ และภูมิศาสตร์",
    durationMinutes: 90,
    questionCount: "50 ข้อ",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-social"),
    quizQuestions: [
      {
        id: "soc-q1",
        topic: "เศรษฐศาสตร์",
        prompt: "เมื่อเกิดภาวะเงินเฟ้อรุนแรง ธนาคารกลางมักใช้นโยบายการเงินแบบใดเพื่อชะลอความร้อนแรงของเศรษฐกิจ?",
        choices: [
          "ลดอัตราดอกเบี้ยนโยบาย",
          "ปรับขึ้นอัตราดอกเบี้ยนโยบาย",
          "พิมพ์ธนบัตรเพิ่มเข้าสู่ระบบ",
          "ลดอัตราเงินสดสำรองตามกฎหมาย",
        ],
        correctIndex: 1,
        explanation: "การขึ้นอัตราดอกเบี้ยนโยบาย (นโยบายการเงินแบบเข้มงวด) ช่วยลดปริมาณเงินหมุนเวียนและชะลอเงินเฟ้อ",
      },
      {
        id: "soc-q2",
        topic: "พระพุทธศาสนา",
        prompt: "หลักธรรมใดในอริยสัจ 4 ที่หมายถึง 'สาเหตุแห่งทุกข์'?",
        choices: ["ทุกข์", "สมุทัย", "นิโรธ", "มรรค"],
        correctIndex: 1,
        explanation: "อริยสัจ 4: ทุกข์ (ความทุกข์), สมุทัย (เหตุแห่งทุกข์), นิโรธ (ความดับทุกข์), มรรค (หนทางดับทุกข์)",
      },
      {
        id: "soc-q3",
        topic: "ภูมิศาสตร์",
        prompt: "เส้นแบ่งเขตวันสากล (International Date Line) พาดผ่านบริเวณลองจิจูดใดเป็นหลัก?",
        choices: ["0 องศา", "90 องศาตะวันออก", "180 องศา", "23.5 องศาเหนือ"],
        correctIndex: 2,
        explanation: "เส้นแบ่งเขตวันสากลอยู่ที่ลองจิจูด 180 องศา กลางมหาสมุทรแปซิฟิก",
      },
    ],
  },
  {
    id: "alevel-sci",
    category: "alevel",
    code: "Sci",
    name: "A-Level วิทยาศาสตร์ประยุกต์",
    emoji: "🔭",
    color: "#db2777",
    description: "วิทยาศาสตร์พื้นฐานสำหรับสายศิลป์: ชีวภาพ, กายภาพ และโลก-อวกาศ",
    durationMinutes: 90,
    questionCount: "30 ข้อ (ปรนัย 26 + เชิงซ้อน 4)",
    maxScore: 100,
    blueprintUrl: MYTCAS_BLUEPRINT_URL,
    resourceLinks: [
      { label: "myTCAS Blueprint", url: MYTCAS_BLUEPRINT_URL },
      { label: "MonkeyEveryday", url: MONKEY_URL },
    ],
    papers: makeStandardPapers("alevel-sci"),
    quizQuestions: [
      {
        id: "sci-q1",
        topic: "วิทยาศาสตร์โลกและอวกาศ",
        prompt: "แก๊สเรือนกระจกชนิดใดที่มีปริมาณการปล่อยจากกิจกรรมมนุษย์ (เช่น การเผาไหม้เชื้อเพลิงฟอสซิล) มากที่สุด?",
        choices: ["ออกซิเจน (O₂)", "คาร์บอนไดออกไซด์ (CO₂)", "ไนโตรเจน (N₂)", "อาร์กอน (Ar)"],
        correctIndex: 1,
        explanation: "CO₂ เป็นแก๊สเรือนกระจกหลักที่เพิ่มขึ้นจากการเผาไหม้เชื้อเพลิงฟอสซิลและอุตสาหกรรม",
      },
      {
        id: "sci-q2",
        topic: "วิทยาศาสตร์กายภาพ",
        prompt: "คลื่นแม่เหล็กไฟฟ้าชนิดใดต่อไปนี้มีความถี่สูงที่สุด?",
        choices: ["คลื่นวิทยุ", "รังสีอินฟราเรด", "แสงที่ตามองเห็น", "รังสีแกมมา"],
        correctIndex: 3,
        explanation: "เรียงความถี่จากต่ำไปสูง: วิทยุ < ไมโครเวฟ < อินฟราเรด < แสง < อัลตราไวโอเลต < รังสีเอกซ์ < รังสีแกมมา",
      },
      {
        id: "sci-q3",
        topic: "วิทยาศาสตร์ชีวภาพ",
        prompt: "การรักษาดุลยภาพอุณหภูมิร่างกายของมนุษย์เมื่ออากาศร้อน ร่างกายจะตอบสนองอย่างไร?",
        choices: [
          "หลอดเลือดฝอยที่ผิวหนังหดตัวและหยุดขับเหงื่อ",
          "หลอดเลือดฝอยที่ผิวหนังขยายตัวและต่อมเหงื่อขับเหงื่อมากขึ้น",
          "กล้ามเนื้อสั่นเพื่อสร้างความร้อนเพิ่ม",
          "อัตราการเผาผลาญเพิ่มขึ้นอย่างรวดเร็ว",
        ],
        correctIndex: 1,
        explanation: "เมื่อร้อน หลอดเลือดฝอยที่ผิวหนังขยายตัวเพื่อระบายความร้อน และเหงื่อระเหยช่วยดึงความร้อนออกจากร่างกาย",
      },
    ],
  },
];

export function filterExamBankSubjects(
  subjects: ExamBankSubject[],
  category: ExamBankCategory | "all",
  query: string
): ExamBankSubject[] {
  const q = normalizeTitle(query);
  return subjects.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (!q) return true;
    return (
      normalizeTitle(item.name).includes(q) ||
      normalizeTitle(item.code).includes(q) ||
      normalizeTitle(item.description).includes(q) ||
      item.papers.some(
        (p) => normalizeTitle(p.label).includes(q) || normalizeTitle(p.yearTag).includes(q)
      )
    );
  });
}

export function getExamBankStats(
  subjects: ExamBankSubject[],
  logs: ExamPracticeLog[]
): {
  totalPapers: number;
  practicedCount: number;
  scoredCount: number;
  avgPct: number | null;
  bestPct: number | null;
} {
  const totalPapers = subjects.reduce((sum, s) => sum + s.papers.length, 0);
  const validPaperIds = new Set(subjects.flatMap((s) => s.papers.map((p) => p.id)));
  const relevantLogs = logs.filter((l) => validPaperIds.has(l.paperId));

  const scoredPcts = relevantLogs
    .filter((l) => l.score !== null && l.maxScore > 0)
    .map((l) => Math.round(((l.score as number) / l.maxScore) * 100));

  const avgPct =
    scoredPcts.length > 0
      ? Math.round(scoredPcts.reduce((sum, p) => sum + p, 0) / scoredPcts.length)
      : null;
  const bestPct = scoredPcts.length > 0 ? Math.max(...scoredPcts) : null;

  return {
    totalPapers,
    practicedCount: relevantLogs.length,
    scoredCount: scoredPcts.length,
    avgPct,
    bestPct,
  };
}

/**
 * Converts a user-supplied PDF / Google Drive URL or safe local `/exams/*.pdf` path
 * into an iframe-embeddable URL. Returns null if empty or unsafe.
 */
export function toEmbeddablePdfUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Allow safe static local PDFs served from public/exams/
  if (trimmed.startsWith("/exams/")) {
    if (trimmed.includes("..") || trimmed.includes("\\") || trimmed.startsWith("//")) {
      return null;
    }
    return trimmed;
  }

  if (!/^https?:\/\//i.test(trimmed)) return null;

  // Convert Google Drive share links:
  // https://drive.google.com/file/d/<FILE_ID>/view?... -> https://drive.google.com/file/d/<FILE_ID>/preview
  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }

  return trimmed;
}

/**
 * Resolves the active PDF URL for an exam paper.
 * Priority: user's saved customUrl > static paper.pdfUrl > null (falls back to built-in A4 paper).
 */
export function resolvePaperPdfSource(
  paper: ExamBankPaper,
  existingLog: ExamPracticeLog | null
): string | null {
  if (existingLog?.customUrl) {
    const userUrl = toEmbeddablePdfUrl(existingLog.customUrl);
    if (userUrl) return userUrl;
  }
  if (paper.pdfUrl) {
    return toEmbeddablePdfUrl(paper.pdfUrl);
  }
  return null;
}

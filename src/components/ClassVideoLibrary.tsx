"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Gauge,
  Settings,
  Maximize,
  HelpCircle,
  Check,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Share2,
  Award,
  BookOpen,
  FileText,
  Search,
  GraduationCap,
  Gift,
  ChevronRight,
  Plus,
  Download,
  Upload,
  Copy,
  Clock,
  X,
  Film,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import {
  parseYouTubeId,
  downloadH5PFile,
  importH5PFormat,
  formatSecondsToTime,
  parseTimeToSeconds,
} from "@/lib/h5pConverter";

interface YTPlayerEvent {
  target: YTPlayerInstance;
  data?: number;
}

interface YTPlayerInstance {
  destroy?: () => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  setPlaybackRate?: (rate: number) => void;
  getAvailableQualityLevels?: () => string[];
  getPlaybackQuality?: () => string;
  setPlaybackQuality?: (quality: string) => void;
  mute?: () => void;
  unMute?: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string,
    options: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, string | number | undefined>;
      events: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
        onError?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface VideoTranscriptItem {
  time: string;
  seconds: number;
  speaker: string;
  text: string;
}

export interface SyllabusChapter {
  id: string;
  title: string;
  time: string;
  seconds: number;
  summary: string;
}

export interface MilestoneOption {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface VideoMilestone {
  id: string;
  seconds: number;
  timeFormatted: string;
  title: string;
  question: string;
  options: MilestoneOption[];
  points: number;
  hint?: string;
}

export interface TutorInfo {
  name: string;
  avatar: string;
  school: string;
  grade: string;
  bio: string;
  sessions: number;
  specialty: string;
  badge?: string;
}

export interface VideoLesson {
  id: string;
  youtubeId: string;
  title: string;
  duration: string;
  totalSeconds: number;
  subject: string;
  gradeLevel: string;
  track?: "sat" | "ielts" | "science";
  tutor: TutorInfo;
  syllabus: SyllabusChapter[];
  transcript: VideoTranscriptItem[];
  milestones: VideoMilestone[];
}

export const QUALITY_LABELS: Record<string, { label: string; badge?: string }> = {
  auto: { label: "Tự động", badge: "Auto" },
  default: { label: "Tự động", badge: "Auto" },
  hd1080: { label: "1080p", badge: "Full HD" },
  hd720: { label: "720p", badge: "HD" },
  large: { label: "480p", badge: "SD" },
  medium: { label: "360p" },
  small: { label: "240p" },
  tiny: { label: "144p" },
};

export function getDefaultLessons(isVi: boolean): VideoLesson[] {
  return [
    {
      id: "sat-math-vectors-linear",
      youtubeId: "fNk_zzaMoSs",
      title: isVi
        ? "Digital SAT Math — Tư duy Vector & Biểu diễn Hình học Tuyến tính"
        : "Digital SAT Math — Vectors & Linear Geometric Intuition",
      duration: "9:51",
      totalSeconds: 591,
      subject: "Digital SAT Math",
      gradeLevel: isVi ? "Digital SAT · Toán tư duy" : "Digital SAT · Math Reasoning",
      track: "sat",
      tutor: {
        name: isVi ? "Ban Học Thuật Digital SAT" : "Digital SAT Academic Team",
        avatar: "/brand/mascot-owl.png",
        school: "The Pencily Peer Academy",
        grade: isVi ? "Mục tiêu Math 700+" : "Target Math 700+",
        bio: isVi
          ? "Chuyên đề trực quan hóa tọa độ, phép cộng vector và biến đổi tuyến tính giúp giải nhanh các câu hỏi khó trong Module 2 Digital SAT."
          : "Visual breakdown of coordinates, vector addition, and linear scaling for hard Digital SAT Module 2 problems.",
        sessions: 84,
        specialty: "SAT Math · Desmos · Geometry",
      },
      syllabus: [
        {
          id: "sat-ch-1",
          title: isVi ? "1. Ba góc nhìn về Vector: Vật lý, Tin học & Toán học" : "1. Three Perspectives on Vectors",
          time: "0:45",
          seconds: 45,
          summary: isVi
            ? "Phân biệt cách biểu diễn mũi tên hình học và cặp tọa độ (x, y) trên mặt phẳng."
            : "Bridging geometric arrows with ordered coordinate pairs (x, y).",
        },
        {
          id: "sat-ch-2",
          title: isVi ? "2. Phép cộng vector theo quy tắc nối đuôi" : "2. Tip-to-Tail Vector Addition",
          time: "4:10",
          seconds: 250,
          summary: isVi
            ? "Cộng từng thành phần tọa độ tương ứng với việc tịnh tiến liên tiếp trên hệ trục."
            : "Component-wise addition mirrors sequential translations on the coordinate plane.",
        },
        {
          id: "sat-ch-3",
          title: isVi ? "3. Nhân vô hướng & Co giãn hệ trục" : "3. Scalar Multiplication & Scaling",
          time: "7:20",
          seconds: 440,
          summary: isVi
            ? "Tác động của hệ số dương, âm và phân số lên độ dài và hướng của đoạn thẳng."
            : "How positive, negative, and fractional scalars stretch or flip direction.",
        },
      ],
      transcript: [
        {
          time: "0:45",
          seconds: 45,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Trong toán học tọa độ, mỗi cặp số [x, y] biểu diễn một bước di chuyển từ gốc tọa độ O theo phương ngang và phương dọc."
            : "In coordinate math, every ordered pair [x, y] represents a horizontal and vertical displacement from the origin.",
        },
        {
          time: "4:10",
          seconds: 250,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Khi cộng hai vector [1, 2] và [3, -1], ta chỉ cần cộng riêng hoành độ với hoành độ và tung độ với tung độ."
            : "When adding [1, 2] and [3, -1], add the x-components together and the y-components together.",
        },
        {
          time: "7:20",
          seconds: 440,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Nhân một vector với số âm sẽ đảo ngược hoàn toàn hướng của nó trên mặt phẳng tọa độ."
            : "Multiplying a vector by a negative scalar reverses its direction across the origin.",
        },
      ],
      milestones: [
        {
          id: "sat-vec-m1",
          seconds: 95,
          timeFormatted: "1:35",
          title: isVi ? "Biểu diễn tọa độ vector" : "Coordinate Representation",
          question: isVi
            ? "Một điểm xuất phát từ gốc tọa độ O(0, 0), dịch sang phải 4 đơn vị và xuống dưới 3 đơn vị. Tọa độ biểu diễn tương ứng là?"
            : "Starting at the origin O(0, 0), moving 4 units right and 3 units down corresponds to which coordinate pair?",
          options: [
            {
              id: "sat-vec-1a",
              text: "(4, -3)",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Sang phải là chiều dương trục Ox (+4), xuống dưới là chiều âm trục Oy (-3)."
                : "Correct! Right is positive x (+4) and down is negative y (-3).",
            },
            {
              id: "sat-vec-1b",
              text: "(-4, 3)",
              isCorrect: false,
              explanation: isVi ? "Dấu của cả hai tọa độ đang bị đảo ngược." : "Both signs are inverted.",
            },
            {
              id: "sat-vec-1c",
              text: "(3, -4)",
              isCorrect: false,
              explanation: isVi ? "Hoành độ x luôn viết trước tung độ y." : "Remember x comes before y.",
            },
            {
              id: "sat-vec-1d",
              text: "(4, 3)",
              isCorrect: false,
              explanation: isVi ? "Đi xuống dưới ứng với giá trị âm của tung độ." : "Moving down gives a negative y value.",
            },
          ],
          points: 5,
          hint: isVi ? "Chiều phải là +x, chiều xuống là -y." : "Right is +x, down is -y.",
        },
        {
          id: "sat-vec-m2",
          seconds: 290,
          timeFormatted: "4:50",
          title: isVi ? "Phép cộng thành phần" : "Component Addition",
          question: isVi
            ? "Cho hai vector u = (2, -5) và v = (-6, 8). Tổng u + v có tọa độ là bao nhiêu?"
            : "Given u = (2, -5) and v = (-6, 8), what is the sum u + v?",
          options: [
            {
              id: "sat-vec-2a",
              text: "(-4, 3)",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Hoành độ: 2 + (-6) = -4; tung độ: -5 + 8 = 3."
                : "Correct! x: 2 + (-6) = -4; y: -5 + 8 = 3.",
            },
            {
              id: "sat-vec-2b",
              text: "(8, 3)",
              isCorrect: false,
              explanation: isVi ? "Chú ý dấu âm của -6 khi cộng với 2." : "Watch the negative sign on -6.",
            },
            {
              id: "sat-vec-2c",
              text: "(-4, -13)",
              isCorrect: false,
              explanation: isVi ? "Kiểm tra lại phép tính -5 + 8." : "Recheck -5 + 8.",
            },
            {
              id: "sat-vec-2d",
              text: "(4, -3)",
              isCorrect: false,
              explanation: isVi ? "Kết quả đang bị ngược dấu so với tổng thực tế." : "Signs are flipped.",
            },
          ],
          points: 5,
          hint: isVi ? "Cộng riêng từng cặp (x1 + x2, y1 + y2)." : "Add x-coordinates and y-coordinates separately.",
        },
        {
          id: "sat-vec-m3",
          seconds: 490,
          timeFormatted: "8:10",
          title: isVi ? "Tác động của phép nhân vô hướng" : "Scalar Multiplication Effect",
          question: isVi
            ? "Khi nhân vector w = (3, -2) với hệ số vô hướng k = -2, điều gì xảy ra?"
            : "When vector w = (3, -2) is multiplied by scalar k = -2, what happens?",
          options: [
            {
              id: "sat-vec-3a",
              text: isVi
                ? "Độ dài tăng gấp đôi và đảo ngược hướng thành (-6, 4)"
                : "Its length doubles and its direction flips to (-6, 4)",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! |-2| = 2 làm độ dài tăng gấp đôi và dấu trừ đảo chiều thành (-6, 4)."
                : "Correct! Magnitude scales by |-2| = 2 and the negative sign reverses direction to (-6, 4).",
            },
            {
              id: "sat-vec-3b",
              text: isVi ? "Độ dài giảm một nửa và giữ nguyên hướng" : "Length halves with the same direction",
              isCorrect: false,
              explanation: isVi ? "Nhân với -2 làm tăng độ dài gấp 2, không phải giảm." : "Multiplying by -2 doubles the length.",
            },
            {
              id: "sat-vec-3c",
              text: isVi ? "Tọa độ trở thành (1, -4)" : "Coordinates become (1, -4)",
              isCorrect: false,
              explanation: isVi ? "Đây là phép nhân từng thành phần, không phải phép cộng." : "Multiply each component rather than adding.",
            },
            {
              id: "sat-vec-3d",
              text: isVi ? "Vector xoay góc 90 độ" : "Vector rotates by 90 degrees",
              isCorrect: false,
              explanation: isVi ? "Nhân số âm đảo hướng 180 độ trên cùng đường thẳng." : "A negative scalar flips direction 180 degrees.",
            },
          ],
          points: 5,
          hint: isVi ? "Nhân từng thành phần với -2." : "Multiply both coordinates by -2.",
        },
      ],
    },
    {
      id: "ielts-speaking-vocal-clarity",
      youtubeId: "eIho2S0ZahI",
      title: isVi
        ? "IELTS Speaking — Cách diễn đạt rõ ràng, có nhịp điệu & thuyết phục"
        : "IELTS Speaking — Vocal Clarity, Pacing & Persuasive Delivery",
      duration: "9:58",
      totalSeconds: 598,
      subject: "IELTS Speaking",
      gradeLevel: isVi ? "IELTS Academic · Speaking 6.5+" : "IELTS Academic · Speaking 6.5+",
      track: "ielts",
      tutor: {
        name: isVi ? "Ban Học Thuật IELTS" : "IELTS Peer Mentors",
        avatar: "/brand/mascot-owl.png",
        school: "The Pencily Peer Academy",
        grade: isVi ? "Mục tiêu Speaking 6.5+" : "Target Speaking 6.5+",
        bio: isVi
          ? "Phân tích kỹ thuật kiểm soát tốc độ nói, nhấn trọng âm và ngắt nghỉ tự nhiên để nâng điểm Pronunciation và Fluency trong IELTS Speaking."
          : "Breakdown of pace, vocal register, prosody, and intentional pauses to lift IELTS Pronunciation and Fluency scores.",
        sessions: 62,
        specialty: "IELTS Speaking · Pronunciation · Fluency",
      },
      syllabus: [
        {
          id: "ielts-ch-1",
          title: isVi ? "1. Tránh các thói quen làm giảm độ tin cậy khi nói" : "1. Habits That Weaken Spoken Clarity",
          time: "1:10",
          seconds: 70,
          summary: isVi
            ? "Nhận diện lỗi nói đều đều thiếu nhấn nhá và lặp từ nối máy móc."
            : "Spotting monotone delivery and repetitive filler words.",
        },
        {
          id: "ielts-ch-2",
          title: isVi ? "2. Bốn nền tảng HAIL để trả lời có chiều sâu" : "2. The Four HAIL Foundations",
          time: "4:20",
          seconds: 260,
          summary: isVi
            ? "Trung thực, tự nhiên, nhất quán và hướng tới người nghe trong Part 2 & Part 3."
            : "Honesty, Authenticity, Integrity, and Love applied to IELTS Part 2 & 3.",
        },
        {
          id: "ielts-ch-3",
          title: isVi ? "3. Kiểm soát ngữ điệu, nhịp độ & khoảng lặng" : "3. Register, Prosody & Strategic Silence",
          time: "6:30",
          seconds: 390,
          summary: isVi
            ? "Sử dụng khoảng lặng 1 giây thay cho 'um/uh' để tăng điểm Fluency."
            : "Replacing 'um/uh' fillers with crisp pauses to boost Fluency.",
        },
      ],
      transcript: [
        {
          time: "1:10",
          seconds: 70,
          speaker: isVi ? "Diễn giả" : "Speaker",
          text: isVi
            ? "Khi phát biểu, cách chúng ta nói quan trọng không kém nội dung ta muốn truyền đạt."
            : "How we deliver our ideas shapes how clearly listeners understand and trust them.",
        },
        {
          time: "4:20",
          seconds: 260,
          speaker: isVi ? "Diễn giả" : "Speaker",
          text: isVi
            ? "Ngữ điệu (prosody) là nhạc tính của giọng nói giúp người nghe nhận ra ý chính mà không bị mệt mỏi."
            : "Prosody is the sing-song melody of speech that gives meaning and prevents monotone fatigue.",
        },
        {
          time: "6:30",
          seconds: 390,
          speaker: isVi ? "Diễn giả" : "Speaker",
          text: isVi
            ? "Đừng ngại khoảng lặng — một nhịp dừng ngắn có chủ đích mạnh hơn nhiều so với việc chêm liên tục 'um' và 'ah'."
            : "There is nothing wrong with a bit of silence — an intentional pause is far stronger than filler words.",
        },
      ],
      milestones: [
        {
          id: "ielts-spk-m1",
          seconds: 105,
          timeFormatted: "1:45",
          title: isVi ? "Tiêu chí Fluency trong IELTS" : "IELTS Fluency Strategy",
          question: isVi
            ? "Khi cần 1 giây suy nghĩ ý tiếp theo trong IELTS Speaking Part 3, cách xử lý nào giúp giữ điểm Fluency tốt nhất?"
            : "When you need a second to organize your next thought in IELTS Speaking Part 3, which habit best protects your Fluency score?",
          options: [
            {
              id: "ielts-spk-1a",
              text: isVi
                ? "Dừng ngắt nhịp ngắn tự nhiên rồi chuyển ý mạch lạc"
                : "Take a brief, calm pause at a clause boundary and continue clearly",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Giám khảo đánh giá cao khoảng nghỉ tự nhiên theo cụm nghĩa hơn là lặp 'umm, like, you know'."
                : "Correct! Examiners reward natural content-related pauses over repetitive verbal fillers.",
            },
            {
              id: "ielts-spk-1b",
              text: isVi ? "Nói thật nhanh để không có khoảng trống nào" : "Rush quickly without pausing at all",
              isCorrect: false,
              explanation: isVi ? "Nói quá nhanh dễ gây nuốt âm và giảm độ rõ ràng." : "Rushing harms articulation and clarity.",
            },
            {
              id: "ielts-spk-1c",
              text: isVi ? "Lặp lại cụm 'umm, actually, like' liên tục" : "Repeat 'umm, actually, like' continuously",
              isCorrect: false,
              explanation: isVi ? "Lạm dụng từ đệm làm gián đoạn độ trôi chảy." : "Excessive fillers lower Fluency.",
            },
            {
              id: "ielts-spk-1d",
              text: isVi ? "Hạ giọng thật nhỏ đến khi nghĩ xong" : "Drop your voice to a whisper",
              isCorrect: false,
              explanation: isVi ? "Giữ âm lượng ổn định giúp giám khảo nghe rõ phát âm." : "Keep steady vocal projection.",
            },
          ],
          points: 5,
          hint: isVi ? "Nghĩ đến tác dụng của khoảng lặng tự nhiên." : "Think about intentional silence vs fillers.",
        },
        {
          id: "ielts-spk-m2",
          seconds: 310,
          timeFormatted: "5:10",
          title: isVi ? "Vai trò của Prosody (Ngữ điệu)" : "Role of Prosody",
          question: isVi
            ? "Yếu tố 'Prosody' (ngữ điệu) đóng góp trực tiếp nhất vào tiêu chí chấm điểm nào của IELTS Speaking?"
            : "Which IELTS Speaking criterion directly rewards natural 'Prosody' (intonation and stress)?",
          options: [
            {
              id: "ielts-spk-2a",
              text: "Pronunciation",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Pronunciation đánh giá cả phát âm âm vị, trọng âm câu lẫn ngữ điệu tự nhiên."
                : "Correct! Pronunciation assesses word stress, sentence stress, and natural intonation.",
            },
            {
              id: "ielts-spk-2b",
              text: "Lexical Resource",
              isCorrect: false,
              explanation: isVi ? "Lexical Resource chấm vốn từ vựng và collocations." : "Lexical Resource evaluates vocabulary.",
            },
            {
              id: "ielts-spk-2c",
              text: "Grammatical Range",
              isCorrect: false,
              explanation: isVi ? "Grammatical Range chấm cấu trúc ngữ pháp." : "Grammatical Range evaluates grammar.",
            },
            {
              id: "ielts-spk-2d",
              text: "Task Achievement",
              isCorrect: false,
              explanation: isVi ? "Task Achievement là tiêu chí của IELTS Writing Task 1." : "Task Achievement belongs to Writing.",
            },
          ],
          points: 5,
          hint: isVi ? "Liên quan trực tiếp đến cách phát âm và lên xuống giọng." : "Directly tied to how speech sounds.",
        },
        {
          id: "ielts-spk-m3",
          seconds: 500,
          timeFormatted: "8:20",
          title: isVi ? "Nhấn trọng âm từ khóa" : "Keyword Stress",
          question: isVi
            ? "Kỹ thuật nào giúp câu trả lời Part 2 của bạn nghe tự nhiên và dễ theo dõi hơn?"
            : "Which technique makes an IELTS Part 2 long turn easier to follow?",
          options: [
            {
              id: "ielts-spk-3a",
              text: isVi
                ? "Thay đổi nhịp độ nhẹ và nhấn trọng âm vào các từ khóa mang nghĩa chính"
                : "Vary pacing slightly and stress key content words",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Nhấn đúng từ mang thông tin chính giúp bài nói có điểm nhấn rõ ràng."
                : "Correct! Stressing content words creates clear focal points for the examiner.",
            },
            {
              id: "ielts-spk-3b",
              text: isVi ? "Đọc thuộc lòng với một cao độ duy nhất" : "Recite memorized sentences on a flat pitch",
              isCorrect: false,
              explanation: isVi ? "Giọng đọc thuộc lòng đơn điệu dễ bị trừ điểm." : "Flat memorized delivery hurts Band 7+.",
            },
            {
              id: "ielts-spk-3c",
              text: isVi ? "Lên giọng ở cuối mọi câu trần thuật" : "Use rising intonation on every statement",
              isCorrect: false,
              explanation: isVi ? "Lên giọng mọi câu tạo cảm giác thiếu chắc chắn." : "Constant uptalk sounds uncertain.",
            },
            {
              id: "ielts-spk-3d",
              text: isVi ? "Bỏ qua toàn bộ liên từ chuyển đoạn" : "Remove all signpost transitions",
              isCorrect: false,
              explanation: isVi ? "Liên từ tự nhiên giúp kết nối mạch kể chuyện." : "Natural signposting improves coherence.",
            },
          ],
          points: 5,
          hint: isVi ? "Kết hợp tốc độ và nhấn trọng âm ý chính." : "Combine pacing with content-word stress.",
        },
      ],
    },
    {
      id: "ptnk-hoa-hoc-11-chuan-do-acid-base",
      youtubeId: "ANi709MYnWg",
      title: isVi
        ? "Hóa học 11 — Phản ứng & Phương pháp Chuẩn độ Acid–Base"
        : "Chemistry 11 — Acid–Base Reactions & Titration Method",
      duration: "11:17",
      totalSeconds: 677,
      subject: isVi ? "Hóa học 11" : "Chemistry 11",
      gradeLevel: isVi ? "Khoa học Tự nhiên · Học liệu PTNK" : "STEM · Acid–Base Chemistry",
      track: "science",
      tutor: {
        name: isVi ? "Tổ Hóa học PTNK · The Pencily" : "PTNK Chemistry · The Pencily",
        avatar: "/brand/mascot-owl.png",
        school: isVi ? "Trường Phổ Thông Năng Khiếu - ĐHQG TP.HCM" : "High School for the Gifted - VNU-HCM",
        grade: isVi ? "Học liệu chuyên đề Hóa 11" : "Grade 11 Chemistry",
        bio: isVi
          ? "Chuyên đề tương tác về nguyên lý cho–nhận proton (Brønsted–Lowry), điểm tương đương và bài tập chuẩn độ dung dịch."
          : "Interactive lecture on Brønsted–Lowry proton transfer, equivalence points, and analytical titration stoichiometry.",
        sessions: 124,
        specialty: isVi ? "Chuẩn độ acid-base · Oxi hóa – Khử" : "Titration · Redox",
      },
      syllabus: [
        {
          id: "ptnk-ch-1",
          title: isVi ? "1. Nguyên tắc chuẩn độ dung dịch Acid – Base" : "1. Principles of Acid–Base Titration",
          time: "1:20",
          seconds: 80,
          summary: isVi
            ? "Sử dụng dung dịch chuẩn đã biết nồng độ để xác định nồng độ dung dịch chưa biết."
            : "Using a standard solution of known molarity to determine unknown concentration.",
        },
        {
          id: "ptnk-ch-2",
          title: isVi ? "2. Thực hành thí nghiệm & Điểm tương đương" : "2. Experimental Setup & Equivalence Point",
          time: "5:15",
          seconds: 315,
          summary: isVi
            ? "Quy trình tráng buret, dùng pipet và quan sát sự đổi màu của chất chỉ thị."
            : "Rinsing the burette, pipetting analyte, and detecting indicator color shifts.",
        },
        {
          id: "ptnk-ch-3",
          title: isVi ? "3. Bài tập vận dụng: 10FeSO4 + 2KMnO4 + 8H2SO4" : "3. Application: 10FeSO4 + 2KMnO4 + 8H2SO4",
          time: "9:56",
          seconds: 596,
          summary: isVi
            ? "Tính toán tỉ lệ mol chuẩn độ giữa chất khử và chất oxi hóa trong môi trường acid."
            : "Calculating stoichiometric titration ratios in acidic medium.",
        },
      ],
      transcript: [
        {
          time: "1:20",
          seconds: 80,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Chuẩn độ acid–base dựa trên phản ứng trung hòa giữa ion H+ và OH- với tỉ lệ mol xác định."
            : "Acid-base titration relies on the precise neutralization ratio between H+ and OH- ions.",
        },
        {
          time: "5:15",
          seconds: 315,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Điểm tương đương là thời điểm chất chuẩn phản ứng vừa đủ với toàn bộ lượng chất cần xác định."
            : "The equivalence point occurs when the titrant has reacted stoichiometrically with the analyte.",
        },
        {
          time: "9:56",
          seconds: 596,
          speaker: isVi ? "Giảng viên" : "Instructor",
          text: isVi
            ? "Dựa vào hệ số cân bằng phương trình ion hoặc oxi hóa khử, ta rút ra ngay tỉ lệ mol phản ứng."
            : "Balanced stoichiometric coefficients give the exact molar ratio for unknown concentration.",
        },
      ],
      milestones: [
        {
          id: "ptnk-m-1",
          seconds: 80,
          timeFormatted: "1:20",
          title: isVi ? "Dụng cụ chuẩn độ chính xác" : "Precision Titration Apparatus",
          question: isVi
            ? "Trong thí nghiệm chuẩn độ acid–base, dụng cụ chia vạch chính xác nào có khóa điều chỉnh nhỏ từng giọt dung dịch chuẩn?"
            : "Which calibrated glass apparatus has a stopcock to dispense titrant drop by drop?",
          options: [
            {
              id: "ptnk-opt-1a",
              text: isVi ? "Buret (Burette) thủy tinh có khóa chia giọt" : "Glass burette with stopcock",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Buret có vạch chia chính xác và khóa kiểm soát từng giọt dung dịch chuẩn."
                : "Correct! A burette offers calibrated volume readings and drop-by-drop control.",
            },
            {
              id: "ptnk-opt-1b",
              text: isVi ? "Ống đong chia vạch thông thường" : "Graduated cylinder",
              isCorrect: false,
              explanation: isVi ? "Ống đong có sai số lớn hơn và không có khóa nhỏ giọt." : "Not accurate enough for titration.",
            },
            {
              id: "ptnk-opt-1c",
              text: isVi ? "Cốc thủy tinh chịu nhiệt (Beaker)" : "Glass beaker",
              isCorrect: false,
              explanation: isVi ? "Cốc thủy tinh chỉ dùng đựng dung dịch." : "Beakers are for holding solutions.",
            },
            {
              id: "ptnk-opt-1d",
              text: isVi ? "Bình tam giác đậy nút kín" : "Stoppered conical flask",
              isCorrect: false,
              explanation: isVi ? "Bình tam giác dùng chứa dung dịch cần chuẩn độ đặt phía dưới buret." : "The conical flask holds the analyte.",
            },
          ],
          points: 5,
          hint: isVi ? "Ống thủy tinh dài gắn trên giá sắt có khóa xả ở đáy." : "Long vertical glass tube with a stopcock.",
        },
        {
          id: "ptnk-m-2",
          seconds: 315,
          timeFormatted: "5:15",
          title: isVi ? "Khái niệm Điểm tương đương" : "Equivalence Point",
          question: isVi
            ? "Khái niệm 'Điểm tương đương' trong phương pháp chuẩn độ là thời điểm nào sau đây?"
            : "What defines the 'Equivalence Point' in a titration?",
          options: [
            {
              id: "ptnk-opt-2a",
              text: isVi
                ? "Thời điểm chất chuẩn phản ứng vừa đủ với lượng chất cần xác định trong bình"
                : "When the titrant has reacted stoichiometrically with all analyte",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Tại điểm tương đương, số mol H+ bằng số mol OH- (hoặc số mol electron nhường bằng nhận)."
                : "Correct! Stoichiometric completion is reached at the equivalence point.",
            },
            {
              id: "ptnk-opt-2b",
              text: isVi ? "Thời điểm dung dịch bắt đầu sôi" : "When the solution begins to boil",
              isCorrect: false,
              explanation: isVi ? "Chuẩn độ diễn ra ở điều kiện phòng, không phụ thuộc nhiệt độ sôi." : "Incorrect.",
            },
            {
              id: "ptnk-opt-2c",
              text: isVi ? "Thời điểm dung dịch đạt bão hòa kết tủa" : "When precipitation saturates",
              isCorrect: false,
              explanation: isVi ? "Phản ứng trung hòa acid–base tạo nước và muối tan." : "Incorrect.",
            },
            {
              id: "ptnk-opt-2d",
              text: isVi ? "Thời điểm cạn hết dung môi" : "When solvent evaporates completely",
              isCorrect: false,
              explanation: isVi ? "Chưa đúng." : "Incorrect.",
            },
          ],
          points: 5,
          hint: isVi ? "Thời điểm phản ứng vừa đủ theo đúng tỉ lệ hóa học." : "Stoichiometric completion.",
        },
        {
          id: "ptnk-m-3",
          seconds: 596,
          timeFormatted: "9:56",
          title: isVi ? "Tỉ lệ mol phản ứng vận dụng" : "Stoichiometric Ratio",
          question: isVi
            ? "Xét phương trình: 10FeSO4 + 2KMnO4 + 8H2SO4 → 5Fe2(SO4)3 + K2SO4 + 2MnSO4 + 8H2O. Tỉ lệ mol giữa chất khử FeSO4 và chất oxi hóa KMnO4 là?"
            : "In 10FeSO4 + 2KMnO4 + 8H2SO4 → 5Fe2(SO4)3 + K2SO4 + 2MnSO4 + 8H2O, what is the molar ratio of FeSO4 to KMnO4?",
          options: [
            {
              id: "ptnk-opt-3a",
              text: isVi ? "5 : 1 (rút gọn từ 10 : 2)" : "5 : 1 (simplified from 10 : 2)",
              isCorrect: true,
              explanation: isVi
                ? "Chính xác! Hệ số cân bằng là 10 FeSO4 và 2 KMnO4 nên tỉ lệ mol là 10 : 2 = 5 : 1."
                : "Correct! 10 moles of FeSO4 react per 2 moles of KMnO4, simplifying to 5 : 1.",
            },
            {
              id: "ptnk-opt-3b",
              text: "1 : 1",
              isCorrect: false,
              explanation: isVi ? "Mn(+7) nhận 5e còn Fe(+2) nhường 1e." : "Check the electron transfer ratio.",
            },
            {
              id: "ptnk-opt-3c",
              text: "2 : 5",
              isCorrect: false,
              explanation: isVi ? "Tỉ lệ này đang bị đảo ngược." : "The ratio is reversed.",
            },
            {
              id: "ptnk-opt-3d",
              text: "10 : 8",
              isCorrect: false,
              explanation: isVi ? "8 là hệ số của môi trường H2SO4." : "8 is the coefficient of H2SO4.",
            },
          ],
          points: 5,
          hint: isVi ? "So sánh hệ số trước FeSO4 (10) và KMnO4 (2)." : "Compare the coefficients 10 and 2.",
        },
      ],
    },
  ];
}

interface UniformVideoControlsProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isMuted: boolean;
  milestones: VideoMilestone[];
  solvedMilestoneIds: string[];
  currentQuality: string;
  availableQualities: string[];
  autoPauseAtMilestone: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeSpeed: (speed: number) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onMilestoneClick: (milestone: VideoMilestone) => void;
  onSelectQuality: (quality: string) => void;
  onToggleAutoPause: () => void;
}

export const UniformVideoControls: React.FC<UniformVideoControlsProps> = ({
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  isMuted,
  milestones,
  solvedMilestoneIds,
  currentQuality,
  availableQualities,
  autoPauseAtMilestone,
  onTogglePlay,
  onSeek,
  onChangeSpeed,
  onToggleMute,
  onToggleFullscreen,
  onMilestoneClick,
  onSelectQuality,
  onToggleAutoPause,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsView, setSettingsView] = useState<"main" | "quality" | "speed">("main");

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
        setSettingsView("main");
      }
    };
    if (isSettingsOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isSettingsOpen]);

  const progressPercent = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current || duration <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(clickRatio * duration);
  };

  const currentQualityDisplay = useMemo(() => {
    const info = QUALITY_LABELS[currentQuality];
    if (info) {
      return info.badge ? `${info.label} (${info.badge})` : info.label;
    }
    return currentQuality || "Auto";
  }, [currentQuality]);

  const qualityList = useMemo(() => {
    const standardKeys = ["auto", "hd1080", "hd720", "large", "medium", "small"];
    const merged = Array.from(
      new Set(["auto", ...(availableQualities.length > 0 ? availableQualities : standardKeys)])
    );
    return merged.map((key) => {
      const meta = QUALITY_LABELS[key] || { label: key };
      return { id: key, label: meta.label, badge: meta.badge };
    });
  }, [availableQualities]);

  const speedList = [0.75, 1, 1.25, 1.5, 2];

  return (
    <div className="relative w-full bg-[#0F172A]/95 backdrop-blur-sm px-4 py-2.5 flex items-center gap-3.5 text-white select-none z-20 border-t border-white/10">
      <button
        type="button"
        onClick={onTogglePlay}
        className="hover:text-[#F7C644] transition-colors focus:outline-none shrink-0 cursor-pointer"
        aria-label={isPlaying ? "Tạm dừng" : "Phát"}
        title={isPlaying ? "Tạm dừng" : "Phát"}
      >
        {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
      </button>

      {/* Single Unified Scrubber with Checkpoint Markers */}
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        className="relative flex-1 h-6 flex items-center cursor-pointer group"
      >
        <div className="w-full h-1.5 bg-white/20 rounded-full overflow-visible relative">
          <div
            className="h-full bg-[#F7C644] rounded-full transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {duration > 0 &&
          milestones.map((m) => {
            const leftPercent = Math.min(Math.max((m.seconds / duration) * 100, 2), 98);
            const isCompleted = solvedMilestoneIds.includes(m.id);

            return (
              <button
                key={m.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onMilestoneClick(m);
                }}
                style={{ left: `${leftPercent}%` }}
                className={`absolute -translate-x-1/2 z-10 w-4 h-4 rounded-[4px] flex items-center justify-center border transition-transform hover:scale-125 cursor-pointer ${
                  isCompleted
                    ? "bg-emerald-500 border-emerald-200 text-[#0B1320]"
                    : "bg-[#F7C644] border-[#0F2747] text-[#0F2747]"
                }`}
                aria-label={`${m.timeFormatted}: ${m.title}`}
                title={`${m.timeFormatted} · ${m.title}`}
              >
                {isCompleted ? (
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                ) : (
                  <HelpCircle className="w-2.5 h-2.5 stroke-[2.5]" />
                )}
              </button>
            );
          })}

        <div
          style={{ left: `${progressPercent}%` }}
          className="absolute -translate-x-1/2 z-20 w-3 h-3.5 bg-white rounded-[3px] shadow-md pointer-events-none transition-transform group-hover:scale-110"
        />
      </div>

      <div className="font-mono text-[11px] tabular-nums whitespace-nowrap shrink-0">
        <span className="text-white font-semibold">{formatTime(currentTime)}</span>
        <span className="text-white/50"> / {formatTime(duration)}</span>
      </div>

      <div className="flex items-center gap-2.5 shrink-0 relative" ref={settingsMenuRef}>
        <button
          type="button"
          onClick={() => {
            const nextIdx = (speedList.indexOf(playbackRate) + 1) % speedList.length;
            onChangeSpeed(speedList[nextIdx]);
          }}
          className="hover:text-[#F7C644] transition-colors flex items-center gap-1 font-mono text-[11px] font-semibold cursor-pointer tabular-nums"
          title={`Tốc độ phát: ${playbackRate}x`}
          aria-label={`Tốc độ phát ${playbackRate}x`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>{playbackRate}x</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="hover:text-[#F7C644] transition-colors cursor-pointer"
          aria-label={isMuted ? "Bật tiếng" : "Tắt tiếng"}
          title={isMuted ? "Bật tiếng" : "Tắt tiếng"}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSettingsOpen(!isSettingsOpen);
            setSettingsView("main");
          }}
          className={`hover:text-[#F7C644] transition-colors cursor-pointer p-1 rounded-md ${
            isSettingsOpen ? "text-[#F7C644] bg-white/10" : ""
          }`}
          aria-label="Cài đặt trình phát"
          title="Cài đặt trình phát"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="hover:text-[#F7C644] transition-colors cursor-pointer"
          aria-label="Toàn màn hình"
          title="Toàn màn hình"
        >
          <Maximize className="w-4 h-4" />
        </button>

        {isSettingsOpen && (
          <div className="absolute bottom-11 right-0 z-50 w-64 bg-[#111C2E] rounded-xl border border-white/15 shadow-2xl overflow-hidden text-xs select-none animate-fadeIn">
            <div className="px-3 py-2.5 bg-white/5 border-b border-white/10 flex items-center justify-between font-semibold text-slate-100">
              <span>
                {settingsView === "main"
                  ? "Cài đặt trình phát"
                  : settingsView === "quality"
                  ? "Chất lượng video"
                  : "Tốc độ phát"}
              </span>
              {settingsView !== "main" && (
                <button
                  type="button"
                  onClick={() => setSettingsView("main")}
                  className="text-[11px] text-[#F7C644] hover:underline font-medium cursor-pointer"
                >
                  ← Quay lại
                </button>
              )}
            </div>

            {settingsView === "main" && (
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => setSettingsView("quality")}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between text-left transition cursor-pointer"
                >
                  <span className="text-slate-300">Chất lượng</span>
                  <span className="flex items-center gap-1 text-[11px] text-[#F7C644] font-medium">
                    {currentQualityDisplay}
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsView("speed")}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between text-left transition cursor-pointer"
                >
                  <span className="text-slate-300">Tốc độ phát</span>
                  <span className="flex items-center gap-1 text-[11px] text-[#F7C644] font-medium">
                    {playbackRate === 1 ? "1.0x" : `${playbackRate}x`}
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </button>

                <div className="px-3 py-2 flex items-center justify-between border-t border-white/10 mt-1 pt-2">
                  <div>
                    <span className="text-slate-200 block text-[11px] font-medium">
                      Tự dừng tại cột mốc
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Mở câu hỏi khi đến mốc giờ
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoPauseAtMilestone}
                    onClick={onToggleAutoPause}
                    className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                      autoPauseAtMilestone ? "bg-[#F7C644]" : "bg-slate-600"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-[#0F2747] transition-transform ${
                        autoPauseAtMilestone ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {settingsView === "quality" && (
              <div className="p-1.5 max-h-56 overflow-y-auto space-y-0.5">
                {qualityList.map((q) => {
                  const isSelected =
                    currentQuality === q.id ||
                    (q.id === "auto" && (!currentQuality || currentQuality === "default"));
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        onSelectQuality(q.id);
                        setIsSettingsOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F7C644]/15 text-[#F7C644] font-semibold"
                          : "hover:bg-white/10 text-slate-200"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {isSelected ? <Check className="w-3.5 h-3.5" /> : <span className="w-3.5" />}
                        {q.label}
                      </span>
                      {q.badge && <span className="text-[10px] font-mono text-slate-400">{q.badge}</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {settingsView === "speed" && (
              <div className="p-1.5 space-y-0.5">
                {speedList.map((s) => {
                  const isSelected = playbackRate === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        onChangeSpeed(s);
                        setIsSettingsOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F7C644]/15 text-[#F7C644] font-semibold"
                          : "hover:bg-white/10 text-slate-200"
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : <span className="w-3.5" />}
                      <span>{s === 1 ? "Chuẩn (1.0x)" : `${s}x`}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function LessonThumbnail({
  youtubeId,
  title,
  duration,
}: {
  youtubeId: string;
  title: string;
  duration: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden bg-[#152236] border border-[#E6E1D6] dark:border-[#24344D] shrink-0">
      {failed ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#0F2747] to-[#1E3A5F] text-white/80 p-2">
          <Film className="w-4 h-4 text-[#F7C644]" />
        </div>
      ) : (
        <img
          src={`https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-[4px] bg-[#0B1320]/85 text-white font-mono text-[10px] font-medium tabular-nums">
        {duration}
      </span>
    </div>
  );
}

interface ClassVideoLibraryProps {
  onGoToProfile?: () => void;
  onOpenExchangeShop?: () => void;
  onGoToClasses?: () => void;
  lessons?: VideoLesson[];
}

export function ClassVideoLibrary({
  onOpenExchangeShop,
  onGoToClasses,
  lessons,
}: ClassVideoLibraryProps) {
  const { addPoints, language } = usePencily();
  const isVi = language === "vi";

  const defaultLessons = useMemo(() => getDefaultLessons(isVi), [isVi]);
  const effectiveLessons = lessons && lessons.length > 0 ? lessons : defaultLessons;

  const [customLessons, setCustomLessons] = useState<VideoLesson[]>([]);
  const [trackFilter, setTrackFilter] = useState<"all" | "sat" | "ielts" | "science">("all");
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showReuseModal, setShowReuseModal] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Create modal form state
  const [newLessonUrl, setNewLessonUrl] = useState<string>("");
  const [newLessonTitle, setNewLessonTitle] = useState<string>("");
  const [newLessonSubject, setNewLessonSubject] = useState<string>("");
  const [newLessonTutor, setNewLessonTutor] = useState<string>("");
  const [newLessonMilestones, setNewLessonMilestones] = useState<VideoMilestone[]>([]);

  // New milestone mini-form state
  const [msTimeInput, setMsTimeInput] = useState<string>("1:00");
  const [msTitleInput, setMsTitleInput] = useState<string>("");
  const [msQuestionInput, setMsQuestionInput] = useState<string>("");
  const [msOptions, setMsOptions] = useState<string[]>(["", "", "", ""]);
  const [msCorrectIdx, setMsCorrectIdx] = useState<number>(0);
  const [msExplanation, setMsExplanation] = useState<string>("");

  const allLessons = useMemo(
    () => [...customLessons, ...effectiveLessons],
    [customLessons, effectiveLessons]
  );

  const filteredLessons = useMemo(() => {
    if (trackFilter === "all") return allLessons;
    return allLessons.filter((item) => (item.track || "science") === trackFilter);
  }, [allLessons, trackFilter]);

  const [activeLessonId, setActiveLessonId] = useState<string>(() => effectiveLessons[0]?.id || "");
  const activeLesson = useMemo(
    () => allLessons.find((l) => l.id === activeLessonId) ?? allLessons[0],
    [allLessons, activeLessonId]
  );

  const [activeTab, setActiveTab] = useState<"milestones" | "syllabus" | "transcript" | "summary">(
    "milestones"
  );

  // YouTube Player State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(activeLesson?.totalSeconds || 600);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentQuality, setCurrentQuality] = useState<string>("auto");
  const [availableQualities, setAvailableQualities] = useState<string[]>([]);
  const [autoPauseAtMilestone, setAutoPauseAtMilestone] = useState<boolean>(true);

  // Interactive Milestone State
  const [activeMilestone, setActiveMilestone] = useState<VideoMilestone | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<boolean>(false);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean | null>(null);
  const [solvedMilestoneIds, setSolvedMilestoneIds] = useState<string[]>([]);
  const [claimedLessonIds, setClaimedLessonIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [rewardToast, setRewardToast] = useState<{ message: string; points: number } | null>(null);
  const [transcriptSearch, setTranscriptSearch] = useState<string>("");

  const playerContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const triggeredMilestoneRef = useRef<Set<string>>(new Set());
  const lastSecondRef = useRef<number>(-1);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, points = 0) => {
    setRewardToast({ message, points });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setRewardToast(null), 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load saved progress & custom lessons from localStorage and reconcile with server
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      try {
        const savedSolved = localStorage.getItem("pencily_solved_milestones");
        if (savedSolved) setSolvedMilestoneIds(JSON.parse(savedSolved));
        const savedClaimed = localStorage.getItem("pencily_claimed_lessons");
        if (savedClaimed) setClaimedLessonIds(JSON.parse(savedClaimed));
        const savedCustom = localStorage.getItem("pencily_custom_h5p_lessons");
        if (savedCustom) {
          const parsed = JSON.parse(savedCustom);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCustomLessons(parsed);
          }
        }
      } catch {
        // ignore invalid local cache
      }
    });

    void import("@/lib/serverPreferencesClient").then(async ({ pullServerPreferences }) => {
      const prefs = await pullServerPreferences();
      if (!active || !prefs) return;
      setAutoPauseAtMilestone(prefs.autoPauseAtMilestone);
      if (prefs.solvedMilestones.length > 0) {
        setSolvedMilestoneIds((prev) => {
          const merged = Array.from(new Set([...prev, ...prefs.solvedMilestones]));
          try {
            localStorage.setItem("pencily_solved_milestones", JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
      if (prefs.claimedLessons.length > 0) {
        setClaimedLessonIds((prev) => {
          const merged = Array.from(new Set([...prev, ...prefs.claimedLessons]));
          try {
            localStorage.setItem("pencily_claimed_lessons", JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Initialize YouTube IFrame API whenever active lesson changes
  useEffect(() => {
    if (!activeLesson) return;
    let isMounted = true;
    triggeredMilestoneRef.current.clear();
    lastSecondRef.current = -1;
    queueMicrotask(() => {
      if (!isMounted) return;
      setIsPlaying(false);
      setVideoError(false);
      setCurrentTime(0);
      setDuration(activeLesson.totalSeconds || 600);
      setActiveMilestone(null);
    });

    const setupPlayer = () => {
      if (!window.YT || !window.YT.Player) return;

      try {
        if (playerRef.current && typeof playerRef.current.destroy === "function") {
          playerRef.current.destroy();
          playerRef.current = null;
        }
      } catch {}

      const container = document.getElementById("pencily-yt-iframe-container");
      if (!container) return;

      playerRef.current = new window.YT.Player("pencily-yt-iframe-container", {
        videoId: activeLesson.youtubeId,
        width: "100%",
        height: "100%",
        playerVars: {
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          autoplay: 0,
          enablejsapi: 1,
          cc_load_policy: 0,
          origin: typeof window !== "undefined" ? window.location.origin : undefined,
        },
        events: {
          onReady: (event) => {
            if (!isMounted) return;
            const dur = event.target.getDuration?.() ?? 0;
            if (dur > 0) setDuration(Math.floor(dur));
            const qLevels = event.target.getAvailableQualityLevels?.();
            if (Array.isArray(qLevels) && qLevels.length > 0) {
              setAvailableQualities(qLevels);
            }
            const currentQ = event.target.getPlaybackQuality?.();
            if (currentQ) setCurrentQuality(currentQ);
          },
          onError: () => {
            if (!isMounted) return;
            setVideoError(true);
            setIsPlaying(false);
          },
          onStateChange: (event) => {
            if (!isMounted) return;
            if (event.data === 1) {
              setIsPlaying(true);
              setVideoError(false);
              const currentQ = event.target.getPlaybackQuality?.();
              if (currentQ) setCurrentQuality(currentQ);
            } else if (event.data === 2) {
              setIsPlaying(false);
            } else if (event.data === 0) {
              setIsPlaying(false);
              try {
                event.target.pauseVideo?.();
                event.target.seekTo?.(0, true);
              } catch {}
              const dur = event.target.getDuration?.() ?? 0;
              if (dur > 0) setCurrentTime(Math.floor(dur));
              setActiveTab("summary");
            }
          },
        },
      });
    };

    if (typeof window !== "undefined") {
      if (!window.YT) {
        if (!document.getElementById("yt-iframe-api")) {
          const tag = document.createElement("script");
          tag.id = "yt-iframe-api";
          tag.src = "https://www.youtube.com/iframe_api";
          const firstScriptTag = document.getElementsByTagName("script")[0];
          firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
        }
        window.onYouTubeIframeAPIReady = () => {
          if (isMounted) setupPlayer();
        };
      } else {
        setupPlayer();
      }
    }

    return () => {
      isMounted = false;
      try {
        if (playerRef.current && typeof playerRef.current.destroy === "function") {
          playerRef.current.destroy();
          playerRef.current = null;
        }
      } catch {}
    };
  }, [activeLesson]);

  // Playhead sync loop
  useEffect(() => {
    if (!activeLesson) return;
    let animId = 0;

    const checkPlayhead = () => {
      const player = playerRef.current;
      if (player && typeof player.getCurrentTime === "function") {
        try {
          const state = player.getPlayerState?.();
          if (state === 1) {
            setIsPlaying(true);
            const rawTime = player.getCurrentTime();
            const rawDur = player.getDuration?.() ?? 0;
            if (rawDur > 0) setDuration(Math.floor(rawDur));

            const currentSecond = Math.floor(rawTime);
            setCurrentTime(currentSecond);

            if (currentSecond !== lastSecondRef.current) {
              lastSecondRef.current = currentSecond;
              if (autoPauseAtMilestone) {
                const hitMilestone = activeLesson.milestones.find(
                  (m) =>
                    m.seconds === currentSecond &&
                    !triggeredMilestoneRef.current.has(m.id) &&
                    !solvedMilestoneIds.includes(m.id)
                );

                if (hitMilestone) {
                  triggeredMilestoneRef.current.add(hitMilestone.id);
                  player.pauseVideo?.();
                  setIsPlaying(false);
                  setActiveMilestone(hitMilestone);
                  setSelectedOptionId(null);
                  setIsAnswerSubmitted(false);
                  setIsAnswerCorrect(null);
                  setShowHint(false);
                }
              }
            }
          } else if (state === 2) {
            setIsPlaying(false);
          } else if (state === 0) {
            setIsPlaying(false);
            const rawDur = player.getDuration?.() ?? 0;
            if (rawDur > 0) setCurrentTime(Math.floor(rawDur));
          }
        } catch {}
      }

      animId = requestAnimationFrame(checkPlayhead);
    };

    animId = requestAnimationFrame(checkPlayhead);
    return () => cancelAnimationFrame(animId);
  }, [activeLesson, solvedMilestoneIds, autoPauseAtMilestone]);

  const handlePlay = useCallback(() => {
    if (playerRef.current?.playVideo) {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  }, []);

  const handlePause = useCallback(() => {
    if (playerRef.current?.pauseVideo) {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) handlePause();
    else handlePlay();
  }, [isPlaying, handlePlay, handlePause]);

  const handleSeek = useCallback(
    (seconds: number) => {
      const target = Math.max(0, Math.min(seconds, duration));
      playerRef.current?.seekTo?.(target, true);
      setCurrentTime(target);
      lastSecondRef.current = Math.floor(target);

      triggeredMilestoneRef.current.forEach((id) => {
        const ms = activeLesson?.milestones.find((m) => m.id === id);
        if (ms && ms.seconds > target + 2) {
          triggeredMilestoneRef.current.delete(id);
        }
      });
    },
    [duration, activeLesson]
  );

  const handleSetSpeed = useCallback((speed: number) => {
    setPlaybackRate(speed);
    playerRef.current?.setPlaybackRate?.(speed);
  }, []);

  const handleSelectQuality = useCallback(
    (qualityId: string) => {
      setCurrentQuality(qualityId);
      playerRef.current?.setPlaybackQuality?.(qualityId);
      const meta = QUALITY_LABELS[qualityId];
      const name = meta ? (meta.badge ? `${meta.label} (${meta.badge})` : meta.label) : qualityId;
      showToast(isVi ? `Đã chọn chất lượng video: ${name}` : `Video quality set to ${name}`);
    },
    [isVi, showToast]
  );

  const handleToggleAutoPause = useCallback(() => {
    setAutoPauseAtMilestone((prev) => {
      const next = !prev;
      void import("@/lib/serverPreferencesClient").then(({ pushServerPreferences }) =>
        pushServerPreferences({ autoPauseAtMilestone: next })
      );
      showToast(
        next
          ? isVi
            ? "Đã bật tự dừng tại cột mốc câu hỏi."
            : "Auto-pause at checkpoints enabled."
          : isVi
          ? "Đã tắt tự dừng tại cột mốc câu hỏi."
          : "Auto-pause at checkpoints disabled."
      );
      return next;
    });
  }, [isVi, showToast]);

  const handleToggleMute = useCallback(() => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute?.();
      setIsMuted(false);
    } else {
      playerRef.current.mute?.();
      setIsMuted(true);
    }
  }, [isMuted]);

  const handleToggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleOpenMilestone = (milestone: VideoMilestone) => {
    handlePause();
    handleSeek(milestone.seconds);
    setActiveMilestone(milestone);
    setSelectedOptionId(null);
    setIsAnswerSubmitted(false);
    setIsAnswerCorrect(null);
    setShowHint(false);
  };

  const handleSubmitMilestone = () => {
    if (!activeMilestone || !selectedOptionId) return;
    const chosen = activeMilestone.options.find((o) => o.id === selectedOptionId);
    const correct = chosen ? chosen.isCorrect : false;
    setIsAnswerSubmitted(true);
    setIsAnswerCorrect(correct);

    if (correct && !solvedMilestoneIds.includes(activeMilestone.id)) {
      const updated = [...solvedMilestoneIds, activeMilestone.id];
      setSolvedMilestoneIds(updated);
      try {
        localStorage.setItem("pencily_solved_milestones", JSON.stringify(updated));
      } catch {}
      void import("@/lib/serverPreferencesClient").then(({ pushServerPreferences }) =>
        pushServerPreferences({ addSolvedMilestones: [activeMilestone.id] })
      );
      addPoints(activeMilestone.points, `Hoàn thành bài tập tương tác: ${activeMilestone.title}`);
      showToast(
        isVi
          ? `Chính xác! Bạn nhận được +${activeMilestone.points} PP.`
          : `Correct! You earned +${activeMilestone.points} PP.`,
        activeMilestone.points
      );
    }
  };

  const handleResumePlayback = () => {
    setActiveMilestone(null);
    setSelectedOptionId(null);
    setIsAnswerSubmitted(false);
    setIsAnswerCorrect(null);
    handlePlay();
  };

  const handleReviewLesson = () => {
    if (activeMilestone) {
      handleSeek(Math.max(0, activeMilestone.seconds - 15));
    }
    setActiveMilestone(null);
    handlePlay();
  };

  const handleClaimLesson = () => {
    if (!activeLesson || claimedLessonIds.includes(activeLesson.id)) return;
    const updated = [...claimedLessonIds, activeLesson.id];
    setClaimedLessonIds(updated);
    try {
      localStorage.setItem("pencily_claimed_lessons", JSON.stringify(updated));
    } catch {}
    void import("@/lib/serverPreferencesClient").then(({ pushServerPreferences }) =>
      pushServerPreferences({ addClaimedLessons: [activeLesson.id] })
    );
    addPoints(5, `Hoàn thành bài học tương tác: ${activeLesson.title}`);
    showToast(
      isVi ? "Đã xác nhận hoàn thành bài học (+5 PP)." : "Lesson completion recorded (+5 PP).",
      5
    );
  };

  const openCreateStudio = () => {
    setFormError(null);
    setNewLessonUrl("");
    setNewLessonTitle("");
    setNewLessonSubject(activeLesson?.subject || "Digital SAT");
    setNewLessonTutor(activeLesson?.tutor.name || "");
    setNewLessonMilestones([]);
    setShowCreateModal(true);
  };

  if (!activeLesson) return null;

  const solvedCountInLesson = activeLesson.milestones.filter((m) =>
    solvedMilestoneIds.includes(m.id)
  ).length;
  const totalMilestonesInLesson = activeLesson.milestones.length;
  const completionPct =
    totalMilestonesInLesson > 0
      ? Math.round((solvedCountInLesson / totalMilestonesInLesson) * 100)
      : 0;
  const isLessonClaimed = claimedLessonIds.includes(activeLesson.id);

  const filteredTranscript = activeLesson.transcript.filter(
    (item) =>
      item.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
      item.speaker.toLowerCase().includes(transcriptSearch.toLowerCase())
  );

  const filterTabs: Array<{ id: "all" | "sat" | "ielts" | "science"; label: string }> = [
    { id: "all", label: isVi ? "Tất cả" : "All" },
    { id: "sat", label: "Digital SAT" },
    { id: "ielts", label: "IELTS" },
    { id: "science", label: isVi ? "Khoa học" : "Science" },
  ];

  return (
    <div className="space-y-6 animate-fadeIn w-full">
      {/* 1. CLEAN EDITORIAL HEADER (ZERO PILL CLUTTER) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E6E1D6] dark:border-[#24344D]">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#4F7ECB] dark:text-[#74A3EE]">
            {isVi ? "Học liệu tương tác · H5P" : "Interactive Curriculum · H5P"}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F2747] dark:text-[#F4F1EA] tracking-tight text-balance">
            {isVi ? "Thư viện bài học tương tác" : "Interactive Lesson Library"}
          </h2>
          <p className="text-sm text-[#5A6C82] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
            {isVi
              ? "Xem bài giảng có cột mốc câu hỏi tự dừng và nhận +5 PP cho mỗi câu trả lời chính xác."
              : "Study curated lectures with timed knowledge checkpoints and earn +5 PP per solved prompt."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowReuseModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C2E] hover:bg-[#FAF7EE] dark:hover:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 text-[#5A6C82] dark:text-[#94A3B8]" />
            <span>{isVi ? "Xuất H5P" : "Export H5P"}</span>
          </button>

          {onOpenExchangeShop && (
            <button
              type="button"
              onClick={onOpenExchangeShop}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C2E] hover:bg-[#FAF7EE] dark:hover:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gift className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F7C644]" />
              <span>{isVi ? "Đổi quà PP" : "PP Shop"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateStudio}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#F7C644] hover:bg-[#1B3A63] dark:hover:bg-[#EAB308] text-white dark:text-[#0B1320] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isVi ? "Tạo bài học" : "New Lesson"}</span>
          </button>
        </div>
      </div>

      {/* INLINE STATUS TOAST */}
      {rewardToast && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#EEF6EE] dark:bg-[#0F291E] border border-[#86EFAC] dark:border-[#1E563E] text-[#14532D] dark:text-[#A7F3D0] text-xs sm:text-sm font-medium flex items-center justify-between gap-3 animate-fadeIn"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{rewardToast.message}</span>
          </div>
          {rewardToast.points > 0 && (
            <span className="font-mono text-xs font-bold tabular-nums shrink-0">
              +{rewardToast.points} PP
            </span>
          )}
        </div>
      )}

      {/* 2. STUDIO LAYOUT: 8-COL PLAYER & STUDY DECK + 4-COL PLAYLIST RAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 COLS): CINEMA STAGE + LESSON HEADER + STUDY TABS */}
        <div className="lg:col-span-8 space-y-5">
          {/* UNOBSTRUCTED 16:9 VIDEO STAGE */}
          <div
            ref={playerContainerRef}
            className="relative w-full aspect-video bg-[#0B1320] flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D6] dark:border-[#24344D] shadow-pencily-soft"
          >
            <div className="relative flex-1 w-full overflow-hidden bg-[#0B1320] flex items-center justify-center">
              <div className="w-full h-full pointer-events-none [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:pointer-events-none">
                <div
                  id="pencily-yt-iframe-container"
                  className="w-full h-full pointer-events-none"
                />
              </div>

              {/* Clean fallback overlay if YouTube embed is blocked or unavailable */}
              {videoError && !activeMilestone && (
                <div className="absolute inset-0 z-25 bg-[#0F172A]/95 flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <Film className="w-8 h-8 text-[#F7C644]" />
                  <div className="space-y-1 max-w-md">
                    <p className="text-sm font-semibold text-white">
                      {isVi
                        ? "Không thể tải trình phát YouTube trong mạng hiện tại"
                        : "YouTube embed is temporarily unavailable"}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isVi
                        ? "Bạn vẫn có thể mở trực tiếp các cột mốc câu hỏi, mục lục và bản ghi lời ngay bên dưới để học và nhận +5 PP."
                        : "You can still solve every interactive checkpoint, browse chapters, and read the transcript below."}
                    </p>
                  </div>
                  {activeLesson.milestones[0] && (
                    <button
                      type="button"
                      onClick={() => handleOpenMilestone(activeLesson.milestones[0])}
                      className="px-4 py-2 rounded-xl bg-[#F7C644] hover:bg-[#EAB308] text-[#0F2747] text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isVi ? "Làm ngay cột mốc đầu tiên" : "Start First Checkpoint"}
                    </button>
                  )}
                </div>
              )}

              {/* Centered Play Button when Paused */}
              {!isPlaying && !activeMilestone && !videoError && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isVi ? "Phát bài giảng" : "Play lecture"}
                  className="absolute inset-0 z-20 flex items-center justify-center cursor-pointer group bg-[#0B1320]/20 hover:bg-[#0B1320]/10 transition-colors"
                >
                  <span className="w-15 h-15 rounded-full bg-[#0F2747]/90 group-hover:bg-[#F7C644] text-white group-hover:text-[#0F2747] flex items-center justify-center shadow-xl transition-all group-hover:scale-105 border border-white/20">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </span>
                </button>
              )}

              {/* Transparent Click Surface for Play/Pause */}
              <div
                onClick={handleTogglePlay}
                onDoubleClick={handleToggleFullscreen}
                className="absolute inset-0 z-10 cursor-pointer"
                aria-hidden="true"
              />
            </div>

            {/* Unified Bottom Scrubber */}
            <UniformVideoControls
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              playbackRate={playbackRate}
              isMuted={isMuted}
              milestones={activeLesson.milestones}
              solvedMilestoneIds={solvedMilestoneIds}
              currentQuality={currentQuality}
              availableQualities={availableQualities}
              autoPauseAtMilestone={autoPauseAtMilestone}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onChangeSpeed={handleSetSpeed}
              onToggleMute={handleToggleMute}
              onToggleFullscreen={handleToggleFullscreen}
              onMilestoneClick={handleOpenMilestone}
              onSelectQuality={handleSelectQuality}
              onToggleAutoPause={handleToggleAutoPause}
            />

            {/* INTERACTIVE CHECKPOINT OVERLAY */}
            {activeMilestone && (
              <div className="absolute inset-0 bg-[#0B1320]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 z-40 animate-fadeIn">
                <div className="w-full max-w-xl bg-white dark:bg-[#111C2E] rounded-2xl border border-[#E6E1D6] dark:border-[#24344D] shadow-2xl p-4 sm:p-5 space-y-3.5 max-h-full overflow-y-auto">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EFECE4] dark:border-[#24344D]">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#5A6C82] dark:text-[#94A3B8]">
                        <span className="font-mono font-semibold text-[#0F2747] dark:text-[#F7C644] tabular-nums">
                          {activeMilestone.timeFormatted}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeMilestone.title}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          +{activeMilestone.points} PP
                        </span>
                      </div>
                      <p className="text-sm sm:text-[15px] font-semibold text-[#0F2747] dark:text-[#F4F1EA] leading-snug pt-1">
                        {activeMilestone.question}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleResumePlayback}
                      className="p-1 rounded-lg text-[#64748B] hover:text-[#0F2747] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                      aria-label={isVi ? "Đóng câu hỏi" : "Close checkpoint"}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeMilestone.options.map((opt, idx) => {
                      const isSelected = selectedOptionId === opt.id;
                      let optStyle =
                        "bg-[#FAF8F4] dark:bg-[#18263C] hover:bg-[#F3EFE6] dark:hover:bg-[#1F314D] border-[#E6E1D6] dark:border-[#2A3D5A] text-[#0F2747] dark:text-[#E2E8F0]";

                      if (isSelected && !isAnswerSubmitted) {
                        optStyle =
                          "bg-[#FFF9EF] dark:bg-[#24344D] border-[#0F2747] dark:border-[#F7C644] text-[#0F2747] dark:text-white";
                      } else if (isAnswerSubmitted) {
                        if (opt.isCorrect) {
                          optStyle =
                            "bg-[#EEF6EE] dark:bg-[#0F291E] border-[#15803D] dark:border-[#4ADE80] text-[#14532D] dark:text-[#A7F3D0]";
                        } else if (isSelected && !opt.isCorrect) {
                          optStyle =
                            "bg-[#FEF2F2] dark:bg-[#2E1318] border-[#DC2626] dark:border-[#F87171] text-[#7F1D1D] dark:text-[#FECACA]";
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isAnswerSubmitted}
                          onClick={() => setSelectedOptionId(opt.id)}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs transition flex items-start gap-2.5 cursor-pointer ${optStyle}`}
                        >
                          <span className="shrink-0 w-5 h-5 rounded-md border border-current/25 font-mono text-[11px] font-semibold flex items-center justify-center mt-0.5">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="flex-1 leading-snug">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isAnswerSubmitted && (
                    <div
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        isAnswerCorrect
                          ? "bg-[#EEF6EE] dark:bg-[#0F291E] border-[#86EFAC] dark:border-[#1E563E] text-[#14532D] dark:text-[#A7F3D0]"
                          : "bg-[#FEF2F2] dark:bg-[#2E1318] border-[#FECACA] dark:border-[#7F1D1D] text-[#7F1D1D] dark:text-[#FECACA]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isAnswerCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isVi ? "Chính xác (+5 PP)" : "Correct (+5 PP)"}
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{isVi ? "Chưa đúng — Giải thích:" : "Not quite — Explanation:"}</span>
                          </>
                        )}
                      </div>
                      <p className="opacity-90 leading-relaxed">
                        {activeMilestone.options.find((o) => o.isCorrect)?.explanation}
                      </p>
                    </div>
                  )}

                  {showHint && activeMilestone.hint && !isAnswerSubmitted && (
                    <div className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-xs text-[#384A61] dark:text-[#CBD5E1]">
                      {activeMilestone.hint}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE4] dark:border-[#24344D]">
                    <div className="flex items-center gap-3">
                      {!isAnswerSubmitted && activeMilestone.hint && (
                        <button
                          type="button"
                          onClick={() => setShowHint((prev) => !prev)}
                          className="text-xs font-medium text-[#4F7ECB] dark:text-[#74A3EE] hover:underline cursor-pointer"
                        >
                          {showHint ? (isVi ? "Ẩn gợi ý" : "Hide hint") : isVi ? "Xem gợi ý" : "Show hint"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleReviewLesson}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#5A6C82] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isVi ? "Tua lại 15s" : "Rewind 15s"}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isAnswerSubmitted ? (
                        <button
                          type="button"
                          disabled={!selectedOptionId}
                          onClick={handleSubmitMilestone}
                          className="px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#F7C644] hover:bg-[#1B3A63] dark:hover:bg-[#EAB308] text-white dark:text-[#0B1320] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          {isVi ? "Kiểm tra đáp án" : "Check Answer"}
                        </button>
                      ) : (
                        <>
                          {!isAnswerCorrect && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsAnswerSubmitted(false);
                                setSelectedOptionId(null);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#E2E8F0] text-xs font-semibold cursor-pointer"
                            >
                              {isVi ? "Thử lại" : "Try Again"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleResumePlayback}
                            className="px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] text-xs font-semibold cursor-pointer"
                          >
                            {isVi ? "Tiếp tục xem" : "Continue"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COMPACT LESSON HEADER & CHECK-IN STRIP (SINGLE CLEAN SURFACE) */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6C82] dark:text-[#94A3B8]">
                  <span className="font-semibold text-[#4F7ECB] dark:text-[#74A3EE]">
                    {activeLesson.subject}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeLesson.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeLesson.tutor.name}</span>
                </div>
                <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F2747] dark:text-[#F4F1EA] leading-snug">
                  {activeLesson.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
                  {activeLesson.tutor.bio}
                </p>
              </div>

              <div className="shrink-0">
                {isLessonClaimed ? (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF6EE] dark:bg-[#0F291E] border border-[#86EFAC] dark:border-[#1E563E] text-[#15803D] dark:text-[#4ADE80] text-xs font-semibold whitespace-nowrap">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isVi ? "Đã hoàn thành (+5 PP)" : "Completed (+5 PP)"}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleClaimLesson}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F7C644] hover:bg-[#EAB308] text-[#0F2747] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isVi ? "Điểm danh học xong (+5 PP)" : "Mark Complete (+5 PP)"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Clean Progress Bar */}
            <div className="pt-3 border-t border-[#EFECE4] dark:border-[#24344D] flex items-center gap-4">
              <div className="flex-1 h-1.5 rounded-full bg-[#EFECE4] dark:bg-[#1E2E47] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F2747] dark:bg-[#F7C644] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <span className="font-mono text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0] tabular-nums shrink-0">
                {solvedCountInLesson}/{totalMilestonesInLesson}{" "}
                <span className="font-sans font-normal text-[#5A6C82] dark:text-[#94A3B8]">
                  {isVi ? "cột mốc" : "checkpoints"}
                </span>
              </span>
            </div>
          </div>

          {/* CLEAN TABBED STUDY WORKSPACE */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] overflow-hidden">
            <div
              role="tablist"
              className="flex items-center gap-1 px-4 sm:px-5 border-b border-[#EFECE4] dark:border-[#24344D] overflow-x-auto bg-[#FCFBF8] dark:bg-[#0E1726]"
            >
              {(
                [
                  {
                    id: "milestones",
                    icon: HelpCircle,
                    label: isVi
                      ? `Cột mốc (${solvedCountInLesson}/${totalMilestonesInLesson})`
                      : `Checkpoints (${solvedCountInLesson}/${totalMilestonesInLesson})`,
                  },
                  {
                    id: "syllabus",
                    icon: BookOpen,
                    label: isVi
                      ? `Mục lục (${activeLesson.syllabus.length})`
                      : `Chapters (${activeLesson.syllabus.length})`,
                  },
                  {
                    id: "transcript",
                    icon: FileText,
                    label: isVi ? "Bản ghi lời" : "Transcript",
                  },
                  {
                    id: "summary",
                    icon: Award,
                    label: isVi ? "Tổng kết" : "Scorecard",
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3.5 px-3 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 -mb-px ${
                      active
                        ? "border-[#0F2747] dark:border-[#F7C644] text-[#0F2747] dark:text-[#F4F1EA]"
                        : "border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: CHECKPOINTS */}
            {activeTab === "milestones" && (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#24344D]">
                {activeLesson.milestones.map((m) => {
                  const isSolved = solvedMilestoneIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FCFBF8] dark:hover:bg-[#162338] transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#4F7ECB] dark:text-[#74A3EE] tabular-nums">
                            {m.timeFormatted}
                          </span>
                          <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                            ·
                          </span>
                          <span className="font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                            {m.title}
                          </span>
                          <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                            ·
                          </span>
                          <span
                            className={`font-mono text-[11px] font-semibold ${
                              isSolved
                                ? "text-[#15803D] dark:text-[#4ADE80]"
                                : "text-[#B45309] dark:text-[#F7C644]"
                            }`}
                          >
                            {isSolved ? (isVi ? "Đã xong" : "Solved") : `+${m.points} PP`}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#5A6C82] dark:text-[#94A3B8] line-clamp-2">
                          {m.question}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenMilestone(m)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center ${
                          isSolved
                            ? "bg-[#FAF8F4] dark:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#E2E8F0] hover:bg-[#F3EFE6] dark:hover:bg-[#1F314D]"
                            : "bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] hover:bg-[#1B3A63] dark:hover:bg-[#EAB308]"
                        }`}
                      >
                        {isSolved
                          ? isVi
                            ? "Xem lại"
                            : "Review"
                          : isVi
                          ? "Làm câu hỏi"
                          : "Solve"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: CHAPTERS */}
            {activeTab === "syllabus" && (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#24344D]">
                {activeLesson.syllabus.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSeek(item.seconds)}
                    className="w-full text-left p-4 sm:px-6 hover:bg-[#FCFBF8] dark:hover:bg-[#162338] transition-colors flex items-start justify-between gap-4 cursor-pointer group"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#4F7ECB] dark:text-[#74A3EE] tabular-nums">
                          {item.time}
                        </span>
                        <h4 className="text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA] group-hover:text-[#4F7ECB] dark:group-hover:text-[#F7C644] transition-colors">
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-xs text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#94A3B8] shrink-0 mt-1 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            )}

            {/* TAB 3: TRANSCRIPT */}
            {activeTab === "transcript" && (
              <div className="p-4 sm:p-6 space-y-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={transcriptSearch}
                    onChange={(e) => setTranscriptSearch(e.target.value)}
                    placeholder={
                      isVi ? "Tìm từ khóa trong bản ghi lời..." : "Search transcript..."
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E1726] border border-[#E6E1D6] dark:border-[#24344D] text-xs sm:text-sm text-[#0F2747] dark:text-[#F4F1EA] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F7ECB]"
                  />
                </div>

                <div className="divide-y divide-[#EFECE4] dark:divide-[#24344D] max-h-80 overflow-y-auto">
                  {filteredTranscript.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {isVi ? "Chưa có đoạn ghi lời khớp với từ khóa." : "No matching transcript lines."}
                    </p>
                  ) : (
                    filteredTranscript.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSeek(item.seconds)}
                        className="w-full text-left py-3 px-2 hover:bg-[#FCFBF8] dark:hover:bg-[#162338] rounded-lg transition-colors flex items-start gap-3 cursor-pointer"
                      >
                        <span className="font-mono text-xs font-semibold text-[#4F7ECB] dark:text-[#74A3EE] tabular-nums shrink-0 mt-0.5">
                          {item.time}
                        </span>
                        <p className="text-xs sm:text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                          <span className="font-semibold text-[#0F2747] dark:text-[#F4F1EA] mr-1.5">
                            {item.speaker}:
                          </span>
                          {item.text}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: SCORECARD */}
            {activeTab === "summary" && (
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFECE4] dark:border-[#24344D]">
                  <div className="space-y-1">
                    <h4 className="font-editorial text-lg font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Kết quả bài học" : "Lesson Performance"}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5A6C82] dark:text-[#94A3B8]">
                      {isVi
                        ? `Bạn đã hoàn thành ${solvedCountInLesson}/${totalMilestonesInLesson} cột mốc trong bài giảng này.`
                        : `Completed ${solvedCountInLesson}/${totalMilestonesInLesson} checkpoints in this lesson.`}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {isVi ? "Điểm nhận được" : "Earned"}
                      </span>
                      <span className="font-mono text-xl font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                        +{solvedCountInLesson * 5 + (isLessonClaimed ? 5 : 0)} PP
                      </span>
                    </div>
                    {onOpenExchangeShop && (
                      <button
                        type="button"
                        onClick={onOpenExchangeShop}
                        className="px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] text-xs font-semibold cursor-pointer"
                      >
                        {isVi ? "Đổi quà PP" : "Redeem PP"}
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
                  {isVi
                    ? "Tiến độ hoàn thành cột mốc và điểm PP được lưu đồng bộ vào tài khoản để ghi nhận vào hồ sơ học tập của bạn."
                    : "Checkpoint progress and Pencily Points sync to your account and count toward your verified learning record."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (4 COLS): INTERACTIVE LESSON QUEUE & LIVE ROOMS BRIDGE */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] overflow-hidden">
            <div className="p-4 border-b border-[#EFECE4] dark:border-[#24344D] space-y-3 bg-[#FCFBF8] dark:bg-[#0E1726]">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-base font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Danh sách bài giảng" : "Lesson Queue"}
                </h3>
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {filteredLessons.length} {isVi ? "bài" : "lessons"}
                </span>
              </div>

              {/* Functional Subject Filter Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EFE6] dark:bg-[#18263C]">
                {filterTabs.map((ft) => {
                  const active = trackFilter === ft.id;
                  return (
                    <button
                      key={ft.id}
                      type="button"
                      onClick={() => setTrackFilter(ft.id)}
                      className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white dark:bg-[#0F2747] text-[#0F2747] dark:text-[#F4F1EA] shadow-2xs"
                          : "text-[#5A6C82] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-white"
                      }`}
                    >
                      {ft.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#EFECE4] dark:divide-[#24344D] max-h-[520px] overflow-y-auto">
              {filteredLessons.map((lesson) => {
                const isCurrent = lesson.id === activeLesson.id;
                const solvedInThis = lesson.milestones.filter((m) =>
                  solvedMilestoneIds.includes(m.id)
                ).length;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonId(lesson.id)}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                      isCurrent
                        ? "bg-[#FFF9EF] dark:bg-[#18263C]"
                        : "hover:bg-[#FCFBF8] dark:hover:bg-[#152236]"
                    }`}
                  >
                    <LessonThumbnail
                      youtubeId={lesson.youtubeId}
                      title={lesson.title}
                      duration={lesson.duration}
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[11px] font-medium text-[#4F7ECB] dark:text-[#74A3EE] truncate">
                        {lesson.subject}
                      </p>
                      <h4 className="text-xs sm:text-[13px] font-semibold text-[#0F2747] dark:text-[#F4F1EA] leading-snug line-clamp-2">
                        {lesson.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          {solvedInThis}/{lesson.milestones.length}{" "}
                          <span className="font-sans">
                            {isVi ? "cột mốc" : "checkpoints"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* QUIET LIVE STUDY ROOMS BRIDGE */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#0F2747] dark:text-[#F4F1EA]">
              <GraduationCap className="w-4 h-4 text-[#4F7ECB] dark:text-[#F7C644]" />
              <h4 className="text-sm font-semibold">
                {isVi ? "Cần hỏi bài trực tiếp?" : "Want to study live with peers?"}
              </h4>
            </div>
            <p className="text-xs text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
              {isVi
                ? "Tham gia các phòng học nhóm nhỏ 3–8 bạn cùng Peer Tutor cho Digital SAT và IELTS hoàn toàn miễn phí."
                : "Join free small-group Digital SAT and IELTS rooms hosted by verified Peer Tutors."}
            </p>
            {onGoToClasses && (
              <button
                type="button"
                onClick={onGoToClasses}
                className="w-full py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#18263C] hover:bg-[#F3EFE6] dark:hover:bg-[#1F314D] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA] text-xs font-semibold transition-colors cursor-pointer"
              >
                {isVi ? "Xem lịch phòng học đang mở" : "Browse Open Study Rooms"}
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* MODAL 1: EXPORT / REUSE H5P PACKAGE */}
      {showReuseModal && (
        <div className="fixed inset-0 bg-[#0B1320]/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-[#111C2E] rounded-2xl border border-[#E6E1D6] dark:border-[#24344D] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE4] dark:border-[#24344D]">
              <h3 className="font-editorial text-lg font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                {isVi ? "Xuất & Chia sẻ Học liệu H5P" : "Export & Share H5P Lesson"}
              </h3>
              <button
                type="button"
                onClick={() => setShowReuseModal(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] dark:hover:text-white cursor-pointer"
                aria-label={isVi ? "Đóng" : "Close"}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
              {isVi
                ? `Tải tệp JSON theo chuẩn H5P Interactive Video của bài "${activeLesson.title}" để dùng trên Moodle, Canvas hoặc chia sẻ cho bạn học.`
                : `Download the H5P Interactive Video JSON package for "${activeLesson.title}" or copy a direct study link.`}
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  downloadH5PFile(activeLesson);
                  showToast(isVi ? "Đã tải xuống tệp H5P (.h5p.json)." : "Downloaded H5P package.");
                  setShowReuseModal(false);
                }}
                className="w-full text-left p-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#24344D] hover:bg-[#FAF8F4] dark:hover:bg-[#18263C] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Download className="w-4 h-4 text-[#0F2747] dark:text-[#F7C644] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Tải tệp gói H5P (.h5p.json)" : "Download H5P JSON"}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {isVi ? "Bao gồm toàn bộ cột mốc câu hỏi và đáp án" : "Includes all checkpoints and explanations"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast(isVi ? "Đã sao chép liên kết bài giảng." : "Copied lesson link.");
                  setShowReuseModal(false);
                }}
                className="w-full text-left p-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#24344D] hover:bg-[#FAF8F4] dark:hover:bg-[#18263C] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Copy className="w-4 h-4 text-[#4F7ECB] dark:text-[#74A3EE] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Sao chép liên kết chia sẻ" : "Copy Direct Share Link"}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {isVi ? "Mở bài học ngay trên trình duyệt" : "Direct link for classmates"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowReuseModal(false);
                  openCreateStudio();
                }}
                className="w-full text-left p-3.5 rounded-xl border border-[#E6E1D6] dark:border-[#24344D] hover:bg-[#FAF8F4] dark:hover:bg-[#18263C] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Plus className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Tạo bài học tương tác mới" : "Create New Interactive Lesson"}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {isVi ? "Gắn cột mốc câu hỏi lên video YouTube bất kỳ" : "Attach timed checkpoints to any YouTube lecture"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE H5P INTERACTIVE LESSON (ZERO window.alert, INLINE VALIDATION) */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-[#0B1320]/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 animate-fadeIn overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-[#111C2E] rounded-2xl border border-[#E6E1D6] dark:border-[#24344D] shadow-2xl p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-[#EFECE4] dark:border-[#24344D]">
              <div>
                <p className="text-xs font-medium text-[#4F7ECB] dark:text-[#74A3EE]">
                  H5P Studio
                </p>
                <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Tạo bài học tương tác mới" : "Create Interactive Lesson"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] dark:hover:text-white cursor-pointer"
                aria-label={isVi ? "Đóng" : "Close"}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#2E1318] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#991B1B] dark:text-[#FECACA] font-medium"
              >
                {formError}
              </div>
            )}

            {/* Import H5P JSON */}
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E1726] border border-dashed border-[#D8D1C4] dark:border-[#2A3D5A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-[#384A61] dark:text-[#CBD5E1]">
                <Upload className="w-4 h-4 text-[#5A6C82] shrink-0" />
                <span>
                  {isVi ? "Đã có sẵn tệp H5P (.h5p.json)?" : "Import an existing H5P JSON file?"}
                </span>
              </div>
              <label className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#18263C] hover:bg-[#F3EFE6] dark:hover:bg-[#1F314D] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA] font-semibold text-xs cursor-pointer transition-colors self-start sm:self-auto">
                <span>{isVi ? "Chọn tệp JSON" : "Choose JSON"}</span>
                <input
                  type="file"
                  accept=".json,.h5p"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      try {
                        const json = JSON.parse(event.target?.result as string);
                        const imported = importH5PFormat(json, "Digital SAT / IELTS");
                        if (imported && imported.youtubeId) {
                          setFormError(null);
                          setNewLessonUrl(`https://www.youtube.com/watch?v=${imported.youtubeId}`);
                          if (imported.title) setNewLessonTitle(imported.title);
                          if (imported.subject) setNewLessonSubject(imported.subject);
                          if (imported.milestones && imported.milestones.length > 0) {
                            setNewLessonMilestones(imported.milestones as VideoMilestone[]);
                          }
                        } else {
                          setFormError(
                            isVi
                              ? "Tệp không chứa video YouTube hoặc chưa đúng định dạng H5P JSON."
                              : "Invalid H5P JSON file."
                          );
                        }
                      } catch {
                        setFormError(
                          isVi ? "Không thể đọc tệp JSON này." : "Could not parse JSON file."
                        );
                      }
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>
            </div>

            {/* Step 1: YouTube URL */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0]">
                {isVi ? "Liên kết video YouTube" : "YouTube Video URL"}
              </label>
              <input
                type="text"
                value={newLessonUrl}
                onChange={(e) => {
                  setFormError(null);
                  setNewLessonUrl(e.target.value);
                  const parsed = parseYouTubeId(e.target.value);
                  if (parsed && !newLessonTitle) {
                    setNewLessonTitle(`Bài giảng tương tác · ${parsed}`);
                  }
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#0E1726] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA] focus:outline-none focus:border-[#4F7ECB]"
              />
              {parseYouTubeId(newLessonUrl) && (
                <div className="p-2.5 rounded-xl bg-[#EEF6EE] dark:bg-[#0F291E] border border-[#86EFAC] dark:border-[#1E563E] flex items-center gap-3">
                  <img
                    src={`https://img.youtube.com/vi/${parseYouTubeId(newLessonUrl)}/mqdefault.jpg`}
                    alt="YouTube preview"
                    referrerPolicy="no-referrer"
                    className="w-16 h-10 object-cover rounded-lg shrink-0"
                  />
                  <div className="text-xs text-[#14532D] dark:text-[#A7F3D0]">
                    <p className="font-semibold">
                      {isVi ? "Đã nhận diện Video ID:" : "Detected Video ID:"}{" "}
                      <span className="font-mono">{parseYouTubeId(newLessonUrl)}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0]">
                  {isVi ? "Tiêu đề bài giảng" : "Lesson Title"}
                </label>
                <input
                  type="text"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder={isVi ? "VD: SAT Math — Hệ phương trình" : "e.g. SAT Math — Systems"}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#0E1726] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA] focus:outline-none focus:border-[#4F7ECB]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0]">
                  {isVi ? "Môn học" : "Subject"}
                </label>
                <input
                  type="text"
                  value={newLessonSubject}
                  onChange={(e) => setNewLessonSubject(e.target.value)}
                  placeholder="Digital SAT / IELTS"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#0E1726] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA] focus:outline-none focus:border-[#4F7ECB]"
                />
              </div>
            </div>

            {/* Step 3: Checkpoints Builder */}
            <div className="space-y-3 pt-2 border-t border-[#EFECE4] dark:border-[#24344D]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F2747] dark:text-[#E2E8F0]">
                  {isVi ? "Cột mốc câu hỏi" : "Checkpoints"} ({newLessonMilestones.length})
                </span>
              </div>

              {newLessonMilestones.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {newLessonMilestones.map((ms, idx) => (
                    <div
                      key={ms.id || idx}
                      className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-semibold text-[#4F7ECB] dark:text-[#F7C644] shrink-0">
                          {ms.timeFormatted}
                        </span>
                        <span className="truncate text-[#0F2747] dark:text-[#F4F1EA]">
                          {ms.question}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setNewLessonMilestones(newLessonMilestones.filter((_, i) => i !== idx))
                        }
                        className="text-rose-600 dark:text-rose-400 hover:underline text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {isVi ? "Xóa" : "Remove"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E1726] border border-[#E6E1D6] dark:border-[#24344D] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={msTimeInput}
                    onChange={(e) => setMsTimeInput(e.target.value)}
                    placeholder="1:30"
                    aria-label={isVi ? "Thời điểm dừng" : "Timestamp"}
                    className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] font-mono text-[#0F2747] dark:text-[#F4F1EA]"
                  />
                  <input
                    type="text"
                    value={msTitleInput}
                    onChange={(e) => setMsTitleInput(e.target.value)}
                    placeholder={isVi ? "Tiêu đề cột mốc" : "Checkpoint title"}
                    className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA]"
                  />
                </div>

                <input
                  type="text"
                  value={msQuestionInput}
                  onChange={(e) => setMsQuestionInput(e.target.value)}
                  placeholder={isVi ? "Nội dung câu hỏi trắc nghiệm..." : "Multiple-choice prompt..."}
                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {msOptions.map((optText, optIdx) => (
                    <div
                      key={optIdx}
                      className="flex items-center gap-1.5 bg-white dark:bg-[#111C2E] px-2 py-1 rounded-lg border border-[#E6E1D6] dark:border-[#24344D]"
                    >
                      <input
                        type="radio"
                        name="correct-opt"
                        checked={msCorrectIdx === optIdx}
                        onChange={() => setMsCorrectIdx(optIdx)}
                        className="accent-[#0F2747] dark:accent-[#F7C644] cursor-pointer"
                      />
                      <span className="font-mono text-[10px] text-[#64748B]">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <input
                        type="text"
                        value={optText}
                        onChange={(e) => {
                          const updated = [...msOptions];
                          updated[optIdx] = e.target.value;
                          setMsOptions(updated);
                        }}
                        placeholder={`${isVi ? "Đáp án" : "Option"} ${String.fromCharCode(65 + optIdx)}`}
                        className="flex-1 text-xs bg-transparent text-[#0F2747] dark:text-[#F4F1EA] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={msExplanation}
                  onChange={(e) => setMsExplanation(e.target.value)}
                  placeholder={isVi ? "Giải thích ngắn cho đáp án đúng..." : "Brief explanation..."}
                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-[#24344D] text-[#0F2747] dark:text-[#F4F1EA]"
                />

                <button
                  type="button"
                  onClick={() => {
                    if (!msQuestionInput.trim()) {
                      setFormError(
                        isVi ? "Vui lòng nhập nội dung câu hỏi trước khi thêm cột mốc." : "Enter a question first."
                      );
                      return;
                    }
                    const validOpts = msOptions.filter((o) => o.trim() !== "");
                    if (validOpts.length < 2) {
                      setFormError(
                        isVi ? "Cần ít nhất 2 phương án trả lời." : "At least 2 options are required."
                      );
                      return;
                    }
                    setFormError(null);
                    const sec = parseTimeToSeconds(msTimeInput) || 30;
                    const newMs: VideoMilestone = {
                      id: `ms-custom-${Date.now()}`,
                      seconds: sec,
                      timeFormatted: formatSecondsToTime(sec),
                      title: msTitleInput.trim() || `Cột mốc ${formatSecondsToTime(sec)}`,
                      question: msQuestionInput.trim(),
                      options: validOpts.map((text, i) => ({
                        id: `opt-${Date.now()}-${i}`,
                        text,
                        isCorrect: i === msCorrectIdx,
                        explanation:
                          i === msCorrectIdx
                            ? msExplanation.trim() || (isVi ? "Chính xác!" : "Correct!")
                            : isVi
                            ? "Chưa chính xác."
                            : "Incorrect.",
                      })),
                      points: 5,
                    };
                    setNewLessonMilestones(
                      [...newLessonMilestones, newMs].sort((a, b) => a.seconds - b.seconds)
                    );
                    setMsQuestionInput("");
                    setMsExplanation("");
                    setMsOptions(["", "", "", ""]);
                    setMsTitleInput("");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isVi ? "Thêm cột mốc" : "Add Checkpoint"}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EFECE4] dark:border-[#24344D]">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#18263C] border border-[#E6E1D6] dark:border-[#24344D] text-[#384A61] dark:text-[#CBD5E1] text-xs font-semibold cursor-pointer"
              >
                {isVi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const yId = parseYouTubeId(newLessonUrl);
                  if (!yId) {
                    setFormError(
                      isVi ? "Vui lòng nhập liên kết YouTube hợp lệ." : "Please enter a valid YouTube URL."
                    );
                    return;
                  }
                  if (!newLessonTitle.trim()) {
                    setFormError(
                      isVi ? "Vui lòng nhập tiêu đề bài giảng." : "Please enter a lesson title."
                    );
                    return;
                  }
                  const createdLesson: VideoLesson = {
                    id: `custom-lesson-${Date.now()}`,
                    youtubeId: yId,
                    title: newLessonTitle.trim(),
                    duration: "10:00",
                    totalSeconds: 600,
                    subject: newLessonSubject.trim() || "Digital SAT",
                    gradeLevel: isVi ? "Bài học tương tác H5P" : "Interactive H5P Lesson",
                    track: newLessonSubject.toLowerCase().includes("ielts")
                      ? "ielts"
                      : newLessonSubject.toLowerCase().includes("sat")
                      ? "sat"
                      : "science",
                    tutor: {
                      name: newLessonTutor.trim() || (isVi ? "Peer Tutor The Pencily" : "The Pencily Tutor"),
                      avatar: "/brand/mascot-owl.png",
                      school: "The Pencily Peer Academy",
                      grade: "H5P Author",
                      bio: isVi
                        ? "Bài giảng tương tác kèm cột mốc câu hỏi."
                        : "Interactive lecture with embedded knowledge checkpoints.",
                      sessions: 1,
                      specialty: newLessonSubject.trim() || "Interactive Study",
                    },
                    syllabus: [
                      {
                        id: "syl-1",
                        title: isVi ? "Mở đầu bài giảng" : "Lesson Introduction",
                        time: "0:00",
                        seconds: 0,
                        summary: isVi ? "Bắt đầu theo dõi bài học." : "Begin watching the lecture.",
                      },
                    ],
                    transcript: [],
                    milestones:
                      newLessonMilestones.length > 0
                        ? newLessonMilestones
                        : [
                            {
                              id: `ms-default-${Date.now()}`,
                              seconds: 30,
                              timeFormatted: "0:30",
                              title: isVi ? "Kiểm tra nhanh" : "Quick Check",
                              question: isVi
                                ? "Bạn đã nắm được ý chính mở đầu của bài giảng chưa?"
                                : "Have you grasped the opening concept?",
                              options: [
                                {
                                  id: "opt-1",
                                  text: isVi ? "Đã hiểu rõ và tiếp tục" : "Clear — ready to continue",
                                  isCorrect: true,
                                  explanation: isVi ? "Tuyệt vời, tiếp tục bài học nhé." : "Great, keep going.",
                                },
                                {
                                  id: "opt-2",
                                  text: isVi ? "Cần tua lại để xem kỹ hơn" : "Need to rewind and review",
                                  isCorrect: false,
                                  explanation: isVi ? "Dùng nút Tua lại 15s ở bên dưới nhé." : "Use Rewind 15s below.",
                                },
                              ],
                              points: 5,
                            },
                          ],
                  };

                  const updatedCustom = [createdLesson, ...customLessons];
                  setCustomLessons(updatedCustom);
                  try {
                    localStorage.setItem("pencily_custom_h5p_lessons", JSON.stringify(updatedCustom));
                  } catch {}

                  setActiveLessonId(createdLesson.id);
                  setShowCreateModal(false);
                  setFormError(null);
                  showToast(
                    isVi
                      ? `Đã xuất bản bài học "${createdLesson.title}".`
                      : `Published "${createdLesson.title}".`
                  );
                }}
                className="px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] text-xs font-semibold cursor-pointer"
              >
                {isVi ? "Xuất bản bài học" : "Publish Lesson"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

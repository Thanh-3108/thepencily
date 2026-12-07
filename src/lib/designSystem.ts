export type ColorRoleGroup = "canvas" | "ink" | "accent";

export interface DesignColorToken {
  id: string;
  nameVi: string;
  nameEn: string;
  hex: string;
  cssVar: string;
  tailwindClass: string;
  group: ColorRoleGroup;
  shareLabel: string;
  usageVi: string;
  usageEn: string;
  recommendedTextHex: string;
}

export interface TypographySpecimen {
  id: string;
  roleVi: string;
  roleEn: string;
  fontFamily: string;
  cssClass: string;
  sizeSpec: string;
  lineHeight: string;
  tracking: string;
  sampleVi: string;
  sampleEn: string;
}

export interface SurfaceSpecimen {
  id: string;
  nameVi: string;
  nameEn: string;
  className: string;
  spec: string;
  usageVi: string;
  usageEn: string;
}

export interface BrandAssetPlate {
  id: string;
  plateNumber: string;
  titleVi: string;
  titleEn: string;
  category: "editorial" | "brand" | "mascot" | "stationery";
  src: string;
  downloadName: string;
  aspectClass: string;
  mediumVi: string;
  mediumEn: string;
  usageVi: string;
  usageEn: string;
  surfaceBg: "cream" | "white" | "navy";
}

export interface AntiSlopRule {
  index: string;
  titleVi: string;
  titleEn: string;
  doVi: string;
  doEn: string;
  dontVi: string;
  dontEn: string;
}

export const PENCILY_COLOR_TOKENS: DesignColorToken[] = [
  {
    id: "canvas",
    nameVi: "Giấy Kem Lưu Trữ",
    nameEn: "Archival Cream",
    hex: "#FAF7EE",
    cssVar: "--canvas",
    tailwindClass: "bg-[#FAF7EE]",
    group: "canvas",
    shareLabel: "60%",
    usageVi: "Nền trang chủ, không gian Dashboard và nền lưới bản vẽ.",
    usageEn: "Primary page canvas, Dashboard backdrop, and drafting grid base.",
    recommendedTextHex: "#0F2747",
  },
  {
    id: "surface",
    nameVi: "Giấy Trắng Phẳng",
    nameEn: "Pure Folio White",
    hex: "#FFFFFF",
    cssVar: "--surface",
    tailwindClass: "bg-white",
    group: "canvas",
    shareLabel: "60%",
    usageVi: "Bề mặt thẻ nội dung cấp 1, biểu mẫu và vùng đọc đề SAT.",
    usageEn: "Primary single-elevation cards, forms, and SAT reading surfaces.",
    recommendedTextHex: "#0F2747",
  },
  {
    id: "cream-soft",
    nameVi: "Ngà Ấm",
    nameEn: "Warm Ivory",
    hex: "#FFF9EF",
    cssVar: "--cream-soft",
    tailwindClass: "bg-[#FFF9EF]",
    group: "canvas",
    shareLabel: "60%",
    usageVi: "Nền phân khu nhẹ, trạng thái hover dịu và bảng xem trước chứng nhận.",
    usageEn: "Subtle section contrast, soft hover states, and certificate previews.",
    recommendedTextHex: "#0F2747",
  },
  {
    id: "hairline",
    nameVi: "Đường Kẻ Mảnh",
    nameEn: "Paper Hairline",
    hex: "#E8DFC8",
    cssVar: "--hairline",
    tailwindClass: "border-[#E8DFC8]",
    group: "canvas",
    shareLabel: "60%",
    usageVi: "Đường chia 1px giữa các khối nội dung, viền thẻ và lưới lịch tuần.",
    usageEn: "1px structural dividers, card hairlines, and weekly schedule borders.",
    recommendedTextHex: "#0F2747",
  },
  {
    id: "navy",
    nameVi: "Mực Navy Pencily",
    nameEn: "Pencily Ink Navy",
    hex: "#0F2747",
    cssVar: "--navy",
    tailwindClass: "text-[#0F2747]",
    group: "ink",
    shareLabel: "30%",
    usageVi: "Tiêu đề chính, chữ đậm, nút hành động phụ và độ tương phản chuẩn AAA.",
    usageEn: "Primary headings, core typography, ink buttons, and AAA contrast.",
    recommendedTextHex: "#FAF7EE",
  },
  {
    id: "ink-secondary",
    nameVi: "Xám Chì Học Thuật",
    nameEn: "Graphite Slate",
    hex: "#384A61",
    cssVar: "--ink-secondary",
    tailwindClass: "text-[#384A61]",
    group: "ink",
    shareLabel: "30%",
    usageVi: "Đoạn văn mô tả, nội dung giải thích bài học và liên kết điều hướng.",
    usageEn: "Body copy, lesson explanations, and primary navigation links.",
    recommendedTextHex: "#FFFFFF",
  },
  {
    id: "ink-muted",
    nameVi: "Chú Thích Lưu Trữ",
    nameEn: "Archival Muted",
    hex: "#5A6C82",
    cssVar: "--ink-muted",
    tailwindClass: "text-[#5A6C82]",
    group: "ink",
    shareLabel: "30%",
    usageVi: "Metadata không đóng khung, thời gian, chú thích ảnh và chỉ mục.",
    usageEn: "Unboxed metadata, timestamps, figure captions, and catalog indices.",
    recommendedTextHex: "#FFFFFF",
  },
  {
    id: "navy-soft",
    nameVi: "Xanh Chàm Sâu",
    nameEn: "Deep Indigo Hover",
    hex: "#1B3A63",
    cssVar: "--navy-soft",
    tailwindClass: "bg-[#1B3A63]",
    group: "ink",
    shareLabel: "30%",
    usageVi: "Trạng thái hover của nút nền mực navy và nền trình bày logo âm bản.",
    usageEn: "Hover elevation for navy ink buttons and dark lockup plates.",
    recommendedTextHex: "#FAF7EE",
  },
  {
    id: "gold",
    nameVi: "Vàng Bút Chì",
    nameEn: "Marigold Pencil",
    hex: "#F7C644",
    cssVar: "--gold",
    tailwindClass: "bg-[#F7C644]",
    group: "accent",
    shareLabel: "10%",
    usageVi: "Chỉ dùng cho 1 nút CTA chính trên mỗi khung hình và viền spotlight.",
    usageEn: "Reserved strictly for primary focal CTAs and spotlight focus frames.",
    recommendedTextHex: "#0F2747",
  },
  {
    id: "blue",
    nameVi: "Xanh Mực Cobalt",
    nameEn: "Academic Cobalt",
    hex: "#4F7ECB",
    cssVar: "--blue",
    tailwindClass: "text-[#4F7ECB]",
    group: "accent",
    shareLabel: "10%",
    usageVi: "Điểm nhấn liên kết, vòng focus bàn phím (:focus-visible) và nhấn chữ.",
    usageEn: "Editorial highlights, keyboard focus rings, and interactive accents.",
    recommendedTextHex: "#FFFFFF",
  },
  {
    id: "forest",
    nameVi: "Xanh Xác Thực",
    nameEn: "Verified Forest",
    hex: "#15803D",
    cssVar: "--semantic-success",
    tailwindClass: "text-[#15803D]",
    group: "accent",
    shareLabel: "Semantic",
    usageVi: "Trạng thái đã giữ chỗ, đáp án đúng SAT và huy hiệu xác nhận (luôn kèm chữ).",
    usageEn: "Enrolled state, correct SAT answers, and verified marks (always paired with text).",
    recommendedTextHex: "#FFFFFF",
  },
  {
    id: "rust",
    nameVi: "Đỏ Hiệu Đính",
    nameEn: "Correction Rust",
    hex: "#B91C1C",
    cssVar: "--semantic-error",
    tailwindClass: "text-[#B91C1C]",
    group: "accent",
    shareLabel: "Semantic",
    usageVi: "Thông báo lỗi xác thực, cảnh báo hủy chỗ và rà soát câu sai.",
    usageEn: "Validation errors, cancellation alerts, and SAT mistake reviews.",
    recommendedTextHex: "#FFFFFF",
  },
];

export const PENCILY_TYPE_SCALE: TypographySpecimen[] = [
  {
    id: "display",
    roleVi: "Tiêu đề chính (Display Serif)",
    roleEn: "Hero & Editorial Display",
    fontFamily: "Lora",
    cssClass: "font-editorial font-bold text-4xl sm:text-5xl leading-[1.18]",
    sizeSpec: "36px – 56px",
    lineHeight: "1.18",
    tracking: "-0.02em",
    sampleVi: "The Pencily. Do Học Sinh, Vì Học Sinh.",
    sampleEn: "The Pencily. Built by Students, For Students.",
  },
  {
    id: "section",
    roleVi: "Tiêu đề phân khu (Section Title)",
    roleEn: "Section Heading",
    fontFamily: "Lora",
    cssClass: "font-editorial font-semibold text-2xl sm:text-3xl leading-[1.24]",
    sizeSpec: "24px – 32px",
    lineHeight: "1.24",
    tracking: "-0.015em",
    sampleVi: "Không gian tự học Digital SAT & IELTS miễn phí.",
    sampleEn: "A calm space to master Digital SAT & IELTS together.",
  },
  {
    id: "body",
    roleVi: "Văn bản giao diện (UI & Body Sans)",
    roleEn: "Interface & Body Prose",
    fontFamily: "Plus Jakarta Sans",
    cssClass: "font-sans text-[15px] sm:text-base leading-[1.65]",
    sizeSpec: "15px – 16px",
    lineHeight: "1.65",
    tracking: "0em",
    sampleVi:
      "Mỗi buổi học nhóm nhỏ 3–8 bạn được dẫn dắt bởi Peer Tutor, tập trung mổ xẻ tư duy làm bài thay vì học thuộc máy móc.",
    sampleEn:
      "Every small-group session of 3–8 peers is led by a student tutor, focused on working through problems clearly without pressure.",
  },
  {
    id: "meta",
    roleVi: "Metadata & Chú thích (Unboxed Meta)",
    roleEn: "Unboxed Metadata & Captions",
    fontFamily: "Plus Jakarta Sans",
    cssClass: "font-sans text-xs sm:text-[13px] text-[#5A6C82] leading-[1.5]",
    sizeSpec: "12px – 13px",
    lineHeight: "1.5",
    tracking: "0.01em",
    sampleVi: "Digital SAT Math · Nhóm nhỏ 3–8 bạn · Miễn phí 100%",
    sampleEn: "Digital SAT Math · Small Groups of 3–8 · Always 100% Free",
  },
  {
    id: "mono",
    roleVi: "Số liệu & Chỉ mục (Tabular Mono)",
    roleEn: "Metrics, Timers & Indices",
    fontFamily: "JetBrains Mono",
    cssClass: "font-mono tabular-nums text-sm font-medium",
    sizeSpec: "12px – 15px",
    lineHeight: "1.4",
    tracking: "0em",
    sampleVi: "SAT 1520 / 1600  ·  IELTS 8.0  ·  +30 PP  ·  32:00",
    sampleEn: "SAT 1520 / 1600  ·  IELTS 8.0  ·  +30 PP  ·  32:00",
  },
];

export const PENCILY_SURFACES: SurfaceSpecimen[] = [
  {
    id: "stationery-grid",
    nameVi: "Lưới Bản Vẽ 32px",
    nameEn: "32px Drafting Grid",
    className: "bg-stationery-grid",
    spec: "32×32px · rgba(15,39,71,0.04)",
    usageVi: "Nền Hero trang chủ, trang đăng nhập và không gian mở.",
    usageEn: "Homepage hero, sign-in canvas, and editorial openers.",
  },
  {
    id: "pencil-pattern",
    nameVi: "Lưới Workspace 36px",
    nameEn: "36px Quiet Workspace",
    className: "bg-pencil-pattern",
    spec: "36×36px · rgba(15,39,71,0.025)",
    usageVi: "Nền làm việc mật độ cao giúp mắt đỡ mỏi khi xem lịch học.",
    usageEn: "Low-noise backdrop for weekly schedules and study tools.",
  },
  {
    id: "lined-paper",
    nameVi: "Giấy Kẻ Ngang 26px",
    nameEn: "26px Ruled Paper",
    className: "pencily-lined-paper",
    spec: "26px lines · rgba(216,203,182,0.35)",
    usageVi: "Vùng ghi chú bài giảng, giải thích đáp án SAT và sổ tay học viên.",
    usageEn: "Lecture scratchpads, SAT rationales, and study notes.",
  },
  {
    id: "folio-card",
    nameVi: "Thẻ Folio Đơn Cấp",
    nameEn: "Single-Elevation Folio Card",
    className: "pencily-card",
    spec: "1px #DFD0B7 · 2px folio lip",
    usageVi: "Thẻ nội dung cấp 1 không lồng khung, không viền trái dày.",
    usageEn: "Primary content plate — never nested inside another bordered card.",
  },
];

export const PENCILY_ASSET_PLATES: BrandAssetPlate[] = [
  {
    id: "master-specimen",
    plateNumber: "Plate 01",
    titleVi: "Bảng vật liệu thương hiệu The Pencily",
    titleEn: "Master Stationery Specimen Board",
    category: "editorial",
    src: "/assets/design-sheet/pencily-asset-sheet-master.jpg",
    downloadName: "the-pencily-master-specimen-board.jpg",
    aspectClass: "aspect-[16/9]",
    mediumVi: "Ảnh tĩnh vật ánh sáng tự nhiên trên giấy bông #FAF7EE",
    mediumEn: "Natural daylight flat-lay on archival #FAF7EE cotton paper",
    usageVi: "Ảnh bìa trang Giới thiệu, OpenGraph social share và tài liệu truyền thông.",
    usageEn: "About banners, OpenGraph cards, and editorial partner decks.",
    surfaceBg: "cream",
  },
  {
    id: "sat-risograph",
    plateNumber: "Plate 02",
    titleVi: "Bản in Risograph — Digital SAT",
    titleEn: "Digital SAT Editorial Print",
    category: "editorial",
    src: "/assets/design-sheet/pencily-editorial-sat-plate.jpg",
    downloadName: "the-pencily-editorial-sat-plate.jpg",
    aspectClass: "aspect-[4/3]",
    mediumVi: "Minh họa in Risograph 3 màu mực (Navy · Cobalt · Marigold)",
    mediumEn: "3-ink Risograph print study (Navy · Cobalt · Marigold)",
    usageVi: "Thẻ chương trình Digital SAT, ảnh bìa phòng luyện tập và tài liệu Math/RW.",
    usageEn: "Digital SAT program cards, practice covers, and Math/RW guides.",
    surfaceBg: "cream",
  },
  {
    id: "ielts-risograph",
    plateNumber: "Plate 03",
    titleVi: "Bản in Risograph — IELTS 4 Kỹ năng",
    titleEn: "IELTS 4-Skill Editorial Print",
    category: "editorial",
    src: "/assets/design-sheet/pencily-editorial-ielts-plate.jpg",
    downloadName: "the-pencily-editorial-ielts-plate.jpg",
    aspectClass: "aspect-[4/3]",
    mediumVi: "Minh họa in Risograph sổ khâu tay, ngòi bút và sóng âm hội thoại",
    mediumEn: "Risograph print of stitched notebook, nib, and dialogue waves",
    usageVi: "Thẻ chương trình IELTS, chuyên mục Writing/Speaking và poster mở lớp.",
    usageEn: "IELTS track cards, Writing/Speaking workshops, and cohort posters.",
    surfaceBg: "cream",
  },
  {
    id: "drafting-paper",
    plateNumber: "Plate 04",
    titleVi: "Mẫu giấy kẻ kỹ thuật & dấu căn bản in",
    titleEn: "Archival Drafting Grid & Registration Sheet",
    category: "stationery",
    src: "/assets/design-sheet/pencily-stationery-grid-specimen.jpg",
    downloadName: "the-pencily-drafting-grid-specimen.jpg",
    aspectClass: "aspect-square",
    mediumVi: "Giấy kẻ ô ly Nhật Bản, thước milimet và dấu căn màu in",
    mediumEn: "Japanese drafting grid, millimeter scale, and print registration marks",
    usageVi: "Nền họa tiết cho chứng nhận PDF, slide bài giảng và bìa sổ tay.",
    usageEn: "PDF certificate backdrops, lecture slide masters, and study guides.",
    surfaceBg: "cream",
  },
  {
    id: "brand-seal",
    plateNumber: "Mark 01",
    titleVi: "Huy hiệu chính thức The Pencily",
    titleEn: "Official Brand Seal",
    category: "brand",
    src: "/brand/logo-badge-new.png",
    downloadName: "the-pencily-brand-seal.png",
    aspectClass: "aspect-square",
    mediumVi: "PNG nền trong suốt · Dùng cho thanh điều hướng, favicon và chứng nhận",
    mediumEn: "Transparent PNG · Navigation bar, favicon, and official seals",
    usageVi: "Luôn đi kèm wordmark The Pencily hoặc đứng độc lập ở kích thước ≥ 32px.",
    usageEn: "Pair with The Pencily wordmark or stand alone at ≥ 32px.",
    surfaceBg: "white",
  },
  {
    id: "pencil-mark",
    plateNumber: "Mark 02",
    titleVi: "Biểu tượng Bút Chì",
    titleEn: "Standalone Pencil Mark",
    category: "brand",
    src: "/brand/pencily-pencil-clean.png",
    downloadName: "the-pencily-pencil-mark.png",
    aspectClass: "aspect-square",
    mediumVi: "PNG tách nền sắc nét · Tỉ lệ dọc chuẩn",
    mediumEn: "Crisp cutout PNG · Vertical emblem proportion",
    usageVi: "Biểu tượng ứng dụng, avatar nền đậm (#0F2747) và dấu đóng trang.",
    usageEn: "App icon lockups, dark navy (#0F2747) plates, and page colophons.",
    surfaceBg: "navy",
  },
  {
    id: "owl-primary",
    plateNumber: "Mascot 01",
    titleVi: "Cú Pencily — Bản chính",
    titleEn: "Pencily Owl — Primary",
    category: "mascot",
    src: "/brand/mascot-owl.png",
    downloadName: "the-pencily-owl-primary.png",
    aspectClass: "aspect-square",
    mediumVi: "Nhân vật đồng hành chính thức · PNG tách nền",
    mediumEn: "Official companion character · Cutout PNG",
    usageVi: "Guided Tour, trạng thái hoàn tất hồ sơ và lời chào học viên mới.",
    usageEn: "Guided tour moments, onboarding milestones, and welcome screens.",
    surfaceBg: "cream",
  },
  {
    id: "owl-eureka",
    plateNumber: "Mascot 02",
    titleVi: "Cú Pencily — Trợ lý AI",
    titleEn: "Pencily Owl — AI Assistant",
    category: "mascot",
    src: "/assets/pencily/owl-eureka.png",
    downloadName: "the-pencily-owl-eureka.png",
    aspectClass: "aspect-square",
    mediumVi: "Biểu cảm gợi ý giải bài · PNG tách nền",
    mediumEn: "Hint & discovery expression · Cutout PNG",
    usageVi: "Nút mở Trợ lý AI Pencily và tiêu đề ngăn kéo giải đáp SAT/IELTS.",
    usageEn: "Pencily AI Assistant launcher and study drawer header.",
    surfaceBg: "white",
  },
  {
    id: "owl-reading",
    plateNumber: "Mascot 03",
    titleVi: "Cú Pencily — Tự học",
    titleEn: "Pencily Owl — Study Session",
    category: "mascot",
    src: "/assets/pencily/owl-reading.png",
    downloadName: "the-pencily-owl-reading.png",
    aspectClass: "aspect-square",
    mediumVi: "Biểu cảm đọc sách · PNG tách nền",
    mediumEn: "Focused reading expression · Cutout PNG",
    usageVi: "Trạng thái trống lịch học tuần, thư viện tài liệu và ghi chú.",
    usageEn: "Empty schedule states, reading guides, and study archives.",
    surfaceBg: "cream",
  },
  {
    id: "award-ribbon",
    plateNumber: "Stationery 01",
    titleVi: "Dấu chứng nhận giờ học",
    titleEn: "Verified Certificate Seal",
    category: "stationery",
    src: "/assets/pencily/award-ribbon.png",
    downloadName: "the-pencily-award-ribbon.png",
    aspectClass: "aspect-square",
    mediumVi: "Ruy-băng vàng mù tạt & navy · PNG tách nền",
    mediumEn: "Marigold & navy ribbon seal · Cutout PNG",
    usageVi: "Góc chứng nhận PDF Peer Tutor và bảng tổng kết giờ hoạt động.",
    usageEn: "Peer Tutor PDF certificates and verified community hour summaries.",
    surfaceBg: "white",
  },
];

export const PENCILY_ANTI_SLOP_RULES: AntiSlopRule[] = [
  {
    index: "01",
    titleVi: "Tuyệt đối không chấm tròn trang trí (“không nốt ruồi”)",
    titleEn: "Zero Decorative or Pulsing Status Dots",
    doVi: "Diễn đạt trạng thái trực tiếp bằng chữ rõ nghĩa và biểu tượng chức năng sắc nét.",
    doEn: "Communicate state with explicit plain text and crisp functional icons.",
    dontVi: "Không đặt chấm xanh nhấp nháy, chấm tròn bullet hay chấm màu cạnh tiêu đề, menu hoặc thẻ lớp.",
    dontEn: "Never place pulsing emerald dots or colored status bullets beside headings, links, or cards.",
  },
  {
    index: "02",
    titleVi: "Metadata phẳng — không bọc viên thuốc (Zero-Pill)",
    titleEn: "Unboxed Metadata — Zero Pill Sandwiches",
    doVi: "Hiển thị môn học, sĩ số, ngày giờ bằng dòng chữ gọn ngăn bởi dấu “·” và số thẳng hàng tabular-nums.",
    doEn: "Render subjects, dates, and counts as clean inline text separated by “·” with tabular numerals.",
    dontVi: "Không xếp chồng 2–3 badge màu sặc sỡ phía trên tiêu đề thẻ nội dung.",
    dontEn: "Never stack colored capsule badges or bordered chips above card headlines.",
  },
  {
    index: "03",
    titleVi: "Một tầng độ nổi — không lồng thẻ trong thẻ",
    titleEn: "Single-Elevation Depth & Hairline Rhythm",
    doVi: "Phân tách nội dung bằng khoảng trắng rộng (24–32px) và đường kẻ 1px #E8DFC8. Không dùng viền trái dày.",
    doEn: "Separate sections with generous whitespace (24–32px) and 1px #E8DFC8 hairlines; zero border-l-4 stripes.",
    dontVi: "Không đặt khung bo tròn bên trong khung bo tròn khác hoặc viền trái dày kiểu thông báo cũ.",
    dontEn: "Never nest bordered rounded boxes inside larger cards or use thick left accent bars.",
  },
  {
    index: "04",
    titleVi: "Kỷ luật màu 60–30–10 theo giấy & mực",
    titleEn: "60–30–10 Paper & Ink Color Budget",
    doVi: "60% giấy kem/trắng, 30% mực navy/xám chì, 10% vàng bút chì #F7C644 chỉ tại 1 CTA chính mỗi khung nhìn.",
    doEn: "60% archival paper, 30% navy & graphite inks, 10% marigold #F7C644 focused on one CTA per frame.",
    dontVi: "Không dùng gradient tím-xanh neon, nền kính mờ lòe loẹt hay bóng đổ màu sặc sỡ.",
    dontEn: "Never use purple/cyan neon gradients, gaudy glassmorphism blobs, or colored glow shadows.",
  },
  {
    index: "05",
    titleVi: "Hệ chữ 2+1 chuẩn mực & không chữ mờ trang trí",
    titleEn: "2+1 Font Pairing & Zero Ghost Watermarks",
    doVi: "Lora cho tiêu đề biên tập, Plus Jakarta Sans cho giao diện, JetBrains Mono (tabular-nums) cho số liệu.",
    doEn: "Lora for editorial headlines, Plus Jakarta Sans for UI copy, JetBrains Mono (tabular-nums) for metrics.",
    dontVi: "Không dùng chữ khổng lồ mờ nền phía sau tiêu đề, không dùng tiền tố kiểu code (// 01, >_).",
    dontEn: "Never put giant low-opacity watermark text behind sections or fake code-comment prefixes (// 01).",
  },
  {
    index: "06",
    titleVi: "Hình ảnh in Risograph & tĩnh vật thật, không nhựa 3D",
    titleEn: "Tactile Editorial Print Over Generic 3D Plastic",
    doVi: "Ưu tiên bản in Risograph 3 màu mực và ảnh phẳng ánh sáng tự nhiên giữ đúng bảng màu thương hiệu.",
    doEn: "Use 3-ink Risograph plates and daylight flat-lay stationery photography locked to brand inks.",
    dontVi: "Không dùng bóng bay 3D bóng loáng, robot phát sáng hay ảnh stock lạc tông màu.",
    dontEn: "Never use glossy 3D pastel spheres, glowing sci-fi robots, or mismatched stock photos.",
  },
];

function parseHexChannel(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return [
    parseInt(expanded.slice(0, 2), 16),
    parseInt(expanded.slice(2, 4), 16),
    parseInt(expanded.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexChannel(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function getWcagGrade(ratio: number): "AAA" | "AA" | "AA Large" | "Fail" {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

export function buildCssTokensExport(): string {
  const colorLines = PENCILY_COLOR_TOKENS.map(
    (token) => `  ${token.cssVar}: ${token.hex}; /* ${token.nameEn} (${token.shareLabel}) */`
  ).join("\n");

  return `/* The Pencily — Official Design System Tokens */\n:root {\n${colorLines}\n\n  --font-editorial: "Lora", Georgia, Cambria, serif;\n  --font-ui: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;\n  --font-data: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;\n\n  --radius-control: 12px;\n  --radius-card: 16px;\n  --radius-pill: 9999px;\n  --shadow-soft: 0 2px 6px -1px rgba(15, 39, 71, 0.05), 0 12px 28px -14px rgba(15, 39, 71, 0.09);\n}\n`;
}

export function buildJsonTokensExport(): string {
  const payload = {
    brand: "The Pencily",
    philosophy: "Warm Archival Stationery & Editorial Ink — Zero AI Slop",
    colors: Object.fromEntries(
      PENCILY_COLOR_TOKENS.map((t) => [
        t.id,
        {
          name: t.nameEn,
          hex: t.hex,
          cssVar: t.cssVar,
          budget: t.shareLabel,
        },
      ])
    ),
    typography: {
      editorialDisplay: "Lora",
      interfaceBody: "Plus Jakarta Sans",
      tabularMetrics: "JetBrains Mono",
    },
    assets: PENCILY_ASSET_PLATES.map((plate) => ({
      id: plate.id,
      plateNumber: plate.plateNumber,
      title: plate.titleEn,
      category: plate.category,
      path: plate.src,
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

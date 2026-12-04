import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Terms of Service | The Pencily",
  description: "Điều khoản sử dụng nền tảng học tập phi lợi nhuận The Pencily.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#FFF9EF] text-[#0F2747] flex flex-col">
      <header className="w-full py-4 px-5 sm:px-8 max-w-4xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F2747] hover:text-[#4F7ECB] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Trang chủ</span>
        </Link>
        <Link href="/" title="The Pencily">
          <Logo variant="nav" size="sm" />
        </Link>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-6 sm:py-10">
        <article className="bg-white rounded-3xl border border-[#E6DEC8] shadow-pencily-soft p-6 sm:p-10 space-y-6">
          <div className="space-y-2 border-b border-[#F0EAE0] pb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF6DC] text-amber-800 text-xs font-semibold">
              <FileText className="w-3.5 h-3.5" />
              <span>Terms of Service</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Điều khoản Sử dụng — The Pencily
            </h1>
            <p className="text-xs text-[#6B7A90]">Cập nhật lần cuối: 04/12/2026</p>
          </div>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">1. Giới thiệu nền tảng</h2>
            <p>
              <strong>The Pencily</strong> (<code>thepencily.studio</code>) là cộng đồng học tập đồng đẳng (Peer-to-Peer)
              phi lợi nhuận do học sinh khởi xướng, cung cấp các nhóm học kèm miễn phí và công cụ luyện thi Digital SAT.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">2. Quy tắc ứng xử &amp; Liêm chính học thuật</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Tôn trọng bạn học và Peer Tutor; nghiêm cấm mọi hành vi bắt nạt, phân biệt đối xử hoặc quấy rối.</li>
              <li>Không sử dụng nền tảng cho mục đích thương mại hóa trái phép hoặc gian lận thi cử.</li>
              <li>Điểm cộng đồng (PP) chỉ dùng cho quyền lợi học tập nội bộ, không có giá trị quy đổi tiền mặt.</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">3. Liên hệ hỗ trợ</h2>
            <p>
              Mọi thắc mắc hoặc góp ý về điều khoản sử dụng, vui lòng liên hệ ban điều phối qua email{" "}
              <a href="mailto:contact@thepencily.com" className="text-[#3B6FD8] font-semibold underline">
                contact@thepencily.com
              </a>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

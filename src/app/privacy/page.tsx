import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | The Pencily",
  description: "Chính sách bảo mật thông tin học sinh tại The Pencily.",
};

export default function PrivacyPolicyPage() {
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
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF5FF] text-[#3B6FD8] text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy Policy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Chính sách Bảo mật — The Pencily
            </h1>
            <p className="text-xs text-[#6B7A90]">Cập nhật lần cuối: 04/12/2026</p>
          </div>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">1. Thông tin chúng tôi thu thập</h2>
            <p>
              Khi bạn đăng nhập bằng Google vào <strong>The Pencily</strong> (<code>thepencily.studio</code>),
              chúng tôi chỉ nhận thông tin cơ bản gồm <strong>tên hiển thị, ảnh đại diện và địa chỉ email</strong>.
              Ngoài ra, bạn có thể tự nguyện bổ sung trường học, khối lớp và môn học quan tâm trong bước thiết lập hồ sơ.
            </p>
          </section>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">2. Mục đích sử dụng</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Xác thực tài khoản học sinh / Peer Tutor và đồng bộ lịch học, điểm luyện thi Digital SAT.</li>
              <li>Lưu trữ tiến độ học tập, điểm thưởng cộng đồng (PP) và chứng nhận hoạt động.</li>
              <li>Chúng tôi <strong>không bán, không cho thuê</strong> và không chia sẻ dữ liệu cá nhân cho bên thứ ba vì mục đích thương mại.</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-[#384A61] leading-relaxed">
            <h2 className="text-base font-bold text-[#0F2747]">3. Lưu trữ &amp; Quyền xóa dữ liệu</h2>
            <p>
              Dữ liệu tài khoản được lưu trữ an toàn trên hệ thống Supabase với phân quyền bảo mật theo từng người dùng.
              Bạn có thể yêu cầu chỉnh sửa hoặc xóa toàn bộ dữ liệu tài khoản bất cứ lúc nào bằng cách liên hệ{" "}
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

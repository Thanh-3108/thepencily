export const DEFAULT_PENCILY_GMAIL = "thepencily@gmail.com";

export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeActionHref(rawUrl: string | undefined, fallbackUrl: string): string {
  if (!rawUrl) return fallbackUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // fallback
  }
  return fallbackUrl;
}

export interface SessionReminderEmailParams {
  to: string;
  recipientName: string;
  classTitle: string;
  tutorName: string;
  scheduleLabel: string;
  meetUrl?: string;
  isTest?: boolean;
  senderEmail?: string;
  appOrigin?: string;
}

export function buildSessionReminderMessage(params: SessionReminderEmailParams) {
  const senderEmail = params.senderEmail?.trim() || DEFAULT_PENCILY_GMAIL;
  const appOrigin = params.appOrigin?.trim() || "http://localhost:3000";
  const dashboardUrl = `${appOrigin.replace(/\/+$/, "")}/dashboard?tab=calendar`;
  const roomUrl = safeActionHref(params.meetUrl, dashboardUrl);

  const recipientName = params.recipientName.trim() || "Bạn học viên";
  const classTitle = params.classTitle.trim() || "Buổi học nhóm The Pencily";
  const tutorName = params.tutorName.trim() || "Peer Tutor The Pencily";
  const scheduleLabel = params.scheduleLabel.trim() || "Sau 15 phút nữa";

  const subject = params.isTest
    ? `[The Pencily] Thử nghiệm nhắc lịch học: ${classTitle}`
    : `[The Pencily] Nhắc lịch học sau 15 phút: ${classTitle}`;

  const text = [
    `Chào ${recipientName},`,
    "",
    params.isTest
      ? `Đây là email thử nghiệm tính năng nhắc lịch tự động từ ${senderEmail}.`
      : "Buổi học bạn đã chọn trên The Pencily sắp bắt đầu trong khoảng 15 phút tới:",
    "",
    `- Lớp học: ${classTitle}`,
    `- Peer Tutor: ${tutorName}`,
    `- Thời gian: ${scheduleLabel}`,
    `- Link vào phòng học: ${roomUrl}`,
    "",
    `Bạn có thể quản lý lịch học hoặc tắt thông báo email bất kỳ lúc nào tại: ${dashboardUrl}`,
    "",
    "Chúc bạn có một buổi học thật hiệu quả,",
    "The Pencily Academic Team",
  ].join("\n");

  const html = `<!doctype html>
<html lang="vi">
  <body style="margin:0;padding:24px;background-color:#FAF7EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F2747;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E1D6;border-radius:16px;overflow:hidden;">
      <div style="background:#0F2747;padding:20px 24px;color:#FFFFFF;">
        <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#FFC83D;font-weight:700;">
          The Pencily · Session Reminder
        </div>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.35;color:#FFFFFF;">
          ${escapeEmailHtml(classTitle)}
        </h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.65;color:#334155;">
        <p style="margin:0 0 12px;">
          Chào <strong>${escapeEmailHtml(recipientName)}</strong>,
        </p>
        <p style="margin:0 0 16px;">
          ${
            params.isTest
              ? `Đây là email kiểm tra từ <strong>${escapeEmailHtml(
                  senderEmail
                )}</strong> xác nhận hệ thống nhắc lịch buổi học đang hoạt động bình thường.`
              : "Buổi học bạn đã đăng ký trên The Pencily sắp bắt đầu sau khoảng <strong>15 phút</strong> nữa."
          }
        </p>
        <div style="background:#FAF8F4;border:1px solid #E6E1D6;border-radius:12px;padding:14px 16px;margin:0 0 20px;">
          <div style="margin-bottom:6px;"><strong>Peer Tutor:</strong> ${escapeEmailHtml(tutorName)}</div>
          <div><strong>Thời gian:</strong> ${escapeEmailHtml(scheduleLabel)}</div>
        </div>
        <div style="margin:0 0 20px;">
          <a href="${escapeEmailHtml(roomUrl)}" style="display:inline-block;background:#F7C644;color:#0B1F3A;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:10px;font-size:14px;">
            Mở phòng học &amp; lịch tuần
          </a>
        </div>
        <p style="margin:0;font-size:12px;color:#64748B;">
          Bạn nhận được email này vì đã bật <em>Nhắc lịch trước buổi học</em> trong phần Cài đặt trên The Pencily.
        </p>
      </div>
    </div>
  </body>
</html>`;

  return { subject, text, html };
}

export function isClassStartingSoon(
  scheduledTime: string,
  nowMs = Date.now(),
  windowMinutes = 20
): boolean {
  if (!scheduledTime) return false;
  const startMs = Date.parse(scheduledTime);
  if (!Number.isFinite(startMs)) return false;
  const diffMs = startMs - nowMs;
  return diffMs >= -2 * 60_000 && diffMs <= windowMinutes * 60_000;
}

export function formatReminderScheduleVi(scheduledTime: string): string {
  const startMs = Date.parse(scheduledTime);
  if (!Number.isFinite(startMs)) return scheduledTime;
  return new Date(startMs).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

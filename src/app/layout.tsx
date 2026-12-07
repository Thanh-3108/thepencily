import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Lora, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PencilyProvider } from "@/context/PencilyContext";
import { PencilyMascotCompanion } from "@/components/PencilyMascotCompanion";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-serif",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Pencily — Cộng đồng học tập đồng đẳng cho học sinh THPT",
  description:
    "A student-led peer-learning community built by students, for students. Nền tảng học tập đồng đẳng 100% phi lợi nhuận do học sinh khởi xướng.",
  keywords: [
    "The Pencily",
    "Peer Learning",
    "Học sinh",
    "Tutor",
    "Study Group",
    "Digital SAT",
    "Cộng đồng học tập",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/brand/app_icon.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("pencily_theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}else if(t==="light"){document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${lora.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAF7EE] dark:bg-[#0B1320] text-[#0F2747] dark:text-[#F4F1EA] font-sans transition-colors duration-200">
        <PencilyProvider>
          {children}
          <PencilyMascotCompanion />
        </PencilyProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "AccessLens AI — UI & Accessibility Auditor + Auto-Fixer",
  description:
    "Audit UI code and screenshots for WCAG contrast, semantic HTML, screen-reader gaps, and generate one-click accessible fixes with Gemini.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#070b14] text-slate-100 min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
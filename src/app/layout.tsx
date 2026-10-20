import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "ScoreGrade — Structured JEE & NEET Exam Preparation & Mentorship",
  description:
    "Prepare for JEE and NEET with structured full-syllabus mock tests, chapter-wise mind maps, and guidance from experienced IITian mentors through your school partnership.",
  keywords: [
    "ScoreGrade",
    "JEE Preparation",
    "NEET Preparation",
    "IIT JEE Mock Tests",
    "IITian Mentorship",
    "Chapter-Wise Mind Maps",
    "Competitive Exam Preparation",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-slate-800 antialiased selection:bg-score-royal-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}

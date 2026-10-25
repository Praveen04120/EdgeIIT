import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "EdgeIIT — Structured JEE & NEET Exam Preparation & Mentorship",
  description:
    "Prepare for JEE and NEET with structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian every month.",
  keywords: [
    "EdgeIIT",
    "JEE Preparation",
    "NEET Preparation",
    "IIT JEE Mock Tests",
    "IITian Mentorship",
    "Chapter-Wise Mind Maps",
    "Competitive Exam Preparation",
  ],
  icons: {
    icon: [
      { url: "/favicon-edgeiit.png?v=2", type: "image/png", sizes: "32x32" },
      { url: "/icon.png?v=2", type: "image/png", sizes: "32x32" },
      { url: "/favicon.ico?v=2", sizes: "any" },
    ],
    apple: [
      { url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon-edgeiit.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-edgeiit.png?v=2" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon.png?v=2" />
        <link rel="icon" href="/favicon.ico?v=2" sizes="any" />
        <link rel="shortcut icon" href="/favicon-edgeiit.png?v=2" />
        <link rel="apple-touch-icon" href="/apple-icon.png?v=2" />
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

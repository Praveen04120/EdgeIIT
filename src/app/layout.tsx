import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CONTACT_EMAIL, CONTACT_PHONE, SITE_URL } from "@/data/config";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EdgeIIT — Structured JEE & NEET Exam Preparation & Mentorship",
    template: "%s | EdgeIIT",
  },
  description:
    "Prepare for JEE and NEET with structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian mentor every month. Clear backlogs and master exam strategy.",
  keywords: [
    "EdgeIIT",
    "Edge IIT",
    "JEE Preparation",
    "NEET Preparation",
    "IIT JEE Mock Tests",
    "NEET Mock Tests",
    "IITian Mentorship",
    "JEE Advanced Mentorship",
    "Chapter-Wise Mind Maps",
    "JEE Formula Sheets",
    "NEET Revision",
    "Competitive Exam Preparation",
  ],
  authors: [{ name: "EdgeIIT Mentorship Team", url: SITE_URL }],
  creator: "EdgeIIT",
  publisher: "EdgeIIT",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "EdgeIIT — Structured JEE & NEET Exam Preparation & Mentorship",
    description:
      "Prepare for JEE and NEET with structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian mentor every month.",
    url: SITE_URL,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/hero-student.jpg",
        width: 1200,
        height: 630,
        alt: "EdgeIIT — Structured JEE & NEET Exam Preparation with IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EdgeIIT — Structured JEE & NEET Exam Preparation & Mentorship",
    description:
      "Prepare for JEE and NEET with structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian mentor every month.",
    images: ["/images/hero-student.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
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
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: "EdgeIIT",
      alternateName: ["Edge IIT", "EdgeIIT Education"],
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/logo-footer-transparent.png`,
        width: 180,
        height: 53,
      },
      description:
        "Dedicated JEE & NEET entrance examination preparation platform featuring 1-on-1 mentorship from IITians, chapter-wise visual mind maps, and full-syllabus mock tests.",
      email: CONTACT_EMAIL,
      telephone: CONTACT_PHONE,
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: CONTACT_PHONE,
          contactType: "admissions",
          email: CONTACT_EMAIL,
          areaServed: "IN",
          availableLanguage: ["English", "Hindi"],
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "EdgeIIT",
      alternateName: "Edge IIT",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      inLanguage: "en-IN",
    },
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-slate-800 antialiased selection:bg-score-royal-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}

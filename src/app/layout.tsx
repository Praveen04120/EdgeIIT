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
    default: "EdgeIIT (Edge IIT) | JEE & NEET Exam Preparation & IITian Mentorship",
    template: "%s | EdgeIIT",
  },
  description:
    "Official website of EdgeIIT (Edge IIT). Dedicated JEE and NEET preparation platform offering 1-on-1 IITian mentorship from IIT Delhi alumni, full-syllabus mock test series, and chapter-wise visual mind maps.",
  keywords: [
    "EdgeIIT",
    "Edge IIT",
    "EdgeIIT.in",
    "Edge IIT official website",
    "What is EdgeIIT",
    "EdgeIIT JEE preparation",
    "EdgeIIT NEET preparation",
    "EdgeIIT IITian mentorship",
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
    title: "EdgeIIT (Edge IIT) | JEE & NEET Exam Preparation & IITian Mentorship",
    description:
      "Prepare for JEE and NEET with EdgeIIT (Edge IIT). Structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian mentor every month.",
    url: SITE_URL,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/hero-student.jpg",
        width: 1200,
        height: 630,
        alt: "EdgeIIT (Edge IIT) — Structured JEE & NEET Exam Preparation with IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EdgeIIT (Edge IIT) | JEE & NEET Exam Preparation & IITian Mentorship",
    description:
      "Prepare for JEE and NEET with EdgeIIT (Edge IIT). Structured full-syllabus mock tests, chapter-wise visual mind maps, and 100+ hours with an IITian mentor every month.",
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
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "CPXqAwrEmIS8dYUulPJg9Dez0KwqsexlXDJKx4H-W_s",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: "EdgeIIT",
      alternateName: ["Edge IIT", "EdgeIIT Education", "Edge IIT Mentorship", "EdgeIIT.in"],
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/logo-footer-transparent.png`,
        width: 180,
        height: 53,
      },
      description:
        "EdgeIIT (Edge IIT) is a premier JEE & NEET entrance examination preparation platform featuring 1-on-1 mentorship from IITians (IIT Delhi alumni), chapter-wise visual mind maps, and full-syllabus mock tests.",
      email: CONTACT_EMAIL,
      telephone: CONTACT_PHONE,
      sameAs: [
        "https://calendly.com/edgeiit/iitian-couselling-edgeiit",
      ],
      knowsAbout: [
        "JEE Main Preparation",
        "JEE Advanced Mentorship",
        "NEET UG Preparation",
        "IIT JEE Mock Tests",
        "IITian Mentorship",
        "Physics, Chemistry, Mathematics, Biology Revision",
      ],
      member: [
        {
          "@type": "Person",
          name: "Shankar",
          jobTitle: "IITian Academic Mentor",
          alumniOf: {
            "@type": "EducationalOrganization",
            name: "Indian Institute of Technology Delhi",
            alternateName: "IIT Delhi",
          },
        },
        {
          "@type": "Person",
          name: "Shlok",
          jobTitle: "IITian Academic Mentor",
          alumniOf: {
            "@type": "EducationalOrganization",
            name: "Indian Institute of Technology Delhi",
            alternateName: "IIT Delhi",
          },
        },
        {
          "@type": "Person",
          name: "Himanshu",
          jobTitle: "IITian Academic Mentor",
          alumniOf: {
            "@type": "EducationalOrganization",
            name: "Indian Institute of Technology Delhi",
            alternateName: "IIT Delhi",
          },
        },
      ],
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
      alternateName: ["Edge IIT", "EdgeIIT.in", "Edge IIT Mentorship"],
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      inLanguage: "en-IN",
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: "EdgeIIT (Edge IIT) | JEE & NEET Exam Preparation & IITian Mentorship",
      description:
        "Official website of EdgeIIT (Edge IIT). Dedicated JEE and NEET preparation platform offering 1-on-1 IITian mentorship from IIT Delhi alumni, full-syllabus mock test series, and chapter-wise visual mind maps.",
      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },
      about: {
        "@id": `${SITE_URL}/#organization`,
      },
      inLanguage: "en-IN",
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-jee-11`,
      name: "EdgeIIT JEE — Class 11 Foundation & Rigor Batch",
      description:
        "Built for Class 11 students who want to start JEE prep the right way — with IITian guidance on study discipline, strong concept foundations, and regular exam-pattern practice.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Class 11 / Higher Secondary",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-jee-12`,
      name: "EdgeIIT JEE — Class 12 Boards & JEE Synergy Batch",
      description:
        "Designed for Class 12 students juggling board exams and JEE prep. IITian mentors help you prioritize intelligently and test your readiness across the full syllabus.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Class 12 / Senior Secondary",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-jee-dropper`,
      name: "EdgeIIT JEE — Dropper Focused Revision Batch",
      description:
        "Made for droppers who need to eliminate backlogs and sharpen accuracy. Your IITian mentor helps you build a realistic, structured plan to make this attempt count.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Dropper / Repeat Aspirants",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-neet-11`,
      name: "EdgeIIT NEET — Class 11 Concept Retention Batch",
      description:
        "Ideal for Class 11 medical aspirants building a strong NEET foundation. IITian mentors guide you on retention strategies and structured study habits from the very start.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Class 11 / Higher Secondary",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-neet-12`,
      name: "EdgeIIT NEET — Class 12 Comprehensive Coverage Batch",
      description:
        "For Class 12 students who need to ace both board exams and NEET. Your IITian mentor ensures you cover high-yield topics and build the accuracy the exam demands.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Class 12 / Senior Secondary",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
    },
    {
      "@type": "Course",
      "@id": `${SITE_URL}/#course-neet-dropper`,
      name: "EdgeIIT NEET — Dropper Targeted Mastery Batch",
      description:
        "For repeat medical aspirants who need to eliminate weak areas and practice NCERT-strict full-length tests with expert guidance on time allocation.",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      educationalLevel: "Dropper / Repeat Aspirants",
      offers: {
        "@type": "Offer",
        price: "750",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/#programs`,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
      },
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

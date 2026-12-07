export interface IITianMentor {
  id: string;
  name: string;
  title: string;
  affiliation: string;
  image: string;
  objectPosition?: string;
  objectFit?: "cover" | "contain";
  specialization: string;
  description: string;
  focusAreas: string[];
  quote?: string;
}

export const IITIANS_MENTORS: IITianMentor[] = [
  {
    id: "mentor-shankar",
    name: "Shankar",
    title: "IITian Mentor",
    affiliation: "IITian Mentor",
    image: "/images/mentors/mentor-1.jpg",
    objectPosition: "center 0%",
    specialization: "Exam Mindset & Backlog Recovery",
    description:
      "Guides students through systematic backlog clearing, balanced revision cycles, and high-yield chapter prioritization for JEE and NEET.",
    focusAreas: [
      "Backlog Triage & Recovery",
      "Daily Routine Discipline",
      "JEE / NEET Strategy",
    ],
    quote:
      "The most fulfilling part is seeing students grow in confidence and achieve their goals. The combination of structured practice and personal guidance from an IITian ensures every student has the best chance to excel.",
  },
  {
    id: "mentor-neha",
    name: "Neha",
    title: "IITian Mentor",
    affiliation: "IITian Mentor",
    image: "/images/mentors/neha.jpg",
    objectPosition: "center center",
    objectFit: "contain",
    specialization: "Concept Mastery & Problem Rhythm",
    description:
      "Helps students identify analytical bottlenecks, evaluate mock test accuracy, and strengthen fundamental problem-solving intuition.",
    focusAreas: [
      "Diagnostic Test Review",
      "Accuracy vs Speed Balance",
      "Concept Retention",
    ],
    quote:
      "Mock tests are not just for calculating percentiles; they are diagnostic maps. Categorizing errors into conceptual gaps versus calculation slips turns every test into an immediate jump in exam accuracy.",
  },
  {
    id: "mentor-arun",
    name: "Arun",
    title: "IITian Mentor",
    affiliation: "IITian Mentor",
    image: "/images/mentors/arun-portrait.jpg",
    objectPosition: "center center",
    objectFit: "contain",
    specialization: "Revision Roadmaps & Test Composure",
    description:
      "Provides structured study roadmaps, exam-day negative-marking control, and regular motivation to keep students consistent throughout their prep.",
    focusAreas: [
      "Full-Syllabus Roadmaps",
      "Negative Marking Control",
      "Exam-Day Composure",
    ],
    quote:
      "Personal interaction helps us focus completely on the student. Sustainable daily routines with structured revision build the genuine confidence needed to stay calm when it matters most.",
  },
];

// Alias for backward compatibility if imported elsewhere
export const IIT_DELHI_MENTORS = IITIANS_MENTORS;
export const MENTOR_PHILOSOPHY: any[] = [];


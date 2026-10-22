/**
 * Verified IIT Delhi Mentors Configuration
 * 
 * Photographs correspond directly to verified IIT Delhi mentors.
 * Specific names and department details are configurable slots
 * to maintain strict authenticity without invented claims.
 */

export interface IITDelhiMentor {
  id: string;
  name: string; // Configurable mentor name slot
  title: string;
  affiliation: string;
  image: string;
  specialization: string;
  description: string;
  focusAreas: string[];
}

export const IIT_DELHI_MENTORS: IITDelhiMentor[] = [
  {
    id: "mentor-1",
    name: "IIT Delhi Mentor",
    title: "Academic & Strategy Mentor",
    affiliation: "IIT Delhi",
    image: "/images/mentors/mentor-1.jpg",
    specialization: "Exam Mindset & Backlog Elimination",
    description:
      "Guides students through systematic backlog clearing, balanced revision cycles, and high-yield chapter prioritization for JEE and NEET.",
    focusAreas: [
      "Backlog Triage & Recovery",
      "Daily Routine Discipline",
      "JEE / NEET Strategy",
    ],
  },
  {
    id: "mentor-2",
    name: "IIT Delhi Mentor",
    title: "Academic & Strategy Mentor",
    affiliation: "IIT Delhi",
    image: "/images/mentors/mentor-2.jpg",
    specialization: "Concept Mastery & Problem-Solving Rhythm",
    description:
      "Helps students identify analytical bottlenecks, evaluate mock test accuracy, and strengthen fundamental problem-solving intuition.",
    focusAreas: [
      "Diagnostic Test Review",
      "Accuracy vs Speed Balance",
      "Concept Retention",
    ],
  },
  {
    id: "mentor-3",
    name: "IIT Delhi Mentor",
    title: "Academic & Strategy Mentor",
    affiliation: "IIT Delhi",
    image: "/images/mentors/mentor-3.jpg",
    specialization: "Revision Roadmaps & Test Temperament",
    description:
      "Provides structured study roadmaps, exam-day negative-marking control, and regular motivation to keep students consistent throughout their prep.",
    focusAreas: [
      "Full-Syllabus Roadmaps",
      "Negative Marking Control",
      "Exam-Day Composure",
    ],
  },
];

export interface MentorPhilosophyItem {
  id: string;
  mentorImage: string;
  badge: string;
  title: string;
  principle: string;
  highlightText: string;
  postText: string;
}

export const MENTOR_PHILOSOPHY: MentorPhilosophyItem[] = [
  {
    id: "philosophy-1",
    mentorImage: "/images/mentors/mentor-1.jpg",
    badge: "Backlog Management",
    title: "Prioritization Over Panic",
    principle: "When syllabus backlogs build up, students often freeze or rush through theory without retaining it.",
    highlightText: "Clear the highest-yield chapters first with targeted practice,",
    postText: "rather than trying to cover everything at once and exhausting yourself.",
  },
  {
    id: "philosophy-2",
    mentorImage: "/images/mentors/mentor-2.jpg",
    badge: "Diagnostic Practice",
    title: "Analyze Every Lost Mark",
    principle: "Mock tests are not just for calculating percentiles; they are diagnostic maps of your current prep.",
    highlightText: "Categorizing errors into conceptual gaps vs calculation slips",
    postText: "turns every mock test into an immediate, measurable jump in exam accuracy.",
  },
  {
    id: "philosophy-3",
    mentorImage: "/images/mentors/mentor-3.jpg",
    badge: "Exam Temperament",
    title: "Consistency Over Intensity",
    principle: "Cramming 14 hours for three days and burning out accomplishes far less than sustainable daily focus.",
    highlightText: "Disciplined 6 to 8 hour routines with structured revision",
    postText: "build the psychological confidence needed to stay calm when it matters most.",
  },
];

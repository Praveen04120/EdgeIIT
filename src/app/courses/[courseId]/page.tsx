import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{
    courseId: string;
  }>;
}

export default async function CourseRedirectPage({ params }: PageProps) {
  const { courseId } = await params;
  const normalized = courseId.toLowerCase().replace(/_/g, "-");
  redirect(`/batches/${normalized}`);
}


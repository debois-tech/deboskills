import type { Metadata } from "next";
import { getEnrollments } from "@/components/student/data";
import { Courses, Empty, Title } from "@/components/student/parts";

export const metadata: Metadata = { title: "My courses" };

export default async function CoursesPage() {
  const { courses } = await getEnrollments();
  return (
    <>
      <Title lead="Everything you are enrolled in. Your progress is saved as you finish lessons.">My courses</Title>
      {courses.length ? <Courses items={courses} />
        : <Empty title="No courses yet" body="Enroll in a program and it appears here, with its lessons and your progress." href="/programs" action="Browse programs" />}
    </>
  );
}

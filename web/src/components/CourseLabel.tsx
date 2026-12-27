import type { Course } from '../types/data'

export function courseById(courses: Course[], id: string): Course | undefined {
  return courses.find((c) => c.id === id)
}

export function CourseLabel({ courses, courseId }: { courses: Course[]; courseId: string }) {
  const c = courseById(courses, courseId)
  if (!c) return <span className="font-mono text-xs">{courseId}</span>
  return (
    <span>
      <span className="font-medium">{c.code}</span>
      <span className="text-zinc-500"> — {c.title}</span>
      <span className="text-xs text-zinc-400"> ({c.credits} cr)</span>
    </span>
  )
}
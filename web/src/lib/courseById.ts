import type { Course } from '../types/data'

export function courseById(courses: Course[], id: string): Course | undefined {
  return courses.find((c) => c.id === id)
}
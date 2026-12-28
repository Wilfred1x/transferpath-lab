import type { RequirementGroup } from '../engine/requirementGroups'
import type { Course } from '../types/data'
import { courseById } from './courseById'

export function courseCodesJoined(group: RequirementGroup, courses: Course[]): string {
  const ids = group.one_of ?? group.all_of ?? []
  return ids.map((id) => courseById(courses, id)?.code ?? id).join(' | ')
}
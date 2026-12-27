export type PrereqNode =
  | { kind: 'TRUE' }
  | { kind: 'AND' | 'OR'; children: PrereqNode[] }
  | { kind: 'COURSE'; course_id?: string; course_code?: string; min_grade?: string }
  | { kind: 'PLACEMENT'; test: string }
  | { kind: 'PERMISSION' }
  | { kind: 'COREQUISITE'; course_id: string }
  | { kind: 'MIN_GRADE'; requirement: PrereqNode; min_grade: string }

export type CourseRow = {
  id: string
  code: string
  credits: number
  developmental?: boolean
  prerequisites_ast?: PrereqNode
}

export type StudentContext = {
  completed: Record<string, string>
  placements: Set<string>
}

const GRADE_ORDER = ['F', 'D', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+']

function gradeAtLeast(earned: string, minimum: string): boolean {
  const e = GRADE_ORDER.indexOf(earned.toUpperCase())
  const m = GRADE_ORDER.indexOf(minimum.toUpperCase())
  return e >= 0 && m >= 0 && e >= m
}

function resolveCourseId(node: Extract<PrereqNode, { kind: 'COURSE' }>, index: Record<string, CourseRow>): string | undefined {
  if (node.course_id) return node.course_id
  if (node.course_code) {
    const hit = Object.values(index).find((c) => c.code === node.course_code)
    return hit?.id
  }
  return undefined
}

export function courseSatisfied(node: PrereqNode | undefined, ctx: StudentContext, index: Record<string, CourseRow>): boolean {
  if (!node) return true
  switch (node.kind) {
    case 'TRUE':
      return true
    case 'AND':
      return node.children.every((c) => courseSatisfied(c, ctx, index))
    case 'OR':
      return node.children.length === 0 || node.children.some((c) => courseSatisfied(c, ctx, index))
    case 'COURSE': {
      const cid = resolveCourseId(node, index)
      if (!cid || !ctx.completed[cid]) return false
      if (node.min_grade) return gradeAtLeast(ctx.completed[cid], node.min_grade)
      return true
    }
    case 'PLACEMENT':
      return ctx.placements.has(node.test)
    case 'PERMISSION':
      return false
    case 'COREQUISITE':
      return true
    case 'MIN_GRADE':
      return courseSatisfied(node.requirement, ctx, index)
    default:
      return false
  }
}

export function collectCourseDeps(node: PrereqNode | undefined, index: Record<string, CourseRow>): Set<string> {
  const out = new Set<string>()
  if (!node) return out
  if (node.kind === 'COURSE') {
    const cid = resolveCourseId(node, index)
    if (cid) out.add(cid)
    return out
  }
  if (node.kind === 'AND' || node.kind === 'OR') {
    node.children.forEach((c) => collectCourseDeps(c, index).forEach((d) => out.add(d)))
  }
  return out
}
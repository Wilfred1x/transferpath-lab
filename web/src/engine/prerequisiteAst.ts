import { gradePasses } from './academicProgress'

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
  credits: number | null
  developmental?: boolean
  prerequisites_ast?: PrereqNode
}

export type StudentContext = {
  completed: Record<string, string>
  placements: Set<string>
}

function normCode(code: string): string {
  return code.replace(/-/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase()
}

function resolveCourseId(node: Extract<PrereqNode, { kind: 'COURSE' }>, index: Record<string, CourseRow>): string | undefined {
  if (node.course_id) return node.course_id
  if (node.course_code) {
    const want = normCode(node.course_code)
    const hit = Object.values(index).find((c) => normCode(c.code) === want)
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
      return gradePasses(ctx.completed[cid], node.min_grade)
    }
    case 'PLACEMENT':
      return ctx.placements.has(node.test)
    case 'PERMISSION':
      return false
    case 'COREQUISITE':
      return true
    case 'MIN_GRADE': {
      const req = node.requirement
      const mg = node.min_grade
      if (req.kind === 'COURSE') {
        const cid = resolveCourseId(req, index)
        if (!cid || !ctx.completed[cid]) return false
        return gradePasses(ctx.completed[cid], mg)
      }
      if (mg && (req.kind === 'AND' || req.kind === 'OR')) {
        return courseSatisfied(
          { kind: req.kind, children: req.children.map((ch) => ({ kind: 'MIN_GRADE' as const, requirement: ch, min_grade: mg })) },
          ctx,
          index,
        )
      }
      return courseSatisfied(req, ctx, index)
    }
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
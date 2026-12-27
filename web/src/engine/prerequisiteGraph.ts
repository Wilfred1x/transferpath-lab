import type { Course, PrereqAst } from '../types/data'

export function courseDeps(node: PrereqAst | null | undefined, coursesMap: Record<string, Course>): Set<string> {
  if (!node) return new Set()
  const kind = node.kind
  if (kind === 'COURSE') {
    if (node.course_id) return new Set([node.course_id])
    if (node.course_code) {
      for (const c of Object.values(coursesMap)) {
        if (c.code === node.course_code) return new Set([c.id])
      }
    }
    return new Set()
  }
  if (kind === 'AND' || kind === 'OR') {
    const out = new Set<string>()
    for (const child of node.children ?? []) {
      for (const d of courseDeps(child, coursesMap)) out.add(d)
    }
    return out
  }
  return new Set()
}

export function buildAdjacency(courses: Course[]): Map<string, Set<string>> {
  const coursesMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const adj = new Map<string, Set<string>>()
  for (const c of courses) adj.set(c.id, new Set())
  for (const c of courses) {
    for (const dep of courseDeps(c.prerequisites_ast, coursesMap)) {
      if (coursesMap[dep]) adj.get(c.id)!.add(dep)
    }
  }
  return adj
}

export function detectPrerequisiteCycles(courses: Course[]): string[] {
  const coursesMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const adj = buildAdjacency(courses)
  const errors: string[] = []
  const visited = new Set<string>()
  const stack = new Set<string>()

  function dfs(cid: string): void {
    if (stack.has(cid)) {
      errors.push(`prerequisite cycle detected involving ${cid}`)
      return
    }
    if (visited.has(cid)) return
    visited.add(cid)
    stack.add(cid)
    for (const d of adj.get(cid) ?? []) dfs(d)
    stack.delete(cid)
  }

  for (const cid of Object.keys(coursesMap)) dfs(cid)
  return errors
}

export function topologicalOrder(courses: Course[]): string[] | null {
  const adj = buildAdjacency(courses)
  const ids = courses.map((c) => c.id)
  const inDegree = new Map(ids.map((id) => [id, 0]))
  for (const [cid, deps] of adj) {
    inDegree.set(cid, deps.size)
  }
  const queue = ids.filter((id) => (inDegree.get(id) ?? 0) === 0).sort()
  const order: string[] = []
  while (queue.length) {
    const cid = queue.shift()!
    order.push(cid)
    for (const [other, deps] of adj) {
      if (deps.has(cid)) {
        const next = (inDegree.get(other) ?? 0) - 1
        inDegree.set(other, next)
        if (next === 0) queue.push(other)
      }
    }
    queue.sort()
  }
  return order.length === courses.length ? order : null
}

export interface CytoscapeElement {
  data: { id: string; label?: string; source?: string; target?: string }
  classes?: string
}

export function subjectPrefix(code: string): string {
  const m = code.match(/^([A-Z]{2,4})/)
  return m ? m[1]! : code.slice(0, 3)
}

/** Course ids in seeds plus all prerequisite ancestors in the subgraph. */
export function subgraphWithPrerequisites(courses: Course[], seedIds: Iterable<string>): Course[] {
  const coursesMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const adj = buildAdjacency(courses)
  const include = new Set<string>()
  const stack = [...seedIds]
  while (stack.length) {
    const cid = stack.pop()!
    if (include.has(cid) || !coursesMap[cid]) continue
    include.add(cid)
    for (const dep of adj.get(cid) ?? []) stack.push(dep)
  }
  return courses.filter((c) => include.has(c.id))
}

export type NodeStatusClass = 'status-completed' | 'status-remaining' | 'status-inprogress' | 'status-bottleneck'

export function bottleneckCourseIds(courses: Course[]): Set<string> {
  const adj = buildAdjacency(courses)
  const dependents = new Map<string, number>()
  for (const c of courses) dependents.set(c.id, 0)
  for (const [, deps] of adj) {
    for (const dep of deps) {
      dependents.set(dep, (dependents.get(dep) ?? 0) + 1)
    }
  }
  const out = new Set<string>()
  for (const [id, count] of dependents) {
    if (count >= 2) out.add(id)
  }
  return out
}

export function toCytoscapeElements(
  courses: Course[],
  opts?: {
    highlightIds?: Set<string>
    statusById?: Map<string, NodeStatusClass>
    focusId?: string | null
  },
): CytoscapeElement[] {
  const adj = buildAdjacency(courses)
  const elements: CytoscapeElement[] = []
  for (const c of courses) {
    const classes: string[] = []
    if (opts?.highlightIds?.has(c.id) || opts?.focusId === c.id) classes.push('highlight')
    const st = opts?.statusById?.get(c.id)
    if (st) classes.push(st)
    const title =
      c.title.length > 28 ? `${c.title.slice(0, 26)}…` : c.title
    elements.push({
      data: { id: c.id, label: `${c.code}\n${title}` },
      classes: classes.length ? classes.join(' ') : undefined,
    })
  }
  for (const [cid, deps] of adj) {
    for (const dep of deps) {
      elements.push({
        data: { id: `${dep}->${cid}`, source: dep, target: cid },
      })
    }
  }
  return elements
}
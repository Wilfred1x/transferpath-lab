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

/** Forward: course -> prerequisite courses required before it. */
export function buildReverseAdjacency(courses: Course[]): Map<string, Set<string>> {
  const forward = buildAdjacency(courses)
  const reverse = new Map<string, Set<string>>()
  for (const c of courses) reverse.set(c.id, new Set())
  for (const [cid, deps] of forward) {
    for (const dep of deps) {
      if (!reverse.has(dep)) reverse.set(dep, new Set())
      reverse.get(dep)!.add(cid)
    }
  }
  return reverse
}

/** Seeds plus prerequisite ancestors and/or downstream unlocks (dependents). */
export function subgraphAroundSeeds(
  courses: Course[],
  seedIds: Iterable<string>,
  opts?: { includeUpstream?: boolean; includeDownstream?: boolean },
): Course[] {
  const includeUpstream = opts?.includeUpstream !== false
  const includeDownstream = opts?.includeDownstream !== false
  const coursesMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const forward = buildAdjacency(courses)
  const reverse = buildReverseAdjacency(courses)
  const include = new Set<string>()
  const stack = [...seedIds]
  while (stack.length) {
    const cid = stack.pop()!
    if (!coursesMap[cid] || include.has(cid)) continue
    include.add(cid)
    if (includeUpstream) {
      for (const dep of forward.get(cid) ?? []) stack.push(dep)
    }
    if (includeDownstream) {
      for (const child of reverse.get(cid) ?? []) stack.push(child)
    }
  }
  return courses.filter((c) => include.has(c.id))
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
  const reverse = buildReverseAdjacency(courses)
  const out = new Set<string>()
  for (const [id, children] of reverse) {
    if (children.size >= 2) out.add(id)
  }
  return out
}

/** Courses with no prereqs and no dependents (isolated in prereq graph). */
export function unconnectedCourses(courses: Course[]): Course[] {
  const forward = buildAdjacency(courses)
  const reverse = buildReverseAdjacency(courses)
  return courses.filter((c) => {
    const up = forward.get(c.id)?.size ?? 0
    const down = reverse.get(c.id)?.size ?? 0
    return up === 0 && down === 0
  })
}

export function downstreamCourseIds(courses: Course[], seedId: string): string[] {
  const reverse = buildReverseAdjacency(courses)
  const out: string[] = []
  const stack = [seedId]
  const seen = new Set<string>()
  while (stack.length) {
    const cid = stack.pop()!
    for (const child of reverse.get(cid) ?? []) {
      if (seen.has(child)) continue
      seen.add(child)
      out.push(child)
      stack.push(child)
    }
  }
  return out.sort()
}

/** Longest prerequisite chain ending at target (critical path highlight). */
export function criticalPathToTarget(courses: Course[], targetId: string): string[] {
  const adj = buildAdjacency(courses)
  const memo = new Map<string, number>()
  const prev = new Map<string, string | null>()

  function longestFrom(node: string): number {
    if (memo.has(node)) return memo.get(node)!
    const deps = [...(adj.get(node) ?? [])]
    if (!deps.length) {
      memo.set(node, 0)
      prev.set(node, null)
      return 0
    }
    let best = -1
    let bestDep: string | null = null
    for (const d of deps) {
      const len = longestFrom(d) + 1
      if (len > best) {
        best = len
        bestDep = d
      }
    }
    prev.set(node, bestDep)
    memo.set(node, best)
    return best
  }

  longestFrom(targetId)
  const path: string[] = []
  let cur: string | null = targetId
  while (cur) {
    path.unshift(cur)
    cur = prev.get(cur) ?? null
    if (path.length > 64) break
  }
  return path
}

/** Prerequisite edges only where status is verified (authoritative public source). */
export function buildVerifiedPrerequisiteAdjacency(courses: Course[]): Map<string, Set<string>> {
  const coursesMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const adj = new Map<string, Set<string>>()
  for (const c of courses) adj.set(c.id, new Set())
  for (const c of courses) {
    if (c.prerequisite_status !== 'verified') continue
    for (const dep of courseDeps(c.prerequisites_ast, coursesMap)) {
      if (coursesMap[dep]) adj.get(c.id)!.add(dep)
    }
  }
  return adj
}

export function toCytoscapeElements(
  courses: Course[],
  opts?: {
    highlightIds?: Set<string>
    criticalPathIds?: Set<string>
    statusById?: Map<string, NodeStatusClass>
    focusId?: string | null
    authoritativeEdgesOnly?: boolean
  },
): CytoscapeElement[] {
  const adj = opts?.authoritativeEdgesOnly ? buildVerifiedPrerequisiteAdjacency(courses) : buildAdjacency(courses)
  const elements: CytoscapeElement[] = []
  for (const c of courses) {
    const classes: string[] = []
    if (opts?.highlightIds?.has(c.id) || opts?.focusId === c.id) classes.push('highlight')
    if (opts?.criticalPathIds?.has(c.id)) classes.push('critical-path')
    const st = opts?.statusById?.get(c.id)
    if (st) classes.push(st)
    const title =
      c.title.length > 24 ? `${c.title.slice(0, 22)}…` : c.title
    const statusTag =
      c.prerequisite_status === 'verified_none'
        ? '✓ none'
        : c.prerequisite_status === 'verified'
          ? '✓ prereq'
          : '?'
    elements.push({
      data: { id: c.id, label: `${c.code}\n${title}\n${statusTag}` },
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
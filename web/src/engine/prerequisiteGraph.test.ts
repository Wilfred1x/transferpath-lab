import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { Course } from '../types/data'
import { buildReverseAdjacency, downstreamCourseIds } from './prerequisiteGraph'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../public/data/course_catalogs/bhcc.json')
const courses = (JSON.parse(readFileSync(root, 'utf8')) as { courses: Course[] }).courses

function idForCode(code: string): string {
  const c = courses.find((x) => x.code === code)
  if (!c) throw new Error(`missing ${code}`)
  return c.id
}

describe('prerequisite reverse adjacency (bhcc.json)', () => {
  it('MAT 281 unlocks MAT 282 downstream', () => {
    const mat281 = idForCode('MAT 281')
    const downstream = downstreamCourseIds(courses, mat281)
    expect(downstream).toContain(idForCode('MAT 282'))
  })

  it('BIO 195 unlocks BIO 196', () => {
    const bio195 = idForCode('BIO 195')
    expect(downstreamCourseIds(courses, bio195)).toContain(idForCode('BIO 196'))
  })

  it('CHM 201 unlocks CHM 202', () => {
    const chm201 = idForCode('CHM 201')
    expect(downstreamCourseIds(courses, chm201)).toContain(idForCode('CHM 202'))
  })

  it('reverse map lists dependents of MAT 281', () => {
    const reverse = buildReverseAdjacency(courses)
    const mat281 = idForCode('MAT 281')
    expect(reverse.get(mat281)?.has(idForCode('MAT 282'))).toBe(true)
  })
})
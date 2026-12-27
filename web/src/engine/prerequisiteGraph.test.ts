import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { detectPrerequisiteCycles, topologicalOrder } from './prerequisiteGraph'
import type { Course } from '../types/data'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const catalogPath = join(dirname(fileURLToPath(import.meta.url)), '../../public/data/course_catalogs/bhcc.json')
const pythonCatalogPath = join(repoRoot, 'data/course_catalogs/bhcc.json')

function loadCourses(): Course[] {
  const raw = JSON.parse(readFileSync(catalogPath, 'utf-8')) as { courses: Course[] }
  return raw.courses
}

describe('prerequisiteGraph parity smoke', () => {
  it('matches Python cycle detection on BHCC catalog', () => {
    const courses = loadCourses()
    const tsErrors = detectPrerequisiteCycles(courses)
    const pyOut = execSync(
      `python3 -c "import json; from engine.prerequisite_graph import detect_prerequisite_cycles; ` +
        `c=json.load(open('${pythonCatalogPath}')); print(len(detect_prerequisite_cycles(c)))"`,
      { cwd: repoRoot, encoding: 'utf-8' },
    ).trim()
    expect(tsErrors.length).toBe(Number(pyOut))
    expect(tsErrors).toEqual([])
  })

  it('produces a full topological order when acyclic', () => {
    const courses = loadCourses()
    const order = topologicalOrder(courses)
    expect(order).not.toBeNull()
    expect(order!.length).toBe(courses.length)
  })
})
import type { AcademicProfile } from '../types/data'

/** Fictional demo profiles — synthetic scenarios only; not real students. */
export const SYNTHETIC_DEMO_PROFILES: AcademicProfile[] = [
  {
    id: 'synthetic-econ-starter',
    label: 'Synthetic — Economics pathway starter',
    synthetic: true,
    name: 'Alex Chen (fictional)',
    completedCourseIds: ['bhcc:ECO201', 'bhcc:ECO202', 'bhcc:MAT197'],
    grades: { 'bhcc:ECO201': 'A', 'bhcc:ECO202': 'B+', 'bhcc:MAT197': 'A-' },
    pathwayId: 'map-bhcc-economics-liberal-arts-umass-amherst',
    destinationInstitutionId: 'umass-amherst',
    notes: 'Synthetic profile for UI demonstration only.',
  },
  {
    id: 'synthetic-math-progress',
    label: 'Synthetic — Mathematics concentration (partial map)',
    synthetic: true,
    name: 'Jordan Lee (fictional)',
    completedCourseIds: ['bhcc:MAT281', 'bhcc:MAT282', 'bhcc:PHY251'],
    grades: { 'bhcc:MAT281': 'B', 'bhcc:MAT282': 'B', 'bhcc:PHY251': 'A' },
    pathwayId: 'map-bhcc-math-concentration-umb',
    destinationInstitutionId: 'umb',
    notes: 'Synthetic profile for UI demonstration only.',
  },
  {
    id: 'synthetic-biology-lab',
    label: 'Synthetic — Biology sequence in progress',
    synthetic: true,
    name: 'Sam Rivera (fictional)',
    completedCourseIds: ['bhcc:BIO195', 'bhcc:CHM201'],
    grades: { 'bhcc:BIO195': 'A-', 'bhcc:CHM201': 'B+' },
    pathwayId: 'map-bhcc-biology-liberal-arts-umb',
    destinationInstitutionId: 'umb',
    notes: 'Synthetic biology demo aligned with documented UMass Boston liberal arts map.',
  },
]
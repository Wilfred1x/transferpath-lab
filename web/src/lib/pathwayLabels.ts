import { PATHWAY_EQ_ALIAS } from '../engine/degreeAudit'
import type { Institution, Pathway } from '../types/data'
import { formatPathwayHeadline } from './formatLabels'

const EQ_FRIENDLY: Record<string, string> = {
  'pathway-econ-umass': 'Economics → UMass Amherst',
  'pathway-econ-umb': 'Economics → UMass Boston',
  'pathway-econ-uml': 'Economics → UMass Lowell',
  'pathway-econ-umassd': 'Economics → UMass Dartmouth',
  'pathway-math-umb': 'Mathematics → UMass Boston',
  'pathway-business-umb': 'Business → UMass Boston',
  'pathway-biology-umb': 'Biology → UMass Boston',
  'pathway-chemistry-umb': 'Chemistry → UMass Boston',
  'pathway-communications-umb': 'Communications → UMass Boston',
}

/** Display label for equivalency `pathway_id` rows (never raw slug when a map exists). */
export function equivalencyPathwayLabel(
  pathwayEqId: string,
  pathways: Pathway[],
  institutions?: Institution[],
): string {
  const mapId = Object.entries(PATHWAY_EQ_ALIAS).find(([, eq]) => eq === pathwayEqId)?.[0]
  const pw = mapId ? pathways.find((p) => p.id === mapId) : undefined
  if (pw) return formatPathwayHeadline(pw, institutions)
  return EQ_FRIENDLY[pathwayEqId] ?? pathwayEqId.replace(/^pathway-/, '').replace(/-/g, ' ')
}
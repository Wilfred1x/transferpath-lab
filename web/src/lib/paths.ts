const base = import.meta.env.BASE_URL

export function dataUrl(relative: string): string {
  const clean = relative.replace(/^\//, '')
  return `${base}${clean}`
}

export function pubUrl(relative: string): string {
  const clean = relative.replace(/^\//, '')
  return `${base}publications/${clean}`
}

export const DATA_PATHS = {
  institutions: 'data/institutions/institutions.json',
  sourceRegistry: 'data/institutions/source_registry.json',
  bhccCatalog: 'data/course_catalogs/bhcc.json',
  equivalencies: 'data/equivalencies/mass_transfer.json',
  pathways: 'data/degree_requirements/pathways.json',
  pathwayRequirements: 'data/degree_requirements/pathway_requirements.json',
} as const
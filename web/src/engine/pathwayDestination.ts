import type { Institution, Pathway } from '../types/data'

export function pathwayDestinationId(pathways: Pathway[], pathwayDocumentId: string | null): string | null {
  if (!pathwayDocumentId) return null
  return pathways.find((p) => p.id === pathwayDocumentId)?.destination_institution_id ?? null
}

export function destinationPathwayCompatible(input: {
  destinationInstitutionId: string | null | undefined
  pathwayDocumentId: string | null
  pathways: Pathway[]
}): {
  compatible: boolean
  reason: string | null
  pathwayDestinationInstitutionId: string | null
} {
  const pmapDest = pathwayDestinationId(input.pathways, input.pathwayDocumentId)
  if (!input.pathwayDocumentId || !pmapDest) {
    return { compatible: true, reason: null, pathwayDestinationInstitutionId: pmapDest }
  }
  if (!input.destinationInstitutionId) {
    return {
      compatible: true,
      reason: 'destination_not_selected',
      pathwayDestinationInstitutionId: pmapDest,
    }
  }
  if (input.destinationInstitutionId === pmapDest) {
    return { compatible: true, reason: null, pathwayDestinationInstitutionId: pmapDest }
  }
  return {
    compatible: false,
    reason: 'destination_pathway_mismatch',
    pathwayDestinationInstitutionId: pmapDest,
  }
}

export function suppressMassTransferEquivalencies(input: {
  destinationInstitutionId: string | null | undefined
  institution: Institution | null | undefined
  compatibility: { compatible: boolean }
}): boolean {
  if (!input.compatibility.compatible) return true
  if (input.institution && !input.institution.masstransfer_participant) return true
  if (input.destinationInstitutionId === 'mit') return true
  return false
}
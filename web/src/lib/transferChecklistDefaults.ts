/** Institution-specific transfer checklist items (browser-local tracker). */

export function transferChecklistForDestination(destinationInstitutionId: string | null | undefined): string[] {
  const common = [
    'Confirm destination admissions deadline',
    'Request official BHCC transcript',
    'Schedule department review for any departmental_review_required courses',
    'Submit degree audit questions to BHCC advising',
  ]
  if (!destinationInstitutionId || destinationInstitutionId === 'bhcc') {
    return [...common, 'Review BHCC associate degree residency requirements with advising']
  }
  if (destinationInstitutionId.startsWith('umass') || destinationInstitutionId === 'umb') {
    return [
      ...common,
      'Verify MassTransfer GPA rule on transferadvisor.org',
      'Review ONE_OF arts / humanities choices on your pathway sheet',
      'Confirm MassTransfer block eligibility with destination admissions',
    ]
  }
  return [
    ...common,
    'Request course-by-course evaluation from destination admissions',
    'Do not assume MassTransfer block rules apply to this institution',
    'Gather syllabi for any courses you expect to transfer for credit',
  ]
}
export function conditionalFeasibilityNote(unverifiedCount: number): string {
  if (unverifiedCount <= 0) return ''
  return `${unverifiedCount} scheduled course(s) still require official BHCC catalog prerequisite confirmation before registering.`
}
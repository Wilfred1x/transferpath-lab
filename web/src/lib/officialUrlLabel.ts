/** Human-readable link text for institution official URLs (no new data). */
export function officialUrlLabel(url: string, institutionName?: string): string {
  const short = institutionName?.replace('University of Massachusetts ', 'UMass ') ?? 'Institution'
  try {
    const u = new URL(url)
    const path = u.pathname.toLowerCase()
    const host = u.hostname.toLowerCase()
    if (host.includes('mass.edu') && path.includes('masstransfer')) {
      if (path.includes('a2b')) return 'MassTransfer A2B pathway'
      if (path.includes('equiv')) return 'MassTransfer equivalency database'
      return 'MassTransfer program page'
    }
    if (host.includes('mass.edu')) return 'Massachusetts DHE resource'
    if (host.includes('bhcc')) {
      if (path.includes('tuition')) return 'BHCC tuition & fees'
      if (path.includes('transfer')) return 'BHCC transfer services'
      return 'BHCC official catalog'
    }
    if (host.includes('umass') || host.includes('massachusetts.edu')) {
      if (path.includes('transfer')) return `${short} transfer admissions`
      if (path.includes('tuition') || path.includes('bursar')) return `${short} tuition & fees`
      return `${short} official page`
    }
    if (path.includes('transfer')) return `${short} transfer information`
    if (path.includes('tuition')) return `${short} tuition information`
    const segment = u.pathname.split('/').filter(Boolean).pop()
    if (segment) return `${short}: ${segment.replace(/[-_]/g, ' ')}`
  } catch {
    /* invalid url */
  }
  return `${short} official source`
}
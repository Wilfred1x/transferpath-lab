export const UNKNOWN_TUITION_LABEL = 'Unknown / Verify'

export function formatUsdOrUnknown(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return UNKNOWN_TUITION_LABEL
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
}

/** User-entered planning assumptions (terms, credits, years). */
export function parsePositiveInput(raw: number, fallback: number): number {
  if (!Number.isFinite(raw) || raw < 0) return fallback
  return raw
}

export function rejectNegativeOrReturn(raw: number): number | null {
  if (!Number.isFinite(raw) || raw < 0) return null
  return raw
}
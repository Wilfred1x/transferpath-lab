const KEY = 'transferpath-lab-transfer-checklist-v1'

export type TransferChecklistState = Record<string, boolean>

export function loadTransferChecklist(profileId: string): TransferChecklistState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const all = JSON.parse(raw) as Record<string, TransferChecklistState>
    return all[profileId] ?? {}
  } catch {
    return {}
  }
}

export function saveTransferChecklist(profileId: string, state: TransferChecklistState): void {
  try {
    const raw = localStorage.getItem(KEY)
    const all = raw ? (JSON.parse(raw) as Record<string, TransferChecklistState>) : {}
    all[profileId] = state
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // ignore quota errors
  }
}
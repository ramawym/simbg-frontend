const statusTones: Partial<Record<string, string>> = {
  Layak: 'success',
  Tersedia: 'success',
  Disetujui: 'success',
  Review: 'info',
  'Perlu Revisi': 'warning',
  'Tidak Layak': 'danger',
  Ditolak: 'danger',
}

export function statusTone(status: string) {
  return statusTones[status] ?? 'neutral'
}

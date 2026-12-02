export type NormalizedClaimStatus = 'DIAJUKAN' | 'DIVERIFIKASI' | 'DISETUJUI' | 'DITOLAK' | 'DIBATALKAN'

export function formatRupiah(value?: number | null): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value ?? 0)
}

export function formatDate(value?: string | null): string {
  if (!value) return '-'
  const datePart = value.split('T')[0]
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(datePart)
    ? new Date(`${datePart}T00:00:00`)
    : new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '-'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return ''
  return value.split('T')[0] || ''
}

export function normalizeClaimStatus(status?: string | number | null): NormalizedClaimStatus {
  const raw = String(status ?? '').trim().toUpperCase()
  if (raw === '1' || raw === 'DRAFT' || raw === 'DIAJUKAN') return 'DIAJUKAN'
  if (raw === '2' || raw === 'DIVERIFIKASI') return 'DIVERIFIKASI'
  if (raw === '3' || raw === 'DISETUJUI') return 'DISETUJUI'
  if (raw === '4' || raw === 'DITOLAK') return 'DITOLAK'
  if (raw === '5' || raw === 'DIBATALKAN') return 'DIBATALKAN'
  return 'DIAJUKAN'
}

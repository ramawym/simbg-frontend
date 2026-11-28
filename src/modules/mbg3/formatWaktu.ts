const waktuWib = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
})

export function formatWaktu(value?: string | null) {
  if (!value) return '—'
  const waktu = new Date(value)
  return Number.isNaN(waktu.getTime()) ? '—' : `${waktuWib.format(waktu)} WIB`
}

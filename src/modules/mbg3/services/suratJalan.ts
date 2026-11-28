import { jsPDF } from 'jspdf'

type Fields = ReadonlyArray<readonly [string, unknown]>

const MARGIN = 42
const X_NILAI = 182
const UKURAN_ISI = 11
const TINGGI_BARIS = 15

export function buatSuratJalan(id: string, fields: Fields): Blob {
  const doc = new jsPDF({ format: 'a4', unit: 'pt', putOnlyUsedFonts: true })
  const lebar = doc.internal.pageSize.getWidth()
  const bawah = doc.internal.pageSize.getHeight() - MARGIN
  let y = MARGIN
  doc.setProperties({ title: 'Surat Jalan ' + id })

  function tulisHeader() {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.text('Surat Jalan Distribusi Porsi', MARGIN, MARGIN)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(UKURAN_ISI)
    doc.text(id, MARGIN, MARGIN + 23)
    doc.setLineWidth(0.6)
    doc.line(MARGIN, MARGIN + 35, lebar - MARGIN, MARGIN + 35)
    y = MARGIN + 55
  }

  function halamanBaru() {
    doc.addPage()
    tulisHeader()
  }

  tulisHeader()
  for (const [label, nilai] of fields) {
    const isi = String(nilai ?? '').trim() || '-'
    const baris: string[] = doc.splitTextToSize(isi, lebar - MARGIN - X_NILAI)
    for (const [index, nilaiBaris] of baris.entries()) {
      if (y > bawah) halamanBaru()
      if (index === 0) {
        doc.setFont('helvetica', 'bold')
        doc.text(label, MARGIN, y)
        doc.setFont('helvetica', 'normal')
      }
      doc.text(nilaiBaris, X_NILAI, y)
      y += TINGGI_BARIS
    }
    y += 7
  }

  if (y + 90 > bawah) halamanBaru()
  y += 16
  doc.setFont('helvetica', 'bold')
  doc.text('Petugas SPPG', 76, y)
  doc.text('Penerima Sekolah', 355, y)
  doc.line(76, y + 66, 230, y + 66)
  doc.line(355, y + 66, 509, y + 66)

  return doc.output('blob')
}

export function unduhSuratJalan(id: string, fields: Fields) {
  const url = URL.createObjectURL(buatSuratJalan(id, fields))
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = 'SuratJalan-' + id + '.pdf'
  tautan.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

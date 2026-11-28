export interface DataTableApi {
  clear(): DataTableApi
  rows: { add(rows: HTMLTableRowElement[]): DataTableApi }
  draw(resetPaging?: boolean): DataTableApi
  destroy(): void
  on(event: 'draw', callback: () => void): void
  page: { info(): { start: number } }
  column(index: number, options: { page: 'current' }): { nodes(): { toArray(): HTMLTableCellElement[] } }
}

type Search = (settings: { nTable: HTMLTableElement }, cells: string[]) => boolean
interface DataTables {
  new (table: HTMLTableElement, options: Record<string, unknown>): DataTableApi
  ext: { search: Search[] }
}

type DataTablesWindow = Window & {
  DataTable?: DataTables
  jQuery?: { noConflict(removeAll?: boolean): void }
}

const base = 'https://cdn.datatables.net/v/dt/dt-2.2.2'
let pending: Promise<DataTables | undefined> | undefined

function script(url: string, integrity: string) {
  return new Promise<void>((resolve, reject) => {
    const element = document.createElement('script')
    element.src = url
    element.integrity = integrity
    element.crossOrigin = 'anonymous'
    element.referrerPolicy = 'no-referrer'
    element.onload = () => resolve()
    element.onerror = () => {
      element.remove()
      reject(new Error('Gagal memuat DataTables'))
    }
    document.head.append(element)
  })
}

async function load() {
  const browser = window as DataTablesWindow
  const previousDataTable = browser.DataTable
  const previousJQuery = browser.jQuery
  try {
    await script('https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js',
      'sha512-v2CJ7UaYy4JwqLDIrZUI/4hqeoQieOmAZNXBeQyjo21dadnwR+8ZaIJVT8EE2iyI61OV8e6M8PP2/4hpQINQ/g==')
    await script(base + '/datatables.min.js',
      'sha384-2Ul6oqy3mEjM7dBJzKOck1Qb/mzlO+k/0BQv3D3C7u+Ri9+7OBINGa24AeOv5rgu')
    const dataTables = browser.DataTable
    if (!dataTables || dataTables === previousDataTable) return
    const style = document.createElement('link')
    style.rel = 'stylesheet'
    style.href = base + '/datatables.min.css'
    style.integrity = 'sha384-2vMryTPZxTZDZ3GnMBDVQV8OtmoutdrfJxnDTg0bVam9mZhi7Zr3J1+lkVFRr71f'
    style.crossOrigin = 'anonymous'
    document.head.append(style)
    return dataTables
  } catch {
    return undefined
  } finally {
    if (browser.jQuery !== previousJQuery) browser.jQuery?.noConflict(true)
    if (previousDataTable) browser.DataTable = previousDataTable
    else delete browser.DataTable
  }
}

export function muatDataTables() {
  pending ??= load().then((result) => {
    if (!result) pending = undefined
    return result
  })
  return pending
}

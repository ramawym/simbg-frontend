import type { Kind } from '../types'

const routes: Record<Kind, string> = {
  'bahan-baku': '/mbg1/bahan-baku',
  resep: '/mbg1/resep',
  menu: '/mbg1/menu-siklus',
}

export function halamanEntitas(kind: Kind) {
  return routes[kind]
}

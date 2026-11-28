export const iconNames = [
  'i-lucide-arrow-right',
  'i-lucide-chevron-down',
  'i-lucide-circle-user-round',
  'i-lucide-clipboard-list',
  'i-lucide-cooking-pot',
  'i-lucide-layout-dashboard',
  'i-lucide-package',
  'i-lucide-panel-left-open',
  'i-lucide-receipt-text',
  'i-lucide-school',
  'i-lucide-search',
  'i-lucide-truck',
  'i-lucide-utensils',
  'i-lucide-x',
] as const

export type IconName = (typeof iconNames)[number]

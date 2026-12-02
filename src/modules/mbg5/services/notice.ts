import { ref } from 'vue'

export interface PemberitahuanMbg5 {
  teks: string
  tone: 'success' | 'danger' | 'info'
}

export const pemberitahuanMbg5 = ref<PemberitahuanMbg5>()
let timer: ReturnType<typeof setTimeout> | undefined

function tampilkan(teks: string, tone: PemberitahuanMbg5['tone']) {
  pemberitahuanMbg5.value = { teks, tone }
  clearTimeout(timer)
  timer = setTimeout(() => {
    pemberitahuanMbg5.value = undefined
  }, 5000)
}

export const toast = {
  success(teks: string) {
    tampilkan(teks, 'success')
  },
  error(teks: string) {
    tampilkan(teks, 'danger')
  },
  info(teks: string) {
    tampilkan(teks, 'info')
  },
}

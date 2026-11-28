import { onScopeDispose, watch, type Ref } from 'vue'

export function useAutoDismiss(...messages: Ref<string>[]) {
  const timers = new Map<Ref<string>, ReturnType<typeof setTimeout>>()

  for (const message of messages) {
    watch(
      message,
      (value) => {
        const previous = timers.get(message)
        if (previous) clearTimeout(previous)
        timers.delete(message)

        if (value) {
          timers.set(
            message,
            setTimeout(() => {
              message.value = ''
              timers.delete(message)
            }, 5000),
          )
        }
      },
      { flush: 'sync' },
    )
  }

  onScopeDispose(() => {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
  })
}

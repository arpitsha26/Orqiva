// Minimal pub/sub toast store; <Toaster/> subscribes and renders.
let listeners = []
let nextId = 1

export const toast = (message, type = "info", duration = 3200) => {
  const item = { id: nextId++, message, type }
  listeners.forEach(fn => fn({ action: "add", item, duration }))
  return item.id
}

toast.success = (message, duration) => toast(message, "success", duration)
toast.error = (message, duration) => toast(message, "error", duration ?? 5000)
toast.info = (message, duration) => toast(message, "info", duration)

export const subscribeToasts = (fn) => {
  listeners.push(fn)
  return () => {
    listeners = listeners.filter(l => l !== fn)
  }
}

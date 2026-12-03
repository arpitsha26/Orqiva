import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { AlertTriangle } from 'lucide-react'

// Brutalist confirmation modal. Enter confirms, Escape cancels.
function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger = false, busy = false, onConfirm, onCancel }) {
  const confirmRef = useRef(null)

  useEffect(() => {
    if (!open) return
    confirmRef.current?.focus()
    const onKey = (e) => {
      if (e.key === "Escape") onCancel?.()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={busy ? undefined : onCancel}
            className="absolute inset-0 bg-ink/50"
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-[400px] border-2 border-ink bg-panel shadow-brut-lg"
          >
            <div className={`flex items-center gap-2 border-b-2 border-ink px-4 py-2.5 ${danger ? "bg-danger" : "bg-accent"}`}>
              <AlertTriangle size={15} />
              <span className="label font-bold">{danger ? "Destructive action" : "Confirm"}</span>
            </div>
            <div className="p-5">
              <h2 id="confirm-title" className="text-xl font-bold tracking-tight">{title}</h2>
              {message && <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>}
              <div className="mt-6 flex justify-end gap-3">
                <button className="btn px-4 py-2 text-sm" onClick={onCancel} disabled={busy}>
                  Cancel
                </button>
                <button
                  ref={confirmRef}
                  className={`btn px-4 py-2 text-sm ${danger ? "btn-danger" : "btn-accent"}`}
                  onClick={onConfirm}
                  disabled={busy}
                >
                  {busy ? "Working…" : confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default ConfirmDialog

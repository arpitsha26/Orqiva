import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { subscribeToasts } from '../../lib/toast'

const STYLES = {
  success: { icon: CircleCheck, bar: "bg-lime" },
  error: { icon: CircleAlert, bar: "bg-danger" },
  info: { icon: Info, bar: "bg-accent" },
}

function Toaster() {
  const [items, setItems] = useState([])

  useEffect(() => {
    const timers = new Set()
    const unsubscribe = subscribeToasts(({ item, duration }) => {
      setItems(prev => [...prev.slice(-3), item])
      const timer = setTimeout(() => {
        setItems(prev => prev.filter(t => t.id !== item.id))
        timers.delete(timer)
      }, duration)
      timers.add(timer)
    })
    return () => {
      unsubscribe()
      timers.forEach(clearTimeout)
    }
  }, [])

  const dismiss = (id) => setItems(prev => prev.filter(t => t.id !== id))

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-[80] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-5 sm:top-5 sm:translate-x-0" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map(item => {
          const style = STYLES[item.type] || STYLES.info
          const Icon = style.icon
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
              transition={{ duration: 0.18 }}
              role={item.type === "error" ? "alert" : "status"}
              className="pointer-events-auto flex items-stretch border-2 border-ink bg-panel shadow-brut"
            >
              <div className={`w-2 shrink-0 border-r-2 border-ink ${style.bar}`} />
              <div className="flex flex-1 items-start gap-2.5 px-3 py-2.5">
                <Icon size={16} className="mt-0.5 shrink-0" />
                <p className="flex-1 text-[13px] font-medium leading-snug">{item.message}</p>
                <button onClick={() => dismiss(item.id)} className="shrink-0 opacity-60 hover:opacity-100" aria-label="Dismiss">
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

export default Toaster

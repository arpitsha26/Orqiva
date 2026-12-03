import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { getAgent } from '../lib/agents'
import Logo from './ui/Logo'

const THINKING_LABELS = ["Thinking", "Routing", "Reasoning", "Generating"]
const BLOCK_COLORS = ["bg-accent", "bg-pink", "bg-sky", "bg-lime"]

function LoadingAnimation({ agent }) {
    const [labelIndex, setLabelIndex] = useState(0)
    const agentInfo = agent && agent !== "auto" ? getAgent(agent) : null

    useEffect(() => {
        const interval = setInterval(() => {
            setLabelIndex((prev) => (prev + 1) % THINKING_LABELS.length)
        }, 1600)
        return () => clearInterval(interval)
    }, [])

    const label = THINKING_LABELS[labelIndex]

    return (
        <div className='flex gap-3' role="status" aria-live="polite">
            <Logo size={30} className='mt-0.5 hidden sm:flex' />
            <div>
                <div className='mb-2 flex items-center gap-2'>
                    <span className='text-[13px] font-bold'>Orqiva</span>
                    {agentInfo && (
                        <span className={`label border-[1.5px] border-ink px-1.5 py-px text-[9.5px] ${agentInfo.color}`}>{agentInfo.label}</span>
                    )}
                </div>
                <div className='inline-flex items-center gap-3 border-2 border-ink bg-panel px-3 py-2 shadow-brut-xs'>
                    <div className='flex items-end gap-1' aria-hidden="true">
                        {BLOCK_COLORS.map((color, i) => (
                            <motion.span
                                key={i}
                                className={`block w-2 border-[1.5px] border-ink ${color}`}
                                animate={{ height: [6, 16, 6] }}
                                transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }}
                            />
                        ))}
                    </div>
                    <div className='relative h-5 w-[92px] overflow-hidden'>
                        <AnimatePresence mode='wait'>
                            <motion.span
                                key={label}
                                className="label absolute inset-0 flex items-center text-[11px] font-bold"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                            >
                                {label}<span className='animate-blink'>_</span>
                            </motion.span>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default LoadingAnimation

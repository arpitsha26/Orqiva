import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { Check, Coins, Crown, Receipt, X, Zap } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { createOrder } from '../features/createOrder'
import { verifyPayment } from '../features/verifyPayment'
import { getPaymentHistory } from '../features/getPaymentHistory'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'
import { setBillingOpen } from '../redux/uiSlice'
import { formatDate } from '../lib/helpers'
import { toast } from '../lib/toast'
import { getErrorMessage } from '../../utils/axios'

// Mirrors backend/services/billing/config/Plans.js
const PLANS = [
    { id: "starter", name: "Starter", price: 199, credits: 500, color: "bg-sky", perks: ["500 credits / 30 days", "All agents", "PDF & PPT exports"] },
    { id: "pro", name: "Pro", price: 499, credits: 1000, color: "bg-accent", perks: ["1000 credits / 30 days", "All agents", "Best value per credit"], featured: true },
]

const COSTS = [
    ["Chat", 1], ["Search", 6], ["Coding", 10], ["PDF / PPT", 10], ["Vision", 10],
]

const STATUS_STYLES = {
    paid: "bg-lime",
    created: "bg-cream",
    failed: "bg-danger",
}

function BillingDrawer() {
    const dispatch = useDispatch()
    const { userData } = useSelector(state => state.user)
    const { billingOpen: open } = useSelector(state => state.ui)
    const [pendingPlan, setPendingPlan] = useState(null)
    const [history, setHistory] = useState([])
    const [historyLoaded, setHistoryLoaded] = useState(false)

    const onClose = useCallback(() => dispatch(setBillingOpen(false)), [dispatch])

    const loadHistory = useCallback(() =>
        getPaymentHistory().then((data) => {
            setHistory(data.filter(p => p.status === "paid"))
            setHistoryLoaded(true)
        }), [])

    useEffect(() => {
        if (!open) return
        getPaymentHistory().then((data) => {
            setHistory(data.filter(p => p.status === "paid"))
            setHistoryLoaded(true)
        })
        const onKey = (e) => e.key === "Escape" && onClose()
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open, onClose])

    const refreshUser = async () => {
        const fresh = await getCurrentUser()
        if (fresh) dispatch(setUserdata({ ...userData, ...fresh }))
    }

    const handleUpgrade = async (plan) => {
        if (!window.Razorpay) {
            toast.error("Payment checkout failed to load. Check your connection and retry.")
            return
        }
        setPendingPlan(plan)
        try {
            const data = await createOrder(plan)
            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: data?.order?.amount,
                currency: data?.order?.currency,
                name: "Orqiva",
                description: `${data?.plan?.name} Plan`,
                order_id: data?.order?.id,
                prefill: { name: userData?.name, email: userData?.email },
                handler: async (response) => {
                    try {
                        await verifyPayment(response)
                        await refreshUser()
                        await loadHistory()
                        toast.success(`You're on ${data?.plan?.name}! ${data?.plan?.credits} credits added.`)
                    } catch (error) {
                        toast.error(getErrorMessage(error, "Payment verification failed. Contact support if you were charged."))
                    } finally {
                        setPendingPlan(null)
                    }
                },
                modal: {
                    ondismiss: () => setPendingPlan(null)
                },
                theme: {
                    color: "#171717"
                }
            }

            const razorpay = new window.Razorpay(options)
            razorpay.on?.("payment.failed", (res) => {
                toast.error(res?.error?.description || "Payment failed.")
                setPendingPlan(null)
            })
            razorpay.open()
        } catch (error) {
            console.log(error)
            toast.error(getErrorMessage(error, "Couldn't start checkout."))
            setPendingPlan(null)
        }
    }

    const credits = userData?.credits ?? 0
    const totalCredits = Math.max(userData?.totalCredits || 100, credits, 1)
    const pct = Math.min(100, Math.round((credits / totalCredits) * 100))
    const currentPlan = userData?.plan || "free"
    const expires = userData?.planExpiresAt ? formatDate(userData.planExpiresAt) : null

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        onClick={onClose}
                        className="fixed inset-0 z-40 bg-ink/50"
                    />
                    <motion.aside
                        role="dialog"
                        aria-modal="true"
                        aria-label="Billing"
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: .22, ease: "easeOut" }}
                        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col border-l-2 border-ink bg-paper shadow-[-8px_0_0_0_#171717]"
                    >
                        <div className='flex h-16 shrink-0 items-center justify-between border-b-2 border-ink px-5'>
                            <div>
                                <p className='text-[18px] font-bold leading-none'>Billing</p>
                                <p className='label mt-1 text-[9.5px] text-muted'>Plans & credits</p>
                            </div>
                            <button onClick={onClose} className="icon-btn" aria-label="Close billing">
                                <X size={18} />
                            </button>
                        </div>

                        <div className='flex-1 space-y-6 overflow-y-auto p-5'>
                            {/* Current plan */}
                            <section className='card p-4'>
                                <div className='flex items-start justify-between'>
                                    <div>
                                        <p className='label text-muted'>Current plan</p>
                                        <h3 className='mt-1 text-[26px] font-bold capitalize leading-none'>{currentPlan}</h3>
                                        {expires && currentPlan !== "free" && <p className='mt-1.5 font-mono text-[11px] text-muted'>Renews / expires {expires}</p>}
                                    </div>
                                    <span className='flex h-10 w-10 items-center justify-center border-2 border-ink bg-accent'>
                                        <Crown size={18} />
                                    </span>
                                </div>

                                <div className='mt-5'>
                                    <div className='mb-1.5 flex justify-between'>
                                        <span className='label flex items-center gap-1'><Coins size={11} /> Credits</span>
                                        <span className='font-mono text-[12px] font-medium'>{credits} / {totalCredits}</span>
                                    </div>
                                    <div className='h-4 border-2 border-ink bg-panel'>
                                        <div className={`h-full border-r-2 border-ink transition-all duration-500 ${pct <= 15 ? "bg-danger" : "bg-accent"}`} style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            </section>

                            {/* Plans */}
                            <section>
                                <h4 className='label mb-3'>Upgrade</h4>
                                <div className='space-y-4'>
                                    {PLANS.map(plan => {
                                        const isCurrent = currentPlan === plan.id
                                        return (
                                            <div key={plan.id} className={`relative border-2 border-ink bg-panel p-4 ${plan.featured ? "shadow-brut" : "shadow-brut-sm"}`}>
                                                {plan.featured && (
                                                    <span className='label absolute -top-3 right-3 border-2 border-ink bg-pink px-1.5 py-0.5 text-[9.5px] font-bold'>Best value</span>
                                                )}
                                                <div className='flex items-end justify-between'>
                                                    <div>
                                                        <span className={`label border-[1.5px] border-ink px-1.5 py-0.5 text-[9.5px] font-bold ${plan.color}`}>{plan.name}</span>
                                                        <p className='mt-2 text-[30px] font-bold leading-none tracking-tight'>
                                                            ₹{plan.price}<span className='text-[13px] font-medium text-muted'> / 30 days</span>
                                                        </p>
                                                    </div>
                                                    <p className='font-mono text-[12px] font-medium'>{plan.credits} cr</p>
                                                </div>
                                                <ul className='mt-3 space-y-1'>
                                                    {plan.perks.map(perk => (
                                                        <li key={perk} className='flex items-center gap-2 text-[13px]'><Check size={13} strokeWidth={3} /> {perk}</li>
                                                    ))}
                                                </ul>
                                                <button
                                                    className={`btn mt-4 w-full py-2.5 text-[14px] ${plan.featured ? "btn-accent" : ""}`}
                                                    disabled={!!pendingPlan}
                                                    onClick={() => handleUpgrade(plan.id)}
                                                >
                                                    <Zap size={15} />
                                                    {pendingPlan === plan.id ? "Opening checkout…" : isCurrent ? `Add ${plan.credits} more credits` : `Upgrade to ${plan.name}`}
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            </section>

                            {/* Cost table */}
                            <section>
                                <h4 className='label mb-3'>Credit cost per request</h4>
                                <div className='grid grid-cols-2 border-2 border-ink bg-panel'>
                                    {COSTS.map(([name, cost], i) => (
                                        <div key={name} className={`flex items-center justify-between px-3 py-2 text-[13px] ${i % 2 === 0 ? "border-r-2 border-ink" : ""} ${i < COSTS.length - 2 ? "border-b-2 border-ink" : ""}`}>
                                            <span>{name}</span>
                                            <span className='font-mono font-medium'>{cost}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* History */}
                            <section>
                                <h4 className='label mb-3 flex items-center gap-1.5'><Receipt size={12} /> Payment history</h4>
                                {!historyLoaded ? (
                                    <div className='h-14 animate-pulse border-2 border-ink/20 bg-cream' />
                                ) : history.length === 0 ? (
                                    <p className='border-2 border-dashed border-ink/40 px-3 py-4 text-center text-[12.5px] text-muted'>No payments yet.</p>
                                ) : (
                                    <ul className='border-2 border-ink bg-panel'>
                                        {history.map((p, i) => (
                                            <li key={p._id} className={`flex items-center justify-between gap-3 px-3 py-2.5 ${i > 0 ? "border-t-2 border-dashed border-ink" : ""}`}>
                                                <div className='min-w-0'>
                                                    <p className='text-[13px] font-bold capitalize'>{p.plan} · {p.credits} cr</p>
                                                    <p className='font-mono text-[11px] text-muted'>{formatDate(p.createdAt)}</p>
                                                </div>
                                                <div className='flex shrink-0 items-center gap-2'>
                                                    <span className='font-mono text-[13px] font-medium'>₹{p.amount}</span>
                                                    <span className={`label border-[1.5px] border-ink px-1 text-[9px] ${STATUS_STYLES[p.status] || "bg-cream"}`}>{p.status}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    )
}

export default BillingDrawer

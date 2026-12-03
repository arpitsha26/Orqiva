import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AnimatePresence, motion } from "motion/react"
import {
    Coins, LogOut, MoreHorizontal, PanelLeftClose, PanelLeft, Pencil, Pin, PinOff,
    Plus, Search, Trash2, User, X, MessageSquare
} from "lucide-react"

import { getConversations } from '../features/getConversations'
import { updateConversation } from '../features/updateConversation'
import { deleteAllConversations, deleteConversation } from '../features/deleteConversation'
import logOut from '../features/logOut'
import {
    patchConversation, removeConversation, resetConversations,
    setConversations, setSelectedConversation
} from '../redux/conversationSlice'
import { clearChat } from '../redux/messageSlice'
import { selectUserId, setUserdata } from '../redux/userSlice'
import { setBillingOpen, setSidebarOpen } from '../redux/uiSlice'
import { groupConversations } from '../lib/helpers'
import { toast } from '../lib/toast'
import { getErrorMessage } from '../../utils/axios'
import ConfirmDialog from './ui/ConfirmDialog'
import Logo from './ui/Logo'

function Avatar({ user, size = 36 }) {
    const [imageError, setImageError] = useState(false)
    const initial = (user?.name || "U").trim().charAt(0).toUpperCase()
    if (user?.avatar && !imageError) {
        return (
            <img
                className="shrink-0 border-2 border-ink object-cover"
                style={{ width: size, height: size }}
                src={user.avatar}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
            />
        )
    }
    return (
        <div className="flex shrink-0 items-center justify-center border-2 border-ink bg-lilac font-bold" style={{ width: size, height: size }}>
            {initial || <User size={15} />}
        </div>
    )
}

function ConversationRow({ conv, isActive, isMenuOpen, onSelect, onToggleMenu, onRename, onTogglePin, onDelete }) {
    const [editing, setEditingState] = useState(false)
    const [title, setTitle] = useState(conv.title || "")
    const inputRef = useRef(null)

    const setEditing = (value) => {
        if (value) {
            setTitle(conv.title || "")
            requestAnimationFrame(() => inputRef.current?.select())
        }
        setEditingState(value)
    }

    const commit = () => {
        const next = title.trim()
        setEditing(false)
        if (next && next !== conv.title) onRename(next)
    }

    return (
        <div
            className={`group relative mb-1 flex items-center border-2 transition-colors duration-100
                ${isActive ? "border-ink bg-accent shadow-brut-xs" : "border-transparent hover:border-ink hover:bg-panel"}`}
        >
            {editing ? (
                <input
                    ref={inputRef}
                    value={title}
                    maxLength={80}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={commit}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") commit()
                        if (e.key === "Escape") setEditing(false)
                    }}
                    className="m-1 min-w-0 flex-1 border-2 border-ink bg-panel px-2 py-1 text-[13px] font-medium outline-none"
                    aria-label="Conversation title"
                />
            ) : (
                <button
                    onClick={onSelect}
                    onDoubleClick={() => setEditing(true)}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left"
                    title={conv.title}
                >
                    {conv.pinned && <Pin size={12} className="shrink-0 -rotate-45" />}
                    <span className={`truncate text-[13px] ${isActive ? "font-bold" : "font-medium"}`}>
                        {conv?.title || "New Chat"}
                    </span>
                </button>
            )}

            {!editing && (
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleMenu() }}
                    className={`mr-1 flex h-7 w-7 shrink-0 items-center justify-center border-2 border-transparent transition-opacity hover:border-ink hover:bg-panel
                        ${isMenuOpen ? "border-ink bg-panel opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"}`}
                    aria-label="Conversation options"
                    aria-expanded={isMenuOpen}
                >
                    <MoreHorizontal size={15} />
                </button>
            )}

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        data-menu
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute right-0 top-[calc(100%+4px)] z-30 w-44 border-2 border-ink bg-panel py-1 shadow-brut"
                        role="menu"
                    >
                        <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium hover:bg-accent"
                            onClick={() => { onToggleMenu(); setEditing(true) }}>
                            <Pencil size={14} /> Rename
                        </button>
                        <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium hover:bg-accent"
                            onClick={() => { onToggleMenu(); onTogglePin() }}>
                            {conv.pinned ? <><PinOff size={14} /> Unpin</> : <><Pin size={14} /> Pin to top</>}
                        </button>
                        <div className="my-1 border-t-2 border-dashed border-ink" />
                        <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-bold text-[#c21d1d] hover:bg-danger hover:text-ink"
                            onClick={() => { onToggleMenu(); onDelete() }}>
                            <Trash2 size={14} /> Delete chat
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

function SideBar() {
    const dispatch = useDispatch()
    const { conversations, selectedConversation, isLoaded } = useSelector(state => state.conversation)
    const { userData } = useSelector(state => state.user)
    const userId = useSelector(selectUserId)
    const { sidebarOpen } = useSelector(state => state.ui)

    const [collapsed, setCollapsed] = useState(false)
    const [query, setQuery] = useState("")
    const [menuId, setMenuId] = useState(null)
    const [userMenuOpen, setUserMenuOpen] = useState(false)
    const [confirm, setConfirm] = useState(null) // { type: "one" | "all", conv? }
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        if (!userId) return
        const getConv = async () => {
            const data = await getConversations()
            dispatch(setConversations(data))
        }
        getConv()
    }, [userId, dispatch])

    // Close popover menus on outside click.
    useEffect(() => {
        if (!menuId && !userMenuOpen) return
        const onDown = (e) => {
            if (e.target.closest("[data-menu]") || e.target.closest("[aria-expanded='true']")) return
            setMenuId(null)
            setUserMenuOpen(false)
        }
        document.addEventListener("mousedown", onDown)
        return () => document.removeEventListener("mousedown", onDown)
    }, [menuId, userMenuOpen])

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        const list = q ? conversations.filter(c => (c.title || "").toLowerCase().includes(q)) : conversations
        return groupConversations(list)
    }, [conversations, query])

    const closeMobile = () => dispatch(setSidebarOpen(false))

    const startNewChat = () => {
        dispatch(setSelectedConversation(null))
        closeMobile()
        requestAnimationFrame(() => document.getElementById("chat-composer")?.focus())
    }

    const selectConversation = (conv) => {
        dispatch(setSelectedConversation(conv))
        closeMobile()
    }

    const handleRename = async (conv, title) => {
        dispatch(patchConversation({ conversationId: conv._id, changes: { title } }))
        const result = await updateConversation({ id: conv._id, title })
        if (!result) {
            dispatch(patchConversation({ conversationId: conv._id, changes: { title: conv.title } }))
            toast.error("Couldn't rename the chat.")
        }
    }

    const handleTogglePin = async (conv) => {
        const pinned = !conv.pinned
        dispatch(patchConversation({ conversationId: conv._id, changes: { pinned } }))
        const result = await updateConversation({ id: conv._id, pinned })
        if (!result) {
            dispatch(patchConversation({ conversationId: conv._id, changes: { pinned: !pinned } }))
            toast.error("Couldn't update the chat.")
        }
    }

    const handleConfirmDelete = async () => {
        if (!confirm) return
        setBusy(true)
        const snapshot = conversations
        const selected = selectedConversation
        try {
            if (confirm.type === "all") {
                dispatch(setConversations([]))
                dispatch(setSelectedConversation(null))
                dispatch(clearChat())
                await deleteAllConversations()
                toast.success("All chats deleted.")
            } else {
                const { conv } = confirm
                dispatch(removeConversation(conv._id))
                if (selected?._id === conv._id) dispatch(clearChat())
                await deleteConversation(conv._id)
                toast.success("Chat deleted.")
            }
            setConfirm(null)
        } catch (error) {
            // Roll back the optimistic update.
            dispatch(setConversations(snapshot))
            if (selected) dispatch(setSelectedConversation(selected))
            toast.error(getErrorMessage(error, "Couldn't delete. Please try again."))
            setConfirm(null)
        } finally {
            setBusy(false)
        }
    }

    const handleLogout = async () => {
        setUserMenuOpen(false)
        await logOut()
        dispatch(setUserdata(null))
        dispatch(resetConversations())
        dispatch(clearChat())
    }

    const credits = userData?.credits ?? 0
    const totalCredits = Math.max(userData?.totalCredits || 100, credits, 1)
    const creditPct = Math.min(100, Math.round((credits / totalCredits) * 100))
    const lowCredits = creditPct <= 15

    const dialog = (
        <ConfirmDialog
            open={!!confirm}
            danger
            busy={busy}
            title={confirm?.type === "all" ? "Delete all chats?" : "Delete this chat?"}
            message={confirm?.type === "all"
                ? `This permanently deletes ${conversations.length} conversation${conversations.length === 1 ? "" : "s"}, their messages and generated files.`
                : `"${confirm?.conv?.title || "New Chat"}" and its messages will be permanently deleted.`}
            confirmLabel={confirm?.type === "all" ? "Delete all" : "Delete"}
            onConfirm={handleConfirmDelete}
            onCancel={() => !busy && setConfirm(null)}
        />
    )

    // ── Collapsed rail (desktop only) ─────────────────────────────
    if (collapsed) {
        return (
            <>
                <aside className="hidden h-full w-[64px] shrink-0 flex-col items-center gap-2 border-r-2 border-ink bg-paper py-3 lg:flex">
                    <Logo size={34} />
                    <div className="my-1 h-0.5 w-8 bg-ink" />
                    <button className="icon-btn" onClick={() => setCollapsed(false)} title="Expand sidebar" aria-label="Expand sidebar">
                        <PanelLeft size={17} />
                    </button>
                    <button className="btn btn-accent h-9 w-9 p-0" onClick={startNewChat} title="New chat (Ctrl+Shift+O)" aria-label="New chat">
                        <Plus size={17} />
                    </button>
                    <button className="icon-btn" title="Search chats (Ctrl+K)" aria-label="Search chats"
                        onClick={() => { setCollapsed(false); requestAnimationFrame(() => document.getElementById("sidebar-search")?.focus()) }}>
                        <Search size={16} />
                    </button>

                    <div className="no-scrollbar mt-2 flex w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto px-2">
                        {conversations.slice(0, 30).map((conv) => {
                            const isActive = selectedConversation?._id == conv?._id
                            return (
                                <button
                                    key={conv._id}
                                    onClick={() => selectConversation(conv)}
                                    title={conv.title}
                                    data-active={isActive}
                                    className="icon-btn h-9 w-9"
                                >
                                    <MessageSquare size={14} />
                                </button>
                            )
                        })}
                    </div>

                    <button className="icon-btn" onClick={() => dispatch(setBillingOpen(true))} title="Billing & credits" aria-label="Billing">
                        <Coins size={16} />
                    </button>
                    <Avatar user={userData} size={34} />
                </aside>
                {dialog}
            </>
        )
    }

    // ── Full sidebar ──────────────────────────────────────────────
    return (
        <>
            <AnimatePresence>
                {sidebarOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        onClick={closeMobile}
                        className="fixed inset-0 z-40 bg-ink/45 lg:hidden"
                    />
                )}
            </AnimatePresence>

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-full w-[284px] shrink-0 flex-col border-r-2 border-ink bg-paper
                    transition-transform duration-200 ease-out lg:static lg:translate-x-0
                    ${sidebarOpen ? "translate-x-0 shadow-brut-lg" : "-translate-x-full"}`}
                aria-label="Conversations"
            >
                {/* Brand */}
                <div className="flex h-16 shrink-0 items-center gap-2.5 border-b-2 border-ink px-3.5">
                    <Logo size={34} />
                    <div className="min-w-0 flex-1">
                        <p className="text-[17px] font-bold leading-none tracking-tight">Orqiva</p>
                        <p className="label mt-1 text-[9.5px] text-muted">AI workspace</p>
                    </div>
                    <button className="icon-btn hidden lg:inline-flex" onClick={() => setCollapsed(true)} title="Collapse sidebar" aria-label="Collapse sidebar">
                        <PanelLeftClose size={17} />
                    </button>
                    <button className="icon-btn lg:hidden" onClick={closeMobile} aria-label="Close sidebar">
                        <X size={17} />
                    </button>
                </div>

                {/* New chat + search */}
                <div className="space-y-3 px-3.5 pb-2 pt-4">
                    <button className="btn btn-accent w-full justify-between px-3.5 py-2.5 text-[14px]" onClick={startNewChat}>
                        <span className="flex items-center gap-2"><Plus size={17} strokeWidth={2.5} /> New chat</span>
                        <span className="hidden items-center gap-1 sm:flex">
                            <span className="kbd">Ctrl</span><span className="kbd">⇧</span><span className="kbd">O</span>
                        </span>
                    </button>

                    <label className="flex items-center gap-2 border-2 border-ink bg-panel px-2.5 focus-within:shadow-brut-xs">
                        <Search size={15} className="shrink-0 text-muted" />
                        <input
                            id="sidebar-search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                            placeholder="Search chats"
                            className="min-w-0 flex-1 bg-transparent py-2 text-[13px] outline-none placeholder:text-faint"
                        />
                        {query
                            ? <button onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>
                            : <span className="kbd hidden sm:inline-flex">Ctrl K</span>}
                    </label>
                </div>

                {/* Conversation list */}
                <nav className="flex-1 overflow-y-auto px-2.5 pb-3">
                    {!isLoaded && (
                        <div className="space-y-2 px-1 pt-3" aria-hidden="true">
                            {[70, 55, 80, 45].map((w, i) => (
                                <div key={i} className="h-8 animate-pulse border-2 border-ink/15 bg-cream" style={{ width: `${w}%` }} />
                            ))}
                        </div>
                    )}

                    {isLoaded && filtered.length === 0 && (
                        <div className="mx-1 mt-4 border-2 border-dashed border-ink/40 px-3 py-5 text-center">
                            <p className="label text-muted">{query ? "No matching chats" : "No conversations yet"}</p>
                            {!query && <p className="mt-1.5 text-[12px] text-muted">Start a new chat to see it here.</p>}
                        </div>
                    )}

                    {filtered.map(group => (
                        <section key={group.key} className="mt-3">
                            <h3 className="label mb-1.5 px-1.5 text-muted">{group.label}</h3>
                            {group.items.map(conv => (
                                <ConversationRow
                                    key={conv._id}
                                    conv={conv}
                                    isActive={selectedConversation?._id === conv._id}
                                    isMenuOpen={menuId === conv._id}
                                    onSelect={() => selectConversation(conv)}
                                    onToggleMenu={() => setMenuId(id => id === conv._id ? null : conv._id)}
                                    onRename={(title) => handleRename(conv, title)}
                                    onTogglePin={() => handleTogglePin(conv)}
                                    onDelete={() => setConfirm({ type: "one", conv })}
                                />
                            ))}
                        </section>
                    ))}
                </nav>

                {/* Credits + user */}
                <div className="shrink-0 border-t-2 border-ink bg-panel p-3">
                    <button
                        onClick={() => dispatch(setBillingOpen(true))}
                        className="mb-3 block w-full border-2 border-ink bg-paper p-2.5 text-left transition-shadow hover:shadow-brut-xs"
                        aria-label="Open billing"
                    >
                        <div className="flex items-center justify-between">
                            <span className="label flex items-center gap-1.5"><Coins size={12} /> Credits</span>
                            <span className="font-mono text-[11px] font-medium">{credits} / {totalCredits}</span>
                        </div>
                        <div className="mt-2 h-2.5 border-[1.5px] border-ink bg-panel">
                            <div className={`h-full transition-all duration-500 ${lowCredits ? "bg-danger" : "bg-accent"}`} style={{ width: `${creditPct}%` }} />
                        </div>
                        {lowCredits && <p className="mt-1.5 text-[11px] font-bold">Running low — top up →</p>}
                    </button>

                    <div className="relative flex items-center gap-2.5">
                        <Avatar user={userData} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold">{userData?.name || "User"}</p>
                            <p className="label mt-0.5 text-[9.5px]">
                                <span className="border-[1.5px] border-ink bg-accent px-1">{userData?.plan || "free"}</span> plan
                            </p>
                        </div>
                        <button
                            className="icon-btn"
                            onClick={() => setUserMenuOpen(o => !o)}
                            aria-label="Account menu"
                            aria-expanded={userMenuOpen}
                            data-active={userMenuOpen}
                        >
                            <MoreHorizontal size={16} />
                        </button>

                        <AnimatePresence>
                            {userMenuOpen && (
                                <motion.div
                                    data-menu
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 4 }}
                                    transition={{ duration: 0.12 }}
                                    className="absolute bottom-[calc(100%+8px)] right-0 z-30 w-56 border-2 border-ink bg-panel py-1 shadow-brut"
                                    role="menu"
                                >
                                    {userData?.email && <p className="truncate border-b-2 border-dashed border-ink px-3 pb-2 pt-1.5 font-mono text-[11px] text-muted">{userData.email}</p>}
                                    <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium hover:bg-accent"
                                        onClick={() => { setUserMenuOpen(false); dispatch(setBillingOpen(true)) }}>
                                        <Coins size={14} /> Billing & plans
                                    </button>
                                    <button role="menuitem" disabled={conversations.length === 0}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium hover:bg-danger disabled:opacity-40 disabled:hover:bg-transparent"
                                        onClick={() => { setUserMenuOpen(false); setConfirm({ type: "all" }) }}>
                                        <Trash2 size={14} /> Delete all chats
                                    </button>
                                    <div className="my-1 border-t-2 border-dashed border-ink" />
                                    <button role="menuitem" className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium hover:bg-accent"
                                        onClick={handleLogout}>
                                        <LogOut size={14} /> Log out
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </aside>

            {dialog}
        </>
    )
}

export default SideBar

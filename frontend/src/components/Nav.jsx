import { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Code2, Download, Menu, Pencil, Plus, Trash2 } from 'lucide-react'
import { patchConversation, removeConversation, setConversations, setSelectedConversation } from '../redux/conversationSlice'
import { clearChat } from '../redux/messageSlice'
import { setArtifactOpen, setSidebarOpen } from '../redux/uiSlice'
import { updateConversation } from '../features/updateConversation'
import { deleteConversation } from '../features/deleteConversation'
import { exportConversationMarkdown } from '../lib/helpers'
import { toast } from '../lib/toast'
import { getErrorMessage } from '../../utils/axios'
import ConfirmDialog from './ui/ConfirmDialog'
import Logo from './ui/Logo'

function Nav() {
  const dispatch = useDispatch()
  const { selectedConversation, conversations } = useSelector(state => state.conversation)
  const { messages, artifacts, isLoading } = useSelector(state => state.message)
  const { artifactOpen } = useSelector(state => state.ui)

  // Track which conversation is being renamed so switching chats ends editing.
  const [editingId, setEditingId] = useState(null)
  const [title, setTitle] = useState("")
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  const editing = !!selectedConversation && editingId === selectedConversation._id
  const setEditing = (value) => setEditingId(value ? selectedConversation?._id : null)

  const startEditing = () => {
    if (!selectedConversation) return
    setTitle(selectedConversation.title || "")
    setEditing(true)
    requestAnimationFrame(() => inputRef.current?.select())
  }

  const commitTitle = async () => {
    setEditing(false)
    const next = title.trim()
    if (!selectedConversation || !next || next === selectedConversation.title) return
    const previous = selectedConversation.title
    dispatch(patchConversation({ conversationId: selectedConversation._id, changes: { title: next } }))
    const result = await updateConversation({ id: selectedConversation._id, title: next })
    if (!result) {
      dispatch(patchConversation({ conversationId: selectedConversation._id, changes: { title: previous } }))
      toast.error("Couldn't rename the chat.")
    }
  }

  const handleDelete = async () => {
    if (!selectedConversation) return
    setBusy(true)
    const snapshot = conversations
    const conv = selectedConversation
    try {
      dispatch(removeConversation(conv._id))
      dispatch(clearChat())
      await deleteConversation(conv._id)
      toast.success("Chat deleted.")
    } catch (error) {
      dispatch(setConversations(snapshot))
      dispatch(setSelectedConversation(conv))
      toast.error(getErrorMessage(error, "Couldn't delete the chat."))
    } finally {
      setBusy(false)
      setConfirmOpen(false)
    }
  }

  const hasArtifacts = artifacts?.length > 0

  return (
    <header className='flex h-16 shrink-0 items-center gap-2 border-b-2 border-ink bg-paper px-3 sm:gap-3 sm:px-5'>
      <button className='icon-btn lg:hidden' onClick={() => dispatch(setSidebarOpen(true))} aria-label="Open sidebar">
        <Menu size={18} />
      </button>

      {selectedConversation ? (
        <>
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            {editing ? (
              <input
                ref={inputRef}
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitTitle()
                  if (e.key === "Escape") setEditing(false)
                }}
                className='min-w-0 max-w-md flex-1 border-2 border-ink bg-panel px-2 py-1 text-[15px] font-bold outline-none shadow-brut-xs'
                aria-label="Conversation title"
              />
            ) : (
              <button
                onClick={startEditing}
                className='group flex min-w-0 items-center gap-2 text-left'
                title="Rename chat"
              >
                <h1 className='truncate text-[15px] font-bold tracking-tight sm:text-[16px]'>
                  {selectedConversation?.title || "New Chat"}
                </h1>
                <Pencil size={13} className='shrink-0 opacity-0 transition-opacity group-hover:opacity-60' />
              </button>
            )}
            <span className='label hidden shrink-0 border-[1.5px] border-ink bg-panel px-1.5 py-0.5 text-[9.5px] sm:inline-block'>
              {messages?.length || 0} msg{messages?.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className='flex shrink-0 items-center gap-1'>
            {hasArtifacts && (
              <button
                className='icon-btn'
                data-active={artifactOpen}
                onClick={() => dispatch(setArtifactOpen(!artifactOpen))}
                title={artifactOpen ? "Hide code panel" : "Show code panel"}
                aria-label="Toggle code panel"
              >
                <Code2 size={16} />
              </button>
            )}
            <button
              className='icon-btn'
              disabled={!messages?.length}
              onClick={() => exportConversationMarkdown(selectedConversation?.title, messages)}
              title="Export as Markdown"
              aria-label="Export chat as Markdown"
            >
              <Download size={16} />
            </button>
            <button
              className='icon-btn hover:bg-danger'
              disabled={isLoading}
              onClick={() => setConfirmOpen(true)}
              title="Delete chat"
              aria-label="Delete chat"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            <Logo size={26} className='lg:hidden' />
            <h1 className='text-[15px] font-bold tracking-tight'>New chat</h1>
          </div>
          <button
            className='icon-btn lg:hidden'
            onClick={() => document.getElementById("chat-composer")?.focus()}
            aria-label="Start typing"
          >
            <Plus size={18} />
          </button>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        danger
        busy={busy}
        title="Delete this chat?"
        message={`"${selectedConversation?.title || "New Chat"}" and its messages will be permanently deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => !busy && setConfirmOpen(false)}
      />
    </header>
  )
}

export default Nav

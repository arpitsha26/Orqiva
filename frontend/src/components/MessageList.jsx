import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { ArrowDown } from 'lucide-react'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { AGENTS, SUGGESTIONS, getAgent } from '../lib/agents'
import { setDraft, setSelectedAgent } from '../redux/uiSlice'

function EmptyState() {
  const dispatch = useDispatch()
  const { userData } = useSelector(state => state.user)
  const firstName = (userData?.name || "").split(" ")[0]

  const applySuggestion = (s) => {
    dispatch(setSelectedAgent(s.agent))
    dispatch(setDraft(s.prompt))
    requestAnimationFrame(() => document.getElementById("chat-composer")?.focus())
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center py-8">
      <p className="label mb-3 text-muted">{firstName ? `Welcome back, ${firstName}` : "Welcome"}</p>
      <h2 className="text-[34px] font-bold leading-[1] tracking-[-0.04em] sm:text-[48px]">
        What are we{" "}
        <span className="relative inline-block">
          <span className="absolute inset-x-[-4px] bottom-1 top-[40%] bg-accent" aria-hidden="true" />
          <span className="relative">building</span>
        </span>{" "}
        today?
      </h2>
      <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
        Pick an agent below or just type — <b className="text-ink">Auto</b> routes your request
        to the right one. Drop a PDF or an image to ask questions about it.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((s, i) => {
          const agent = getAgent(s.agent)
          const Icon = agent.icon
          return (
            <button
              key={s.title}
              onClick={() => applySuggestion(s)}
              className="btn group animate-rise items-start justify-start gap-3 p-4 text-left"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink ${agent.color}`}>
                <Icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="label block text-[9.5px] text-muted">{agent.label}</span>
                <span className="block text-[15px] font-bold leading-snug">{s.title}</span>
                <span className="mt-1 line-clamp-2 block text-[12.5px] font-normal leading-snug text-muted">{s.prompt}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-dashed border-ink pt-4">
        <span className="label text-muted">{AGENTS.length - 1} agents online</span>
        <span className="label hidden text-muted sm:inline">
          <span className="kbd">Enter</span> send <span className="mx-1">·</span> <span className="kbd">Shift</span> + <span className="kbd">Enter</span> new line
        </span>
      </div>
    </div>
  )
}

function MessageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 py-4" aria-hidden="true">
      <div className="ml-auto h-12 w-[45%] animate-pulse border-2 border-ink/20 bg-cream" />
      <div className="space-y-2.5">
        <div className="h-4 w-[85%] animate-pulse bg-cream" />
        <div className="h-4 w-[70%] animate-pulse bg-cream" />
        <div className="h-4 w-[60%] animate-pulse bg-cream" />
      </div>
      <div className="ml-auto h-10 w-[35%] animate-pulse border-2 border-ink/20 bg-cream" />
    </div>
  )
}

function MessageList() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages, isLoading, isFetching } = useSelector(state => state.message)
  const { selectedAgent } = useSelector(state => state.ui)
  const scrollRef = useRef(null)
  const bottomRef = useRef(null)
  const [showJump, setShowJump] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => {
      bottomRef?.current?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      })
    })
  }, [messages?.length, isLoading])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    setShowJump(el.scrollHeight - el.scrollTop - el.clientHeight > 240)
  }

  const isEmpty = (!selectedConversation || messages.length === 0) && !isLoading && !isFetching

  return (
    <div className='relative flex-1 overflow-hidden'>
      <div ref={scrollRef} onScroll={onScroll} className='h-full overflow-y-auto px-4 py-6 sm:px-6'>
        {isFetching ? <MessageSkeleton /> : isEmpty ? <EmptyState /> : (
          <div className='mx-auto w-full max-w-3xl space-y-6 pb-2'>
            {messages?.map((msg, i) => (
              <MessageBubble
                key={msg?._id || `${msg?.role}-${i}`}
                role={msg?.role}
                content={msg?.content}
                images={msg?.images || []}
                attachment={msg?.attachment}
                agent={msg?.agent}
                createdAt={msg?.createdAt}
                hasArtifacts={msg?.artifacts?.length > 0}
              />
            ))}

            {isLoading && <LoadingAnimation agent={selectedAgent} />}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {showJump && (
        <button
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
          className='btn absolute bottom-4 left-1/2 h-9 w-9 -translate-x-1/2 p-0'
          aria-label="Scroll to latest message"
        >
          <ArrowDown size={16} />
        </button>
      )}
    </div>
  )
}

export default MessageList

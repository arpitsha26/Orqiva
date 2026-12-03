import { ArrowUp, Coins, FileText, Mic, Paperclip, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import sendMessage from '../features/sendMessage'
import getCurrentUser from '../features/getCurrentUser'
import { addMessage, setArtifacts, setIsLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation, touchConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import { setUserdata } from '../redux/userSlice'
import { setArtifactOpen, setBillingOpen, setFreshConversationId, setSelectedAgent } from '../redux/uiSlice'
import { AGENTS } from '../lib/agents'
import { formatBytes } from '../lib/helpers'
import { toast } from '../lib/toast'
import { getErrorMessage } from '../../utils/axios'

const MAX_FILE_SIZE = 20 * 1024 * 1024
const isAllowedFile = (file) => file && (file.type === "application/pdf" || file.type.startsWith("image/"))

// First line of the prompt, trimmed to a sidebar-friendly length.
const makeTitle = (text, file) => {
  const firstLine = (text || "").split("\n").find(l => l.trim())?.trim() || file?.name || "New Chat"
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine
}

function ChatInput() {
  const [value, setValue] = useState("")
  const { selectedConversation } = useSelector(state => state.conversation)
  const { isLoading } = useSelector(state => state.message)
  const { userData } = useSelector(state => state.user)
  const { draft, draftVersion, selectedAgent } = useSelector(state => state.ui)
  const [selectedFile, setSelectedFile] = useState(null)
  const [listening, setListening] = useState(false)
  const [dragging, setDragging] = useState(false)
  const recognitionRef = useRef(null)
  const transcriptBaseRef = useRef("")
  const fileRef = useRef(null)
  const textareaRef = useRef(null)
  const dispatch = useDispatch()
  const store = useStore()

  // Empty-state suggestions write into the draft; adopt it during render when
  // a new version arrives (React's "adjust state on prop change" pattern).
  const [seenDraftVersion, setSeenDraftVersion] = useState(draftVersion)
  if (draftVersion !== seenDraftVersion) {
    setSeenDraftVersion(draftVersion)
    setValue(draft)
  }

  // Auto-grow the textarea up to a max height.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`
  }, [value])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = ""
      for (let index = 0; index < event.results.length; index++) {
        transcript += event.results[index][0].transcript
      }
      const base = transcriptBaseRef.current
      setValue(base ? `${base} ${transcript}` : transcript)
    }

    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)

    recognitionRef.current = recognition
    return () => recognition.abort()
  }, [])

  const toggleMic = () => {
    if (!recognitionRef.current) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge.")
      return
    }
    if (listening) {
      recognitionRef.current.stop()
      setListening(false)
    } else {
      transcriptBaseRef.current = value.trim()
      try {
        recognitionRef.current.start()
        setListening(true)
      } catch {
        setListening(false)
      }
    }
  }

  const previewUrl = useMemo(
    () => (selectedFile?.type?.startsWith("image/") ? URL.createObjectURL(selectedFile) : null),
    [selectedFile]
  )
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])

  const pickFile = (file) => {
    if (!file) return
    if (!isAllowedFile(file)) {
      toast.error("Only PDF files and images are supported.")
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`That file is ${formatBytes(file.size)}. The limit is 20 MB.`)
      return
    }
    setSelectedFile(file)
  }

  const clearFile = () => {
    setSelectedFile(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  const canSend = (value.trim().length > 0 || !!selectedFile) && !isLoading

  const handleSendMessage = async () => {
    if (!canSend) return
    if (listening) recognitionRef.current?.stop()

    const file = selectedFile
    const prompt = value.trim()
      || (file?.type === "application/pdf" ? "Summarize this document." : "Describe this image in detail.")

    dispatch(setIsLoading(true))
    let conversationId = null
    try {
      let conversation = selectedConversation
      if (!conversation) {
        dispatch(setMessages([]))
        dispatch(setArtifacts([]))
        const conv = await createConversation()
        dispatch(setFreshConversationId(conv._id))
        dispatch(setSelectedConversation(conv))
        dispatch(addConversation(conv))
        conversation = conv
      }
      conversationId = conversation._id

      if (conversation.title == "New Chat") {
        const title = makeTitle(prompt, file)
        dispatch(setConvTitle({ conversationId, title }))
        updateConversation({ id: conversationId, title })
      }

      const formData = new FormData()
      formData.append("prompt", prompt)
      formData.append("conversationId", conversationId)
      formData.append("agent", selectedAgent)
      if (file) {
        formData.append("file", file)
      }

      dispatch(addMessage({
        role: "user",
        content: prompt,
        attachment: file ? { name: file.name, mimetype: file.type } : undefined
      }))
      dispatch(touchConversation(conversationId))
      setValue("")
      clearFile()

      const data = await sendMessage(formData)

      // Only render the answer if the user is still looking at that chat.
      if (store.getState().conversation.selectedConversation?._id === conversationId) {
        if (data.artifacts?.length) {
          dispatch(setArtifacts(data.artifacts))
          dispatch(setArtifactOpen(true))
        }
        dispatch(addMessage({
          role: "assistant",
          content: data.answer,
          images: data.images,
          agent: data.agent,
          artifacts: data.artifacts
        }))
      } else {
        toast.info("Reply ready in another chat.")
      }
    } catch (error) {
      console.error(error)
      const status = error?.response?.status
      const message = getErrorMessage(error)
      if (status === 402) {
        toast.error(message)
        dispatch(setBillingOpen(true))
      } else if (status === 429) {
        toast.error(message)
      }
      if (store.getState().conversation.selectedConversation?._id === conversationId) {
        dispatch(addMessage({ role: "assistant", content: `**Couldn't complete that request.**\n\n${message}` }))
      }
    } finally {
      dispatch(setIsLoading(false))
      // Credits changed on the server; refresh the meter.
      const fresh = await getCurrentUser()
      if (fresh) dispatch(setUserdata({ ...store.getState().user.userData, ...fresh }))
    }
  }

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find(i => i.kind === "file")
    if (item) {
      const file = item.getAsFile()
      if (file) {
        e.preventDefault()
        pickFile(file)
      }
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer?.files?.[0])
  }

  const activeAgent = AGENTS.find(a => a.id === selectedAgent) || AGENTS[0]
  const lowCredits = (userData?.credits ?? 0) < 10

  return (
    <div className='w-full shrink-0 border-t-2 border-ink bg-paper px-3 pb-3 pt-3 sm:px-5 sm:pb-4'>
      <div className='mx-auto w-full max-w-3xl'>
        {/* Agent selector */}
        <div className='no-scrollbar -mx-1 mb-2.5 flex gap-2 overflow-x-auto px-1 pb-1.5 pt-0.5' role="radiogroup" aria-label="Agent">
          {AGENTS.map((agent) => {
            const isActive = selectedAgent === agent.id
            const Icon = agent.icon
            return (
              <button
                key={agent.id}
                role="radio"
                aria-checked={isActive}
                title={agent.hint}
                onClick={() => dispatch(setSelectedAgent(agent.id))}
                className={`flex shrink-0 items-center gap-1.5 border-2 border-ink px-2.5 py-1.5 text-[12.5px] font-bold transition-all duration-100
                  ${isActive ? `${agent.color} -translate-x-px -translate-y-px shadow-brut-sm` : "bg-panel hover:bg-cream"}`}
              >
                <Icon size={14} />
                {agent.label}
              </button>
            )
          })}
        </div>

        {/* Composer */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
          onDrop={onDrop}
          className={`relative border-2 border-ink bg-panel transition-shadow focus-within:shadow-brut ${dragging ? "shadow-brut" : "shadow-brut-sm"}`}
        >
          {dragging && (
            <div className='pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 border-2 border-dashed border-ink bg-accent/90 font-bold'>
              <Upload size={18} /> Drop a PDF or image
            </div>
          )}

          {selectedFile && (
            <div className='px-3 pt-3'>
              <div className='inline-flex max-w-full items-center gap-2.5 border-2 border-ink bg-paper py-1.5 pl-1.5 pr-2'>
                {previewUrl
                  ? <img src={previewUrl} alt="" className="h-10 w-10 shrink-0 border-[1.5px] border-ink object-cover" />
                  : <span className='flex h-10 w-10 shrink-0 items-center justify-center border-[1.5px] border-ink bg-peach'><FileText size={18} /></span>}
                <div className='min-w-0'>
                  <p className='truncate text-[12.5px] font-bold'>{selectedFile?.name}</p>
                  <p className='font-mono text-[10.5px] text-muted'>
                    {formatBytes(selectedFile.size)} · {selectedFile.type === "application/pdf" ? "Ask about this PDF" : "Ask about this image"}
                  </p>
                </div>
                <button className='ml-1 shrink-0 border-[1.5px] border-transparent p-0.5 hover:border-ink hover:bg-danger' onClick={clearFile} aria-label="Remove file">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          <textarea
            id="chat-composer"
            ref={textareaRef}
            placeholder={selectedFile ? "Ask something about the file…" : `Ask ${activeAgent.id === "auto" ? "anything" : activeAgent.label}…`}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            value={value}
            rows={2}
            className="block max-h-[220px] min-h-[56px] w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-relaxed outline-none placeholder:text-faint"
          />

          <div className='flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1'>
            <div className='flex items-center gap-1'>
              <input type="file" accept='.pdf,image/*' hidden ref={fileRef} onChange={(e) => pickFile(e.target.files?.[0])} />

              <button className='icon-btn' onClick={() => fileRef.current?.click()} title="Attach a PDF or image" aria-label="Attach file">
                <Paperclip size={17} />
              </button>
              <button
                onClick={toggleMic}
                data-active={listening}
                className={`icon-btn ${listening ? "bg-danger" : ""}`}
                title={listening ? "Stop dictation" : "Dictate"}
                aria-label={listening ? "Stop dictation" : "Start dictation"}
                aria-pressed={listening}
              >
                <Mic size={17} className={listening ? "animate-pulse" : ""} />
              </button>
              <span className='label ml-1.5 hidden items-center gap-1 text-[9.5px] text-muted sm:flex' title="Credit cost for this agent">
                <Coins size={11} /> {activeAgent.cost} cr
              </span>
            </div>

            <div className='flex items-center gap-2'>
              {lowCredits && (
                <button onClick={() => dispatch(setBillingOpen(true))} className='label hidden border-[1.5px] border-ink bg-danger/30 px-1.5 py-0.5 text-[9.5px] hover:bg-danger sm:block'>
                  {userData?.credits ?? 0} credits left
                </button>
              )}
              <button
                disabled={!canSend}
                onClick={handleSendMessage}
                className='btn btn-ink h-9 w-9 p-0 disabled:bg-cream disabled:text-faint'
                aria-label="Send message"
                title="Send (Enter)"
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>

        <p className='mt-2 hidden text-center font-mono text-[10.5px] text-muted sm:block'>
          Orqiva can make mistakes. Check important info.
        </p>
      </div>
    </div>
  )
}

export default ChatInput

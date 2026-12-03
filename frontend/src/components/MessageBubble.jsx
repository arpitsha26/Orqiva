import { Check, Code2, Copy, Download, ExternalLink, FileText, ImageIcon, X } from 'lucide-react'
import { isValidElement, memo, useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PrismAsyncLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { getAgent } from '../lib/agents'
import { formatTime, resolveUrl } from '../lib/helpers'
import Logo from './ui/Logo'

const useCopy = () => {
  const [copied, setCopied] = useState(false)
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be blocked (insecure origin / permissions); ignore.
    }
  }
  return [copied, copy]
}

function CodeBlock({ language, value }) {
  const [copied, copy] = useCopy()
  return (
    <div className='not-prose my-4 overflow-hidden border-2 border-ink shadow-brut-sm'>
      <div className='flex items-center justify-between border-b-2 border-ink bg-cream px-3 py-1.5'>
        <span className='label flex items-center gap-1.5 text-[10px]'>
          <Code2 size={12} /> {language || "text"}
        </span>
        <button
          className='flex items-center gap-1 border-[1.5px] border-ink bg-panel px-2 py-0.5 font-mono text-[10.5px] font-medium hover:bg-accent'
          onClick={() => copy(value)}
        >
          {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={oneDark}
        wrapLongLines
        showLineNumbers={value.split("\n").length > 3}
        customStyle={{
          margin: 0,
          padding: "14px 16px",
          background: "#171717",
          fontSize: "13px",
          borderRadius: 0,
          fontFamily: "'DM Mono', ui-monospace, monospace",
        }}
        lineNumberStyle={{ color: "#6b6b66", minWidth: "2.2em" }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  )
}

function Lightbox({ src, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className='fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 p-4 sm:p-8' onClick={onClose}>
      <div className='absolute right-4 top-4 flex gap-2'>
        <a
          href={src}
          download
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className='btn h-10 w-10 p-0'
          aria-label="Open original image"
        >
          <Download size={17} />
        </a>
        <button className='btn btn-accent h-10 w-10 p-0' onClick={onClose} aria-label="Close image">
          <X size={18} />
        </button>
      </div>
      <img
        src={src}
        alt=""
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-[92vw] border-2 border-panel object-contain shadow-[8px_8px_0_0_#f5e642]"
      />
    </div>
  )
}

function MessageBubble({ role, content, images = [], attachment, agent, createdAt, hasArtifacts }) {
  const isUser = role === "user"
  const [lightBox, setLightBox] = useState(null)
  const [copied, copy] = useCopy()
  const agentInfo = getAgent(agent)
  const AgentIcon = agentInfo?.icon
  const time = formatTime(createdAt)

  if (isUser) {
    return (
      <div className='group flex animate-rise flex-col items-end gap-1.5'>
        {attachment?.name && (
          <div className='flex max-w-[85%] items-center gap-2 border-2 border-ink bg-panel px-2.5 py-1.5 shadow-brut-xs'>
            {attachment.mimetype?.startsWith("image/") ? <ImageIcon size={14} /> : <FileText size={14} />}
            <span className='truncate font-mono text-[11.5px]'>{attachment.name}</span>
          </div>
        )}
        {content && (
          <div className='max-w-[88%] whitespace-pre-wrap break-words border-2 border-ink bg-accent px-4 py-2.5 text-[15px] leading-relaxed shadow-brut-sm md:max-w-[75%]'>
            {content}
          </div>
        )}
        <div className='flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100'>
          {time && <span className='font-mono text-[10.5px] text-muted'>{time}</span>}
          <button onClick={() => copy(content || "")} className='text-muted hover:text-ink' aria-label="Copy message">
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className='group flex animate-rise gap-3'>
      <Logo size={30} className='mt-0.5 hidden sm:flex' />
      <div className='min-w-0 flex-1'>
        <div className='mb-2 flex flex-wrap items-center gap-2'>
          <span className='text-[13px] font-bold'>Orqiva</span>
          {agentInfo && (
            <span className={`label flex items-center gap-1 border-[1.5px] border-ink px-1.5 py-px text-[9.5px] ${agentInfo.color}`}>
              {AgentIcon && <AgentIcon size={10} />} {agentInfo.label}
            </span>
          )}
          {time && <span className='font-mono text-[10.5px] text-muted'>{time}</span>}
        </div>

        {images.length > 0 && (
          <div className='mb-4 flex flex-wrap gap-3'>
            {images.slice(0, 6).map((img, i) => (
              <button key={i} onClick={() => setLightBox(resolveUrl(img))} className='overflow-hidden border-2 border-ink shadow-brut-xs transition-transform hover:-translate-y-0.5'>
                <img
                  src={resolveUrl(img)}
                  alt=""
                  loading="lazy"
                  onError={(e) => e.currentTarget.parentElement?.remove()}
                  className="h-24 w-36 object-cover sm:h-28 sm:w-40"
                />
              </button>
            ))}
          </div>
        )}

        <div className='prose-brut'>
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              table: ({ children }) => (
                <div className='my-4 overflow-x-auto border-2 border-ink'>
                  <table>{children}</table>
                </div>
              ),
              a: ({ href, children }) => {
                const url = resolveUrl(href)
                const isDownload = typeof href === "string" && href.includes("download=1")
                return (
                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
                    {isDownload && <Download size={14} />}
                    {children}
                    {!isDownload && <ExternalLink size={12} />}
                  </a>
                )
              },
              // Fenced blocks arrive as <pre><code/></pre>; inline code has no <pre>.
              pre: ({ children }) => {
                const child = Array.isArray(children) ? children[0] : children
                if (!isValidElement(child)) return <pre>{children}</pre>
                const language = (child.props.className || "").replace("language-", "")
                const value = String(child.props.children ?? "").replace(/\n$/, "")
                return <CodeBlock language={language} value={value} />
              },
              img: ({ src, alt }) => {
                if (!src) return null
                const url = resolveUrl(src)
                return (
                  <button onClick={() => setLightBox(url)} className='my-2 block overflow-hidden border-2 border-ink shadow-brut-sm transition-transform hover:-translate-y-0.5'>
                    <img
                      src={url}
                      alt={alt || ""}
                      loading="lazy"
                      onError={(e) => e.currentTarget.parentElement?.remove()}
                      className="max-h-[420px] w-auto max-w-full object-contain"
                    />
                  </button>
                )
              }
            }}
          >
            {content || ""}
          </Markdown>
        </div>

        {hasArtifacts && (
          <p className='mt-3 inline-flex items-center gap-1.5 border-2 border-ink bg-pink px-2 py-1 text-[12px] font-bold'>
            <Code2 size={13} /> Project files are in the code panel
          </p>
        )}

        <div className='mt-2 flex items-center gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100'>
          <button
            onClick={() => copy(content || "")}
            className='flex items-center gap-1 border-2 border-transparent px-1.5 py-0.5 font-mono text-[11px] text-muted hover:border-ink hover:bg-panel hover:text-ink'
          >
            {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
          </button>
        </div>
      </div>

      {lightBox && <Lightbox src={lightBox} onClose={() => setLightBox(null)} />}
    </div>
  )
}

export default memo(MessageBubble)

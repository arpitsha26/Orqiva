import { Check, Code2, Copy, Download, Eye, ExternalLink, FileDown, RefreshCw, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AnimatePresence, motion } from "motion/react"
import Editor from '@monaco-editor/react';
import { setArtifactOpen } from '../redux/uiSlice'
import { buildPreviewDocument, downloadText } from '../lib/helpers'

const LANGUAGES = {
  html: "html", htm: "html", css: "css", scss: "scss", js: "javascript", mjs: "javascript",
  jsx: "javascript", ts: "typescript", tsx: "typescript", json: "json", py: "python",
  java: "java", cpp: "cpp", cc: "cpp", c: "c", h: "c", cs: "csharp", go: "go", rs: "rust",
  rb: "ruby", php: "php", sql: "sql", sh: "shell", md: "markdown", yml: "yaml", yaml: "yaml",
  xml: "xml", kt: "kotlin", swift: "swift",
}

const detectLanguage = (fileName = "") =>
  LANGUAGES[fileName.toLowerCase().split(".").pop()] || "plaintext"

// Ink-black editor theme matching the brutalist palette.
const defineTheme = (monaco) => {
  monaco.editor.defineTheme("orqiva-ink", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#171717",
      "editorGutter.background": "#171717",
      "editorLineNumber.foreground": "#6b6b66",
      "editorLineNumber.activeForeground": "#f5e642",
      "editor.selectionBackground": "#f5e64244",
      "scrollbarSlider.background": "#f7f4ec33",
    },
  })
}

function PanelContent({ artifact, onClose }) {
  const [tab, setTab] = useState("code")
  const [activeFile, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)

  // The parent keys this component by artifact, so a new artifact resets
  // the active file and tab automatically.
  const files = useMemo(() => artifact?.files || [], [artifact])
  const file = files[activeFile] || files[0]
  const previewDoc = useMemo(() => buildPreviewDocument(files), [files])
  const canPreview = Boolean(previewDoc)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file?.content || "")
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard blocked; nothing to do.
    }
  }

  const openInNewTab = () => {
    if (!previewDoc) return
    const url = URL.createObjectURL(new Blob([previewDoc], { type: "text/html" }))
    window.open(url, "_blank", "noopener")
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return (
    <div className='flex h-full flex-col bg-paper'>
      {/* Header */}
      <div className='flex h-16 shrink-0 items-center gap-2 border-b-2 border-ink px-3'>
        <span className='flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-pink'>
          <Code2 size={15} />
        </span>
        <div className='min-w-0 flex-1'>
          <p className='truncate text-[13.5px] font-bold' title={artifact?.title}>{artifact?.title || "Project"}</p>
          <p className='label text-[9.5px] text-muted'>{files.length} file{files.length === 1 ? "" : "s"}</p>
        </div>

        {canPreview && (
          <div className='flex shrink-0 border-2 border-ink' role="tablist">
            <button
              role="tab"
              aria-selected={tab === "code"}
              onClick={() => setTab("code")}
              className={`flex items-center gap-1 px-2.5 py-1 text-[12px] font-bold ${tab === "code" ? "bg-ink text-panel" : "bg-panel hover:bg-cream"}`}
            >
              <Code2 size={12} /> Code
            </button>
            <button
              role="tab"
              aria-selected={tab === "preview"}
              onClick={() => setTab("preview")}
              className={`flex items-center gap-1 border-l-2 border-ink px-2.5 py-1 text-[12px] font-bold ${tab === "preview" ? "bg-ink text-panel" : "bg-panel hover:bg-cream"}`}
            >
              <Eye size={12} /> Preview
            </button>
          </div>
        )}

        <button className='icon-btn' onClick={onClose} aria-label="Close code panel" title="Close">
          <X size={17} />
        </button>
      </div>

      {/* Toolbar: file tabs + actions */}
      <div className='flex shrink-0 items-stretch border-b-2 border-ink bg-panel'>
        {tab === "code" ? (
          <div className='no-scrollbar flex min-w-0 flex-1 overflow-x-auto'>
            {files.map((f, index) => (
              <button
                key={`${f?.name}-${index}`}
                onClick={() => setActiveFile(index)}
                className={`shrink-0 whitespace-nowrap border-r-2 border-ink px-3 py-2 font-mono text-[11.5px] font-medium
                  ${activeFile === index ? "bg-accent font-bold" : "hover:bg-cream"}`}
              >
                {f?.name}
              </button>
            ))}
          </div>
        ) : (
          <div className='flex min-w-0 flex-1 items-center gap-2 px-3'>
            <span className='h-2 w-2 bg-lime outline outline-[1.5px] outline-ink' />
            <span className='label text-[9.5px]'>Live preview · sandboxed</span>
          </div>
        )}

        <div className='flex shrink-0 items-center gap-0.5 border-l-2 border-ink px-1.5'>
          {tab === "code" ? (
            <>
              <button className='icon-btn h-7 w-7' onClick={handleCopy} title="Copy file" aria-label="Copy file">
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
              <button className='icon-btn h-7 w-7' onClick={() => file && downloadText(file.content || "", file.name || "file.txt")} title="Download file" aria-label="Download file">
                <Download size={14} />
              </button>
            </>
          ) : (
            <>
              <button className='icon-btn h-7 w-7' onClick={() => setPreviewKey(k => k + 1)} title="Reload preview" aria-label="Reload preview">
                <RefreshCw size={14} />
              </button>
              <button className='icon-btn h-7 w-7' onClick={openInNewTab} title="Open in new tab" aria-label="Open preview in new tab">
                <ExternalLink size={14} />
              </button>
            </>
          )}
          {canPreview && (
            <button className='icon-btn h-7 w-7' onClick={() => downloadText(previewDoc, "index.html", "text/html")} title="Download as single HTML file" aria-label="Download bundled HTML">
              <FileDown size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className='relative flex-1 overflow-hidden'>
        {tab === "preview" && canPreview ? (
          <iframe key={previewKey} title='preview' srcDoc={previewDoc} sandbox='allow-scripts allow-forms allow-modals' className='h-full w-full bg-white' />
        ) : (
          <Editor
            theme='orqiva-ink'
            beforeMount={defineTheme}
            language={detectLanguage(file?.name)}
            value={file?.content || ""}
            loading={<p className='label p-4 text-muted'>Loading editor…</p>}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'DM Mono', ui-monospace, monospace",
              wordWrap: "on",
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 14 },
              lineNumbers: "on",
              renderLineHighlight: "none",
            }}
          />
        )}
      </div>
    </div>
  )
}

function Artifact() {
  const dispatch = useDispatch()
  const { artifacts } = useSelector(state => state.message)
  const { artifactOpen } = useSelector(state => state.ui)
  const [mobileOpen, setMobileOpen] = useState(false)

  const artifact = artifacts?.[0]
  if (!artifact || !artifact.files?.length) return null

  return (
    <>
      {/* Mobile: floating trigger + drawer */}
      <button
        onClick={() => setMobileOpen(true)}
        className="btn btn-accent fixed bottom-36 right-4 z-30 px-3 py-2 text-[12.5px] lg:hidden"
      >
        <Code2 size={14} /> View code
      </button>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
              onClick={() => setMobileOpen(false)} className="fixed inset-0 z-50 bg-ink/50 lg:hidden" />
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.22, ease: "easeOut" }}
              className="fixed inset-y-0 right-0 z-50 w-[94vw] max-w-[560px] border-l-2 border-ink lg:hidden">
              <PanelContent key={artifact.id || artifact.title} artifact={artifact} onClose={() => setMobileOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop: side panel */}
      <AnimatePresence initial={false}>
        {artifactOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "min(46vw, 640px)", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className='hidden h-full shrink-0 overflow-hidden border-l-2 border-ink lg:block'
            aria-label="Generated code"
          >
            <div className='h-full w-[min(46vw,640px)]'>
              <PanelContent key={artifact.id || artifact.title} artifact={artifact} onClose={() => dispatch(setArtifactOpen(false))} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}

export default Artifact

const SERVER_URL = (import.meta.env.VITE_SERVER_URL || "").replace(/\/$/, "")

// The agent service returns gateway-relative links (/api/agent/files/...) for
// generated files. Point them at the gateway, not the frontend's own origin.
export const resolveUrl = (url) => {
  if (!url || typeof url !== "string") return url
  if (url.startsWith("/api/")) return `${SERVER_URL}${url}`
  return url
}

export const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const formatTime = (value) => {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export const formatDate = (value) => {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })
}

// Bucket conversations for the sidebar: Pinned, Today, Yesterday, ...
export const groupConversations = (conversations = []) => {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const day = 24 * 60 * 60 * 1000

  const groups = [
    { key: "pinned", label: "Pinned", items: [] },
    { key: "today", label: "Today", items: [] },
    { key: "yesterday", label: "Yesterday", items: [] },
    { key: "week", label: "Previous 7 days", items: [] },
    { key: "older", label: "Older", items: [] },
  ]
  const byKey = Object.fromEntries(groups.map(g => [g.key, g]))

  conversations.forEach((conv) => {
    if (conv.pinned) return byKey.pinned.items.push(conv)
    const time = new Date(conv.updatedAt || conv.createdAt || Date.now()).getTime()
    if (time >= startOfToday.getTime()) byKey.today.items.push(conv)
    else if (time >= startOfToday.getTime() - day) byKey.yesterday.items.push(conv)
    else if (time >= startOfToday.getTime() - 7 * day) byKey.week.items.push(conv)
    else byKey.older.items.push(conv)
  })

  return groups.filter(g => g.items.length > 0)
}

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const downloadText = (content, filename, type = "text/plain") => {
  downloadBlob(new Blob([content], { type: `${type};charset=utf-8` }), filename)
}

const slugify = (text = "chat") =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "chat"

export const exportConversationMarkdown = (title, messages = []) => {
  const lines = [`# ${title || "Orqiva chat"}`, "", `_Exported from Orqiva on ${new Date().toLocaleString()}_`, ""]
  messages.forEach((msg) => {
    lines.push(`## ${msg.role === "user" ? "You" : "Orqiva"}`, "")
    if (msg.attachment?.name) lines.push(`> 📎 ${msg.attachment.name}`, "")
    lines.push(msg.content || "", "")
    ;(msg.artifacts || []).forEach((artifact) => {
      ;(artifact.files || []).forEach((file) => {
        const lang = file.name?.split(".").pop() || ""
        lines.push(`**${file.name}**`, "", "```" + lang, file.content || "", "```", "")
      })
    })
  })
  downloadText(lines.join("\n"), `${slugify(title)}.md`, "text/markdown")
}

// Turn an artifact's files into one self-contained HTML document for the
// preview iframe. Handles both a bare body fragment and a full HTML document
// that links style.css / script.js (which can't resolve inside srcDoc).
export const buildPreviewDocument = (files = []) => {
  const find = (ext) => files.find(f => f.name?.toLowerCase().endsWith(ext))
  const html = files.find(f => f.name?.toLowerCase() === "index.html") || find(".html")
  if (!html) return null

  const css = files.filter(f => f.name?.toLowerCase().endsWith(".css")).map(f => f.content || "").join("\n")
  const js = files.filter(f => /\.m?js$/i.test(f.name || "")).map(f => f.content || "").join("\n")
  let content = html.content || ""

  // Drop local references that can't load inside the sandbox; we inline them.
  content = content
    .replace(/<link[^>]+href=["'](?!https?:|\/\/)[^"']+\.css["'][^>]*>/gi, "")
    .replace(/<script[^>]+src=["'](?!https?:|\/\/)[^"']+\.m?js["'][^>]*>\s*<\/script>/gi, "")

  const styleTag = css ? `<style>\n${css}\n</style>` : ""
  // Escape "</script" inside user code so it can't close the tag early.
  const scriptTag = js ? `<script>\n${js.replace(/<\/script/gi, "<\\/script")}\n</script>` : ""

  if (/<html[\s>]/i.test(content)) {
    content = /<\/head>/i.test(content) ? content.replace(/<\/head>/i, `${styleTag}</head>`) : styleTag + content
    content = /<\/body>/i.test(content) ? content.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${scriptTag}</body>`) : content + scriptTag
    return content
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${styleTag}
</head>
<body>
${content}
${scriptTag}
</body>
</html>`
}

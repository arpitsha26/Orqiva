import { getModel } from "../config/llmModels.js"
import { hasDocuments } from "../utils/docStore.js"

const KNOWN_AGENTS = ["chat", "search", "coding", "pdf", "ppt", "vision", "pdfRag", "imageAnalyzer"]

// Map a free-form router reply ("Coding.", " search\n") to a known agent.
const sanitizeChoice = (raw, options) => {
  const text = String(raw ?? "").toLowerCase()
  const words = text.match(/[a-z]+/g) || []
  const match = words.find(word => options.includes(word))
  return match || "chat"
}

export const router = async (state) => {

  // Uploaded files always decide the agent, whatever was selected in the UI.
  if (state.file) {
    if (state.file.mimetype === "application/pdf") {
      return { ...state, agent: "pdfRag" }
    }
    if (state.file.mimetype.startsWith("image/")) {
      return { ...state, agent: "imageAnalyzer" }
    }
  }

  if (state.agent && state.agent !== "auto") {
    return {
      ...state,
      agent: KNOWN_AGENTS.includes(state.agent) ? state.agent : "chat"
    }
  }

  const docsAvailable = await hasDocuments(state.conversationId, state.userId)

  const llm = await getModel("router")
  const prompt = `You are an agent router.

Available agents:

- chat
- search
- coding
- pdf
- ppt
- vision
${docsAvailable ? "- document\n" : ""}
Rules:

chat:
General conversation,
explanations,
learning,
questions.

search:
Current events,
latest information,
news,
recent developments,
internet lookup.

coding:
Generate code,
debug code,
build projects,
modify a previously generated project,
architecture,
API design.

pdf:
Requests to generate / create a PDF document.

ppt:
Requests to generate / create a presentation.

vision:
  Generate image,
  create image
${docsAvailable ? `
document:
  Questions about the PDF the user uploaded earlier in this conversation
  (summaries, facts, details "in the document / file / pdf").
` : ""}
Return ONLY one word:

chat
search
coding
pdf
ppt
vision
${docsAvailable ? "document\n" : ""}
User Query:
 ${state.prompt}
`

  const options = ["chat", "search", "coding", "pdf", "ppt", "vision", ...(docsAvailable ? ["document"] : [])]
  const response = await llm.invoke(prompt)
  const choice = sanitizeChoice(response.content, options)

  return {
    ...state,
    agent: choice === "document" ? "pdfRag" : choice
  }
}

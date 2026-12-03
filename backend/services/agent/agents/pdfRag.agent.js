import fs from "fs/promises"
import { PDFParse } from "pdf-parse"
import { getModel } from "../config/llmModels.js"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { ingestDocument, searchDocuments } from "../utils/docStore.js"

export const pdfRag = async (state) => {
  try {
    await checkAgentLimit(state.userId, "pdf")

    // New upload: extract, chunk, embed and store it for this conversation.
    if (state.file) {
      const buffer = await fs.readFile(state.file.path)
      const pdf = new PDFParse({ data: buffer })
      const result = await pdf.getText()
      await pdf.destroy?.()

      if (!result.text?.trim()) {
        return {
          ...state,
          aiResponse: "I couldn't extract any text from this PDF (it may be a scanned image)."
        }
      }

      await ingestDocument({
        text: result.text,
        fileName: state.file.originalname,
        userId: state.userId,
        conversationId: state.conversationId
      })
    }

    const question = state.prompt?.trim() || "Summarize this document."

    const relevantDocs = await searchDocuments({
      query: question,
      conversationId: state.conversationId,
      userId: state.userId,
      k: 5
    })

    if (!relevantDocs.length) {
      return {
        ...state,
        aiResponse: "There is no uploaded PDF in this conversation yet. Attach a PDF to ask questions about it."
      }
    }

    const context = relevantDocs
      .map(d => `[${d.fileName || "document"}]\n${d.text}`)
      .join("\n\n---\n\n")

    const llm = await getModel("pdf-rag")

    const messages = [
      new SystemMessage(`You are OrqivaAI PDF Assistant.

Rules:

- Answer ONLY from the uploaded PDF context.

- Never make up information.

- If the answer is not present in the PDF, reply:

"I couldn't find this information in the uploaded PDF."

- Use Markdown formatting.
`),

      new HumanMessage(`
Context:
${context}

Question: ${question}
`)
    ]

    const response = await llm.invoke(messages)
    await deductCredits(state.userId, "pdf")
    return {
      ...state,
      aiResponse: response.content
    }

  } catch (error) {
    console.log(error)
    return {
      ...state,
      aiResponse: error?.data?.message || "failed to analyze pdf"
    }
  }
  // Temp upload cleanup happens in the controller.
}

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import DocChunk from "../models/docChunk.model.js"
import { embeddings } from "../config/embeddings.js"

// Free replacement for Qdrant: chunks + embeddings live in MongoDB per conversation,
// and similarity search runs in JS. Fine for the document sizes a chat upload has.

const MAX_CHUNKS = 300

const cosine = (a, b) => {
    let dot = 0, na = 0, nb = 0
    const len = Math.min(a.length, b.length)
    for (let i = 0; i < len; i++) {
        dot += a[i] * b[i]
        na += a[i] * a[i]
        nb += b[i] * b[i]
    }
    return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0
}

export const ingestDocument = async ({ text, fileName, userId, conversationId }) => {
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200
    })
    const docs = (await splitter.createDocuments([text])).slice(0, MAX_CHUNKS)
    const texts = docs.map(d => d.pageContent).filter(t => t.trim())
    if (!texts.length) return 0

    const vectors = await embeddings.embedDocuments(texts)

    await DocChunk.insertMany(texts.map((chunk, i) => ({
        userId: String(userId),
        conversationId: String(conversationId),
        fileName,
        text: chunk,
        embedding: vectors[i]
    })))

    return texts.length
}

export const hasDocuments = async (conversationId, userId) => {
    if (!conversationId) return false
    return Boolean(await DocChunk.exists({ conversationId: String(conversationId), userId: String(userId) }))
}

export const searchDocuments = async ({ query, conversationId, userId, k = 5 }) => {
    const chunks = await DocChunk.find({
        conversationId: String(conversationId),
        userId: String(userId)
    }).select("text fileName embedding").lean()

    if (!chunks.length) return []

    const queryVector = await embeddings.embedQuery(query)

    return chunks
        .map(chunk => ({ ...chunk, score: cosine(queryVector, chunk.embedding) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k)
}

export const deleteConversationDocuments = async (conversationId) => {
    const { deletedCount } = await DocChunk.deleteMany({ conversationId: String(conversationId) })
    return deletedCount
}

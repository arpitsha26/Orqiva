import mongoose from "mongoose";

// One chunk of an uploaded PDF plus its embedding, scoped to a conversation.
const docChunkSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    conversationId: { type: String, required: true },
    fileName: String,
    text: String,
    embedding: [Number]
}, {
    timestamps: true
})

docChunkSchema.index({ conversationId: 1, userId: 1 })

const DocChunk = mongoose.model("DocChunk", docChunkSchema)
export default DocChunk

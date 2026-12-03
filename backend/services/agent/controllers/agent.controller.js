import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage, clearMemory } from "../config/memory.js"
import { getCredits } from "../utils/deductCredits.js"
import { internalHeaders } from "../utils/internalApi.js"
import { removeTempFile } from "../utils/removeTempFile.js"
import { deleteConversationFiles } from "../utils/fileStore.js"
import { deleteConversationDocuments } from "../utils/docStore.js"

const saveMessage = (payload, userId) =>
    axios.post(`${process.env.CHAT_SERVICE}/save-message`, payload, {
        headers: internalHeaders(userId)
    })

// Fail before doing any (paid-for) LLM work when the user can't afford it.
const ensureCredits = async (userId, agent) => {
    const account = await getCredits(userId)
    if (!account) return // auth unreachable: the post-run deduction still applies
    const required = agent === "auto" ? 1 : (account.cost?.[agent] ?? 1)
    if ((account.credits ?? 0) < required) {
        const error = new Error("Not enough credits")
        error.status = 402
        error.data = {
            message: "Not enough credits. Upgrade your plan to continue.",
            credits: account.credits,
            required
        }
        throw error
    }
}

export const agent=async (req,res,next) => {
    const file=req.file
    try {
        const {prompt="",conversationId,agent="auto"}=req.body
        const userId=req.headers["x-user-id"]

        if(!conversationId){
            return res.status(400).json({message:"conversationId is required"})
        }
        if(!prompt.trim() && !file){
            return res.status(400).json({message:"Message cannot be empty"})
        }

        await ensureCredits(userId,agent)

        try {
            await saveMessage({
                conversationId,
                role:"user",
                content:prompt,
                ...(file?{attachment:{name:file.originalname,mimetype:file.mimetype}}:{})
            },userId)
        } catch (error) {
            if(error?.response?.status===404){
                return res.status(404).json({message:"conversation not found"})
            }
            throw error
        }

        const result=await graph.invoke({
            prompt,conversationId,agent,userId,file
        })

        await addMessage(conversationId,"user",prompt)
        await addMessage(conversationId,"assistant",result.aiResponse)
        await saveMessage({
            conversationId,
            role:"assistant",
            content:result?.aiResponse,
            images:result?.images,
            artifacts:result?.artifacts,
            agent:result?.agent
        },userId)

        return res.status(200).json({
            answer:result?.aiResponse,
            images:result?.images,
            artifacts:result?.artifacts,
            agent:result?.agent
        })

    } catch (error) {
       next(error)
    } finally {
       await removeTempFile(file)
    }
}

// Internal: called by the chat service after a conversation is deleted.
export const cleanupConversation=async (req,res,next) => {
    try {
        const {id}=req.params
        const [files,chunks]=await Promise.all([
            deleteConversationFiles(id),
            deleteConversationDocuments(id),
            clearMemory(id)
        ])
        return res.status(200).json({success:true,files,chunks})
    } catch (error) {
        next(error)
    }
}

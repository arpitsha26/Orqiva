import express from "express"
import { createConversation, deleteAllConversations, deleteConversation, getConversations, getMessages, saveMessage, updateConversation } from "../controllers/chat.controller.js"
import requireInternal from "../middleware/internal.middleware.js"

const router=express.Router()

router.get("/create-conversation",createConversation)
router.get("/get-conversations",getConversations)
router.post("/update-conversation",updateConversation)
router.get("/get-messages/:conversationId",getMessages)
router.delete("/delete-conversation/:id",deleteConversation)
router.delete("/delete-all-conversations",deleteAllConversations)

// Internal (service-to-service) endpoints
router.post("/save-message",requireInternal,saveMessage)
export default router

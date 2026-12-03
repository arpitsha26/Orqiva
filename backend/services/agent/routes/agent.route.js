import express from "express"
import { agent, cleanupConversation } from "../controllers/agent.controller.js"
import { getFile } from "../controllers/file.controller.js"
import multer from "../config/multer.js"
import requireInternal from "../middleware/internal.middleware.js"

const router=express.Router()

router.post("/chat",multer.single("file"),agent)
router.get("/files/:id",getFile)

// Internal (service-to-service) endpoints
router.delete("/conversation/:id",requireInternal,cleanupConversation)

export default router

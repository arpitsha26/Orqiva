import express from "express"
import { deductCredits, getCredits, login, logOut, updateUserPayment } from "../controllers/auth.controller.js"
import requireInternal from "../middleware/internal.middleware.js"

const router=express.Router()

router.post("/login",login)
router.get("/logout",logOut)

// Internal (service-to-service) endpoints
router.post("/update-plan",requireInternal,updateUserPayment)
router.post("/deduct-credits",requireInternal,deductCredits)
router.get("/credits/:userId",requireInternal,getCredits)
export default router

import express from "express"
import { createOrder, getPaymentHistory, verifyPayment } from "../controllers/billing.controller.js"
const router=express.Router()
router.post("/create",createOrder)
router.post("/verify",verifyPayment)
router.get("/history",getPaymentHistory)

export default router

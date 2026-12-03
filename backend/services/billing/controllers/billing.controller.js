import axios from "axios"
import { PLANS } from "../config/Plans.js"
import razorpay from "../config/razorpay.js"
import Payment from "../models/payment.model.js"
import crypto from "crypto"
export const createOrder = async (req, res) => {
    try {
        const { plan } = req.body
        const userId = req.headers["x-user-id"]
        const selectedPlan = PLANS[plan]

        if (!selectedPlan || selectedPlan.amount <= 0) {
            return res.status(404).json({ message: "plan not found" })
        }

        const order = await razorpay.orders.create({
            amount: selectedPlan.amount * 100,
            currency: "INR",
            receipt: `receipt-${Date.now()}`
        })

        await Payment.create({
            userId,
            orderId: order.id,
            amount: selectedPlan.amount,
            credits: selectedPlan.credits,
            plan: selectedPlan.id,
            currency: order.currency,
            status: "created"
        })

        return res.status(200).json({ order, plan: selectedPlan })



    } catch (error) {
        return res.status(500).json({ message: `create order error ${error}` })
    }
}


const signaturesMatch = (expected, received) => {
    if (typeof received !== "string" || received.length !== expected.length) return false
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received))
}

export const verifyPayment = async (req,res) => {
    try {
        const userId = req.headers["x-user-id"]
        const {razorpay_order_id, razorpay_payment_id,razorpay_signature} = req.body

        const generateSignature=crypto
                               .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
                               .update(`${razorpay_order_id}|${razorpay_payment_id}`)
                               .digest("hex")

 if(!signaturesMatch(generateSignature, razorpay_signature)){
    return res.status(400).json({message:"Payment Verification Failed"})
 }

 const payment=await Payment.findOne({orderId:razorpay_order_id})

 if(!payment || payment.userId !== String(userId)){
    return res.status(404).json({message:"Payment Not Found"})
 }

 // Idempotent: a replayed verification must not credit the user twice.
 // The status flip is atomic so two concurrent verifications can't both pass.
 const claimed=await Payment.findOneAndUpdate(
    {_id:payment._id,status:{$ne:"paid"}},
    {status:"paid",paymentId:razorpay_payment_id},
    {new:true}
 )

 if(!claimed){
    return res.status(200).json({message:"Payment already verified",alreadyVerified:true})
 }

 try {
    await axios.post(`${process.env.AUTH_SERVICE}/update-plan`,
        {userId:payment.userId,plan:payment.plan,credits:payment.credits},
        {headers:{"x-internal-key":process.env.INTERNAL_API_KEY || ""}}
    )
 } catch (error) {
    // Roll back so the user can retry verification instead of losing the purchase.
    await Payment.updateOne({_id:payment._id},{status:"created"})
    throw error
 }

 return res.status(200).json({message:"Payment Verified"})

    } catch (error) {
 return res.status(500).json({message:`verify payment error ${error}`})
    }
}

export const getPaymentHistory = async (req,res) => {
    try {
        const userId = req.headers["x-user-id"]
        const payments = await Payment.find({userId})
            .sort({createdAt:-1})
            .select("_id plan amount credits currency status createdAt")
            .limit(50)
        return res.status(200).json(payments)
    } catch (error) {
        return res.status(500).json({message:`payment history error ${error}`})
    }
}

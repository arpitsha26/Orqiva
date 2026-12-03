import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import redis from "../config/redis.js"

const SESSION_TTL = 7 * 24 * 60 * 60

const COST = {
    chat: 1,
    search: 5,
    coding: 10,
    pdf: 10,
    ppt: 10,
    vision: 10
}

const sessionPayload = (user) => JSON.stringify({
    userId: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    plan: user.plan,
    credits: user.credits,
    totalCredits: user.totalCredits,
    planExpiresAt: user.planExpiresAt
})

// Keeps the cached session (read by the gateway for /api/me) in sync with the DB.
const refreshSession = async (user) => {
    const sessionId = await redis.get(`user-session-${user._id}`)
    if (!sessionId) return
    const ttl = await redis.ttl(`session-${sessionId}`)
    if (ttl <= 0) return
    await redis.set(`session-${sessionId}`, sessionPayload(user), "EX", ttl)
}

export const login = async (req, res) => {
    try {
        const { token } = req.body
        const decoded = await getAuth(app).verifyIdToken(token)
        let user = await User.findOne({
            firebaseUid: decoded.uid
        })

        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            })
        }

        const sessionId = crypto.randomUUID()
        await redis.set(`user-session-${user._id}`, sessionId, "EX", SESSION_TTL)
        await redis.set(`session-${sessionId}`, sessionPayload(user), "EX", SESSION_TTL)

        const isProduction = process.env.NODE_ENV === "production"

        res.cookie("session", sessionId, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            maxAge: SESSION_TTL * 1000,
            path: "/"
        })

        return res.status(200).json(user)

    } catch (error) {
        return res.status(500).json({ message: `login error ${error}` })
    }
}


export const logOut = async (req, res) => {
    try {
        const sessionId = req.cookies?.session
        if (sessionId) {
            await redis.del(`session-${sessionId}`)
        }

        const isProduction = process.env.NODE_ENV === "production"
        res.clearCookie("session", {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            path: "/"
        })
        return res.status(200).json({ message: "logout successfully" })
    } catch (error) {
        return res.status(500).json({ message: `logout error ${error}` })
    }
}


export const updateUserPayment = async (req, res) => {
    try {
        const { plan, credits, userId } = req.body
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        user.plan = plan
        user.credits += credits
        user.totalCredits += credits
        user.planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        await user.save()

        await refreshSession(user)

        return res.status(200).json({ success: true })

    } catch (error) {
        return res.status(500).json({ message: `update user payment error ${error}` })
    }
}


export const getCredits = async (req, res) => {
    try {
        const user = await User.findById(req.params.userId).select("credits totalCredits plan")
        if (!user) {
            return res.status(404).json({ message: "user not found" })
        }
        return res.status(200).json({
            credits: user.credits,
            totalCredits: user.totalCredits,
            plan: user.plan,
            cost: COST
        })
    } catch (error) {
        return res.status(500).json({ message: `get credits error ${error}` })
    }
}


export const deductCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body
        const requiredCredits = COST[agent] || 1

        // Atomic check-and-decrement so concurrent requests can't overdraw.
        const user = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: requiredCredits } },
            { $inc: { credits: -requiredCredits } },
            { new: true }
        )

        if (!user) {
            const exists = await User.exists({ _id: userId })
            return res.status(400).json({ message: exists ? "Not enough credits." : "user not found" })
        }

        await refreshSession(user)

        return res.status(200).json({ success: true, credits: user.credits })
    } catch (error) {
        return res.status(500).json({ message: `deduct credits error ${error}` })
    }
}

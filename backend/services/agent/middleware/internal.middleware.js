import "dotenv/config"
// Guards service-to-service endpoints with a shared secret (INTERNAL_API_KEY).
// If the key is not configured we allow the call (local dev) but warn once at startup.

const key = process.env.INTERNAL_API_KEY

if (!key) {
    console.warn("[security] INTERNAL_API_KEY is not set - internal endpoints are unprotected. Set it in production.")
}

const requireInternal = (req, res, next) => {
    if (!key) return next()
    if (req.headers["x-internal-key"] !== key) {
        return res.status(403).json({ message: "forbidden" })
    }
    next()
}

export default requireInternal

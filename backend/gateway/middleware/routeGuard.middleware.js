// Only expose the routes a browser is allowed to call. Everything else on the
// downstream services is internal (service-to-service) and must not be proxied.

const notFound = (res) => res.status(404).json({ message: "not found" })

// Express matches routes case-insensitively and tolerates repeated slashes, so
// compare a canonical form; otherwise "/SAVE-MESSAGE" would slip past a block.
const normalize = (path) => {
    let decoded = path
    try { decoded = decodeURIComponent(path) } catch { /* keep raw */ }
    return decoded.toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/"
}

export const allowOnly = (allowed) => (req, res, next) => {
    const path = normalize(req.path)
    const isAllowed = allowed.some(
        (route) => req.method === route.method && path === route.path
    )
    return isAllowed ? next() : notFound(res)
}

// Blocks a path and everything below it (e.g. "/conversation" also blocks "/conversation/123").
export const blockPaths = (blocked) => (req, res, next) => {
    const path = normalize(req.path)
    const isBlocked = blocked.some((b) => path === b || path.startsWith(`${b}/`))
    return isBlocked ? notFound(res) : next()
}

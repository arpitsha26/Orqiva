import proxy from "express-http-proxy"

export const proxyWithHeader = (serviceUrl) => {
    return proxy(serviceUrl, {
        // Allow larger uploads (PDFs / images) to pass through the gateway.
        limit: "25mb",
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            // Never trust identity / internal headers sent by the browser.
            delete proxyReqOpts.headers["x-user-id"]
            delete proxyReqOpts.headers["x-internal-key"]
            if (srcReq.user) {
                proxyReqOpts.headers["x-user-id"] = String(srcReq.user.userId)
            }
            return proxyReqOpts
        }
    })
}

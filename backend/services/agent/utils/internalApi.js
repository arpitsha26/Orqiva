// Headers for service-to-service calls (chat / auth). The internal key proves the
// caller is one of our services; x-user-id scopes the request to the end user.
export const internalHeaders = (userId) => ({
    "x-internal-key": process.env.INTERNAL_API_KEY || "",
    ...(userId ? { "x-user-id": String(userId) } : {})
})

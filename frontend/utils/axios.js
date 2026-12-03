import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_SERVER_URL,
    withCredentials: true
})

// Called when the gateway reports the session is gone, so the UI can drop back
// to the login screen instead of failing silently. Registered by App.jsx.
let onUnauthorized = null
export const setUnauthorizedHandler = (handler) => {
    onUnauthorized = handler
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error?.config?.url || ""
        const isAuthCall = url.includes("/api/auth/") || url.includes("/api/me")
        if (error?.response?.status === 401 && !isAuthCall && onUnauthorized) {
            onUnauthorized()
        }
        return Promise.reject(error)
    }
)

// Pull a human-readable message out of an axios error.
export const getErrorMessage = (error, fallback = "Request failed. Please try again.") => {
    const responseData = error?.response?.data
    return responseData?.message
        || responseData?.error?.message
        || (typeof responseData === "string" && responseData.length < 300 ? responseData : null)
        || error?.message
        || fallback
}

export default api

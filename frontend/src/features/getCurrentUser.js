import api from "../../utils/axios"

const getCurrentUser = async () => {
    try {
        const { data } = await api.get("/api/me", { timeout: 8000 })
        // Only treat a real user object as a session. If VITE_SERVER_URL is missing,
        // the request hits the Vite dev server, which answers 200 with index.html;
        // that string is truthy and would otherwise skip the login screen.
        if (!data || typeof data !== "object" || !(data._id || data.userId)) {
            console.warn("/api/me did not return a user. Is VITE_SERVER_URL set in frontend/.env?")
            return null
        }
        return data
    } catch (error) {
        console.log(error)
        return null
    }
}

export default getCurrentUser

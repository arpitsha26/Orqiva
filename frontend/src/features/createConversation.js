import api from "../../utils/axios"

// Throws on failure: returning a placeholder here used to let the composer
// send messages into a conversation that was never created.
export const createConversation = async () => {
    const { data } = await api.get("/api/chat/create-conversation")
    return data
}

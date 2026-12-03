import api from "../../utils/axios"

// Throws on failure so the caller can roll back the optimistic removal.
export const deleteConversation = async (id) => {
    const { data } = await api.delete(`/api/chat/delete-conversation/${id}`)
    return data
}

export const deleteAllConversations = async () => {
    const { data } = await api.delete("/api/chat/delete-all-conversations")
    return data
}

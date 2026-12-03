import api from "../../utils/axios"

// Throws on failure so the billing drawer can tell the user what happened.
export const verifyPayment = async (payload) => {
    const { data } = await api.post("/api/billing/verify", payload)
    return data
}

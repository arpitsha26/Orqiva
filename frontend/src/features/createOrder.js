import api from "../../utils/axios"

// Throws on failure so the billing drawer can show the error.
export const createOrder = async (plan) => {
    const { data } = await api.post("/api/billing/create", { plan })
    return data
}

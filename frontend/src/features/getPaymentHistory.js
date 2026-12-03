import api from "../../utils/axios"

export const getPaymentHistory = async () => {
    try {
        const { data } = await api.get("/api/billing/history")
        return Array.isArray(data) ? data : []
    } catch (error) {
        console.log(error)
        return []
    }
}

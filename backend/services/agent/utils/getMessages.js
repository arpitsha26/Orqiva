import axios from "axios"
import { internalHeaders } from "./internalApi.js"

export const getMessages=async (conversationId,userId)=>{
    try {
       const {data}=await axios.get(`${process.env.CHAT_SERVICE}/get-messages/${conversationId}`,{
        headers:internalHeaders(userId)
       })
       return Array.isArray(data)?data:[]
    } catch (error) {
        console.log(`get messages error: ${error?.response?.data?.message || error.message}`)
        return []
    }
}

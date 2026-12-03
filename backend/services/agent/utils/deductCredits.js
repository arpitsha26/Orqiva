import axios from "axios"
import { internalHeaders } from "./internalApi.js"

export const deductCredits=async (userId,agent)=>{
    try {
       const {data}=await axios.post(`${process.env.AUTH_SERVICE}/deduct-credits`,{userId,agent},{
        headers:internalHeaders()
       })
       return data
    } catch (error) {
        console.error(`deduct credits failed (user ${userId}, agent ${agent}): ${error?.response?.data?.message || error.message}`)
        return null
    }
}

// Returns { credits, totalCredits, plan, cost } or null if the auth service is unreachable.
export const getCredits=async (userId)=>{
    try {
       const {data}=await axios.get(`${process.env.AUTH_SERVICE}/credits/${userId}`,{
        headers:internalHeaders()
       })
       return data
    } catch (error) {
        console.error(`get credits failed (user ${userId}): ${error?.response?.data?.message || error.message}`)
        return null
    }
}

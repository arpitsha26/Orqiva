import redis from "./redis.js"
import { getMessages } from "../utils/getMessages.js"

const TTL = 24 * 60 * 60
const MAX_MESSAGES = 20

export const getMemory=async (conversationId,userId)=>{
    const key=`messages-${conversationId}`
    const cached=await redis.get(key)
    if(cached){
        return JSON.parse(cached)
    }

    const messages=(await getMessages(conversationId,userId))
        .slice(-MAX_MESSAGES)
        .map(({role,content})=>({role,content}))
    await redis.set(key,JSON.stringify(messages),"EX",TTL)

    return messages
}

export const addMessage=async (conversationId,role,content)=>{
     const key=`messages-${conversationId}`
     const rawMessages=await redis.get(key)
     const messages=rawMessages?JSON.parse(rawMessages):[]
     messages.push({
        role,content
     })

     while(messages.length>MAX_MESSAGES){
        messages.shift()
     }

     await redis.set(key,JSON.stringify(messages),"EX",TTL)
}

export const clearMemory=async (conversationId)=>{
    await redis.del(`messages-${conversationId}`)
}

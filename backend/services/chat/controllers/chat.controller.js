import mongoose from "mongoose"
import Conversation from "../models/coversation.model.js"
import Message from "../models/message.model.js"

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id)

// Returns the conversation only if it belongs to the requesting user.
const findOwnedConversation = async (id, userId) => {
  if (!userId || !isValidId(id)) return null
  return Conversation.findOne({ _id: id, userId })
}

// Ask the agent service to drop files / document chunks for deleted conversations.
// Fire-and-forget: a failure here must never fail the delete itself.
const notifyAgentCleanup = (conversationIds) => {
  if (!process.env.AGENT_SERVICE) return
  for (const id of conversationIds) {
    fetch(`${process.env.AGENT_SERVICE}/conversation/${id}`, {
      method: "DELETE",
      headers: { "x-internal-key": process.env.INTERNAL_API_KEY || "" }
    }).catch((error) => console.log(`agent cleanup failed for ${id}: ${error}`))
  }
}

export const createConversation=async (req,res) => {
  try {
    const userId=req.headers["x-user-id"]
    const conversation=await Conversation.create({
        userId:userId
    })

    return res.status(200).json(conversation)
  } catch (error) {
     return res.status(500).json({message:`create conversation error ${error}`})
  }
}

export const getConversations=async (req,res) => {
  try {
    const userId=req.headers["x-user-id"]
    const conversations=await Conversation.find({
        userId:userId
    }).sort({pinned:-1,updatedAt:-1})

    return res.status(200).json(conversations)
  } catch (error) {
     return res.status(500).json({message:`get conversation error ${error}`})
  }
}

export const updateConversation=async (req,res) => {
  try {
    const userId=req.headers["x-user-id"]
    const {id,title,pinned}=req.body

    const update={}
    if(typeof title==="string" && title.trim()){
      update.title=title.trim().slice(0,120)
    }
    if(typeof pinned==="boolean"){
      update.pinned=pinned
    }

    if(!userId || !isValidId(id)){
      return res.status(404).json({message:"conversation not found"})
    }

    // Pinning / renaming should not bump the conversation to the top of "recents".
    const conversation=await Conversation.findOneAndUpdate(
      {_id:id,userId},
      update,
      {new:true,timestamps:false}
    )

    if(!conversation){
      return res.status(404).json({message:"conversation not found"})
    }

    return res.status(200).json(conversation)
  } catch (error) {
     return res.status(500).json({message:`update conversation error ${error}`})
  }
}

export const deleteConversation=async (req,res) => {
  try {
    const userId=req.headers["x-user-id"]
    const {id}=req.params
    const conversation=await findOwnedConversation(id,userId)
    if(!conversation){
      return res.status(404).json({message:"conversation not found"})
    }

    await Message.deleteMany({conversationId:conversation._id})
    await Conversation.deleteOne({_id:conversation._id})
    notifyAgentCleanup([String(conversation._id)])

    return res.status(200).json({success:true,id:String(conversation._id)})
  } catch (error) {
    return res.status(500).json({message:`delete conversation error ${error}`})
  }
}

export const deleteAllConversations=async (req,res) => {
  try {
    const userId=req.headers["x-user-id"]
    if(!userId){
      return res.status(401).json({message:"unauthorized"})
    }

    const conversations=await Conversation.find({userId}).select("_id")
    const ids=conversations.map(c=>c._id)

    await Message.deleteMany({conversationId:{$in:ids}})
    const result=await Conversation.deleteMany({_id:{$in:ids}})
    notifyAgentCleanup(ids.map(String))

    return res.status(200).json({success:true,deleted:result.deletedCount})
  } catch (error) {
    return res.status(500).json({message:`delete all conversations error ${error}`})
  }
}

export const saveMessage=async (req,res) => {
    try {
        const userId=req.headers["x-user-id"]
        const {conversationId,role,content,images,artifacts,agent,attachment}=req.body

        if(!isValidId(conversationId)){
          return res.status(404).json({message:"conversation not found"})
        }

        const filter={_id:conversationId}
        if(userId){
          filter.userId=userId
        }
        // Touch updatedAt so the conversation moves to the top of "recents".
        const conversation=await Conversation.findOneAndUpdate(filter,{$set:{updatedAt:new Date()}})
        if(!conversation){
          return res.status(404).json({message:"conversation not found"})
        }

        const message=await Message.create({
            conversationId,
            content,
            role,
            images,
            artifacts,
            agent,
            attachment
        })
        return res.status(200).json(message)
    } catch (error) {
        return res.status(500).json({message:`save message error ${error}`})
    }
}

export const getMessages=async (req,res) => {
    try {
        const userId=req.headers["x-user-id"]
        const conversation=await findOwnedConversation(req.params.conversationId,userId)
        if(!conversation){
          return res.status(404).json({message:"conversation not found"})
        }

        const messages=await Message.find({
            conversationId:conversation._id
        }).sort({createdAt:1})
        return res.status(200).json(messages)
    } catch (error) {
        return res.status(500).json({message:`get messages error ${error}`})
    }
}

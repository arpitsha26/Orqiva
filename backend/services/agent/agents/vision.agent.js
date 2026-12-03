import { getModel } from "../config/llmModels.js"
import axios from "axios"
import { saveFile, fileUrl, downloadUrl } from "../utils/fileStore.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
export const visionAgent=async (state) => {

    try {
        await checkAgentLimit(state.userId,"image")
         const llm=await getModel("image")
    const res=await llm.invoke(`
        You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:

- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt.

User Request:
${state.prompt}

        `)

const prompt=String(res.content).trim().slice(0,1500)

// Pollinations is a free image generation API (no key required).
const imageUrl=`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`

const imageRes=await axios.get(imageUrl,{responseType:"arraybuffer",timeout:120000})
const contentType=imageRes.headers["content-type"]?.startsWith("image/")?imageRes.headers["content-type"]:"image/png"
const buffer=Buffer.from(imageRes.data)
const ext=contentType.split("/")[1]?.split(";")[0] || "png"

const fileId=await saveFile({
    buffer,
    filename:`image-${Date.now()}.${ext}`,
    contentType,
    userId:state.userId,
    conversationId:state.conversationId
})
await deductCredits(state.userId,"vision")

return {
    ...state,
    aiResponse:`
![Generated Image](${fileUrl(fileId)})

📥 [Download Image](${downloadUrl(fileId)})`
}
    } catch (error) {
       console.log(error)
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to generate image"
        }
    }
}

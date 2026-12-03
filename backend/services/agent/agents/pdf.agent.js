import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { saveFile, downloadUrl } from "../utils/fileStore.js"
import { parseJson } from "../utils/parseJson.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"

const safeFileName = (title, ext) =>
    `${String(title || "document").replace(/[^a-zA-Z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "document"}.${ext}`

export const pdfAgent=async (state) => {
    try {
        await checkAgentLimit(state.userId,"pdf")

        const llm=await getModel("pdf")
        const prompt=`
        You are an expert document writer.

Return ONLY valid JSON.

Do NOT return markdown.

Do NOT return explanations.

Structure:

{
"title":"",
"subtitle":"",
"sections":[
{
"heading":"",
"points":[]
}
]
}

Generate 4-8 sections.

Each section should have 3-6 concise bullet points.

Topic:

${state.prompt}
        `

        const res=await llm.invoke(prompt)
        const data=parseJson(res.content)

        const pdfBuffer=await generatePdf(data)

        const fileId=await saveFile({
            buffer:pdfBuffer,
            filename:safeFileName(data.title,"pdf"),
            contentType:"application/pdf",
            userId:state.userId,
            conversationId:state.conversationId
        })
        await deductCredits(state.userId,"pdf")

        return {
          ...state,
          aiResponse:`# PDF Generated

**${data.title}**

📥 [Download PDF](${downloadUrl(fileId)})`
        }

    } catch (error) {
       console.log(error)
         return {
            ...state,
            aiResponse:error?.data?.message || error?.message || "failed to generate pdf"
        }
    }
}

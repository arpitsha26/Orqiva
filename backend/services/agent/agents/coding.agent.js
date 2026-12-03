import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { getMessages } from "../utils/getMessages.js"
import { parseJson } from "../utils/parseJson.js"

const INTENTS = [
    "CODE_GENERATION",
    "CODE_REVIEW",
    "CODE_EXPLANATION",
    "DEBUGGING",
    "OPTIMIZATION",
    "CONVERSION",
    "DOCUMENTATION"
]

const MAX_CONTEXT_CHARS = 30000

// Latest generated project in this conversation, so follow-ups ("make the button blue")
// edit it instead of starting from scratch.
const getPreviousProject = async (conversationId, userId) => {
    const messages = await getMessages(conversationId, userId)
    const last = [...messages].reverse().find(m => m?.artifacts?.length && m.artifacts[0]?.files?.length)
    return last?.artifacts?.[0] || null
}

const formatProject = (project) => {
    let budget = MAX_CONTEXT_CHARS
    const parts = []
    for (const file of project.files) {
        const content = String(file.content || "")
        if (budget <= 0) break
        const slice = content.slice(0, budget)
        budget -= slice.length
        parts.push(`--- ${file.name} ---\n${slice}${slice.length < content.length ? "\n/* ...truncated... */" : ""}`)
    }
    return parts.join("\n\n")
}

const normalizeIntent = (raw) => {
    const text = String(raw ?? "").toUpperCase()
    return INTENTS.find(intent => text.includes(intent)) || "CODE_GENERATION"
}

export const codingAgent=async (state) => {
try {
   await checkAgentLimit(state.userId,"coding")
   const intentLlm=await getModel("intent")
   const llm=await getModel("coding")

   const previousProject=await getPreviousProject(state.conversationId,state.userId)

   const intentRes=await intentLlm.invoke(`
    You are an intent classifier.

Return ONLY one of these values.

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION
${previousProject ? `
A project was already generated in this conversation. If the user asks to change, add to,
restyle, fix or otherwise modify that project, return CODE_GENERATION.
` : ""}
User Request:
${state.prompt}
    `)
    const intent=normalizeIntent(intentRes.content)

    if(intent=="CODE_GENERATION"){
        const projectContext=previousProject?`
Current project files — modify them according to the request; return the full updated files
(include every file of the project, changed or not):

${formatProject(previousProject)}
`:""

        const prompt=`
        You are OrqivaAI Coding Agent.

Generate the requested project.

Default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested.

Rules:

- Responsive
- Modern UI
- CSS Variables
- Flexbox/Grid
- Smooth Scroll
- Hover Effects
- Beautiful spacing
- Single page unless user asks otherwise.

IMAGES
=========================

Always use real Unsplash images.

Never use placeholders.

Return ONLY valid JSON.

Schema:

{
  "files":[
    {
      "name":"index.html",
      "content":"..."
    },
    {
      "name":"style.css",
      "content":"..."
    },
    {
      "name":"script.js",
      "content":"..."
    }
  ]
}

Rules:

- Output must start with {
- Output must end with }
- No markdown
- No explanation
- No extra text
- No \`\`\`
- Never mention intent
${projectContext}
User Request:
${state.prompt}
        `
        const res=await llm.invoke(prompt)
        const data=parseJson(res.content)
        const files=Array.isArray(data.files)?data.files.filter(f=>f?.name):[]
        if(!files.length){
            throw new Error("The model returned no files. Please try again.")
        }
        await deductCredits(state.userId,"coding")

        return {
            ...state,
            aiResponse:previousProject?"Project updated successfully.":"Code Generated Successfully.",
            artifacts:[
                {
                    id:Date.now(),
                    type:"Project",
                    files,
                    title:previousProject?.title || state.prompt
                }
            ]
        }
    }

    const res=await llm.invoke(`
        The user's request is:

${intent}

Return Markdown only.

Never generate project files.

Use headings like:

# Overview

## Explanation

## Problems

## Improvements

## Best Practices

## Optimized Code (if needed)

User Request:

${state.prompt}
        `)

   const data=res.content
   await deductCredits(state.userId,"coding")

   return {
    ...state,
    aiResponse:data,
    artifacts:[]
   }
} catch (error) {
   console.log(error)
         return {
            ...state,
            aiResponse:error?.data?.message || error?.message || "failed to generate code",
            artifacts:[]
        }
}

}

import dotenv from "dotenv"
dotenv.config()
import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatOpenRouter } from "@langchain/openrouter";

// Models are created lazily so a missing optional key (e.g. OpenRouter) doesn't crash startup.
const cache = {}
const lazy = (name, create) => () => (cache[name] ??= create())

const groq = lazy("groq", () => new ChatGroq({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b"
}))

const gemini = lazy("gemini", () => new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash"
}))

const openrouter = lazy("openrouter", () => new ChatOpenRouter({
    model: process.env.OPENROUTER_MODEL || "deepseek/deepseek-chat",
    temperature: 0,
    maxTokens: Number(process.env.OPENROUTER_MAX_TOKENS) || 16000
}))

const providers = { groq, gemini, openrouter }

const codingModel = () => {
    const provider = (process.env.CODING_PROVIDER || "groq").toLowerCase()
    return (providers[provider] || groq)()
}

export const getModel=async (agent)=>{
    switch (agent) {
        case "coding":
           return codingModel();
        case "imageAnalyzer":
           return gemini();
        default:
            return groq();
    }
}

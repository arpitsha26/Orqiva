// LLMs often wrap JSON in ```json fences or add a sentence before/after it.
// Strip fences and parse the outermost {...} block.
export const parseJson = (raw) => {
    const text = (typeof raw === "string" ? raw : Array.isArray(raw)
        ? raw.map(part => (typeof part === "string" ? part : part?.text || "")).join("")
        : String(raw ?? "")).trim()

    const unfenced = text.replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "").trim()

    try {
        return JSON.parse(unfenced)
    } catch {
        const start = unfenced.indexOf("{")
        const end = unfenced.lastIndexOf("}")
        if (start === -1 || end <= start) {
            throw new Error("Model did not return valid JSON. Please try again.")
        }
        try {
            return JSON.parse(unfenced.slice(start, end + 1))
        } catch {
            throw new Error("Model returned malformed JSON. Please try again.")
        }
    }
}

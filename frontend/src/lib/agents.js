import { Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Zap, FileSearch, ScanEye } from 'lucide-react'

// Agents the user can pick in the composer. `cost` mirrors the credit table in
// the auth service; search also runs the chat agent afterwards (+1).
export const AGENTS = [
  { id: "auto", label: "Auto", icon: Zap, color: "bg-accent", cost: "1–10", hint: "Routes your request to the best agent" },
  { id: "chat", label: "Chat", icon: MessageSquare, color: "bg-sky", cost: "1", hint: "Conversation, explanations, ideas" },
  { id: "search", label: "Search", icon: Globe, color: "bg-lime", cost: "6", hint: "Live web results with sources" },
  { id: "coding", label: "Coding", icon: Code2, color: "bg-pink", cost: "10", hint: "Build, debug and review code" },
  { id: "pdf", label: "PDF", icon: FileText, color: "bg-peach", cost: "10", hint: "Generate a downloadable PDF" },
  { id: "ppt", label: "PPT", icon: Presentation, color: "bg-lilac", cost: "10", hint: "Generate a PowerPoint deck" },
  { id: "vision", label: "Vision", icon: ImageIcon, color: "bg-sky", cost: "10", hint: "Generate an image" },
]

// Agents that only the router picks (from file uploads), shown as message badges.
const ROUTED_ONLY = {
  pdfRag: { id: "pdfRag", label: "PDF Q&A", icon: FileSearch, color: "bg-peach" },
  imageAnalyzer: { id: "imageAnalyzer", label: "Image Analysis", icon: ScanEye, color: "bg-lilac" },
}

export const getAgent = (id) =>
  AGENTS.find(a => a.id === id) || ROUTED_ONLY[id] || null

export const SUGGESTIONS = [
  { agent: "coding", title: "Build a landing page", prompt: "Build a responsive landing page for a coffee shop with a hero, menu and contact section" },
  { agent: "search", title: "What's new in AI", prompt: "What are the most important AI announcements this week?" },
  { agent: "ppt", title: "Make a pitch deck", prompt: "Create a presentation on how Redis caching speeds up web apps" },
  { agent: "chat", title: "Explain a concept", prompt: "Explain how microservices communicate, with a simple example" },
]

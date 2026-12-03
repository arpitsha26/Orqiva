import express from "express"
import dotenv from "dotenv"
import proxy from "express-http-proxy"
dotenv.config()
import cors from "cors"
import cookieParser from "cookie-parser"
import { getCurrentUser } from "./controllers/user.controller.js"
import protect from "./middleware/auth.middleware.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import { allowOnly, blockPaths } from "./middleware/routeGuard.middleware.js"
import morgan from "morgan"
const port =process.env.PORT

const app=express()
app.use(cors({
    origin:process.env.FRONTEND_URL,
    credentials:true
}))
app.use(morgan("dev"))
app.use(cookieParser())

// Browsers may only reach login/logout on the auth service. Internal endpoints
// (update-plan, deduct-credits, credits) are service-to-service only.
app.use("/api/auth",allowOnly([
    { method: "POST", path: "/login" },
    { method: "GET", path: "/logout" }
]),proxyWithHeader(process.env.AUTH_SERVICE))
app.use("/api/chat",protect,blockPaths(["/save-message"]),proxyWithHeader(process.env.CHAT_SERVICE))
app.use("/api/agent",protect,blockPaths(["/conversation"]),proxyWithHeader(process.env.AGENT_SERVICE))
app.use("/api/billing",protect,proxyWithHeader(process.env.BILLING_SERVICE))
app.get("/api/me",protect,getCurrentUser)
app.get("/",(req,res)=>{
    res.json({message:"hello from gateway v5"})
})

app.listen(port,()=>{
    console.log(`gateway started at ${port}`)
})

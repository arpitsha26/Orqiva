import { findFile, openFileStream } from "../utils/fileStore.js"

export const getFile=async (req,res,next) => {
    try {
        const userId=req.headers["x-user-id"]
        const file=await findFile(req.params.id)

        if(!file || !userId || file.metadata?.userId!==String(userId)){
            return res.status(404).json({message:"file not found"})
        }

        const filename=file.filename || "file"
        const asciiName=filename.replace(/[^\x20-\x7E]/g,"_").replace(/"/g,"")
        const disposition=req.query.download ? "attachment" : "inline"

        res.setHeader("Content-Type",file.metadata?.contentType || "application/octet-stream")
        res.setHeader("Content-Length",file.length)
        res.setHeader("Content-Disposition",`${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}`)
        res.setHeader("Cache-Control","private, max-age=86400")
        res.setHeader("X-Content-Type-Options","nosniff")

        const stream=openFileStream(file._id)
        stream.on("error",next)
        stream.pipe(res)
    } catch (error) {
        next(error)
    }
}

import fs from "fs"
import path from "path"
import multer from "multer"
const uploadDir = path.resolve("./temp")

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}

// Keep only safe characters from the user-supplied name (no path separators etc.).
const sanitizeName = (name = "file") =>
    path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "file"

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, uploadDir)
    },
    filename(req, file, cb) {
        cb(null, `${Date.now()}-${crypto.randomUUID()}-${sanitizeName(file.originalname)}`)
    },
})

const fileFilter = (req, file, cb) => {
    if (file.mimetype == "application/pdf" || file.mimetype.startsWith("image/")) {
        cb(null, true)
    } else {
        const error = new Error("Only PDF and Images are allowed.")
        error.status = 400
        cb(error)
    }
}


export default multer({
    storage, fileFilter, limits: {
        fileSize: 20 * 1024 * 1024
    }
})

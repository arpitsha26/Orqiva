import fs from "fs/promises"

// Deletes an uploaded temp file; ignores "already removed".
export const removeTempFile = async (file) => {
    if (!file?.path) return
    try {
        await fs.unlink(file.path)
    } catch (error) {
        if (error.code !== "ENOENT") console.log(`temp cleanup failed: ${error.message}`)
    }
}

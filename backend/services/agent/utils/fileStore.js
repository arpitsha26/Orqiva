import mongoose from "mongoose"

// Generated files (PDF / PPT / images) are stored in MongoDB GridFS instead of S3.
// Works on the free Atlas tier and links never expire.

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "files" })

const toObjectId = (id) => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null

export const saveFile = ({ buffer, filename, contentType, userId, conversationId }) => {
    return new Promise((resolve, reject) => {
        const upload = bucket().openUploadStream(filename, {
            metadata: {
                userId: String(userId),
                conversationId: String(conversationId),
                contentType
            }
        })
        upload.on("error", reject)
        upload.on("finish", () => resolve(String(upload.id)))
        upload.end(buffer)
    })
}

export const findFile = async (id) => {
    const _id = toObjectId(id)
    if (!_id) return null
    const [file] = await bucket().find({ _id }).limit(1).toArray()
    return file || null
}

export const openFileStream = (id) => bucket().openDownloadStream(toObjectId(id))

export const deleteConversationFiles = async (conversationId) => {
    const files = await bucket().find({ "metadata.conversationId": String(conversationId) }).toArray()
    await Promise.all(files.map(file => bucket().delete(file._id)))
    return files.length
}

// Relative URLs; the frontend resolves /api/... against the gateway URL.
export const fileUrl = (id) => `/api/agent/files/${id}`
export const downloadUrl = (id) => `/api/agent/files/${id}?download=1`

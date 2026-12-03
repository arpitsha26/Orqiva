import api from '../../utils/axios'
import { auth } from '../../utils/firebase'

async function logOut() {
    try {
        await api.get("/api/auth/logout")
    } catch (error) {
        console.log(error)
    }
    try {
        await auth?.signOut()
    } catch (error) {
        console.log(error)
    }
}

export default logOut

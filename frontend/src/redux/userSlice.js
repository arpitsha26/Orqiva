import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
    name: "user",
    initialState: {
        userData: null,
        // false until the first /api/me check finishes, so the login screen
        // doesn't flash for users who already have a session.
        authChecked: false
    },
    reducers: {
        setUserdata: (state, action) => {
            state.userData = action.payload
        },
        setAuthChecked: (state, action) => {
            state.authChecked = action.payload
        },
        setCredits: (state, action) => {
            if (state.userData) state.userData.credits = action.payload
        }
    }

})

export const { setUserdata, setAuthChecked, setCredits } = userSlice.actions
export default userSlice.reducer

// /api/login returns a Mongo document (_id) while /api/me returns the session (userId).
export const selectUserId = (state) => state.user.userData?._id || state.user.userData?.userId || null

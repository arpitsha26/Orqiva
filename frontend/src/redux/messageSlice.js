import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
  name: "message",
  initialState: {
    messages: [],
    artifacts: [],
    isLoading: false,
    isFetching: false
  },
  reducers: {
    setMessages: (state, action) => {
      state.messages = Array.isArray(action.payload) ? action.payload : []
    },
    addMessage: (state, action) => {
      state.messages.push({ createdAt: new Date().toISOString(), ...action.payload })
    },
    setArtifacts: (state, action) => {
      state.artifacts = Array.isArray(action.payload) ? action.payload : []
    },
    setIsLoading: (state, action) => {
      state.isLoading = action.payload
    },
    setIsFetching: (state, action) => {
      state.isFetching = action.payload
    },
    clearChat: (state) => {
      state.messages = []
      state.artifacts = []
      state.isFetching = false
    }
  }

})

export const { setMessages, addMessage, setArtifacts, setIsLoading, setIsFetching, clearChat } = messageSlice.actions
export default messageSlice.reducer

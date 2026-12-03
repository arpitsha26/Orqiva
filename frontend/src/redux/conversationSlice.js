import { createSlice } from "@reduxjs/toolkit";

const conversationSlice = createSlice({
  name: "conversation",
  initialState: {
    conversations: [],
    selectedConversation: null,
    isLoaded: false
  },
  reducers: {
    setConversations: (state, action) => {
      state.conversations = Array.isArray(action.payload) ? action.payload : []
      state.isLoaded = true
    },
    addConversation: (state, action) => {
      if (!action.payload?._id) return
      state.conversations = state.conversations.filter(c => c._id !== action.payload._id)
      state.conversations.unshift(action.payload)
    },
    setSelectedConversation: (state, action) => {
      state.selectedConversation = action.payload
    },

    setConvTitle: (state, action) => {
      const { title, conversationId } = action.payload
      state.conversations = state.conversations.map((conv) => (
        conv._id == conversationId ? (
          { ...conv, title }
        ) : conv
      ))

      if (state.selectedConversation?._id == conversationId) {
        state.selectedConversation = { ...state.selectedConversation, title }
      }
    },

    // Merge arbitrary fields (title, pinned, ...) into one conversation.
    patchConversation: (state, action) => {
      const { conversationId, changes } = action.payload
      state.conversations = state.conversations.map((conv) => (
        conv._id === conversationId ? { ...conv, ...changes } : conv
      ))
      if (state.selectedConversation?._id === conversationId) {
        state.selectedConversation = { ...state.selectedConversation, ...changes }
      }
    },

    // Move a conversation to the top of the list (after it receives a message).
    touchConversation: (state, action) => {
      const index = state.conversations.findIndex(c => c._id === action.payload)
      if (index <= 0) return
      const [conv] = state.conversations.splice(index, 1)
      state.conversations.unshift({ ...conv, updatedAt: new Date().toISOString() })
    },

    removeConversation: (state, action) => {
      state.conversations = state.conversations.filter(c => c._id !== action.payload)
      if (state.selectedConversation?._id === action.payload) {
        state.selectedConversation = null
      }
    },

    resetConversations: (state) => {
      state.conversations = []
      state.selectedConversation = null
      state.isLoaded = false
    }
  }

})

export const {
  setConversations,
  addConversation,
  setSelectedConversation,
  setConvTitle,
  patchConversation,
  touchConversation,
  removeConversation,
  resetConversations
} = conversationSlice.actions
export default conversationSlice.reducer

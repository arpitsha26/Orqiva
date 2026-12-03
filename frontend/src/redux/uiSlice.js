import { createSlice } from "@reduxjs/toolkit";

// Cross-component UI state: the composer draft (so empty-state suggestions can
// prefill it), the selected agent, and panel visibility.
const uiSlice = createSlice({
  name: "ui",
  initialState: {
    draft: "",
    draftVersion: 0,
    selectedAgent: "auto",
    // Conversation created locally by the composer; its messages are already in
    // the store, so ChatArea must not refetch (and wipe) them.
    freshConversationId: null,
    billingOpen: false,
    sidebarOpen: false,
    artifactOpen: true
  },
  reducers: {
    setDraft: (state, action) => {
      state.draft = action.payload
      state.draftVersion += 1
    },
    setSelectedAgent: (state, action) => {
      state.selectedAgent = action.payload
    },
    setFreshConversationId: (state, action) => {
      state.freshConversationId = action.payload
    },
    setBillingOpen: (state, action) => {
      state.billingOpen = action.payload
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload
    },
    setArtifactOpen: (state, action) => {
      state.artifactOpen = action.payload
    }
  }
})

export const {
  setDraft,
  setSelectedAgent,
  setFreshConversationId,
  setBillingOpen,
  setSidebarOpen,
  setArtifactOpen
} = uiSlice.actions
export default uiSlice.reducer

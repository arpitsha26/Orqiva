import { useEffect } from 'react'
import Nav from './Nav'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { useDispatch, useSelector } from 'react-redux'
import getMessages from '../features/getMessages'
import { clearChat, setArtifacts, setIsFetching, setMessages } from '../redux/messageSlice'
import { setFreshConversationId } from '../redux/uiSlice'

function ChatArea() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { freshConversationId } = useSelector(state => state.ui)
  const dispatch = useDispatch()
  const conversationId = selectedConversation?._id

  useEffect(() => {
    // New chat: nothing selected, so clear anything left from the previous one.
    if (!conversationId) {
      dispatch(clearChat())
      return
    }

    // Created by the composer a moment ago: its messages are already local.
    if (conversationId === freshConversationId) return
    dispatch(setFreshConversationId(null))

    let cancelled = false
    const getMesg = async () => {
      dispatch(clearChat())
      dispatch(setIsFetching(true))
      const data = await getMessages(conversationId)
      // The user switched chats while this was loading.
      if (cancelled) return
      dispatch(setMessages(data))
      const latestArtifactMessage = [...data].reverse().find(msg => msg.artifacts && msg.artifacts.length > 0)
      dispatch(setArtifacts(latestArtifactMessage?.artifacts || []))
      dispatch(setIsFetching(false))
    }

    getMesg()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId])

  return (
    <main className='flex min-w-0 flex-1 flex-col bg-paper'>
      <Nav />
      <MessageList />
      <ChatInput />
    </main>
  )
}

export default ChatArea

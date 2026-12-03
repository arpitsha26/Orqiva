import { useEffect } from 'react'
import Home from './pages/Home'
import getCurrentUser from './features/getCurrentUser'
import { useDispatch } from 'react-redux'
import { setAuthChecked, setUserdata } from './redux/userSlice'
import { resetConversations } from './redux/conversationSlice'
import { clearChat } from './redux/messageSlice'
import { setUnauthorizedHandler } from '../utils/axios'
import Toaster from './components/ui/Toaster'
import { toast } from './lib/toast'

function App() {

  const dispatch = useDispatch()

  useEffect(() => {
    // Session expired mid-use: drop back to the login screen cleanly.
    setUnauthorizedHandler(() => {
      dispatch(setUserdata(null))
      dispatch(resetConversations())
      dispatch(clearChat())
      toast.info("Your session expired. Please sign in again.")
    })

    const getUser = async () => {
      const data = await getCurrentUser()
      dispatch(setUserdata(data))
      dispatch(setAuthChecked(true))
    }
    getUser()

    return () => setUnauthorizedHandler(null)
  }, [dispatch])

  return (
    <>
      <Home />
      <Toaster />
    </>
  )
}

export default App

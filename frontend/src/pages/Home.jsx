import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";
import BillingDrawer from "../components/BillingDrawer";
import LoginScreen from "../components/LoginScreen";
import Logo from "../components/ui/Logo";
import { setSelectedConversation } from "../redux/conversationSlice";
import { setSidebarOpen } from "../redux/uiSlice";

function Splash() {
  return (
    <div className="grid-paper flex h-full w-full flex-col items-center justify-center gap-4 bg-paper">
      <Logo size={56} className="animate-pulse shadow-brut" />
      <p className="label text-muted">Booting workspace<span className="animate-blink">_</span></p>
    </div>
  );
}

function Home() {
  const { userData, authChecked } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  // Keyboard shortcuts: Ctrl/Cmd+Shift+O new chat, Ctrl/Cmd+K search chats.
  useEffect(() => {
    if (!userData) return;
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        dispatch(setSelectedConversation(null));
        document.getElementById("chat-composer")?.focus();
      } else if (!e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dispatch(setSidebarOpen(true));
        requestAnimationFrame(() => document.getElementById("sidebar-search")?.focus());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [userData, dispatch]);

  if (!authChecked) return <Splash />;
  if (!userData) return <LoginScreen />;

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-paper text-ink">
      <SideBar />
      <ChatArea />
      <Artifact />
      <BillingDrawer />
    </div>
  );
}

export default Home;

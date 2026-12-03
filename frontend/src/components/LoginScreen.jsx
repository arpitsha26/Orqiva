import { signInWithPopup } from "firebase/auth";
import { useState } from "react";
import { auth, googleProvider } from "../../utils/firebase";
import api from "../../utils/axios";
import { FcGoogle } from "react-icons/fc";
import { useDispatch } from "react-redux";
import { ArrowRight, Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation } from "lucide-react";
import { setUserdata } from "../redux/userSlice";
import Logo from "./ui/Logo";

const FEATURES = [
  { code: "01", label: "Chat", icon: MessageSquare, color: "bg-sky" },
  { code: "02", label: "Search", icon: Globe, color: "bg-lime" },
  { code: "03", label: "Code", icon: Code2, color: "bg-pink" },
  { code: "04", label: "PDF", icon: FileText, color: "bg-peach" },
  { code: "05", label: "Slides", icon: Presentation, color: "bg-lilac" },
  { code: "06", label: "Images", icon: ImageIcon, color: "bg-accent" },
];

function LoginScreen() {
  const dispatch = useDispatch();

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const handleLogin = async (token) => {
    try {
      const { data } = await api.post("/api/auth/login", { token });
      dispatch(setUserdata(data));
      return true;
    } catch (error) {
      console.error("Backend login failed:", error);
      setLoginError(
        error.response?.data?.message ||
        "Authentication failed. Please try again."
      );
      return false;
    }
  };

  const googleLogin = async () => {
    if (isLoggingIn) return;

    if (!auth) {
      setLoginError("Google sign-in is not configured. Set VITE_FIREBASE_API_KEY in frontend/.env and restart the dev server.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const token = await result.user.getIdToken();
      const success = await handleLogin(token);

      // Keep the backend and Redux authentication states consistent.
      if (!success) {
        await auth.signOut();
      }
    } catch (error) {
      console.error("Google login failed:", error);

      setLoginError(
        error.code === "auth/popup-closed-by-user"
          ? "Sign-in was cancelled. Try again."
          : "Unable to sign in. Please try again."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="grid-paper relative flex min-h-full w-full items-center justify-center overflow-y-auto bg-paper px-4 py-10 sm:px-6">
      {/* Decorative blocks */}
      <div aria-hidden="true" className="pointer-events-none absolute left-[8%] top-[12%] hidden h-24 w-24 rotate-6 border-2 border-ink bg-pink shadow-brut lg:block" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[14%] left-[14%] hidden h-14 w-40 -rotate-3 border-2 border-ink bg-sky shadow-brut lg:block" />
      <div aria-hidden="true" className="pointer-events-none absolute right-[10%] top-[18%] hidden h-16 w-16 -rotate-12 rounded-full border-2 border-ink bg-lime shadow-brut lg:block" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[10%] right-[12%] hidden h-28 w-20 rotate-3 border-2 border-ink bg-lilac shadow-brut lg:block" />

      <main className="relative w-full max-w-[460px] animate-rise border-2 border-ink bg-panel shadow-brut-lg">
        {/* Top status bar */}
        <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-5 py-2.5 text-panel">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-accent" />
            <span className="label font-bold text-accent">Orqiva / AI</span>
          </div>
          <span className="label text-panel/70">Auth_001</span>
        </div>

        <div className="p-6 sm:p-8">
          <Logo size={56} className="mb-7 shadow-brut-sm" />

          <p className="label mb-3 font-bold">Your AI workspace</p>
          <h1 className="text-[44px] font-bold uppercase leading-[0.92] tracking-[-0.05em] sm:text-[54px]">
            Think
            <br />
            <span className="relative inline-block">
              <span className="absolute inset-x-[-4px] bottom-1 top-3 -z-0 bg-accent" aria-hidden="true" />
              <span className="relative">Beyond.</span>
            </span>
          </h1>

          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">
            One interface. Multiple intelligent agents. Sign in to pick up your
            conversations, tools and generated files.
          </p>

          {/* Agent tiles */}
          <ul className="mt-7 grid grid-cols-3 gap-2">
            {FEATURES.map(({ code, label, icon: Icon, color }) => (
              <li key={code} className="flex items-center gap-2 border-2 border-ink bg-paper px-2.5 py-2">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center border-[1.5px] border-ink ${color}`}>
                  <Icon size={12} />
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-[9px] text-muted">/{code}</span>
                  <span className="block truncate text-[11px] font-bold uppercase tracking-wider">{label}</span>
                </span>
              </li>
            ))}
          </ul>

          {/* Google authentication */}
          <button
            type="button"
            onClick={googleLogin}
            disabled={isLoggingIn}
            className="btn btn-accent group mt-7 w-full justify-between px-4 py-4 text-left text-[15px]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center border-[1.5px] border-ink bg-panel">
                <FcGoogle size={17} />
              </span>
              {isLoggingIn ? "Authenticating…" : "Continue with Google"}
            </span>
            <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
          </button>

          {/* Error message */}
          {loginError && (
            <div role="alert" className="mt-4 border-2 border-ink bg-danger/20 p-3 font-mono text-xs leading-5">
              <span className="font-bold">ERROR:</span> {loginError}
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t-2 border-dashed border-ink pt-4">
            <p className="label text-muted">Secure · Google identity</p>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse bg-lime outline outline-[1.5px] outline-ink" />
              <span className="label text-muted">System ready</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default LoginScreen;

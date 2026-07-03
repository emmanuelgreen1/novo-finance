"use client"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { logIn } from "@/lib/auth"
import { isSupabaseReady, supabaseInitError } from "@/lib/supabase"
import { LogoMark } from "@/components/NovoLogo"

const C = {
  bg: "#0A1628", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)",
  errorBg: "rgba(239,68,68,0.1)", errorBorder: "rgba(239,68,68,0.3)", errorText: "#EF4444",
  warnBg: "rgba(245,166,35,0.1)", warnBorder: "rgba(245,166,35,0.3)", warnText: "#F5A623",
  glass: "rgba(255,255,255,0.04)",
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const confirmed = searchParams.get('confirmed') === '1'
  const urlError  = searchParams.get('cerr')
  const [email, setEmail]       = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(urlError ?? "")

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!isSupabaseReady) {
      setError(supabaseInitError ?? "Service temporarily unavailable. Please try again later.")
      return
    }
    setLoading(true)
    const result = await logIn({ email, password })
    if (!result.ok) { setError(result.error); setLoading(false); return }
    router.push("/app")
  }

  const inputBase: React.CSSProperties = {
    width: "100%", padding: "14px 16px",
    background: C.glass, border: `1px solid ${C.border}`,
    borderRadius: 12, color: "#fff", fontSize: 15, outline: "none", transition: "border-color 0.2s",
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter,sans-serif", padding: 20 }}>
      <div style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: "20%", left: "10%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle,rgba(108,71,255,0.12) 0%,transparent 70%)", filter: "blur(50px)" }} />
        <div style={{ position: "absolute", bottom: "10%", right: "10%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle,rgba(108,71,255,0.08) 0%,transparent 70%)", filter: "blur(60px)" }} />
      </div>
      <div style={{ width: "100%", maxWidth: 420, position: "relative" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <Link href="/" style={{ textDecoration: "none" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
              <LogoMark size={42} id="login"/>
              <span style={{ fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" }}>Novo<span style={{ background: "linear-gradient(135deg,#a78fff,#22D3EE)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>.</span></span>
            </div>
          </Link>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#fff", letterSpacing: "-1px", marginBottom: 8 }}>Welcome back</h1>
          <p style={{ color: C.muted, fontSize: 15 }}>Sign in to your Novo account</p>
        </div>

        <div style={{ background: "rgba(15,30,53,0.8)", backdropFilter: "blur(20px)", border: `1px solid ${C.border}`, borderRadius: 24, padding: "36px 32px" }}>
          {confirmed && (
            <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: "#22C55E", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 18 }}>✓</span> Email confirmed! You can now sign in.
            </div>
          )}
          {!isSupabaseReady && supabaseInitError && (
            <div style={{ background: C.warnBg, border: `1px solid ${C.warnBorder}`, borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: C.warnText, lineHeight: 1.6 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>⚠ Database connection issue</div>
              <div style={{ fontFamily: "monospace", fontSize: 12, wordBreak: "break-all" }}>{supabaseInitError}</div>
            </div>
          )}
          {error && (
            <div style={{ background: C.errorBg, border: `1px solid ${C.errorBorder}`, borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.errorText, lineHeight: 1.5 }}>
              {typeof error === "string" ? error : (error as { message?: string })?.message ?? JSON.stringify(error)}
            </div>
          )}
          <form onSubmit={handleLogin} noValidate>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.muted, marginBottom: 8, letterSpacing: 0.3 }}>EMAIL ADDRESS</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" style={inputBase}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)} />
            </div>
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: C.muted, letterSpacing: 0.3 }}>PASSWORD</label>
                <a href="#" style={{ fontSize: 12, color: "#a78fff", textDecoration: "none" }}>Forgot password?</a>
              </div>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={inputBase}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)} />
            </div>
            <button type="submit" disabled={loading}
              style={{ width: "100%", padding: "16px", background: loading ? "#4a2eb0" : C.brand, color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: loading ? "wait" : "pointer", transition: "all 0.2s" }}>
              {loading ? "Signing in…" : "Sign In →"}
            </button>
          </form>
        </div>
        <p style={{ textAlign: "center", marginTop: 24, fontSize: 14, color: C.muted }}>
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" style={{ color: "#a78fff", fontWeight: 600, textDecoration: "none" }}>Create one free</Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", border: `3px solid ${C.brand}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}

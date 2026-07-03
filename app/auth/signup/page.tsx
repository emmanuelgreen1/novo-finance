"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { signUp } from "@/lib/auth"
import { isSupabaseReady, supabaseInitError } from "@/lib/supabase"
import { LogoMark } from "@/components/NovoLogo"

const C = {
  bg: "#0A1628", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)",
  errorBg: "rgba(239,68,68,0.1)", errorBorder: "rgba(239,68,68,0.3)", errorText: "#EF4444",
  warnBg: "rgba(245,166,35,0.1)", warnBorder: "rgba(245,166,35,0.3)", warnText: "#F5A623",
  glass: "rgba(255,255,255,0.04)",
}

export default function SignupPage() {
  const router = useRouter()
  const [form, setForm]     = useState({ fullName: "", phone: "", email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState("")
  const [done, setDone]     = useState(false)

  function update(k: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!isSupabaseReady) {
      setError(supabaseInitError ?? "Service temporarily unavailable. Please try again later.")
      return
    }
    if (!form.fullName.trim()) { setError("Please enter your full name."); return }
    if (!form.phone.trim())    { setError("Please enter your phone number."); return }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return }

    setLoading(true)
    const result = await signUp(form)
    if (!result.ok) { setError(result.error); setLoading(false); return }
    setDone(true)
  }

  const inputBase: React.CSSProperties = {
    width: "100%", padding: "14px 16px",
    background: C.glass, border: `1px solid ${C.border}`,
    borderRadius: 12, color: "#fff", fontSize: 15, outline: "none", transition: "border-color 0.2s",
  }

  if (done) return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter,sans-serif", padding: 20 }}>
      <div style={{ textAlign: "center", maxWidth: 400 }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(108,71,255,0.15)", border: "1px solid rgba(108,71,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 24px" }}>📬</div>
        <h2 style={{ color: "#fff", fontSize: 26, fontWeight: 800, marginBottom: 12, letterSpacing: "-0.5px" }}>Check your inbox</h2>
        <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, marginBottom: 8 }}>
          We sent a confirmation link to <strong style={{ color: "#a78fff" }}>{form.email}</strong>.
        </p>
        <p style={{ color: C.muted, fontSize: 14, marginBottom: 28 }}>
          Click the link to activate your account, then come back to sign in.
        </p>
        <a href="/auth/login" style={{ display: "inline-block", padding: "14px 32px", background: C.brand, color: "#fff", fontWeight: 700, borderRadius: 14, textDecoration: "none", fontSize: 15 }}>
          Go to Sign In →
        </a>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter,sans-serif", padding: 20 }}>
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "15%", right: "10%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle,rgba(108,71,255,0.1) 0%,transparent 70%)", filter: "blur(50px)" }} />
      </div>
      <div style={{ width: "100%", maxWidth: 440, position: "relative" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Link href="/" style={{ textDecoration: "none" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
              <LogoMark size={42} id="signup"/>
              <span style={{ fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" }}>Novo<span style={{ background: "linear-gradient(135deg,#a78fff,#22D3EE)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>.</span></span>
            </div>
          </Link>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#fff", letterSpacing: "-1px", marginBottom: 8 }}>Create your account</h1>
          <p style={{ color: C.muted, fontSize: 15 }}>Get ₦50,000 to start. No fees. 2 minutes.</p>
        </div>

        <div style={{ background: "rgba(15,30,53,0.8)", backdropFilter: "blur(20px)", border: `1px solid ${C.border}`, borderRadius: 24, padding: "36px 32px" }}>
          {/* Init error — shown on page load if Supabase failed to start */}
          {!isSupabaseReady && supabaseInitError && (
            <div style={{ background: C.warnBg, border: `1px solid ${C.warnBorder}`, borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: C.warnText, lineHeight: 1.6 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>⚠ Database connection issue</div>
              <div style={{ fontFamily: "monospace", fontSize: 12, wordBreak: "break-all" }}>{supabaseInitError}</div>
            </div>
          )}
          {/* Form submission errors */}
          {error && (
            <div style={{ background: C.errorBg, border: `1px solid ${C.errorBorder}`, borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.errorText, lineHeight: 1.5 }}>
              {typeof error === "string" ? error : (error as { message?: string })?.message ?? JSON.stringify(error)}
            </div>
          )}
          <form onSubmit={handleSignup} noValidate>
            {[
              { label: "FULL NAME",     key: "fullName",  type: "text",     placeholder: "Adaeze Okonkwo"   },
              { label: "PHONE NUMBER",  key: "phone",     type: "tel",      placeholder: "08012345678"      },
              { label: "EMAIL ADDRESS", key: "email",     type: "email",    placeholder: "you@example.com"  },
              { label: "PASSWORD",      key: "password",  type: "password", placeholder: "Min. 6 characters"},
            ].map(field => (
              <div key={field.key} style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.muted, marginBottom: 8, letterSpacing: 0.3 }}>{field.label}</label>
                <input type={field.type} value={form[field.key as keyof typeof form]} onChange={update(field.key)} required placeholder={field.placeholder} style={inputBase}
                  onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)} />
              </div>
            ))}
            <div style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.2)", borderRadius: 12, padding: "12px 16px", marginBottom: 24, fontSize: 13, color: "#a78fff" }}>
              🎁 New account bonus: ₦50,000 starter balance automatically credited
            </div>
            <button type="submit" disabled={loading}
              style={{ width: "100%", padding: "16px", background: loading ? "#4a2eb0" : C.brand, color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: loading ? "wait" : "pointer", transition: "all 0.2s" }}>
              {loading ? "Creating account…" : "Create Free Account →"}
            </button>
          </form>
        </div>
        <p style={{ textAlign: "center", marginTop: 24, fontSize: 14, color: C.muted }}>
          Already have an account?{" "}
          <Link href="/auth/login" style={{ color: "#a78fff", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}

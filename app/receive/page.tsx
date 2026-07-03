"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { getSession } from "@/lib/auth"

const C = { bg: "#0A1628", surface: "#0F1E35", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", success: "#22C55E" }

function Toast({ msg }: { msg: string }) {
  return <div style={{ position: "fixed", top: 24, right: 24, zIndex: 999, background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", borderRadius: 14, padding: "14px 20px", fontSize: 14, color: "#fff", backdropFilter: "blur(16px)" }}>✓ {msg}</div>
}

export default function ReceivePage() {
  const router = useRouter()
  const [accountNumber, setAccountNumber] = useState("")
  const [fullName, setFullName] = useState("")
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState("")

  useEffect(() => {
    async function load() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      const [{ data: wal }, { data: prof }] = await Promise.all([
        supabase.from("wallets").select("account_number").eq("user_id", session.userId).single(),
        supabase.from("profiles").select("full_name").eq("id", session.userId).single(),
      ])
      setAccountNumber(wal?.account_number || "")
      setFullName(prof?.full_name || "")
      setLoading(false)
    }
    load()
  }, [router])

  function copyAccount() {
    navigator.clipboard.writeText(accountNumber)
    setCopied(true)
    setToast("Account number copied!")
    setTimeout(() => { setCopied(false); setToast("") }, 2500)
  }

  function shareAccount() {
    if (navigator.share) {
      navigator.share({ title: "My Novo Account", text: `Send money to ${fullName} on Novo.\nAccount number: ${accountNumber}\nBank: Novo MFB` })
    } else {
      copyAccount()
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif" }}>
      {toast && <Toast msg={toast} />}
      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 50 }}>
        <Link href="/dashboard" style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: "#fff", fontSize: 14, textDecoration: "none" }}>←</Link>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Receive Money</div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "40px 20px", textAlign: "center" }}>
        <div style={{ fontSize: 13, color: "#a78fff", fontWeight: 600, marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>Your Novo Account</div>
        <h2 style={{ fontSize: 26, fontWeight: 900, marginBottom: 4, letterSpacing: "-0.5px" }}>{loading ? "Loading…" : fullName}</h2>
        <p style={{ color: C.muted, fontSize: 14, marginBottom: 40 }}>Share your account number to receive NGN transfers</p>

        {/* QR Placeholder */}
        <div style={{ width: 200, height: 200, margin: "0 auto 40px", background: C.glass, border: `2px solid rgba(108,71,255,0.3)`, borderRadius: 24, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 5, padding: 20 }}>
            {Array.from({ length: 25 }).map((_, i) => (
              <div key={i} style={{ width: 20, height: 20, borderRadius: 3, background: Math.random() > 0.4 ? "#6C47FF" : "rgba(108,71,255,0.15)" }} />
            ))}
          </div>
          <div style={{ fontSize: 10, color: C.muted }}>QR Code</div>
        </div>

        {/* Account number */}
        <div style={{ background: "rgba(15,30,53,0.8)", border: `1px solid rgba(108,71,255,0.25)`, borderRadius: 20, padding: "28px 24px", marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 10, letterSpacing: 1, textTransform: "uppercase" }}>Account Number</div>
          <div style={{ fontSize: 36, fontWeight: 900, letterSpacing: 6, marginBottom: 4, color: "#fff" }}>{loading ? "••••••••••" : accountNumber}</div>
          <div style={{ fontSize: 13, color: C.muted }}>Novo Microfinance Bank</div>
        </div>

        <div style={{ display: "flex", gap: 12, marginBottom: 32 }}>
          <button onClick={copyAccount} style={{ flex: 1, padding: "16px", background: copied ? "rgba(34,197,94,0.15)" : C.brand, border: copied ? "1px solid rgba(34,197,94,0.4)" : "none", color: "#fff", fontSize: 15, fontWeight: 700, borderRadius: 14, cursor: "pointer", transition: "all 0.2s" }}>
            {copied ? "✓ Copied!" : "Copy Number"}
          </button>
          <button onClick={shareAccount} style={{ flex: 1, padding: "16px", background: C.glass, border: `1px solid ${C.border}`, color: "#fff", fontSize: 15, fontWeight: 700, borderRadius: 14, cursor: "pointer", transition: "all 0.2s" }}>
            ↗ Share
          </button>
        </div>

        <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px 20px", fontSize: 13, color: C.muted, textAlign: "left" }}>
          <div style={{ fontWeight: 700, color: "#fff", marginBottom: 8 }}>How to receive money</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {["Share your account number above", "Ask sender to use any Nigerian bank app", "Transfers arrive in under 3 seconds", "You'll get a notification when money arrives"].map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <span style={{ color: C.brand, fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

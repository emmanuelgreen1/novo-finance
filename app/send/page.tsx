"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { getSession } from "@/lib/auth"

const C = { bg: "#0A1628", surface: "#0F1E35", card: "#132340", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", success: "#22C55E", danger: "#EF4444", gold: "#F5A623" }

type Step = "recipient" | "amount" | "confirm" | "success"

function Toast({ msg, type }: { msg: string; type: "success"|"error" }) {
  return (
    <div style={{ position: "fixed", top: 24, right: 24, zIndex: 999, background: type === "success" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", border: `1px solid ${type === "success" ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`, borderRadius: 14, padding: "14px 20px", fontSize: 14, color: "#fff", backdropFilter: "blur(16px)" }}>
      {type === "success" ? "✓" : "✕"} {msg}
    </div>
  )
}

function Confetti() {
  const colors = ["#6C47FF","#F5A623","#22C55E","#3B82F6","#EC4899","#a78fff"]
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 200, overflow: "hidden" }}>
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          width: Math.random() * 8 + 4, height: Math.random() * 8 + 4,
          borderRadius: Math.random() > 0.5 ? "50%" : 2,
          background: colors[i % colors.length],
          left: `${Math.random() * 100}%`,
          top: "-10px",
          animation: `confetti-fall ${Math.random() * 2 + 1.5}s ease-in ${Math.random() * 0.5}s forwards`,
        }} />
      ))}
      <style>{`@keyframes confetti-fall { to { transform: translateY(110vh) rotate(720deg); opacity: 0; } }`}</style>
    </div>
  )
}

export default function SendPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>("recipient")
  const [userId, setUserId]       = useState<string>("")
  const [userBalance, setUserBalance] = useState(0)
  const [accountInput, setAccountInput] = useState("")
  const [recipientWallet, setRecipientWallet] = useState<{ id: string; user_id: string; account_number: string } | null>(null)
  const [recipientName, setRecipientName] = useState("")
  const [amount, setAmount]       = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState("")
  const [toast, setToast]         = useState<{ msg: string; type: "success"|"error" } | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  function showToast(msg: string, type: "success"|"error" = "success") {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    async function init() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      setUserId(session.userId)
      const { data: wal } = await supabase.from("wallets").select("balance").eq("user_id", session.userId).single()
      if (wal) setUserBalance(wal.balance)
    }
    init()
  }, [router])

  async function lookupRecipient() {
    if (!accountInput.trim()) return
    setLoading(true)
    setError("")
    const { data: wal } = await supabase.from("wallets").select("id,user_id,account_number").eq("account_number", accountInput.trim()).single()
    if (!wal) { setError("Account number not found. Please check and try again."); setLoading(false); return }
    if (wal.user_id === userId) { setError("You cannot send money to your own account."); setLoading(false); return }
    const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", wal.user_id).single()
    setRecipientWallet(wal)
    setRecipientName(prof?.full_name || "Unknown User")
    setLoading(false)
    setStep("amount")
  }

  async function confirmSend() {
    const num = parseFloat(amount)
    if (isNaN(num) || num < 100) { setError("Minimum transfer amount is ₦100."); return }
    if (num > userBalance) { setError(`Insufficient balance. Your balance is ₦${userBalance.toLocaleString()}.`); return }
    setStep("confirm")
  }

  async function executeSend() {
    if (!recipientWallet) return
    setLoading(true)
    setError("")
    const num = parseFloat(amount)

    const { error: e1 } = await supabase.from("wallets").update({ balance: userBalance - num }).eq("user_id", userId)
    if (e1) { setError("Transfer failed. Please try again."); setLoading(false); return }

    const { data: recWal } = await supabase.from("wallets").select("balance").eq("user_id", recipientWallet.user_id).single()
    if (recWal) await supabase.from("wallets").update({ balance: recWal.balance + num }).eq("user_id", recipientWallet.user_id)

    await supabase.from("transactions").insert([
      { sender_id: userId, receiver_id: recipientWallet.user_id, amount: num, type: "send", status: "success", description: description || `Transfer to ${recipientName}` },
    ])

    setLoading(false)
    setShowConfetti(true)
    setStep("success")
    setTimeout(() => setShowConfetti(false), 3000)
  }

  const fmtNum = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(n)
  const quickAmounts = [5000, 10000, 20000, 50000]

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif", paddingBottom: 40 }}>
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      {showConfetti && <Confetti />}

      {/* Header */}
      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 50 }}>
        <button onClick={() => step === "recipient" ? router.push("/dashboard") : setStep(step === "amount" ? "recipient" : "amount")}
          style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: "#fff", fontSize: 14, cursor: "pointer" }}>←</button>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Send Money</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          {["recipient","amount","confirm"].map((s, i) => (
            <div key={s} style={{ width: 24, height: 4, borderRadius: 2, background: ["recipient","amount","confirm"].indexOf(step) >= i ? C.brand : C.glass, transition: "background 0.3s" }} />
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "32px 20px" }}>

        {/* STEP 1: Recipient */}
        {step === "recipient" && (
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6, letterSpacing: "-0.5px" }}>Who are you sending to?</h2>
            <p style={{ color: C.muted, fontSize: 14, marginBottom: 32 }}>Enter the recipient&apos;s 10-digit Novo account number</p>
            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.danger }}>{error}</div>}
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.muted, marginBottom: 8, letterSpacing: 0.3 }}>ACCOUNT NUMBER</label>
              <input value={accountInput} onChange={e => setAccountInput(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="0123456789" maxLength={10}
                style={{ width: "100%", padding: "16px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 14, color: "#fff", fontSize: 20, fontWeight: 700, letterSpacing: 3, outline: "none", textAlign: "center" }}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
              />
              <div style={{ fontSize: 12, color: C.muted, marginTop: 6, textAlign: "center" }}>{accountInput.length}/10 digits</div>
            </div>
            <button onClick={lookupRecipient} disabled={loading || accountInput.length !== 10}
              style={{ width: "100%", padding: "16px", background: accountInput.length === 10 ? C.brand : "rgba(108,71,255,0.3)", color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: accountInput.length === 10 ? "pointer" : "not-allowed", transition: "all 0.2s" }}>
              {loading ? "Looking up…" : "Continue →"}
            </button>
          </div>
        )}

        {/* STEP 2: Amount */}
        {step === "amount" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28, background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px" }}>
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: `linear-gradient(135deg,${C.brand},#9b7aff)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700 }}>{recipientName[0]}</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{recipientName}</div>
                <div style={{ fontSize: 13, color: C.muted }}>{accountInput} · Novo</div>
              </div>
              <div style={{ marginLeft: "auto", fontSize: 18, color: C.success }}>✓</div>
            </div>
            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.danger }}>{error}</div>}
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4, letterSpacing: "-0.5px" }}>How much?</h2>
            <p style={{ color: C.muted, fontSize: 14, marginBottom: 24 }}>Balance: {fmtNum(userBalance)}</p>
            <div style={{ marginBottom: 20 }}>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", fontSize: 20, fontWeight: 700, color: C.muted }}>₦</div>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" min={100}
                  style={{ width: "100%", padding: "18px 18px 18px 40px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 14, color: "#fff", fontSize: 24, fontWeight: 800, outline: "none" }}
                  onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              {quickAmounts.map(a => (
                <button key={a} onClick={() => setAmount(a.toString())} style={{ flex: 1, minWidth: 70, padding: "8px", background: amount === a.toString() ? C.brand : C.glass, border: `1px solid ${amount === a.toString() ? C.brand : C.border}`, borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" }}>₦{(a / 1000).toFixed(0)}k</button>
              ))}
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.muted, marginBottom: 8 }}>DESCRIPTION (OPTIONAL)</label>
              <input value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Rent payment, Thanks for lunch…"
                style={{ width: "100%", padding: "14px 16px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, color: "#fff", fontSize: 14, outline: "none" }}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
              />
            </div>
            <button onClick={confirmSend} disabled={!amount || parseFloat(amount) < 100}
              style={{ width: "100%", padding: "16px", background: amount && parseFloat(amount) >= 100 ? C.brand : "rgba(108,71,255,0.3)", color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: amount && parseFloat(amount) >= 100 ? "pointer" : "not-allowed", transition: "all 0.2s" }}>
              Review Transfer →
            </button>
          </div>
        )}

        {/* STEP 3: Confirm */}
        {step === "confirm" && (
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6, letterSpacing: "-0.5px" }}>Confirm transfer</h2>
            <p style={{ color: C.muted, fontSize: 14, marginBottom: 32 }}>Please review before sending</p>
            <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 24 }}>
              {[
                { label: "To",       value: recipientName    },
                { label: "Account",  value: accountInput     },
                { label: "Amount",   value: fmtNum(parseFloat(amount)), big: true },
                { label: "Description", value: description || "—" },
                { label: "Fee",      value: "₦0.00 (Free)"  },
              ].map((row, i, arr) => (
                <div key={row.label} style={{ display: "flex", justifyContent: "space-between", padding: "16px 20px", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ fontSize: 14, color: C.muted }}>{row.label}</div>
                  <div style={{ fontSize: row.big ? 18 : 14, fontWeight: row.big ? 800 : 600, color: row.big ? "#a78fff" : "#fff" }}>{row.value}</div>
                </div>
              ))}
            </div>
            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.danger }}>{error}</div>}
            <button onClick={executeSend} disabled={loading}
              style={{ width: "100%", padding: "16px", background: loading ? "#4a2eb0" : C.brand, color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: loading ? "wait" : "pointer", marginBottom: 12, transition: "all 0.2s" }}>
              {loading ? "Sending…" : `Send ${fmtNum(parseFloat(amount))} →`}
            </button>
            <button onClick={() => setStep("amount")} style={{ width: "100%", padding: "14px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 14, color: C.muted, fontSize: 14, cursor: "pointer" }}>Edit Details</button>
          </div>
        )}

        {/* STEP 4: Success */}
        {step === "success" && (
          <div style={{ textAlign: "center", paddingTop: 40 }}>
            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(34,197,94,0.15)", border: "2px solid rgba(34,197,94,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 24px", animation: "pulse-in 0.5s ease" }}>✓</div>
            <h2 style={{ fontSize: 28, fontWeight: 900, marginBottom: 8, letterSpacing: "-1px" }}>Money sent!</h2>
            <p style={{ color: C.muted, fontSize: 15, marginBottom: 8 }}>{fmtNum(parseFloat(amount))} sent to</p>
            <p style={{ fontSize: 18, fontWeight: 700, marginBottom: 32, color: "#a78fff" }}>{recipientName}</p>
            <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px 20px", marginBottom: 32, fontSize: 14, color: C.muted }}>
              New balance: <strong style={{ color: "#fff" }}>{fmtNum(userBalance - parseFloat(amount))}</strong>
            </div>
            <button onClick={() => router.push("/dashboard")} style={{ width: "100%", padding: "16px", background: C.brand, color: "#fff", fontSize: 16, fontWeight: 700, borderRadius: 14, border: "none", cursor: "pointer" }}>Back to Home →</button>
            <button onClick={() => { setStep("recipient"); setAccountInput(""); setAmount(""); setDescription(""); setRecipientWallet(null); setRecipientName(""); }}
              style={{ width: "100%", padding: "14px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 14, color: C.muted, fontSize: 14, cursor: "pointer", marginTop: 10 }}>Send Another</button>
          </div>
        )}
      </div>
    </div>
  )
}

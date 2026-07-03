"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase, type Profile, type Wallet, type Transaction } from "@/lib/supabase"
import { getSession, logOut } from "@/lib/auth"

const C = { bg: "#0A1628", surface: "#0F1E35", card: "#132340", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", success: "#22C55E", danger: "#EF4444", gold: "#F5A623" }

function Skeleton({ w, h, radius = 8 }: { w: string | number; h: number; radius?: number }) {
  return <div style={{ width: w, height: h, borderRadius: radius, background: "linear-gradient(90deg,rgba(255,255,255,0.04) 25%,rgba(255,255,255,0.08) 50%,rgba(255,255,255,0.04) 75%)", backgroundSize: "200% 100%", animation: "shimmer-sweep 1.8s linear infinite" }} />
}

function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div style={{ position: "fixed", top: 24, right: 24, zIndex: 999, background: type === "success" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", border: `1px solid ${type === "success" ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`, borderRadius: 14, padding: "14px 20px", fontSize: 14, color: "#fff", backdropFilter: "blur(16px)", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
      <span>{type === "success" ? "✓" : "✕"}</span> {msg}
    </div>
  )
}

function getGreeting(name: string) {
  const h = new Date().getHours()
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
  const first = name.split(" ")[0]
  return `${greet}, ${first} 👋`
}

const quickActions = [
  { icon: "↑", label: "Send",    href: "/send",         color: C.brand },
  { icon: "↓", label: "Receive", href: "/receive",      color: C.success },
  { icon: "🏦", label: "Save",   href: "/savings",      color: "#8B5CF6" },
  { icon: "📱", label: "Pay",    href: "/bills",        color: C.gold },
  { icon: "💳", label: "Cards",  href: "/cards",        color: "#3B82F6" },
  { icon: "📋", label: "History",href: "/transactions", color: "#EC4899" },
]

export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [wallet, setWallet]   = useState<Wallet | null>(null)
  const [txs, setTxs]         = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [hideBalance, setHideBalance] = useState(false)
  const [copied, setCopied]   = useState(false)
  const [toast, setToast]     = useState<{ msg: string; type: "success"|"error" } | null>(null)

  function showToast(msg: string, type: "success"|"error" = "success") {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    async function load() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      const uid = session.userId

      const [{ data: prof }, { data: wal }, { data: txData }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).single(),
        supabase.from("wallets").select("*").eq("user_id", uid).single(),
        supabase.from("transactions").select("*").or(`sender_id.eq.${uid},receiver_id.eq.${uid}`).order("created_at", { ascending: false }).limit(5),
      ])

      setProfile(prof)
      setWallet(wal)
      setTxs(txData || [])
      setLoading(false)
    }
    load()
  }, [router])

  async function handleSignOut() {
    await logOut()
    router.push("/auth/login")
  }

  function copyAccount() {
    if (!wallet) return
    navigator.clipboard.writeText(wallet.account_number)
    setCopied(true)
    showToast("Account number copied!")
    setTimeout(() => setCopied(false), 2000)
  }

  function formatBalance(n: number) {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2 }).format(n)
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif", paddingBottom: 100 }}>
      {toast && <Toast msg={toast.msg} type={toast.type} />}

      {/* Header */}
      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: C.brand, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2L4 7v10l8 5 8-5V7L12 2z" fill="#fff" opacity="0.9"/><path d="M12 2L4 7l8 5 8-5-8-5z" fill="#fff"/></svg>
          </div>
          <span style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>Novo<span style={{ color: "#a78fff" }}>.</span></span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: C.brand, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700 }}>
            {loading ? "…" : profile?.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <button onClick={handleSignOut} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "6px 14px", fontSize: 12, color: "#ef4444", cursor: "pointer", fontWeight: 600 }}>Sign out</button>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "24px 20px" }}>

        {/* Greeting */}
        <div style={{ marginBottom: 24 }}>
          {loading ? <Skeleton w={200} h={22} /> : <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.5px" }}>{getGreeting(profile?.full_name || "User")}</h2>}
        </div>

        {/* Balance Card */}
        <div style={{ borderRadius: 24, background: `linear-gradient(135deg, #1a1060 0%, #0f1e50 50%, #1a2d50 100%)`, padding: "28px 24px", marginBottom: 20, position: "relative", overflow: "hidden", border: "1px solid rgba(108,71,255,0.25)" }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 160, height: 160, borderRadius: "50%", background: "rgba(108,71,255,0.1)" }} />
          <div style={{ position: "absolute", bottom: -40, left: -20, width: 120, height: 120, borderRadius: "50%", background: "rgba(108,71,255,0.07)" }} />
          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontWeight: 500, letterSpacing: 1, textTransform: "uppercase" }}>Total Balance</div>
              <button onClick={() => setHideBalance(b => !b)} style={{ background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 8, padding: "4px 10px", fontSize: 11, color: C.muted, cursor: "pointer" }}>{hideBalance ? "Show" : "Hide"}</button>
            </div>
            {loading ? <Skeleton w={200} h={36} radius={8} /> : (
              <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: "-1.5px", marginBottom: 4 }}>
                {hideBalance ? "₦ ••••••" : formatBalance(wallet?.balance || 0)}
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
              <div style={{ fontSize: 12, color: C.muted }}>Acct:</div>
              {loading ? <Skeleton w={120} h={16} /> : (
                <>
                  <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: 1 }}>{wallet?.account_number}</div>
                  <button onClick={copyAccount} style={{ background: copied ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)", border: "none", borderRadius: 6, padding: "3px 8px", fontSize: 11, color: copied ? C.success : C.muted, cursor: "pointer", transition: "all 0.2s" }}>{copied ? "Copied!" : "Copy"}</button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 24 }}>
          {quickActions.map(a => (
            <Link key={a.label} href={a.href} style={{ textDecoration: "none" }}>
              <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px 10px", textAlign: "center", transition: "all 0.2s", cursor: "pointer" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(108,71,255,0.35)"; (e.currentTarget as HTMLElement).style.background = "rgba(108,71,255,0.08)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = C.border; (e.currentTarget as HTMLElement).style.background = C.glass; }}
              >
                <div style={{ width: 36, height: 36, borderRadius: 10, background: `${a.color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, margin: "0 auto 8px" }}>{a.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.75)" }}>{a.label}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* Transactions */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Recent Activity</div>
            <Link href="/transactions" style={{ fontSize: 13, color: "#a78fff", textDecoration: "none", fontWeight: 600 }}>View all →</Link>
          </div>
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden" }}>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: i < 3 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ display: "flex", gap: 12 }}><Skeleton w={36} h={36} radius={10} /><div><Skeleton w={120} h={14} /><div style={{ marginTop: 6 }}><Skeleton w={80} h={11} /></div></div></div>
                  <Skeleton w={70} h={16} />
                </div>
              ))
            ) : txs.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: C.muted }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>💸</div>
                <div style={{ fontSize: 14 }}>No transactions yet</div>
                <Link href="/send" style={{ display: "inline-block", marginTop: 12, fontSize: 13, color: "#a78fff", textDecoration: "none", fontWeight: 600 }}>Send your first payment →</Link>
              </div>
            ) : txs.map((tx, i) => {
              const userId = profile?.id
              const isCredit = tx.receiver_id === userId
              const label = tx.description || (tx.type === "send" ? "Transfer" : tx.type === "receive" ? "Received" : tx.type === "bills" ? "Bill Payment" : "Savings")
              return (
                <div key={tx.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: i < txs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 11, background: isCredit ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{isCredit ? "↓" : "↑"}</div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: isCredit ? C.success : C.danger }}>{isCredit ? "+" : "-"}{formatBalance(tx.amount)}</div>
                    <div style={{ fontSize: 11, color: tx.status === "success" ? C.success : C.danger, marginTop: 2 }}>{tx.status}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Nav */}
      <BottomNav active="home" />
    </div>
  )
}

function BottomNav({ active }: { active: string }) {
  const items = [
    { key: "home",    icon: "⊞",  label: "Home",    href: "/dashboard"   },
    { key: "send",    icon: "↑",   label: "Send",    href: "/send"        },
    { key: "history", icon: "📋", label: "History", href: "/transactions" },
    { key: "savings", icon: "🏦", label: "Save",    href: "/savings"     },
    { key: "profile", icon: "👤", label: "Profile", href: "/profile"     },
  ]
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(10,22,40,0.97)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-around", padding: "10px 0 20px", zIndex: 100 }}>
      {items.map(item => (
        <Link key={item.key} href={item.href} style={{ textDecoration: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 56, padding: "4px 0" }}>
          <div style={{ fontSize: 20, opacity: active === item.key ? 1 : 0.45 }}>{item.icon}</div>
          <div style={{ fontSize: 10, fontWeight: 600, color: active === item.key ? "#a78fff" : "rgba(255,255,255,0.35)", letterSpacing: 0.3 }}>{item.label}</div>
          {active === item.key && <div style={{ width: 20, height: 2, background: "#6C47FF", borderRadius: 1 }} />}
        </Link>
      ))}
    </div>
  )
}

"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase, type Transaction } from "@/lib/supabase"
import { getSession } from "@/lib/auth"

const C = { bg: "#0A1628", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", success: "#22C55E", danger: "#EF4444" }

type Filter = "all" | "send" | "receive" | "savings" | "bills"

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all",     label: "All"      },
  { key: "receive", label: "Received" },
  { key: "send",    label: "Sent"     },
  { key: "savings", label: "Savings"  },
  { key: "bills",   label: "Bills"    },
]

function typeIcon(type: string) {
  switch (type) {
    case "send":    return "↑"
    case "receive": return "↓"
    case "savings": return "🏦"
    case "bills":   return "📱"
    default:        return "💸"
  }
}

export default function TransactionsPage() {
  const router = useRouter()
  const [userId, setUserId] = useState("")
  const [txs, setTxs]       = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter]   = useState<Filter>("all")

  useEffect(() => {
    async function load() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      const uid = session.userId
      setUserId(uid)
      const { data } = await supabase.from("transactions")
        .select("*")
        .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
        .order("created_at", { ascending: false })
        .limit(100)
      setTxs(data || [])
      setLoading(false)
    }
    load()
  }, [router])

  const filtered = filter === "all" ? txs : txs.filter(tx => {
    if (filter === "receive") return tx.receiver_id === userId && tx.type !== "savings"
    if (filter === "send")    return tx.sender_id === userId && tx.type === "send"
    return tx.type === filter
  })

  const grouped = filtered.reduce<Record<string, Transaction[]>>((acc, tx) => {
    const d = new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })
    if (!acc[d]) acc[d] = []
    acc[d].push(tx)
    return acc
  }, {})

  const fmt = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(n)

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif", paddingBottom: 40 }}>
      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 50 }}>
        <Link href="/dashboard" style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: "#fff", fontSize: 14, textDecoration: "none" }}>←</Link>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Transaction History</div>
        <div style={{ marginLeft: "auto", fontSize: 13, color: C.muted }}>{filtered.length} transactions</div>
      </div>

      {/* Filter tabs */}
      <div style={{ padding: "16px 20px", overflowX: "auto", display: "flex", gap: 8, maxWidth: 480, margin: "0 auto" }}>
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)} style={{ padding: "8px 18px", borderRadius: 50, background: filter === f.key ? C.brand : C.glass, border: `1px solid ${filter === f.key ? C.brand : C.border}`, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.2s" }}>{f.label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px" }}>
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ height: 68, background: C.glass, borderRadius: 14, marginBottom: 10, border: `1px solid ${C.border}` }} />
          ))
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>No transactions</div>
            <div style={{ color: C.muted, fontSize: 14 }}>Your transaction history will appear here</div>
          </div>
        ) : Object.entries(grouped).map(([date, dayTxs]) => (
          <div key={date} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, marginBottom: 10, letterSpacing: 0.5, textTransform: "uppercase" }}>{date}</div>
            <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden" }}>
              {dayTxs.map((tx, i) => {
                const isCredit = tx.receiver_id === userId && tx.sender_id !== userId
                const label = tx.description || (isCredit ? "Received" : tx.type === "send" ? "Transfer" : tx.type === "savings" ? "Savings Deposit" : "Bill Payment")
                return (
                  <div key={tx.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", borderBottom: i < dayTxs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: isCredit ? "rgba(34,197,94,0.12)" : tx.type === "savings" ? "rgba(108,71,255,0.12)" : "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{typeIcon(isCredit ? "receive" : tx.type)}</div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
                        <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                          {new Date(tx.created_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                          {" · "}
                          <span style={{ color: tx.status === "success" ? C.success : C.danger }}>{tx.status}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: isCredit ? C.success : C.danger }}>{isCredit ? "+" : "-"}{fmt(tx.amount)}</div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 1, textTransform: "capitalize" }}>{tx.type}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

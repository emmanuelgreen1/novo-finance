"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase, type Profile, type Wallet } from "@/lib/supabase"
import { getSession, logOut } from "@/lib/auth"

const C = { bg: "#0A1628", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", danger: "#EF4444" }

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [wallet, setWallet]   = useState<Wallet | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      const uid = session.userId
      const [{ data: prof }, { data: wal }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).single(),
        supabase.from("wallets").select("*").eq("user_id", uid).single(),
      ])
      setProfile(prof)
      setWallet(wal)
      setLoading(false)
    }
    load()
  }, [router])

  async function signOut() {
    await logOut()
    router.push("/auth/login")
  }

  const menuItems = [
    { icon: "🔔", label: "Notifications",    sub: "Manage your alerts"    },
    { icon: "🔒", label: "Security",          sub: "PIN, biometrics, 2FA"  },
    { icon: "💳", label: "Linked Accounts",   sub: "Banks and cards"       },
    { icon: "👥", label: "Refer a Friend",    sub: "Earn ₦2,000 per referral" },
    { icon: "📋", label: "Statements",        sub: "Download your history" },
    { icon: "❓", label: "Help & Support",    sub: "FAQs and live chat"    },
    { icon: "ℹ️",  label: "About Novo",       sub: "Version 2.0.0"         },
  ]

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif", paddingBottom: 100 }}>
      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 50 }}>
        <Link href="/dashboard" style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: "#fff", fontSize: 14, textDecoration: "none" }}>←</Link>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Profile</div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "32px 20px" }}>
        {/* Avatar card */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 32 }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: `linear-gradient(135deg,${C.brand},#9b7aff)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, marginBottom: 14, border: "3px solid rgba(108,71,255,0.3)" }}>
            {loading ? "…" : profile?.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>{loading ? "Loading…" : profile?.full_name}</div>
          <div style={{ fontSize: 14, color: C.muted, marginBottom: 6 }}>{loading ? "" : profile?.phone || "No phone"}</div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 50, padding: "4px 12px", fontSize: 12, color: "#22C55E", fontWeight: 600 }}>✓ Verified Account</div>
        </div>

        {/* Account summary */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 28 }}>
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px" }}>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Account Number</div>
            <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1 }}>{loading ? "—" : wallet?.account_number}</div>
          </div>
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "16px" }}>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Member since</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{loading ? "—" : profile?.created_at ? new Date(profile.created_at).toLocaleDateString("en-NG", { month: "short", year: "numeric" }) : "—"}</div>
          </div>
        </div>

        {/* Menu */}
        <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 }}>
          {menuItems.map((item, i) => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderBottom: i < menuItems.length - 1 ? `1px solid ${C.border}` : "none", cursor: "pointer", transition: "background 0.2s" }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <div style={{ width: 38, height: 38, borderRadius: 11, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{item.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{item.sub}</div>
              </div>
              <div style={{ color: C.muted, fontSize: 16 }}>›</div>
            </div>
          ))}
        </div>

        <button onClick={signOut} style={{ width: "100%", padding: "16px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 14, color: C.danger, fontSize: 15, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(239,68,68,0.15)")}
          onMouseLeave={e => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
        >Sign Out</button>
      </div>
    </div>
  )
}

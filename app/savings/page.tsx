"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase, type SavingsVault } from "@/lib/supabase"
import { getSession } from "@/lib/auth"

const C = { bg: "#0A1628", surface: "#0F1E35", brand: "#6C47FF", muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.04)", success: "#22C55E", danger: "#EF4444" }

function Toast({ msg, type }: { msg: string; type: "success"|"error" }) {
  return <div style={{ position: "fixed", top: 24, right: 24, zIndex: 999, background: type === "success" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", border: `1px solid ${type === "success" ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`, borderRadius: 14, padding: "14px 20px", fontSize: 14, color: "#fff", backdropFilter: "blur(16px)" }}>{type === "success" ? "✓" : "✕"} {msg}</div>
}

const vaultColors = ["#6C47FF","#3B82F6","#EC4899","#F97316","#22C55E","#8B5CF6"]

export default function SavingsPage() {
  const router = useRouter()
  const [userId, setUserId] = useState("")
  const [balance, setBalance] = useState(0)
  const [vaults, setVaults] = useState<SavingsVault[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showFund, setShowFund] = useState<string | null>(null)
  const [newVaultName, setNewVaultName] = useState("")
  const [newVaultTarget, setNewVaultTarget] = useState("")
  const [fundAmount, setFundAmount] = useState("")
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: "success"|"error" } | null>(null)

  function showToast(msg: string, type: "success"|"error" = "success") {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function loadData(uid: string) {
    const [{ data: wal }, { data: vaultData }] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", uid).single(),
      supabase.from("savings_vaults").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
    ])
    setBalance(wal?.balance || 0)
    setVaults(vaultData || [])
  }

  useEffect(() => {
    async function init() {
      const session = await getSession()
      if (!session) { router.push("/auth/login"); return }
      setUserId(session.userId)
      await loadData(session.userId)
      setLoading(false)
    }
    init()
  }, [router])

  async function createVault() {
    if (!newVaultName.trim()) return
    setSaving(true)
    const { error } = await supabase.from("savings_vaults").insert({ user_id: userId, name: newVaultName, target_amount: parseFloat(newVaultTarget) || 0, interest_rate: 18 })
    if (error) { showToast("Failed to create vault", "error"); setSaving(false); return }
    await loadData(userId)
    setShowCreate(false)
    setNewVaultName("")
    setNewVaultTarget("")
    setSaving(false)
    showToast("Vault created! 🎉")
  }

  async function fundVault() {
    const num = parseFloat(fundAmount)
    if (!showFund || isNaN(num) || num < 100) { showToast("Minimum fund amount is ₦100", "error"); return }
    if (num > balance) { showToast("Insufficient wallet balance", "error"); return }
    setSaving(true)
    const vault = vaults.find(v => v.id === showFund)
    if (!vault) { setSaving(false); return }
    await supabase.from("wallets").update({ balance: balance - num }).eq("user_id", userId)
    await supabase.from("savings_vaults").update({ current_amount: vault.current_amount + num }).eq("id", vault.id)
    await supabase.from("transactions").insert({ sender_id: userId, receiver_id: userId, amount: num, type: "savings", status: "success", description: `Funded vault: ${vault.name}` })
    await loadData(userId)
    setShowFund(null)
    setFundAmount("")
    setSaving(false)
    showToast(`₦${num.toLocaleString()} added to ${vault.name}!`)
  }

  const fmt = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(n)
  const totalSaved = vaults.reduce((s, v) => s + v.current_amount, 0)

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter,sans-serif", paddingBottom: 40 }}>
      {toast && <Toast msg={toast.msg} type={toast.type} />}

      {/* Modal: Create Vault */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)", zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ width: "100%", maxWidth: 480, background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: "28px 24px 40px", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 24 }}>Create Savings Vault</div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 8 }}>VAULT NAME</label>
              <input value={newVaultName} onChange={e => setNewVaultName(e.target.value)} placeholder="e.g. Emergency Fund, New Car…"
                style={{ width: "100%", padding: "14px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, color: "#fff", fontSize: 15, outline: "none" }}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 8 }}>TARGET AMOUNT (OPTIONAL)</label>
              <input type="number" value={newVaultTarget} onChange={e => setNewVaultTarget(e.target.value)} placeholder="e.g. 500000"
                style={{ width: "100%", padding: "14px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, color: "#fff", fontSize: 15, outline: "none" }}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
              />
            </div>
            <div style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.2)", borderRadius: 12, padding: "12px", marginBottom: 20, fontSize: 13, color: "#a78fff" }}>
              🏦 Earn 18% p.a. interest on all savings vaults
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowCreate(false)} style={{ flex: 1, padding: "14px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 12, color: C.muted, cursor: "pointer" }}>Cancel</button>
              <button onClick={createVault} disabled={saving || !newVaultName.trim()} style={{ flex: 2, padding: "14px", background: C.brand, color: "#fff", fontSize: 15, fontWeight: 700, borderRadius: 12, border: "none", cursor: "pointer" }}>
                {saving ? "Creating…" : "Create Vault"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Fund Vault */}
      {showFund && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)", zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ width: "100%", maxWidth: 480, background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: "28px 24px 40px", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Fund Vault</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Wallet balance: {fmt(balance)}</div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 8 }}>AMOUNT TO ADD</label>
              <input type="number" value={fundAmount} onChange={e => setFundAmount(e.target.value)} placeholder="₦0.00" min={100}
                style={{ width: "100%", padding: "16px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, color: "#fff", fontSize: 20, fontWeight: 700, outline: "none" }}
                onFocus={e => (e.target.style.borderColor = C.brand)} onBlur={e => (e.target.style.borderColor = C.border)}
              />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setShowFund(null); setFundAmount("") }} style={{ flex: 1, padding: "14px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 12, color: C.muted, cursor: "pointer" }}>Cancel</button>
              <button onClick={fundVault} disabled={saving} style={{ flex: 2, padding: "14px", background: C.brand, color: "#fff", fontSize: 15, fontWeight: 700, borderRadius: 12, border: "none", cursor: "pointer" }}>
                {saving ? "Adding…" : "Add to Vault"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ background: "rgba(15,30,53,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.border}`, padding: "0 20px", height: 60, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 50 }}>
        <Link href="/dashboard" style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: "#fff", fontSize: 14, textDecoration: "none" }}>←</Link>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Savings Vaults</div>
        <button onClick={() => setShowCreate(true)} style={{ marginLeft: "auto", background: C.brand, border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+ New Vault</button>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: "24px 20px" }}>
        {/* Summary */}
        <div style={{ borderRadius: 20, background: "linear-gradient(135deg,#1a1060,#0f1e50)", padding: "24px", marginBottom: 24, border: "1px solid rgba(108,71,255,0.2)" }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>Total Saved</div>
          <div style={{ fontSize: 32, fontWeight: 900, letterSpacing: "-1px" }}>{fmt(totalSaved)}</div>
          <div style={{ display: "flex", gap: 20, marginTop: 14 }}>
            <div><div style={{ fontSize: 12, color: C.muted }}>Vaults</div><div style={{ fontSize: 16, fontWeight: 700 }}>{vaults.length}</div></div>
            <div><div style={{ fontSize: 12, color: C.muted }}>Interest Rate</div><div style={{ fontSize: 16, fontWeight: 700, color: "#a78fff" }}>18% p.a.</div></div>
          </div>
        </div>

        {/* Vaults */}
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => <div key={i} style={{ height: 140, background: C.glass, borderRadius: 20, marginBottom: 16, border: `1px solid ${C.border}` }} />)
        ) : vaults.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🏦</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No savings vaults yet</div>
            <div style={{ color: C.muted, fontSize: 14, marginBottom: 24 }}>Create your first vault and earn 18% p.a. interest</div>
            <button onClick={() => setShowCreate(true)} style={{ background: C.brand, border: "none", borderRadius: 14, padding: "14px 28px", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>Create Your First Vault</button>
          </div>
        ) : vaults.map((vault, i) => {
          const pct = vault.target_amount > 0 ? Math.min(100, (vault.current_amount / vault.target_amount) * 100) : 0
          const color = vaultColors[i % vaultColors.length]
          return (
            <div key={vault.id} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, padding: "20px", marginBottom: 16, transition: "border-color 0.2s" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(108,71,255,0.3)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = C.border)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏦</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{vault.name}</div>
                    <div style={{ fontSize: 12, color: "#a78fff", fontWeight: 600, marginTop: 2 }}>{vault.interest_rate}% p.a.</div>
                  </div>
                </div>
                <button onClick={() => setShowFund(vault.id)} style={{ background: `${C.brand}20`, border: `1px solid ${C.brand}40`, borderRadius: 10, padding: "6px 14px", color: "#a78fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Add</button>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{fmt(vault.current_amount)}</div>
                  {vault.target_amount > 0 && <div style={{ fontSize: 13, color: C.muted }}>of {fmt(vault.target_amount)}</div>}
                </div>
                {vault.target_amount > 0 && (
                  <>
                    <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg,${color},${color}99)`, borderRadius: 3, transition: "width 0.6s ease" }} />
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{pct.toFixed(0)}% of goal reached</div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

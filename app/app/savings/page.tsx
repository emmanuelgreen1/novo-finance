"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
  success: "#22C55E", danger: "#EF4444",
};

type Vault = {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  interest_rate: number;
  icon: string;
  color: string;
  locked: boolean;
  maturity_date: string | null;
  created_at: string;
};

const ICONS  = ["🛡️","🏠","📱","✈️","💍","🚗","📚","💻","🎓","🏋️","🎁","💰"];
const COLORS = ["#6C47FF","#2196f3","#ff9800","#e91e63","#22C55E","#06b6d4","#f59e0b"];

const PLAN_OPTIONS = [
  { label: "Flexible — 12% p.a.",          rate: 12, locked: false, months: 0  },
  { label: "3-month lock — 15% p.a.",      rate: 15, locked: true,  months: 3  },
  { label: "6-month lock — 18% p.a.",      rate: 18, locked: true,  months: 6  },
  { label: "12-month lock — 20% p.a.",     rate: 20, locked: true,  months: 12 },
];

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

export default function SavingsPage() {
  const router = useRouter();
  const [uid, setUid]           = useState("");
  const [vaults, setVaults]     = useState<Vault[]>([]);
  const [walletBal, setWalletBal] = useState(0);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName]       = useState("");
  const [newTarget, setNewTarget]   = useState("");
  const [newPlan, setNewPlan]       = useState(0);
  const [newIcon, setNewIcon]       = useState(ICONS[0]);
  const [newColor, setNewColor]     = useState(COLORS[0]);

  // Add/Withdraw modal
  const [modal, setModal] = useState<{ vault: Vault; mode: "add" | "withdraw" } | null>(null);
  const [txAmount, setTxAmount] = useState("");

  async function loadData(userId: string) {
    try {
      const [{ data: vaultData }, { data: walData }] = await Promise.all([
        supabase.from("savings_vaults").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
        supabase.from("wallets").select("balance").eq("user_id", userId).single(),
      ]);
      setVaults((vaultData as Vault[]) ?? []);
      setWalletBal(walData?.balance ?? 0);
    } catch {
      setError("Could not load account data. Check your connection and refresh.");
    }
  }

  useEffect(() => {
    async function init() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUid(session.userId);
      await loadData(session.userId);
      setLoading(false);
    }
    init();
  }, [router]);

  async function createVault() {
    setError("");
    if (!newName.trim())         { setError("Enter a vault name."); return; }
    if (!newTarget || parseFloat(newTarget) < 100) { setError("Enter a target of at least ₦100."); return; }
    setSaving(true);
    const plan = PLAN_OPTIONS[newPlan];
    let maturity: string | null = null;
    if (plan.locked && plan.months > 0) {
      const d = new Date();
      d.setMonth(d.getMonth() + plan.months);
      maturity = d.toISOString();
    }
    const { error: err } = await supabase.from("savings_vaults").insert({
      user_id: uid,
      name: newName.trim(),
      target_amount: parseFloat(newTarget),
      current_amount: 0,
      interest_rate: plan.rate,
      icon: newIcon,
      color: newColor,
      locked: plan.locked,
      maturity_date: maturity,
    });
    if (err) { setError(err.message); setSaving(false); return; }
    await loadData(uid);
    setShowCreate(false);
    setNewName(""); setNewTarget(""); setNewPlan(0);
    setSaving(false);
  }

  async function doTransaction() {
    if (!modal) return;
    setError("");
    const amt = parseFloat(txAmount);
    if (!amt || isNaN(amt) || amt < 1) { setError("Enter a valid amount."); return; }

    const { vault, mode } = modal;
    setSaving(true);

    try {
      // Re-fetch live balance to close the stale-state window (DI-02 partial fix)
      const { data: freshWallet, error: walErr } = await supabase
        .from("wallets").select("balance").eq("user_id", uid).single();
      if (walErr || !freshWallet) throw new Error("Could not load wallet. Please try again.");
      const liveBal = freshWallet.balance;

      if (mode === "add") {
        if (amt > liveBal) { setError(`Insufficient balance. Your wallet has ${fmt(liveBal)}.`); setSaving(false); return; }

        // Server-side guard: .gte() ensures the UPDATE only runs if balance is still sufficient
        const [r1, r2] = await Promise.all([
          supabase.from("wallets")
            .update({ balance: liveBal - amt })
            .eq("user_id", uid)
            .gte("balance", amt),
          supabase.from("savings_vaults")
            .update({ current_amount: vault.current_amount + amt })
            .eq("id", vault.id),
        ]);
        if (r1.error) throw new Error(r1.error.message);
        if (r2.error) throw new Error(r2.error.message);
        await supabase.from("transactions").insert({
          sender_id: uid, amount: amt, type: "savings",
          description: `Savings: ${vault.name}`, status: "success",
        });
      } else {
        if (vault.locked) { setError("This vault is locked until maturity."); setSaving(false); return; }
        if (amt > vault.current_amount) { setError(`Vault only has ${fmt(vault.current_amount)}.`); setSaving(false); return; }

        const [r1, r2] = await Promise.all([
          supabase.from("savings_vaults")
            .update({ current_amount: vault.current_amount - amt })
            .eq("id", vault.id),
          supabase.from("wallets")
            .update({ balance: liveBal + amt })
            .eq("user_id", uid),
        ]);
        if (r1.error) throw new Error(r1.error.message);
        if (r2.error) throw new Error(r2.error.message);
        await supabase.from("transactions").insert({
          receiver_id: uid, amount: amt, type: "receive",
          description: `Withdrawal from ${vault.name}`, status: "success",
        });
      }

      await loadData(uid);
      setModal(null);
      setTxAmount("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const totalSaved    = vaults.reduce((s, v) => s + v.current_amount, 0);
  const totalInterest = vaults.reduce((s, v) => s + (v.current_amount * v.interest_rate) / 100 / 12, 0);

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 16px", background: "rgba(255,255,255,0.04)",
    border: `1px solid ${C.border}`, borderRadius: 12, color: "white",
    fontSize: 14, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>Savings Vaults</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Your money, growing every day</div>

      {/* Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
        <div style={{ background: `linear-gradient(135deg,rgba(108,71,255,0.2),rgba(108,71,255,0.05))`, border: "1px solid rgba(108,71,255,0.2)", borderRadius: 16, padding: 16 }}>
          <div style={{ fontSize: 12, color: C.muted }}>Total Saved</div>
          {loading ? <Skeleton w="80%" h={28} /> : <div style={{ fontSize: 20, fontWeight: 900, color: C.brand }}>{fmt(totalSaved)}</div>}
        </div>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 16 }}>
          <div style={{ fontSize: 12, color: C.muted }}>Est. Monthly Interest</div>
          {loading ? <Skeleton w="80%" h={28} /> : <div style={{ fontSize: 20, fontWeight: 900, color: C.success }}>{fmt(totalInterest)}</div>}
        </div>
      </div>

      {/* Rate banner */}
      <div style={{ background: "linear-gradient(135deg,rgba(34,197,94,0.15),rgba(34,197,94,0.05))", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 16, padding: "14px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Earn up to 20% p.a.</div>
          <div style={{ fontSize: 12, color: C.muted }}>Lock savings for higher rates</div>
        </div>
        <div style={{ fontSize: 30 }}>📈</div>
      </div>

      {/* Vault list */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
          {[1, 2, 3].map(i => <Skeleton key={i} w="100%" h={110} />)}
        </div>
      ) : vaults.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0 32px", color: C.muted }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏦</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No vaults yet</div>
          <div style={{ fontSize: 13 }}>Create your first savings vault below.</div>
        </div>
      ) : (
        <div style={{ marginBottom: 20 }}>
          {vaults.map(v => {
            const pct = v.target_amount > 0 ? Math.min(100, Math.round((v.current_amount / v.target_amount) * 100)) : 0;
            const matLabel = v.maturity_date
              ? new Date(v.maturity_date).toLocaleDateString("en-NG", { month: "short", year: "numeric" })
              : "Flexible";
            return (
              <div key={v.id} style={{ background: C.card, borderRadius: 20, padding: 18, marginBottom: 12, border: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 26 }}>{v.icon}</div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{v.name}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 3 }}>
                        <span style={{ fontSize: 11, color: v.color, background: `${v.color}20`, padding: "2px 8px", borderRadius: 50 }}>{v.interest_rate}% p.a.</span>
                        {v.locked && <span style={{ fontSize: 11, color: "#ff9800", background: "rgba(255,152,0,0.1)", padding: "2px 8px", borderRadius: 50 }}>🔒 Locked</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 16, fontWeight: 900 }}>{fmt(v.current_amount)}</div>
                    <div style={{ fontSize: 11, color: C.muted }}>of {fmt(v.target_amount)}</div>
                  </div>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, marginBottom: 8 }}>
                  <div style={{ height: 6, width: `${pct}%`, background: v.color, borderRadius: 3, transition: "width 0.5s" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 12, color: C.muted }}>{pct}% · Matures {matLabel}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => { setModal({ vault: v, mode: "add" }); setTxAmount(""); setError(""); }}
                      style={{ background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.2)", color: C.brand, borderRadius: 8, padding: "5px 12px", fontSize: 12, cursor: "pointer" }}>
                      Add
                    </button>
                    {!v.locked && (
                      <button onClick={() => { setModal({ vault: v, mode: "withdraw" }); setTxAmount(""); setError(""); }}
                        style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: C.danger, borderRadius: 8, padding: "5px 12px", fontSize: 12, cursor: "pointer" }}>
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button onClick={() => { setShowCreate(true); setError(""); }}
        style={{ width: "100%", background: C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 16, padding: 16, cursor: "pointer", fontSize: 16 }}>
        + Create New Vault
      </button>

      {/* ── Create Vault Modal ── */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setShowCreate(false)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)", maxHeight: "85vh", overflowY: "auto" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Create New Vault</div>

            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>}

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 6 }}>VAULT NAME</label>
              <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. New Car" style={inputStyle} />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 6 }}>TARGET AMOUNT (₦)</label>
              <input type="number" value={newTarget} onChange={e => setNewTarget(e.target.value)} placeholder="500000" style={inputStyle} />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 6 }}>SAVINGS PLAN</label>
              <select value={newPlan} onChange={e => setNewPlan(Number(e.target.value))}
                style={{ ...inputStyle, appearance: "none" }}>
                {PLAN_OPTIONS.map((p, i) => <option key={i} value={i}>{p.label}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 8 }}>ICON</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {ICONS.map(ic => (
                  <button key={ic} onClick={() => setNewIcon(ic)}
                    style={{ width: 40, height: 40, borderRadius: 10, border: `2px solid ${newIcon === ic ? C.brand : C.border}`, background: newIcon === ic ? "rgba(108,71,255,0.2)" : "transparent", fontSize: 20, cursor: "pointer" }}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 8 }}>COLOUR</label>
              <div style={{ display: "flex", gap: 8 }}>
                {COLORS.map(cl => (
                  <button key={cl} onClick={() => setNewColor(cl)}
                    style={{ width: 30, height: 30, borderRadius: "50%", background: cl, border: `3px solid ${newColor === cl ? "white" : "transparent"}`, cursor: "pointer" }} />
                ))}
              </div>
            </div>

            <button onClick={createVault} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.5)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 14, cursor: saving ? "wait" : "pointer", fontSize: 15 }}>
              {saving ? "Creating…" : "Create Vault"}
            </button>
          </div>
        </div>
      )}

      {/* ── Add / Withdraw Modal ── */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setModal(null)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
              {modal.mode === "add" ? "Add to" : "Withdraw from"} {modal.vault.name}
            </div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
              {modal.mode === "add"
                ? `Wallet balance: ${fmt(walletBal)}`
                : `Vault balance: ${fmt(modal.vault.current_amount)}`}
            </div>

            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 16 }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: C.brand }}>₦</span>
              <input type="number" value={txAmount} onChange={e => setTxAmount(e.target.value)} placeholder="0.00"
                style={{ background: "none", border: "none", color: "white", fontSize: 36, fontWeight: 900, width: 200, textAlign: "center", outline: "none" }} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 20 }}>
              {[1000, 5000, 10000, 20000].map(v => (
                <button key={v} onClick={() => setTxAmount(String(v))}
                  style={{ background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.2)", color: "#a78fff", borderRadius: 10, padding: "6px 12px", cursor: "pointer", fontSize: 12 }}>
                  ₦{v >= 1000 ? `${v / 1000}k` : v}
                </button>
              ))}
            </div>

            <button onClick={doTransaction} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.5)" : modal.mode === "withdraw" ? C.danger : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 14, cursor: saving ? "wait" : "pointer", fontSize: 15 }}>
              {saving ? "Processing…" : modal.mode === "add" ? "Add to Vault" : "Withdraw"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

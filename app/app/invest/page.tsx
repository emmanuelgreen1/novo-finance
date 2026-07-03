"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
  danger: "#EF4444", success: "#22C55E",
};

type Product = {
  id: string;
  name: string;
  rate: number;       // annual % rate
  rateLabel: string;  // "22% p.a." or "Variable"
  minAmount: number;
  minLabel: string;
  risk: "Low" | "Low-Medium" | "Medium" | "High";
  icon: string;
  color: string;
  desc: string;
  tenor: number | null; // days to maturity, null = open-ended
};

type Holding = {
  id: string;
  product_id: string;
  product_name: string;
  amount: number;
  rate: number;
  color: string;
  icon: string;
  invested_at: string;
  maturity_date: string | null;
};

const PRODUCTS: Product[] = [
  { id: "tbill",   name: "Treasury Bills",      rate: 22,   rateLabel: "22% p.a.",   minAmount: 10000,  minLabel: "₦10,000",  risk: "Low",        icon: "🏛️", color: "#6C47FF", desc: "CBN-backed, risk-free investments",     tenor: 91  },
  { id: "mmf",     name: "Money Market Fund",   rate: 18,   rateLabel: "18% p.a.",   minAmount: 1000,   minLabel: "₦1,000",   risk: "Low",        icon: "💰", color: "#2196f3", desc: "Liquid daily interest — withdraw anytime", tenor: null },
  { id: "bond",    name: "Fixed Income Bonds",  rate: 19.5, rateLabel: "19.5% p.a.", minAmount: 50000,  minLabel: "₦50,000",  risk: "Low-Medium", icon: "📜", color: "#ff9800", desc: "FGN & corporate bonds",                tenor: 180 },
  { id: "eurobond",name: "Eurobonds",           rate: 7.5,  rateLabel: "7.5% p.a.",  minAmount: 790000, minLabel: "$500",      risk: "Medium",     icon: "🌍", color: "#9c27b0", desc: "Dollar-denominated sovereign bonds",    tenor: 365 },
  { id: "nse",     name: "Nigerian Stocks",     rate: 0,    rateLabel: "Variable",   minAmount: 5000,   minLabel: "₦5,000",   risk: "High",       icon: "📈", color: "#f44336", desc: "NSE-listed company shares",            tenor: null },
  { id: "us",      name: "US Stocks",           rate: 0,    rateLabel: "Variable",   minAmount: 15800,  minLabel: "$10",       risk: "High",       icon: "🗽", color: "#3f51b5", desc: "Apple, Tesla, Google & more",          tenor: null },
];

const RISK_COLOR: Record<string, string> = {
  "Low": "#22C55E", "Low-Medium": "#ff9800", "Medium": "#f59e0b", "High": "#EF4444",
};

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

export default function InvestPage() {
  const router = useRouter();
  const [uid, setUid]             = useState("");
  const [walletBal, setWalletBal] = useState(0);
  const [holdings, setHoldings]   = useState<Holding[]>([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");
  const [lastInvest, setLastInvest] = useState<string | null>(null);

  // Modal state
  const [selected, setSelected]   = useState<Product | null>(null);
  const [amount, setAmount]       = useState("");

  async function loadData(userId: string) {
    try {
      const [{ data: walData }, { data: holdData }] = await Promise.all([
        supabase.from("wallets").select("balance").eq("user_id", userId).single(),
        supabase.from("investments").select("*").eq("user_id", userId).order("invested_at", { ascending: false }).limit(100),
      ]);
      setWalletBal(walData?.balance ?? 0);
      setHoldings((holdData as Holding[]) ?? []);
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

  async function invest() {
    if (!selected) return;
    setError("");
    const amt = parseFloat(amount);
    if (!amt || isNaN(amt))          { setError("Enter a valid amount."); return; }
    if (amt < selected.minAmount)    { setError(`Minimum investment is ${selected.minLabel}.`); return; }
    if (amt > walletBal)             { setError(`Insufficient balance. Your wallet has ${fmt(walletBal)}.`); return; }

    setSaving(true);
    let maturityDate: string | null = null;
    if (selected.tenor) {
      const d = new Date();
      d.setDate(d.getDate() + selected.tenor);
      maturityDate = d.toISOString();
    }

    const [r1, r2, r3] = await Promise.all([
      supabase.from("wallets").update({ balance: walletBal - amt }).eq("user_id", uid),
      supabase.from("investments").insert({
        user_id: uid,
        product_id: selected.id,
        product_name: selected.name,
        amount: amt,
        rate: selected.rate,
        color: selected.color,
        icon: selected.icon,
        maturity_date: maturityDate,
      }),
      supabase.from("transactions").insert({
        sender_id: uid, amount: amt, type: "invest",
        description: `Invested in ${selected.name}`, status: "success",
      }),
    ]);

    if (r1.error || r2.error) {
      setError(r1.error?.message ?? r2.error?.message ?? "Investment failed.");
      setSaving(false);
      return;
    }

    setLastInvest(`${fmt(amt)} → ${selected.name}`);
    await loadData(uid);
    setSelected(null);
    setAmount("");
    setSaving(false);
  }

  async function liquidate(holding: Holding) {
    setSaving(true);
    setError("");
    try {
      // Re-fetch current balance to avoid stale-state over-credit (DI-06 fix)
      const { data: freshWallet, error: walErr } = await supabase
        .from("wallets").select("balance").eq("user_id", uid).single();
      if (walErr || !freshWallet) throw new Error("Could not verify wallet balance.");

      const [r1, r2, r3] = await Promise.all([
        supabase.from("wallets")
          .update({ balance: freshWallet.balance + holding.amount })
          .eq("user_id", uid),
        supabase.from("investments").delete().eq("id", holding.id),
        supabase.from("transactions").insert({
          receiver_id: uid, amount: holding.amount, type: "receive",
          description: `Liquidated: ${holding.product_name}`, status: "success",
        }),
      ]);

      if (r1.error) throw new Error("Wallet credit failed: " + r1.error.message);
      if (r2.error) throw new Error("Investment removal failed: " + r2.error.message);
      if (r3.error) console.warn("Transaction log failed:", r3.error.message);

      await loadData(uid);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Liquidation failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const totalPortfolio  = holdings.reduce((s, h) => s + h.amount, 0);
  const estimatedReturn = holdings.reduce((s, h) => s + (h.rate > 0 ? (h.amount * h.rate) / 100 / 12 : 0), 0);

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "13px 16px", background: "rgba(255,255,255,0.04)",
    border: `1px solid ${C.border}`, borderRadius: 12, color: "white",
    fontSize: 15, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>Investments</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Grow your wealth from ₦1,000</div>

      {/* Success banner */}
      {lastInvest && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 14, padding: "13px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.success }}>✓ Investment placed!</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{lastInvest}</div>
          </div>
          <button onClick={() => setLastInvest(null)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
      )}

      {/* Portfolio summary */}
      <div style={{ background: `linear-gradient(135deg,rgba(108,71,255,0.2),rgba(108,71,255,0.05))`, border: `1px solid rgba(108,71,255,0.2)`, borderRadius: 20, padding: 20, marginBottom: 24 }}>
        {loading ? (
          <Skeleton w="60%" h={36} />
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, color: C.muted }}>Portfolio Value</div>
              <div style={{ fontSize: 28, fontWeight: 900, marginTop: 2 }}>{fmt(totalPortfolio)}</div>
              {estimatedReturn > 0 && (
                <div style={{ fontSize: 13, color: C.success, marginTop: 4 }}>
                  ~{fmt(estimatedReturn)}/month estimated return
                </div>
              )}
              {totalPortfolio === 0 && (
                <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Start investing below</div>
              )}
            </div>
            <div style={{ fontSize: 44 }}>📊</div>
          </div>
        )}
      </div>

      {/* My holdings */}
      {holdings.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 12 }}>MY HOLDINGS</div>
          {holdings.map(h => {
            const matLabel = h.maturity_date
              ? new Date(h.maturity_date).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })
              : "Open-ended";
            const monthlyReturn = h.rate > 0 ? (h.amount * h.rate) / 100 / 12 : null;
            return (
              <div key={h.id} style={{ background: C.card, borderRadius: 16, padding: "14px 16px", marginBottom: 10, border: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 13, background: h.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{h.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{h.product_name}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>
                      {h.rate > 0 ? `${h.rate}% p.a.` : "Variable"} · Matures {matLabel}
                    </div>
                    {monthlyReturn && (
                      <div style={{ fontSize: 11, color: C.success, marginTop: 2 }}>~{fmt(monthlyReturn)}/mo</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>{fmt(h.amount)}</div>
                    <button onClick={() => liquidate(h)}
                      style={{ fontSize: 11, color: C.danger, background: "none", border: "none", cursor: "pointer", marginTop: 4, padding: 0 }}>
                      Liquidate
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product list */}
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 12 }}>AVAILABLE PRODUCTS</div>
      {PRODUCTS.map(p => (
        <div key={p.id} onClick={() => { setSelected(p); setAmount(""); setError(""); }}
          style={{ display: "flex", alignItems: "center", gap: 14, padding: 16, background: C.card, borderRadius: 16, marginBottom: 10, border: `1px solid ${C.border}`, cursor: "pointer" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: p.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>{p.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</div>
            <div style={{ fontSize: 12, color: C.muted }}>{p.desc}</div>
            <div style={{ display: "flex", gap: 6, marginTop: 5, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, color: p.color, background: p.color + "18", padding: "2px 8px", borderRadius: 50 }}>{p.rateLabel}</span>
              <span style={{ fontSize: 11, color: C.muted }}>Min {p.minLabel}</span>
              <span style={{ fontSize: 11, color: RISK_COLOR[p.risk], background: RISK_COLOR[p.risk] + "18", padding: "2px 8px", borderRadius: 50 }}>{p.risk} risk</span>
              {p.tenor && <span style={{ fontSize: 11, color: C.muted }}>{p.tenor}d tenor</span>}
            </div>
          </div>
          <div style={{ color: C.muted, fontSize: 18 }}>›</div>
        </div>
      ))}

      {/* ── Invest Modal ── */}
      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setSelected(null)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>

            {/* Product header */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
              <div style={{ width: 52, height: 52, borderRadius: 16, background: selected.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>{selected.icon}</div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900 }}>{selected.name}</div>
                <div style={{ fontSize: 13, color: C.muted }}>{selected.desc}</div>
              </div>
            </div>

            {/* Details grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
              {[
                ["Returns",  selected.rateLabel],
                ["Min",      selected.minLabel],
                ["Risk",     selected.risk],
                ["Tenor",    selected.tenor ? `${selected.tenor} days` : "Open"],
              ].map(([k, v]) => (
                <div key={k} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 14px" }}>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 3 }}>{k}</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 12, color: C.muted, marginBottom: 6 }}>
              Wallet balance: <span style={{ color: "white", fontWeight: 700 }}>{fmt(walletBal)}</span>
            </div>

            {/* Quick amounts */}
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              {[selected.minAmount, selected.minAmount * 5, selected.minAmount * 10].map(v => (
                <button key={v} onClick={() => setAmount(String(v))}
                  style={{ flex: 1, padding: "9px 6px", background: amount === String(v) ? "rgba(108,71,255,0.2)" : "rgba(255,255,255,0.04)", border: `1px solid ${amount === String(v) ? C.brand : C.border}`, borderRadius: 10, color: amount === String(v) ? C.brand : C.muted, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  {v >= 1000000 ? `₦${v/1000000}M` : v >= 1000 ? `₦${v/1000}k` : `₦${v}`}
                </button>
              ))}
            </div>

            <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
              placeholder={`Min ${selected.minLabel}`} style={{ ...inputStyle, marginBottom: 12 }} />

            {/* Projected return preview */}
            {selected.rate > 0 && parseFloat(amount) >= selected.minAmount && (
              <div style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 13 }}>
                <span style={{ color: C.muted }}>Projected monthly return: </span>
                <span style={{ color: C.success, fontWeight: 700 }}>
                  {fmt((parseFloat(amount) * selected.rate) / 100 / 12)}
                </span>
              </div>
            )}

            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>
            )}

            <button onClick={invest} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.4)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 16, cursor: saving ? "wait" : "pointer", fontSize: 16 }}>
              {saving ? "Processing…" : `Invest ${parseFloat(amount) >= 1 ? fmt(parseFloat(amount)) : ""}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

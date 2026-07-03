"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
  danger: "#EF4444", success: "#22C55E",
};

// Mid-market rates vs NGN (approximate — real app would call an FX API)
// Stored here so the calculator works offline; "refreshed" on load via a
// free open-exchange-rates-style endpoint if available, falls back to these.
const BASE_RATES: Record<string, number> = {
  NGN: 1,
  USD: 1 / 1580,
  GBP: 1 / 1995,
  EUR: 1 / 1725,
  CAD: 1 / 1160,
  AED: 1 / 430,
};

const CURRENCIES = [
  { code: "NGN", flag: "🇳🇬", name: "Nigerian Naira"   },
  { code: "USD", flag: "🇺🇸", name: "US Dollar"         },
  { code: "GBP", flag: "🇬🇧", name: "British Pound"     },
  { code: "EUR", flag: "🇪🇺", name: "Euro"               },
  { code: "CAD", flag: "🇨🇦", name: "Canadian Dollar"   },
  { code: "AED", flag: "🇦🇪", name: "UAE Dirham"         },
];

type FxWallet = { currency: string; balance: number };
type FxTx     = { id: string; amount: number; description: string | null; created_at: string };

function fmtCurr(n: number, code: string) {
  const sym: Record<string, string> = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", CAD: "CA$", AED: "AED " };
  return (sym[code] ?? code + " ") + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

export default function ExchangePage() {
  const router = useRouter();
  const [uid, setUid]           = useState("");
  const [ngnBalance, setNgnBalance] = useState(0);
  const [fxWallets, setFxWallets]   = useState<FxWallet[]>([]);
  const [history, setHistory]       = useState<FxTx[]>([]);
  const [rates, setRates]           = useState<Record<string, number>>(BASE_RATES);
  const [ratesUpdated, setRatesUpdated] = useState("");
  const [loading, setLoading]       = useState(true);

  const [fromCode, setFromCode] = useState("NGN");
  const [toCode, setToCode]     = useState("USD");
  const [fromAmt, setFromAmt]   = useState("100000");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState("");
  const [lastDeal, setLastDeal]     = useState<string | null>(null);

  // Convert fromAmt → toAmt using current rates
  const toAmt = (() => {
    const n = parseFloat(fromAmt);
    if (!n || isNaN(n)) return "0.00";
    const ngnValue = n / rates[fromCode];
    const result   = ngnValue * rates[toCode];
    return result.toFixed(toCode === "NGN" ? 2 : 4);
  })();

  const rate1 = (rates[toCode] / rates[fromCode]);

  async function loadData(userId: string) {
    try {
      const [{ data: walData }, { data: fxData }, { data: txData }] = await Promise.all([
        supabase.from("wallets").select("balance").eq("user_id", userId).single(),
        supabase.from("fx_wallets").select("currency,balance").eq("user_id", userId),
        supabase.from("transactions").select("id,amount,description,created_at")
          .eq("sender_id", userId).eq("type", "exchange")
          .order("created_at", { ascending: false }).limit(8),
      ]);
      setNgnBalance(walData?.balance ?? 0);
      setFxWallets((fxData as FxWallet[]) ?? []);
      setHistory(txData ?? []);
    } catch {
      setError("Could not load account data. Check your connection and refresh.");
    }
  }

  // Try to fetch live rates from exchangerate.host (free, no key needed)
  const fetchRates = useCallback(async () => {
    try {
      const res = await fetch("https://api.exchangerate.host/latest?base=NGN&symbols=USD,GBP,EUR,CAD,AED");
      if (!res.ok) return;
      const json = await res.json();
      if (json?.rates) {
        setRates({ NGN: 1, ...json.rates });
        setRatesUpdated(new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" }));
      }
    } catch {
      // silent — fall back to BASE_RATES already set
    }
  }, []);

  useEffect(() => {
    async function init() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUid(session.userId);
      await Promise.all([loadData(session.userId), fetchRates()]);
      setLoading(false);
    }
    init();
  }, [router, fetchRates]);

  function getFromBalance(): number {
    if (fromCode === "NGN") return ngnBalance;
    return fxWallets.find(w => w.currency === fromCode)?.balance ?? 0;
  }

  async function exchange() {
    setError("");
    const sell = parseFloat(fromAmt);
    const buy  = parseFloat(toAmt);
    if (!sell || sell <= 0)  { setError("Enter an amount to exchange."); return; }
    if (fromCode === toCode) { setError("Choose different currencies."); return; }

    setSubmitting(true);
    try {
      // Re-fetch live balances before debit to close the stale-state window (DI-03 partial fix)
      const [{ data: freshWallet }, { data: freshFx }] = await Promise.all([
        supabase.from("wallets").select("balance").eq("user_id", uid).single(),
        supabase.from("fx_wallets").select("currency,balance").eq("user_id", uid),
      ]);
      const livengn = freshWallet?.balance ?? 0;
      const livefx  = (freshFx as FxWallet[]) ?? [];

      const liveSellBal = fromCode === "NGN"
        ? livengn
        : livefx.find(w => w.currency === fromCode)?.balance ?? 0;

      if (sell > liveSellBal) {
        setError(`Insufficient ${fromCode} balance (available: ${fmtCurr(liveSellBal, fromCode)}).`);
        return;
      }

      // 1. Debit the sell side with server-side guard
      let debitErr: string | null = null;
      if (fromCode === "NGN") {
        const { error } = await supabase.from("wallets")
          .update({ balance: livengn - sell })
          .eq("user_id", uid)
          .gte("balance", sell);
        if (error) debitErr = error.message;
      } else {
        const cur = livefx.find(w => w.currency === fromCode);
        if (!cur) { setError(`No ${fromCode} wallet found.`); return; }
        const { error } = await supabase.from("fx_wallets")
          .update({ balance: cur.balance - sell })
          .eq("user_id", uid).eq("currency", fromCode)
          .gte("balance", sell);
        if (error) debitErr = error.message;
      }
      if (debitErr) throw new Error("Debit failed: " + debitErr);

      // 2. Credit the buy side
      let creditErr: string | null = null;
      if (toCode === "NGN") {
        const { error } = await supabase.from("wallets")
          .update({ balance: livengn + buy }).eq("user_id", uid);
        if (error) creditErr = error.message;
      } else {
        const existing = livefx.find(w => w.currency === toCode);
        const { error } = existing
          ? await supabase.from("fx_wallets")
              .update({ balance: existing.balance + buy })
              .eq("user_id", uid).eq("currency", toCode)
          : await supabase.from("fx_wallets")
              .insert({ user_id: uid, currency: toCode, balance: buy });
        if (error) creditErr = error.message;
      }
      if (creditErr) throw new Error("Credit failed: " + creditErr);

      // 3. Log transaction
      const desc = `FX: ${fmtCurr(sell, fromCode)} → ${fmtCurr(buy, toCode)}`;
      await supabase.from("transactions").insert({
        sender_id: uid, amount: sell, type: "exchange", description: desc, status: "success",
      });

      setLastDeal(desc);
      await loadData(uid);
      setFromAmt("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Exchange failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const fromBalance = getFromBalance();
  const inputStyle: React.CSSProperties = {
    flex: 1, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`,
    borderRadius: 12, padding: "14px 16px", color: "white", fontSize: 22,
    fontWeight: 700, outline: "none", minWidth: 0,
  };
  const selectStyle: React.CSSProperties = {
    background: "rgba(108,71,255,0.12)", border: `1px solid rgba(108,71,255,0.25)`,
    borderRadius: 12, padding: "14px 12px", color: "white", fontSize: 14,
    fontWeight: 700, cursor: "pointer", flexShrink: 0,
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>FX Exchange</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Convert between currencies instantly</div>

      {/* Success banner */}
      {lastDeal && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 14, padding: "13px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.success }}>✓ Exchange complete!</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{lastDeal}</div>
          </div>
          <button onClick={() => setLastDeal(null)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
      )}

      {/* Exchange widget */}
      <div style={{ background: C.card, borderRadius: 24, padding: 20, marginBottom: 20, border: `1px solid ${C.border}` }}>

        {/* Sell side */}
        <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 8 }}>YOU SELL</div>
        <div style={{ display: "flex", gap: 10, marginBottom: 6 }}>
          <input value={fromAmt} onChange={e => setFromAmt(e.target.value)} type="number" placeholder="0.00" style={inputStyle} />
          <select value={fromCode} onChange={e => { setFromCode(e.target.value); setError(""); }} style={selectStyle}>
            {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
          </select>
        </div>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 16 }}>
          {loading ? "…" : `Balance: ${fmtCurr(fromBalance, fromCode)}`}
          {parseFloat(fromAmt) > fromBalance && (
            <span style={{ color: C.danger, marginLeft: 8, fontWeight: 600 }}>Insufficient</span>
          )}
        </div>

        {/* Swap button */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <button onClick={() => { setFromCode(toCode); setToCode(fromCode); setError(""); }}
            style={{ width: 42, height: 42, borderRadius: "50%", background: C.brand, border: "none", color: "white", fontSize: 18, cursor: "pointer", fontWeight: 700 }}>
            ⇅
          </button>
        </div>

        {/* Buy side */}
        <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 8 }}>YOU GET</div>
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <div style={{ ...inputStyle, color: C.brand, display: "flex", alignItems: "center" }}>{toAmt}</div>
          <select value={toCode} onChange={e => { setToCode(e.target.value); setError(""); }} style={selectStyle}>
            {CURRENCIES.filter(c => c.code !== fromCode).map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
          </select>
        </div>

        {/* Rate summary */}
        <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: "11px 14px", marginBottom: 16 }}>
          {[
            ["Rate",    `1 ${fromCode} = ${rate1 < 1 ? rate1.toFixed(6) : rate1.toFixed(2)} ${toCode}`],
            ["Fee",     "Free ✨"],
            ["Updated", ratesUpdated || "Estimated rates"],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: C.muted }}>{k}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>

        {error && (
          <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>
            {error}
          </div>
        )}

        <button onClick={exchange} disabled={submitting || !parseFloat(fromAmt)}
          style={{ width: "100%", background: (!parseFloat(fromAmt) || submitting) ? "rgba(108,71,255,0.35)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 16, cursor: (!parseFloat(fromAmt) || submitting) ? "default" : "pointer", fontSize: 16 }}>
          {submitting ? "Processing…" : "Exchange Now"}
        </button>
      </div>

      {/* Currency wallets */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>My Currency Wallets</div>
        {loading ? (
          [1,2,3].map(i => <Skeleton key={i} w="100%" h={56} />)
        ) : (
          CURRENCIES.map(c => {
            const bal = c.code === "NGN" ? ngnBalance : (fxWallets.find(w => w.currency === c.code)?.balance ?? 0);
            return (
              <div key={c.code} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: C.card, borderRadius: 14, marginBottom: 8, border: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 22 }}>{c.flag}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{c.code}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{c.name}</div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: bal > 0 ? "white" : C.muted }}>
                  {fmtCurr(bal, c.code)}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Live rates ticker */}
      <div style={{ background: C.card, borderRadius: 20, padding: 20, border: `1px solid ${C.border}`, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Exchange Rates (vs NGN)</div>
          <div style={{ fontSize: 11, color: C.brand }}>{ratesUpdated ? `Updated ${ratesUpdated}` : "Estimated"}</div>
        </div>
        {CURRENCIES.filter(c => c.code !== "NGN").map((c, i, arr) => {
          const ngnPer1 = 1 / rates[c.code];
          return (
            <div key={c.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>{c.flag}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>1 {c.code}</span>
              </div>
              <span style={{ fontSize: 14, fontWeight: 600 }}>₦{ngnPer1.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          );
        })}
      </div>

      {/* Exchange history */}
      {history.length > 0 && (
        <div style={{ background: C.card, borderRadius: 20, padding: 20, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Recent Exchanges</div>
          {history.map((tx, i) => (
            <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < history.length - 1 ? `1px solid ${C.border}` : "none" }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>💱</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.description ?? "Exchange"}</div>
                <div style={{ fontSize: 11, color: C.muted }}>{new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

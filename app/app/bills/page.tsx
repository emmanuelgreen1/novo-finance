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

const CATEGORIES = [
  { id: "airtime",     label: "Airtime",     icon: "📱" },
  { id: "data",        label: "Data",        icon: "🌐" },
  { id: "tv",          label: "Cable TV",    icon: "📺" },
  { id: "electricity", label: "Electricity", icon: "💡" },
  { id: "water",       label: "Water",       icon: "💧" },
  { id: "internet",    label: "Internet",    icon: "📡" },
];

const PROVIDERS: Record<string, string[]> = {
  airtime:     ["MTN", "Airtel", "Glo", "9mobile"],
  data:        ["MTN", "Airtel", "Glo", "9mobile"],
  tv:          ["DSTV", "GOtv", "Startimes", "ShowMax"],
  electricity: ["EKEDC", "IKEDC", "AEDC", "KEDCO", "JED", "PHEDC"],
  water:       ["Lagos Water Corp", "Abuja Water Board", "Rivers Water"],
  internet:    ["Spectranet", "Smile", "Swift Networks", "NTEL"],
};

// Data bundle options per network
const DATA_BUNDLES: Record<string, { label: string; amount: number }[]> = {
  MTN:    [{ label: "1GB (1 day)",  amount: 300  }, { label: "2GB (2 days)", amount: 500  }, { label: "5GB (30 days)", amount: 1500 }, { label: "10GB (30 days)", amount: 2500 }, { label: "20GB (30 days)", amount: 4000 }, { label: "50GB (30 days)", amount: 9000  }],
  Airtel: [{ label: "1GB (1 day)",  amount: 350  }, { label: "3GB (7 days)", amount: 700  }, { label: "6GB (30 days)", amount: 1500 }, { label: "12GB (30 days)", amount: 2500 }, { label: "25GB (30 days)", amount: 5000 }, { label: "40GB (30 days)", amount: 8000  }],
  Glo:    [{ label: "1.8GB (1 day)",amount: 300  }, { label: "4GB (7 days)", amount: 500  }, { label: "7.5GB (30 days)", amount: 1500 }, { label: "15GB (30 days)", amount: 2000 }, { label: "30GB (30 days)", amount: 3500 }, { label: "75GB (30 days)", amount: 8000  }],
  "9mobile": [{ label: "1GB", amount: 300 }, { label: "2.5GB", amount: 500 }, { label: "5GB", amount: 1000 }, { label: "11GB", amount: 2000 }, { label: "22GB", amount: 3500 }],
};

const AIRTIME_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

type BillTx = {
  id: string;
  amount: number;
  description: string | null;
  created_at: string;
  status: string;
};

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function BillsPage() {
  const router = useRouter();
  const [uid, setUid]           = useState("");
  const [walletBal, setWalletBal] = useState(0);
  const [history, setHistory]   = useState<BillTx[]>([]);
  const [loading, setLoading]   = useState(true);

  const [tab, setTab]           = useState("airtime");
  const [provider, setProvider] = useState("");
  const [phone, setPhone]       = useState("");
  const [amount, setAmount]     = useState("");
  const [bundle, setBundle]     = useState<{ label: string; amount: number } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState("");
  const [lastPaid, setLastPaid]     = useState<{ tab: string; provider: string; amount: number } | null>(null);

  async function loadData(userId: string) {
    const [{ data: walData }, { data: txData }] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", userId).single(),
      supabase.from("transactions").select("id,amount,description,created_at,status")
        .eq("sender_id", userId).eq("type", "bills")
        .order("created_at", { ascending: false }).limit(10),
    ]);
    setWalletBal(walData?.balance ?? 0);
    setHistory(txData ?? []);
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

  function switchTab(id: string) {
    setTab(id); setProvider(""); setAmount(""); setBundle(null); setError("");
  }

  function getEffectiveAmount(): number {
    if (tab === "data" && bundle) return bundle.amount;
    return parseFloat(amount) || 0;
  }

  function getDescription(): string {
    const cat = CATEGORIES.find(c => c.id === tab)?.label ?? tab;
    if (tab === "data" && bundle) return `${provider} Data — ${bundle.label} → ${phone}`;
    if (tab === "airtime") return `${provider} Airtime ₦${Number(amount).toLocaleString()} → ${phone}`;
    if (tab === "tv")          return `${provider} Subscription → ${phone}`;
    if (tab === "electricity") return `${provider} Token → Meter ${phone}`;
    return `${cat} — ${provider} → ${phone}`;
  }

  async function payBill() {
    setError("");
    const amt = getEffectiveAmount();
    const ref = tab === "airtime" || tab === "data" ? "phone number" : tab === "electricity" ? "meter number" : "account number";
    if (!provider)                  { setError("Select a provider."); return; }
    if (!phone.trim())              { setError(`Enter ${ref}.`); return; }
    if (!amt || amt < 50)           { setError("Select or enter a valid amount (min ₦50)."); return; }
    if (amt > walletBal)            { setError(`Insufficient balance. Your wallet has ${fmt(walletBal)}.`); return; }

    setSubmitting(true);
    const desc = getDescription();
    const [r1, r2] = await Promise.all([
      supabase.from("wallets").update({ balance: walletBal - amt }).eq("user_id", uid),
      supabase.from("transactions").insert({
        sender_id: uid, amount: amt, type: "bills",
        description: desc, status: "success",
      }),
    ]);
    if (r1.error || r2.error) {
      setError(r1.error?.message ?? r2.error?.message ?? "Payment failed. Please try again.");
      setSubmitting(false);
      return;
    }
    setLastPaid({ tab, provider, amount: amt });
    await loadData(uid);
    setProvider(""); setPhone(""); setAmount(""); setBundle(null);
    setSubmitting(false);
  }

  const effectiveAmt = getEffectiveAmount();
  const catProviders = PROVIDERS[tab] ?? [];
  const dataBundles  = tab === "data" && provider ? (DATA_BUNDLES[provider] ?? []) : [];

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "14px 16px", background: "rgba(255,255,255,0.04)",
    border: `1px solid ${C.border}`, borderRadius: 14, color: "white",
    fontSize: 15, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>Bills & Payments</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>Pay any bill in seconds</div>
      {!loading && (
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 20 }}>
          Wallet balance: <span style={{ color: "white", fontWeight: 700 }}>{fmt(walletBal)}</span>
        </div>
      )}

      {/* Success banner */}
      {lastPaid && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 14, padding: "14px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.success }}>✓ Payment successful!</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{CATEGORIES.find(c => c.id === lastPaid.tab)?.label} · {lastPaid.provider} · {fmt(lastPaid.amount)}</div>
          </div>
          <button onClick={() => setLastPaid(null)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
      )}

      {/* Category tabs */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 24 }}>
        {CATEGORIES.map(c => (
          <button key={c.id} onClick={() => switchTab(c.id)}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, padding: "10px 14px", borderRadius: 14, background: tab === c.id ? "rgba(108,71,255,0.15)" : C.card, border: `1px solid ${tab === c.id ? C.brand : C.border}`, color: tab === c.id ? C.brand : C.muted, cursor: "pointer", flexShrink: 0, minWidth: 64 }}>
            <span style={{ fontSize: 20 }}>{c.icon}</span>
            <span style={{ fontSize: 11, fontWeight: 600 }}>{c.label}</span>
          </button>
        ))}
      </div>

      {/* Provider grid */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 10 }}>SELECT PROVIDER</div>
        <div style={{ display: "grid", gridTemplateColumns: catProviders.length <= 4 ? "1fr 1fr" : "1fr 1fr 1fr", gap: 8 }}>
          {catProviders.map(p => (
            <button key={p} onClick={() => { setProvider(p); setBundle(null); setAmount(""); setError(""); }}
              style={{ padding: "13px 10px", background: provider === p ? "rgba(108,71,255,0.15)" : C.card, border: `1px solid ${provider === p ? C.brand : C.border}`, borderRadius: 14, color: provider === p ? C.brand : "white", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {provider && (
        <>
          {/* Phone / reference number */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, display: "block", marginBottom: 8 }}>
              {tab === "airtime" || tab === "data" ? "PHONE NUMBER" : tab === "electricity" ? "METER NUMBER" : "ACCOUNT / SMARTCARD NUMBER"}
            </label>
            <input value={phone} onChange={e => setPhone(e.target.value)}
              placeholder={tab === "airtime" || tab === "data" ? "e.g. 08012345678" : "Enter number"}
              type={tab === "airtime" || tab === "data" ? "tel" : "text"}
              style={inputStyle} />
          </div>

          {/* Amount — airtime: preset grid, data: bundle grid, others: free input */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, display: "block", marginBottom: 10 }}>
              {tab === "data" ? "SELECT BUNDLE" : "AMOUNT"}
            </label>

            {tab === "airtime" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
                {AIRTIME_AMOUNTS.map(v => (
                  <button key={v} onClick={() => setAmount(String(v))}
                    style={{ padding: 12, background: amount === String(v) ? "rgba(108,71,255,0.15)" : C.card, border: `1px solid ${amount === String(v) ? C.brand : C.border}`, borderRadius: 12, color: amount === String(v) ? C.brand : "white", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                    {fmt(v)}
                  </button>
                ))}
              </div>
            )}

            {tab === "data" && dataBundles.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {dataBundles.map(b => (
                  <button key={b.label} onClick={() => setBundle(b)}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 16px", background: bundle?.label === b.label ? "rgba(108,71,255,0.15)" : C.card, border: `1px solid ${bundle?.label === b.label ? C.brand : C.border}`, borderRadius: 14, color: "white", cursor: "pointer" }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{b.label}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: bundle?.label === b.label ? C.brand : C.muted }}>{fmt(b.amount)}</span>
                  </button>
                ))}
              </div>
            )}

            {tab !== "airtime" && tab !== "data" && (
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
                placeholder="Enter amount (₦)" style={inputStyle} />
            )}
          </div>

          {error && (
            <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "11px 14px", marginBottom: 16, fontSize: 13, color: C.danger }}>
              {error}
            </div>
          )}

          {/* Pay button */}
          <button
            onClick={payBill}
            disabled={submitting || !effectiveAmt}
            style={{ width: "100%", background: (!effectiveAmt || submitting) ? "rgba(108,71,255,0.3)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 16, padding: 16, cursor: (!effectiveAmt || submitting) ? "default" : "pointer", fontSize: 16, marginBottom: 28 }}>
            {submitting ? "Processing…" : effectiveAmt ? `Pay ${fmt(effectiveAmt)}` : "Pay Bill"}
          </button>
        </>
      )}

      {/* Recent bills */}
      <div style={{ background: C.card, borderRadius: 20, padding: 20, border: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Recent Bills</div>
        {loading ? (
          <div style={{ color: C.muted, fontSize: 13 }}>Loading…</div>
        ) : history.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px 0", color: C.muted, fontSize: 13 }}>No bill payments yet.</div>
        ) : (
          history.map((tx, i) => (
            <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < history.length - 1 ? `1px solid ${C.border}` : "none" }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                {CATEGORIES.find(c => tx.description?.toLowerCase().includes(c.label.toLowerCase()))?.icon ?? "📋"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.description ?? "Bill payment"}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                  {new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.danger }}>-{fmt(tx.amount)}</div>
                <div style={{ fontSize: 10, color: C.success, fontWeight: 600, textTransform: "uppercase" }}>{tx.status}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

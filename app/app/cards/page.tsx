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

type Card = {
  id: string;
  label: string;
  type: "naira" | "dollar";
  last4: string;
  expiry: string;
  network: "VISA" | "MASTERCARD";
  frozen: boolean;
  gradient: string;
  created_at: string;
};

type Tx = {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  created_at: string;
  sender_id: string | null;
  receiver_id: string | null;
};

const GRADIENTS = [
  "linear-gradient(135deg,#6C47FF 0%,#4a2eb0 100%)",
  "linear-gradient(135deg,#1a1a2e 0%,#2d2d5e 100%)",
  "linear-gradient(135deg,#0f2027 0%,#203a43 50%,#2c5364 100%)",
  "linear-gradient(135deg,#1a1a1a 0%,#333 100%)",
];

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

function generateLast4() { return String(Math.floor(1000 + Math.random() * 9000)); }
function generateExpiry() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 3 + Math.floor(Math.random() * 2));
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(-2)}`;
}

export default function CardsPage() {
  const router = useRouter();
  const [uid, setUid]             = useState("");
  const [fullName, setFullName]   = useState("");
  const [cards, setCards]         = useState<Card[]>([]);
  const [txs, setTxs]             = useState<Tx[]>([]);
  const [walletBal, setWalletBal] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");

  // Details modal
  const [showDetails, setShowDetails] = useState(false);
  // Create modal
  const [showCreate, setShowCreate]   = useState(false);
  const [newLabel, setNewLabel]       = useState("");
  const [newType, setNewType]         = useState<"naira" | "dollar">("naira");
  // Fund modal
  const [showFund, setShowFund]       = useState(false);
  const [fundAmt, setFundAmt]         = useState("");

  async function loadData(userId: string) {
    const [{ data: cardData }, { data: txData }, { data: walData }, { data: prof }] = await Promise.all([
      supabase.from("cards").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("transactions").select("*")
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .eq("type", "card")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase.from("wallets").select("balance").eq("user_id", userId).single(),
      supabase.from("profiles").select("full_name").eq("id", userId).single(),
    ]);
    setCards((cardData as Card[]) ?? []);
    setTxs(txData ?? []);
    setWalletBal(walData?.balance ?? 0);
    setFullName(prof?.full_name ?? "");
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

  async function toggleFreeze() {
    if (!cards[activeIdx]) return;
    const c = cards[activeIdx];
    await supabase.from("cards").update({ frozen: !c.frozen }).eq("id", c.id);
    await loadData(uid);
  }

  async function createCard() {
    setError("");
    if (!newLabel.trim()) { setError("Enter a card label."); return; }
    setSaving(true);
    const gradIdx = cards.length % GRADIENTS.length;
    const { error: err } = await supabase.from("cards").insert({
      user_id: uid,
      label: newLabel.trim(),
      type: newType,
      last4: generateLast4(),
      expiry: generateExpiry(),
      network: newType === "dollar" ? "MASTERCARD" : "VISA",
      frozen: false,
      gradient: GRADIENTS[gradIdx],
    });
    if (err) { setError(err.message); setSaving(false); return; }
    await loadData(uid);
    setShowCreate(false);
    setNewLabel("");
    setSaving(false);
    setActiveIdx(cards.length); // select the new card
  }

  async function fundCard() {
    setError("");
    const amt = parseFloat(fundAmt);
    if (!amt || isNaN(amt) || amt < 100) { setError("Minimum fund amount is ₦100."); return; }
    if (amt > walletBal) { setError(`Insufficient balance. Your wallet has ${fmt(walletBal)}.`); return; }
    setSaving(true);
    const [r1, r2] = await Promise.all([
      supabase.from("wallets").update({ balance: walletBal - amt }).eq("user_id", uid),
      supabase.from("transactions").insert({
        sender_id: uid, amount: amt, type: "card",
        description: `Card funded: ${cards[activeIdx]?.label ?? "card"}`, status: "success",
      }),
    ]);
    if (r1.error || r2.error) { setError(r1.error?.message ?? r2.error?.message ?? "Failed"); setSaving(false); return; }
    await loadData(uid);
    setShowFund(false);
    setFundAmt("");
    setSaving(false);
  }

  const activeCard = cards[activeIdx] ?? null;
  const cardHolder = fullName.toUpperCase() || "YOUR NAME";

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 16px", background: "rgba(255,255,255,0.04)",
    border: `1px solid ${C.border}`, borderRadius: 12, color: "white",
    fontSize: 14, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>My Cards</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Manage your virtual cards</div>

      {loading ? (
        <Skeleton w="100%" h={180} />
      ) : cards.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0 32px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>💳</div>
          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>No cards yet</div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Create a virtual Naira or Dollar card below.</div>
        </div>
      ) : (
        <>
          {/* Card selector tabs */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
            {cards.map((c, i) => (
              <button key={c.id} onClick={() => setActiveIdx(i)}
                style={{ flexShrink: 0, padding: "6px 14px", borderRadius: 10, background: activeIdx === i ? "rgba(108,71,255,0.15)" : "rgba(255,255,255,0.04)", border: `1px solid ${activeIdx === i ? C.brand : C.border}`, color: activeIdx === i ? C.brand : C.muted, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                {c.label}
              </button>
            ))}
          </div>

          {/* Card visual */}
          {activeCard && (
            <div style={{ background: activeCard.gradient, borderRadius: 24, padding: "26px 22px", marginBottom: 20, position: "relative", overflow: "hidden", opacity: activeCard.frozen ? 0.55 : 1, transition: "opacity 0.3s" }}>
              <div style={{ position: "absolute", right: -30, top: -30, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
              <div style={{ position: "absolute", right: 20, bottom: -50, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
                <div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.6)", marginBottom: 3 }}>{activeCard.label.toUpperCase()}</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>{activeCard.type === "dollar" ? "USD VIRTUAL" : "NGN VIRTUAL"}</div>
                </div>
                <div style={{ fontSize: 18 }}>{activeCard.frozen ? "🔒" : "💳"}</div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 5, color: "white", marginBottom: 22 }}>
                •••• •••• •••• {activeCard.last4}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.5)" }}>CARD HOLDER</div>
                  <div style={{ fontSize: 12, color: "white", fontWeight: 700 }}>{cardHolder}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.5)" }}>EXPIRES</div>
                  <div style={{ fontSize: 12, color: "white", fontWeight: 700 }}>{activeCard.expiry}</div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 900, color: "rgba(255,255,255,0.85)" }}>{activeCard.network}</div>
              </div>
              {activeCard.frozen && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.2)", borderRadius: 24 }}>
                  <div style={{ background: "rgba(0,0,0,0.7)", borderRadius: 12, padding: "8px 20px", fontSize: 14, fontWeight: 700, color: "white" }}>🔒 Card Frozen</div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 24 }}>
            {[
              { icon: activeCard?.frozen ? "🔓" : "🔒", label: activeCard?.frozen ? "Unfreeze" : "Freeze", action: toggleFreeze },
              { icon: "💰", label: "Fund",    action: () => { setShowFund(true); setFundAmt(""); setError(""); } },
              { icon: "📋", label: "Details", action: () => setShowDetails(true) },
              { icon: "📊", label: "History", action: () => {} },
            ].map(a => (
              <button key={a.label} onClick={a.action}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: "12px 6px", cursor: "pointer", color: "white" }}>
                <span style={{ fontSize: 22 }}>{a.icon}</span>
                <span style={{ fontSize: 11, color: C.muted }}>{a.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Create card CTA */}
      <div onClick={() => { setShowCreate(true); setError(""); }}
        style={{ background: "rgba(108,71,255,0.05)", border: "1px dashed rgba(108,71,255,0.3)", borderRadius: 16, padding: 16, marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: C.brand }}>+ Create New Card</div>
          <div style={{ fontSize: 12, color: C.muted }}>Virtual NGN or USD card</div>
        </div>
        <span style={{ fontSize: 20, color: C.muted }}>→</span>
      </div>

      {/* Card transactions */}
      <div style={{ background: C.card, borderRadius: 20, padding: 20, border: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Card Transactions</div>
        {loading ? (
          [1,2,3].map(i => <Skeleton key={i} w="100%" h={44} />)
        ) : txs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px 0", color: C.muted, fontSize: 13 }}>No card transactions yet.</div>
        ) : (
          txs.map((tx, i) => {
            const isCredit = tx.receiver_id === uid;
            return (
              <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < txs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>💳</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.description ?? "Card transaction"}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</div>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: isCredit ? C.success : C.danger }}>
                  {isCredit ? "+" : "-"}{fmt(tx.amount)}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Details Modal ── */}
      {showDetails && activeCard && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setShowDetails(false)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 17, fontWeight: 900, marginBottom: 20 }}>Card Details</div>
            {[
              ["Card Label",   activeCard.label],
              ["Type",         activeCard.type === "dollar" ? "USD Virtual" : "NGN Virtual"],
              ["Network",      activeCard.network],
              ["Card Number",  `•••• •••• •••• ${activeCard.last4}`],
              ["Expires",      activeCard.expiry],
              ["Card Holder",  cardHolder],
              ["Status",       activeCard.frozen ? "🔒 Frozen" : "✅ Active"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, color: C.muted }}>{k}</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
            <button onClick={() => setShowDetails(false)}
              style={{ marginTop: 20, width: "100%", background: C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 14, cursor: "pointer", fontSize: 15 }}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* ── Create Card Modal ── */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setShowCreate(false)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 17, fontWeight: 900, marginBottom: 20 }}>Create New Card</div>

            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>}

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 6 }}>CARD LABEL</label>
              <input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="e.g. My Naira Card" style={inputStyle} />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 8 }}>CARD TYPE</label>
              <div style={{ display: "flex", gap: 10 }}>
                {(["naira", "dollar"] as const).map(t => (
                  <button key={t} onClick={() => setNewType(t)}
                    style={{ flex: 1, padding: 12, borderRadius: 12, border: `2px solid ${newType === t ? C.brand : C.border}`, background: newType === t ? "rgba(108,71,255,0.15)" : "transparent", color: newType === t ? C.brand : C.muted, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
                    {t === "naira" ? "🇳🇬 Naira" : "🇺🇸 Dollar"}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={createCard} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.5)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 14, cursor: saving ? "wait" : "pointer", fontSize: 15 }}>
              {saving ? "Creating…" : "Create Card"}
            </button>
          </div>
        </div>
      )}

      {/* ── Fund Card Modal ── */}
      {showFund && activeCard && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setShowFund(false)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 17, fontWeight: 900, marginBottom: 6 }}>Fund {activeCard.label}</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Wallet balance: {fmt(walletBal)}</div>

            {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 16 }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: C.brand }}>₦</span>
              <input type="number" value={fundAmt} onChange={e => setFundAmt(e.target.value)} placeholder="0.00"
                style={{ background: "none", border: "none", color: "white", fontSize: 36, fontWeight: 900, width: 200, textAlign: "center", outline: "none" }} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 20 }}>
              {[1000, 5000, 10000, 20000].map(v => (
                <button key={v} onClick={() => setFundAmt(String(v))}
                  style={{ background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.2)", color: "#a78fff", borderRadius: 10, padding: "6px 12px", cursor: "pointer", fontSize: 12 }}>
                  ₦{v >= 1000 ? `${v / 1000}k` : v}
                </button>
              ))}
            </div>

            <button onClick={fundCard} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.5)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 14, cursor: saving ? "wait" : "pointer", fontSize: 15 }}>
              {saving ? "Processing…" : "Fund Card"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

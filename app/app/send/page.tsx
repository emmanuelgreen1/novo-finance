"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
  success: "#22C55E", danger: "#EF4444",
};

type Step = "phone" | "amount" | "confirm" | "sending" | "success";

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Confetti() {
  const colors = ["#6C47FF", "#F5A623", "#22C55E", "#3B82F6", "#EC4899", "#a78fff"];
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 200, overflow: "hidden" }}>
      {Array.from({ length: 55 }).map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          width: Math.random() * 9 + 4, height: Math.random() * 9 + 4,
          borderRadius: Math.random() > 0.5 ? "50%" : 3,
          background: colors[i % colors.length],
          left: `${Math.random() * 100}%`, top: "-12px",
          animation: `cffall ${1.5 + Math.random() * 2}s ease-in ${Math.random() * 0.8}s forwards`,
        }} />
      ))}
      <style>{`@keyframes cffall{to{transform:translateY(110vh) rotate(720deg);opacity:0}}`}</style>
    </div>
  );
}

export default function SendPage() {
  const router = useRouter();
  const [step, setStep]                   = useState<Step>("phone");
  const [userId, setUserId]               = useState("");
  const [balance, setBalance]             = useState(0);
  const [phone, setPhone]                 = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amount, setAmount]               = useState("");
  const [description, setDescription]     = useState("");
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState("");
  const [txId, setTxId]                   = useState("");

  useEffect(() => {
    async function init() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUserId(session.userId);
      const { data: wal } = await supabase.from("wallets").select("balance").eq("user_id", session.userId).single();
      if (wal) setBalance(wal.balance);
    }
    init();
  }, [router]);

  async function lookupRecipient() {
    setError("");
    const cleaned = phone.trim().replace(/\D/g, "");
    if (cleaned.length < 10) { setError("Enter a valid phone number (at least 10 digits)"); return; }
    setLoading(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc("novo_lookup", { p_phone: cleaned });
      if (rpcErr) throw new Error(rpcErr.message);
      if (!data?.found) { setError("No Novo account found with that phone number."); return; }
      setRecipientName(data.name);
      setStep("amount");
    } catch (e) {
      setError("Lookup failed. Please run the required SQL in Supabase first.");
    } finally {
      setLoading(false);
    }
  }

  function validateAmount() {
    setError("");
    const amt = parseFloat(amount);
    if (!amt || isNaN(amt))    { setError("Enter a valid amount."); return; }
    if (amt < 100)             { setError("Minimum transfer is ₦100."); return; }
    if (amt > balance)         { setError(`Insufficient balance. Your balance is ${fmt(balance)}.`); return; }
    setStep("confirm");
  }

  async function executeTransfer() {
    setStep("sending");
    setError("");
    try {
      const amt = parseFloat(amount);
      const { data, error: rpcErr } = await supabase.rpc("novo_transfer", {
        p_sender: userId,
        p_recipient_phone: phone.trim().replace(/\D/g, ""),
        p_amount: amt,
        p_description: description.trim() || null,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      if (!data?.ok) { setError(data?.error ?? "Transfer failed. Please try again."); setStep("confirm"); return; }
      setTxId("TXN-" + Math.random().toString(36).substr(2, 8).toUpperCase());
      setBalance(b => b - amt);
      setStep("success");
    } catch (e: any) {
      setError(e.message ?? "Transfer failed. Please try again.");
      setStep("confirm");
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "14px 16px", background: "rgba(255,255,255,0.04)",
    border: `1px solid ${C.border}`, borderRadius: 14, color: "white",
    fontSize: 15, outline: "none", boxSizing: "border-box",
  };

  if (step === "success") return (
    <div style={{ padding: 28, maxWidth: 480, margin: "0 auto", textAlign: "center" }}>
      <Confetti />
      <div style={{ width: 88, height: 88, borderRadius: "50%", background: "rgba(34,197,94,0.15)", border: `2px solid ${C.success}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, margin: "32px auto 24px" }}>✓</div>
      <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 10 }}>Transfer Successful!</div>
      <div style={{ fontSize: 15, color: C.muted, marginBottom: 4 }}>
        You sent <span style={{ color: C.success, fontWeight: 700 }}>{fmt(parseFloat(amount))}</span>
      </div>
      <div style={{ fontSize: 14, color: C.muted, marginBottom: 32 }}>to <strong style={{ color: "white" }}>{recipientName}</strong></div>

      <div style={{ background: C.card, borderRadius: 20, padding: "20px 24px", marginBottom: 28, border: `1px solid ${C.border}`, textAlign: "left" }}>
        {[
          ["Recipient", recipientName],
          ["Amount",    fmt(parseFloat(amount))],
          ["Tx ID",     txId],
          ["Time",      new Date().toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })],
          ["Fee",       "Free ✨"],
          ...(description ? [["Note", description]] : []),
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 13, color: C.muted }}>{k}</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
          </div>
        ))}
      </div>
      <Link href="/app" style={{ display: "block", background: C.brand, color: "white", fontWeight: 700, padding: 16, borderRadius: 16, textDecoration: "none", fontSize: 15 }}>
        Back to Home
      </Link>
    </div>
  );

  const progressSteps: Step[] = ["phone", "amount", "confirm"];
  const progressIdx = progressSteps.indexOf(step === "sending" ? "confirm" : step as Step);

  return (
    <div style={{ padding: "20px", maxWidth: 480, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button onClick={() => step === "amount" ? setStep("phone") : step === "confirm" ? setStep("amount") : router.push("/app")}
          style={{ background: "rgba(108,71,255,0.1)", border: `1px solid ${C.border}`, color: "white", borderRadius: 10, padding: "8px 14px", cursor: "pointer", fontSize: 16 }}>←</button>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Send Money</div>
          <div style={{ fontSize: 12, color: C.muted }}>
            {step === "phone" ? "Enter recipient phone number" : step === "amount" ? `To: ${recipientName}` : "Review & confirm transfer"}
          </div>
        </div>
      </div>

      {/* Progress */}
      <div style={{ display: "flex", gap: 6, marginBottom: 28 }}>
        {progressSteps.map((s, i) => (
          <div key={s} style={{ flex: 1, height: 4, borderRadius: 2, background: progressIdx >= i ? C.brand : "rgba(108,71,255,0.15)", transition: "background 0.3s" }} />
        ))}
      </div>

      {error && (
        <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 14, color: C.danger }}>
          {error}
        </div>
      )}

      {/* ── Step 1: Phone ───────────────────────────────── */}
      {step === "phone" && (
        <div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 12, color: C.muted, marginBottom: 8, fontWeight: 600, letterSpacing: 0.5 }}>RECIPIENT PHONE NUMBER</label>
            <input
              type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="e.g. 08012345678"
              style={inputStyle}
              onKeyDown={e => e.key === "Enter" && lookupRecipient()}
            />
            <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>
              Enter the recipient's phone number — this is their Novo account number.
            </div>
          </div>
          <button onClick={lookupRecipient} disabled={loading || !phone.trim()}
            style={{ width: "100%", padding: 16, background: (!phone.trim() || loading) ? "rgba(108,71,255,0.3)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 16, cursor: (!phone.trim() || loading) ? "default" : "pointer", fontSize: 16 }}>
            {loading ? "Looking up…" : "Find Recipient →"}
          </button>
        </div>
      )}

      {/* ── Step 2: Amount ───────────────────────────────── */}
      {step === "amount" && (
        <div>
          <div style={{ background: C.card, borderRadius: 16, padding: "14px 18px", marginBottom: 24, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: "50%", background: C.brand, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18, flexShrink: 0 }}>
              {recipientName[0]?.toUpperCase() ?? "?"}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{recipientName}</div>
              <div style={{ fontSize: 12, color: C.muted }}>Novo · {phone}</div>
            </div>
            <div style={{ fontSize: 12, color: C.success, fontWeight: 600, background: "rgba(34,197,94,0.1)", borderRadius: 8, padding: "4px 10px" }}>✓ Verified</div>
          </div>

          <div style={{ background: C.card, borderRadius: 20, padding: "28px 24px", marginBottom: 16, border: `1px solid ${C.border}`, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 14, letterSpacing: 0.8 }}>ENTER AMOUNT</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <span style={{ fontSize: 28, fontWeight: 800, color: C.brand }}>₦</span>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" min="100"
                style={{ background: "none", border: "none", color: "white", fontSize: 40, fontWeight: 900, width: 220, textAlign: "center", outline: "none" }} />
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>Balance: {fmt(balance)}</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
              {[1000, 5000, 10000, 20000, 50000].map(v => (
                <button key={v} onClick={() => setAmount(String(v))}
                  style={{ background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.2)", color: "#a78fff", borderRadius: 10, padding: "6px 14px", cursor: "pointer", fontSize: 13 }}>
                  {v >= 1000 ? `₦${v / 1000}k` : `₦${v}`}
                </button>
              ))}
            </div>
          </div>

          <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Add a note (optional)"
            style={{ ...inputStyle, marginBottom: 16 }} />

          <button onClick={validateAmount} disabled={!amount}
            style={{ width: "100%", padding: 16, background: !amount ? "rgba(108,71,255,0.3)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 16, cursor: !amount ? "default" : "pointer", fontSize: 16 }}>
            Continue →
          </button>
        </div>
      )}

      {/* ── Step 3: Confirm ──────────────────────────────── */}
      {(step === "confirm" || step === "sending") && (
        <div>
          <div style={{ background: C.card, borderRadius: 20, padding: "28px 24px", marginBottom: 20, border: `1px solid ${C.border}` }}>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 42, fontWeight: 900, color: C.brand }}>{fmt(parseFloat(amount) || 0)}</div>
              <div style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>to <strong style={{ color: "white" }}>{recipientName}</strong></div>
            </div>
            {[
              ["Recipient",  recipientName],
              ["Phone",      phone],
              ["Amount",     fmt(parseFloat(amount) || 0)],
              ["Fee",        "Free ✨"],
              ["Processing", "Instant"],
              ...(description ? [["Note", description]] : []),
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14, color: C.muted }}>{k}</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>

          <button onClick={executeTransfer} disabled={step === "sending"}
            style={{ width: "100%", padding: 16, background: step === "sending" ? "rgba(108,71,255,0.5)" : C.brand, color: "white", fontWeight: 700, border: "none", borderRadius: 16, cursor: step === "sending" ? "wait" : "pointer", fontSize: 16, marginBottom: 12 }}>
            {step === "sending" ? "Processing…" : "Confirm & Send →"}
          </button>
          <p style={{ textAlign: "center", fontSize: 12, color: C.muted, margin: 0 }}>🔒 Secured by 256-bit encryption</p>
        </div>
      )}
    </div>
  );
}

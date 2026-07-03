"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
};

export default function ReceivePage() {
  const router = useRouter();
  const [accountNumber, setAccountNumber] = useState("");
  const [fullName, setFullName]           = useState("");
  const [initial, setInitial]             = useState("?");
  const [loading, setLoading]             = useState(true);
  const [copied, setCopied]               = useState(false);
  const [copiedFull, setCopiedFull]       = useState(false);

  useEffect(() => {
    async function load() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }

      const [{ data: prof }, { data: wal }] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", session.userId).single(),
        supabase.from("wallets").select("account_number").eq("user_id", session.userId).single(),
      ]);

      const name = prof?.full_name ?? session.fullName ?? "You";
      setFullName(name);
      setInitial(name[0]?.toUpperCase() ?? "?");
      setAccountNumber(wal?.account_number ?? "");
      setLoading(false);
    }
    load();
  }, [router]);

  function copy(text: string, full: boolean) {
    navigator.clipboard?.writeText(text);
    if (full) { setCopiedFull(true); setTimeout(() => setCopiedFull(false), 2000); }
    else      { setCopied(true);     setTimeout(() => setCopied(false), 2000); }
  }

  const displayAcct = accountNumber
    ? accountNumber.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3")
    : "—";

  return (
    <div style={{ padding: 24, maxWidth: 480, margin: "0 auto", fontFamily: "Inter,sans-serif" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px" }}>Receive Money</div>
        <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>
          Share your account number to receive transfers
        </div>
      </div>

      {/* Card */}
      <div style={{ background: `linear-gradient(135deg,${C.brand} 0%,#4a2eb0 60%,#2a1480 100%)`, borderRadius: 28, padding: "32px 24px", marginBottom: 20, textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -30, top: -30, width: 150, height: 150, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <div style={{ position: "absolute", left: -40, bottom: -40, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

        {/* Avatar */}
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(255,255,255,0.2)", border: "3px solid rgba(255,255,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 28, margin: "0 auto 14px", color: "white" }}>
          {loading ? "?" : initial}
        </div>

        <div style={{ fontSize: 18, fontWeight: 800, color: "white", marginBottom: 2 }}>
          {loading ? "Loading…" : fullName}
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginBottom: 24 }}>Novo Account</div>

        {/* Account number block */}
        <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 18, padding: "18px 20px", marginBottom: 16 }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", letterSpacing: 1, marginBottom: 8 }}>ACCOUNT NUMBER</div>
          {loading
            ? <div style={{ height: 40, borderRadius: 8, background: "rgba(255,255,255,0.1)", animation: "pulse 1.6s ease-in-out infinite" }} />
            : <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 6, color: "white" }}>{displayAcct}</div>
          }
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>Novo MFB</div>
        </div>

        <button
          disabled={loading || !accountNumber}
          onClick={() => copy(accountNumber, false)}
          style={{ width: "100%", background: copied ? "rgba(34,197,94,0.25)" : "rgba(255,255,255,0.15)", border: `1px solid ${copied ? "rgba(34,197,94,0.5)" : "rgba(255,255,255,0.25)"}`, color: copied ? "#22C55E" : "white", borderRadius: 14, padding: "13px", cursor: "pointer", fontSize: 14, fontWeight: 700, transition: "all 0.2s" }}>
          {copied ? "✓ Copied!" : "Copy Account Number"}
        </button>
      </div>

      {/* Copy full details */}
      <div style={{ background: C.card, borderRadius: 20, padding: "18px 20px", marginBottom: 16, border: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Full Bank Details</div>
        {[
          ["Account Name",   loading ? "…" : fullName],
          ["Account Number", loading ? "…" : accountNumber],
          ["Bank",           "Novo MFB"],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 13, color: C.muted }}>{k}</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
          </div>
        ))}
        <button
          disabled={loading || !accountNumber}
          onClick={() => copy(`Account Name: ${fullName}\nAccount Number: ${accountNumber}\nBank: Novo MFB`, true)}
          style={{ marginTop: 14, width: "100%", background: copiedFull ? "rgba(34,197,94,0.1)" : "rgba(108,71,255,0.1)", border: `1px solid ${copiedFull ? "rgba(34,197,94,0.3)" : "rgba(108,71,255,0.2)"}`, color: copiedFull ? "#22C55E" : C.brand, borderRadius: 12, padding: "11px", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s" }}>
          {copiedFull ? "✓ Copied!" : "Copy All Details"}
        </button>
      </div>

      <div style={{ textAlign: "center", fontSize: 12, color: C.muted }}>
        ⚡ Transfers to your Novo account arrive in under 3 seconds
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
    </div>
  );
}

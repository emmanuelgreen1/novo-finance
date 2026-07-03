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

type Wallet      = { balance: number; account_number: string };
type Profile     = { full_name: string; phone: string | null };
type Transaction = { id: string; sender_id: string | null; receiver_id: string | null; amount: number; type: string; description: string | null; created_at: string };

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const quickActions = [
  { icon: "💸", label: "Send",      href: "/app/send"         },
  { icon: "📥", label: "Receive",   href: "/app/receive"      },
  { icon: "➕", label: "Add Money", href: "/app/add"          },
  { icon: "📱", label: "Airtime",   href: "/app/bills"        },
  { icon: "💡", label: "Bills",     href: "/app/bills"        },
  { icon: "💱", label: "Exchange",  href: "/app/exchange"     },
  { icon: "📈", label: "Invest",    href: "/app/invest"       },
  { icon: "🪙", label: "Crypto",    href: "/app/crypto"       },
];

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

async function creditWelcomeBonus(userId: string, phone: string | null) {
  try {
    const { data: existing } = await supabase
      .from("wallets").select("balance,account_number").eq("user_id", userId).single();

    if (!existing) {
      const accountNumber = phone?.replace(/\D/g, "") ??
        String(Math.floor(1000000000 + Math.random() * 9000000000));
      const { error: insertErr } = await supabase.from("wallets")
        .insert({ user_id: userId, account_number: accountNumber, balance: 0 });
      if (insertErr) return; // wallet creation failed — abort safely
    }

    // ADD to existing balance, never overwrite (DI-08 fix)
    const currentBalance = existing?.balance ?? 0;
    const { error: updateErr } = await supabase.from("wallets")
      .update({ balance: currentBalance + 50000 })
      .eq("user_id", userId);
    if (updateErr) return;

    await supabase.from("transactions").insert({
      receiver_id: userId, amount: 50000, type: "receive",
      description: "Welcome bonus 🎉", status: "success",
    });
  } catch {
    // Bonus failure must never crash the dashboard — fail silently
  }
}

export default function AppDashboard() {
  const router  = useRouter();
  const [profile, setProfile]           = useState<Profile | null>(null);
  const [wallet, setWallet]             = useState<Wallet | null>(null);
  const [txs, setTxs]                   = useState<Transaction[]>([]);
  const [userId, setUserId]             = useState("");
  const [sessionName, setSessionName]   = useState("");
  const [loading, setLoading]           = useState(true);
  const [hideBalance, setHideBalance]   = useState(false);
  const [copied, setCopied]             = useState(false);

  useEffect(() => {
    async function load() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUserId(session.userId);
      setSessionName(session.fullName ?? "");

      const [{ data: prof }, { data: wal }, { data: txData }] = await Promise.all([
        supabase.from("profiles").select("full_name,phone").eq("id", session.userId).single(),
        supabase.from("wallets").select("balance,account_number").eq("user_id", session.userId).single(),
        supabase.from("transactions")
          .select("*")
          .or(`sender_id.eq.${session.userId},receiver_id.eq.${session.userId}`)
          .order("created_at", { ascending: false })
          .limit(7),
      ]);

      setProfile(prof);

      const noTransactions = !txData || txData.length === 0;
      const needsBonus = (!wal || wal.balance === 0) && noTransactions;

      if (needsBonus) {
        await creditWelcomeBonus(session.userId, prof?.phone ?? null);
        const [{ data: freshWal }, { data: freshTxs }] = await Promise.all([
          supabase.from("wallets").select("balance,account_number").eq("user_id", session.userId).single(),
          supabase.from("transactions").select("*")
            .or(`sender_id.eq.${session.userId},receiver_id.eq.${session.userId}`)
            .order("created_at", { ascending: false }).limit(7),
        ]);
        setWallet(freshWal);
        setTxs(freshTxs ?? []);
      } else {
        setWallet(wal);
        setTxs(txData ?? []);
      }

      setLoading(false);
    }
    load();
  }, [router]);

  function copyAccountNumber() {
    const acct = wallet?.account_number;
    if (!acct) return;
    navigator.clipboard.writeText(acct).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const displayName = (profile?.full_name ?? sessionName).split(" ")[0] || "there";
  const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  };

  return (
    <div style={{ padding: "20px", maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      {/* Greeting */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: C.muted }}>{greeting()},</div>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.5px", minHeight: 30 }}>
          {loading ? <Skeleton w={160} h={28} /> : `${displayName} 👋`}
        </div>
      </div>

      {/* Balance Card */}
      <div style={{ background: `linear-gradient(135deg,${C.brand} 0%,#4a2eb0 60%,#2a1480 100%)`, borderRadius: 24, padding: "24px 22px", marginBottom: 20, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <div style={{ position: "absolute", right: 30, bottom: -60, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginBottom: 6, letterSpacing: 1 }}>TOTAL BALANCE</div>
            {loading
              ? <Skeleton w={180} h={38} />
              : <div style={{ fontSize: 34, fontWeight: 900, color: "white", letterSpacing: -1 }}>
                  {hideBalance ? "₦ ••••••" : fmt(wallet?.balance ?? 0)}
                </div>
            }
          </div>
          <button onClick={() => setHideBalance(v => !v)} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "white", borderRadius: 10, padding: "8px 12px", cursor: "pointer", fontSize: 18, flexShrink: 0 }}>
            {hideBalance ? "🫣" : "👁"}
          </button>
        </div>

        {/* Account Number Row */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(0,0,0,0.25)", borderRadius: 14, padding: "10px 14px" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", marginBottom: 3, letterSpacing: 0.8 }}>ACCOUNT NUMBER (NOVO)</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "white", letterSpacing: 2 }}>
              {loading ? "—" : hideBalance ? "•••••••••••" : (wallet?.account_number ?? "—")}
            </div>
          </div>
          <button onClick={copyAccountNumber} style={{ background: copied ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.1)", border: `1px solid ${copied ? "rgba(34,197,94,0.4)" : "rgba(255,255,255,0.15)"}`, borderRadius: 10, padding: "7px 14px", cursor: "pointer", fontSize: 12, color: copied ? "#22C55E" : "white", fontWeight: 600, flexShrink: 0, transition: "all 0.2s" }}>
            {copied ? "✓ Copied!" : "Copy"}
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ background: C.card, borderRadius: 20, padding: "20px", marginBottom: 20, border: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 16, color: C.muted, letterSpacing: 1 }}>QUICK ACTIONS</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
          {quickActions.map(a => (
            <Link key={a.label} href={a.href} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 7, textDecoration: "none" }}>
              <div style={{ width: 54, height: 54, borderRadius: 16, background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
                {a.icon}
              </div>
              <span style={{ fontSize: 11, color: C.muted, textAlign: "center", lineHeight: 1.3 }}>{a.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Referral Banner */}
      <div style={{ background: "linear-gradient(135deg,rgba(108,71,255,0.15),rgba(108,71,255,0.05))", border: "1px solid rgba(108,71,255,0.25)", borderRadius: 16, padding: "14px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.brand }}>Refer a friend 🎁</div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Earn ₦2,000 for every referral</div>
        </div>
        <button style={{ background: C.brand, color: "white", border: "none", borderRadius: 10, padding: "8px 16px", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>Share</button>
      </div>

      {/* Recent Transactions */}
      <div style={{ background: C.card, borderRadius: 20, padding: 20, border: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Recent Transactions</div>
          <Link href="/app/transactions" style={{ fontSize: 13, color: C.brand, textDecoration: "none" }}>See all</Link>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Skeleton w={44} h={44} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                  <Skeleton w="60%" h={14} /><Skeleton w="40%" h={11} />
                </div>
                <Skeleton w={80} h={14} />
              </div>
            ))}
          </div>
        ) : txs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "28px 0", color: C.muted, fontSize: 14 }}>
            No transactions yet.<br />Send money to get started.
          </div>
        ) : (
          txs.map(tx => {
            const isCredit = tx.receiver_id === userId;
            const icons: Record<string, string> = { send: "↑", receive: "↓", savings: "🐷", bills: "📱" };
            return (
              <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ width: 44, height: 44, borderRadius: 13, background: isCredit ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0, color: isCredit ? C.success : C.danger }}>
                  {icons[tx.type] ?? "↔"}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {tx.description ?? (isCredit ? "Money received" : "Money sent")}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                    {new Date(tx.created_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: isCredit ? C.success : C.danger }}>
                    {isCredit ? "+" : "-"}{fmt(tx.amount)}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, textTransform: "capitalize" }}>{tx.type}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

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

type Filter = "all" | "received" | "sent";

type Tx = {
  id: string;
  sender_id: string | null;
  receiver_id: string | null;
  amount: number;
  type: string;
  status: string;
  description: string | null;
  created_at: string;
  sender_name?: string;
  receiver_name?: string;
};

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000)     return "Just now";
  if (diff < 3600000)   return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000)  return d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  if (diff < 604800000) return d.toLocaleDateString("en-NG", { weekday: "short", hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export default function TransactionsPage() {
  const router = useRouter();
  const [uid, setUid]         = useState("");
  const [txs, setTxs]         = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<Filter>("all");

  useEffect(() => {
    async function load() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUid(session.userId);

      const { data: rawTxs } = await supabase
        .from("transactions")
        .select("*")
        .or(`sender_id.eq.${session.userId},receiver_id.eq.${session.userId}`)
        .order("created_at", { ascending: false })
        .limit(200);

      if (!rawTxs) { setLoading(false); return; }

      // Collect all user IDs we need to resolve names for
      const userIds = new Set<string>();
      rawTxs.forEach(tx => {
        if (tx.sender_id)   userIds.add(tx.sender_id);
        if (tx.receiver_id) userIds.add(tx.receiver_id);
      });

      let nameMap: Record<string, string> = {};
      if (userIds.size > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id,full_name")
          .in("id", [...userIds]);
        nameMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p.full_name]));
      }

      setTxs(rawTxs.map(tx => ({
        ...tx,
        sender_name:   tx.sender_id   ? (nameMap[tx.sender_id]   ?? "Unknown") : null,
        receiver_name: tx.receiver_id ? (nameMap[tx.receiver_id] ?? "Unknown") : null,
      })));
      setLoading(false);
    }
    load();
  }, [router]);

  const filtered = txs.filter(tx => {
    if (filter === "received") return tx.receiver_id === uid;
    if (filter === "sent")     return tx.sender_id === uid && tx.receiver_id !== uid;
    return true;
  });

  // Group by date
  const grouped: Record<string, Tx[]> = {};
  filtered.forEach(tx => {
    const d = new Date(tx.created_at);
    const now = new Date();
    let key: string;
    if (d.toDateString() === now.toDateString()) key = "Today";
    else {
      const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) key = "Yesterday";
      else key = d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
    }
    grouped[key] = [...(grouped[key] ?? []), tx];
  });

  const typeIcon: Record<string, string> = { send: "↑", receive: "↓", savings: "🐷", bills: "📱" };

  const filters: { key: Filter; label: string }[] = [
    { key: "all",      label: "All"       },
    { key: "received", label: "Received"  },
    { key: "sent",     label: "Sent"      },
  ];

  const total = filtered.reduce((s, tx) => {
    const isCredit = tx.receiver_id === uid;
    return s + (isCredit ? tx.amount : -tx.amount);
  }, 0);

  return (
    <div style={{ padding: "20px", maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.5px", marginBottom: 20 }}>Transactions</div>

      {/* Summary */}
      {!loading && filtered.length > 0 && (
        <div style={{ background: C.card, borderRadius: 16, padding: "14px 18px", marginBottom: 20, border: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 12, color: C.muted }}>Net ({filter})</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: total >= 0 ? C.success : C.danger }}>
              {total >= 0 ? "+" : ""}{fmt(Math.abs(total))}
            </div>
          </div>
          <div style={{ fontSize: 13, color: C.muted }}>{filtered.length} transaction{filtered.length !== 1 ? "s" : ""}</div>
        </div>
      )}

      {/* Filter chips */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {filters.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{
              padding: "8px 18px", borderRadius: 50, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13,
              background: filter === f.key ? C.brand : "rgba(255,255,255,0.06)",
              color: filter === f.key ? "white" : C.muted,
              transition: "all 0.2s",
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Skeleton w={46} h={46} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <Skeleton w="55%" h={14} /><Skeleton w="35%" h={11} />
              </div>
              <Skeleton w={88} h={14} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.muted }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>📭</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No transactions</div>
          <div style={{ fontSize: 14 }}>Send or receive money to see history here.</div>
        </div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <div key={date} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: 0.8, marginBottom: 10 }}>{date.toUpperCase()}</div>
            <div style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              {items.map((tx, i) => {
                const isCredit = tx.receiver_id === uid;
                const otherName = isCredit ? (tx.sender_name ?? "Novo") : (tx.receiver_name ?? "Novo");
                return (
                  <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderBottom: i < items.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <div style={{ width: 46, height: 46, borderRadius: 14, background: isCredit ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0, color: isCredit ? C.success : C.danger }}>
                      {typeIcon[tx.type] ?? "↔"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {isCredit
                          ? (tx.sender_id ? `From ${otherName}` : (tx.description ?? "Money received"))
                          : (tx.description ?? `To ${otherName}`)
                        }
                      </div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {formatDate(tx.created_at)}
                        {tx.status && tx.status !== "success" && (
                          <span style={{ marginLeft: 8, color: C.danger, fontWeight: 600 }}>{tx.status}</span>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: isCredit ? C.success : C.danger }}>
                        {isCredit ? "+" : "-"}{fmt(tx.amount)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

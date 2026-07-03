"use client";
export default function AddMoneyPage() {
  const methods = [
    { icon: "🏦", label: "Bank Transfer", desc: "Transfer from any Nigerian bank", time: "Instant" },
    { icon: "💳", label: "Debit Card", desc: "Add money with your card", time: "Instant" },
    { icon: "📱", label: "USSD", desc: "No internet needed", time: "1-2 mins" },
  ];
  return (
    <div style={{ padding: 20, maxWidth: 500, margin: "0 auto", fontFamily: "sans-serif" }}>
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Add Money</div>
      <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 24 }}>Top up your Novo wallet</div>
      {methods.map((m, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: 16, background: "rgba(17,26,17,0.8)", borderRadius: 16, marginBottom: 10, border: "1px solid rgba(108,71,255,0.1)", cursor: "pointer" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>{m.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{m.label}</div>
            <div style={{ fontSize: 12, color: "#9ca3af" }}>{m.desc}</div>
          </div>
          <div style={{ fontSize: 11, color: "#6C47FF", background: "rgba(108,71,255,0.1)", padding: "4px 10px", borderRadius: 50 }}>{m.time}</div>
        </div>
      ))}
    </div>
  );
}

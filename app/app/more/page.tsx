"use client";
import Link from "next/link";

const menuItems = [
  { icon: "💱", label: "FX Exchange", desc: "Convert currencies", href: "/app/exchange" },
  { icon: "📊", label: "Investments", desc: "T-bills, stocks, funds", href: "/app/invest" },
  { icon: "🪙", label: "Crypto", desc: "Buy & sell crypto", href: "/app/crypto" },
  { icon: "📱", label: "Bills & Airtime", desc: "Pay bills instantly", href: "/app/bills" },
  { icon: "👥", label: "Refer & Earn", desc: "Earn NGN 2,000 per referral", href: "#" },
  { icon: "🔐", label: "Security", desc: "Biometrics, PIN, 2FA", href: "#" },
  { icon: "🎧", label: "Support", desc: "24/7 customer care", href: "#" },
  { icon: "📄", label: "Statements", desc: "Download account statements", href: "#" },
  { icon: "⚙️", label: "Settings", desc: "Account preferences", href: "#" },
];

export default function MorePage() {
  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", background: "linear-gradient(135deg,rgba(108,71,255,0.15),rgba(108,71,255,0.05))", borderRadius: 20, border: "1px solid rgba(108,71,255,0.2)", marginBottom: 24 }}>
        <div style={{ width: 54, height: 54, borderRadius: "50%", background: "#6C47FF", display: "flex", alignItems: "center", justifyContent: "center", color: "black", fontWeight: 900, fontSize: 20 }}>A</div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Adaeze Okonkwo</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>adaeze@email.com  •  Premium</div>
        </div>
        <div style={{ marginLeft: "auto", background: "#6C47FF", color: "black", fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 50 }}>VERIFIED</div>
      </div>

      <div style={{ background: "rgba(17,26,17,0.8)", borderRadius: 20, padding: "8px 0", border: "1px solid rgba(108,71,255,0.1)", marginBottom: 16 }}>
        {menuItems.map((item, i) => (
          <Link key={i} href={item.href} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", textDecoration: "none", borderBottom: i < menuItems.length - 1 ? "1px solid rgba(108,71,255,0.07)" : "none", transition: "background 0.15s" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(108,71,255,0.05)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(108,71,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{item.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "white" }}>{item.label}</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>{item.desc}</div>
            </div>
            <div style={{ color: "#6b7280", fontSize: 18 }}>›</div>
          </Link>
        ))}
      </div>

      <div style={{ background: "linear-gradient(135deg,rgba(108,71,255,0.1),transparent)", border: "1px solid rgba(108,71,255,0.2)", borderRadius: 16, padding: 16, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 700, color: "#6C47FF" }}>Refer a Friend</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>Your code: ADAEZE2025</div>
        </div>
        <button style={{ background: "#6C47FF", color: "black", border: "none", borderRadius: 10, padding: "8px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Share</button>
      </div>

      <button style={{ width: "100%", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444", borderRadius: 14, padding: "14px", cursor: "pointer", fontSize: 15, fontWeight: 600 }}>
        Sign Out
      </button>
      <p style={{ textAlign: "center", fontSize: 12, color: "#374151", marginTop: 16 }}>Novo v1.0.0  •  CBN Licensed  •  NDIC Insured</p>
    </div>
  );
}

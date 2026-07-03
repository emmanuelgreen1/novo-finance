"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { getSession, logOut } from "@/lib/auth";
import { LogoMark } from "@/components/NovoLogo";

const C = { bg: "#0A1628", brand: "#6C47FF", border: "rgba(108,71,255,0.12)" };

const navItems = [
  { href: "/app",          label: "Home",    icon: "🏠" },
  { href: "/app/send",     label: "Send",    icon: "💸" },
  { href: "/app/receive",  label: "Receive", icon: "📥" },
  { href: "/app/cards",    label: "Cards",   icon: "💳" },
  { href: "/app/savings",  label: "Save",    icon: "🐷" },
  { href: "/app/more",     label: "More",    icon: "⋯"  },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [authed, setAuthed]     = useState(false);
  const [initial, setInitial]   = useState("U");

  useEffect(() => {
    async function check() {
      const session = await getSession();
      if (!session) {
        router.push("/auth/login");
      } else {
        setInitial(session.fullName?.[0]?.toUpperCase() ?? "U");
        setAuthed(true);
      }
    }
    check();
  }, [router]);

  async function handleSignOut() {
    await logOut();
    router.push("/auth/login");
  }

  if (!authed) return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 44, height: 44, borderRadius: "50%", border: `3px solid ${C.brand}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: "white", display: "flex", flexDirection: "column", fontFamily: "Inter,sans-serif" }}>
      <header style={{ padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, flexShrink: 0, background: "rgba(10,22,40,0.95)", backdropFilter: "blur(16px)", position: "sticky", top: 0, zIndex: 50 }}>
        <Link href="/app" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
          <LogoMark size={30} id="app"/>
          <span style={{ fontWeight: 800, fontSize: 16, color: "white", letterSpacing: "-0.3px" }}>Novo<span style={{ background: "linear-gradient(135deg,#a78fff,#22D3EE)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>.</span></span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button style={{ background: "rgba(108,71,255,0.1)", border: `1px solid ${C.border}`, color: "#a78fff", borderRadius: 8, padding: "6px 10px", fontSize: 16, cursor: "pointer" }}>🔔</button>
          <button onClick={handleSignOut} title="Sign out" style={{ width: 34, height: 34, borderRadius: "50%", background: C.brand, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 800, fontSize: 14, cursor: "pointer", border: "none" }}>
            {initial}
          </button>
        </div>
      </header>

      <main style={{ flex: 1, overflowY: "auto" }}>{children}</main>

      <nav style={{ borderTop: `1px solid ${C.border}`, padding: "8px 0 max(16px,env(safe-area-inset-bottom))", background: "rgba(10,22,40,0.97)", backdropFilter: "blur(20px)", flexShrink: 0, position: "sticky", bottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-around", maxWidth: 600, margin: "0 auto" }}>
          {navItems.map(item => {
            const active = pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 14px", borderRadius: 10, textDecoration: "none", color: active ? C.brand : "rgba(255,255,255,0.4)", transition: "color 0.15s" }}>
                <span style={{ fontSize: 22 }}>{item.icon}</span>
                <span style={{ fontSize: 10, fontWeight: active ? 700 : 400 }}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

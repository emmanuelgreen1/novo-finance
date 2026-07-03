"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { LogoMark } from "@/components/NovoLogo";

/* ─────────────── PALETTE ─────────────── */
const C = {
  bg:      "#0A1628",
  surface: "#0F1E35",
  card:    "#132340",
  brand:   "#6C47FF",
  brandHover: "#7C5CFF",
  brandDim:   "rgba(108,71,255,0.14)",
  brandBorder:"rgba(108,71,255,0.3)",
  gold:    "#F5A623",
  success: "#22C55E",
  danger:  "#EF4444",
  muted:   "rgba(255,255,255,0.45)",
  border:  "rgba(255,255,255,0.08)",
  glass:   "rgba(255,255,255,0.04)",
};

/* ─────────────── DATA ─────────────── */

const features = [
  { icon: "⚡", title: "Instant Transfers",  desc: "Send to any Nigerian bank in under 3 seconds. Zero fees on first 20 transfers monthly.", color: C.brand },
  { icon: "💵", title: "Save in Dollars",    desc: "Open a USD wallet instantly. Protect your savings from naira devaluation.",             color: "#3B82F6" },
  { icon: "💳", title: "Virtual Cards",      desc: "Naira & Dollar virtual cards for online shopping worldwide. Freeze anytime.",            color: "#8B5CF6" },
  { icon: "📱", title: "Pay All Bills",      desc: "DSTV, PHCN, airtime, data — every Nigerian utility in one tap.",                        color: C.gold },
  { icon: "📈", title: "Invest & Grow",      desc: "Treasury bills, money market funds, and US stocks. Start from ₦1,000.",                color: "#EC4899" },
  { icon: "₿",  title: "Crypto Trading",    desc: "Buy, sell, and hold BTC, ETH, USDT and more. Real-time prices.",                        color: "#F97316" },
  { icon: "💱", title: "FX Exchange",       desc: "Convert NGN to USD, GBP, EUR at real mid-market rates. Multi-currency wallets.",           color: "#06B6D4" },
];

const testimonials = [
  { name: "Adaeze Okonkwo", role: "Lagos Entrepreneur",   text: "Novo changed everything about how I manage my business. The USD card alone saved me ₦300k in FX fees last quarter.", avatar: "AO", stars: 5 },
  { name: "Emeka Taiwo",    role: "Remote Software Dev",  text: "Getting paid in dollars at real mid-market rates is a game changer. No other Nigerian fintech does this.",            avatar: "ET", stars: 5 },
  { name: "Fatima Bello",   role: "Abuja Freelancer",     text: "18% p.a. savings rate? I moved everything here. My emergency fund has grown ₦180k in 6 months.",                    avatar: "FB", stars: 5 },
  { name: "Chidi Nwosu",    role: "Kano Import Trader",   text: "I do 20+ transfers a day — zero fees on the first 20. The NIBSS speed is insane. Built for real Nigerians.",         avatar: "CN", stars: 5 },
];

const stats = [
  { value: "2M+",   label: "Active Users",  sub: "across Nigeria" },
  { value: "₦500B+",label: "Processed",     sub: "and counting"   },
  { value: "4.8★",  label: "App Rating",    sub: "on both stores" },
  { value: "99.9%", label: "Uptime",        sub: "guaranteed"     },
];

const trustBadges = [
  { icon: "🏦", label: "Licensed by CBN"   },
  { icon: "🔒", label: "256-bit Encryption"},
  { icon: "🛡️", label: "NDIC Insured"      },
  { icon: "✅", label: "BVN Verified"      },
  { icon: "🌐", label: "NIBSS Connected"   },
  { icon: "📋", label: "PCIDSS Compliant"  },
];

const txList = [
  { name: "Chioma Eze",       type: "Transfer", amount: "-₦45,000",  neg: true,  icon: "↑" },
  { name: "Salary — TechCorp",type: "Credit",   amount: "+₦850,000", neg: false, icon: "↓" },
  { name: "DSTV Premium",     type: "Bills",    amount: "-₦29,500",  neg: true,  icon: "📺" },
  { name: "MTN Data 10GB",    type: "Airtime",  amount: "-₦3,500",   neg: true,  icon: "📶" },
  { name: "Interest Earned",  type: "Savings",  amount: "+₦12,400",  neg: false, icon: "💰" },
];

/* ─────────────── PHONE CONTENT ─────────────── */

function PhoneDashboard({ activeScreen }: { activeScreen: number }) {
  const screens = [
    /* 0 — Dashboard */
    <div key="dash" style={{ padding: "0 0 12px", height: "100%", overflowY: "hidden" }}>
      <div style={{ padding: "20px 18px 16px", background: `linear-gradient(135deg, ${C.surface} 0%, #1a2d50 100%)` }}>
        <div style={{ fontSize: 10, color: C.muted, marginBottom: 4, letterSpacing: 1, textTransform: "uppercase" }}>Total Balance</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-1px" }}>₦2,450,000</div>
        <div style={{ fontSize: 10, color: C.success, marginTop: 3 }}>▲ +₦84,200 this month</div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          {["Send","Receive","Cards","Pay"].map((a, i) => (
            <div key={i} style={{ flex: 1, background: C.brandDim, border: `1px solid ${C.brandBorder}`, borderRadius: 10, padding: "8px 0", textAlign: "center", fontSize: 9, fontWeight: 600, color: "#a78fff" }}>{a}</div>
          ))}
        </div>
      </div>
      <div style={{ margin: "12px 14px", borderRadius: 12, background: "linear-gradient(135deg, #1a2040 0%, #2a1a60 100%)", padding: "12px 14px", border: "1px solid rgba(108,71,255,0.2)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(108,71,255,0.15)" }} />
        <div style={{ position: "absolute", top: 5, right: 5, fontSize: 8, color: C.muted }}>VISA</div>
        <div style={{ fontSize: 8, color: C.muted, marginBottom: 6 }}>Novo Premium •••• 4521</div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "#fff" }}>₦ NGN</div>
        <div style={{ fontSize: 8, color: C.muted, marginTop: 4 }}>Expires 09/28</div>
      </div>
      <div style={{ padding: "0 14px" }}>
        <div style={{ fontSize: 9, fontWeight: 600, color: C.muted, marginBottom: 8, letterSpacing: 0.5, textTransform: "uppercase" }}>Recent Activity</div>
        {txList.map((tx, i) => (
          <div key={i} className="tx-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < txList.length - 1 ? `1px solid ${C.border}` : "none", animationDelay: `${i * 0.08}s` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: tx.neg ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>{tx.icon}</div>
              <div>
                <div style={{ fontSize: 9, fontWeight: 600 }}>{tx.name}</div>
                <div style={{ fontSize: 8, color: C.muted }}>{tx.type}</div>
              </div>
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, color: tx.neg ? C.danger : C.success }}>{tx.amount}</div>
          </div>
        ))}
      </div>
    </div>,

    /* 1 — Send Money */
    <div key="send" style={{ padding: "20px 18px", height: "100%", background: `linear-gradient(160deg, ${C.bg} 0%, ${C.surface} 100%)` }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Send Money</div>
      <div style={{ fontSize: 10, color: C.muted, marginBottom: 6 }}>Recipient</div>
      <div style={{ background: C.glass, borderRadius: 10, padding: "10px 12px", border: `1px solid ${C.border}`, fontSize: 10, marginBottom: 14 }}>Chioma Eze — 0123456789</div>
      <div style={{ fontSize: 10, color: C.muted, marginBottom: 6 }}>Amount</div>
      <div style={{ background: C.brandDim, borderRadius: 10, padding: "14px 12px", border: `1px solid ${C.brandBorder}`, marginBottom: 14 }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: "#a78fff" }}>₦45,000</div>
        <div style={{ fontSize: 9, color: C.muted, marginTop: 2 }}>≈ $28.50 USD</div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {["₦5k","₦10k","₦20k","₦50k"].map((a, i) => (
          <div key={i} style={{ padding: "5px 10px", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, fontSize: 9 }}>{a}</div>
        ))}
      </div>
      <div style={{ background: C.brand, borderRadius: 12, padding: "12px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "#fff" }}>Send Now ⚡</div>
    </div>,

    /* 2 — Savings */
    <div key="savings" style={{ padding: "20px 18px", height: "100%" }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Savings Vaults</div>
      <div style={{ fontSize: 9, color: "#a78fff", marginBottom: 14 }}>Earn up to 18% p.a.</div>
      {[
        { name: "Emergency Fund",       amount: "₦500,000", target: "₦1,000,000", pct: 50, rate: "15%" },
        { name: "Travel — Dubai 2026",  amount: "₦180,000", target: "₦600,000",   pct: 30, rate: "16%" },
        { name: "Dollar Savings",       amount: "$1,240",   target: "$5,000",      pct: 25, rate: "6%"  },
      ].map((v, i) => (
        <div key={i} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px", marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <div style={{ fontSize: 10, fontWeight: 600 }}>{v.name}</div>
            <div style={{ fontSize: 9, color: "#a78fff", fontWeight: 700 }}>{v.rate} p.a.</div>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700 }}>{v.amount}</div>
          <div style={{ fontSize: 8, color: C.muted, marginBottom: 6 }}>of {v.target}</div>
          <div style={{ height: 4, background: C.glass, borderRadius: 2 }}>
            <div style={{ height: "100%", width: `${v.pct}%`, background: C.brand, borderRadius: 2 }} />
          </div>
        </div>
      ))}
    </div>,

    /* 3 — Cards */
    <div key="cards" style={{ padding: "20px 18px", height: "100%" }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>My Cards</div>
      {[
        { name: "Novo Premium", num: "4521", type: "VISA", grad: "linear-gradient(135deg,#1a2040,#2a1a60)" },
        { name: "Dollar Card",  num: "8834", type: "MC",   grad: "linear-gradient(135deg,#0f2a4a,#1a3a6a)" },
      ].map((c, i) => (
        <div key={i} style={{ borderRadius: 14, background: c.grad, padding: "16px", marginBottom: 12, border: "1px solid rgba(108,71,255,0.2)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", bottom: -15, right: -15, width: 70, height: 70, borderRadius: "50%", background: "rgba(108,71,255,0.15)" }} />
          <div style={{ position: "absolute", bottom: 5, right: 8, width: 40, height: 40, borderRadius: "50%", background: "rgba(108,71,255,0.1)" }} />
          <div style={{ fontSize: 9, color: C.muted, marginBottom: 12 }}>{c.name}</div>
          <div style={{ fontSize: 10, letterSpacing: 2, fontWeight: 600 }}>•••• •••• •••• {c.num}</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 8, color: C.muted }}>
            <span>Expires 09/28</span>
            <span style={{ fontWeight: 700, color: "#a78fff" }}>{c.type}</span>
          </div>
        </div>
      ))}
      <div style={{ background: C.brandDim, border: `1px dashed ${C.brandBorder}`, borderRadius: 14, padding: "14px", textAlign: "center", fontSize: 10, color: "#a78fff", fontWeight: 600 }}>+ Add New Card</div>
    </div>,

    /* 4 — Crypto */
    <div key="crypto" style={{ padding: "20px 18px", height: "100%" }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Crypto Portfolio</div>
      <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 2 }}>$3,847.20</div>
      <div style={{ fontSize: 9, color: C.success, marginBottom: 14 }}>▲ +$284.50 today (+7.9%)</div>
      {[
        { coin: "BTC", name: "Bitcoin",  amount: "$2,100", change: "+5.2%",  pos: true  },
        { coin: "ETH", name: "Ethereum", amount: "$980",   change: "+12.1%", pos: true  },
        { coin: "USDT",name: "Tether",   amount: "$500",   change: "0.0%",   pos: true  },
        { coin: "BNB", name: "BNB",      amount: "$267",   change: "-2.3%",  pos: false },
      ].map((c, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 26, height: 26, borderRadius: "50%", background: C.brandDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "#a78fff" }}>{c.coin[0]}</div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600 }}>{c.coin}</div>
              <div style={{ fontSize: 8, color: C.muted }}>{c.name}</div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, fontWeight: 700 }}>{c.amount}</div>
            <div style={{ fontSize: 9, color: c.pos ? C.success : C.danger }}>{c.change}</div>
          </div>
        </div>
      ))}
    </div>,
  ];
  return <>{screens[activeScreen]}</>;
}

/* ─────────────── PHONE FRAME ─────────────── */

function IPhoneFrame({ activeScreen }: { activeScreen: number }) {
  return (
    <div style={{ position: "relative", width: 220, height: 450, flexShrink: 0 }}>
      <div style={{ position: "absolute", inset: -24, borderRadius: 60, background: "radial-gradient(ellipse, rgba(108,71,255,0.25) 0%, transparent 70%)", filter: "blur(24px)" }} />
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 44, border: "2px solid rgba(255,255,255,0.12)", background: "linear-gradient(160deg,#1c2340 0%,#0f1628 100%)", overflow: "hidden", boxShadow: "0 40px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)" }}>
        {/* Dynamic island */}
        <div style={{ position: "absolute", top: 14, left: "50%", transform: "translateX(-50%)", width: 90, height: 26, background: "#000", borderRadius: 20, zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#111", border: "1px solid #333" }} />
          <div style={{ width: 14, height: 5, borderRadius: 3, background: "#111", border: "1px solid #333" }} />
        </div>
        {/* Status bar */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 52, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 20px 6px", fontSize: 9, color: C.muted, zIndex: 5 }}>
          <span style={{ fontWeight: 700 }}>9:41</span>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span>●●●</span><span>WiFi</span><span>⚡</span></div>
        </div>
        {/* Screen */}
        <div style={{ position: "absolute", top: 52, left: 0, right: 0, bottom: 0, overflow: "hidden", background: C.bg }}>
          <PhoneDashboard activeScreen={activeScreen} />
        </div>
        {/* Home indicator */}
        <div style={{ position: "absolute", bottom: 8, left: "50%", transform: "translateX(-50%)", width: 100, height: 4, background: "rgba(255,255,255,0.2)", borderRadius: 2 }} />
      </div>
      {/* Side buttons */}
      <div style={{ position: "absolute", top: 80,  right: -4, width: 4, height: 40, background: "#2a2a3a", borderRadius: "0 3px 3px 0" }} />
      <div style={{ position: "absolute", top: 100, left:  -4, width: 4, height: 30, background: "#2a2a3a", borderRadius: "3px 0 0 3px" }} />
      <div style={{ position: "absolute", top: 140, left:  -4, width: 4, height: 30, background: "#2a2a3a", borderRadius: "3px 0 0 3px" }} />
    </div>
  );
}

/* ─────────────── FLOATING CARD ─────────────── */

function FloatingCard({ style, className, children }: { style: React.CSSProperties; className?: string; children: React.ReactNode }) {
  return (
    <div className={className} style={{ position: "absolute", background: "rgba(15,30,53,0.9)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: "12px 16px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)", minWidth: 160, ...style }}>
      {children}
    </div>
  );
}

/* ─────────────── SCROLL REVEAL ─────────────── */

function useVisible(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ─────────────── PAGE ─────────────── */

export default function LandingPage() {
  const [activeScreen, setActiveScreen] = useState(0);
  const heroV  = useVisible(0.1);
  const featV  = useVisible(0.1);
  const statsV = useVisible(0.1);
  const trustV = useVisible(0.1);
  const testimV= useVisible(0.1);

  useEffect(() => {
    const t = setInterval(() => setActiveScreen(s => (s + 1) % 5), 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: "#fff", fontFamily: "'Inter',-apple-system,sans-serif", overflowX: "hidden" }}>

      {/* ── NAV ── */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, background: "rgba(10,22,40,0.85)", backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)", borderBottom: `1px solid ${C.border}`, padding: "0 40px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <LogoMark size={34} id="nav"/>
          <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.5px" }}>Novo<span style={{ background: "linear-gradient(135deg,#a78fff,#22D3EE)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>.</span></span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 32, fontSize: 14 }}>
          {["Features","Pricing","Security","About"].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`}
              onClick={e => { e.preventDefault(); document.getElementById(item.toLowerCase())?.scrollIntoView({ behavior: "smooth" }); }}
              style={{ color: C.muted, textDecoration: "none", fontWeight: 500, transition: "color 0.2s", cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
            >{item}</a>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link href="/app" className="btn-ghost" style={{ padding: "9px 20px", fontSize: 14 }}>Sign In</Link>
          <Link href="/app" className="btn-primary" style={{ padding: "9px 22px", fontSize: 14 }}>Get Started →</Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section ref={heroV.ref} style={{ minHeight: "100vh", display: "flex", alignItems: "center", paddingTop: 64, position: "relative", overflow: "hidden" }}>
        {/* Gradient mesh */}
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: "5%",  left: "10%",  width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(108,71,255,0.14) 0%, transparent 70%)", animation: "mesh-drift 14s ease-in-out infinite", filter: "blur(50px)" }} />
          <div style={{ position: "absolute", top: "50%", right: "5%",  width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(245,166,35,0.07) 0%, transparent 70%)",  animation: "mesh-drift 18s ease-in-out infinite 4s", filter: "blur(60px)" }} />
          <div style={{ position: "absolute", bottom: "5%",left: "35%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)",   animation: "mesh-drift 20s ease-in-out infinite 8s", filter: "blur(70px)" }} />
          <div style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${C.border} 1px, transparent 1px), linear-gradient(90deg, ${C.border} 1px, transparent 1px)`, backgroundSize: "60px 60px" }} />
        </div>

        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "60px 40px", display: "flex", alignItems: "center", gap: 80, width: "100%", position: "relative" }}>
          {/* Left */}
          <div style={{ flex: 1, opacity: heroV.visible ? 1 : 0, transform: heroV.visible ? "none" : "translateX(-40px)", transition: "all 0.85s cubic-bezier(0.4,0,0.2,1)" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: C.brandDim, border: `1px solid ${C.brandBorder}`, borderRadius: 50, padding: "6px 14px", fontSize: 12, fontWeight: 600, color: "#a78fff", marginBottom: 28 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.brand, boxShadow: `0 0 8px ${C.brand}` }} />
              Now serving 2M+ Nigerians
            </div>
            <h1 style={{ fontSize: "clamp(40px,5.5vw,68px)", fontWeight: 900, lineHeight: 1.05, letterSpacing: "-2px", marginBottom: 24 }}>
              Banking built<br />
              for <span className="shimmer-text">Nigeria.</span><br />
              <span style={{ color: "#a78fff" }}>Reimagined.</span>
            </h1>
            <p style={{ fontSize: 18, color: C.muted, lineHeight: 1.7, maxWidth: 460, marginBottom: 40 }}>
              Send money instantly. Save in dollars. Pay every bill. Invest, trade crypto, and grow wealth — all in one app built for Nigerians who move fast.
            </p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 40 }}>
              <Link href="/app" className="btn-primary" style={{ fontSize: 16, padding: "16px 36px" }}>Open Free Account</Link>
              <button className="btn-ghost" style={{ fontSize: 16, padding: "16px 28px" }}>▶ Watch Demo</button>
            </div>
            <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
              {["CBN Licensed","NDIC Insured","256-bit SSL"].map((b, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.muted }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="6" fill={C.brandDim}/><path d="M3 6l2 2 4-4" stroke={C.brand} strokeWidth="1.5" strokeLinecap="round"/></svg>
                  {b}
                </div>
              ))}
            </div>
          </div>

          {/* Right — phone */}
          <div style={{ flex: "0 0 auto", position: "relative", width: 380, height: 560, opacity: heroV.visible ? 1 : 0, transform: heroV.visible ? "none" : "translateX(40px)", transition: "all 0.95s cubic-bezier(0.4,0,0.2,1) 0.1s" }}>
            <div className="float-phone glow-phone" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }}>
              <IPhoneFrame activeScreen={activeScreen} />
            </div>

            <FloatingCard style={{ top: 30, left: -60 }} className="float-card-1">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>↓</div>
                <div>
                  <div style={{ fontSize: 10, color: C.muted }}>Money received</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.success }}>+₦850,000</div>
                </div>
              </div>
            </FloatingCard>

            <FloatingCard style={{ top: 140, right: -80 }} className="float-card-2">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: C.brandDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>📈</div>
                <div>
                  <div style={{ fontSize: 10, color: C.muted }}>Portfolio growth</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#a78fff" }}>+12% this month</div>
                </div>
              </div>
            </FloatingCard>

            <FloatingCard style={{ bottom: 150, left: -80 }} className="float-card-3">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(245,166,35,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>⚡</div>
                <div>
                  <div style={{ fontSize: 10, color: C.muted }}>Transfer sent in</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.gold }}>2.4 seconds</div>
                </div>
              </div>
            </FloatingCard>

            <FloatingCard style={{ bottom: 30, right: -60 }}>
              <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>Savings earning</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>18% p.a.</div>
              <div style={{ fontSize: 9, color: "#a78fff" }}>₦12,400 earned this month</div>
            </FloatingCard>
          </div>
        </div>

        {/* Screen dots */}
        <div style={{ position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <button key={i} onClick={() => setActiveScreen(i)} style={{ width: i === activeScreen ? 24 : 8, height: 8, borderRadius: 4, background: i === activeScreen ? C.brand : C.border, border: "none", cursor: "pointer", transition: "all 0.3s", padding: 0 }} />
          ))}
        </div>
      </section>

      {/* ── TICKER ── */}
      <div style={{ background: C.brand, padding: "12px 0", overflow: "hidden" }}>
        <div style={{ display: "flex", animation: "ticker-scroll 22s linear infinite", width: "max-content" }}>
          {[...Array(3)].map((_, set) => (
            <div key={set} style={{ display: "flex" }}>
              {["⚡ Zero fees on first 20 transfers","🏦 CBN Licensed & Regulated","💵 USD savings at 6% p.a.","🔒 256-bit bank-grade security","📈 Invest from ₦1,000","🌍 Send to 100+ countries","🎯 2M+ happy Nigerians"].map((item, i) => (
                <span key={i} style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", padding: "0 32px" }}>{item}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── STATS ── */}
      <section ref={statsV.ref} style={{ padding: "80px 40px", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, opacity: statsV.visible ? 1 : 0, transform: statsV.visible ? "none" : "translateY(30px)", transition: "all 0.7s ease" }}>
          {stats.map((s, i) => (
            <div key={i} className="stat-card">
              <div style={{ fontSize: "clamp(28px,3.5vw,44px)", fontWeight: 900, color: C.brand, letterSpacing: "-1px" }}>{s.value}</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6 }}>{s.label}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 3 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" ref={featV.ref} style={{ padding: "60px 40px 100px", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 60, opacity: featV.visible ? 1 : 0, transform: featV.visible ? "none" : "translateY(20px)", transition: "all 0.6s ease" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#a78fff", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 }}>Everything You Need</div>
          <h2 style={{ fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, letterSpacing: "-1.5px", lineHeight: 1.1 }}>
            One app. Every financial<br />need covered.
          </h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 20, opacity: featV.visible ? 1 : 0, transition: "all 0.7s ease 0.2s" }}>
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div style={{ width: 48, height: 48, borderRadius: 14, background: `${f.color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.65 }}>{f.desc}</p>
              <div style={{ marginTop: 16, fontSize: 13, fontWeight: 600, color: f.color }}>Learn more →</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section ref={testimV.ref} style={{ padding: "80px 40px", background: `rgba(255,255,255,0.02)`, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", opacity: testimV.visible ? 1 : 0, transform: testimV.visible ? "none" : "translateY(30px)", transition: "all 0.7s ease" }}>
          <div style={{ textAlign: "center", marginBottom: 60 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#a78fff", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 }}>Real Stories</div>
            <h2 style={{ fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, letterSpacing: "-1.5px" }}>Nigerians love Novo.</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 20 }}>
            {testimonials.map((t, i) => (
              <div key={i} className="glass" style={{ borderRadius: 20, padding: "28px", transition: "transform 0.3s, border-color 0.3s", border: `1px solid ${C.border}` }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = C.brandBorder; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.borderColor = C.border; }}
              >
                <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
                  {Array.from({ length: t.stars }).map((_, j) => <span key={j} style={{ color: C.gold, fontSize: 14 }}>★</span>)}
                </div>
                <p style={{ fontSize: 15, lineHeight: 1.7, color: "rgba(255,255,255,0.75)", marginBottom: 20 }}>"{t.text}"</p>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", background: `linear-gradient(135deg,${C.brand},#9b7aff)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#fff" }}>{t.avatar}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY ── */}
      <section id="security" ref={trustV.ref} style={{ padding: "80px 40px", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ opacity: trustV.visible ? 1 : 0, transform: trustV.visible ? "none" : "translateY(30px)", transition: "all 0.7s ease" }}>
          <div style={{ textAlign: "center", marginBottom: 50 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#a78fff", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 }}>Bank-Grade Security</div>
            <h2 style={{ fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, letterSpacing: "-1.5px" }}>Your money is safe<br />with Novo.</h2>
            <p style={{ marginTop: 16, fontSize: 16, color: C.muted, maxWidth: 500, margin: "16px auto 0" }}>Fully regulated, insured, and protected with enterprise-grade security infrastructure.</p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginBottom: 60 }}>
            {trustBadges.map((b, i) => <div key={i} className="trust-badge"><span style={{ fontSize: 16 }}>{b.icon}</span><span>{b.label}</span></div>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
            {[
              { icon: "🏛️", title: "CBN Licensed",        desc: "Fully licensed and regulated by the Central Bank of Nigeria. Your deposits are protected by law." },
              { icon: "🛡️", title: "NDIC Insured ₦5M",    desc: "Deposits insured up to ₦5,000,000 by the Nigeria Deposit Insurance Corporation." },
              { icon: "🔒", title: "256-bit SSL",          desc: "Military-grade AES-256 encryption on every request. The same standard used by global banks." },
              { icon: "🔐", title: "Biometric Auth",       desc: "Face ID and fingerprint login on every session. Your biometrics never leave your device." },
              { icon: "🕵️", title: "AI Fraud Detection",  desc: "Real-time AI monitors every transaction and flags anomalies before your money moves." },
              { icon: "🔔", title: "Real-time Alerts",     desc: "Instant push notifications for every debit, credit, and login attempt — 24/7." },
            ].map((item, i) => (
              <div key={i} className="glass" style={{ borderRadius: 20, padding: "24px", display: "flex", gap: 16, alignItems: "flex-start", border: `1px solid ${C.border}` }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: C.brandDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{item.title}</div>
                  <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.6 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" style={{ padding: "80px 40px", background: `rgba(255,255,255,0.02)`, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 60 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#a78fff", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 }}>Pricing</div>
            <h2 style={{ fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, letterSpacing: "-1.5px", lineHeight: 1.1 }}>
              One plan. Free forever.
            </h2>
            <p style={{ marginTop: 16, fontSize: 16, color: C.muted, maxWidth: 480, margin: "16px auto 0" }}>No subscriptions. No hidden fees. No minimum balance. Banking the way it should be.</p>
          </div>
          <div style={{ maxWidth: 520, margin: "0 auto", background: C.card, border: `2px solid ${C.brandBorder}`, borderRadius: 24, padding: "40px", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -40, right: -40, width: 180, height: 180, borderRadius: "50%", background: `radial-gradient(circle, ${C.brandDim} 0%, transparent 70%)` }} />
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: C.brandDim, border: `1px solid ${C.brandBorder}`, borderRadius: 50, padding: "5px 14px", fontSize: 12, fontWeight: 700, color: "#a78fff", marginBottom: 20 }}>
              ✦ Most Popular
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 6 }}>
              <span style={{ fontSize: 52, fontWeight: 900, letterSpacing: "-2px" }}>₦0</span>
              <span style={{ fontSize: 16, color: C.muted }}>/month</span>
            </div>
            <div style={{ fontSize: 14, color: C.muted, marginBottom: 32 }}>Free Forever — no credit card required</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 36 }}>
              {[
                "Free account opening & BVN verification",
                "20 free transfers per month (₦0 fees)",
                "Virtual Naira & Dollar cards",
                "USD savings wallet at 6% p.a.",
                "NGN savings vaults at up to 18% p.a.",
                "Bills payment — airtime, data, DSTV, PHCN",
                "FX exchange at mid-market rates",
                "Invest in T-bills from ₦1,000",
                "Crypto trading — BTC, ETH, USDT",
                "24/7 customer support",
              ].map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}>
                  <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 2.5" stroke={C.success} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                  <span style={{ color: "rgba(255,255,255,0.8)" }}>{item}</span>
                </div>
              ))}
            </div>
            <Link href="/app" className="btn-primary" style={{ display: "block", textAlign: "center", fontSize: 16, padding: "16px", textDecoration: "none" }}>Open Free Account →</Link>
            <div style={{ marginTop: 14, textAlign: "center", fontSize: 12, color: C.muted }}>Takes 2 minutes · No documents needed</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginTop: 40, textAlign: "center" }}>
            {[
              { label: "Transfer fee after 20/mo", value: "₦10" },
              { label: "Card maintenance",          value: "₦0"  },
              { label: "Account maintenance",       value: "₦0"  },
            ].map((f, i) => (
              <div key={i} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "20px" }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: C.brand }}>{f.value}</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{f.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section id="about" style={{ padding: "100px 40px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 80, alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#a78fff", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 }}>About Novo</div>
              <h2 style={{ fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, letterSpacing: "-1.5px", lineHeight: 1.1, marginBottom: 24 }}>
                Banking built for<br />Nigerians who<br /><span style={{ color: "#a78fff" }}>move fast.</span>
              </h2>
              <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.8, marginBottom: 20 }}>
                We started Novo in 2024 with a simple belief: Nigerian banking should work as fast as Nigeria moves. Too many Nigerians were paying steep fees, waiting days for transfers, and juggling multiple apps for savings, payments, and investment.
              </p>
              <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.8, marginBottom: 36 }}>
                We built Novo to change that. One account. Every financial need. Zero excuses. Our team of engineers and product designers — all Nigerian-born — obsess over making every transaction instant, every product simple, and every kobo accounted for.
              </p>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {[
                  { icon: "📍", label: "Founded 2024" },
                  { icon: "🇳🇬", label: "Lagos, Nigeria" },
                  { icon: "🏦", label: "CBN Licensed" },
                ].map((b, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: C.glass, border: `1px solid ${C.border}`, borderRadius: 50, padding: "8px 16px", fontSize: 13, fontWeight: 600 }}>
                    <span>{b.icon}</span><span>{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                {[
                  { value: "2M+",   label: "Active Users",     sub: "across Nigeria",    color: C.brand },
                  { value: "₦500B+",label: "Processed",         sub: "and counting",      color: "#3B82F6" },
                  { value: "4.8★",  label: "App Store Rating",  sub: "on both stores",    color: C.gold },
                  { value: "99.9%", label: "Uptime SLA",        sub: "guaranteed 24/7",   color: C.success },
                ].map((s, i) => (
                  <div key={i} className="stat-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "28px 24px" }}>
                    <div style={{ fontSize: 32, fontWeight: 900, color: s.color, letterSpacing: "-1px" }}>{s.value}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>{s.label}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{s.sub}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: C.card, border: `1px solid ${C.brandBorder}`, borderRadius: 20, padding: "24px", display: "flex", gap: 16, alignItems: "flex-start" }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: C.brandDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>🎯</div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Our Vision</div>
                  <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.7 }}>To become the financial operating system for every African — starting with Nigeria. A world where every Nigerian has access to world-class financial tools, regardless of income.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: "80px 40px", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 700, height: 350, background: `radial-gradient(ellipse, ${C.brandDim} 0%, transparent 70%)`, filter: "blur(50px)", pointerEvents: "none" }} />
        <div style={{ position: "relative", maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ fontSize: "clamp(32px,5vw,58px)", fontWeight: 900, letterSpacing: "-2px", lineHeight: 1.1, marginBottom: 20 }}>
            Ready to bank<br />like it's 2026?
          </h2>
          <p style={{ fontSize: 18, color: C.muted, marginBottom: 40, lineHeight: 1.6 }}>
            Join 2 million Nigerians already using Novo. Takes 2 minutes to open your account.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/app" className="btn-primary" style={{ fontSize: 16, padding: "18px 44px" }}>Open Free Account →</Link>
            <button className="btn-ghost" style={{ fontSize: 16, padding: "18px 32px" }}>Download App</button>
          </div>
          <div style={{ marginTop: 24, fontSize: 13, color: "rgba(255,255,255,0.25)" }}>No monthly fees · No minimum balance · Instant approval</div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ borderTop: `1px solid ${C.border}`, padding: "60px 40px 32px", background: "#060e1a" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40, marginBottom: 60 }}>
            {/* Brand */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <LogoMark size={34} id="footer"/>
                <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.5px" }}>Novo<span style={{ background: "linear-gradient(135deg,#a78fff,#22D3EE)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>.</span></span>
              </div>
              <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.7, maxWidth: 280 }}>Nigeria's most powerful digital bank. Send, save, spend, and invest — all in one place.</p>
              <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                {["𝕏","in","ig","fb"].map((s, i) => (
                  <a key={i} href="#" style={{ width: 36, height: 36, borderRadius: 10, background: C.glass, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: C.muted, textDecoration: "none", fontWeight: 700, transition: "all 0.2s" }}
                    onMouseEnter={e => { e.currentTarget.style.background = C.brandDim; e.currentTarget.style.borderColor = C.brandBorder; e.currentTarget.style.color = "#a78fff"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = C.glass; e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.muted; }}
                  >{s}</a>
                ))}
              </div>
            </div>
            {[
              { title: "Product", links: ["Send Money","Virtual Cards","Savings","Investments","Crypto","Bills Payment"] },
              { title: "Company", links: ["About Us","Careers","Blog","Press","Partners","Contact"] },
              { title: "Legal",   links: ["Privacy Policy","Terms of Service","Cookie Policy","CBN License","NDIC Cover","Security"] },
            ].map((col, i) => (
              <div key={i}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16 }}>{col.title}</div>
                {col.links.map(link => (
                  <a key={link} href="#" style={{ display: "block", fontSize: 14, color: C.muted, textDecoration: "none", marginBottom: 10, transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                    onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
                  >{link}</a>
                ))}
              </div>
            ))}
          </div>
          {/* App store */}
          <div style={{ display: "flex", gap: 12, marginBottom: 40 }}>
            {[
              { store: "App Store",   sub: "Download on the", emoji: "🍎" },
              { store: "Google Play", sub: "Get it on",        emoji: "▶" },
            ].map((b, i) => (
              <a key={i} href="#" style={{ display: "flex", alignItems: "center", gap: 10, background: C.glass, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 20px", textDecoration: "none", color: "#fff", transition: "all 0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = C.brandBorder; e.currentTarget.style.background = C.brandDim; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.glass; }}
              >
                <span style={{ fontSize: 20 }}>{b.emoji}</span>
                <div>
                  <div style={{ fontSize: 10, color: C.muted }}>{b.sub}</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{b.store}</div>
                </div>
              </a>
            ))}
          </div>
          {/* Bottom bar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 24, borderTop: `1px solid ${C.border}`, fontSize: 13, color: "rgba(255,255,255,0.25)" }}>
            <div>© 2026 Novo Financial Technology Ltd. RC 1234567. All rights reserved.</div>
            <div style={{ display: "flex", gap: 24 }}>
              {["Privacy","Terms","Cookies"].map(item => (
                <a key={item} href="#" style={{ color: "rgba(255,255,255,0.25)", textDecoration: "none" }}>{item}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

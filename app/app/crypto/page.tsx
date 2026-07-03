"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const C = {
  bg: "#0A1628", card: "#0F1E35", brand: "#6C47FF",
  muted: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.07)",
  danger: "#EF4444", success: "#22C55E",
};

// Fallback prices (used if API call fails)
const FALLBACK: Record<string, number> = {
  BTC: 105000, ETH: 3800, USDT: 1, BNB: 710, SOL: 200, ADA: 0.68,
};

const COINS = [
  { symbol: "BTC",  name: "Bitcoin",  icon: "₿", color: "#f7931a", cgId: "bitcoin"  },
  { symbol: "ETH",  name: "Ethereum", icon: "Ξ", color: "#627eea", cgId: "ethereum" },
  { symbol: "USDT", name: "Tether",   icon: "$", color: "#26a17b", cgId: "tether"   },
  { symbol: "BNB",  name: "BNB",      icon: "B", color: "#f3ba2f", cgId: "binancecoin" },
  { symbol: "SOL",  name: "Solana",   icon: "S", color: "#9945ff", cgId: "solana"   },
  { symbol: "ADA",  name: "Cardano",  icon: "A", color: "#0033ad", cgId: "cardano"  },
];

type Holding = { id: string; symbol: string; quantity: number };
type Prices  = Record<string, { usd: number; usd_24h_change: number }>;

const NGN_RATE = 1580; // approximate USD/NGN

function fmtUSD(n: number) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n < 1 ? 4 : 2, maximumFractionDigits: n < 1 ? 6 : 2 });
}
function fmtNGN(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtQty(n: number) {
  return n < 0.001 ? n.toFixed(8) : n < 1 ? n.toFixed(4) : n.toFixed(2);
}

function Skeleton({ w, h }: { w: string | number; h: number }) {
  return <div style={{ width: w, height: h, borderRadius: 8, background: "rgba(255,255,255,0.06)", animation: "pulse 1.6s ease-in-out infinite" }} />;
}

export default function CryptoPage() {
  const router = useRouter();
  const [uid, setUid]             = useState("");
  const [walletBal, setWalletBal] = useState(0);
  const [holdings, setHoldings]   = useState<Holding[]>([]);
  const [prices, setPrices]       = useState<Prices>({});
  const [pricesUpdated, setPricesUpdated] = useState("");
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");
  const [tab, setTab]             = useState<"portfolio" | "market">("portfolio");
  const [lastTrade, setLastTrade] = useState<string | null>(null);

  // Trade modal
  const [modal, setModal] = useState<{ coin: typeof COINS[0]; mode: "buy" | "sell" } | null>(null);
  const [tradeAmt, setTradeAmt]   = useState(""); // NGN amount for buy; quantity for sell

  async function loadData(userId: string) {
    try {
      const [{ data: walData }, { data: holdData }] = await Promise.all([
        supabase.from("wallets").select("balance").eq("user_id", userId).single(),
        supabase.from("crypto_holdings").select("*").eq("user_id", userId),
      ]);
      setWalletBal(walData?.balance ?? 0);
      setHoldings((holdData as Holding[]) ?? []);
    } catch {
      setError("Could not load account data. Check your connection and refresh.");
    }
  }

  const fetchPrices = useCallback(async () => {
    try {
      const ids = COINS.map(c => c.cgId).join(",");
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("rate limit");
      const json = await res.json();
      const mapped: Prices = {};
      COINS.forEach(c => {
        if (json[c.cgId]) {
          mapped[c.symbol] = {
            usd: json[c.cgId].usd,
            usd_24h_change: json[c.cgId].usd_24h_change ?? 0,
          };
        }
      });
      setPrices(mapped);
      setPricesUpdated(new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      // fall back to baked-in prices
      const fallback: Prices = {};
      COINS.forEach(c => { fallback[c.symbol] = { usd: FALLBACK[c.symbol] ?? 1, usd_24h_change: 0 }; });
      setPrices(fallback);
      setPricesUpdated("Estimated");
    }
  }, []);

  useEffect(() => {
    async function init() {
      const session = await getSession();
      if (!session) { router.push("/auth/login"); return; }
      setUid(session.userId);
      await Promise.all([loadData(session.userId), fetchPrices()]);
      setLoading(false);
    }
    init();
  }, [router, fetchPrices]);

  function getPrice(symbol: string): number {
    return prices[symbol]?.usd ?? FALLBACK[symbol] ?? 1;
  }
  function getChange(symbol: string): number {
    return prices[symbol]?.usd_24h_change ?? 0;
  }
  function getHolding(symbol: string): number {
    return holdings.find(h => h.symbol === symbol)?.quantity ?? 0;
  }

  async function executeTrade() {
    if (!modal) return;
    setError("");
    const { coin, mode } = modal;
    const price = getPrice(coin.symbol);
    setSaving(true);

    try {
      // Re-fetch live wallet balance before any debit (DI-04 fix)
      const { data: freshWallet, error: walErr } = await supabase
        .from("wallets").select("balance").eq("user_id", uid).single();
      if (walErr || !freshWallet) throw new Error("Could not verify wallet balance.");
      const liveBal = freshWallet.balance;

      if (mode === "buy") {
        const ngnSpend = parseFloat(tradeAmt);
        if (!ngnSpend || ngnSpend < 100) { setError("Minimum buy is ₦100."); return; }
        if (ngnSpend > liveBal)          { setError(`Insufficient balance. Wallet: ${fmtNGN(liveBal)}.`); return; }

        const usdSpend = ngnSpend / NGN_RATE;
        const qty      = usdSpend / price;
        const existing = holdings.find(h => h.symbol === coin.symbol);

        // Update holdings first
        const { error: holdErr } = existing
          ? await supabase.from("crypto_holdings")
              .update({ quantity: existing.quantity + qty }).eq("id", existing.id)
          : await supabase.from("crypto_holdings")
              .insert({ user_id: uid, symbol: coin.symbol, quantity: qty });
        if (holdErr) throw new Error("Holdings update failed: " + holdErr.message);

        // Debit wallet with server-side guard
        const { error: debitErr } = await supabase.from("wallets")
          .update({ balance: liveBal - ngnSpend })
          .eq("user_id", uid)
          .gte("balance", ngnSpend);
        if (debitErr) throw new Error("Wallet debit failed: " + debitErr.message);

        await supabase.from("transactions").insert({
          sender_id: uid, amount: ngnSpend, type: "crypto",
          description: `Bought ${fmtQty(qty)} ${coin.symbol} @ ${fmtUSD(price)}`, status: "success",
        });
        setLastTrade(`Bought ${fmtQty(qty)} ${coin.symbol} for ${fmtNGN(ngnSpend)}`);

      } else {
        const sellQty = parseFloat(tradeAmt);
        const held    = getHolding(coin.symbol);
        if (!sellQty || sellQty <= 0) { setError("Enter a valid quantity."); return; }
        if (sellQty > held)           { setError(`You only hold ${fmtQty(held)} ${coin.symbol}.`); return; }

        const usdValue = sellQty * price;
        const ngnValue = usdValue * NGN_RATE;
        const existing = holdings.find(h => h.symbol === coin.symbol)!;
        const newQty   = existing.quantity - sellQty;

        // Update holdings first
        const { error: holdErr } = newQty < 0.0000001
          ? await supabase.from("crypto_holdings").delete().eq("id", existing.id)
          : await supabase.from("crypto_holdings").update({ quantity: newQty }).eq("id", existing.id);
        if (holdErr) throw new Error("Holdings update failed: " + holdErr.message);

        // Credit wallet
        const { error: creditErr } = await supabase.from("wallets")
          .update({ balance: liveBal + ngnValue }).eq("user_id", uid);
        if (creditErr) throw new Error("Wallet credit failed: " + creditErr.message);

        await supabase.from("transactions").insert({
          receiver_id: uid, amount: ngnValue, type: "crypto",
          description: `Sold ${fmtQty(sellQty)} ${coin.symbol} @ ${fmtUSD(price)}`, status: "success",
        });
        setLastTrade(`Sold ${fmtQty(sellQty)} ${coin.symbol} for ${fmtNGN(ngnValue)}`);
      }

      await loadData(uid);
      setModal(null);
      setTradeAmt("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Trade failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Portfolio value in USD
  const portfolioUSD = COINS.reduce((s, c) => s + getHolding(c.symbol) * getPrice(c.symbol), 0);
  const portfolioNGN = portfolioUSD * NGN_RATE;

  // For buy modal: compute crypto qty preview
  const buyQtyPreview = (() => {
    if (!modal || modal.mode !== "buy") return null;
    const n = parseFloat(tradeAmt);
    if (!n) return null;
    return n / NGN_RATE / getPrice(modal.coin.symbol);
  })();

  // For sell modal: compute NGN value preview
  const sellNgnPreview = (() => {
    if (!modal || modal.mode !== "sell") return null;
    const n = parseFloat(tradeAmt);
    if (!n) return null;
    return n * getPrice(modal.coin.symbol) * NGN_RATE;
  })();

  return (
    <div style={{ padding: 20, maxWidth: 600, margin: "0 auto" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.5px", marginBottom: 4 }}>Crypto</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>Buy, sell and hold digital assets</div>

      {/* Success banner */}
      {lastTrade && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 14, padding: "13px 18px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.success }}>✓ Trade executed!</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{lastTrade}</div>
          </div>
          <button onClick={() => setLastTrade(null)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
      )}

      {/* Portfolio summary */}
      <div style={{ background: "linear-gradient(135deg,#1a0a2e 0%,#0d0820 100%)", borderRadius: 20, padding: 20, marginBottom: 20, border: "1px solid rgba(153,69,255,0.25)" }}>
        {loading ? <Skeleton w="55%" h={36} /> : (
          <>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>Portfolio Value</div>
            <div style={{ fontSize: 30, fontWeight: 900 }}>{fmtUSD(portfolioUSD)}</div>
            <div style={{ fontSize: 13, color: "#a78fff", marginTop: 3 }}>≈ {fmtNGN(portfolioNGN)}</div>
            {portfolioUSD === 0 && <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Buy crypto below to start your portfolio</div>}
          </>
        )}
      </div>

      {/* Tab switcher */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {(["portfolio", "market"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ flex: 1, padding: 10, borderRadius: 12, background: tab === t ? "rgba(108,71,255,0.15)" : C.card, border: `1px solid ${tab === t ? C.brand : C.border}`, color: tab === t ? C.brand : C.muted, fontWeight: 600, cursor: "pointer", textTransform: "capitalize", fontSize: 14 }}>
            {t}
          </button>
        ))}
      </div>

      {/* Coin list */}
      <div style={{ marginBottom: 20 }}>
        {COINS.map(coin => {
          const price  = getPrice(coin.symbol);
          const change = getChange(coin.symbol);
          const qty    = getHolding(coin.symbol);
          const value  = qty * price;
          const up     = change >= 0;
          if (tab === "portfolio" && qty === 0) return null;
          return (
            <div key={coin.symbol} onClick={() => { setModal({ coin, mode: "buy" }); setTradeAmt(""); setError(""); }}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: C.card, borderRadius: 14, marginBottom: 8, border: `1px solid ${C.border}`, cursor: "pointer" }}>
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: coin.color + "20", border: `1px solid ${coin.color}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, color: coin.color, flexShrink: 0 }}>
                {coin.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{coin.name}</span>
                  <span style={{ fontSize: 10, color: C.muted, background: "rgba(255,255,255,0.05)", padding: "2px 6px", borderRadius: 4 }}>{coin.symbol}</span>
                </div>
                {tab === "portfolio" && qty > 0 && (
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                    {fmtQty(qty)} {coin.symbol} · {fmtUSD(value)}
                  </div>
                )}
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                {loading ? <Skeleton w={70} h={16} /> : (
                  <>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{fmtUSD(price)}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: up ? C.success : C.danger }}>
                      {up ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {tab === "portfolio" && holdings.length === 0 && !loading && (
          <div style={{ textAlign: "center", padding: "40px 0", color: C.muted }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🪙</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No crypto yet</div>
            <div style={{ fontSize: 13 }}>Switch to Market tab to buy your first coin.</div>
          </div>
        )}
      </div>

      {/* Market footer info */}
      {tab === "market" && (
        <div style={{ textAlign: "center", fontSize: 11, color: C.muted, marginBottom: 20 }}>
          Prices via CoinGecko · {pricesUpdated ? `Updated ${pricesUpdated}` : "Loading…"} · Tap any coin to trade
        </div>
      )}

      {/* ── Trade Modal ── */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setModal(null)}>
          <div style={{ background: "#0F1E35", borderRadius: "24px 24px 0 0", padding: 24, width: "100%", maxWidth: 600, border: "1px solid rgba(108,71,255,0.2)" }}
            onClick={e => e.stopPropagation()}>

            {/* Coin header */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: modal.coin.color + "20", border: `1px solid ${modal.coin.color}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800, color: modal.coin.color }}>
                {modal.coin.icon}
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900 }}>{modal.coin.name}</div>
                <div style={{ fontSize: 13, color: C.muted }}>{fmtUSD(getPrice(modal.coin.symbol))} · {fmtNGN(getPrice(modal.coin.symbol) * NGN_RATE)}</div>
              </div>
            </div>

            {/* Buy / Sell toggle */}
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {(["buy", "sell"] as const).map(m => (
                <button key={m} onClick={() => { setModal({ ...modal, mode: m }); setTradeAmt(""); setError(""); }}
                  style={{ flex: 1, padding: 11, borderRadius: 12, background: modal.mode === m ? (m === "buy" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)") : "rgba(255,255,255,0.04)", border: `1px solid ${modal.mode === m ? (m === "buy" ? C.success : C.danger) : C.border}`, color: modal.mode === m ? (m === "buy" ? C.success : C.danger) : C.muted, fontWeight: 700, fontSize: 14, cursor: "pointer", textTransform: "capitalize" }}>
                  {m === "buy" ? "Buy" : "Sell"}
                </button>
              ))}
            </div>

            {modal.mode === "buy" ? (
              <>
                <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>
                  Wallet balance: <span style={{ color: "white", fontWeight: 700 }}>{fmtNGN(walletBal)}</span>
                </div>
                <label style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, display: "block", marginBottom: 8 }}>AMOUNT IN NAIRA (₦)</label>
                <input type="number" value={tradeAmt} onChange={e => setTradeAmt(e.target.value)}
                  placeholder="e.g. 10000"
                  style={{ width: "100%", padding: "13px 16px", background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`, borderRadius: 12, color: "white", fontSize: 16, outline: "none", boxSizing: "border-box", marginBottom: 10 }} />
                {/* Quick amounts */}
                <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                  {[1000, 5000, 10000, 50000].map(v => (
                    <button key={v} onClick={() => setTradeAmt(String(v))}
                      style={{ flex: 1, padding: "8px 4px", background: tradeAmt === String(v) ? "rgba(108,71,255,0.2)" : "rgba(255,255,255,0.04)", border: `1px solid ${tradeAmt === String(v) ? C.brand : C.border}`, borderRadius: 10, color: tradeAmt === String(v) ? C.brand : C.muted, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                      ₦{v >= 1000 ? `${v / 1000}k` : v}
                    </button>
                  ))}
                </div>
                {buyQtyPreview !== null && (
                  <div style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13 }}>
                    <span style={{ color: C.muted }}>You will receive: </span>
                    <span style={{ color: C.success, fontWeight: 700 }}>{fmtQty(buyQtyPreview)} {modal.coin.symbol}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>
                  You hold: <span style={{ color: "white", fontWeight: 700 }}>{fmtQty(getHolding(modal.coin.symbol))} {modal.coin.symbol}</span>
                </div>
                <label style={{ fontSize: 12, color: C.muted, fontWeight: 700, letterSpacing: 0.8, display: "block", marginBottom: 8 }}>QUANTITY TO SELL</label>
                <input type="number" value={tradeAmt} onChange={e => setTradeAmt(e.target.value)}
                  placeholder={`Max ${fmtQty(getHolding(modal.coin.symbol))}`}
                  style={{ width: "100%", padding: "13px 16px", background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`, borderRadius: 12, color: "white", fontSize: 16, outline: "none", boxSizing: "border-box", marginBottom: 10 }} />
                <button onClick={() => setTradeAmt(String(getHolding(modal.coin.symbol)))}
                  style={{ background: "none", border: "none", color: C.brand, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 14, fontWeight: 600 }}>
                  Sell all
                </button>
                {sellNgnPreview !== null && (
                  <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13 }}>
                    <span style={{ color: C.muted }}>You will receive: </span>
                    <span style={{ color: "#ff8a8a", fontWeight: 700 }}>{fmtNGN(sellNgnPreview)}</span>
                  </div>
                )}
              </>
            )}

            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.danger }}>{error}</div>
            )}

            <button onClick={executeTrade} disabled={saving}
              style={{ width: "100%", background: saving ? "rgba(108,71,255,0.4)" : modal.mode === "buy" ? C.success : C.danger, color: "white", fontWeight: 700, border: "none", borderRadius: 14, padding: 16, cursor: saving ? "wait" : "pointer", fontSize: 16 }}>
              {saving ? "Processing…" : modal.mode === "buy" ? "Buy Now" : "Sell Now"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

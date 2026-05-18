import { useState, useEffect, useRef } from "react";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { stripePromise } from "./stripe";

const GAMES = [
  { id: 1, title: "Shadow Realm", genre: "RPG", players: "12.4K", reward: "45", img: "🗡️", color: "#7c3aed", hot: true },
  { id: 2, title: "Turbo Blitz", genre: "Racing", players: "8.1K", reward: "30", img: "🏎️", color: "#0ea5e9", hot: false },
  { id: 3, title: "Iron Siege", genre: "Strategy", players: "5.9K", reward: "60", img: "🏰", color: "#f59e0b", hot: true },
  { id: 4, title: "Neon Strike", genre: "FPS", players: "21.3K", reward: "55", img: "🔫", color: "#10b981", hot: false },
  { id: 5, title: "Void Drift", genre: "Sci-Fi", players: "3.7K", reward: "25", img: "🚀", color: "#f43f5e", hot: false },
  { id: 6, title: "Crystal Wars", genre: "Battle", players: "9.8K", reward: "70", img: "💎", color: "#8b5cf6", hot: true },
];

const TOURNAMENTS = [
  { id: 1, game: "Shadow Realm", prize: "$1,200", ends: "2h 14m", entries: 340, max: 500 },
  { id: 2, game: "Neon Strike", prize: "$800", ends: "5h 50m", entries: 210, max: 300 },
  { id: 3, game: "Crystal Wars", prize: "$2,000", ends: "23h 02m", entries: 89, max: 200 },
];

const NAV = ["Home", "Games", "Tournaments", "Earn", "Wallet"];

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 16,
      padding: "20px 24px",
      flex: 1,
      minWidth: 140,
    }}>
      <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: accent || "#fff", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.04em" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#4ade80", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function GameCard({ game, onPlay }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onPlay(game)}
      style={{
        background: hovered
          ? `linear-gradient(135deg, ${game.color}22 0%, rgba(255,255,255,0.06) 100%)`
          : "rgba(255,255,255,0.03)",
        border: `1px solid ${hovered ? game.color + "66" : "rgba(255,255,255,0.07)"}`,
        borderRadius: 18,
        padding: "24px 20px",
        cursor: "pointer",
        transition: "all 0.25s ease",
        transform: hovered ? "translateY(-4px)" : "translateY(0)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {game.hot && (
        <div style={{
          position: "absolute", top: 14, right: 14,
          background: "#f43f5e", borderRadius: 6,
          fontSize: 10, fontWeight: 700, color: "#fff",
          padding: "2px 8px", letterSpacing: "0.08em",
        }}>HOT</div>
      )}
      <div style={{ fontSize: 42, marginBottom: 14 }}>{game.img}</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: "#fff", marginBottom: 4 }}>{game.title}</div>
      <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 14 }}>{game.genre}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 12, color: "#9ca3af" }}>👥 {game.players} online</div>
        <div style={{
          fontSize: 13, fontWeight: 700,
          color: game.color,
          background: game.color + "22",
          borderRadius: 8, padding: "3px 10px",
        }}>+{game.reward} NXC/hr</div>
      </div>
    </div>
  );
}

function TournamentRow({ t }) {
  const pct = Math.round((t.entries / t.max) * 100);
  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.07)",
      borderRadius: 14,
      padding: "18px 22px",
      display: "flex",
      alignItems: "center",
      gap: 20,
      flexWrap: "wrap",
    }}>
      <div style={{ flex: 2, minWidth: 140 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{t.game}</div>
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>⏱ Ends in {t.ends}</div>
      </div>
      <div style={{ flex: 1, minWidth: 100 }}>
        <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 6 }}>ENTRIES</div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 99 }}>
          <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg,#7c3aed,#f43f5e)", borderRadius: 99, transition: "width 0.6s ease" }} />
        </div>
        <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>{t.entries}/{t.max}</div>
      </div>
      <div style={{ textAlign: "right", minWidth: 90 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#4ade80", fontFamily: "'Bebas Neue', sans-serif" }}>{t.prize}</div>
        <button style={{
          marginTop: 8, background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
          color: "#fff", border: "none", borderRadius: 8,
          padding: "6px 18px", fontSize: 12, fontWeight: 700,
          cursor: "pointer", letterSpacing: "0.04em",
        }}>JOIN</button>
      </div>
    </div>
  );
}

function WalletPanel({ tokens, onWithdraw }) {
  return (
    <div style={{
      background: "linear-gradient(135deg, rgba(124,58,237,0.18) 0%, rgba(244,63,94,0.12) 100%)",
      border: "1px solid rgba(124,58,237,0.3)",
      borderRadius: 20,
      padding: "28px 28px",
    }}>
      <div style={{ fontSize: 12, color: "#9ca3af", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>Your NXC Wallet</div>
      <div style={{ fontSize: 52, fontWeight: 900, color: "#fff", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.06em" }}>{tokens} <span style={{ fontSize: 22, color: "#7c3aed" }}>NXC</span></div>
      <div style={{ fontSize: 13, color: "#4ade80", marginTop: 4, marginBottom: 24 }}>≈ ${(tokens * 0.042).toFixed(2)} USD</div>
      <div style={{ display: "flex", gap: 12 }}>
        <button onClick={onWithdraw} style={{
          flex: 1, background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
          color: "#fff", border: "none", borderRadius: 10,
          padding: "12px", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>💸 Withdraw</button>
        <button style={{
          flex: 1, background: "rgba(255,255,255,0.06)",
          color: "#fff", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10,
          padding: "12px", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>+ Top Up</button>
      </div>
      <div style={{ marginTop: 20, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 16 }}>
        <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10 }}>Payment Methods</div>
        {["💳 Stripe / Card", "🅿️ PayPal", "₿ Crypto (USDC)"].map(m => (
          <div key={m} style={{
            fontSize: 13, color: "#9ca3af",
            padding: "8px 12px",
            background: "rgba(255,255,255,0.03)",
            borderRadius: 8, marginBottom: 6,
            border: "1px solid rgba(255,255,255,0.05)",
          }}>{m}</div>
        ))}
      </div>
    </div>
  );
}

export default function NexusCore() {
  const [activeNav, setActiveNav] = useState("Home");
  const [tokens, setTokens] = useState(1842);
  const [playingGame, setPlayingGame] = useState(null);
  const [toast, setToast] = useState(null);
  const [tick, setTick] = useState(0);
  const [user, setUser] = useState(null);
  
  // Simulate earning tokens while "playing"
  useEffect(() => {
    if (!playingGame) return;
    const interval = setInterval(() => {
      setTokens(t => t + 1);
      setTick(t => t + 1);
    }, 2000);
    return () => clearInterval(interval);
  }, [playingGame]);
  useEffect(() => {
  onAuthStateChanged(auth, (u) => setUser(u));
}, []);

const handleLogin = () => signInWithPopup(auth, googleProvider);
const handleLogout = () => signOut(auth);
 

  const showToast = (msg, color = "#4ade80") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 3000);
  };

  const handlePlay = (game) => {
    setPlayingGame(game);
    setActiveNav("Games");
    showToast(`🎮 Now streaming ${game.title}! Earning ${game.reward} NXC/hr`);
  };

  const handleTopUp = async () => {
  const stripe = await stripePromise;
  showToast("💳 Redirecting to payment...", "#7c3aed");
};

const handleWithdraw = () => {
  showToast("💸 Withdrawal request sent! Arrives in 1-3 days.", "#f59e0b");
};

  return (
    <div style={{
      minHeight: "100vh",
      background: "#070710",
      color: "#fff",
      fontFamily: "'Syne', 'Segoe UI', sans-serif",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Google Fonts */}
      <style>{!user && (
  <div style={{
    position: "fixed", inset: 0, zIndex: 9999,
    background: "#070710",
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
  }}>
    <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 52,
      background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
      WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
      marginBottom: 8 }}>NEXUS CORE</div>
    <div style={{ color: "#6b7280", marginBottom: 40, fontSize: 14 }}>
      Sign in to start playing & earning
    </div>
    <button onClick={handleLogin} style={{
      background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
      border: "none", borderRadius: 14, padding: "16px 40px",
      fontSize: 16, fontWeight: 700, color: "#fff", cursor: "pointer",
    }}>
      🔐 Sign in with Google
    </button>
  </div>
)}
 {`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Syne:wght@400;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0f0f1a; }
        ::-webkit-scrollbar-thumb { background: #7c3aed; border-radius: 99px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideIn { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes glow { 0%,100%{box-shadow:0 0 20px #7c3aed44} 50%{box-shadow:0 0 40px #f43f5e66} }
      `}</style>

      {/* Background glow blobs */}
      <div style={{ position: "fixed", top: -200, left: -200, width: 600, height: 600, background: "radial-gradient(circle, #7c3aed22 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />
      <div style={{ position: "fixed", bottom: -200, right: -100, width: 500, height: 500, background: "radial-gradient(circle, #f43f5e18 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 24, right: 24, zIndex: 9999,
          background: "#111827", border: `1px solid ${toast.color}55`,
          borderLeft: `3px solid ${toast.color}`,
          borderRadius: 12, padding: "14px 20px",
          fontSize: 13, color: "#fff", fontWeight: 600,
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          animation: "slideIn 0.3s ease",
          maxWidth: 320,
        }}>{toast.msg}</div>
      )}

      {/* Sidebar */}
      <div style={{
        position: "fixed", left: 0, top: 0, bottom: 0,
        width: 220, background: "rgba(7,7,16,0.95)",
        borderRight: "1px solid rgba(255,255,255,0.05)",
        padding: "32px 0", zIndex: 100,
        backdropFilter: "blur(20px)",
      }}>
        {/* Logo */}
        <div style={{ padding: "0 24px 32px" }}>
          <div style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 28, letterSpacing: "0.1em",
            background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>NEXUS CORE</div>
          <div style={{ fontSize: 11, color: "#4b5563", marginTop: 2, letterSpacing: "0.1em" }}>GAMING PLATFORM</div>
        </div>

        {NAV.map(n => (
          <button key={n} onClick={() => { setActiveNav(n); setPlayingGame(null); }} style={{
            display: "flex", alignItems: "center", gap: 12,
            width: "100%", padding: "13px 24px",
            background: activeNav === n ? "rgba(124,58,237,0.15)" : "transparent",
            borderLeft: activeNav === n ? "2px solid #7c3aed" : "2px solid transparent",
            border: "none", color: activeNav === n ? "#fff" : "#4b5563",
            fontSize: 13, fontWeight: activeNav === n ? 700 : 500,
            cursor: "pointer", textAlign: "left",
            transition: "all 0.2s ease", letterSpacing: "0.04em",
          }}>
            <span>{n === "Home" ? "⬡" : n === "Games" ? "◈" : n === "Tournaments" ? "◆" : n === "Earn" ? "◎" : "◇"}</span>
            {n}
          </button>
        ))}

        {/* Live earning badge */}
        {playingGame && (
          <div style={{
            margin: "24px 16px 0",
            background: "rgba(74,222,128,0.1)",
            border: "1px solid #4ade8044",
            borderRadius: 12, padding: "12px 14px",
            animation: "glow 2s infinite",
          }}>
            <div style={{ fontSize: 10, color: "#4ade80", letterSpacing: "0.1em", marginBottom: 6 }}>● LIVE — EARNING</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{playingGame.title}</div>
            <div style={{ fontSize: 12, color: "#4ade80", marginTop: 4 }}>+{playingGame.reward} NXC/hr</div>
          </div>
        )}

        {/* User avatar */}
        <div style={{
          position: "absolute", bottom: 24, left: 16, right: 16,
          display: "flex", alignItems: "center", gap: 10,
          padding: "12px", background: "rgba(255,255,255,0.04)",
          borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)",
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "linear-gradient(135deg,#7c3aed,#f43f5e)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 14, fontWeight: 700,
          }}>B</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>Bidari Kumar</div>
            <div style={{ fontSize: 11, color: "#7c3aed" }}>Pro Member</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ marginLeft: 220, padding: "36px 36px 36px", minHeight: "100vh", position: "relative", zIndex: 1 }}>

        {/* ——— HOME ——— */}
        {activeNav === "Home" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ marginBottom: 32 }}>
              <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 48, letterSpacing: "0.06em", lineHeight: 1 }}>
                WELCOME BACK,{" "}
                <span style={{ background: "linear-gradient(90deg,#7c3aed,#f43f5e)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>BIDARI</span>
              </h1>
              <p style={{ color: "#6b7280", marginTop: 8, fontSize: 14 }}>Your cloud gaming empire awaits. Play. Earn. Dominate.</p>
            </div>

            {/* Stats row */}
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 36 }}>
              <StatCard label="NXC Balance" value={tokens.toLocaleString()} sub="↑ +142 today" accent="#a78bfa" />
              <StatCard label="USD Value" value={`$${(tokens * 0.042).toFixed(2)}`} sub="Rate: $0.042/NXC" accent="#4ade80" />
              <StatCard label="Hours Played" value="187h" sub="This month" />
              <StatCard label="Tournament Wins" value="14" sub="Top 5% globally" accent="#f59e0b" />
            </div>

            {/* Hero banner */}
            <div style={{
              background: "linear-gradient(135deg, #1a0533 0%, #0f0a2e 50%, #0d1f2d 100%)",
              border: "1px solid rgba(124,58,237,0.3)",
              borderRadius: 24, padding: "40px 40px",
              marginBottom: 36, position: "relative", overflow: "hidden",
            }}>
              <div style={{ position: "absolute", right: 40, top: "50%", transform: "translateY(-50%)", fontSize: 100, opacity: 0.15 }}>🎮</div>
              <div style={{ fontSize: 12, color: "#7c3aed", letterSpacing: "0.15em", marginBottom: 12, textTransform: "uppercase" }}>● Featured Tournament Live</div>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 38, letterSpacing: "0.06em", marginBottom: 8 }}>SHADOW REALM<br />WORLD CUP</h2>
              <p style={{ color: "#9ca3af", fontSize: 14, marginBottom: 24, maxWidth: 480 }}>Compete against 500 players globally. Top 10 winners split the $5,000 prize pool. Low-end device friendly — stream directly from our cloud.</p>
              <button onClick={() => { setActiveNav("Tournaments"); }} style={{
                background: "linear-gradient(90deg,#7c3aed,#f43f5e)",
                border: "none", borderRadius: 12, padding: "14px 32px",
                fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer",
                letterSpacing: "0.06em",
              }}>ENTER NOW — FREE</button>
            </div>

            {/* Quick game grid */}
            <div style={{ fontSize: 13, color: "#6b7280", letterSpacing: "0.1em", marginBottom: 16, textTransform: "uppercase" }}>Quick Play</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
              {GAMES.slice(0, 4).map(g => <GameCard key={g.id} game={g} onPlay={handlePlay} />)}
            </div>
          </div>
        )}

        {/* ——— GAMES ——— */}
        {activeNav === "Games" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, letterSpacing: "0.06em", marginBottom: 8 }}>GAME LIBRARY</h1>
            <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>All games stream from our cloud — no downloads, no GPU needed.</p>

            {playingGame && (
              <div style={{
                background: "rgba(74,222,128,0.08)", border: "1px solid #4ade8044",
                borderRadius: 16, padding: "20px 24px", marginBottom: 28,
                display: "flex", alignItems: "center", justifyContent: "space-between",
                flexWrap: "wrap", gap: 16,
              }}>
                <div>
                  <div style={{ fontSize: 12, color: "#4ade80", letterSpacing: "0.1em", marginBottom: 4 }}>● STREAMING NOW</div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{playingGame.title}</div>
                  <div style={{ fontSize: 13, color: "#9ca3af" }}>Earning {playingGame.reward} NXC/hr • Session: {tick * 2}s</div>
                </div>
                <button onClick={() => { setPlayingGame(null); showToast("Session ended. NXC saved to wallet!"); }} style={{
                  background: "rgba(244,63,94,0.2)", border: "1px solid #f43f5e55",
                  color: "#f43f5e", borderRadius: 10, padding: "10px 22px",
                  fontSize: 13, fontWeight: 700, cursor: "pointer",
                }}>■ STOP SESSION</button>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 16 }}>
              {GAMES.map(g => <GameCard key={g.id} game={g} onPlay={handlePlay} />)}
            </div>
          </div>
        )}

        {/* ——— TOURNAMENTS ——— */}
        {activeNav === "Tournaments" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, letterSpacing: "0.06em", marginBottom: 8 }}>TOURNAMENTS</h1>
            <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>Skill-based competitions. Real cash prizes. Anyone can win.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {TOURNAMENTS.map(t => <TournamentRow key={t.id} t={t} />)}
            </div>
            <div style={{
              marginTop: 32, background: "rgba(245,158,11,0.08)",
              border: "1px solid rgba(245,158,11,0.25)", borderRadius: 16,
              padding: "20px 24px",
            }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>💡 How Tournaments Work</div>
              <div style={{ fontSize: 13, color: "#9ca3af", lineHeight: 1.7 }}>
                1. Join a tournament (free or paid entry)<br />
                2. Play the game on our cloud — no powerful hardware needed<br />
                3. Your score is verified by our AI referee system<br />
                4. Prize pool distributed instantly to winners via Stripe / PayPal / Crypto
              </div>
            </div>
          </div>
        )}

        {/* ——— EARN ——— */}
        {activeNav === "Earn" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, letterSpacing: "0.06em", marginBottom: 8 }}>EARN WITH NEXUS</h1>
            <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>Multiple ways to turn your gaming time into real income.</p>
            {[
              { icon: "🎮", title: "Play-to-Earn", desc: "Earn NXC tokens per hour of gameplay. Rate depends on the game and your rank.", reward: "10–70 NXC/hr", color: "#7c3aed" },
              { icon: "🏆", title: "Tournament Prizes", desc: "Compete in skill-based tournaments with real USD prize pools every week.", reward: "Up to $2,000", color: "#f59e0b" },
              { icon: "👥", title: "Referral Bonus", desc: "Invite friends. Earn 5% of their NXC earnings forever.", reward: "5% lifetime", color: "#10b981" },
              { icon: "📺", title: "Stream & Share", desc: "Broadcast your gameplay on our platform. Earn from viewer ad revenue.", reward: "Variable", color: "#f43f5e" },
              { icon: "💼", title: "Staking", desc: "Stake NXC tokens to back your tournament performance. Win big, risk low.", reward: "Up to 3x stake", color: "#0ea5e9" },
            ].map(e => (
              <div key={e.title} style={{
                display: "flex", gap: 20, alignItems: "flex-start",
                background: "rgba(255,255,255,0.03)",
                border: `1px solid ${e.color}33`,
                borderRadius: 16, padding: "22px 24px", marginBottom: 14,
              }}>
                <div style={{
                  width: 50, height: 50, borderRadius: 14, flexShrink: 0,
                  background: e.color + "22", display: "flex",
                  alignItems: "center", justifyContent: "center", fontSize: 24,
                }}>{e.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{e.title}</div>
                  <div style={{ fontSize: 13, color: "#9ca3af", lineHeight: 1.6 }}>{e.desc}</div>
                </div>
                <div style={{
                  background: e.color + "22", color: e.color,
                  borderRadius: 10, padding: "6px 14px",
                  fontSize: 13, fontWeight: 700, whiteSpace: "nowrap",
                  alignSelf: "center",
                }}>{e.reward}</div>
              </div>
            ))}
          </div>
        )}

        {/* ——— WALLET ——— */}
        {activeNav === "Wallet" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, letterSpacing: "0.06em", marginBottom: 8 }}>WALLET</h1>
            <p style={{ color: "#6b7280", marginBottom: 28, fontSize: 14 }}>Manage your NXC tokens and connect payment methods.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>
              <WalletPanel tokens={tokens} onWithdraw={handleWithdraw} />
              <div>
                <div style={{ fontSize: 12, color: "#6b7280", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Recent Transactions</div>
                {[
                  { label: "Shadow Realm session", amt: "+45 NXC", t: "2h ago", positive: true },
                  { label: "Tournament entry fee", amt: "-100 NXC", t: "5h ago", positive: false },
                  { label: "Referral bonus", amt: "+12 NXC", t: "1d ago", positive: true },
                  { label: "Withdrawal to PayPal", amt: "-500 NXC", t: "2d ago", positive: false },
                  { label: "Play-to-earn reward", amt: "+70 NXC", t: "3d ago", positive: true },
                ].map((tx, i) => (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "14px 18px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 12, marginBottom: 8,
                  }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{tx.label}</div>
                      <div style={{ fontSize: 11, color: "#4b5563", marginTop: 2 }}>{tx.t}</div>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: tx.positive ? "#4ade80" : "#f43f5e" }}>{tx.amt}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
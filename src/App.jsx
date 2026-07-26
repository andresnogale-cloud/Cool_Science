import React, { useState } from "react";

const MOODS = ["Hype", "Chill", "Romantic", "Wild", "Classy", "Nostalgic"];
const MUSIC = ["Reggaeton", "House/EDM", "Hip-Hop", "Salsa/Bachata", "Pop", "Latin Mix", "R&B", "Rock"];
const BUDGETS = ["$", "$$", "$$$", "$$$$"];
const AGES = ["21–25", "25–30", "30–40", "40+", "Mixed"];
const DRESS = ["Anything goes", "Smart casual", "Dress to impress", "Theme night"];
const MODES = [
  { id: "group", label: "Group Mode", icon: "👯" },
  { id: "date", label: "Date Mode", icon: "🌹" },
  { id: "solo", label: "Solo Social", icon: "🎧" },
  { id: "noplan", label: "No Plan Mode", icon: "🎲" },
  { id: "after", label: "After Hours", icon: "🌙" },
  { id: "gameday", label: "Game Day", icon: "🏆" },
  { id: "reality", label: "Reality Show Party", icon: "📺" },
  { id: "latin", label: "Latin Party", icon: "💃" },
];

const S = {
  ink: "#0D0A13",
  panel: "#171022",
  panel2: "#1E1530",
  line: "rgba(199,178,230,.14)",
  amber: "#F0B45A",
  rose: "#E24E7E",
  lav: "#A493BD",
  cream: "#F4EEE2",
};

async function askClaude(prompt) {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  const clean = (data.text || "").replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "8px 14px",
        borderRadius: 999,
        border: `1px solid ${active ? S.amber : S.line}`,
        background: active ? "rgba(240,180,90,.14)" : "transparent",
        color: active ? S.amber : S.lav,
        fontFamily: "'Outfit',sans-serif",
        fontSize: 14,
        cursor: "pointer",
        transition: "all .15s",
      }}
    >
      {children}
    </button>
  );
}

function Label({ children }) {
  return (
    <div
      style={{
        fontFamily: "'Space Mono',monospace",
        fontSize: 11,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        color: S.lav,
        margin: "22px 0 10px",
      }}
    >
      {children}
    </div>
  );
}

function Energy({ n }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ display: "flex", gap: 3 }}>
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 6,
              height: 14,
              borderRadius: 2,
              background:
                i < n
                  ? `linear-gradient(180deg, ${S.amber}, ${S.rose})`
                  : "rgba(255,255,255,.08)",
              boxShadow: i < n ? `0 0 8px rgba(226,78,126,.45)` : "none",
            }}
          />
        ))}
      </div>
      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, color: S.amber }}>
        {n}/10
      </span>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("plan");
  const [city, setCity] = useState("");
  const [mood, setMood] = useState("Hype");
  const [music, setMusic] = useState(["Reggaeton"]);
  const [budget, setBudget] = useState("$$");
  const [age, setAge] = useState("25–30");
  const [dress, setDress] = useState("Smart casual");
  const [rooftop, setRooftop] = useState(false);
  const [mode, setMode] = useState("group");
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [drink, setDrink] = useState(null);
  const [drinkVibe, setDrinkVibe] = useState("");
  const [drinkLoading, setDrinkLoading] = useState(false);
  const [plansUsed, setPlansUsed] = useState(0);
  const [pass, setPass] = useState(false);
  const [showUpsell, setShowUpsell] = useState(false);

  const toggleMusic = (m) =>
    setMusic((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  const generatePlan = async () => {
    if (!pass && plansUsed >= 1) {
      setShowUpsell(true);
      return;
    }
    setLoading(true);
    setErr("");
    setPlan(null);
    const modeLabel = MODES.find((m) => m.id === mode)?.label;
    const prompt = `You are Vesper, an AI nightlife planner. Create a timed night-out itinerary.
City/neighborhood: ${city || "a big city downtown"}
Mood: ${mood} | Music: ${music.join(", ")} | Budget: ${budget} | Age range: ${age}
Dress code preference: ${dress} | Rooftop mode: ${rooftop ? "YES — prioritize rooftop venues" : "no"}
Special mode: ${modeLabel} ${mode === "latin" ? "(salsa, reggaeton, bachata, Colombian party energy)" : ""}${mode === "reality" ? "(Bachelorette / Love Island watch-party energy)" : ""}${mode === "noplan" ? "(surprise them — be spontaneous and bold)" : ""}

Invent realistic-sounding venue names (do not claim they are real businesses). 3 to 4 stops from evening to late night.
Respond ONLY with JSON, no markdown, exactly this shape:
{"title": "short catchy plan name", "vibeSummary": "one sentence", "overallEnergy": 1-10 integer, "stops": [{"time": "9:00 PM", "name": "venue", "type": "rooftop bar / club / lounge / taqueria etc", "why": "1-2 sentences on the vibe and why it fits", "energy": 1-10, "dress": "short dress note", "cost": "$-$$$$", "proTip": "one insider tip"}]}`;
    try {
      const p = await askClaude(prompt);
      setPlan(p);
      setPlansUsed((n) => n + 1);
    } catch (e) {
      setErr("Couldn't build your night. Try again in a moment.");
    }
    setLoading(false);
  };

  const generateDrink = async () => {
    setDrinkLoading(true);
    setDrink(null);
    const prompt = `You are Vesper's AI Bartender. Invent one custom cocktail for this vibe: "${drinkVibe || mood + " night, " + music.join("/") + " music"}".
Respond ONLY with JSON, no markdown: {"name":"...","tagline":"one line","glass":"...","ingredients":["..."],"steps":["..."],"garnish":"...","mocktail":"one-line zero-proof swap"}`;
    try {
      setDrink(await askClaude(prompt));
    } catch (e) {
      setDrink({ name: "Pour Error", tagline: "The bartender dropped the shaker — try again.", ingredients: [], steps: [] });
    }
    setDrinkLoading(false);
  };

  const card = {
    background: S.panel,
    border: `1px solid ${S.line}`,
    borderRadius: 18,
    padding: 20,
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `radial-gradient(1200px 600px at 80% -10%, rgba(226,78,126,.12), transparent 60%), radial-gradient(900px 500px at 0% 0%, rgba(240,180,90,.08), transparent 55%), ${S.ink}`,
        color: S.cream,
        fontFamily: "'Outfit',sans-serif",
        paddingBottom: 60,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Unbounded:wght@400;600;800&family=Outfit:wght@300;400;600&family=Space+Mono&display=swap');
        input, textarea { outline: none; }
        button:focus-visible { outline: 2px solid ${S.amber}; outline-offset: 2px; }
        @keyframes rise { from { opacity:0; transform: translateY(10px);} to {opacity:1; transform:none;} }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
      `}</style>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "28px 18px 0" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div style={{ fontFamily: "'Unbounded',sans-serif", fontWeight: 800, fontSize: 26, letterSpacing: "0.06em" }}>
            VESPER <span style={{ color: S.amber }}>✦</span>
          </div>
          <button
            onClick={() => setShowUpsell(true)}
            style={{
              fontFamily: "'Space Mono',monospace", fontSize: 11, letterSpacing: ".12em",
              color: pass ? S.ink : S.amber, background: pass ? S.amber : "transparent",
              border: `1px solid ${S.amber}`, borderRadius: 999, padding: "6px 12px", cursor: "pointer",
            }}
          >
            {pass ? "PASS ACTIVE" : "GET PASS"}
          </button>
        </div>
        <div style={{ color: S.lav, fontWeight: 300, marginTop: 4, fontSize: 15, fontStyle: "italic" }}>
          Your Night, Perfected.
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 22 }}>
          {[
            ["plan", "Plan My Night"],
            ["bar", "AI Bartender"],
            ["biz", "For Bars"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                flex: 1, padding: "11px 6px", borderRadius: 12, cursor: "pointer",
                fontFamily: "'Outfit',sans-serif", fontSize: 14, fontWeight: 600,
                border: `1px solid ${tab === id ? S.rose : S.line}`,
                background: tab === id ? "rgba(226,78,126,.15)" : "transparent",
                color: tab === id ? S.cream : S.lav,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "10px 18px" }}>
        {tab === "plan" && (
          <div style={{ animation: "rise .35s ease" }}>
            <Label>Where are you tonight?</Label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City or neighborhood (e.g. Lower East Side)"
              style={{
                width: "100%", boxSizing: "border-box", padding: "13px 15px", borderRadius: 12,
                border: `1px solid ${S.line}`, background: S.panel, color: S.cream, fontSize: 15,
                fontFamily: "'Outfit',sans-serif",
              }}
            />

            <Label>Mood</Label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {MOODS.map((m) => (
                <Chip key={m} active={mood === m} onClick={() => setMood(m)}>{m}</Chip>
              ))}
            </div>

            <Label>Music taste (pick any)</Label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {MUSIC.map((m) => (
                <Chip key={m} active={music.includes(m)} onClick={() => toggleMusic(m)}>{m}</Chip>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <Label>Budget</Label>
                <div style={{ display: "flex", gap: 8 }}>
                  {BUDGETS.map((b) => (
                    <Chip key={b} active={budget === b} onClick={() => setBudget(b)}>{b}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <Label>Age range</Label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {AGES.map((a) => (
                    <Chip key={a} active={age === a} onClick={() => setAge(a)}>{a}</Chip>
                  ))}
                </div>
              </div>
            </div>

            <Label>Dress code</Label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {DRESS.map((d) => (
                <Chip key={d} active={dress === d} onClick={() => setDress(d)}>{d}</Chip>
              ))}
              <Chip active={rooftop} onClick={() => setRooftop(!rooftop)}>🌆 Rooftop Mode</Chip>
            </div>

            <Label>Special mode</Label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  style={{
                    textAlign: "left", padding: "12px 14px", borderRadius: 12, cursor: "pointer",
                    border: `1px solid ${mode === m.id ? S.amber : S.line}`,
                    background: mode === m.id ? "rgba(240,180,90,.12)" : S.panel,
                    color: mode === m.id ? S.cream : S.lav, fontFamily: "'Outfit',sans-serif", fontSize: 14,
                  }}
                >
                  {m.icon} {m.label}
                </button>
              ))}
            </div>

            <button
              onClick={generatePlan}
              disabled={loading}
              style={{
                width: "100%", marginTop: 26, padding: "16px", borderRadius: 14, border: "none",
                background: `linear-gradient(90deg, ${S.amber}, ${S.rose})`, color: S.ink,
                fontFamily: "'Unbounded',sans-serif", fontWeight: 600, fontSize: 15, cursor: "pointer",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? "Reading the room…" : "✦ Build My Night"}
            </button>
            {!pass && (
              <div style={{ textAlign: "center", marginTop: 8, fontSize: 12, color: S.lav, fontFamily: "'Space Mono',monospace" }}>
                Free tier · {Math.max(0, 1 - plansUsed)} plan left today
              </div>
            )}
            {err && <div style={{ color: S.rose, marginTop: 12 }}>{err}</div>}

            {plan && (
              <div style={{ marginTop: 30, animation: "rise .4s ease" }}>
                <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 20, fontWeight: 600 }}>
                  {plan.title}
                </div>
                <div style={{ color: S.lav, margin: "6px 0 10px", fontWeight: 300 }}>{plan.vibeSummary}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, letterSpacing: ".15em", color: S.lav }}>
                    LIVE VIBE
                  </span>
                  <Energy n={plan.overallEnergy || 7} />
                </div>

                <div style={{ position: "relative", paddingLeft: 26 }}>
                  <div style={{
                    position: "absolute", left: 8, top: 6, bottom: 6, width: 2,
                    background: `linear-gradient(180deg, ${S.amber}, ${S.rose})`,
                    boxShadow: "0 0 10px rgba(226,78,126,.5)", borderRadius: 2,
                  }} />
                  {(plan.stops || []).map((s, i) => (
                    <div key={i} style={{ position: "relative", marginBottom: 16 }}>
                      <div style={{
                        position: "absolute", left: -24, top: 18, width: 10, height: 10, borderRadius: "50%",
                        background: S.cream, boxShadow: `0 0 10px ${S.amber}`,
                      }} />
                      <div style={{ ...card, padding: 16 }}>
                        <div style={{ fontFamily: "'Space Mono',monospace", color: S.amber, fontSize: 13 }}>
                          {s.time}
                        </div>
                        <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 16, margin: "4px 0 2px" }}>
                          {s.name}
                        </div>
                        <div style={{ fontSize: 12, color: S.rose, textTransform: "uppercase", letterSpacing: ".1em" }}>
                          {s.type} · {s.cost} · {s.dress}
                        </div>
                        <div style={{ color: S.lav, fontSize: 14, margin: "8px 0", fontWeight: 300 }}>{s.why}</div>
                        <Energy n={s.energy || 6} />
                        {s.proTip && (
                          <div style={{ marginTop: 10, fontSize: 13, color: S.cream, background: S.panel2, borderRadius: 10, padding: "8px 12px" }}>
                            💡 {s.proTip}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ ...card, marginTop: 8, textAlign: "center" }}>
                  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, letterSpacing: ".18em", color: S.lav, marginBottom: 12 }}>
                    SAFE RIDE HOME
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <a href="https://m.uber.com" target="_blank" rel="noreferrer" style={{ flex: 1, padding: 13, borderRadius: 12, background: "#000", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #333" }}>Uber</a>
                    <a href="https://ride.lyft.com" target="_blank" rel="noreferrer" style={{ flex: 1, padding: 13, borderRadius: 12, background: "#FF00BF", color: "#fff", textDecoration: "none", fontWeight: 600 }}>Lyft</a>
                  </div>
                  <div style={{ fontSize: 12, color: S.lav, marginTop: 10, fontWeight: 300 }}>
                    End every night the smart way. Never drive after drinking.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "bar" && (
          <div style={{ animation: "rise .35s ease" }}>
            <Label>Tell the bartender your vibe</Label>
            <textarea
              value={drinkVibe}
              onChange={(e) => setDrinkVibe(e.target.value)}
              placeholder='e.g. "Rooftop at sunset, celebrating a promotion, something smoky but sweet"'
              rows={3}
              style={{
                width: "100%", boxSizing: "border-box", padding: "13px 15px", borderRadius: 12,
                border: `1px solid ${S.line}`, background: S.panel, color: S.cream, fontSize: 15,
                fontFamily: "'Outfit',sans-serif", resize: "vertical",
              }}
            />
            <button
              onClick={generateDrink}
              disabled={drinkLoading}
              style={{
                width: "100%", marginTop: 16, padding: "16px", borderRadius: 14, border: "none",
                background: `linear-gradient(90deg, ${S.amber}, ${S.rose})`, color: S.ink,
                fontFamily: "'Unbounded',sans-serif", fontWeight: 600, fontSize: 15, cursor: "pointer",
                opacity: drinkLoading ? 0.6 : 1,
              }}
            >
              {drinkLoading ? "Shaking…" : "🍸 Pour Me Something"}
            </button>

            {drink && (
              <div style={{ ...card, marginTop: 24, animation: "rise .4s ease" }}>
                <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 20, fontWeight: 600, color: S.amber }}>
                  {drink.name}
                </div>
                <div style={{ color: S.lav, fontStyle: "italic", margin: "4px 0 12px", fontWeight: 300 }}>
                  {drink.tagline}
                </div>
                {drink.glass && (
                  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, color: S.rose, marginBottom: 12 }}>
                    SERVED IN: {String(drink.glass).toUpperCase()}
                  </div>
                )}
                {(drink.ingredients || []).length > 0 && (
                  <>
                    <Label>Ingredients</Label>
                    <ul style={{ margin: 0, paddingLeft: 20, color: S.cream, fontWeight: 300, lineHeight: 1.7 }}>
                      {drink.ingredients.map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </>
                )}
                {(drink.steps || []).length > 0 && (
                  <>
                    <Label>Build it</Label>
                    <ol style={{ margin: 0, paddingLeft: 20, color: S.cream, fontWeight: 300, lineHeight: 1.7 }}>
                      {drink.steps.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>
                  </>
                )}
                {drink.garnish && (
                  <div style={{ marginTop: 14, fontSize: 14, color: S.lav }}>
                    🌿 Garnish: <span style={{ color: S.cream }}>{drink.garnish}</span>
                  </div>
                )}
                {drink.mocktail && (
                  <div style={{ marginTop: 10, fontSize: 13, color: S.cream, background: S.panel2, borderRadius: 10, padding: "8px 12px" }}>
                    🫗 Zero-proof: {drink.mocktail}
                  </div>
                )}
                <div style={{ marginTop: 14, fontSize: 11, color: S.lav, fontFamily: "'Space Mono',monospace" }}>
                  Drink responsibly. 21+ only.
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "biz" && (
          <div style={{ animation: "rise .35s ease" }}>
            <div style={{ ...card, marginTop: 22 }}>
              <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 20, fontWeight: 600 }}>
                Vesper for Venues
              </div>
              <div style={{ color: S.lav, margin: "8px 0 18px", fontWeight: 300 }}>
                Put your bar in front of people who are already out — or about to be. Vesper builds
                nights around vibes, and featured venues become part of the plan.
              </div>
              {[
                ["✦ Featured Placement", "Appear as a suggested stop in AI-generated itineraries that match your vibe, music, and price point."],
                ["📣 Event Boosts", "Promote theme nights, game-day specials, and watch parties to the exact crowd looking for them tonight."],
                ["🍸 Signature Menu Sync", "Let the AI Bartender feature your signature cocktails when guests ask for a drink that matches your bar's energy."],
                ["📊 Vibe Analytics", "See what moods, music, and budgets people in your area are searching for, night by night."],
              ].map(([title, desc]) => (
                <div key={title} style={{ background: S.panel2, borderRadius: 12, padding: "12px 14px", marginBottom: 10 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{title}</div>
                  <div style={{ fontSize: 13, color: S.lav, fontWeight: 300 }}>{desc}</div>
                </div>
              ))}
              <a
                href="mailto:partners@vesper.example?subject=Vesper%20Venue%20Partnership"
                style={{
                  display: "block", textAlign: "center", marginTop: 16, padding: "14px", borderRadius: 12,
                  background: `linear-gradient(90deg, ${S.amber}, ${S.rose})`, color: S.ink,
                  fontFamily: "'Unbounded',sans-serif", fontWeight: 600, fontSize: 14, textDecoration: "none",
                }}
              >
                Partner With Vesper
              </a>
            </div>
          </div>
        )}
      </div>

      {showUpsell && (
        <div
          onClick={() => setShowUpsell(false)}
          style={{
            position: "fixed", inset: 0, background: "rgba(13,10,19,.8)", backdropFilter: "blur(6px)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 18, zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ ...card, maxWidth: 400, width: "100%", animation: "rise .3s ease", textAlign: "center" }}
          >
            <div style={{ fontSize: 34 }}>✦</div>
            <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 20, fontWeight: 600, margin: "6px 0" }}>
              Vesper Pass
            </div>
            {pass ? (
              <div style={{ color: S.lav, fontWeight: 300, marginBottom: 16 }}>
                Your pass is active — unlimited nights, unlimited pours. See you out there.
              </div>
            ) : (
              <>
                <div style={{ color: S.lav, fontWeight: 300, marginBottom: 14 }}>
                  Unlimited night plans, unlimited AI bartender pours, and first access to new modes.
                </div>
                <div style={{ fontFamily: "'Unbounded',sans-serif", fontSize: 26, color: S.amber, marginBottom: 16 }}>
                  $4.99<span style={{ fontSize: 13, color: S.lav }}>/mo</span>
                </div>
              </>
            )}
            {!pass && (
              <button
                onClick={() => {
                  setPass(true);
                  setShowUpsell(false);
                }}
                style={{
                  width: "100%", padding: "14px", borderRadius: 12, border: "none",
                  background: `linear-gradient(90deg, ${S.amber}, ${S.rose})`, color: S.ink,
                  fontFamily: "'Unbounded',sans-serif", fontWeight: 600, fontSize: 14, cursor: "pointer",
                }}
              >
                Activate Pass
              </button>
            )}
            <button
              onClick={() => setShowUpsell(false)}
              style={{
                width: "100%", marginTop: 10, padding: "12px", borderRadius: 12,
                border: `1px solid ${S.line}`, background: "transparent", color: S.lav,
                fontFamily: "'Outfit',sans-serif", fontSize: 14, cursor: "pointer",
              }}
            >
              {pass ? "Close" : "Maybe later"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

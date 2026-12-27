import { useState, useEffect, useRef } from "react";

// © Jan den Hollander
type Lang = "it" | "nl";
type Age = "young" | "older";
type Screen = "lang" | "age" | "home" | "story" | "fly" | "mirror" | "sock";
type Msg = { from: "befana" | "child"; text: string };

const MODEL = "gemini-3.8-flash";

const T = {
  nl: {
    sub: "De Magie van Driekoningen", story: "📖 Het verhaal", fly: "🧹 Befana vliegt!", mirror: "🪞 Praat met de Befana",
    ageQ: "Hoe oud ben jij?", young: "4 – 6 jaar 🌟", older: "7 – 10 jaar ✨", next: "Verder →", home: "🏠 Home",
    coming: "De Befana komt eraan!", send: "Stuur", type: "Typ hier...", think: "De Befana denkt na... ✨",
    sock: "🧦 Open de sok!", key: "Voor ouders: Gemini-sleutel", save: "Opslaan",
  },
  it: {
    sub: "La Magia dell'Epifania", story: "📖 La storia", fly: "🧹 La Befana vola!", mirror: "🪞 Parla con la Befana",
    ageQ: "Quanti anni hai?", young: "4 – 6 anni 🌟", older: "7 – 10 anni ✨", next: "Avanti →", home: "🏠 Home",
    coming: "La Befana sta arrivando!", send: "Invia", type: "Scrivi qui...", think: "La Befana sta pensando... ✨",
    sock: "🧦 Apri il calzino!", key: "Per i genitori: chiave Gemini", save: "Salva",
  },
};

const STORY: Record<Lang, string[]> = {
  nl: [
    "⭐ Lang geleden reisden drie Koningen naar een heldere ster.",
    "🏠 Onderweg zagen ze een oud vrouwtje met een bezem. Dat was de Befana!",
    "🧹 Ga mee, zeiden de Koningen, we bezoeken een bijzonder kindje!",
    "😔 Ik moet eerst vegen, zei de Befana. De Koningen vertrokken zonder haar.",
    "🌙 Die nacht, van 5 op 6 januari, vloog ze alsnog weg met een zak vol snoep.",
    "🎁 Ze vond het kindje nooit. Daarom klimt ze sindsdien door de schoorsteen en vult sokken: snoep voor lieve kinderen, kolen voor stoute!",
  ],
  it: [
    "⭐ Tanto tempo fa, tre Re Magi viaggiavano verso una stella luminosa.",
    "🏠 Lungo la strada videro una vecchietta con la scopa. Era la Befana!",
    "🧹 Vieni con noi, dissero i Re Magi, andiamo da un bambino speciale!",
    "😔 Devo prima spazzare, disse la Befana. E i Re Magi partirono senza di lei.",
    "🌙 Quella notte, tra il 5 e il 6 gennaio, partì con un sacco pieno di dolci.",
    "🎁 Non trovò mai il bambino. Da allora scende dal camino e riempie le calze: dolci per i buoni, carbone per i monelli!",
  ],
};

// Vaste zinnen als Gemini niet werkt
const LINES: Record<Lang, Record<Age, string[]>> = {
  nl: {
    young: ["Hallo! Ik ben de Befana! Waar ben jij dit jaar trots op? 🌟", "Wat fijn dat je eerlijk bent! Heb je iemand geholpen? 🧹", "Heb je wel eens een foutje gemaakt? Dat mag je gerust zeggen! 😊", "Jij bent bijzonder! Wat heb je nieuw geleerd? ✨"],
    older: ["Goedenavond! Eerste vraag: wat krijgen stoute kinderen van mij? 🧦", "Aha! Tweede vraag: in welke nacht vlieg ik? 🌙", "Goed geprobeerd! Laatste vraag: hoe kom ik het huis binnen? 🏠", "Knap! Open nu maar de sok! ✨"],
  },
  it: {
    young: ["Ciao! Sono la Befana! Di cosa sei orgoglioso quest'anno? 🌟", "Che bello che sei sincero! Hai aiutato qualcuno? 🧹", "Hai mai fatto un errore? Puoi dirmelo! 😊", "Sei speciale! Cosa hai imparato di nuovo? ✨"],
    older: ["Buonasera! Prima domanda: cosa porto ai bambini monelli? 🧦", "Ah! Seconda domanda: in quale notte volo? 🌙", "Bel tentativo! Ultima domanda: da dove entro in casa? 🏠", "Bravo! Ora apri il calzino! ✨"],
  },
};

const ANSWERS: Record<Lang, string[][]> = {
  nl: [["kolen", "steenkool"], ["5 januari", "5 op 6", "vijf", "driekoningen"], ["schoorsteen"]],
  it: [["carbone"], ["5 gennaio", "il 5", "cinque", "epifania"], ["camino", "caminetto"]],
};

const END = {
  nl: { dolci: "Wat heb jij goed je best gedaan! Jouw sok zit vol snoep! 🍬", carbone: "Oei, een klein kooltje! Luister nog eens naar mijn verhaal, dan krijg je volgend jaar snoep! 😄" },
  it: { dolci: "Sei stato bravissimo! Il tuo calzino è pieno di dolci! 🍬", carbone: "Ops, un po' di carbone! Ascolta di nuovo la mia storia e l'anno prossimo avrai i dolci! 😄" },
};

async function askGemini(key: string, lang: Lang, age: Age, msgs: Msg[]) {
  const language = lang === "it" ? "Italian" : "Dutch";
  const role = age === "young"
    ? "You talk to a child aged 4-6. Reward honesty, never judge, ask one simple heartfelt question. Max 2 short sentences."
    : "You talk to a child aged 7-10. Quiz them on the Befana legend, one question at a time: coal for naughty children, night of 5-6 January, chimney. React playfully. Max 3 sentences.";
  const start = { role: "user", parts: [{ text: lang === "it" ? "Ciao Befana!" : "Hallo Befana!" }] };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `You are the Befana, a kind old witch. Answer only in ${language}. ${role}` }] },
      contents: [start, ...msgs.map(m => ({ role: m.from === "befana" ? "model" : "user", parts: [{ text: m.text }] }))],
    }),
  });
  if (!res.ok) throw new Error(`Gemini-fout ${res.status}`);
  const data = await res.json();
  const text: string = (data.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  if (!text.trim()) throw new Error("Leeg antwoord");
  return text;
}

function speak(text: string, lang: Lang) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").trim();
  if (!clean) return;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang === "it" ? "it-IT" : "nl-NL";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

const dots = (n: number) => Array.from({ length: n }, () => ({ x: Math.random() * 100, y: Math.random() * 100, s: Math.random(), d: Math.random() * 5 }));
const STARS = dots(55);
const FLAKES = dots(18);

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel+Decorative&family=Lora:ital,wght@0,400;0,600;1,400&display=swap');
body{margin:0}
.page{min-height:100vh;box-sizing:border-box;padding:64px 20px 24px;text-align:center;color:#f0e6ff;font-family:'Lora',serif;background:radial-gradient(ellipse at top,#0a0020 0%,#1a0040 40%,#0d001a 100%);overflow:hidden}
.star,.flake{position:fixed;pointer-events:none}
.star{border-radius:50%;background:#fff;animation:tw 2.5s infinite alternate}
.flake{top:-20px;opacity:.5;animation:sn linear infinite}
@keyframes tw{from{opacity:.15}to{opacity:1;transform:scale(1.5)}}
@keyframes sn{to{transform:translateY(105vh) rotate(360deg);opacity:0}}
@keyframes fly{from{transform:translateX(-60vw)}to{transform:translateX(60vw)}}
.wrap{max-width:460px;margin:0 auto;position:relative}
.witch{font-size:5rem;filter:drop-shadow(0 0 24px rgba(255,180,50,.9))}
h1{font-family:'Cinzel Decorative',serif;font-weight:400;font-size:2.4rem;margin:8px 0;text-shadow:0 0 18px rgba(220,150,255,.85),0 0 38px rgba(150,80,255,.4)}
.card,.menu{background:rgba(255,255,255,.055);border:1px solid rgba(200,150,255,.28);border-radius:20px;box-shadow:0 0 40px rgba(150,80,255,.18);padding:22px;margin:14px 0}
.menu{display:block;width:100%;box-sizing:border-box;text-align:left;color:#f0e6ff;font:600 1.1rem 'Lora',serif}
.menu small{display:block;font-weight:400;margin-top:6px;color:rgba(200,170,255,.65)}
.btn{display:block;margin:14px auto;padding:16px 36px;min-width:60%;border:0;border-radius:50px;color:#fff;font:1.15rem 'Lora',serif;background:linear-gradient(135deg,#c25000,#8b2fc9)}
.field{display:block;width:100%;box-sizing:border-box;margin:10px 0;padding:13px 20px;border-radius:25px;border:1px solid rgba(200,150,255,.3);background:rgba(255,255,255,.08);color:#fff;font:1rem 'Lora',serif}
.small{position:fixed;top:12px;z-index:5;padding:8px 16px;border-radius:30px;border:1px solid rgba(200,150,255,.25);background:rgba(255,255,255,.08);color:#dcb4ff}
`;

const DESC = {
  nl: ["Ontdek hoe de Befana is ontstaan", "Zie haar vliegen door de sterrenhemel!", "Antwoord eerlijk en win snoep! 💛", "Beantwoord vragen over de Befana! 🧠"],
  it: ["Scopri come è nata la Befana", "Guardala volare nel cielo stellato!", "Rispondi con il cuore e vinci i dolci! 💛", "Rispondi alle domande sulla Befana! 🧠"],
};

export default function App() {
  const [screen, setScreen] = useState<Screen>("lang");
  const [lang, setLang] = useState<Lang>("nl");
  const [age, setAge] = useState<Age>("young");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("befana_gemini_key") || "");
  const [showKey, setShowKey] = useState(false);
  const [sound, setSound] = useState(true);
  const [page_, setPage] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const t = T[lang];

  const answers = msgs.filter(m => m.from === "child").map(m => m.text.toLowerCase());
  const score = ANSWERS[lang].filter((ok, i) => ok.some(a => answers[i]?.includes(a))).length;
  const result = age === "young" || score >= 2 ? "dolci" : "carbone";

  useEffect(() => {
    const last = msgs[msgs.length - 1];
    let text = "";
    if (screen === "story") text = STORY[lang][page_];
    if (screen === "mirror" && last?.from === "befana") text = last.text;
    if (screen === "sock") text = END[lang][result];
    if (screen === "fly") text = T[lang].coming;
    if (sound && text) speak(text, lang);
    else window.speechSynthesis?.cancel();
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [screen, page_, msgs, sound]);

  const startChat = () => {
    setMsgs([{ from: "befana", text: LINES[lang][age][0] }]);
    setError("");
    setScreen("mirror");
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { from: "child", text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    let reply = LINES[lang][age][Math.min(answers.length + 1, 3)];
    if (apiKey) {
      try { reply = await askGemini(apiKey, lang, age, next); setError(""); }
      catch (e) { setError((e as Error).message); }
    }
    setMsgs([...next, { from: "befana", text: reply }]);
    setBusy(false);
  };

  return (
    <div className="page">
      <style>{CSS}</style>
      {STARS.map((d, i) => <div key={i} className="star" style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s * 2.5 + 1, height: d.s * 2.5 + 1, animationDelay: `${d.d}s` }} />)}
      {FLAKES.map((d, i) => <div key={i} className="flake" style={{ left: `${d.x}%`, fontSize: d.s * 10 + 8, animationDelay: `${d.d}s`, animationDuration: `${d.d + 5}s` }}>❄</div>)}
      <div style={{ position: "fixed", top: 56, right: 24, fontSize: "3.2rem", opacity: .65, pointerEvents: "none" }}>🌙</div>
      {screen !== "lang" && <button className="small" style={{ left: 12 }} onClick={() => setScreen("home")}>{t.home}</button>}
      <button className="small" style={{ right: 12 }} onClick={() => setSound(!sound)}>{sound ? "🔊" : "🔇"}</button>
      <div className="wrap">
        <div className="witch">🧙‍♀️</div>
        <h1>BEFANA</h1>

        {screen === "lang" && <>
          <p><i>La Magia dell'Epifania · De Magie van Driekoningen</i></p>
          <div className="card">
            <p>Kies je taal · Scegli la lingua</p>
            <button className="btn" onClick={() => { setLang("it"); setScreen("age"); }}>🇮🇹 Italiano</button>
            <button className="btn" onClick={() => { setLang("nl"); setScreen("age"); }}>🇳🇱 Nederlands</button>
          </div>
        </>}

        {screen === "age" && <>
          <p>{t.ageQ}</p>
          {(["young", "older"] as Age[]).map(a => <button key={a} className="btn" onClick={() => { setAge(a); setScreen("home"); }}>{t[a]}</button>)}
        </>}

        {screen === "home" && <>
          <p><i>{t.sub}</i></p>
          <button className="menu" onClick={() => { setPage(0); setScreen("story"); }}>{t.story}<small>{DESC[lang][0]}</small></button>
          <button className="menu" onClick={() => setScreen("fly")}>{t.fly}<small>{DESC[lang][1]}</small></button>
          <button className="menu" onClick={startChat}>{t.mirror}<small>{DESC[lang][age === "young" ? 2 : 3]}</small></button>
          <p onClick={() => setShowKey(!showKey)} style={{ fontSize: ".8rem", textDecoration: "underline" }}>{t.key}{apiKey ? " ✓" : ""}</p>
          {showKey && <>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value.trim())} className="field" />
            <button className="btn" onClick={() => { localStorage.setItem("befana_gemini_key", apiKey); setShowKey(false); }}>{t.save}</button>
          </>}
        </>}

        {screen === "story" && <>
          <p style={{ fontSize: "1.2rem", lineHeight: 1.7 }}>{STORY[lang][page_]}</p>
          <button className="btn" onClick={() => page_ < STORY[lang].length - 1 ? setPage(page_ + 1) : setScreen("home")}>
            {page_ < STORY[lang].length - 1 ? t.next : t.home}
          </button>
        </>}

        {screen === "fly" && <>
          <div style={{ fontSize: "3rem", animation: "fly 4s linear infinite", overflow: "visible" }}>🧹✨</div>
          <p>{t.coming}</p>
          <button className="btn" onClick={startChat}>{t.mirror}</button>
        </>}

        {screen === "mirror" && <>
          <div style={{ maxHeight: "40vh", overflowY: "auto" }}>
            {msgs.map((m, i) => <div key={i} className="card" style={{ padding: 12, margin: "0 0 8px", background: m.from === "befana" ? "#3a0a66" : "#003a5c" }}>{m.text}</div>)}
            {busy && <p>{t.think}</p>}
            <div ref={end} />
          </div>
          {error && <p style={{ fontSize: ".8rem" }}>⚠️ {error}</p>}
          <input value={input} placeholder={t.type} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} className="field" />
          <button className="btn" onClick={send} disabled={busy}>{t.send}</button>
          {answers.length >= 3 && <button className="btn" disabled={busy} onClick={() => setScreen("sock")}>{t.sock}</button>}
        </>}

        {screen === "sock" && <>
          <div style={{ fontSize: "4rem" }}>{result === "dolci" ? "🧦🍬🍭" : "🧦🪨"}</div>
          <p style={{ fontSize: "1.2rem", lineHeight: 1.7 }}>{END[lang][result]}</p>
        </>}
      </div>
    </div>
  );
}

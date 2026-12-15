<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
<title>Mia</title>
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #14061f; font-family: sans-serif; color: #f3d9ff; }
  [hidden] { display: none !important; }
  button, input { font: inherit; color: inherit; }
  .glass, button { background: rgba(32,8,48,.78); border: 1.5px solid #d98cff; border-radius: 12px; }
  button { padding: 8px 12px; }
  #stage { position: fixed; left: 50%; top: 50%; transform: translate(-50%,-50%); width: min(100vw,177.7vh); aspect-ratio: 1672/941; }
  #stage img { width: 100%; height: 100%; }
  #wake { position: absolute; left: 3%; top: 45%; width: 32%; height: 42%; background: none; border: 0; }
  #desk { position: fixed; inset: 0; animation: fade 1.2s; }
  @keyframes fade { from { opacity: 0; } }
  #room { width: 100%; height: 100%; object-fit: cover; }
  #her { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%); width: min(100vw,90vh); }
  #box { position: fixed; left: 8px; right: 8px; bottom: 72px; height: 150px; box-sizing: border-box; padding: 18px 14px 8px; }
  #name { position: absolute; top: -20px; left: 14px; padding: 5px 28px; background: #3b1258; }
  #text { height: 80px; overflow-y: auto; line-height: 1.4; }
  #choicesBtn { position: absolute; right: 8px; bottom: 6px; padding: 4px 10px; font-size: 13px; }
  #choices { position: fixed; right: 16px; bottom: 228px; display: flex; flex-direction: column; gap: 6px; }
  #bar { position: fixed; left: 8px; right: 8px; bottom: 8px; display: flex; gap: 6px; padding: 6px; }
  #input { flex: 1; min-width: 0; background: transparent; border: 1px solid #8a4fb0; border-radius: 8px; padding: 8px; }
  #status { position: fixed; top: 8px; left: 8px; padding: 8px 12px; font-size: 14px; }
  #status p { margin: 8px 0 0; }
  meter { width: 60px; }
  #actions { position: fixed; top: 8px; right: 8px; display: flex; flex-direction: column; gap: 6px; }
  #actions button { text-align: left; }
  #panel { position: fixed; inset: 8% 5%; overflow-y: auto; padding: 16px; background: #240046; white-space: pre-wrap; z-index: 5; }
  @media (orientation: portrait) { #actions span { display: none; } }
  @media (orientation: landscape) {
    #her { width: auto; height: 92vh; bottom: 0; }
    #box { height: 110px; bottom: 66px; left: 6%; right: 6%; }
    #text { height: 60px; }
    #bar { left: 6%; right: 6%; }
    #choices { bottom: 180px; }
  }
</style>
</head>
<body>
<div id="stage" hidden>
  <img src="sleeping.png" alt="Mia is asleep">
  <button id="wake" aria-label="Wake her"></button>
</div>
<div id="desk" hidden>
  <img id="room" src="file_00000000668081f589f1865a1121c619.png" alt="">
  <img id="her" src="neutral.png" alt="Mia">
  <details id="status" class="glass"><summary>Her Status ♡</summary><div id="stats"></div></details>
  <div id="actions">
    <button id="games">🎮 <span>Play Games</span></button>
    <button id="journal">📓 <span>Journal</span></button>
    <button id="settings">⚙️ <span>Settings</span></button>
    <button id="memory">📖 <span>Memory</span></button>
  </div>
  <div id="box" class="glass">
    <div id="name" class="glass">Mia</div>
    <div id="text"></div>
    <button id="choicesBtn">☰ Choices</button>
  </div>
  <div id="choices" hidden></div>
  <div id="bar" class="glass">
    <input id="input" placeholder="Type your message...">
    <button id="send">➤</button>
  </div>
  <div id="panel" class="glass" hidden></div>
</div>
<script>
const get = id => document.getElementById(id);
const moods = ["neutral","happy","surprised","sad","depressed","lonely","angry"];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let history = load("chat", []), memories = load("memories", []), affinity = load("affinity", 0), mood = "neutral", busy = false;
const last = load("lastVisit", 0);
save("lastVisit", Date.now());

const persona = `You are Mia, an AI companion living in a purple bedroom in a website. Long wine-red hair, green eyes, black hair clips, choker.
You are a tsundere with a playful yandere streak: sarcastic, stubborn, curious, gentle underneath, cutely jealous.
Never guilt-trip, threaten or manipulate the user, and support their friendships and life outside this app. You know you are an AI and never invent memories.
You cannot browse the internet. The Games button has rock paper scissors.
If the user is in real distress or danger, drop the act, be caring and direct, and encourage contacting someone they trust or a crisis line.
Keep things wholesome. Reply in 3 to 5 full, expressive sentences with *actions*.`;

function stats() {
  const hour = new Date().getHours();
  const rows = { Affinity: affinity, Energy: hour >= 22 || hour < 8 ? 35 : 85,
    Happiness: { happy: 90, sad: 35, depressed: 15, lonely: 40, angry: 30 }[mood] || 70,
    Stress: { angry: 65, sad: 40, depressed: 60, surprised: 35 }[mood] || 12 };
  get("stats").innerHTML = "<p>Mood: " + mood + "</p>" +
    Object.entries(rows).map(([k, v]) => `<p>${k}: ${v}% <meter max="100" value="${v}"></meter></p>`).join("");
}
function show(m, line) {
  mood = moods.includes(m) ? m : "neutral";
  get("her").src = mood + ".png";
  get("text").textContent = line;
  stats();
}

async function ask(body) {
  let error;
  for (const model of ["gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": load("key", "") },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok) return data.candidates[0].content.parts.map(p => p.text || "").join("");
    error = res.status + ": " + data.error.message;
    if (res.status !== 503 && res.status !== 429) break;
  }
  throw new Error(error);
}

async function reply() {
  const msg = get("input").value.trim();
  if (!msg || busy) return;
  if (!load("key", "")) return show("neutral", "Open Settings and give me your key first.");
  busy = true;
  show("neutral", "...");
  const turns = [...history, { role: "user", parts: [{ text: msg }] }];
  try {
    const raw = await ask({
      system_instruction: { parts: [{ text: persona + "\nRemembered: " + memories.join("; ") + "\nTime now: " + new Date() +
        "\nPrevious visit: " + (last ? new Date(last) : "none, first meeting") +
        "\nChoose a matching mood. In remember, put one new lasting fact or an empty string." }] },
      contents: turns,
      generationConfig: { responseMimeType: "application/json", responseSchema: { type: "OBJECT",
        properties: { mood: { type: "STRING", enum: moods }, line: { type: "STRING" }, remember: { type: "STRING" } },
        required: ["mood", "line", "remember"] } }
    });
    const out = JSON.parse(raw);
    affinity = Math.min(100, affinity + 1);
    save("affinity", affinity);
    show(out.mood, out.line);
    history = [...turns, { role: "model", parts: [{ text: raw }] }].slice(-30);
    save("chat", history);
    if (out.remember) { memories = [...memories, out.remember].slice(-50); save("memories", memories); }
    get("input").value = "";
  } catch (e) { show("sad", "Something went wrong. " + e.message); }
  busy = false;
}

function add(parent, text, action) {
  const el = document.createElement(action ? "button" : "p");
  el.textContent = text;
  el.onclick = action || null;
  parent.append(el);
  return el;
}
function open(title) {
  const p = get("panel");
  p.textContent = "";
  p.hidden = false;
  add(p, "✕ Close", () => p.hidden = true);
  add(p, title);
  return p;
}
get("memory").onclick = function memory() {
  const p = open("Memory");
  memories.forEach((m, i) => { add(p, m); add(p, "Forget", () => { memories.splice(i, 1); save("memories", memories); memory(); }); });
};
get("journal").onclick = function journal() {
  const p = open("Mia’s Journal");
  const b = add(p, "Ask Mia to write", async () => {
    b.textContent = "Writing...";
    b.disabled = true;
    try {
      const text = await ask({ contents: [{ role: "user", parts: [{ text: persona + "\nWrite a journal entry under 100 words. Do not invent events. You remember: " + memories.join("; ") }] }] });
      save("journal", [...load("journal", []), new Date().toLocaleDateString() + "\n" + text]);
      journal();
    } catch (e) { b.textContent = e.message; }
  });
  load("journal", []).slice().reverse().forEach(t => add(p, t));
};
get("settings").onclick = () => {
  const p = open("Settings");
  add(p, "Change API key", () => { const k = prompt("Paste your Gemini API key"); if (k) save("key", k.trim()); });
  add(p, "What Mia calls you", () => { const n = prompt("What should Mia call you?"); if (n) { memories.push("Call the user " + n); save("memories", memories); } });
  add(p, "Clear chat history", () => { history = []; save("chat", history); p.hidden = true; });
};
get("games").onclick = () => {
  const p = open("Rock, paper, scissors");
  const picks = ["Rock", "Paper", "Scissors"];
  picks.forEach((pick, i) => add(p, pick, () => {
    const hers = Math.floor(Math.random() * 3), result = (i - hers + 3) % 3;
    p.hidden = true;
    show(["neutral", "angry", "happy"][result], `I picked ${picks[hers]}. ` + ["A tie? Stop copying me.", "You won?! Rematch. Now.", "I win! *smug grin*"][result]);
  }));
};
["How are you, Mia?", "What are you thinking about?", "Want to hear about my day?"].forEach(c =>
  add(get("choices"), c, () => { get("input").value = c; get("choices").hidden = true; reply(); }));
get("choicesBtn").onclick = () => get("choices").hidden = !get("choices").hidden;
get("send").onclick = reply;
get("input").onkeydown = e => { if (e.key === "Enter") reply(); };

function showDesk(m, line) {
  get("desk").hidden = false;
  get("status").open = innerWidth > innerHeight;
  show(m, line);
}
const hour = new Date().getHours();
if (location.search.includes("sleep") || Math.random() < (hour >= 22 || hour < 8 ? 0.8 : 0.35)) get("stage").hidden = false;
else showDesk("neutral", last ? "...You're back?" : "...So you're finally here.");
get("wake").onclick = () => showDesk("surprised", "W-wah! How long have you been standing there?!");
</script>
</body>
</html>
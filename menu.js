(() => {
  const css = document.createElement("style");
  css.textContent = `
    #menu { position: fixed; top: 8px; right: 8px; display: flex; flex-direction: column; gap: 6px; }
    #menu button, #panel button { font: inherit; color: white; background: rgba(36,0,70,.9); border: 1px solid #e0aaff; border-radius: 10px; padding: 8px 12px; }
    #panel { position: fixed; inset: 10% 5%; overflow-y: auto; background: #240046; border: 2px solid #e0aaff; border-radius: 16px; padding: 16px; white-space: pre-wrap; z-index: 5; }`;
  document.head.append(css);
  const desk = get("desk");
  const make = (tag, parent, text, onclick) => {
    const el = document.createElement(tag);
    el.textContent = text || "";
    el.onclick = onclick || null;
    parent.append(el);
    return el;
  };
  const menu = make("div", desk);
  menu.id = "menu";
  const panel = make("div", desk);
  panel.id = "panel";
  panel.hidden = true;

  function open(title) {
    panel.textContent = "";
    panel.hidden = false;
    make("button", panel, "✕ Close", () => panel.hidden = true);
    make("h3", panel, title);
  }
  function status() {
    open("Status");
    make("p", panel, "Mood: " + get("her").src.split("/").pop().replace(".png", ""));
    make("p", panel, "Things Mia remembers: " + memories.length);
  }
  function memory() {
    open("Memory");
    memories.forEach((m, i) => {
      make("p", panel, m);
      make("button", panel, "Forget", () => { memories.splice(i, 1); save("memories", memories); memory(); });
    });
  }
  function journal() {
    open("Mia’s Journal");
    make("button", panel, "Ask Mia to write", write);
    load("journal", []).slice().reverse().forEach(e => make("p", panel, e));
  }
  async function write(event) {
    const button = event.target;
    button.disabled = true;
    button.textContent = "Writing...";
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": load("key", "") },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text:
          "You are Mia, a playful tsundere AI companion. Write a short journal entry (under 100 words). Do not invent events. What you remember: " + memories.join("; ") }] }] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error.message);
      const text = data.candidates[0].content.parts.map(p => p.text || "").join("");
      save("journal", [...load("journal", []), new Date().toLocaleDateString() + "\n" + text]);
      journal();
    } catch (e) {
      button.textContent = "Failed: " + e.message;
    }
  }
  function settings() {
    open("Settings");
    make("button", panel, "What Mia calls you", () => {
      const n = prompt("What should Mia call you?");
      if (n) { memories.push("The user wants to be called " + n); save("memories", memories); }
    });
    make("button", panel, "Clear chat history", () => { history = []; save("chat", history); panel.hidden = true; });
  }

  make("button", menu, "Status", status);
  make("button", menu, "Memory", memory);
  make("button", menu, "Journal", journal);
  make("button", menu, "Settings", settings);
})();
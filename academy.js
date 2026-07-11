/* =======================================================================
   TALA'S CLAUDE ACADEMY — SHARED BRAIN
   Handles: name/team swap, copy buttons, reveals, quizzes,
   mission checkboxes, progress bars, stickers, saved stars.
   No internet or server needed — everything saves in the browser.
   ======================================================================= */

/* ---- 1. Mascot: Nova the Star (friendly star-champion SVG) ---- */
function guruSVG(cls) {
  return `
  <svg class="${cls || "mascot"}" viewBox="0 0 120 120" role="img" aria-label="Nova the Star">
    <!-- sparkle accents -->
    <path d="M12 28 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#5FD9CE"/>
    <path d="M100 20 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#C79EF0"/>
    <!-- star body (puffy points via matching stroke + round join) -->
    <polygon points="60,22 69.4,49.06 98.04,49.64 75.22,66.94 83.51,94.36 60,78 36.49,94.36 44.78,66.94 21.96,49.64 50.6,49.06"
      fill="#FF8FBF" stroke="#FF8FBF" stroke-width="10" stroke-linejoin="round"/>
    <!-- cheeks -->
    <circle cx="40" cy="68" r="7" fill="#FFC7E0" opacity=".85"/>
    <circle cx="82" cy="68" r="7" fill="#FFC7E0" opacity=".85"/>
    <!-- eyes -->
    <circle cx="48" cy="60" r="7" fill="#fff"/><circle cx="72" cy="60" r="7" fill="#fff"/>
    <circle cx="49" cy="61" r="3.6" fill="#2B2D42"/><circle cx="73" cy="61" r="3.6" fill="#2B2D42"/>
    <!-- smile -->
    <path d="M50 72 q11 9 22 0" stroke="#2B2D42" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- little medal, like a champion badge -->
    <path d="M90 82 l8 21 -10 -5 -10 5 8 -21" fill="#5FD9CE"/>
    <circle cx="90" cy="80" r="12" fill="#FFD65C" stroke="#E8A93A" stroke-width="3"/>
    <path d="M90 72 l2.6 5.4 6 0.9 -4.3 4.3 1 6 -5.7 -3 -5.7 3 1 -6 -4.3 -4.3 6 -0.9 Z" fill="#fff" opacity=".9"/>
  </svg>`;
}

/* ---- 2. Swap in Tala's name / things-to-compare everywhere ---- */
function personalize() {
  const map = {
    "{{NAME}}": ACADEMY.kidName,
    "{{GURU}}": ACADEMY.guruName,
    "{{TEAM}}": ACADEMY.team,
    "{{RIVAL}}": ACADEMY.rival,
    "{{TRIP}}": ACADEMY.tripCountry,
    "{{BIZ}}": ACADEMY.businessIdea,
  };
  // Walk text nodes only (don't break tags)
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((n) => {
    let t = n.nodeValue;
    if (t.indexOf("{{") === -1) return;
    for (const k in map) t = t.split(k).join(map[k]);
    n.nodeValue = t;
  });
  // Drop the mascot into any .guru-here holders
  document
    .querySelectorAll(".guru-here")
    .forEach((el) => (el.innerHTML = guruSVG("mascot")));
  document
    .querySelectorAll(".guru-big")
    .forEach((el) => (el.innerHTML = guruSVG("mascot mascot-big")));
}

/* ---- 3. Copy-a-prompt buttons ---- */
function wireCopy() {
  document.querySelectorAll(".copybtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn
        .closest(".prompt")
        .querySelector(".text")
        .innerText.trim();
      const done = () => {
        btn.textContent = '✅ Copied! Now tap "Open Claude" ➡️';
        btn.classList.add("done");
        setTimeout(() => {
          btn.textContent = "📋 Copy this prompt";
          btn.classList.remove("done");
        }, 3000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(done)
          .catch(() => fallbackCopy(text, done));
      } else {
        fallbackCopy(text, done);
      }
    });
    // Add an "Open Claude" button right beside each copy button (Plato: reduce loop friction)
    if (!btn.parentNode.querySelector(".openclaude")) {
      const a = document.createElement("a");
      a.className = "openclaude";
      a.href = "https://claude.ai";
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "▶ Open Claude";
      btn.after(a);
    }
  });
}
function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } catch (e) {}
  document.body.removeChild(ta);
  done();
}

/* ---- 4. Tap-to-reveal answers ---- */
function wireReveal() {
  document.querySelectorAll(".reveal").forEach((box) => {
    box
      .querySelector(".reveal-q")
      .addEventListener("click", () => box.classList.toggle("reveal-open"));
  });
}

/* ---- 5. Quizzes ---- */
function wireQuiz() {
  document.querySelectorAll(".quiz").forEach((q) => {
    const fb = q.querySelector(".feedback");
    q.querySelectorAll(".opt").forEach((opt) => {
      opt.addEventListener("click", () => {
        if (q.dataset.answered) return;
        const correct = opt.dataset.correct === "true";
        opt.classList.add(correct ? "right" : "wrong");
        if (correct) {
          fb.textContent = "🎉 Yes! " + (q.dataset.yes || "Great job!");
          q.dataset.answered = "1";
        } else {
          fb.textContent = "🤔 Not quite — try again!";
        }
      });
    });
  });
}

/* ---- 6. Missions: checkboxes, progress bar, saved to browser ---- */
function wireMissions() {
  const page = document.body.dataset.page || "x";
  const boxes = Array.from(document.querySelectorAll(".mission input"));
  if (!boxes.length) return;
  const bar = document.querySelector(".progress-bar");
  const key = "academy_" + page;
  const saved = JSON.parse(localStorage.getItem(key) || "{}");

  function refresh(popIfDone) {
    const done = boxes.filter((b) => b.checked).length;
    const pct = Math.round((done / boxes.length) * 100);
    if (bar) bar.style.width = pct + "%";
    // save
    const state = {};
    boxes.forEach((b) => (state[b.id] = b.checked));
    localStorage.setItem(key, JSON.stringify(state));
    // stars for the hub: 1-3 based on how far along
    const stars = pct === 100 ? 3 : pct >= 66 ? 2 : pct >= 33 ? 1 : 0;
    localStorage.setItem("stars_" + page, stars);
    if (popIfDone && pct === 100) showSticker();
  }
  boxes.forEach((b) => {
    if (saved[b.id]) b.checked = true;
    b.addEventListener("change", () => refresh(true));
  });
  refresh(false);
}

/* ---- 7. Sticker celebration + choose-your-sticker (Plato: variable reward) ---- */
const STICKER_SET = [
  "⭐",
  "🌸",
  "🦄",
  "🎨",
  "🎵",
  "🏅",
  "🌈",
  "💖",
  "🎀",
  "✨",
];
function showSticker() {
  const pop = document.getElementById("stickerPop");
  if (!pop) return;
  const card = pop.querySelector(".sticker-card");
  if (card && !card.querySelector(".pick")) {
    // pick 3 random stickers to choose from
    const shuffled = STICKER_SET.slice()
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    const row = document.createElement("div");
    row.className = "pick";
    row.style.cssText =
      "display:flex;gap:12px;justify-content:center;margin:12px 0";
    const title = document.createElement("p");
    title.innerHTML = "<b>Pick a sticker for your sticker book!</b>";
    shuffled.forEach((s) => {
      const b = document.createElement("button");
      b.className = "btn yellow";
      b.style.fontSize = "30px";
      b.textContent = s;
      b.onclick = () => {
        collectSticker(s);
        b.textContent = "✅";
      };
      row.appendChild(b);
    });
    card.insertBefore(title, card.querySelector(".btn"));
    card.insertBefore(row, card.querySelector(".btn"));
  }
  pop.classList.add("show");
}
function collectSticker(s) {
  const book = JSON.parse(localStorage.getItem("stickerbook") || "[]");
  book.push(s);
  localStorage.setItem("stickerbook", JSON.stringify(book));
}
function hideSticker() {
  const pop = document.getElementById("stickerPop");
  if (pop) pop.classList.remove("show");
}

/* ---- 8. Hub: paint saved stars on the week cards ---- */
function paintStars() {
  document.querySelectorAll(".weekcard[data-week]").forEach((card) => {
    const wk = card.dataset.week;
    const stars = parseInt(localStorage.getItem("stars_week" + wk) || "0", 10);
    const el = card.querySelector(".stars");
    if (el) el.textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
  });
}

/* ---- 9. Reset button (start over) ---- */
function resetAcademy() {
  if (
    !confirm("Start the whole Academy over? This clears all stars and ticks.")
  )
    return;
  Object.keys(localStorage)
    .filter((k) => k.startsWith("academy_") || k.startsWith("stars_"))
    .forEach((k) => localStorage.removeItem(k));
  location.reload();
}

/* ---- 10. Read-aloud — plays a natural MiniMax voice MP3 per page,
        and gracefully falls back to browser speech if the file is missing ---- */
let readingOn = false;
let pageAudio = null;

function setReadingUI(btn, on) {
  btn.textContent = on ? "⏹️ Stop reading" : "🔊 Read to me";
  btn.classList.toggle("reading", on);
}

function speakFallback(btn) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  if (readingOn) {
    synth.cancel();
    return;
  }
  const bits = [];
  document
    .querySelectorAll(
      ".wrap h1, .wrap h2, .wrap h3, .wrap .speech, .wrap p, .wrap .mission label, .wrap .reveal-q",
    )
    .forEach((el) => {
      const t = el.innerText.trim();
      if (t && t.length < 400) bits.push(t);
    });
  const u = new SpeechSynthesisUtterance(bits.join(". "));
  u.rate = 0.95;
  u.pitch = 1.1;
  u.onstart = () => {
    readingOn = true;
    setReadingUI(btn, true);
  };
  u.onend = () => {
    readingOn = false;
    setReadingUI(btn, false);
  };
  synth.cancel();
  synth.speak(u);
}

function wireReadAloud(btn) {
  const page = document.body.dataset.page || "";
  let audioBroken = false;
  pageAudio = new Audio("audio/" + page + ".mp3");
  pageAudio.preload = "none";
  pageAudio.addEventListener("error", () => {
    audioBroken = true;
  });
  pageAudio.addEventListener("ended", () => {
    readingOn = false;
    setReadingUI(btn, false);
  });

  btn.addEventListener("click", () => {
    // Stop the browser-speech fallback if it's mid-read
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      readingOn = false;
      setReadingUI(btn, false);
      return;
    }
    // Stop the MP3 if it's playing
    if (readingOn) {
      pageAudio.pause();
      pageAudio.currentTime = 0;
      readingOn = false;
      setReadingUI(btn, false);
      return;
    }
    // Play the natural-voice MP3; if it can't load, use browser speech
    if (audioBroken) {
      speakFallback(btn);
      return;
    }
    pageAudio
      .play()
      .then(() => {
        readingOn = true;
        setReadingUI(btn, true);
      })
      .catch(() => speakFallback(btn));
  });
}

/* ---- 11. Floating helper buttons + MAGIC modal (injected on every page) ---- */
function injectFloaties() {
  const wrap = document.createElement("div");
  wrap.className = "floaties";
  wrap.innerHTML = `
    <button class="floaty read" id="readBtn">🔊 Read to me</button>
    <button class="floaty magic" id="magicBtn">✨ MAGIC rule</button>`;
  document.body.appendChild(wrap);

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "magicModal";
  modal.innerHTML = `
    <div class="modal-card">
      <h2 class="fun">✨ The MAGIC way to ask Claude</h2>
      <p>Great prompts follow <b>MAGIC</b>. The more you use, the better Claude helps!</p>
      <div class="magic-row"><span class="big">M</span><div><b>Me</b> — say who Claude should be. <i>"Be a friendly coach."</i></div></div>
      <div class="magic-row"><span class="big">A</span><div><b>Ask</b> — say clearly what you want. <i>"Teach me a new dance move."</i></div></div>
      <div class="magic-row"><span class="big">G</span><div><b>Guide</b> — say how. <i>"In 5 easy steps with emojis."</i></div></div>
      <div class="magic-row"><span class="big">I</span><div><b>Include</b> — add facts or examples. <i>"I'm 7 and a beginner."</i></div></div>
      <div class="magic-row"><span class="big">C</span><div><b>Check</b> — ask Claude to check. <i>"Search the web so it's true."</i></div></div>
      <p style="margin-top:16px"><b>Try it:</b> "<i>Be a cheerful art teacher (M), teach me to draw a unicorn (A), in 4 short steps (G), like I'm 7 (I), and check it's easy to follow (C).</i>"</p>
      <button class="btn blue" onclick="document.getElementById('magicModal').classList.remove('show')">Got it! 👍</button>
    </div>`;
  document.body.appendChild(modal);

  document
    .getElementById("magicBtn")
    .addEventListener("click", () => modal.classList.add("show"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("show");
  });
  wireReadAloud(document.getElementById("readBtn"));
}

/* ---- 12. My AI Journal (auto-added to week pages) ---- */
function injectJournal() {
  const page = document.body.dataset.page || "";
  if (!page.startsWith("week")) return;
  const foot = document.querySelector(".foot");
  if (!foot) return;
  const key = "journal_" + page;
  const card = document.createElement("div");
  card.className = "card journal";
  card.innerHTML = `
    <span class="pill mint">📔 MY AI JOURNAL</span>
    <h2>What did I learn today?</h2>
    <p>Write one cool thing Claude helped you with this week:</p>
    <textarea id="journalBox" placeholder="Today Claude helped me...">${(localStorage.getItem(key) || "").replace(/</g, "&lt;")}</textarea>
    <div style="margin-top:10px"><button class="btn green" id="journalSave">💾 Save my note</button> <span class="saved" id="journalSaved"></span></div>`;
  foot.parentNode.insertBefore(card, foot);
  const box = card.querySelector("#journalBox");
  card.querySelector("#journalSave").addEventListener("click", () => {
    localStorage.setItem(key, box.value);
    card.querySelector("#journalSaved").textContent = "Saved! 🌟";
    setTimeout(
      () => (card.querySelector("#journalSaved").textContent = ""),
      2000,
    );
  });
}

/* ---- 13. Simulated Claude (Week 1 aha-moment before real setup) ---- */
const SIM_REPLIES = {
  hi: "Hi Tala! 👋 I'm Claude. I'd love to help you today! Try tapping another button. 😊",
  joke: "Why did the gymnast bring glue to practice? 🤸 To stick the landing! Ha! Want another?",
  dino: "🦄 Once upon a time, a sparkly unicorn named Star learned a perfect cartwheel. She landed it at the big show and everyone cheered YAY! The end. 🏅",
};
function wireSim() {
  const sim = document.getElementById("sim");
  if (!sim) return;
  const log = sim.querySelector(".log");
  sim.querySelectorAll(".try").forEach((b) => {
    b.addEventListener("click", () => {
      const me = document.createElement("div");
      me.className = "bub me";
      me.textContent = b.dataset.msg;
      const ai = document.createElement("div");
      ai.className = "bub ai";
      ai.textContent = "…";
      log.appendChild(me);
      log.appendChild(ai);
      setTimeout(() => {
        ai.textContent = SIM_REPLIES[b.dataset.key] || "That's fun! 😊";
      }, 500);
    });
  });
}

/* ---- 14. Streak + champion badges (hub) ---- */
function paintHubExtras() {
  if ((document.body.dataset.page || "") !== "hub") return;
  // champion badges from stars
  const badgeBox = document.getElementById("badges");
  if (badgeBox) {
    const icons = ["🤝", "🤸", "🎨", "🖼️"];
    badgeBox.innerHTML = icons
      .map((ic, i) => {
        const done =
          parseInt(localStorage.getItem("stars_week" + (i + 1)) || "0", 10) ===
          3;
        return `<div class="badge ${done ? "earned" : ""}">${done ? ic : "🔒"}</div>`;
      })
      .join("");
  }
  // streak chip
  const chip = document.getElementById("streakChip");
  if (chip) {
    const s = parseInt(localStorage.getItem("streakCount") || "0", 10);
    chip.textContent = "🔥 " + s + "-day warmup streak";
  }
}

/* ---- 15. Emoji favicon (kills the favicon 404 on every page) ---- */
function setFavicon() {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⭐</text></svg>';
  const link = document.createElement("link");
  link.rel = "icon";
  link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.appendChild(link);
}

/* ---- Boot ---- */
document.addEventListener("DOMContentLoaded", () => {
  setFavicon();
  personalize();
  wireCopy();
  wireReveal();
  wireQuiz();
  wireMissions();
  paintStars();
  injectFloaties();
  injectJournal();
  wireSim();
  paintHubExtras();
});

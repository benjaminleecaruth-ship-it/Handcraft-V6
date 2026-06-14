
(() => {
  const app = document.getElementById("app");
  const loader = document.getElementById("loader");
  const loaderText = document.getElementById("loaderText");
  const progressBar = document.getElementById("progressBar");
  const trackAudio = document.getElementById("trackAudio");
  const ambienceAudio = document.getElementById("ambienceAudio");
  const RECORDS = window.HR_RECORDS || [];
  const MOODS = window.HR_MOODS || [];
  const ARTIFACTS = window.HR_ARTIFACTS || [];
  const IDEAS = JSON.parse(document.getElementById("ideas-json").textContent || "[]");

  const state = {
    phase: "exterior",
    reid: "idle",
    cat: "trot",
    nowPlaying: null,
    playing: false,
    muted: false,
    tooltip: null,
    welcome: true,
    modal: null,
    searchValue: "",
    handed: null,
    lyricTimers: [],
    lastLyricIndex: -1,
    mx: 0,
    my: 0,
    purr: false,
    busy: false
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const qs = (sel) => document.querySelector(sel);
  const qsa = (sel) => Array.from(document.querySelectorAll(sel));

  const assets = [
    "/scene/exterior_master.png",
    "/scene/interior_master.png",
    "/scene/door_transition.png",
    "/records-data.js",
    ...RECORDS.map((r) => r.file),
    "/records/ambience.mp3"
  ];

  async function preload() {
    const phrases = ["warming the tubes...", "dusting the crates...", "tuning the turntable...", "calling Reid...", "waking the cat..."];
    let done = 0;
    const update = () => {
      done += 1;
      const pct = Math.min(100, Math.round((done / assets.length) * 100));
      progressBar.style.width = pct + "%";
      loaderText.textContent = phrases[done % phrases.length];
    };

    await Promise.allSettled(assets.map((src) => new Promise((resolve) => {
      if (src.match(/\.(png|jpg|jpeg|webp)$/)) {
        const img = new Image();
        img.onload = () => { update(); resolve(); };
        img.onerror = () => { update(); resolve(); };
        img.src = src;
      } else if (src.match(/\.mp3$/)) {
        const audio = new Audio();
        audio.preload = "metadata";
        audio.onloadedmetadata = () => { update(); resolve(); };
        audio.onerror = () => { update(); resolve(); };
        audio.src = src;
      } else {
        update(); resolve();
      }
    })));

    progressBar.style.width = "100%";
    await sleep(250);
    loader.classList.add("is-hidden");
  }

  function setAudioMuted() {
    trackAudio.muted = state.muted;
    ambienceAudio.muted = state.muted;
  }

  async function unlockAudio() {
    setAudioMuted();
    const nodes = [trackAudio, ambienceAudio];
    await Promise.allSettled(nodes.map(async (node) => {
      const wasMuted = node.muted;
      node.muted = true;
      try {
        await node.play();
        node.pause();
        node.currentTime = 0;
      } catch {}
      node.muted = wasMuted;
    }));
  }

  function startAmbience() {
    ambienceAudio.volume = state.playing ? 0.045 : 0.16;
    ambienceAudio.loop = true;
    setAudioMuted();
    ambienceAudio.play().catch(() => {
      const retry = () => {
        ambienceAudio.play().catch(() => {});
        window.removeEventListener("pointerdown", retry);
      };
      window.addEventListener("pointerdown", retry, { once: true });
    });
  }

  function clearLyrics() {
    state.lyricTimers.forEach(clearTimeout);
    state.lyricTimers = [];
    qsa(".bubble").forEach((b) => b.remove());
    state.lastLyricIndex = -1;
  }

  function spawnBubble(line) {
    const container = qs(".bubbles");
    if (!container) return;
    const b = document.createElement("span");
    b.className = "bubble";
    b.textContent = line;
    const left = 15 + Math.random() * 62;
    const drift = -20 + Math.random() * 42;
    b.style.left = left + "%";
    b.style.setProperty("--drift", drift + "px");
    container.appendChild(b);
    setTimeout(() => b.remove(), 7200);
  }

  function startLyrics(record) {
    clearLyrics();
    const sync = () => {
      if (!state.playing || !state.nowPlaying || state.nowPlaying.id !== record.id) return;
      const t = trackAudio.currentTime || 0;
      let idx = -1;
      for (let i = 0; i < record.lyrics.length; i++) {
        if (t >= record.lyrics[i][0]) idx = i;
      }
      if (idx >= 0 && idx !== state.lastLyricIndex) {
        state.lastLyricIndex = idx;
        spawnBubble(record.lyrics[idx][1]);
      }
      state.lyricTimers.push(setTimeout(sync, 220));
    };
    sync();

    // Fallback for tracks with inaccurate metadata/timestamps
    const cycle = () => {
      if (!state.playing || !state.nowPlaying || state.nowPlaying.id !== record.id) return;
      const line = record.lyrics[Math.floor(Math.random() * record.lyrics.length)][1];
      spawnBubble(line);
      state.lyricTimers.push(setTimeout(cycle, 5200 + Math.random() * 1300));
    };
    state.lyricTimers.push(setTimeout(cycle, 4800));
  }

  function stageFrame(inner, extraClass = "") {
    return `<main class="stage ${extraClass}"><div class="frame">${inner}</div></main>`;
  }

  function reidSVG() {
    return `
    <div class="reid ${state.reid}" aria-hidden="true">
      <svg viewBox="0 0 330 500">
        <defs>
          <radialGradient id="tie" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stop-color="#ffef74"/>
            <stop offset="25%" stop-color="#ff8b2a"/>
            <stop offset="48%" stop-color="#e84a8a"/>
            <stop offset="70%" stop-color="#4ca3ff"/>
            <stop offset="100%" stop-color="#f4862b"/>
          </radialGradient>
          <linearGradient id="vest" x1="0" x2="1"><stop offset="0" stop-color="#7c4a1f"/><stop offset=".48" stop-color="#b46c31"/><stop offset="1" stop-color="#4e2b14"/></linearGradient>
        </defs>
        <ellipse class="shadow" cx="165" cy="472" rx="116" ry="18"/>
        <g class="reid-body">
          <path d="M88 222 C88 172 122 137 167 137 C216 137 246 176 247 224 L260 420 C218 444 116 444 72 420 Z" fill="#4c2713"/>
          <path class="shirt" d="M103 221 C103 176 127 151 166 150 C205 151 231 179 232 221 L239 416 C206 431 126 431 92 416 Z" stroke="#5d2942" stroke-width="4"/>
          <circle cx="166" cy="279" r="77" fill="url(#tie)" opacity=".96"/>
          <circle cx="166" cy="279" r="55" fill="none" stroke="#612472" stroke-width="13" opacity=".18"/>
          <circle cx="166" cy="279" r="32" fill="none" stroke="#ffea80" stroke-width="10" opacity=".18"/>
          <path class="vest" d="M88 222 C90 179 115 149 145 140 L150 426 C121 426 94 421 72 411 Z" stroke="#301408" stroke-width="5"/>
          <path class="vest" d="M246 222 C243 179 216 149 187 140 L181 426 C211 426 238 421 260 411 Z" stroke="#301408" stroke-width="5"/>
          <path class="bandana" d="M116 153 C135 183 197 184 218 153 C207 201 130 203 116 153 Z"/>
          <path class="chain" d="M166 184 L166 256"/><circle class="chain" cx="166" cy="276" r="24"/><path class="chain" d="M166 252 L166 299 M166 278 L151 294 M166 278 L181 294"/>
        </g>
        <g class="arm arm-l"><path class="skin" d="M94 226 C52 240 37 286 45 332 C52 371 80 394 109 381 C128 372 122 345 105 340 C89 335 83 317 85 300 C89 273 102 260 119 252 Z"/><circle class="skin" cx="102" cy="371" r="20"/></g>
        <g class="arm arm-r"><path class="skin" d="M236 226 C278 239 294 284 286 330 C279 369 252 394 223 381 C204 372 210 345 227 340 C244 335 249 318 246 300 C242 273 229 260 211 252 Z"/><circle class="skin" cx="228" cy="371" r="20"/></g>
        <g class="reid-head">
          <path class="hair" d="M94 99 C94 44 132 24 167 25 C207 26 239 51 238 101 C237 145 207 171 166 171 C124 171 95 143 94 99 Z"/>
          <ellipse class="skin face" cx="166" cy="101" rx="67" ry="73"/>
          <path class="hair2" d="M99 82 C118 38 160 26 197 39 C178 34 151 45 134 59 C161 43 196 48 224 74 C213 39 186 21 152 23 C118 25 96 48 99 82 Z"/>
          <circle class="skin" cx="95" cy="104" r="14"/><circle class="skin" cx="237" cy="104" r="14"/>
          <circle class="glasses" cx="140" cy="103" r="23"/><circle class="glasses" cx="193" cy="103" r="23"/><path class="glasses" d="M163 102 C170 97 177 97 184 102"/>
          <circle class="eye" cx="140" cy="102" r="3"/><circle class="eye" cx="193" cy="102" r="3"/>
          <path class="feature" d="M120 83 C132 76 145 76 155 83 M179 83 C190 76 204 77 214 84"/>
          <path class="feature" d="M168 106 C166 121 160 130 173 134"/>
          <path class="feature" d="M135 140 C151 159 184 160 201 140"/>
        </g>
        <g class="record-prop"><rect x="68" y="288" width="190" height="132" rx="8"/><circle cx="163" cy="354" r="44"/><text x="163" y="357" text-anchor="middle">handmade</text></g>
        <g class="place-prop"><ellipse cx="168" cy="366" rx="82" ry="26"/><circle cx="168" cy="366" r="9"/></g>
      </svg>
    </div>`;
  }

  function catSVG() {
    const purr = state.purr ? `<span class="purr">prrrr ♥</span>` : "";
    return `
    <button class="cat ${state.cat}" id="catBtn" aria-label="Pet the shop cat">
      <svg viewBox="0 0 310 190">
        <defs>
          <linearGradient id="fur" x1="0" x2="1"><stop offset="0" stop-color="#f38b28"/><stop offset=".5" stop-color="#ffb45b"/><stop offset="1" stop-color="#d65f19"/></linearGradient>
        </defs>
        <ellipse class="cat-shadow" cx="154" cy="166" rx="111" ry="14"/>
        <g class="cat-body-g">
          <path class="fur cat-tail" d="M74 104 C22 80 23 21 74 28 C114 34 106 73 81 67 C63 63 58 50 72 45"/>
          <ellipse class="fur" cx="156" cy="111" rx="76" ry="43"/>
          <g class="cat-leg leg-a"><path class="fur" d="M114 139 C103 151 101 163 111 170 L135 170 C125 159 126 150 134 141 Z"/></g>
          <g class="cat-leg leg-b"><path class="fur" d="M159 144 C146 154 143 164 154 171 L180 171 C169 160 172 151 184 143 Z"/></g>
          <g class="cat-leg leg-c"><path class="fur" d="M194 139 C205 151 207 163 197 170 L173 170 C183 159 182 150 174 141 Z"/></g>
          <g class="cat-head">
            <path class="fur" d="M201 57 L214 15 L232 62 Z"/><path class="fur" d="M254 62 L281 25 L283 80 Z"/>
            <ellipse class="fur" cx="241" cy="83" rx="52" ry="42"/>
            <ellipse class="muzzle" cx="254" cy="97" rx="24" ry="15"/>
            <circle class="cat-eye" cx="224" cy="77" r="6"/><circle class="cat-eye" cx="262" cy="77" r="6"/>
            <circle class="cat-pupil" cx="225" cy="79" r="2"/><circle class="cat-pupil" cx="263" cy="79" r="2"/>
            <path fill="#65341d" d="M244 91 L253 87 L258 94 L250 100 Z"/>
            <path class="whisk" d="M251 101 C247 108 239 109 234 104 M252 101 C257 109 266 108 270 102"/>
            <path class="whisk" d="M223 96 L185 89 M223 103 L184 106 M274 95 L303 86 M275 102 L304 105"/>
          </g>
          <path class="cat-bandana" d="M193 91 C213 116 246 119 265 101 L246 143 C231 128 209 121 188 120 Z"/>
          <path class="whisk" opacity=".45" d="M112 91 C130 82 146 81 163 91 M124 121 C144 130 165 129 184 120 M232 56 C224 68 221 76 222 88 M260 57 C266 70 268 80 266 91"/>
        </g>
      </svg>
      ${purr}
    </button>`;
  }

  function turntableHTML() {
    return `
    <div class="turntable ${state.playing ? "is-playing" : ""}" aria-label="record player">
      <svg viewBox="0 0 430 270">
        <defs>
          <linearGradient id="ttWood" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#9a5f2d"/><stop offset=".48" stop-color="#5b2d16"/><stop offset="1" stop-color="#2d140c"/></linearGradient>
          <radialGradient id="recShine" cx="40%" cy="25%" r="75%"><stop offset="0" stop-color="#333"/><stop offset=".35" stop-color="#111"/><stop offset="1" stop-color="#030303"/></radialGradient>
        </defs>
        <rect class="tt-wood" x="38" y="70" width="352" height="170" rx="16"/>
        <path class="tt-top" d="M55 83 L367 83 L387 125 L43 125 Z"/>
        <g class="tt-speaker"><path d="M65 147 H137 M65 166 H137 M65 185 H137 M65 204 H137"/><path d="M293 147 H365 M293 166 H365 M293 185 H365 M293 204 H365"/></g>
        <g><rect x="167" y="162" width="96" height="48" rx="8" fill="#f4c364" stroke="#2d140c" stroke-width="5"/><path d="M182 196 C200 170 224 166 248 196" fill="none" stroke="#2d140c" stroke-width="3"/><path class="vu-needle" d="M215 196 L238 179" fill="none" stroke="#2d140c" stroke-width="4"/></g>
        <g class="tt-record"><ellipse cx="214" cy="112" rx="91" ry="31" fill="url(#recShine)"/><ellipse cx="214" cy="112" rx="56" ry="19" fill="none" stroke="#383838" stroke-width="3"/><ellipse cx="214" cy="112" rx="18" ry="7" fill="#F4862B"/><ellipse cx="214" cy="112" rx="5" ry="2" fill="#1E1033"/></g>
        <g class="tt-needle"><path d="M315 82 C343 86 354 101 342 125 C334 142 313 145 295 136" fill="none" stroke="#d8ba7a" stroke-width="10" stroke-linecap="round"/><circle cx="318" cy="84" r="11" fill="#3b1f12" stroke="#d8ba7a" stroke-width="4"/><rect x="281" y="133" width="28" height="10" rx="3" fill="#1a1412" transform="rotate(12 295 138)"/></g>
      </svg>
      ${state.nowPlaying ? `<button class="tt-btn" id="playPause">${state.playing ? "Ⅱ" : "▶"}</button>` : ""}
    </div>`;
  }

  function exterior() {
    app.innerHTML = stageFrame(`
      <img class="bg" src="/scene/exterior_master.png" alt="Handcrafted Records exterior storefront" />
      <div class="exterior-glow"></div>
      <div class="exterior-depth"></div>
      <div class="exterior-ui">
        <button class="enter-btn" id="enterBtn"><span>♪</span> Step Inside</button>
        <p>a Masters of Scale listening room</p>
      </div>
    `, "stage-exterior");
    qs("#enterBtn").addEventListener("click", enter);
  }

  function door() {
    app.innerHTML = stageFrame(`
      <img class="bg" src="/scene/door_transition.png" alt="Entering the record store" />
      <div class="door-glow"></div>
      <div class="beads">${Array.from({ length: 28 }, () => "<i></i>").join("")}</div>
    `, "stage-door");
  }

  function recordCard(record, index) {
    const active = state.nowPlaying?.id === record.id ? "is-active" : "";
    return `<button class="rec-card ${active}" data-record="${record.id}" style="--i:${index};--accent:${record.sleeveAccent}" aria-label="Play ${escapeHTML(record.title)}">
      <span class="sleeve"></span>
      <span class="rec-title">${escapeHTML(record.shortTitle || record.title)}</span>
      <span class="rec-artist">The Handmades</span>
    </button>`;
  }

  function inside() {
    app.innerHTML = stageFrame(`
      <img class="bg parallax" src="/scene/interior_master.png" alt="Cinematic interior of a warm record shop" />
      <div class="room-light"></div>
      <div class="lava-glow"></div>
      <div class="neon-buzz"></div>
      <div class="dust">${Array.from({ length: 58 }, (_, i) => `<i style="--x:${(i*19)%100};--y:${(i*31)%88};--d:${(i%9)/9}"></i>`).join("")}</div>
      <div class="record-rail">${RECORDS.map(recordCard).join("")}</div>
      <button class="hanging-sign pick" id="pickBtn"><span class="sign-face">Pick One<br>For Me</span></button>
      <button class="hanging-sign search" id="searchBtn"><span class="sign-face">Search<br>The Stacks</span></button>
      ${turntableHTML()}
      ${reidSVG()}
      <div class="counter-mask"></div>
      ${catSVG()}
      <div class="bubbles"></div>
      ${ARTIFACTS.map((a, i) => `<button class="hotspot" style="left:${[78,83,88,82][i]}%;top:${[54,58,54,68][i]}%" data-artifact="${i}" aria-label="${escapeHTML(a.title)}"><span></span></button>`).join("")}
      ${state.welcome && !state.nowPlaying ? `<button class="welcome" id="welcomeBtn">Welcome in. Pull a record off the shelf, or ask me to find one in the stacks.</button>` : ""}
      ${state.nowPlaying ? `<div class="now-playing"><strong>${escapeHTML(state.nowPlaying.title)}</strong><span> · The Handmades · ${state.playing ? "now spinning" : "paused"}</span></div>` : ""}
      ${state.tooltip ? `<aside class="tooltip"><strong>${escapeHTML(state.tooltip.title)}</strong><span>${escapeHTML(state.tooltip.copy || state.tooltip.blurb || "")}</span></aside>` : ""}
      <button class="tour" id="tourBtn">Guided Demo</button>
      <button class="mute" id="muteBtn" aria-label="${state.muted ? "Unmute" : "Mute"}">${state.muted ? "🔇" : "🔊"}</button>
      <div class="depth-foreground"></div>
      ${modalHTML()}
    `, "stage-inside");

    bindInside();
  }

  function modalHTML() {
    if (state.modal === "search") {
      const quick = ["chill","hype","sad","gritty","gospel","funny","night","sincere"];
      return `<div class="modal" id="modal"><section class="card" role="dialog" aria-modal="true">
        <p class="kicker">Search the Stacks</p>
        <h2>What music are you feeling?</h2>
        <input class="search-input" id="searchInput" placeholder="dusty · triumphant · 3am · gospel · gritty..." value="${escapeAttr(state.searchValue)}" />
        <div class="quick">${quick.map(q => `<button data-quick="${q}">${q}</button>`).join("")}</div>
        <button class="primary" id="runSearch">Ask Reid</button>
      </section></div>`;
    }
    if (state.modal === "handed" && state.handed) {
      const tags = state.handed.m || [];
      return `<div class="modal" id="modal"><section class="card" role="dialog" aria-modal="true">
        <div class="idea-sleeve"></div>
        <p class="kicker">Reid found this in the crates</p>
        <h2>${escapeHTML(state.handed.t)}</h2>
        <div class="tags">${tags.slice(0, 6).map(t => `<span>${escapeHTML(t)}</span>`).join("")}</div>
        <p class="note">an unmade record · one of ${IDEAS.length} in the stacks</p>
        <button class="secondary" id="closeModal">put it back</button>
      </section></div>`;
    }
    return "";
  }

  function bindInside() {
    qsa(".rec-card").forEach((btn) => {
      const rec = RECORDS.find((r) => r.id === btn.dataset.record);
      btn.addEventListener("click", () => playRecordSequence(rec));
      btn.addEventListener("mouseenter", () => { state.tooltip = { title: rec.title, blurb: rec.blurb }; inside(); });
      btn.addEventListener("mouseleave", () => { state.tooltip = null; inside(); });
      btn.addEventListener("focus", () => { state.tooltip = { title: rec.title, blurb: rec.blurb }; inside(); });
      btn.addEventListener("blur", () => { state.tooltip = null; inside(); });
    });

    qs("#pickBtn")?.addEventListener("click", pickOne);
    qs("#searchBtn")?.addEventListener("click", () => { state.modal = "search"; state.handed = null; inside(); setTimeout(() => qs("#searchInput")?.focus(), 30); });
    qs("#playPause")?.addEventListener("click", togglePlay);
    qs("#catBtn")?.addEventListener("click", petCat);
    qs("#welcomeBtn")?.addEventListener("click", () => { state.welcome = false; inside(); });
    qs("#muteBtn")?.addEventListener("click", () => { state.muted = !state.muted; setAudioMuted(); inside(); });
    qs("#tourBtn")?.addEventListener("click", guidedDemo);

    qsa(".hotspot").forEach((btn) => {
      const artifact = ARTIFACTS[Number(btn.dataset.artifact)];
      btn.addEventListener("mouseenter", () => { state.tooltip = artifact; inside(); });
      btn.addEventListener("mouseleave", () => { state.tooltip = null; inside(); });
      btn.addEventListener("click", () => { state.tooltip = artifact; inside(); });
    });

    const modal = qs("#modal");
    modal?.addEventListener("mousedown", (e) => {
      if (e.target.id === "modal") closeModal();
    });
    qs("#closeModal")?.addEventListener("click", closeModal);
    qs("#runSearch")?.addEventListener("click", runSearch);
    qs("#searchInput")?.addEventListener("input", (e) => state.searchValue = e.target.value);
    qs("#searchInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") runSearch();
      if (e.key === "Escape") closeModal();
    });
    qsa("[data-quick]").forEach((b) => {
      b.addEventListener("click", () => {
        state.searchValue = b.dataset.quick;
        inside();
        setTimeout(() => qs("#searchInput")?.focus(), 30);
      });
    });
  }

  async function enter() {
    if (state.busy) return;
    state.busy = true;
    await unlockAudio();
    state.phase = "door";
    door();
    await sleep(1700);
    state.phase = "inside";
    state.busy = false;
    inside();
    startAmbience();
    setTimeout(() => {
      if (state.phase === "inside") {
        state.welcome = false;
        inside();
      }
    }, 9000);
  }

  async function setReid(mode, delay=0) {
    state.reid = mode;
    if (state.phase === "inside") inside();
    if (delay) await sleep(delay);
  }

  async function playRecordSequence(record) {
    if (!record || state.busy) return;
    if (state.nowPlaying?.id === record.id) return togglePlay();

    state.busy = true;
    state.modal = null;
    state.handed = null;
    state.tooltip = null;
    state.welcome = false;
    state.cat = "trot";
    await setReid("walk-shelf", 520);
    await setReid("reach", 820);
    await setReid("walk-machine", 550);
    await setReid("place", 800);

    try {
      trackAudio.pause();
      trackAudio.src = record.file;
      trackAudio.currentTime = 0;
      trackAudio.volume = 0.96;
      setAudioMuted();
      await trackAudio.play();
      state.nowPlaying = record;
      state.playing = true;
      state.cat = "sleep";
      ambienceAudio.volume = 0.045;
      startLyrics(record);
      await setReid("groove", 0);
    } catch (err) {
      state.nowPlaying = record;
      state.playing = false;
      await setReid("idle", 0);
    }
    state.busy = false;
    inside();
  }

  async function togglePlay() {
    if (!state.nowPlaying) return;
    if (state.playing) {
      trackAudio.pause();
      state.playing = false;
      state.reid = "idle";
      state.cat = "trot";
      ambienceAudio.volume = 0.16;
      clearLyrics();
      inside();
      return;
    }
    try {
      await trackAudio.play();
      state.playing = true;
      state.reid = "groove";
      state.cat = "sleep";
      ambienceAudio.volume = 0.045;
      startLyrics(state.nowPlaying);
      inside();
    } catch {}
  }

  trackAudio.addEventListener("ended", () => {
    state.playing = false;
    state.reid = "idle";
    state.cat = "trot";
    ambienceAudio.volume = 0.16;
    clearLyrics();
    inside();
  });

  async function pickOne() {
    if (state.busy) return;
    state.busy = true;
    state.modal = null;
    state.tooltip = null;
    state.welcome = false;
    await setReid("reach", 720);
    state.handed = IDEAS[Math.floor(Math.random() * IDEAS.length)];
    state.modal = "handed";
    await setReid("handoff", 0);
    state.busy = false;
    inside();
  }

  function scoreIdea(idea, query) {
    const q = query.trim().toLowerCase();
    if (!q) return Math.random() * 0.01;
    const words = q.split(/\s+/).filter(Boolean);
    const moodHits = MOODS.filter((m) => q.includes(m));
    const text = (idea.t || "").toLowerCase();
    let score = 0;
    for (const mood of moodHits) if ((idea.m || []).includes(mood)) score += 3.2;
    for (const word of words) {
      if (word.length < 2) continue;
      if (text.includes(word)) score += word.length > 4 ? 2.2 : 1.1;
    }
    return score + Math.random() * 0.35;
  }

  async function runSearch() {
    const query = state.searchValue || "";
    const ranked = IDEAS.map((idea) => ({ idea, score: scoreIdea(idea, query) }))
      .filter((x) => x.score > 0.45)
      .sort((a,b) => b.score - a.score);
    state.modal = null;
    state.handed = ranked[0]?.idea || IDEAS[Math.floor(Math.random() * IDEAS.length)];
    state.busy = true;
    await setReid("reach", 640);
    state.modal = "handed";
    await setReid("handoff", 0);
    state.busy = false;
    inside();
  }

  function closeModal() {
    state.modal = null;
    state.handed = null;
    state.reid = state.playing ? "groove" : "idle";
    inside();
  }

  function petCat() {
    if (state.playing) return;
    state.cat = "sit";
    state.purr = true;
    inside();
    setTimeout(() => { state.purr = false; inside(); }, 2000);
    setTimeout(() => { if (!state.playing) { state.cat = "trot"; inside(); } }, 4400);
  }

  async function guidedDemo() {
    if (state.busy) return;
    state.tooltip = { title: "Guided Demo", copy: "A quick tour: we will play a record, show the crates, and surface one founder artifact." };
    inside();
    await sleep(1500);
    await playRecordSequence(RECORDS[0]);
    await sleep(3200);
    await pickOne();
    await sleep(2400);
    closeModal();
    state.tooltip = ARTIFACTS[0];
    inside();
    setTimeout(() => { state.tooltip = null; inside(); }, 5000);
  }

  function escapeHTML(str="") {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[m]));
  }
  function escapeAttr(str="") { return escapeHTML(str).replace(/"/g, "&quot;"); }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      state.modal = null; state.handed = null; state.tooltip = null; state.welcome = false;
      state.reid = state.playing ? "groove" : "idle";
      if (state.phase === "inside") inside();
    }
  });

  window.addEventListener("mousemove", (e) => {
    if (state.phase !== "inside") return;
    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;
    state.mx = x; state.my = y;
    const frame = qs(".frame");
    frame?.style.setProperty("--mx", x.toFixed(3));
    frame?.style.setProperty("--my", y.toFixed(3));
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.playing) {
      trackAudio.pause();
    }
  });

  preload().then(exterior);
})();

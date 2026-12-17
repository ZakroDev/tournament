/* =================================================================
   New Year Poker Championship · page logic (no backend needed)
   Reads all tournament data from js/config.js (window.TOURNAMENT).
   ================================================================= */
(function () {
  "use strict";

  const T = window.TOURNAMENT;
  if (!T) {
    console.error("js/config.js is missing or failed to load.");
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const num = (n) => Number(n).toLocaleString("en-US");
  const money = (n) => (T.currencyAfter ? `${num(n)} ${T.currency}` : T.currency + num(n));
  const prizePool = T.prizePool != null ? T.prizePool : T.buyIn * T.maxPlayers;
  const singleTable = T.maxPlayers <= 10;
  const ordinal = (n) => {
    const s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
  // "the winner" / "1st and 2nd place" / "1st, 2nd and 3rd place" / "the top 9"
  const placesText = (n) => {
    if (n === 1) return "the winner only";
    if (n <= 3) {
      const p = Array.from({ length: n }, (_, i) => ordinal(i + 1));
      return `${p.slice(0, -1).join(", ")} and ${p[n - 1]} place`;
    }
    return `the top ${n}`;
  };
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const levels = T.blinds.filter(Array.isArray);
  const lastLevel = levels.length;

  /* Fill {placeholders} in config text with formatted values. */
  const tokens = {
    buyIn: money(T.buyIn),
    prizePool: money(prizePool),
    startingStack: num(T.startingStack),
    levelMinutes: T.levelMinutes,
    minAge: T.minAge,
    reEntry: (T.reEntry || "").replace(/\.$/, ""),
    registrationNote: T.registrationNote,
    game: T.game,
    doorsOpen: T.doorsOpen,
    estimatedHours: T.estimatedHours,
    lateRegLevel: T.lateRegLevel,
  };
  const fill = (str) => esc(str).replace(/\{(\w+)\}/g, (m, k) => (k in tokens ? esc(tokens[k]) : m));

  /* ---------------------------------------------------------------
     Start date. The wall-clock date/time is shown exactly as written
     in the config (venue time); the countdown uses the real instant.
     --------------------------------------------------------------- */
  const startMs = T.start ? Date.parse(T.start) : NaN;
  const hasDate = !Number.isNaN(startMs);
  let dateLabel = "Date to be announced";
  let timeLabel = "";
  if (hasDate) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(T.start);
    if (m) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      dateLabel = d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
      timeLabel = `${m[4]}:${m[5]}`;
    }
  }

  /* ---------- simple text bindings ---------- */
  $$("[data-bind]").forEach((el) => {
    const v = T[el.dataset.bind];
    if (v != null) el.textContent = v;
  });
  document.title = `${T.name} ${T.edition}`;
  const ageBadge = $("#age-badge");
  if (ageBadge) ageBadge.textContent = `${T.minAge}+`;

  /* ---------- hero ---------- */
  $("#hero-when").innerHTML = hasDate
    ? `<span>${esc(dateLabel)}</span><span>Start ${esc(timeLabel)}</span><span>${esc(T.venue)}</span>`
    : `${T.dateNote ? `<span>${esc(T.dateNote)}</span>` : ""}<span>${esc(dateLabel)}</span><span>${esc(T.venue)}</span>`;

  /* ---------- countdown ---------- */
  const cd = $("#countdown");
  const cdNums = {};
  $$(".cd-num", cd).forEach((el) => (cdNums[el.dataset.unit] = el));
  let cdTimer = null;

  function showCountdownMessage(text) {
    cd.outerHTML = `<p class="countdown-msg" id="countdown">${esc(text)}</p>`;
    if (cdTimer) clearInterval(cdTimer);
  }
  function tick() {
    const diff = startMs - Date.now();
    if (diff <= 0) {
      showCountdownMessage("Shuffle up and deal: the tournament is underway. Good luck at the tables!");
      return;
    }
    const s = Math.floor(diff / 1000);
    const parts = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    for (const k in parts) {
      const v = String(parts[k]).padStart(2, "0");
      if (cdNums[k].textContent !== v) cdNums[k].textContent = v;
    }
  }
  if (hasDate) {
    tick();
    cdTimer = setInterval(tick, 1000);
  } else {
    showCountdownMessage("The exact date will be announced soon. Check back here for the countdown.");
  }

  /* ---------- add to calendar (.ics file, generated in the browser) ---------- */
  const calBtn = $("#add-cal");
  if (!hasDate) calBtn.hidden = true;
  calBtn.addEventListener("click", () => {
    const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
    const location = [T.venue, T.address].filter(Boolean).join(", ");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Poker Tournament//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${startMs}-poker-tournament@local`,
      `DTSTAMP:${icsDate(Date.now())}`,
      `DTSTART:${icsDate(startMs)}`,
      `DTEND:${icsDate(startMs + (T.estimatedHours || 8) * 3600 * 1000)}`,
      `SUMMARY:${icsText(`${T.name} ${T.edition}`)}`,
      `LOCATION:${icsText(location)}`,
      `DESCRIPTION:${icsText(`${T.game}. Buy-in ${money(T.buyIn)}. Starting stack ${num(T.startingStack)}. Doors open ${T.doorsOpen}.`)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsText(`${T.name} starts in 2 hours`)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "new-year-poker-championship.ics";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 0);
  });

  /* ---------- details grid ---------- */
  const firstBlinds = levels[0];
  const details = [
    { icon: "♠", k: "Date", v: hasDate ? dateLabel : "To be announced", sub: hasDate ? `Doors open ${T.doorsOpen}` : T.dateNote || "" },
    { icon: "♥", red: true, k: "Start time", v: timeLabel || "To be announced", sub: hasDate ? "Shuffle up and deal" : "Announced with the date" },
    { icon: "♣", k: "Venue", v: T.venue, sub: T.address },
    { icon: "♦", red: true, k: "Game", v: T.game, sub: singleTable ? "Single-table tournament" : "Multi-table tournament" },
    { icon: "♠", k: "Buy-in", v: money(T.buyIn), sub: "Per player", feature: true },
    { icon: "♥", red: true, k: "Prize pool", v: money(prizePool), sub: `Paid to ${placesText(T.payouts.length)}`, feature: true },
    { icon: "♣", k: "Starting stack", v: `${num(T.startingStack)} chips`, sub: `${Math.round(T.startingStack / firstBlinds[1])} big blinds at Level 1` },
    { icon: "♦", red: true, k: "Blind levels", v: `${T.levelMinutes} minutes`, sub: `Starting at ${num(firstBlinds[0])} / ${num(firstBlinds[1])}` },
    { icon: "♠", k: "Late registration", v: `Until end of Level ${T.lateRegLevel}`, sub: `About ${Math.round((T.lateRegLevel * T.levelMinutes) / 60 * 10) / 10} hours after the start` },
    { icon: "♥", red: true, k: "Re-entry", v: T.reEntry },
    { icon: "♣", k: "Players", v: `${num(T.maxPlayers)} players`, sub: singleTable ? "One table" : "" },
    { icon: "♦", red: true, k: "Age limit", v: `${T.minAge}+ only`, sub: "Valid photo ID required" },
  ];
  $("#info-grid").innerHTML = details
    .map(
      (d) => `
      <div class="info${d.feature ? " feature" : ""}">
        <span class="info-icon${d.red ? " red" : ""}" aria-hidden="true">${d.icon}</span>
        <div>
          <div class="info-k">${esc(d.k)}</div>
          <div class="info-v">${esc(d.v)}</div>
          ${d.sub ? `<div class="info-sub">${esc(d.sub)}</div>` : ""}
        </div>
      </div>`
    )
    .join("");

  /* ---------- blind structure ---------- */
  const clock = (mins) => `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
  $("#structure-lead").textContent =
    `${num(T.startingStack)} starting chips, ${T.levelMinutes}-minute levels and a big blind ante from the first hand.`;
  {
    let elapsed = 0;
    let lvl = 0;
    const rows = T.blinds.map((row) => {
      if (Array.isArray(row)) {
        lvl += 1;
        const html = `<tr>
          <td class="lvl"><span class="lvl-num">${lvl}</span></td>
          <td>${num(row[0])}</td><td>${num(row[1])}</td><td>${num(row[2])}</td>
          <td class="time">${clock(elapsed)}</td></tr>`;
        elapsed += T.levelMinutes;
        return html;
      }
      const note = lvl === T.lateRegLevel ? "<small>Late registration closes</small>" : "";
      const html = `<tr class="break"><td colspan="5">${row.break}-minute break ${note}</td></tr>`;
      elapsed += row.break;
      return html;
    });
    $("#blinds-body").innerHTML = rows.join("");
  }

  /* ---------- prizes ---------- */
  const prize = (pct) => Math.round((prizePool * pct) / 100);
  $("#prizes-lead").textContent = T.prizePool != null
    ? `A ${money(prizePool)} prize pool, paid to ${placesText(T.payouts.length)}.`
    : `Every buy-in goes into the prize pool: ${num(T.maxPlayers)} players × ${money(T.buyIn)} = ${money(prizePool)}, paid to ${placesText(T.payouts.length)}.`;
  $("#prizes-fine").textContent = T.payouts.length === 2
    ? "Win the tournament and take the biggest share. Finish second and you still go home with a prize."
    : "Prizes are paid by finishing position.";
  const podiumEl = $("#podium");
  podiumEl.classList.toggle("podium-2", T.payouts.length === 2);
  podiumEl.classList.toggle("podium-1", T.payouts.length === 1);
  podiumEl.innerHTML = T.payouts
    .slice(0, 3)
    .map(
      (pct, i) => `
      <div class="place place-${i + 1}">
        <div class="place-rank">${ordinal(i + 1)}</div>
        <div class="place-label">${i === 0 ? "Champion" : ordinal(i + 1) + " place"}</div>
        <div class="place-amount">${money(prize(pct))}</div>
        <div class="place-pct">${pct}% of the prize pool</div>
      </div>`
    )
    .join("");
  const payoutList = $("#payout-list");
  payoutList.innerHTML = T.payouts
    .slice(3)
    .map(
      (pct, i) => `<li><span class="pos">${ordinal(i + 4)}</span><span><span class="amt">${money(prize(pct))}</span><span class="pct">${pct}%</span></span></li>`
    )
    .join("");
  payoutList.hidden = T.payouts.length <= 3;

  /* ---------- FAQ ---------- */
  $("#faq-list").innerHTML = (T.faq || [])
    .map((f) => `<details><summary>${fill(f.q)}</summary><div class="answer">${fill(f.a)}</div></details>`)
    .join("");

  /* =================================================================
     PLAYING CARDS
     ================================================================= */
  const SUIT = { s: "♠", h: "♥", d: "♦", c: "♣" };
  const SUIT_NAME = { s: "spades", h: "hearts", d: "diamonds", c: "clubs" };
  const RANK_NAME = { A: "Ace", K: "King", Q: "Queen", J: "Jack", T: "10" };

  function cardHTML(code, cls = "") {
    if (code === "back") return `<div class="card back ${cls}" role="img" aria-label="Face-down card"></div>`;
    const r = code[0] === "T" ? "10" : code[0];
    const s = code[1];
    const red = s === "h" || s === "d";
    const label = `${RANK_NAME[code[0]] || r} of ${SUIT_NAME[s]}`;
    return `<div class="card ${red ? "red" : ""} ${cls}" role="img" aria-label="${label}">
      <span class="corner"><span>${r}</span><span class="s">${SUIT[s]}</span></span>
      <span class="pip">${SUIT[s]}</span>
      <span class="corner br"><span>${r}</span><span class="s">${SUIT[s]}</span></span>
    </div>`;
  }
  const pretty = (code) => (code[0] === "T" ? "10" : code[0]) + SUIT[code[1]];

  /* hero fan: a royal flush in hearts */
  const fan = ["Th", "Jh", "Qh", "Kh", "Ah"];
  $("#hero-fan").innerHTML = fan.map((c) => cardHTML(c)).join("");
  $$("#hero-fan .card").forEach((el, i) => {
    el.style.setProperty("--r", `${(i - 2) * 13}deg`);
    el.style.setProperty("--y", `${Math.abs(i - 2) * 6}px`);
    el.style.setProperty("--d", `${0.15 + i * 0.09}s`);
    el.style.zIndex = i;
  });

  /* =================================================================
     HAND WALKTHROUGH (Rules & game flow)
     ================================================================= */
  const SEATS = [
    { name: "You", x: 50, y: 92, you: true },
    { name: "Anna", x: 10, y: 70, marker: "D" },
    { name: "Ben", x: 10, y: 27, marker: "SB" },
    { name: "Chloe", x: 50, y: 7, marker: "BB" },
    { name: "Dan", x: 90, y: 27 },
    { name: "Eva", x: 90, y: 70 },
  ];
  const START = 20000;
  const YOU_CARDS = ["As", "Ks"];
  const CHLOE_CARDS = ["Kc", "Jc"];
  const BOARD = ["Kh", "7c", "2d", "9s", "4h"];
  const FOLD = { folded: true, cards: null };

  /* Build seat states: everyone starts with 20,000 chips, then apply changes. */
  function seats(mods = {}, dealt = false) {
    return SEATS.map((s, i) => {
      const base = { stack: START, bet: 0, cards: dealt ? (s.you ? YOU_CARDS : "hidden") : null, tag: "", tagCls: "", folded: false, win: false };
      return Object.assign(base, mods[i] || {});
    });
  }

  const STEPS = [
    {
      title: "Take your seats",
      body: `<p>Six players sit around the table, each with <b>20,000 chips</b>.</p>
             <p>The white <b>D</b> disc is the <b>dealer button</b>. Its owner acts last after the flop, and it moves one seat to the left after every hand. The next two players post the <b>small blind (SB)</b> and the <b>big blind (BB)</b>.</p>`,
      seats: seats(),
      board: 0,
      pot: 0,
    },
    {
      title: "Post the blinds",
      body: `<p>Before any cards are dealt, Ben posts the <b>small blind</b> of 100 and Chloe posts the <b>big blind</b> of 200.</p>
             <p>In this tournament the big blind also pays a <b>big blind ante</b> of 200 for the whole table, which goes straight into the pot. These forced bets mean there's always something to win.</p>`,
      seats: seats({ 2: { stack: 19900, bet: 100, tag: "Small blind" }, 3: { stack: 19600, bet: 200, tag: "BB + ante" } }),
      board: 0,
      pot: 200,
    },
    {
      title: "Deal the hole cards",
      body: `<p>Starting with the small blind, the dealer gives every player <b>two cards face down</b>. These are your <b>hole cards</b>, and only you can see them.</p>
             <p>You've been dealt <b>A♠ K♠</b>, one of the best starting hands in poker.</p>`,
      seats: seats({ 2: { stack: 19900, bet: 100 }, 3: { stack: 19600, bet: 200 } }, true),
      board: 0,
      pot: 200,
    },
    {
      title: "Pre-flop betting",
      body: `<p>The first betting round starts with the player to the <b>left of the big blind</b> and moves clockwise. Each player can <b>fold</b>, <b>call</b> 200 to match the big blind, or <b>raise</b>.</p>`,
      log: ["Dan acts first and folds", "Eva folds", "You raise to 500", "Anna (button) folds", "Ben folds: his 100 stays in the pot", "Chloe calls 300 more to match your 500"],
      seats: seats(
        {
          0: { stack: 19500, bet: 500, tag: "Raise" },
          1: { ...FOLD, tag: "Fold", tagCls: "fold" },
          2: { ...FOLD, stack: 19900, bet: 100, tag: "Fold", tagCls: "fold" },
          3: { stack: 19300, bet: 500, tag: "Call" },
          4: { ...FOLD, tag: "Fold", tagCls: "fold" },
          5: { ...FOLD, tag: "Fold", tagCls: "fold" },
        },
        true
      ),
      board: 0,
      pot: 200,
    },
    {
      title: "The flop",
      body: `<p>All bets are swept into the pot (now 1,300), and the dealer turns <b>three community cards</b> face up. This is the <b>flop</b>. Everyone still in the hand shares these cards.</p>
             <p>From now on, betting starts with the first player still in the hand to the <b>left of the button</b>. With the K♥ on the board, you have a <b>pair of kings</b>.</p>`,
      log: ["Chloe checks", "You bet 600", "Chloe calls 600"],
      seats: seats(
        { 0: { stack: 18900, bet: 600, tag: "Bet" }, 1: FOLD, 2: { ...FOLD, stack: 19900 }, 3: { stack: 18700, bet: 600, tag: "Check, call" }, 4: FOLD, 5: FOLD },
        true
      ),
      board: 3,
      pot: 1300,
    },
    {
      title: "The turn",
      body: `<p>The pot grows to 2,500 and a <b>fourth community card</b>, the <b>turn</b>, is dealt. Then comes another betting round.</p>
             <p>This time both players <b>check</b>: they stay in the hand without betting.</p>`,
      log: ["Chloe checks", "You check"],
      seats: seats(
        { 0: { stack: 18900, tag: "Check" }, 1: FOLD, 2: { ...FOLD, stack: 19900 }, 3: { stack: 18700, tag: "Check" }, 4: FOLD, 5: FOLD },
        true
      ),
      board: 4,
      pot: 2500,
    },
    {
      title: "The river",
      body: `<p>The <b>fifth and final community card</b>, the <b>river</b>, is dealt, followed by the last betting round.</p>
             <p>Chloe bets 1,200. You think your hand is still best, so you call.</p>`,
      log: ["Chloe bets 1,200", "You call 1,200"],
      seats: seats(
        { 0: { stack: 17700, bet: 1200, tag: "Call" }, 1: FOLD, 2: { ...FOLD, stack: 19900 }, 3: { stack: 17500, bet: 1200, tag: "Bet" }, 4: FOLD, 5: FOLD },
        true
      ),
      board: 5,
      pot: 2500,
    },
    {
      title: "Showdown",
      body: `<p>The players still in the hand turn their cards over. Each makes the <b>best five-card hand</b> from their two hole cards plus the five on the board.</p>
             <p>You both have a <b>pair of kings</b>, so the next-highest card, the <b>kicker</b>, decides it. Your ace beats Chloe's jack. <b>You win the 4,900 pot!</b></p>
             <p>Then the button moves one seat to the left and the next hand begins.</p>`,
      log: ["Chloe shows K♣ J♣: pair of kings, jack kicker", "You show A♠ K♠: pair of kings, ace kicker", "You win 4,900"],
      seats: seats(
        {
          0: { stack: 22600, tag: "Winner", tagCls: "win", win: true },
          1: FOLD,
          2: { ...FOLD, stack: 19900 },
          3: { stack: 17500, cards: CHLOE_CARDS, tag: "Shows" },
          4: FOLD,
          5: FOLD,
        },
        true
      ),
      board: 5,
      pot: 4900,
      winner: true,
      highlight: ["As", "Ks", "Kh", "9s", "7c"],
    },
  ];

  const tableEl = $("#poker-table");
  const boardEl = $("#board");
  const potEl = $("#pot");
  const seatEls = [];
  const betEls = [];

  SEATS.forEach((s, i) => {
    const seat = document.createElement("div");
    seat.className = `seat${s.you ? " you" : ""}${s.x > 50 ? " marker-left" : ""}`;
    seat.style.left = s.x + "%";
    seat.style.top = s.y + "%";
    seat.innerHTML = `
      <div class="seat-cards"></div>
      <div class="seat-plate">
        <span class="seat-name">${esc(s.name)}</span>
        <span class="seat-stack"></span>
        ${s.marker ? `<span class="marker${s.marker === "D" ? "" : " blind"}" title="${s.marker === "D" ? "Dealer button" : s.marker === "SB" ? "Small blind" : "Big blind"}">${s.marker}</span>` : ""}
        <span class="seat-tag"></span>
      </div>`;
    tableEl.appendChild(seat);
    seatEls.push(seat);

    // Bets sit between the seat and the middle of the table.
    const bet = document.createElement("div");
    bet.className = "bet hidden";
    const k = 0.44;
    bet.style.left = s.x + (50 - s.x) * k + "%";
    bet.style.top = s.y + (50 - s.y) * k + "%";
    tableEl.appendChild(bet);
    betEls.push(bet);
  });

  let current = 0;
  let prevKeys = new Set();
  let firstRender = true;

  const dotsEl = $("#walk-dots");
  dotsEl.innerHTML = STEPS.map((s, i) => `<button class="walk-dot" type="button" aria-label="Step ${i + 1}: ${esc(s.title)}"></button>`).join("");
  const dotEls = $$(".walk-dot", dotsEl);

  function renderWalk(i) {
    const step = STEPS[i];
    const hl = step.highlight ? new Set(step.highlight) : null;
    const keys = new Set();

    // Animate only cards that weren't on the table in the previous step.
    const card = (slotKey, code, extra = "", useHl = true) => {
      const key = slotKey + ":" + code;
      keys.add(key);
      let cls = extra;
      if (!firstRender && !prevKeys.has(key) && !reducedMotion) {
        cls += prevKeys.has(slotKey + ":back") ? " flip" : " deal";
      }
      if (hl && useHl && code !== "back") cls += hl.has(code) ? " hl" : " dim";
      return cardHTML(code, cls);
    };

    // board
    boardEl.innerHTML = [0, 1, 2, 3, 4]
      .map((k) => (k < step.board ? card("b" + k, BOARD[k]) : `<div class="slot" aria-hidden="true"></div>`))
      .join("");

    // pot
    potEl.classList.toggle("empty", !step.pot);
    potEl.classList.toggle("win", !!step.winner);
    potEl.innerHTML = step.winner
      ? `You win ${num(step.pot)}`
      : `<span class="mini-chip" aria-hidden="true"></span>Pot ${num(step.pot)}`;

    // seats
    step.seats.forEach((st, idx) => {
      const el = seatEls[idx];
      el.classList.toggle("folded", st.folded);
      el.classList.toggle("win", st.win);
      $(".seat-stack", el).textContent = num(st.stack);
      const tag = $(".seat-tag", el);
      tag.textContent = st.tag;
      tag.className = "seat-tag" + (st.tagCls ? " " + st.tagCls : "");

      let cardsHTML = "";
      if (st.cards === "hidden") cardsHTML = card(`s${idx}c0`, "back", "sm") + card(`s${idx}c1`, "back", "sm");
      else if (Array.isArray(st.cards)) {
        // At showdown only your cards and the board get highlighted/dimmed.
        cardsHTML = st.cards.map((c, n) => card(`s${idx}c${n}`, c, "sm", !!SEATS[idx].you)).join("");
      }
      $(".seat-cards", el).innerHTML = cardsHTML;

      const bet = betEls[idx];
      bet.classList.toggle("hidden", !st.bet);
      bet.innerHTML = st.bet ? `<span class="mini-chip" aria-hidden="true"></span>${num(st.bet)}` : "";
    });

    // text panel
    $("#walk-count").textContent = `Step ${i + 1} of ${STEPS.length}`;
    $("#walk-title").textContent = step.title;
    $("#walk-body").innerHTML = step.body;
    $("#walk-log").innerHTML = (step.log || [])
      .map((l) => `<li class="${/^You\b/.test(l) ? "you" : ""}">${esc(l)}</li>`)
      .join("");

    dotEls.forEach((d, n) => (n === i ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")));
    $("#walk-prev").disabled = i === 0;
    const next = $("#walk-next");
    next.innerHTML = i === STEPS.length - 1 ? "Play again &#8635;" : "Next &rarr;";

    prevKeys = keys;
    firstRender = false;
  }

  function go(i) {
    current = (i + STEPS.length) % STEPS.length;
    if (current === 0) prevKeys = new Set();
    renderWalk(current);
  }

  $("#walk-prev").addEventListener("click", () => go(current - 1));
  $("#walk-next").addEventListener("click", () => go(current + 1));
  dotEls.forEach((d, n) => d.addEventListener("click", () => go(n)));
  renderWalk(0);

  /* =================================================================
     TOURNAMENT FORMAT tab
     ================================================================= */
  const breaksAfter = [];
  {
    let lvl = 0;
    T.blinds.forEach((r) => (Array.isArray(r) ? (lvl += 1) : breaksAfter.push({ after: lvl, mins: r.break })));
  }
  const breakText = breaksAfter.length
    ? `There's a <b>${breaksAfter[0].mins}-minute break</b> after Level ${breaksAfter.map((b) => b.after).join(" and Level ")}.`
    : "";

  const FORMAT = [
    {
      h: "Everyone starts equal",
      p: `Every player pays the same <b>${money(T.buyIn)}</b> buy-in and gets the same <b>${num(T.startingStack)}</b> tournament chips. Chips only count inside the tournament and can't be cashed out.`,
    },
    {
      h: "The blinds keep rising",
      p: `Every <b>${T.levelMinutes} minutes</b> the blinds go up to the next level. This keeps the game moving: if you don't win chips, your stack gets smaller compared to the blinds. ${breakText}`,
    },
    {
      h: "Late registration & re-entry",
      p: `You can still join until the <b>end of Level ${T.lateRegLevel}</b>. ${esc(T.reEntry)}.`,
    },
    {
      h: "Bust out and you're out",
      p: `Lose all your chips and you're eliminated. If you go all-in and win, you stay alive, so a short stack can still come back.`,
    },
    singleTable
      ? {
          h: "One table, down to heads-up",
          p: `All <b>${num(T.maxPlayers)} players</b> sit at a single table. Every time someone is knocked out the table gets shorter, until the last two players go <b>heads-up</b> (one against one) for the title.`,
        }
      : {
          h: "Tables are balanced",
          p: `As players are knocked out, the tournament director moves players between tables to keep them even and closes tables, until the best nine meet at the <b>final table</b>.`,
        },
    {
      h: "Prizes by finishing position",
      p: `Prizes go to <b>${placesText(T.payouts.length)}</b> (${T.payouts.map((p, i) => `${ordinal(i + 1)}: ${money(Math.round((prizePool * p) / 100))}`).join(", ")}). You're paid by <b>where you finish</b>, not by how many chips you have. The last player with chips is the champion.`,
    },
  ];
  $("#format-steps").innerHTML = FORMAT.map((f) => `<li><h4>${esc(f.h)}</h4><p>${f.p}</p></li>`).join("");

  /* blind pressure widget */
  const range = $("#p-range");
  range.max = lastLevel;
  const levelStartMinutes = [];
  {
    let t = 0;
    T.blinds.forEach((r) => {
      if (Array.isArray(r)) {
        levelStartMinutes.push(t);
        t += T.levelMinutes;
      } else t += r.break;
    });
  }
  function renderPressure() {
    const lv = +range.value;
    const [sb, bb, ante] = levels[lv - 1];
    const bbs = T.startingStack / bb;
    const orbit = sb + bb + ante;
    const pct = (orbit / T.startingStack) * 100;
    const t = levelStartMinutes[lv - 1];
    $("#p-level").textContent = `Level ${lv}`;
    $("#p-blinds").textContent = `${num(sb)} / ${num(bb)}`;
    $("#p-ante").textContent = num(ante);
    $("#p-time").textContent = t === 0 ? "First hand" : `${Math.floor(t / 60)}h ${String(t % 60).padStart(2, "0")}m in`;
    const fillEl = $("#p-fill");
    fillEl.style.width = Math.max(2, Math.min(100, bbs)) + "%";
    fillEl.classList.toggle("warn", bbs < 40 && bbs >= 15);
    fillEl.classList.toggle("danger", bbs < 15);
    const bbsText = bbs >= 10 ? Math.round(bbs) : Math.round(bbs * 10) / 10;
    let advice;
    if (bbs >= 40) advice = "Plenty of room to play patiently and wait for good spots.";
    else if (bbs >= 15) advice = "The pressure is on: you need to start winning pots.";
    else advice = "Danger zone: a stack this short usually has to go all-in to survive.";
    $("#p-note").innerHTML =
      `A ${num(T.startingStack)} starting stack is <b>${bbsText} big blinds</b> at this level. One trip around a full table costs <b>${num(orbit)}</b> in blinds and antes, which is <b>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%</b> of it. ${advice}`;
  }
  range.addEventListener("input", renderPressure);
  renderPressure();

  /* =================================================================
     TABS
     ================================================================= */
  const tabs = $$(".tab");
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const n = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        selectTab(tabs[n], true);
      }
    });
  });

  /* =================================================================
     NAVIGATION
     ================================================================= */
  const nav = $("#nav");
  const toggle = $("#nav-toggle");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  $$(".nav-links a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    })
  );
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ("IntersectionObserver" in window) {
    const links = new Map($$(".nav-links a").map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            links.forEach((a) => a.classList.remove("active"));
            const a = links.get(e.target.id);
            if (a) a.classList.add("active");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    links.forEach((_, id) => {
      const sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  }

  /* =================================================================
     SNOW (hero only, skipped for reduced motion)
     ================================================================= */
  const canvas = $("#snow");
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext("2d");
    const hero = canvas.parentElement;
    let w = 0, h = 0, flakes = [], running = true, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(120, (w * h) / 11000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.2 + 0.6,
        s: Math.random() * 0.6 + 0.25,
        drift: Math.random() * 0.6 - 0.3,
        phase: Math.random() * Math.PI * 2,
        a: Math.random() * 0.5 + 0.35,
      }));
    }
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s;
        f.x += f.drift + Math.sin(t / 1600 + f.phase) * 0.25;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        if (f.x > w + 5) f.x = -5;
        if (f.x < -5) f.x = w + 5;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(frame);

    // Pause when the hero is off screen to save battery.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
        else if (!e.isIntersecting) { running = false; cancelAnimationFrame(raf); }
      }).observe(hero);
    }
  }
})();

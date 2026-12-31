
// FC 27 INTEL — Weekly Trading Calendar
const TZ = "Europe/London";

const weeklyDays = [
  {
    title: "Monday & Tuesday",
    emoji: "😴",
    items: [
      "Both days are almost identical: slow and leak-dependent.",
      "Lazy Selling is useful for fodder and gallery players, not meta players.",
      "Icon and Hero fluctuations mostly happen around 6PM UK.",
      "Chem Style Trading: use the Search & Destroy method. Generic filters mostly no longer work.",
      "Monday is usually an upgrade day. Challenge SBCs normally arrive Tuesday or Wednesday.",
      "The market can dip after Weekend League ends, so sell expensive cards quicker."
    ]
  },
  {
    title: "Wednesday",
    emoji: "📉",
    items: [
      "Big Hero/Icon SBCs are common. Trade Heroes and Icons that people will not pack.",
      "The market usually goes down, so aim to be out of everything by midday.",
      "Only buy big if you find an excellent deal you expect to rebound.",
      "Gold cards: wait for Rivals rewards on Thursday morning.",
      "Chem Style Trading and Overpriced Selling Lists are still useful."
    ]
  },
  {
    title: "Thursday",
    emoji: "🌅",
    items: [
      "Mass Bidding one hour after Rivals rewards at 9AM UK can be among the easiest coins of the week.",
      "Bid on a few expensive cards and aim to win 3–4.",
      "Bid on cheap cards (3–4k) and aim to win 10–40.",
      "Have coins ready for Rivals-morning flips. The best buys are usually just after rewards.",
      "Icons and Heroes are underrated today and can rise into Friday.",
      "Marquee Matchups: bid and snipe silvers if silver packs are included.",
      "Consumable packs: bid on Manager Leagues.",
      "Chem Style Trading is best after 6PM."
    ]
  },
  {
    title: "Friday",
    emoji: "💧",
    items: [
      "Get liquid before 6PM UK.",
      "Do not buy your team before 6PM.",
      "Mass Bid one hour after promo packs, especially during Lightning Rounds.",
      "Icons are among the safer buys during heavy pack supply.",
      "Friday overnight: buy Golds, Icons and Heroes, then look to sell around Saturday midday."
    ]
  },
  {
    title: "Saturday",
    emoji: "🔥",
    items: [
      "Best day for Chem Style Trading. The source suggests potential returns of 100–400k coins; this is not guaranteed.",
      "High-budget traders: Icons and Heroes fluctuate the most today.",
      "Avoid Mass Bidding; it may be a waste of time.",
      "Saturday overnight: consider buying Golds, Icons, Heroes and TOTW for Sunday. The opportunity may be weaker than Friday."
    ]
  },
  {
    title: "Sunday",
    emoji: "🌙",
    items: [
      "Similar to Saturday but less active. Chem Style Trading and market fluctuations can still work.",
      "Squad Battles rewards add supply. Mass Bidding may work around 9AM UK.",
      "Fodder pattern: buy Sunday night and look to sell Wednesday. This pattern repeats weekly."
    ]
  }
];

const basics = [
  "Monday to Wednesday are usually the slowest days. Use them for Rivals points, Gallery Tokens and playing the game.",
  "Most coins are made Thursday to Sunday.",
  "Keep Overpriced Selling Lists running in the background every day for extra coins."
];

const quickTips = [
  "Check Discord Thursday to Sunday for calls and keep notifications on.",
  "Do not grind or trade 24 hours a day Monday to Wednesday. Trade at the right times.",
  "The most consistent supply comes from Rivals, Squad Battles and Champions rewards.",
  "Consider selling before Friday 6PM UK. A market crash is not guaranteed every Friday, and the market can fall on other days too."
];

// London time utilities
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

function parts(date) {
  const p = {};
  fmt.formatToParts(date).forEach(x => {
    if (x.type !== "literal") p[x.type] = x.value;
  });
  return p;
}

function londonInstant(y, m, d, h, min = 0) {
  let guess = Date.UTC(y, m - 1, d, h, min);
  for (let i = 0; i < 3; i++) {
    const p = parts(new Date(guess));
    const represented = Date.UTC(
      +p.year, +p.month - 1, +p.day, +p.hour, +p.minute
    );
    guess += Date.UTC(y, m - 1, d, h, min) - represented;
  }
  return guess;
}

function nextFriday6() {
  const now = new Date();
  const p = parts(now);
  const day = new Date(
    Date.UTC(+p.year, +p.month - 1, +p.day)
  ).getUTCDay();

  let delta = (5 - day + 7) % 7;
  let target = londonInstant(
    +p.year, +p.month, +p.day + delta, 18
  );

  if (target <= now.getTime()) {
    target = londonInstant(
      +p.year, +p.month, +p.day + delta + 7, 18
    );
  }
  return target;
}

function countdown(target) {
  let n = Math.max(0, target - Date.now());
  const d = Math.floor(n / 86400000);
  n %= 86400000;
  const h = Math.floor(n / 3600000);
  n %= 3600000;
  const m = Math.floor(n / 60000);
  const s = Math.floor(n / 1000) % 60;

  return `${String(d).padStart(2, "0")}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

function updateTimers() {
  const timer = document.getElementById("fridayTimer");
  if (timer) timer.textContent = countdown(nextFriday6());

  document.querySelectorAll("[data-target='friday18']")
    .forEach(el => el.textContent = countdown(nextFriday6()));
}

// Safe HTML rendering
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function renderWeeklyCalendar() {
  const container = document.getElementById("weeklyItems");
  if (!container) return;

  const dayCards = weeklyDays.map(day => `
    <article class="day-card">
      <h3>${day.emoji} ${escapeHtml(day.title)}</h3>
      <ul>
        ${day.items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </article>
  `).join("");

  container.innerHTML = `
    <div class="weekly-intro">
      <h3>🤔 The Basics</h3>
      <ul>${basics.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </div>

    <div class="weekly-grid">
      ${dayCards}
    </div>

    <div class="weekly-intro quick-tips">
      <h3>☑️ Quick Tips</h3>
      <ul>${quickTips.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderItems(id, items) {
  const el = document.getElementById(id);
  if (!el || !Array.isArray(items)) return;

  el.innerHTML = items.map(x => `
    <article class="empty">
      <b>${escapeHtml(x.title || "Update")}</b>
      <p>${escapeHtml(x.description || "")}</p>
      ${x.date ? `<span class="count" data-date="${escapeHtml(x.date)}"></span>` : ""}
      ${x.url ? `<p><a style="color:var(--cyan)" href="${escapeHtml(x.url)}" target="_blank" rel="noopener">Open source ↗</a></p>` : ""}
    </article>
  `).join("");
}

async function loadFeed(file, id) {
  try {
    const response = await fetch(file + "?v=" + Date.now());
    if (response.ok) {
      renderItems(id, await response.json());
    }
  } catch (error) {
    console.warn("Feed unavailable:", file);
  }
}

// Initialize site
renderWeeklyCalendar();
updateTimers();
setInterval(updateTimers, 1000);

loadFeed("data/leaks.json", "leakItems");
loadFeed("data/official.json", "officialItems");


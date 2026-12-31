

/* =========================================================
   FC 27 INTEL — Main Application
   Timezone: Europe/London
   ========================================================= */

const CONFIG = {
  timezone: "Europe/London",
  feeds: {
    events: "data/events.json",
    leaks: "data/leaks.json",
    official: "data/official.json"
  },
  refreshInterval: 5 * 60 * 1000
};

const $ = (selector) => document.querySelector(selector);

const londonFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: CONFIG.timezone,
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

const localFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short"
});

/* =========================================================
   DATE & TIME UTILITIES
   ========================================================= */

function getLondonParts(date) {
  const result = {};

  londonFormatter.formatToParts(date).forEach(part => {
    if (part.type !== "literal") {
      result[part.type] = part.value;
    }
  });

  return result;
}

function londonInstant(year, month, day, hour, minute = 0) {
  const desired = Date.UTC(year, month - 1, day, hour, minute);
  let guess = desired;

  for (let i = 0; i < 4; i++) {
    const p = getLondonParts(new Date(guess));

    const represented = Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day),
      Number(p.hour),
      Number(p.minute)
    );

    guess += desired - represented;
  }

  return guess;
}

function getNextFriday() {
  const now = new Date();
  const p = getLondonParts(now);

  const currentDay = new Date(
    Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day)
    )
  ).getUTCDay();

  let daysUntilFriday = (5 - currentDay + 7) % 7;

  let target = londonInstant(
    Number(p.year),
    Number(p.month),
    Number(p.day) + daysUntilFriday,
    18
  );

  if (target <= now.getTime()) {
    target = londonInstant(
      Number(p.year),
      Number(p.month),
      Number(p.day) + daysUntilFriday + 7,
      18
    );
  }

  return target;
}

function formatCountdown(target) {
  const difference = Math.max(0, target - Date.now());

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  const minutes = Math.floor((difference % 3600000) / 60000);
  const seconds = Math.floor((difference % 60000) / 1000);

  return [
    `${String(days).padStart(2, "0")}d`,
    `${String(hours).padStart(2, "0")}h`,
    `${String(minutes).padStart(2, "0")}m`,
    `${String(seconds).padStart(2, "0")}s`
  ].join(" ");
}

/* =========================================================
   COUNTDOWN MANAGEMENT
   ========================================================= */

let fridayTarget = getNextFriday();

function updateTimers() {
  if (Date.now() >= fridayTarget) {
    fridayTarget = getNextFriday();
  }

  const fridayTimer = $("#fridayTimer");

  if (fridayTimer) {
    fridayTimer.textContent = formatCountdown(fridayTarget);
  }

  document.querySelectorAll("[data-target='friday18']")
    .forEach(element => {
      element.textContent = formatCountdown(fridayTarget);
    });

  const localTime = $("#fridayLocal");

  if (localTime) {
    localTime.textContent =
      "Your local time: " +
      localFormatter.format(new Date(fridayTarget));
  }

  updateEventCountdowns();
}

function updateEventCountdowns() {
  document.querySelectorAll("[data-date]").forEach(element => {
    const date = Date.parse(element.dataset.date);

    if (!Number.isFinite(date)) {
      element.textContent = "Date unavailable";
      return;
    }

    if (date <= Date.now()) {
      element.textContent = "Released / Started";
      return;
    }

    element.textContent = "Starts in " + formatCountdown(date);
  });
}

/* =========================================================
   SECURITY & HTML UTILITIES
   ========================================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function safeURL(value) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch (error) {
    return "";
  }

  return "";
}

/* =========================================================
   FEED RENDERING
   Expected JSON:
   [
     {
       "title": "Example",
       "description": "Description",
       "date": "2027-01-15T18:00:00Z",
       "url": "https://example.com"
     }
   ]
   ========================================================= */

function renderItems(elementId, items, emptyMessage) {
  const container = document.getElementById(elementId);

  if (!container) return;

  if (!Array.isArray(items) || items.length === 0) {
    container.innerHTML = `
      <article class="empty">
        <b>No updates available</b>
        <p>${escapeHTML(emptyMessage)}</p>
      </article>
    `;
    return;
  }

  container.innerHTML = items.map(item => {
    const title = escapeHTML(item.title || "Update");
    const description = escapeHTML(item.description || "");
    const url = safeURL(item.url);

    const dateValue = item.date
      ? escapeHTML(item.date)
      : "";

    const validDate = dateValue &&
      Number.isFinite(Date.parse(dateValue));

    const dateHTML = validDate
      ? `<span class="count" data-date="${dateValue}"></span>`
      : "";

    const linkHTML = url
      ? `<p><a style="color:var(--cyan)" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a></p>`
      : "";

    return `
      <article class="empty">
        <b>${title}</b>
        <p>${description}</p>
        ${dateHTML}
        ${linkHTML}
      </article>
    `;
  }).join("");

  updateEventCountdowns();
}

/* =========================================================
   AUTOMATIC FEED LOADING
   ========================================================= */

async function loadFeed(file, elementId, emptyMessage) {
  try {
    const response = await fetch(file + "?v=" + Date.now(), {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Feed must contain a JSON array");
    }

    renderItems(elementId, data, emptyMessage);

  } catch (error) {
    console.warn("Could not load feed:", file, error);

    // Keep the existing HTML placeholder if the feed is unavailable.
  }
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function refreshFeeds() {
  loadFeed(
    CONFIG.feeds.events,
    "eventItems",
    "Upcoming events will appear here when the feed is connected."
  );

  loadFeed(
    CONFIG.feeds.leaks,
    "leakItems",
    "No community leaks are currently available."
  );

  loadFeed(
    CONFIG.feeds.official,
    "officialItems",
    "No official EA announcements are currently available."
  );
}

function initializeSite() {
  updateTimers();

  // Refresh countdowns every second.
  setInterval(updateTimers, 1000);

  // Refresh external feeds periodically.
  refreshFeeds();
  setInterval(refreshFeeds, CONFIG.refreshInterval);
}

function highlightTodayTradingCard() {
    const cards = document.querySelectorAll(
        "#weeklyItems .day-card"
    );

    const currentDay = new Intl.DateTimeFormat("en-US", {
        weekday: "long"
    }).format(new Date());

    cards.forEach(card => {
        card.classList.remove("today-card");

        const heading = card.querySelector("h3");

        if (!heading) return;

        const title = heading.textContent.toLowerCase();

        const dayNames = {
            monday: ["monday", "tuesday"],
            tuesday: ["monday", "tuesday"],
            wednesday: ["wednesday"],
            thursday: ["thursday"],
            friday: ["friday"],
            saturday: ["saturday"],
            sunday: ["sunday"]
        };

        const todayNames = dayNames[currentDay.toLowerCase()] || [];

        if (todayNames.some(day => title.includes(day))) {
            card.classList.add("today-card");
        }
    });
}

highlightTodayTradingCard();
setInterval(highlightTodayTradingCard, 60 * 60 * 1000);

initializeSite();

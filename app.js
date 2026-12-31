
/* =========================================================
   FC 27 INTEL — Main Application
   Weekly Events & Trading Intelligence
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

const $ = selector => document.querySelector(selector);

const londonFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: CONFIG.timezone,
  weekday: "long",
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
   TIME UTILITIES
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

  const currentDay = new Date(Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day)
  )).getUTCDay();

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

function getNextWeeklyEvent(dayName, timeString) {
  const now = new Date();
  const p = getLondonParts(now);

  const days = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6
  };

  const currentDay = new Date(Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day)
  )).getUTCDay();

  const targetDay = days[dayName];

  if (targetDay === undefined) return null;

  let offset = (targetDay - currentDay + 7) % 7;

  const [hour, minute] = timeString.split(":").map(Number);

  let target = londonInstant(
    Number(p.year),
    Number(p.month),
    Number(p.day) + offset,
    hour,
    minute
  );

  if (target <= now.getTime()) {
    target = londonInstant(
      Number(p.year),
      Number(p.month),
      Number(p.day) + offset + 7,
      hour,
      minute
    );
  }

  return target;
}

/* =========================================================
   FRIDAY TRADING TIMER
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

/* =========================================================
   EVENT COUNTDOWNS
   ========================================================= */

function updateEventCountdowns() {
  document.querySelectorAll("[data-event-target]").forEach(element => {
    const target = Number(element.dataset.eventTarget);

    if (!Number.isFinite(target)) {
      element.textContent = "Date unavailable";
      return;
    }

    if (target <= Date.now()) {
      element.textContent = "Starting now";
      return;
    }

    element.textContent = formatCountdown(target);
  });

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
   HTML & URL SAFETY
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
   WEEKLY EVENT CARD RENDERING
   ========================================================= */

function renderEvents(container, items) {
  if (!Array.isArray(items) || items.length === 0) {
    container.innerHTML = `
      <article class="event-empty">
        <b>No events scheduled</b>
        <p>Upcoming content will appear here when the schedule is updated.</p>
      </article>
    `;
    return;
  }

  const now = new Date();
  const londonToday = getLondonParts(now).weekday;

  const validItems = items
    .filter(item =>
      item.day &&
      item.time &&
      getNextWeeklyEvent(item.day, item.time) !== null
    );

  const orderedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
  ];

  validItems.sort((a, b) => {
    const dayA = orderedDays.indexOf(a.day);
    const dayB = orderedDays.indexOf(b.day);

    if (dayA !== dayB) return dayA - dayB;

    return a.time.localeCompare(b.time);
  });

  container.innerHTML = validItems.map(item => {
    const start = getNextWeeklyEvent(item.day, item.time);

    const isToday = item.day === londonToday;

    const title = escapeHTML(item.title || "FC 27 Event");
    const description = escapeHTML(item.description || "");
    const category = escapeHTML(item.category || "ULTIMATE TEAM");
    const icon = escapeHTML(item.icon || "27");
    const day = escapeHTML(item.day);
    const time = escapeHTML(item.time);

    const status = isToday ? "TODAY" : "UPCOMING";
    const statusClass = isToday ? "today" : "upcoming";
    const cardClass = isToday ? "is-today" : "";

    const target = Number(start);

    const dateText = new Intl.DateTimeFormat("en-GB", {
      timeZone: CONFIG.timezone,
      weekday: "long",
      day: "numeric",
      month: "short"
    }).format(new Date(target));

    return `
      <article class="event-card ${cardClass}">

        <div class="event-top">
          <span class="event-category">${category}</span>
          <span class="event-status ${statusClass}">${status}</span>
        </div>

        <div class="event-icon">${icon}</div>

        <h3>${title}</h3>

        <p class="event-description">${description}</p>

        <div class="event-timer-box">
          <span class="event-timer-label">
            ${isToday ? "TODAY'S CONTENT" : "NEXT RELEASE"}
          </span>

          <span class="event-countdown"
            data-event-target="${target}">
            Calculating...
          </span>
        </div>

        <div class="event-date">
          ${day} · ${time} UK · ${dateText}
        </div>

      </article>
    `;
  }).join("");

  updateEventCountdowns();
}

/* =========================================================
   GENERAL FEED RENDERING
   ========================================================= */

function renderItems(elementId, items, emptyMessage) {
  const container = document.getElementById(elementId);

  if (!container) return;

  if (elementId === "eventItems") {
    renderEvents(container, items);
    return;
  }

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
      ? `<p><a style="color:var(--cyan)"
          href="${escapeHTML(url)}"
          target="_blank"
          rel="noopener noreferrer">
          Open original source ↗
        </a></p>`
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
   FEED LOADING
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
  }
}

/* =========================================================
   AUTOMATIC FEED REFRESH
   ========================================================= */

function refreshFeeds() {
  loadFeed(
    CONFIG.feeds.events,
    "eventItems",
    "Weekly content schedule will appear here."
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

/* =========================================================
   TODAY'S TRADING CARD
   ========================================================= */

function highlightTodayTradingCard() {
  const cards = document.querySelectorAll(
    "#weeklyItems .day-card"
  );

  const currentDay = new Intl.DateTimeFormat("en-US", {
    weekday: "long"
  }).format(new Date());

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

  cards.forEach(card => {
    card.classList.remove("today-card");

    const heading = card.querySelector("h3");

    if (!heading) return;

    const title = heading.textContent.toLowerCase();

    if (todayNames.some(day => title.includes(day))) {
      card.classList.add("today-card");
    }
  });
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initializeSite() {
  updateTimers();

  setInterval(updateTimers, 1000);

  refreshFeeds();
  setInterval(refreshFeeds, CONFIG.refreshInterval);

  highlightTodayTradingCard();
  setInterval(highlightTodayTradingCard, 60 * 60 * 1000);
}

initializeSite();

function byId(id) {
  return document.getElementById(id)
}

// Escape user and API text before including it in an HTML template.
function esc(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`
}

function button(action, label, symbol, id = "", style = "outline", title = label) {
  return `<button type="button" class="${style}" data-action="${action}" data-id="${esc(id)}"
    title="${esc(title)}" aria-label="${esc(title)}">${symbol ? icon(symbol) : ""}${esc(label)}</button>`
}

function tool(action, label, symbol, id = "") {
  return button(action, "", symbol, id, "tool", label)
}

function heading(symbol, title) {
  return `<h2>${icon(symbol)}${esc(title)}</h2>`
}

function loading(message) {
  return `<div role="status" class="loading">${icon("loader-circle")}${message}</div>`
}

function retry(message, action, id = "") {
  return `<div class="error">${esc(message)} ${button(action, "Retry", "refresh-cw", id, "link")}</div>`
}

function pretty(date, options = { month: "short", day: "numeric", year: "numeric" }) {
  return new Date(date + "T12:00").toLocaleDateString("en-US", options)
}

function localTime(c, date = false) {
  const options = date
    ? { weekday: "long", month: "long", day: "numeric" }
    : { hour: "numeric", minute: "2-digit" }
  return new Date().toLocaleString("en-US", { ...options, timeZone: c.timezone })
}

function money(value, currency = state.trip.currency) {
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })
}

function options(list, selected, placeholder) {
  return (
    `<option value="">${placeholder}</option>` +
    list.map((item) => `<option ${item === selected ? "selected" : ""}>${esc(item)}</option>`).join("")
  )
}

function placeName(c) {
  return esc(c.name) + (c.country && c.country !== c.name ? ", " + esc(c.country) : "")
}

const pages = {
  dashboard: ["layout-dashboard", "Dashboard"],
  explore: ["compass", "Explore"],
  saved: ["bookmark", "Saved trips"],
  compare: ["git-compare-arrows", "Compare"],
  itinerary: ["calendar-days", "Itinerary"],
  budget: ["wallet", "Budget"],
  settings: ["settings", "Settings"]
}

function sidebar() {
  const nav = Object.keys(pages)
    .map((key) => {
      const [symbol, title] = pages[key]
      return `<button data-action="nav" data-id="${key}" ${state.view === key ? 'aria-current="page"' : ""}>
      ${icon(symbol)}${title}${key === "saved" && state.trips.length ? `<small>${state.trips.length}</small>` : ""}</button>`
    })
    .join("")
  byId("sidebar").innerHTML = `<div class="row"><strong class="wordmark">NextHalt</strong>
    ${tool("menu", "Close menu", "x")}</div>
    <nav>${nav}</nav>
    <div class="favorites"><div class="row"><h3>Favourites</h3>${tool("nav", "Explore destinations", "plus", "explore")}</div>
    ${
      state.favorites
        .map(
          (c, i) => `<button class="favorite" data-action="favoriteCity" data-id="${i}">
      <span ${poster(c)} aria-hidden="true"></span>${esc(c.name)}${icon("chevron-right")}</button>`
        )
        .join("") || "<p>Tap a heart to keep a city here.</p>"
    }</div>`
}

function header() {
  byId("header").innerHTML = `<div class="topbar">
    <div class="brand">
      <button class="tool" data-action="menu" aria-label="Menu" aria-expanded="false" aria-controls="sidebar">${icon("menu")}</button>
      <button class="wordmark" data-action="nav" data-id="dashboard">NextHalt</button>
    </div>
    ${searchBox("global", "Search destinations")}
    <div class="actions">
      ${button("nav", "Compare", "git-compare-arrows", "compare", "shortcut")}
      ${button("nav", "Saved trips", "bookmark", "saved", "shortcut")}
      <span class="separator"></span>
      ${tool("refresh", "Refresh data", "refresh-cw")}
      ${tool("theme", "Switch theme", state.theme === "light" ? "moon" : "sun")}
    </div></div>`
  updateSpinner()
}

function hero() {
  const c = city()
  const title = c.name === "Goa (Panjim)" ? "Goa" : c.name
  const location = c.name === "Goa (Panjim)" ? "Panjim, India" : c.country || c.admin1 || c.timezone
  const favorite = state.favorites.some((f) => f.id === c.id)
  const size = title.length > 12 ? "long-name" : title.length > 6 ? "medium-name" : ""
  return `<section class="hero">
    <div class="postcard ${size}" ${poster(c)}>
      <div class="poster-title">
        <button class="country" data-action="details">${esc(location)}</button>
        <h1><button data-action="details" title="Destination details">${esc(title)}</button></h1>
        <div class="date"><span id="clock">${localTime(c)}</span><i></i><span id="today">${localTime(c, true)}</span></div>
        <div class="post-actions">
          ${button("trip", state.trip.id ? "Edit trip" : "Save trip", state.trip.id ? "pencil" : "bookmark", "", "save")}
          <button class="heart" data-action="heart" aria-pressed="${favorite}" aria-label="Favourite destination">${icon("heart")}</button>
        </div>
      </div>
    </div>
  </section>`
}

function destinationInfo(c) {
  return `<dl><dt>Region</dt><dd>${esc(c.admin1 || "Unavailable")}</dd>
    <dt>Country</dt><dd>${esc(c.country || "Unavailable")}</dd>
    <dt>Time zone</dt><dd>${esc(c.timezone)}</dd>
    <dt>Local time</dt><dd data-clock="${esc(c.timezone)}">${localTime(c)}</dd>
    <dt>Latitude, longitude</dt><dd>${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}</dd>
    <dt>Population</dt><dd>${c.population ? esc(c.population.toLocaleString("en-IN")) : "Unavailable"}</dd></dl>`
}

function tripControls() {
  const t = state.trip
  return `<div class="row wrap"><div><h1>${esc(t.name)}</h1>
    <p>${pretty(t.start)} – ${pretty(t.end)} · ${t.id ? "Saved" : "Draft"}</p></div>
    <div class="buttons">${button("trip", t.id ? "Edit trip" : "Save trip", "bookmark", "", "primary")}
    ${tool("export", "Export JSON", "download")}${tool("print", "Print itinerary", "printer")}</div></div>
    <div class="buttons wrap stops">${t.cities
      .map((c, i) => button("stop", c.name, "map-pin", i, state.stop === i ? "soft" : "outline"))
      .join("")}
    ${button("addStop", "Add stop", "plus", "", "link")}</div>${t.notes ? `<p class="notes">${esc(t.notes)}</p>` : ""}`
}

function cost(items) {
  return items.reduce((sum, item) => sum + item.cost, 0)
}

function budgetCard(full = false) {
  const t = state.trip
  const spent = cost(t.activities)
  const percent = Math.round((100 * spent) / t.budget)
  const days = 1 + (Date.parse(t.end) - Date.parse(t.start)) / 86400000
  const breakdown = Object.keys(categories)
    .map((cat) => {
      const amount = cost(t.activities.filter((a) => a.category === cat))
      return amount ? `<dt>${cat}</dt><dd>${money(amount)}</dd>` : ""
    })
    .join("")
  return `<section class="panel budget"><div class="row">${heading("wallet", "Trip budget")}
    ${button("editBudget", "Edit", "pencil", "", "link")}</div>
    <div class="row amounts"><strong>${money(spent)} <small>/ ${money(t.budget)}</small></strong>
    <span class="${spent > t.budget ? "red" : ""}">${percent}% used</span></div>
    <progress max="100" value="${percent}" class="${spent > t.budget ? "over" : ""}" aria-label="Budget used"></progress>
    <div class="row balance"><span>Estimated spend</span><b>${money(Math.abs(t.budget - spent))} ${spent > t.budget ? "over budget" : "left"}</b></div>
    <dl><dt>Daily average</dt><dd>${money(spent / days)}</dd></dl>
    <details ${full ? "open" : ""}><summary>Spending by category</summary><dl>${breakdown || "<dt>No expenses yet.</dt>"}</dl></details>
    </section>`
}

function conversionResult() {
  const r = state.rate
  if (r.loading) return loading("Calculating exchange rate…")
  if (r.error) return retry(r.error, "convert")
  if (r.validation) return `<p class="error">${r.validation}</p>`
  if (!r.value) return "<p>Choose currencies and convert an amount.</p>"
  return `<strong>${money(Number(state.converter.amount) * r.value, r.to)}</strong>
    <small>1 ${r.from} = ${r.value} ${r.to} · Updated ${pretty(r.date)}</small>`
}

function converter() {
  const c = state.converter
  return `<section class="panel">${heading("arrow-right-left", "Currency converter")}
    <form id="converter" novalidate>
    <label>Amount<input name="amount" inputmode="decimal" value="${esc(c.amount)}"></label>
    <div class="pair"><label>From<select name="from">${options(currencies, c.from, "Choose")}</select></label>
    ${tool("swap", "Swap currencies", "arrow-right-left")}
    <label>To<select name="to">${options(currencies, c.to, "Choose")}</select></label></div>
    <button class="primary" id="convert" ${state.rate.loading ? "disabled" : ""}>Convert</button>
    <div id="conversion" aria-live="polite">${conversionResult()}</div></form></section>`
}

function activityCard(a, full) {
  return `<article class="activity" draggable="${full}" data-activity="${esc(a.id)}">
    ${full ? icon("grip-vertical") : ""}
    <button class="activity-body" data-action="detailActivity" data-id="${esc(a.id)}">
      <span class="time-slot">${esc(a.start)}<small>${esc(a.end)}</small></span>
      <span class="badge ${a.category}">${icon(categories[a.category])}</span>
      <span class="activity-title"><strong>${esc(a.title)}</strong><small>${esc(a.location)}</small></span>
      <b>${money(a.cost)}</b></button>
    ${full ? tool("activity", "Edit activity", "pencil", a.id) + tool("deleteActivity", "Delete activity", "trash-2", a.id) : tool("detailActivity", "View activity", "chevron-right", a.id)}
    </article>`
}

// Show up to five trip dates. Move the window along for longer journeys.
function dayTabs() {
  const t = state.trip
  const length = 1 + (Date.parse(t.end) - Date.parse(t.start)) / 86400000
  const selected = (Date.parse(state.planDate) - Date.parse(t.start)) / 86400000
  const first = Math.max(0, Math.min(selected - 2, length - 5))
  let tabs = ""
  if (first > 0) tabs += tool("planDate", "Earlier days", "chevron-right", shiftDate(t.start, first - 1))
  for (let i = first; i < Math.min(first + 5, length); i++) {
    const date = shiftDate(t.start, i)
    tabs += `<button data-action="planDate" data-id="${date}" aria-pressed="${date === state.planDate}">
      Day ${i + 1}<small>${pretty(date, { month: "short", day: "numeric" })}</small></button>`
  }
  if (first + 5 < length)
    tabs += tool("planDate", "Later days", "chevron-right", shiftDate(t.start, first + 5))
  return `<div class="day-tabs">${tabs}</div>`
}

function itinerary(full = false) {
  const activities = state.trip.activities.filter((a) =>
    full
      ? (!state.date || state.date === a.date) && (!state.category || state.category === a.category)
      : a.date === state.planDate
  )
  activities.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (full && state.order === "late" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start))
  )
  const dates = [...new Set(activities.map((a) => a.date))]
  const groups = dates
    .map((date) => {
      const day = activities.filter((a) => a.date === date)
      const number = 1 + (Date.parse(date) - Date.parse(state.trip.start)) / 86400000
      const totals = `${day.length} ${day.length === 1 ? "activity" : "activities"} · ${money(cost(day))}`
      return `<div class="group">
      ${full ? `<div class="row"><b>Day ${number} · ${pretty(date)}</b><span>${totals}</span></div>` : ""}
      ${day.map((a) => activityCard(a, full)).join("")}
      ${full ? "" : `<small class="day-total">${totals}</small>`}</div>`
    })
    .join("")
  return `<section class="panel timeline"><div class="row wrap">
    ${heading("route", full ? "Itinerary (" + activities.length + ")" : "Trip itinerary")}
    ${button("activity", "Add activity", "plus", "", "primary")}</div>
    ${
      full
        ? `<div class="filters">
    <label>Date<input id="date" type="date" value="${state.date}"></label>
    <label>Category<select id="category">${options(Object.keys(categories), state.category, "All categories")}</select></label>
    <label>Sort by<select id="order"><option value="early">Earliest first</option>
    <option value="late" ${state.order === "late" ? "selected" : ""}>Latest first</option></select></label>
    ${button("clear", "Reset", "", "", "link")}</div>`
        : dayTabs() + planForecast()
    }
    ${groups || '<p class="empty">No activities for this selection. Add one to start planning.</p>'}
    ${
      full
        ? '<p class="caption">Drag an activity onto another on the same day to swap their time slots.</p>'
        : button("nav", "View full itinerary", "arrow-right", "itinerary", "link more")
    }</section>`
}

function savedView() {
  return `<div class="row"><h1>Saved trips</h1>${button("new", "New trip", "plus", "", "primary")}</div>
    <div class="grid">${
      state.trips
        .map(
          (t) => `<section class="panel trip">
      <div ${poster(t.cities[0])} aria-hidden="true"></div>
      <h2>${esc(t.name)}</h2><p>${t.cities.map((c) => esc(c.name)).join(" → ")}</p>
      <div class="ticket-dates"><span><small>Departs</small>${pretty(t.start)}</span>
        ${icon("plane")}<span><small>Returns</small>${pretty(t.end)}</span></div>
      <p>${t.activities.length} activities · ${money(t.budget, t.currency)} budget</p>
      <div class="buttons">${button("open", "Open trip", "", t.id, "primary")}
        ${tool("trip", "Edit trip", "pencil", t.id)}${tool("duplicate", "Duplicate trip", "copy", t.id)}
        ${tool("delete", "Delete trip", "trash-2", t.id)}</div>
    </section>`
        )
        .join("") || '<p class="panel empty">No saved trips yet. Use Save trip on the dashboard.</p>'
    }</div>
    ${
      state.drafts.length
        ? `<h2>Drafts</h2><div class="buttons wrap">${state.drafts
            .map((t, i) => button("draft", t.name, "map-pin", i))
            .join("")}</div>`
        : ""
    }`
}

function posterCards() {
  return gallery
    .filter((c) => c.group === state.region)
    .map(
      (c) => `<button class="destination" data-action="place" data-id="${c.id}"
      ${poster(c)}><strong>${placeName(c)}</strong></button>`
    )
    .join("")
}

function exploreView() {
  const groups = [...new Set(destinations.map((c) => c.group))]
  return `<div class="row wrap"><h1>Explore destinations</h1>
    <select id="region" aria-label="Poster collection">${groups
      .map((group) => `<option ${group === state.region ? "selected" : ""}>${group}</option>`)
      .join("")}</select></div>
    ${searchBox("explore", "Search by city name")}
    <div class="grid" id="collection">${posterCards()}</div>
    <section class="panel">${heading("map-pin", city().name)}${destinationInfo(city())}${button("details", "View map", "map")}</section>`
}

// Both cities use the same left and right endpoints, even in Fahrenheit.
function temperatureRanges(daily) {
  const values = []
  state.compare.forEach(({ weather }) => {
    if (weather.daily) values.push(...weather.daily.temperature_2m_min, ...weather.daily.temperature_2m_max)
  })
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  return daily.time
    .map((date, j) => {
      const low = daily.temperature_2m_min[j]
      const high = daily.temperature_2m_max[j]
      const left = (100 * (low - min)) / span
      const width = (100 * (high - low)) / span
      return `<div class="range">
      <b>${pretty(date, { weekday: "short" })}</b><span>${temp(low)}</span>
      <div aria-hidden="true"><i style="left:${left}%;width:${width}%"></i></div>
      <strong>${temp(high)}</strong></div>`
    })
    .join("")
}

function compareCard(i) {
  const { city: c, weather: w, rate: r } = state.compare[i]
  let weather = loading("Loading weather…")
  if (w.error) weather = retry(w.error, "compareWeather", i)
  else if (w.current)
    weather = `<div class="now">${weatherIcon(w.current.weather_code)}
      <b>${temp(w.current.temperature_2m)}${state.unit} · ${condition(w.current.weather_code)[0]}</b></div>
    <p>Rain chance today · ${rain(w.daily.precipitation_probability_max[0])}</p>
    <h3>7-day lows and highs · °${state.unit}</h3><div>${temperatureRanges(w.daily)}</div>`
  let rate = loading("Loading rate…")
  if (r.error) rate = retry(r.error, "compareRate", i)
  else if (r.value)
    rate = `<p>${money(state.trip.budget)} = ${money(state.trip.budget * r.value, r.to)} (${r.to})</p>`
  return `<div class="destination" ${poster(c)}><strong>${placeName(c)}</strong></div>
    ${weather}${destinationInfo(c)}<h3>Trip budget equivalent</h3>${rate}`
}

function updateCompare() {
  // Refresh both scales without disturbing either search input.
  state.compare.forEach((item, i) => {
    if (byId("compare" + i)) byId("compare" + i).innerHTML = compareCard(i)
  })
  paintPosters()
}

function compareView() {
  return `<div class="row"><h1>Compare destinations</h1>${units()}</div>
    <div class="grid">${[0, 1]
      .map(
        (i) => `<section class="panel comparison">
    ${searchBox("compare" + i, "Change destination " + (i + 1))}
    <div id="compare${i}">${compareCard(i)}</div></section>`
      )
      .join("")}</div>`
}

function dashboard() {
  return hero() + '<section id="workspace"></section>'
}

// Show one part of the trip at a time. The poster stays in place.
function updateDashboard() {
  const sections = { weather: "Weather", itinerary: "Itinerary", budget: "Budget", details: "Details" }
  const controls = Object.keys(sections)
    .map(
      (key) =>
        `<button data-action="section" data-id="${key}" aria-pressed="${state.section === key}">${sections[key]}</button>`
    )
    .join("")
  let panel
  if (state.section === "weather") {
    panel = `<div id="weather">${weatherCard()}</div><div id="forecast">${forecast()}</div>`
  }
  if (state.section === "itinerary") panel = `<div id="plan">${itinerary()}</div>`
  if (state.section === "budget") panel = `<div class="grid">${budgetCard()}${converter()}</div>`
  if (state.section === "details") {
    panel = `<section class="panel location"><div class="row">${heading("map-pin", "Destination details")}
      ${button("details", "View map", "map")}</div>${destinationInfo(city())}</section>`
  }
  byId("workspace").innerHTML = `<div class="section-bar">
    <div class="sections" role="group" aria-label="Trip sections">${controls}</div>
    ${state.section === "weather" ? units() : `<div id="current">${currentSummary()}</div>`}
    </div>${panel}`
}

function render() {
  document.documentElement.dataset.theme = state.theme
  sidebar()
  header()
  let content
  if (state.view === "dashboard") content = dashboard()
  if (state.view === "explore") content = exploreView()
  if (state.view === "saved") content = savedView()
  if (state.view === "compare") content = compareView()
  if (state.view === "itinerary") content = tripControls() + itinerary(true)
  if (state.view === "budget")
    content = `<h1>Budget</h1><div class="grid">${budgetCard(true)}${converter()}</div>`
  if (state.view === "settings")
    content = `<h1>Settings</h1>
    <section class="panel"><div class="row">Temperature unit ${units()}</div>
      <div class="row">Appearance ${button("theme", state.theme === "dark" ? "Light mode" : "Dark mode", "moon")}</div>
      <div class="row">Destination posters <a class="link" href="docs/preview.html" target="_blank" rel="noopener">Preview weather effects ↗</a></div>
      <p>Trips, drafts and preferences are stored in this browser. Export a trip from Itinerary to keep a copy.</p></section>`
  byId("main").innerHTML = content
  if (state.view === "dashboard") updateDashboard()
  paintPosters()
  if (state.view === "explore") loadCollection()
  if (state.view === "saved") loadThumbnails(state.trips.map((t) => t.cities[0]))
  document.title = pages[state.view][1] + " · NextHalt"
}

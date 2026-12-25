// WMO weather codes returned by Open-Meteo.
function condition(code) {
  if (code === 0) return ["Clear sky", "sun"]
  if (code === 1) return ["Mainly clear", "part"]
  if (code === 2) return ["Partly cloudy", "part"]
  if (code === 3) return ["Overcast", "cloud"]
  if (code <= 48) return ["Fog", "fog"]
  if (code <= 57) return ["Drizzle", "rain"]
  if (code <= 67) return ["Rain", "rain"]
  if (code <= 77 || code === 85 || code === 86) return ["Snow", "snow"]
  if (code <= 82) return ["Rain showers", "showers"]
  return ["Thunderstorm", "storm"]
}

// Build each weather symbol from a sun, a cloud and optional precipitation.
function weatherIcon(code) {
  const [label, type] = condition(code)
  const sun = `<g stroke="#ffb42d" stroke-width="4.2" stroke-linecap="round">
    ${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 32 32)" d="M32 5v5"/>`).join("")}
    <circle cx="32" cy="32" r="16" fill="url(#gold)" stroke="none"/></g>`
  const cloud = `<path fill="url(#silver)" d="M16 49a12 12 0 0 1 -1-24 17 17 0 0 1 33 3 11 11 0 1 1 2 21z"/>`
  let shape = sun
  if (type === "part")
    shape = `<g transform="translate(16 0) scale(.77)">${sun}</g>
    <g transform="translate(0 13) scale(.85)">${cloud}</g>`
  else if (type !== "sun") {
    shape = `<g transform="translate(15 -2) scale(.78)" opacity=".8">${cloud}</g>${cloud}`
    if (type !== "cloud") shape = `<g transform="translate(2 -4) scale(.93)">${shape}</g>`
    if (type === "showers")
      shape = `<g transform="translate(18 -1) scale(.7)">${sun}</g>
      <g transform="translate(1 5) scale(.8)">${cloud}</g>`
    if (type === "rain" || type === "showers")
      shape +=
        '<path d="M21 47l-4 8m16-8-6 13m18-13-4 8" stroke="#439eff" stroke-width="4" stroke-linecap="round"/>'
    if (type === "storm") shape += '<path fill="#ffb525" d="M31 34h11l-9 12h7L23 63l5-14h-6z"/>'
    if (type === "fog")
      shape += '<path d="M14 47h32M20 55h34" stroke="#aec3da" stroke-width="4" stroke-linecap="round"/>'
    if (type === "snow")
      shape +=
        '<g fill="#78baff"><circle cx="20" cy="50" r="4"/><circle cx="32" cy="56" r="4"/><circle cx="44" cy="50" r="4"/></g>'
  }
  return `<svg class="weather-icon ${type}" viewBox="0 0 64 64" role="img" aria-label="${label}">${shape}</svg>`
}

function temp(celsius) {
  const degrees = state.unit === "C" ? celsius : celsius * 1.8 + 32
  return Math.round(degrees) + "°"
}

function rain(value) {
  return value == null ? "N/A" : value + "%"
}

function daylight(time) {
  return time ? time.slice(11, 16) : "—"
}

function currentSummary() {
  const c = state.weather.current
  if (!c) return ""
  return `<button class="mini-weather" data-action="section" data-id="weather" aria-label="Current weather">
    ${weatherIcon(c.weather_code)}${temp(c.temperature_2m)}${state.unit}</button>`
}

function weatherCard() {
  const w = state.weather
  if (w.loading) return loading("Loading weather…")
  if (w.error) return retry(w.error, "weather")
  const c = w.current
  const d = w.daily
  const metrics = [
    ["droplets", "Humidity", c.relative_humidity_2m + "%"],
    ["wind", "Wind", Math.round(c.wind_speed_10m) + " km/h"],
    ["cloud-rain", "Rain", rain(d.precipitation_probability_max[0])],
    ["sunrise", "Sunrise", daylight(d.sunrise[0])],
    ["sunset", "Sunset", daylight(d.sunset[0])]
  ]
  return `<div class="now">${weatherIcon(c.weather_code)}
      <strong>${temp(c.temperature_2m)}</strong>
      <div>${condition(c.weather_code)[0]}<small>Feels like ${temp(c.apparent_temperature)}</small></div>
    </div>
    <div class="metrics">${metrics
      .map(([symbol, label, value]) => `<div><span>${icon(symbol)}${label}</span><b>${value}</b></div>`)
      .join("")}</div>`
}

function units() {
  return `<div class="units">${["C", "F"]
    .map((u) => `<button data-action="unit" data-id="${u}" aria-pressed="${u === state.unit}">°${u}</button>`)
    .join("")}</div>`
}

function planForecast() {
  return '<div id="forecast">' + outdoorButton() + "</div>"
}

function outdoorButton() {
  const w = state.weather
  if (w.loading) return loading("Checking forecast…")
  if (w.error) return retry("Forecast unavailable.", "weather")
  const selected = w.daily.time.indexOf(state.planDate)
  if (selected === -1)
    return '<small class="outdoor">This trip day falls outside the current forecast.</small>'
  const day = pretty(state.planDate, { month: "short", day: "numeric" })
  return button("day", "Outdoor time for " + day, "cloud-sun", selected, "link outdoor")
}

function forecast() {
  if (state.section === "itinerary") return outdoorButton()
  const w = state.weather
  let days = ""
  if (w.loading) days = loading("Loading the seven-day forecast…")
  else if (w.error) return ""
  else {
    const d = w.daily
    days = `<div class="days">${d.time
      .map(
        (date, i) => `
      <button class="day" data-action="day" data-id="${i}" aria-pressed="${date === state.planDate}" title="${condition(d.weather_code[i])[0]} · ${pretty(date)}">
        <b>${i === 0 ? "Today" : pretty(date, { weekday: "short" })}</b>
        ${weatherIcon(d.weather_code[i])}
        <span class="temps"><strong>${temp(d.temperature_2m_max[i])}</strong> ${temp(d.temperature_2m_min[i])}</span>
        <small>${icon("droplet")} ${rain(d.precipitation_probability_max[i])}</small>
      </button>`
      )
      .join("")}</div>`
  }
  return `<h2>7-day forecast</h2>${days}`
}

// Compare the higher rain probability of each pair of consecutive hours.
// Skip past hours, missing data and slots already in the itinerary.
function drySlot(date) {
  const hourly = state.weather.hourly
  if (!hourly?.time || !hourly.precipitation_probability) return
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: city().timezone })
  const now = new Date().toLocaleTimeString("en-GB", { timeZone: city().timezone })
  const activities = state.trip.activities.filter((a) => a.date === date)
  let best
  for (let hour = 8; hour <= 16; hour++) {
    const start = String(hour).padStart(2, "0") + ":00"
    const end = hour + 2 + ":00"
    if (date < today || (date === today && start <= now)) continue
    if (activities.some((a) => a.start < end && a.end > start)) continue
    const index = hourly.time.indexOf(date + "T" + start)
    const first = hourly.precipitation_probability[index]
    const second = hourly.precipitation_probability[index + 1]
    if (first == null || second == null) continue
    const chance = Math.max(first, second)
    if (!best || chance < best.chance) best = { start, end, chance }
  }
  return best
}

function showDay(i) {
  const d = state.weather.daily
  const date = d.time[i]
  const slot = drySlot(date)
  const inTrip = date >= state.trip.start && date <= state.trip.end
  const code = d.weather_code[i]
  let tip = "A good day for a walking tour. Take water and sun protection."
  if (code >= 45 || d.precipitation_probability_max[i] >= 40)
    tip = "Pack a waterproof layer and keep an indoor stop in your plans."
  else if (d.temperature_2m_max[i] < 15) tip = "Bring warm layers for outdoor stops."
  modal(
    pretty(d.time[i], { weekday: "long", day: "numeric", month: "long" }),
    `
    <div class="now">${weatherIcon(code)} ${condition(code)[0]}</div>
    <p>High ${temp(d.temperature_2m_max[i])} · Low ${temp(d.temperature_2m_min[i])} · Rain ${rain(d.precipitation_probability_max[i])}</p>
    <p>Sunrise ${daylight(d.sunrise[i])} · Sunset ${daylight(d.sunset[i])}</p><p class="hint">${tip}</p>
    ${
      slot
        ? `<h3>Lowest rain chance · 8 am to 6 pm</h3>
      <p><b>${slot.start} – ${slot.end}</b> is free. The highest hourly rain chance in that slot is ${slot.chance}%.</p>`
        : "<p>No two-hour daytime slot available with forecast data.</p>"
    }
    <div class="buttons wrap">
      ${inTrip ? button("planDate", "View this day", "calendar-days", date) : ""}
      ${button("addDay", slot ? "Use this time" : "Add activity", "plus", date, "primary")}
    </div>`
  )
}

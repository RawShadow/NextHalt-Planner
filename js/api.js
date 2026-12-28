// One request per slot. A newer search, city or conversion replaces the old one.
function cancelRequest(slot) {
  const controller = state.requests[slot]
  if (controller) controller.abort()
  delete state.requests[slot]
  updateSpinner()
}

function updateSpinner() {
  const refresh = document.querySelector('[data-action="refresh"]')
  if (refresh) refresh.classList.toggle("busy", Object.keys(state.requests).length > 0)
}

async function request(slot, url, message, finished) {
  cancelRequest(slot)
  const controller = new AbortController()
  state.requests[slot] = controller
  updateSpinner()
  const timer = setTimeout(() => controller.abort(), 12000)
  let data
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw Error("Request failed")
    data = await response.json()
  } catch {
    data = { error: message }
  } finally {
    clearTimeout(timer)
  }
  if (state.requests[slot] !== controller) return
  delete state.requests[slot]
  updateSpinner()
  if (finished) finished(data)
  return data
}

function loadWeather(index = -1) {
  const comparing = index !== -1
  const target = comparing ? state.compare[index] : state
  const c = comparing ? target.city : city()
  loadCityPhoto(c)
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}` +
    (comparing ? "" : "&hourly=precipitation_probability") +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7"
  target.weather = { loading: true }
  cancelRequest("sky" + c.id)
  updateWeather(index)
  const error = "Weather unavailable. Check your connection."
  return request("weather" + index, url, error, (data) => {
    target.weather = data.current && data.daily?.time?.length === 7 ? data : { error }
    showSky(c, target.weather)
    updateWeather(index)
  })
}

function updateWeather(index) {
  if (index !== -1) return updateCompare()
  if (state.view === "dashboard") {
    if (byId("weather")) byId("weather").innerHTML = weatherCard()
    if (byId("forecast")) byId("forecast").innerHTML = forecast()
    if (byId("current")) byId("current").innerHTML = currentSummary()
  }
}

function conversionError() {
  const { from, to, amount } = state.converter
  if (!amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0)
    return "Enter an amount greater than zero."
  if (!from || !to) return "Choose both currencies."
  if (from === to) return "Choose two different currencies."
}

function convert() {
  const error = conversionError()
  if (error) {
    state.rate = { validation: error }
    updateRate()
  } else loadRate()
}

function loadRate(index = -1) {
  const comparing = index !== -1
  const target = comparing ? state.compare[index] : state
  const from = comparing ? state.trip.currency : state.converter.from
  const to = comparing ? localCurrency(target.city) : state.converter.to
  if (from === to) {
    cancelRequest("rate" + index)
    target.rate = { value: 1, from, to }
    return updateCompare()
  }
  target.rate = { loading: true }
  updateRate(index)
  const url = `https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`
  return request("rate" + index, url, "Exchange rate unavailable.", (data) => {
    const value = data.rates?.[to]
    target.rate = value ? { value, from, to, date: data.date } : { error: "Exchange rate unavailable." }
    updateRate(index)
  })
}

function updateRate(index = -1) {
  if (index !== -1) return updateCompare()
  if (!byId("conversion")) return
  byId("convert").disabled = Boolean(state.rate.loading)
  byId("conversion").innerHTML = conversionResult()
}

function startComparison(index) {
  // Both functions start immediately. Each result updates just its own column.
  loadWeather(index)
  loadRate(index)
}

function refreshData() {
  if (state.view === "compare") {
    state.compare.forEach((item, i) => startComparison(i))
  } else {
    loadWeather()
    convert()
  }
}

function searchBox(slot, placeholder) {
  return `<form class="search" data-slot="${slot}" role="search">
    ${icon("search")}<input type="search" autocomplete="off" aria-label="${placeholder}"
      placeholder="${placeholder}" id="query-${slot}" maxlength="90">
    ${slot === "global" ? `<button type="button" data-action="details" class="indicator" title="Current destination and map">${icon("map-pin")}<span>${esc(city().name)}</span></button>` : ""}
    <div class="results" id="results-${slot}" aria-live="polite" hidden></div>
  </form>`
}

function hideSearch(slot) {
  const search = state.search[slot]
  if (search) clearTimeout(search.timer)
  cancelRequest("search" + slot)
  const results = byId("results-" + slot)
  if (results) results.hidden = true
}

// Keep familiar spellings and popular destinations available even when geocoding fails.
function localMatches(query) {
  const aliases = {
    bangalore: "bengaluru",
    bombay: "mumbai",
    calcutta: "kolkata",
    madras: "chennai",
    mysore: "mysuru",
    alleppey: "alappuzha",
    pondicherry: "puducherry",
    goa: "goa (panjim)",
    panaji: "goa (panjim)",
    panjim: "goa (panjim)",
    udhagamandalam: "ooty",
    okinawa: "naha",
    nyc: "new york",
    "new york city": "new york",
    la: "los angeles",
    washington: "washington d.c.",
    "washington dc": "washington d.c.",
    us: "united states",
    usa: "united states",
    uk: "united kingdom"
  }
  const text = query.toLowerCase()
  const name = aliases[text] || text
  return gallery.filter((c) => c.name.toLowerCase() === name || c.country?.toLowerCase() === name)
}

function appendResult(results, c, slot, i) {
  const item = document.createElement("button")
  item.type = "button"
  item.dataset.action = "choose"
  item.dataset.slot = slot
  item.dataset.id = i
  item.dataset.city = c.name
  item.innerHTML = `${icon("map-pin")}<span>${placeName(c)}
    <small>${esc(c.admin1 || c.timezone)}</small></span>${icon("chevron-right")}`
  results.append(item)
}

function searchCities(slot, delay) {
  hideSearch(slot)
  const query = byId("query-" + slot).value.trim()
  const results = byId("results-" + slot)
  const search = { cities: [] }
  state.search[slot] = search
  results.hidden = false
  results.textContent = ""
  if (query.length < 2) {
    results.textContent = "Enter at least two characters."
    return
  }
  search.cities = localMatches(query)
  search.cities.forEach((c, i) => appendResult(results, c, slot, i))
  if (!search.cities.length) results.innerHTML = loading("Searching destinations…")
  search.timer = setTimeout(() => {
    const url =
      "https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&name=" + encodeURIComponent(query)
    request("search" + slot, url, "City search failed.", (data) => {
      if (!search.cities.length) results.textContent = ""
      if (data.error && !search.cities.length) {
        results.innerHTML = retry("City search failed.", "search", slot)
        return
      }
      for (const c of (data.results || []).filter(validCity)) {
        if (search.cities.some((item) => item.id === c.id)) continue
        appendResult(results, c, slot, search.cities.length)
        search.cities.push(c)
      }
      if (!search.cities.length) results.textContent = "No destinations found. Try another spelling."
    })
  }, delay)
}

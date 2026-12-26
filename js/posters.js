// Match the selected place by ID so Paris, Texas never gets the Eiffel Tower.
function cityPoster(c) {
  const match = gallery.find((place) => place.id === c.id)
  if (match) return match.poster
  if (c.country_code === "IN" && c.admin1 === "Goa") return "goa"
  if (c.country_code === "ID" && c.admin1 === "Bali") return "bali"
  if (c.country_code === "JP" && c.admin1 === "Okinawa") return "okinawa"
  // Related locations such as New Delhi share the area's landmark.
  const nearby = {
    1261481: "delhi",
    252920: "santorini",
    1151249: "phuket",
    1282027: "maldives",
    1880251: "singapore",
    1819730: "hongkong"
  }
  return nearby[c.id]
}

// Open-Meteo sends Celsius regardless of the user's display setting.
function weatherPoster(current) {
  if (!current || current.weather_code == null) return ""
  const type = condition(current.weather_code)[1]
  if (type === "storm") return "storm"
  if (type === "snow") return "snow"
  if (type === "rain" || type === "showers") return "rain"
  if (type === "fog") return "fog"
  if (type === "cloud") return "cloudy"
  if (current.weather_code === 2) return "partly"
  if (current.temperature_2m != null && current.temperature_2m <= 5) return "winter"
  return current.is_day === 0 ? "night" : "sunny"
}

// Compare local clock times in minutes, e.g. 06:30 becomes 390.
function minutes(time) {
  const [hours, mins] = time.split(":")
  return Number(hours) * 60 + Number(mins)
}

function posterLight(sky) {
  if (!sky) return ""
  if (!sky.sunrise || !sky.sunset) return sky.current.is_day === 0 ? "night" : "day"
  const clock = new Date().toLocaleTimeString("en-GB", { timeZone: sky.timezone })
  const now = minutes(clock)
  const rise = minutes(daylight(sky.sunrise))
  const set = minutes(daylight(sky.sunset))
  if (Math.abs(now - rise) <= 45) return "dawn"
  if (Math.abs(now - set) <= 45) return "dusk"
  return now < rise || now > set ? "night" : "day"
}

// Only local filenames from our catalogue go into the poster.
function poster(c) {
  return `data-poster="${c.id}" data-landmark="${cityPoster(c) || ""}"`
}

function paintPosters() {
  document.querySelectorAll("[data-poster]").forEach((element) => {
    const { poster, landmark } = element.dataset
    const sky = state.skies[poster]
    const weather = weatherPoster(sky?.current)
    // Dry cold and snowfall share a winter background. Only snow gets falling flakes.
    const name = landmark || (weather === "snow" ? "winter" : weather)
    const path = name ? "assets/posters/" + name + ".webp" : "assets/neutral.svg"
    element.style.setProperty("--picture", "url(" + path + ")")
    element.dataset.light = landmark ? posterLight(sky) : ""
    element.dataset.weather = weather === "night" ? "sunny" : weather
  })
}

function showSky(c, data) {
  if (data.current) {
    state.skies[c.id] = {
      current: data.current,
      sunrise: data.daily?.sunrise?.[0],
      sunset: data.daily?.sunset?.[0],
      timezone: c.timezone,
      updated: Date.now()
    }
  } else {
    delete state.skies[c.id]
  }
  paintPosters()
}

// Request just today's conditions for thumbnails. Reuse recent results for 15 minutes.
function loadThumbnails(cities, refresh = false) {
  cities.forEach((c) => {
    const slot = "sky" + c.id
    const cached = state.skies[c.id]
    if (state.requests[slot] || (c.id === city().id && state.weather.loading)) return
    if (!refresh && cached && Date.now() - cached.updated < 15 * 60 * 1000) return
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}` +
      "&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=auto"
    request(slot, url, "Background unavailable", (data) => showSky(c, data))
  })
}

function loadCollection(refresh = false) {
  loadThumbnails(
    gallery.filter((c) => c.group === state.region),
    refresh
  )
}

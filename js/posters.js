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
  if (type === "snow") return "winter"
  if (type === "rain" || type === "showers") return "rain"
  if (type === "fog") return "fog"
  if (current.temperature_2m != null && current.temperature_2m <= 5) return "winter"
  if (type === "cloud") return "cloudy"
  if (current.weather_code === 2) return "partly"
  return current.is_day === 0 ? "night" : "sunny"
}

function photo(c) {
  const name = cityPoster(c) || state.skies[c.id]
  if (!name) return "assets/neutral.svg"
  return "assets/posters/" + name + ".webp"
}

// A response may arrive after the user has switched cities or tabs.
function showSky(c, current) {
  if (cityPoster(c)) return
  state.skies[c.id] = weatherPoster(current)
  document.querySelectorAll('[data-poster="' + c.id + '"]').forEach((element) => {
    if (element.tagName === "IMG") element.src = photo(c)
    else element.style.backgroundImage = "url(" + photo(c) + ")"
  })
}

// Fetch only the current conditions for saved cities without a picture in this session.
function loadThumbnails(cities, refresh = false) {
  cities.forEach((c) => {
    const slot = "sky" + c.id
    if (cityPoster(c) || state.requests[slot] || (!refresh && state.skies[c.id])) return
    if (c.id === city().id && state.weather.loading) return
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&current=temperature_2m,weather_code,is_day`
    request(slot, url, "Background unavailable", (data) => showSky(c, data.current))
  })
}

function toast(message, duration = 2800) {
  clearTimeout(state.toastTimer)
  byId("toast").textContent = message
  byId("toast").hidden = false
  state.toastTimer = setTimeout(() => (byId("toast").hidden = true), duration)
}

function changed(message) {
  const saved = save()
  render()
  if (saved && message) toast(message)
}

function menu(open) {
  byId("sidebar").hidden = !open
  byId("shade").hidden = !open
  document.querySelector("header [data-action=menu]")?.setAttribute("aria-expanded", open)
  if (open) byId("sidebar").querySelector("button").focus()
  if (open) loadThumbnails(state.favorites)
  for (const element of document.querySelectorAll("main,header,footer")) element.inert = open
}

function clearFilters() {
  state.date = ""
  state.category = ""
  state.order = "early"
}

function navigate(view) {
  menu(false)
  if (view === "dashboard") state.section = "weather"
  const firstCompare = view === "compare" && !state.compare.length
  if (firstCompare) {
    const second = city().id === places[2].id ? home : places[2]
    state.compare = [city(), second].map((c) => ({ city: c, weather: {}, rate: {} }))
  }
  state.view = view
  render()
  if (firstCompare) refreshData()
  window.scrollTo(0, 0)
  if (view === "explore") byId("query-explore").focus()
}

function openTrip(trip, stop = 0) {
  state.trip = trip
  state.planDate = trip.start
  state.stop = stop
  state.weather = { loading: true }
  state.rate = { loading: true }
  state.compare = []
  resetConverter()
  clearFilters()
  save()
  navigate("dashboard")
  refreshData()
}

function visit(c) {
  const stop = state.trip.cities.findIndex((item) => item.id === c.id)
  if (stop !== -1) return openTrip(state.trip, stop)
  const draft = state.drafts.find((t) => t.cities[0].id === c.id)
  openTrip(draft || newTrip(c))
}

function choose(slot, i) {
  const c = state.search[slot].cities[i]
  hideSearch(slot)
  byId("query-" + slot).value = ""
  if (slot.startsWith("compare")) {
    const index = Number(slot.at(-1))
    state.compare[index] = { city: c, weather: {}, rate: {} }
    startComparison(index)
  } else if (slot === "stop") {
    if (state.trip.cities.some((item) => item.id === c.id)) {
      byId("stopMessage").textContent = "This stop is already in your trip."
      return
    }
    state.trip.cities.push(c)
    byId("dialog").close()
    changed("Stop added")
  } else visit(c)
}

function favorite() {
  const c = city()
  const index = state.favorites.findIndex((item) => item.id === c.id)
  if (index === -1) state.favorites.push(c)
  else state.favorites.splice(index, 1)
  changed(index === -1 ? "Added to favourites" : "Removed from favourites")
}

function duplicate(id) {
  const copy = JSON.parse(JSON.stringify(findTrip(id)))
  copy.name += " (copy)"
  copy.created = isoDate(new Date())
  copy.id = String(Date.now())
  state.trips.push(copy)
  changed("Trip duplicated")
}

function removeTrip(id) {
  state.trips = state.trips.filter((t) => t.id !== id)
  if (state.trip.id === id) {
    openTrip(state.trips[0] || state.drafts[0] || newTrip(home))
    navigate("saved")
  } else changed("Trip removed")
}

function exportTrip() {
  const file = new Blob([JSON.stringify(state.trip, null, 2)], { type: "application/json" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(file)
  link.download = "NextHalt-trip.json"
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

// A single click listener handles existing buttons and dynamically rendered cards.
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]")
  document.querySelectorAll(".search").forEach((form) => {
    if (!form.contains(event.target)) hideSearch(form.dataset.slot)
  })
  if (!target) return
  const { action, id, slot } = target.dataset
  if (action === "nav") navigate(id)
  if (action === "menu") {
    menu(byId("sidebar").hidden)
    if (byId("sidebar").hidden) document.querySelector("header [data-action=menu]").focus()
  }
  if (action === "section") {
    state.section = id
    updateDashboard()
    document.querySelector('.sections [aria-pressed="true"]').focus({ preventScroll: true })
  }
  if (action === "close") byId("dialog").close()
  if (action === "theme") {
    state.theme = state.theme === "dark" ? "light" : "dark"
    changed()
  }
  if (action === "unit") {
    state.unit = id
    changed()
  }
  if (action === "refresh") {
    refreshData()
    if (state.view === "explore") loadCollection(true)
    if (state.view === "saved")
      loadThumbnails(
        state.trips.map((t) => t.cities[0]),
        true
      )
    toast("Refreshing data…")
  }
  if (action === "weather") loadWeather()
  if (action === "compareWeather") loadWeather(Number(id))
  if (action === "compareRate") loadRate(Number(id))
  if (action === "day") showDay(Number(id))
  if (action === "planDate") {
    state.planDate = id
    const fromForecast = byId("dialog").open
    if (fromForecast) byId("dialog").close()
    state.section = "itinerary"
    updateDashboard()
    document.querySelector('.day-tabs [aria-pressed="true"]').focus({ preventScroll: true })
    if (fromForecast) byId("workspace").scrollIntoView({ block: "start" })
  }
  if (action === "addDay") activityForm("", id, drySlot(id))
  if (action === "details") destinationDetails()
  if (action === "heart") favorite()
  if (action === "favoriteCity") visit(state.favorites[id])
  if (action === "place") visit(gallery.find((c) => c.id === Number(id)))
  if (action === "choose") choose(slot, Number(id))
  if (action === "search") searchCities(id, 0)
  if (action === "convert") convert()
  if (action === "swap") {
    const c = state.converter
    const old = c.from
    c.from = c.to
    c.to = old
    byId("converter").elements.from.value = c.from
    byId("converter").elements.to.value = c.to
    convert()
  }
  if (action === "editBudget") budgetForm()
  if (action === "activity") activityForm(id, state.view === "dashboard" ? state.planDate : state.date)
  if (action === "detailActivity") activityDetails(id)
  if (action === "deleteActivity") confirmDelete(id, true)
  if (action === "removeActivity") {
    byId("dialog").close()
    state.trip.activities = state.trip.activities.filter((a) => a.id !== id)
    changed("Activity deleted")
  }
  if (action === "clear") {
    clearFilters()
    render()
  }
  if (action === "trip") tripForm(id)
  if (action === "new") {
    state.newTrip = newTrip(city())
    tripForm("new")
  }
  if (action === "draft") openTrip(state.drafts[id])
  if (action === "stop") openTrip(state.trip, Number(id))
  if (action === "open") openTrip(findTrip(id))
  if (action === "addStop") {
    modal("Add a stop", searchBox("stop", "Search for a city") + '<p id="stopMessage"></p>')
    byId("query-stop").focus()
  }
  if (action === "duplicate") duplicate(id)
  if (action === "delete") confirmDelete(id, false)
  if (action === "removeTrip") {
    byId("dialog").close()
    removeTrip(id)
  }
  if (action === "export") exportTrip()
  if (action === "print") {
    clearFilters()
    render()
    window.print()
  }
})

document.addEventListener("submit", (event) => {
  event.preventDefault()
  const form = event.target
  if (form.matches(".search")) searchCities(form.dataset.slot, 0)
  else if (form.id === "converter") convert()
  else submitModal(form)
})

document.addEventListener("input", (event) => {
  const input = event.target
  const form = input.form
  if (form?.matches(".search")) searchCities(form.dataset.slot, 350)
  if (form?.id === "converter") {
    state.converter[input.name] = input.value
    cancelRequest("rate-1")
    state.rate = {}
    updateRate()
  }
})

document.addEventListener("change", (event) => {
  const { id, value } = event.target
  if (id === "region") {
    state.region = value
    byId("collection").innerHTML = posterCards()
    paintPosters()
    loadCollection()
  }
  if (["date", "category", "order"].includes(id)) {
    state[id] = value
    render()
    byId(id).focus()
  }
})

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    const open = document.querySelector(".results:not([hidden])")
    if (open) {
      event.preventDefault()
      hideSearch(open.closest("form").dataset.slot)
    }
    if (!byId("sidebar").hidden) {
      menu(false)
      document.querySelector("header [data-action=menu]").focus()
    }
  }
  if (event.key === "/" && !state.modal && !event.target.matches("input,textarea,select")) {
    event.preventDefault()
    byId("query-global").focus()
  }
})

byId("dialog").addEventListener("close", () => {
  state.modal = ""
  byId("dialog").replaceChildren()
})

// Swap time slots instead of changing the chronological sort order.
document.addEventListener("dragstart", (event) => {
  const row = event.target.closest("[data-activity]")
  if (row) state.drag = row.dataset.activity
})
document.addEventListener("dragover", (event) => {
  if (event.target.closest("[data-activity]")) event.preventDefault()
})
document.addEventListener("drop", (event) => {
  const row = event.target.closest("[data-activity]")
  if (!row || !state.drag) return
  event.preventDefault()
  const a = findActivity(state.drag)
  const b = findActivity(row.dataset.activity)
  if (a.date !== b.date) return toast("Choose activities on the same day.")
  const start = a.start
  const end = a.end
  a.start = b.start
  a.end = b.end
  b.start = start
  b.end = end
  changed("Time slots swapped")
})
document.addEventListener("dragend", () => (state.drag = ""))

setInterval(() => {
  paintPosters()
  if (byId("clock")) {
    byId("clock").textContent = localTime(city())
    byId("today").textContent = localTime(city(), true)
  }
  document.querySelectorAll("[data-clock]").forEach((node) => {
    node.textContent = localTime({ timezone: node.dataset.clock })
  })
}, 15000)

// Recheck the visible view without refreshing the page or the currency form.
setInterval(
  () => {
    if (document.hidden) return
    if (state.view === "dashboard") loadWeather()
    if (state.view === "compare") state.compare.forEach((item, i) => loadWeather(i))
    if (state.view === "explore") loadCollection()
    if (state.view === "saved") loadThumbnails(state.trips.map((t) => t.cities[0]))
    if (!byId("sidebar").hidden) loadThumbnails(state.favorites)
  },
  15 * 60 * 1000
)

restore()
if (state.storageError) toast(state.storageError, 6500)
openTrip(state.trip, state.stop)

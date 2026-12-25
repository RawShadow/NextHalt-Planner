function modal(title, content) {
  const dialog = byId("dialog")
  state.modal = title
  dialog.innerHTML = `<div class="row"><h2 id="modalTitle">${esc(title)}</h2>
    ${tool("close", "Close", "x")}</div>${content}`
  dialog.showModal()
  dialog.scrollTop = 0
}

function formModal(title, formId, fields, submit, id = "") {
  modal(
    title,
    `<form id="${formId}" data-id="${esc(id)}" novalidate>
    ${fields}
    <div class="error" role="alert" id="validation"></div>
    <div class="buttons">${button("close", "Cancel", "")}<button class="primary">${submit}</button></div>
  </form>`
  )
  byId(formId).querySelector("input").focus()
}

function field(label, name, value = "", type = "text") {
  return `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}"
    ${type === "number" ? 'min="0" step="any"' : 'maxlength="100"'} required></label>`
}

function notes(value) {
  return `<label>Notes (optional)<textarea name="notes" rows="2" maxlength="1500">${esc(value)}</textarea></label>`
}

function findTrip(id) {
  if (id === "new") return state.newTrip
  return state.trips.find((t) => t.id === id) || state.trip
}

function tripForm(id) {
  const t = findTrip(id)
  formModal(
    id === "new" ? "New trip" : t.id ? "Edit trip" : "Save trip",
    "tripForm",
    `
    ${field("Trip name", "name", t.name)}
    <p>${t.cities.map((c) => esc(c.name)).join(" → ")}</p>
    <div class="pair">${field("Start date", "start", t.start, "date")}${field("End date", "end", t.end, "date")}</div>
    ${field("Budget (" + t.currency + ")", "budget", t.budget, "number")}
    ${notes(t.notes)}`,
    t.id ? "Save changes" : "Save trip",
    id
  )
}

function budgetForm() {
  formModal(
    "Edit budget",
    "budgetForm",
    `${field("Total budget", "budget", state.trip.budget, "number")}
    <label>Currency<select name="currency">${options(currencies, state.trip.currency, "Choose currency")}</select></label>
    <p>Changing currency also changes the unit of all activity costs. It does not convert the amounts.</p>`,
    "Save budget"
  )
}

function findActivity(id) {
  return state.trip.activities.find((a) => a.id === id)
}

function activityForm(id, date, slot) {
  const a = findActivity(id) || {
    start: slot?.start,
    end: slot?.end,
    date: date || state.date || state.trip.start,
    category: state.category || "Sightseeing",
    cost: 0
  }
  formModal(
    id ? "Edit activity" : "Add activity",
    "activityForm",
    `
    ${field("Activity title", "title", a.title)}
    <div class="pair">${field("Date", "date", a.date, "date")}
      <label>Category<select name="category">${options(Object.keys(categories), a.category, "Choose category")}</select></label></div>
    <div class="pair">${field("Start time", "start", a.start, "time")}${field("End time", "end", a.end, "time")}</div>
    ${field("Location", "location", a.location)}
    ${field("Estimated cost (" + state.trip.currency + ")", "cost", a.cost, "number")}
    ${notes(a.notes)}
    <small>Dates outside the trip will extend it automatically.</small>`,
    id ? "Save changes" : "Add activity",
    id
  )
}

function activityDetails(id) {
  const a = findActivity(id)
  modal(
    a.title,
    `<p>${pretty(a.date)} · ${esc(a.start)} – ${esc(a.end)}</p>
    <p>${esc(a.category)} · ${esc(a.location)}</p>
    <p>Estimated cost · ${money(a.cost)}</p>
    <p class="notes">${esc(a.notes)}</p>
    <div class="buttons">${button("activity", "Edit activity", "pencil", id, "primary")}
    ${button("deleteActivity", "Delete", "trash-2", id)}</div>`
  )
}

function destinationDetails() {
  const c = city()
  const box = [c.longitude - 0.08, c.latitude - 0.06, c.longitude + 0.08, c.latitude + 0.06].join(",")
  modal(
    c.name,
    `${destinationInfo(c)}
    <iframe title="Location map" src="https://www.openstreetmap.org/export/embed.html?bbox=${box}&amp;layer=mapnik&amp;marker=${c.latitude},${c.longitude}"></iframe>
    <a href="https://www.openstreetmap.org/?mlat=${c.latitude}&amp;mlon=${c.longitude}" target="_blank" rel="noopener">Open in OpenStreetMap ↗</a>`
  )
}

function confirmDelete(id, activity) {
  const name = activity ? findActivity(id).title : findTrip(id).name
  modal(
    activity ? "Delete activity?" : "Delete trip?",
    `<p>“${esc(name)}” will be removed permanently.</p>
    <div class="buttons">${button("close", "Cancel", "")}
    ${button(activity ? "removeActivity" : "removeTrip", "Delete", "trash-2", id, "danger")}</div>`
  )
}

function saveActivity(a, id) {
  if (!a.title.trim()) return "Enter an activity title."
  if (!validDate(a.date)) return "Choose a date."
  if (!a.start || !a.end || a.start >= a.end) return "Choose both times. End time must be after start time."
  if (!a.location.trim()) return "Enter a location."
  if (!a.category) return "Choose a category."
  if (!a.cost || !Number.isFinite(Number(a.cost)) || Number(a.cost) < 0)
    return "Enter a cost of zero or more."
  const t = state.trip
  // Adjacent slots are allowed. Ignore the original row while editing.
  const conflict = t.activities.find(
    (item) => item.id !== id && item.date === a.date && a.start < item.end && a.end > item.start
  )
  if (conflict)
    return `Overlaps with ${conflict.title} (${conflict.start} – ${conflict.end}). Choose another time.`
  a.cost = Number(a.cost)
  if (a.date < t.start) t.start = a.date
  if (a.date > t.end) t.end = a.date
  if (id) Object.assign(findActivity(id), a)
  else t.activities.push({ ...a, id: String(Date.now()) })
  if (state.date) state.date = a.date
  if (state.category) state.category = a.category
  state.planDate = a.date
  if (state.view === "dashboard") state.section = "itinerary"
}

function saveTrip(data, id) {
  const t = findTrip(id)
  if (!data.name.trim()) return "Enter a trip name."
  if (!validDate(data.start) || !validDate(data.end)) return "Choose both dates."
  if (data.start > data.end) return "End date cannot be before the start date."
  if (!(Number(data.budget) > 0)) return "Enter a budget greater than zero."
  // Move each day with the trip when the start date changes.
  const shift = Date.parse(data.start) - Date.parse(t.start)
  const moved = t.activities.map((a) => ({ ...a, date: isoDate(new Date(Date.parse(a.date) + shift)) }))
  if (moved.some((a) => a.date > data.end))
    return "The trip is too short for your activities. Move them first or extend the end date."
  Object.assign(t, data, { budget: Number(data.budget), activities: moved })
  if (!t.id) {
    state.drafts = state.drafts.filter((d) => d !== t)
    t.id = String(Date.now())
    state.trips.push(t)
  }
  state.date = ""
  if (t === state.trip) {
    state.planDate = t.start
    resetConverter()
  }
}

function submitModal(form) {
  const data = Object.fromEntries(new FormData(form))
  const id = form.dataset.id
  let error = ""
  let message = "Trip saved"
  if (form.id === "activityForm") {
    error = saveActivity(data, id)
    message = id ? "Activity updated" : "Activity added"
  }
  if (form.id === "tripForm") error = saveTrip(data, id)
  if (form.id === "budgetForm") {
    if (!data.currency || !(Number(data.budget) > 0)) error = "Choose a currency and enter a positive amount."
    else {
      state.trip.currency = data.currency
      state.trip.budget = Number(data.budget)
      resetConverter()
      message = "Budget updated"
    }
  }
  if (error) {
    byId("validation").textContent = error
    return
  }
  byId("dialog").close()
  if (id === "new") {
    openTrip(state.newTrip)
    state.newTrip = null
    return
  }
  if (form.id !== "activityForm") {
    convert()
    if (state.view === "compare") state.compare.forEach((item, i) => loadRate(i))
  }
  changed(message)
}

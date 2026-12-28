// Only trip data and preferences are saved. Weather and rates are fetched again.
const home = {
  group: "Europe",
  poster: "paris",
  id: 2988507,
  name: "Paris",
  country: "France",
  country_code: "FR",
  admin1: "Île-de-France",
  latitude: 48.85341,
  longitude: 2.3488,
  timezone: "Europe/Paris",
  population: 2138551
}
const places = [
  home,
  {
    id: 1850147,
    group: "Japan",
    poster: "tokyo",
    name: "Tokyo",
    country: "Japan",
    country_code: "JP",
    admin1: "Tokyo",
    latitude: 35.6895,
    longitude: 139.69171,
    timezone: "Asia/Tokyo",
    population: 8336599
  },
  {
    id: 2643743,
    group: "United Kingdom",
    poster: "london",
    name: "London",
    country: "United Kingdom",
    country_code: "GB",
    admin1: "England",
    latitude: 51.50853,
    longitude: -0.12574,
    timezone: "Europe/London",
    population: 8961989
  },
  {
    id: 5128581,
    group: "United States",
    poster: "nyc",
    name: "New York",
    country: "United States",
    country_code: "US",
    admin1: "New York",
    latitude: 40.71427,
    longitude: -74.00597,
    timezone: "America/New_York",
    population: 8804190
  }
]
const gallery = [...places, ...destinations]
const categories = {
  Sightseeing: "camera",
  Food: "utensils",
  Shopping: "shopping-bag",
  Adventure: "mountain",
  Transport: "car",
  Hotel: "hotel",
  Other: "tickets"
}
const currencies =
  "INR EUR USD GBP JPY AUD BRL CAD CHF CNY CZK DKK HKD HUF IDR ILS ISK KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY ZAR".split(
    " "
  )

function localCurrency(city) {
  const country = city.country_code
  if ("AT BE BG HR CY DE EE ES FI FR GR IE IT LT LU LV MT NL PT SI SK".split(" ").includes(country))
    return "EUR"
  return currencies.find((code) => code.startsWith(country)) || "USD"
}

function isoDate(date) {
  return date.toISOString().slice(0, 10)
}

function newTrip(city) {
  // Match the city's calendar day, including near midnight.
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: city.timezone })
  return {
    id: "",
    name: city.name + " getaway",
    cities: [city],
    notes: "",
    created: isoDate(new Date()),
    start: today,
    end: shiftDate(today, 4),
    budget: 50000,
    currency: "INR",
    activities: []
  }
}

function shiftDate(date, days) {
  return isoDate(new Date(Date.parse(date) + days * 86400000))
}

// An editable example for a first visit. It stays a draft until Save trip.
function exampleTrip() {
  const trip = newTrip(home)
  trip.budget = 75000
  trip.activities = [
    {
      id: "a",
      date: trip.start,
      start: "09:00",
      end: "11:00",
      title: "Eiffel Tower visit",
      location: "Champ de Mars",
      category: "Sightseeing",
      cost: 3200,
      notes: "Take the lift to the summit."
    },
    {
      id: "b",
      date: trip.start,
      start: "12:30",
      end: "14:00",
      title: "Lunch at Café de Flore",
      location: "Saint-Germain-des-Prés",
      category: "Food",
      cost: 2500,
      notes: ""
    },
    {
      id: "c",
      date: trip.start,
      start: "16:00",
      end: "17:30",
      title: "Seine river cruise",
      location: "Port de la Bourdonnais",
      category: "Adventure",
      cost: 1800,
      notes: ""
    },
    {
      id: "d",
      date: trip.end,
      start: "10:00",
      end: "11:00",
      title: "Airport transfer",
      location: "Paris",
      category: "Transport",
      cost: 5000,
      notes: ""
    }
  ]
  return trip
}

const state = {
  view: "dashboard",
  section: "weather",
  trip: exampleTrip(),
  newTrip: null,
  trips: [],
  drafts: [],
  stop: 0,
  favorites: places.slice(1),
  theme: "light",
  unit: "C",
  date: "",
  planDate: "",
  category: "",
  order: "early",
  modal: "",
  drag: "",
  weather: {},
  rate: {},
  compare: [],
  search: {},
  requests: {},
  skies: {},
  photos: {},
  region: "India · Highlights",
  storageError: "",
  converter: {}
}

function city() {
  return state.trip.cities[state.stop]
}

function validCity(c) {
  if (
    !c ||
    !Number.isFinite(c.latitude) ||
    !Number.isFinite(c.longitude) ||
    !Number.isInteger(c.id) ||
    typeof c.name !== "string" ||
    typeof c.timezone !== "string"
  )
    return false
  try {
    new Intl.DateTimeFormat("en", { timeZone: c.timezone })
    return true
  } catch {
    return false
  }
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
}

function validTrip(t) {
  return (
    t &&
    typeof t.name === "string" &&
    typeof t.id === "string" &&
    Array.isArray(t.cities) &&
    t.cities.length &&
    t.cities.every(validCity) &&
    validDate(t.start) &&
    validDate(t.end) &&
    t.start <= t.end &&
    currencies.includes(t.currency) &&
    Number.isFinite(t.budget) &&
    t.budget > 0 &&
    Array.isArray(t.activities) &&
    t.activities.every(
      (a) =>
        a &&
        typeof a.id === "string" &&
        validDate(a.date) &&
        typeof a.start === "string" &&
        typeof a.end === "string" &&
        Object.keys(categories).includes(a.category) &&
        Number.isFinite(a.cost)
    )
  )
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem("nextHalt"))
    if (!data) return
    if (![data.trips, data.drafts, data.favorites].every(Array.isArray)) throw Error()
    state.trips = data.trips.filter(validTrip)
    state.drafts = data.drafts.filter(validTrip)
    state.favorites = data.favorites.filter(validCity)
    state.trip =
      state.trips.find((t) => t.id === data.active) ||
      state.drafts.find((t) => t.cities[0].id === data.active) ||
      state.trip
    if (Number.isInteger(data.stop) && state.trip.cities[data.stop]) state.stop = data.stop
    if (data.theme === "dark") state.theme = "dark"
    if (data.unit === "F") state.unit = "F"
    if (
      state.trips.length !== data.trips.length ||
      state.drafts.length !== data.drafts.length ||
      state.favorites.length !== data.favorites.length
    )
      throw Error()
  } catch {
    state.storageError = "Some stored data could not be read. Only valid trips were loaded."
  }
}

function save() {
  const t = state.trip
  if (!t.id && !state.drafts.includes(t)) state.drafts.push(t)
  try {
    localStorage.setItem(
      "nextHalt",
      JSON.stringify({
        active: t.id || t.cities[0].id,
        stop: state.stop,
        trips: state.trips,
        drafts: state.drafts,
        favorites: state.favorites,
        theme: state.theme,
        unit: state.unit
      })
    )
    return true
  } catch {
    toast("Browser storage unavailable. Changes are only in this tab.", 7000)
    return false
  }
}

function resetConverter() {
  const from = state.trip.currency
  let to = localCurrency(city())
  if (from === to) to = from === "USD" ? "EUR" : "USD"
  state.converter = { from, to, amount: String(state.trip.budget) }
}

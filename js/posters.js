// Show local artwork immediately, including when offline.
const featured = { 2988507: "paris", 1850147: "tokyo", 2643743: "london", 5128581: "nyc" }

function photo(c) {
  if (featured[c.id]) return "assets/" + featured[c.id] + ".webp"

  // A decorative landscape while the photo loads. Each city has stable colours and hills.
  const hue = Math.round(c.longitude + 180)
  const peak = 715 + (c.id % 180)
  const height = 40 + Math.round(Math.abs(c.latitude))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400">
    <rect width="1200" height="400" fill="hsl(${hue},45%,96%)"/>
    <path d="M0 400 Q500 380 ${peak} ${height} Q990 360 1200 100 V400Z" fill="hsl(${hue},40%,83%)"/>
    <path d="M210 400 Q${peak} 180 880 240 T1200 ${height} V400Z" fill="hsl(${hue + 28},35%,69%)"/>
    <path d="M420 400 Q${peak} 390 1200 ${height + 90} V400Z" fill="hsl(${hue + 46},32%,51%)"/>
  </svg>`
  return "data:image/svg+xml," + encodeURIComponent(svg)
}

async function wikiPages(c, site, query, titles) {
  const url =
    "https://en." +
    site +
    ".org/w/api.php?action=query&format=json&formatversion=2" +
    "&origin=*&redirects=1&" +
    query +
    "&titles=" +
    encodeURIComponent(titles)
  const data = await request("photo" + c.id, url, "Photo unavailable")
  return data?.query?.pages || []
}

// A city name alone can point to another country. Check the coordinates too.
async function cityImage(c, site) {
  const titles = [c.name]
  for (const region of [c.admin1, c.country]) {
    if (region) titles.push(c.name + ", " + region, c.name + " (" + region + ")")
  }
  const pages = await wikiPages(
    c,
    site,
    "prop=coordinates|pageimages&piprop=name&pilicense=free",
    titles.join("|")
  )
  const match = pages.find((page) => {
    const point = page.coordinates?.[0]
    return (
      point &&
      Math.abs(point.lat - c.latitude) < 0.15 &&
      Math.abs(point.lon - c.longitude) < 0.15 &&
      /\.(jpg|jpeg|webp)$/i.test(page.pageimage)
    )
  })
  return match?.pageimage
}

async function loadPhoto(c) {
  // Only request an image once per city, even when several cards use it.
  state.posters[c.id] = { loading: true }
  let file = await cityImage(c, "wikipedia")
  if (!file) file = await cityImage(c, "wikivoyage")
  if (!file) return

  const files = await wikiPages(
    c,
    "wikipedia",
    "prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl",
    "File:" + file
  )
  const info = files[0]?.imageinfo?.[0]
  const meta = info?.extmetadata
  if (!info?.thumburl || !meta?.LicenseShortName || !info.descriptionurl?.startsWith("https://")) return

  // Artist metadata may contain markup. Keep just its text for the credit.
  const artist = document.createElement("template")
  artist.innerHTML = meta.Artist?.value || ""
  const image = new Image()
  image.src = info.thumburl
  await image.decode()
  return {
    url: image.src,
    city: c.name,
    source: info.descriptionurl,
    author: artist.content.textContent.trim() || "See file credits",
    license: meta.LicenseShortName.value,
    licenseUrl: meta.LicenseUrl?.value
  }
}

function displayPosters() {
  const credits = {}
  document.querySelectorAll("[data-poster]").forEach((element) => {
    const id = element.dataset.poster
    const picture = state.posters[id]
    if (!picture?.url) return
    if (!element.classList.contains("has-photo")) {
      element.classList.add("has-photo")
      if (element.classList.contains("postcard")) {
        const image = new Image()
        image.src = picture.url
        image.alt = ""
        element.append(image)
        const link = document.createElement("a")
        link.className = "photo-credit"
        link.href = picture.source
        link.target = "_blank"
        link.rel = "noopener"
        link.title = picture.author + " · " + picture.license
        link.innerHTML = icon("camera") + " Photo credit"
        element.append(link)
      } else if (element.tagName === "IMG") element.src = picture.url
      else element.style.backgroundImage = `url("${picture.url}")`
    }

    const license = picture.licenseUrl?.startsWith("https://") ? picture.licenseUrl : picture.source
    credits[id] =
      `<a href="${esc(picture.source)}" target="_blank" rel="noopener">${esc(picture.city)} photo</a>
      by ${esc(picture.author)} · <a href="${esc(license)}" target="_blank" rel="noopener">${esc(picture.license)}</a>`
  })
  byId("credits").innerHTML = Object.values(credits).join("<br>")
}

function loadPosters(retry = false) {
  const cities = [...state.favorites]
  if (state.view === "dashboard") cities.unshift(city())
  if (state.view === "compare") cities.push(...state.compare.map((item) => item.city))
  if (state.view === "saved") cities.push(...state.trips.map((t) => t.cities[0]))
  displayPosters()
  cities.forEach(async (c) => {
    const cached = state.posters[c.id]
    if (featured[c.id] || cached?.loading || cached?.url || (cached && !retry)) return
    try {
      state.posters[c.id] = (await loadPhoto(c)) || { error: true }
      displayPosters()
    } catch {
      // A failed image download must never interrupt the weather or itinerary.
      state.posters[c.id] = { error: true }
    }
  })
}

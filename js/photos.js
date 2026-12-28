// Wikipedia's free API can find articles around the city selected in Open-Meteo.
const query = "/w/api.php?action=query&format=json&formatversion=2&origin=*"
const wikipedia = "https://en.wikipedia.org" + query
const commons = "https://commons.wikimedia.org" + query

function photoCandidates(pages, cityName) {
  const name = cityName.toLowerCase()
  const skip = ["collage", "montage", "mosaic", "logo", "portrait", "stamp", "flag",
    "map ", "metro station", "painting", "protest"]
  const wide = pages.filter((page) => {
    const image = page.original
    if (!image || !page.pageimage || image.width < 800 || image.width < image.height * 1.15) return false
    const file = page.pageimage.toLowerCase()
    if (!file.endsWith(".jpg") && !file.endsWith(".jpeg") && !file.endsWith(".webp")) return false
    const label = file.replaceAll("_", " ") + " " + page.title.toLowerCase()
    return !skip.some((word) => label.includes(word))
  })

  // Try the city's own article first, then nearby landmarks and named views.
  const city = wide.filter((p) => p.title.split(",")[0].toLowerCase() === name)
  const places = [
    "fort", "palace", "castle", "tower", "bridge", "cathedral", "temple", "mosque",
    "lake", "beach", "waterfall", "garden", "monument", "museum", "square", "harbour",
    "skyline", "cityscape", "darwaza", "park", "mandir", "ghat", "valley"
  ]
  const landmarks = wide.filter((p) => {
    const label = (p.title + " " + p.pageimage).toLowerCase()
    return places.some((word) => label.includes(word))
  })
  const named = (p) => p.pageimage.replaceAll("_", " ").toLowerCase().includes(name)
  const choices = [...city, ...landmarks.filter(named), ...landmarks, ...wide.filter(named)]
  const files = choices.map((p) => "File:" + p.pageimage.replaceAll("_", " "))
  return files.filter((file, i) => files.indexOf(file) === i).slice(0, 6)
}

async function findPhotos(c) {
  const slot = "photo" + c.id
  const location = "&generator=geosearch&ggscoord=" + c.latitude + "%7C" + c.longitude
  const details = "&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280" +
    "&iiextmetadatafilter=Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions"

  const nearby = await request(slot, wikipedia + location +
    "&ggsradius=5000&ggslimit=50&prop=pageimages&piprop=name|original&pilimit=50&pilicense=free",
    "No nearby photos")
  if (!nearby || nearby.error) return []

  let files = photoCandidates(nearby.query?.pages || [], c.name)
  let pages
  if (files.length) {
    const url = wikipedia + details + "&titles=" + encodeURIComponent(files.join("|"))
    const result = await request(slot, url, "Photo unavailable")
    pages = result?.query?.pages || []
  } else {
    // Smaller towns may have geotagged Commons photos but no illustrated article.
    const url = commons + location + "&ggsnamespace=6&ggsradius=3000&ggslimit=15" + details
    const result = await request(slot, url, "Photo unavailable")
    pages = result?.query?.pages || []
    const photos = pages.map((p) => ({
      title: p.title, pageimage: p.title.slice(5), original: p.imageinfo?.[0]
    }))
    files = photoCandidates(photos, c.name)
  }
  // The API can return the files in a different order.
  return files.map((file) => pages.find((p) => p.title === file)).filter(Boolean)
}

// Credits can contain HTML links. Read just the text and escape it like other API text.
function photoCredit(info) {
  const meta = info?.extmetadata
  if (!meta || meta.Restrictions?.value) return
  const licence = meta.LicenseShortName?.value
  const link = meta.LicenseUrl?.value?.replace("http://", "https://")
  if (!link?.startsWith("https://creativecommons.org/")) return
  if (licence !== "CC0" && !licence?.startsWith("CC BY ") && !licence?.startsWith("CC BY-SA ")) return
  if (!info.descriptionurl?.startsWith("https://commons.wikimedia.org/wiki/File:")) return
  if (!info.thumburl?.startsWith("https://thumb.wikimedia.org/") &&
      !info.thumburl?.startsWith("https://upload.wikimedia.org/")) return
  const text = document.createElement("template")
  text.innerHTML = meta.Attribution?.value || meta.Artist?.value || ""
  const author = text.content.textContent.trim()
  if (!author) return
  return `${esc(author)} · <a href="${esc(link)}" target="_blank" rel="noopener">${esc(licence)}</a>`
}

async function loadCityPhoto(c) {
  if (cityPoster(c) || state.photos[c.id]) return
  state.photos[c.id] = { loading: true }
  const pages = await findPhotos(c)
  for (const page of pages) {
    const info = page.imageinfo?.[0]
    const credit = photoCredit(info)
    if (!credit) continue
    // Keep the weather background until a photograph has actually loaded.
    const image = new Image()
    image.src = info.thumburl
    try {
      await image.decode()
    } catch {
      continue
    }
    if (Object.values(state.photos).some((photo) => photo.file === page.title)) continue
    state.photos[c.id] = { url: image.src, file: page.title }
    const credits = byId("photoCredits")
    credits.hidden = false
    const row = document.createElement("div")
    row.innerHTML = `<a href="${esc(info.descriptionurl)}" target="_blank" rel="noopener">${esc(c.name)} · ${esc(page.title.slice(5))}</a> — ${credit}`
    credits.append(row)
    paintPosters()
    return
  }
  // A later visit or refresh can try again. Weather and trip tools still work.
  delete state.photos[c.id]
}

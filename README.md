# NextHalt

[Open the live app](https://rawshadow.github.io/NextHalt-Planner/) · [GitHub repository](https://github.com/RawShadow/NextHalt-Planner) · [Three-day viva guide](docs/VIVA.md)

NextHalt is a travel planner built with HTML, CSS and vanilla JavaScript. It combines a weather dashboard, a currency converter and a day-wise itinerary on one page.

## Problem

Trip planning often involves separate tabs for weather, exchange rates, schedules and expenses. A change to one activity can affect both the day's timing and the budget. NextHalt keeps those calculations together and saves the plan in the browser.

## Run locally

Download and extract the repository. Open `index.html` in a modern browser or open the folder in VS Code and use Live Server. No build, npm install, account or API key is required. For consistent browser storage, use the same URL each time. The hosted app and a local copy have separate storage.

The first visit opens an editable five-day Paris draft with sample activities and an INR budget. Tokyo, London and New York are starter favourites. Weather and rates are fetched live. Use **Saved trips → New trip** for a blank trip at the current destination.

## Features

- Switch between **Weather**, **Itinerary**, **Budget** and **Details** below the city image. Open the menu beside the NextHalt logo for Explore, favourites, full trip tools and Settings.
- Search for a destination and choose a matching city, region and country. Press `/` for global search and Escape to dismiss results.
- See a city postcard on the dashboard, in saved trips, in favourites and in comparisons. Follow **Photo credit** to the original file or check the footer for the creator and licence.
- See current temperature, apparent temperature, condition, wind, humidity, precipitation probability, sunrise and sunset. Switch between Celsius and Fahrenheit. Open a forecast day for its details and an activity shortcut.
- Choose a trip day to see its schedule and highlight the matching forecast. **Outdoor time** looks for an available two-hour window between 08:00 and 18:00 local time. **Use this time** fills the date and hours without saving an activity until you confirm.
- Click the city heading to see the map, local clock, time zone, coordinates, population and region.
- Set a trip budget and convert amounts between supported currencies. See the rate and its publication date.
- Save a trip with dates, name, activities, stops and notes. Open, rename, reschedule, duplicate or delete it. Edits to an open saved trip persist automatically.
- Add, inspect, edit and delete activities. Each has a date, time range, location, category, estimated cost and optional notes. Sort by start time and filter by date and category. Day totals cover the visible entries.
- Check the total cost, remaining budget, percentage used and average daily cost. Expand the category breakdown. The budget counts each activity's estimate once. The average divides the total by all calendar days, including days without activities.
- Refresh data from the header. Empty results, failed requests and loading states have separate messages. Failed remote requests have retry buttons.

## Advanced features

| Feature | Where to try it |
| --- | --- |
| Destination comparison | Compare two cities with independent weather, local times, temperature ranges on one scale and converted budgets. |
| Debounce and request cancellation | Type quickly in a search field. The app waits 350 ms and cancels the previous search. |
| Conflict detection | Try overlapping two activities on the same date. |
| Multiple destinations | In Itinerary, add a stop and click its name to switch dashboards. |
| Export and print | Use the download and printer icons in Itinerary. Export produces a JSON copy. Print shows all activities. |
| Dark mode | Use the moon icon or Settings. |
| Budget analytics | Open Budget for the daily average and category totals. |
| Weather-based suggestions | Click a day in the forecast. |
| Drag and drop | Drag an activity onto another on the same date to exchange time slots. On touch devices use Edit. |
| Map | Open the city heading for an embedded OpenStreetMap view. |
| Favourites | Click the heart beside the destination. |
| Duplicate trip | Use the copy icon in Saved trips. |

## APIs and attribution

| Source | Use |
| --- | --- |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) and [GeoNames](https://www.geonames.org/) | City search, region, country code, coordinates, population and time zone |
| [Open-Meteo Forecast](https://open-meteo.com/en/docs) | Current conditions, hourly rain probability and seven local forecast days |
| [Frankfurter](https://frankfurter.dev/) | Latest reference exchange rates using the v1 endpoint |
| [MediaWiki PageImages](https://www.mediawiki.org/wiki/API:Pageimages) and [Imageinfo](https://www.mediawiki.org/wiki/API:Imageinfo) | Find free city photographs through English Wikipedia and Wikivoyage, then load their Wikimedia thumbnails and credits |
| [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | Map embed and map link |

Open-Meteo and GeoNames data are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Values are rounded for display, weather codes are labelled and temperatures can be converted to Fahrenheit. This is an educational, non-commercial project. [Artwork, icons and font credits](docs/artwork.md).

## How the code works

- **DOM** — `index.html` provides the main containers. `js/views.js` builds the current view from state. `js/api.js` creates search buttons with `createElement` and `append`. Other lists use `map` and `join` to build HTML. Dynamic text is escaped. `js/app.js` handles clicks with `closest("[data-action]")`, so newly created buttons work without attaching listeners again.
- **Asynchronous JavaScript** — `request` awaits `fetch` and JSON parsing, checks the HTTP status and catches failures. Weather and rate requests start independently. Each result updates its own panel. An AbortController cancels outdated requests and a 12-second timeout prevents permanent loading.
- **City posters** — `js/posters.js` checks candidate article coordinates against Open-Meteo, reads the image and licence metadata, then updates only elements with the matching city ID. The current tab remembers successful photos and skips duplicate requests. The refresh button retries missing photos. Only destination names and their regions are used for article searches.
- **Storage** — `js/state.js` keeps one state object. `save` converts trips, drafts, active selection, favourites, theme and unit to JSON under `nextHalt`. `restore` checks the stored shapes and recovers valid entries. Live weather and rates are requested again. No trip details are uploaded to a database.
- **Validation** — `js/forms.js` checks required fields, numeric amounts, dates, start/end times and activity conflicts. The converter rejects identical or missing currencies. Invalid submissions leave the modal open with feedback. Dates outside the plan extend it when adding an activity. Editing a trip's start date shifts its activities together.
- **Responsive layout** — The dashboard uses one section at a time. The city stays in view when switching sections. CSS Grid and Flexbox let the converter and budget stack on phones. Forecast days scroll horizontally and dialogs scroll within the viewport.

## Screenshots

![Paris dashboard](docs/dashboard.png)

[City artwork](docs/featured.png) · [Destination comparison](docs/comparison.png) · [Mobile dashboard](docs/mobile.png) · [Outdoor time](docs/time.png) · [Dark mode](docs/dark.png)

## Known limitations

- Search, weather, maps and exchange rates require internet access. Forecasts cover the next seven days, even for trips scheduled further ahead. A current weather code and a daily maximum precipitation probability come from separate fields.
- The budget uses estimates in a single currency. Changing the budget currency relabels existing costs. Use the converter separately to calculate new values. The latest rate can be from an earlier business day. Locations without a recognised supported currency default to USD.
- A trip shares one itinerary across stops. Use the location field for the stop. Activities cannot cross midnight. Split an overnight plan into separate dates.
- Browser storage is local to this device, profile and site. Clearing site data removes plans. JSON export is one-way. Avoid entering private information on a shared computer.
- Paris, Tokyo, London and New York each have a custom AI-generated scene. Other cities use a matching photo when one is available. Some towns lack a suitable article, location data or image. A decorative landscape based on the city ID and coordinates appears during loading and stays if the lookup fails. Photos are cropped to fit the postcard.
- The outdoor suggestion compares hourly rain probabilities for the selected city. It skips booked times and past hours. It cannot guarantee dry weather or account for travel time between activities.

## Future improvements

Add JSON import, allow separate actual and estimated spending, assign activities to individual stops and add illustrated posters for more destinations.

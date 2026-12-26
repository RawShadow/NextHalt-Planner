# NextHalt • Three-day viva preparation

## Your 30-second introduction

“NextHalt helps me choose a destination, check its weather and plan a trip within a budget. I use three free API endpoints for city search, forecasts and currency rates. I store my itinerary in the browser. A single state object connects the different screens. When I change an activity, JavaScript updates the list and recalculates my spending without reloading the page.”

Practise explaining this in your own words. Open the code beside the running app and trace one example each day.

## Day 1 — DOM, events and arrays

1. Open `index.html`. The deferred scripts run in order after the HTML has been parsed. Find `main`, `dialog` and `toast`.
2. Read `state` in `js/state.js`. Find the current view, current trip, list of activities and theme. Open the bottom of `js/app.js` to see how the app starts.
3. Open the Itinerary tab. In `js/views.js` follow `updateDashboard → itinerary → activityCard`. The current state supplies the values that go inside the HTML.
4. Click Add activity. In `js/app.js` inspect the document click listener. A click on the plus icon bubbles upward. `closest("[data-action]")` finds its button. The action tells the listener which function to call. This is event delegation.
5. Add an activity worth ₹500. Find `cost` and predict the new total before clicking Save.

| Method | Example to explain |
| --- | --- |
| `map` | Turn each forecast date into a card. |
| `filter` | Keep only activities matching the selected day and category. |
| `find` | Locate one saved trip, activity or conflicting time slot. |
| `sort` | Order the filtered copy by date and time. Sorting changes that copy. |
| `reduce` | Start at zero and add each cost to the running sum. |

**Practice change** — Change the starter budget in `exampleTrip`. Use a fresh browser profile to see it because already stored trips keep their own budget.

**Viva question** — What is a higher-order function? A function that receives or returns a function. For example, `filter` accepts a callback that decides whether to keep an item.

## Day 2 — Forms, validation and storage

Read `activityForm`, `submitModal` and `saveActivity` in `js/forms.js`. Follow one submission.

1. The submit listener calls `preventDefault()` to stop the browser from navigating.
2. `FormData` reads named inputs. `Object.fromEntries` turns the pairs into an object. Most input values start as strings, so cost needs `Number`.
3. Validate the inputs, find any conflict, then update the activities array. An edit keeps the same ID.
4. `changed` calls `save` and `render`. The totals come from the current array so deleting an activity also updates the budget.

### Draw the overlap test

Suppose the first activity is 10:00–12:00. For the same date, two activities overlap when both conditions are true.

```js
newStart < oldEnd && newEnd > oldStart
```

11:00–13:00 conflicts. 12:00–13:00 is allowed. The application compares fixed-width 24-hour time strings, so 09:00 sorts before 10:00. It ignores the activity being edited.

### Explain storage

Open DevTools → Application → Local Storage. Find `nextHalt`. The browser stores strings. `JSON.stringify` serialises the trip data and `JSON.parse` reads it back. `try/catch` handles unreadable JSON. After a reload the app selects the last trip and fetches weather again. Duplicating a trip uses a separate JSON copy so changing one activities array leaves the other alone.

**Practice change** — Add a new category in `categories` using the existing `tickets` icon. Check the activity form, filter and budget breakdown.

**Viva question** — Which functions have side effects? `cost(items)` only returns a number. `save()` writes to browser storage and `render()` changes the DOM. Those changes are side effects.

## Day 3 — APIs and the live demonstration

Open DevTools → Network → Fetch/XHR. Type “Nagpur” and choose India.

1. The input handler first checks for an exact local match. It also starts a 350 ms timer for online results. Typing again clears it. This is debouncing.
2. Geocoding turns the city name into several places. The result buttons carry their indexes in `data-id`.
3. Selecting a result starts weather and exchange-rate requests independently. The weather URL uses latitude and longitude. The currency URL uses the base and target codes.
4. `fetch` returns a Promise. `await` pauses that async function until the Promise settles. Other events still work. `response.json()` also returns a Promise.
5. `request` checks `response.ok` because HTTP errors such as 404 can still produce a response. Failed requests display a retry control. A newer request cancels the old one using `AbortController`.
6. `js/weather.js` translates numeric codes and builds forecast buttons. `conversionResult` multiplies the amount by the returned rate. For example, a hypothetical rate of 0.01 EUR per INR turns ₹500 into €5.

**Practice change** — Change the debounce delay to 1,000 ms, watch Network, then change it back. Switch Network to Offline, refresh the data using the app button, restore the connection and click Retry.

### Two-minute demo order

- Search Paris, select France, show the clock, weather and a forecast day.
- Choose the second forecast day and click **View this day** to open its itinerary. Click **Outdoor time** and then **Use this time** to prefill an activity.
- Open **Budget**, enter an INR amount and convert it to EUR. Point out the rate date.
- Save the trip and add a free time slot. Try a conflicting activity to demonstrate validation.
- Use **View full itinerary** to edit a cost and filter by category. Open Budget from the menu to show the updated progress bar.
- Compare Paris with London. Duplicate the trip, reopen it, switch theme and refresh.
- Explain the limitations. Local data belongs to one browser. Weather covers the upcoming week. Expenses are estimates.

### Short answers for follow-up questions

- **Why vanilla JavaScript?** The site needs DOM updates, forms, arrays, timers, fetch and local storage. These are built into browsers.
- **Why a single page?** Each navigation click changes `state.view` and redraws the workspace. The active trip stays in memory.
- **How do you stop user text becoming HTML?** `esc` converts special characters to HTML entities. Validation messages use `textContent`.
- **How does the local clock work?** The browser formats the current time using the destination's time zone. A timer refreshes it every 15 seconds.
- **Why can Paris show rain and a low percentage?** The current weather code describes conditions now. The percentage is a separate daily forecast field.
- **Which parts go beyond the basic syllabus?** Browser storage, request cancellation, native dialogs, date formatting, file export, maps and drag events. Learn the main flow first. Each of these features is isolated in a short function or listener.

### How to explain the redesigned screens

**Why does a day button change two sections?** The button holds an ISO date in its `data-id`. One click listener copies that date into `state.planDate`. The itinerary filters activities by that date. The forecast checks for the same date and CSS highlights the match. Trips can last longer than a week, so some trip dates have no forecast.

**How does Outdoor time work?** Find `drySlot` in `js/weather.js`. A loop checks two-hour windows beginning on the hour from 08:00 through 16:00 in the destination's time zone. It skips past hours, missing observations and activities that would overlap. For each remaining window, `Math.max` picks the higher hourly rain probability. The smallest such value wins, with the earliest window winning a tie.

Try it on paper. Three consecutive hours have rain chances of 40%, 10% and 20%. The first pair scores 40 and the second pair scores 20. The app chooses the second pair. This score compares the hourly forecasts. It cannot tell us the probability of rain over the full two hours.

**How do the temperature bars work?** In `temperatureRanges`, the smallest low across both cities marks the left edge and the largest high marks the right. A bar's left offset and width are simple percentages. On a scale from 10 to 30 degrees, a 15 to 25 degree day starts at 25% and spans 50%. Changing the display unit keeps those proportions.

**How do the tabs work?** Every tab has a `data-id`. The click listener reads it, sets `state.section` and calls `updateDashboard()`. This replaces the contents of `#workspace` while leaving the city banner in place. The weather request can finish on another tab, so `updateWeather` checks which elements exist before changing them.

**How is the postcard built?** Open Explore and choose a collection. `posterCards` uses `filter` to select places in that group and `map` to turn each one into a button. The app stores 74 [credited photographs](https://rawshadow.github.io/NextHalt-Planner/docs/photos.html) from Wikimedia Commons as local WebP files under `assets/posters`. The clock, live conditions and buttons are HTML.

### Show the same landmark in different weather

Open the [interactive poster preview](https://rawshadow.github.io/NextHalt-Planner/docs/preview.html) or open `docs/preview.html` locally. Keep Mumbai selected, pick Night and switch from Clear to Thunderstorm. The preview uses sample choices and leaves your live forecast and trips alone.

**A short viva answer** — “JavaScript reads the weather code and sets a data attribute on the poster. For rain, CSS puts a repeating pattern of drops over the photo. Keyframes move that pattern down and to the left. The browser repeats the animation while the photo stays still.”

1. In `js/api.js`, `loadWeather` receives the current conditions, sunrise and sunset. `showSky` stores the values by city ID.
2. In `js/posters.js`, `posterLight` compares times as minutes. For example, 18:30 is 1,110 minutes and 18:00 is 1,080. A difference of 30 minutes is inside the 45-minute dusk window. Sunrise works the same way for dawn.
3. In `paintPosters`, `element.dataset.light = "night"` means the HTML gets `data-light="night"`. The second attribute, `data-weather`, might be `rain`.
4. In `posters.css`, find `[data-light="night"]` and `[data-weather="rain"]`. CSS places a colour gradient over the original picture and draws a repeating rain pattern. The title stays above both.

The clock checks the light every 15 seconds. The active view checks for fresh weather every 15 minutes while visible. The refresh button can request it sooner.

### Explain the animation in one minute

1. Select **Rain** in the preview. Inspect the poster in DevTools and find `data-weather="rain"`. In the live app, weather code 63 produces the same attribute.
2. In `posters.css`, `::after` adds a decorative layer without creating a separate HTML element for every drop. The rule `animation: rain 1.6s linear infinite` names the keyframes, sets the duration, keeps the speed constant and repeats the cycle.
3. Find `@keyframes rain`. The tile is 146 pixels wide and 108 pixels high. It moves one tile left and four tiles down (432 pixels). The end looks like the start, so there is no jump.
4. Switch to **Snow**, then **Cold and dry**. Snow uses two sizes of flakes that drift down at different speeds. A cold temperature alone never starts snowfall.
5. Choose **Thunderstorm** and wait about four seconds. The sky lights up once per 14-second cycle on the large poster. Clouds and fog use a slow sideways movement. The device's reduced-motion preference disables the animations.

**How does search handle Bangalore?** In `js/api.js`, `localMatches` treats “Bangalore” as “Bengaluru”. It shows matching entries from the gallery immediately. After the debounce delay, the Open-Meteo geocoder supplies other results. The loop skips duplicate IDs. Selecting Goa uses Panjim's coordinates, so the app labels the weather location.

**Why use an ID?** Many cities share a name. In `js/posters.js`, `cityPoster` uses `find` to look up the selected ID. Paris in France has an Eiffel Tower poster. Paris in Texas uses its local weather. The `data-poster` attribute keeps a late weather response from updating another city's banner.

**What if a place has no custom poster?** Search Nagpur. In `loadWeather`, Open-Meteo supplies the current weather code, Celsius temperature and day or night flag. `weatherPoster` uses conditions to choose an image. For example, code 95 means a thunderstorm. Clear conditions at 4°C use winter. Clear conditions at 20°C use sunshine during the day and stars at night. Celsius stays the same in the API response when the user switches to °F.

**What if the weather request fails?** The landmark stays visible without effects. Other places show a neutral landscape. The weather panel offers Retry. Try switching DevTools to Offline and back.

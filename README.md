# Surprise Blotter

A free local news site for Surprise, Arizona. Live at https://surprise-blotter.vercel.app. Every push to `main` deploys.

## Where things live

| File | What it is | Who edits it |
| --- | --- | --- |
| `data/content.json` | All news content. | The hourly task and Korey. |
| `index.html` | The page shell: layout, headings, fixed copy. | Rarely. |
| `js/site.js` | Draws `content.json` into the page. Routing, filters, forms. | Rarely. |
| `css/site.css` | Styles. | Rarely. |
| `api/` | Signup and unsubscribe functions. | Rarely. |
| `scripts/validate.js` | Checks `content.json`. | Rarely. |

Routine updates touch `data/content.json` only.

## Before every push

```
npm run validate
```

It must print `content.json OK`. If it lists problems, fix them first. A broken `content.json` leaves the site with no items.

## Writing rules for every text field

- Plain text only. No HTML.
- The one piece of markup allowed is a link, written `[link text](https://full.address)`. It works in `summary`, `text`, `note`, `unknown`, `help` and the home lead `text`.
- No em dashes. Use a comma, a colon or a new sentence.
- Dates in `date` fields are always `YYYY-MM-DD`. The site formats them for display.
- Lists show in the order they are written. Put the newest item first.

## Editorial rules

- Every item links to its source.
- Summaries come only from public records and official announcements, or are short original summaries of free news stories with attribution.
- Original reporting by local newsrooms goes in `elsewhere` only: a neutral one-line topic, the outlet, the date and the link. Never restate their facts or figures.
- No names of private people, victims or minors.
- No safe or unsafe ratings for neighborhoods.
- Police statements are labeled as police statements ("Police said ...").
- Open investigations carry an `unknown` line.
- Never use social media posts, neighborhood apps or crime-aggregator sites as sources.

## The content format

`data/content.json` is one object with these keys.

### `checked`

The date the items were last checked against their sources, `YYYY-MM-DD`. Shows in the masthead, the About view and the footer.

### `corrections`

A list of plain-text correction notes. Leave it as `[]` when there are none and the site says "none to date."

### `home.lead`

The gold card at the top of Home.

```json
{ "title": "Next vote: Tue, Jan. 5", "text": "One or two sentences.", "linkText": "See the agenda and how to speak" }
```

The link always goes to City Hall.

### `blotter` and `archive`

Same shape. `blotter` holds the last 30 days, newest first. Move older items to the top of `archive` instead of deleting them. The first three `blotter` items show on Home.

```json
{
  "date": "2026-12-21",
  "category": "traffic",
  "status": "Under investigation",
  "title": "Headline",
  "summary": "Two to four plain sentences.",
  "unknown": "the cause, and how many vehicles were involved.",
  "source": { "name": "Arizona's Family", "url": "https://..." }
}
```

- `category`: one of `police`, `traffic`, `weather`, `community`, `civic`. It sets the tag color and which filter button shows the item.
- `label` (optional): replaces the tag text, for example `"Police notice"`.
- `status`: short tag such as `Resolved`, `Under investigation`, `Official notice`, `Ongoing`, `Tips requested`.
- `unknown` (optional): shown as "Still unknown: ...". Required whenever the status mentions an investigation. Start it lowercase and end with a period.
- `help` (optional): shown as "You can help: ...". Use it for official tip lines. An item shows `unknown` or `help`, not both.

### `where`

The "Where it happened" list on the Blotter view. Cross streets only, never a home address.

```json
{ "place": "163rd Avenue near Dixileta Drive", "date": "2026-12-21", "note": "Multi-vehicle crash, two hospitalized" }
```

### `tools`

The official safety tool links under "Where it happened". These rarely change.

### `cityHall`

The cards on the City Hall view.

```json
{
  "date": "2026-12-21",
  "topic": "Water",
  "big": "15 months",
  "title": "Headline",
  "summary": "Plain sentences from the city record.",
  "posted": "Posted Dec 21",
  "sources": [ { "name": "City of Surprise", "url": "https://..." } ],
  "home": true
}
```

- `big` (optional): one large figure above the headline.
- `posted`: the text before the source link, such as `Posted Dec 21` or `City project page`.
- `sources`: one or more links.
- `home` (optional): `true` puts the item in the "From City Hall" card on Home. Keep exactly three items marked.

### `agendas`

The boxes at the top of City Hall. The first is the upcoming meeting (`"past": false`, gold border). Past meetings use `"past": true`.

```json
{
  "title": "On the agenda: Tue, Jan. 5, 6 p.m.",
  "past": false,
  "items": [ { "label": "Vote:", "text": "Resolution 2027-09, ..." } ],
  "note": "Read from the city's posted agenda on Dec. 31. Agendas can be amended. [Open the agenda](https://...)"
}
```

`label` is the bold lead-in and includes its own punctuation. `note` must link to the posted agenda.

### `meetings`

The "Speak up" list on City Hall, soonest first.

```json
{ "date": "2027-01-05", "time": "6 p.m.", "title": "Regular City Council Meeting", "url": "https://...", "note": "One line." }
```

- `canceled` (optional): `true` strikes the title through. A canceled meeting may leave out `url`.
- `day` (optional): replaces the date text the site builds from `date`.

### `events`

The Events view, soonest first.

```json
{ "date": "2027-01-16", "time": "8 a.m. to noon", "title": "Event name", "url": "https://...", "place": "Where, plus any short detail." }
```

- `day` (optional): replaces the date text, for ranges such as `"Jan 4 to 13"`. Keep `date` as the first day.
- `home` (optional): `true` puts the event in the "Coming up" card on Home. Keep exactly three marked. To shorten what Home shows, use an object instead: `{ "title": "Shorter name", "place": "Short place" }`. `"place": ""` hides the place on Home.

### `elsewhere`

Pointers to original reporting by local newsrooms. Link only.

```json
{ "topic": "A mid-year amendment to the city budget", "outlet": "The Surprise Standard", "when": "Dec 11", "url": "https://..." }
```

`topic` is one neutral line naming the subject. No figures, no findings, no quotes from the story.

## Views and links

`#home`, `#city-hall`, `#blotter`, `#events`, `#about`, `#privacy`. The not-affiliated notice sits above all of them in `index.html` and must stay there.

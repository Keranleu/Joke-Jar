# Joke Jar

Joke Jar helps students find icebreakers for meetings. Get a random joke on **Home** and save it to a shared collection. **Saved jokes** lists the newest jokes first and shows how many belong to each category. **About** explains how to use the app and where the jokes come from.

**Target browsers** include current Chrome, Edge, Firefox and Safari on desktop, Safari on iOS and Chrome on Android.

[Developer manual](#developer-manual)

## Developer manual

### Install and run

1. Install Node.js 24.x and run `npm ci` in the directory containing `package.json`.
2. For a new Supabase project, enable the Data API and run the [database schema](docs/database.md).
3. Create a local `.env` beside `index.js`. Set `SUPABASE_URL` to the base project URL ending in `.supabase.co` and `SUPABASE_KEY` to a server-only secret key. Keep this file private.
4. Run `npm start` and open [localhost on port 3000](http://localhost:3000). Set `PORT` to change the port. Vercel uses the exported Express app and the same two Supabase variables.

### Design

The app adapts Professor Dash [Week 13 starter](https://github.com/anmoldash98/inst377-week13-sampleapp-fa26/tree/0664cf2747bb722648109509bff168d6ef70b8cf). Express handles all data requests so the database key stays on the server. A single shared table lets club members use the collection without accounts. The pages in `public/` use Fetch, Toastify for save confirmations and Chart.js for category totals. Both libraries load from jsDelivr.

### Server API

| Request | Behavior |
| --- | --- |
| `GET /api/joke` | Tries the Official Joke API, then JokeAPI. Returns a joke with an ID, category, setup, punchline and a signature when configured. Returns 502 if both providers fail. |
| `POST /api/saved-jokes` | Accepts the complete generator response as JSON. Verifies the signature and saves the joke. Returns 201 on success, 400 for altered content or 409 for a duplicate ID. |
| `GET /api/saved-jokes` | Returns a JSON array of saved jokes, newest first. An empty collection returns `[]`. |

The collection routes return 503 for missing settings and 500 for database errors.

### Tests

Run `npm test` to check the server and browser JavaScript syntax. With the server running, get a new joke and save it. Open **Saved jokes** and refresh. Confirm the joke appears once and its category count increased by one.

### Known limitations and roadmap

Refresh to see other visitors saves. The list and chart currently cover one Supabase response. As the collection grows, I can imagine this breaking. You cannot delete saved jokes. Jokes saved are not unique and you can see the jokes other people saved (including mine).

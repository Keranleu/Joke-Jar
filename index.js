const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { createHmac } = require('node:crypto');
require('dotenv').config({ quiet: true });

const app = express();
const port = process.env.PORT || 3000;
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_KEY;
const supabase = url && key ? createClient(url, key) : null;

app.use(express.json({ limit: '16kb' }));
app.use(express.static(__dirname + '/public'));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Only save the text the server actually received from a joke provider.
function signJoke(joke) {
  const fields = [joke.id, joke.category, joke.setup, joke.punchline];
  return createHmac('sha256', key).update(JSON.stringify(fields)).digest('hex');
}

async function requestJoke(endpoint, source, timeout) {
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error('Joke service unavailable');

  // The providers use different field names and can share numeric IDs.
  const data = await response.json();
  const category = data.category || data.type;
  const punchline = data.punchline || data.delivery;
  if (!Number.isInteger(data.id) || !category || !data.setup || !punchline) {
    throw new Error('Incomplete joke');
  }
  return { id: source + ':' + data.id, category, setup: data.setup, punchline };
}

app.get('/api/joke', async (req, res) => {
  let joke;
  try {
    joke = await requestJoke('https://official-joke-api.appspot.com/random_joke', 'official', 3500);
  } catch {
    joke = await requestJoke('https://v2.jokeapi.dev/joke/Any?type=twopart&safe-mode', 'jokeapi', 8000);
  }
  if (supabase) joke.signature = signJoke(joke);
  res.json(joke);
});

app.use('/api/saved-jokes', (req, res, next) => {
  if (!supabase) return res.status(503).json({ message: 'The collection is unavailable.' });
  next();
});

app.get('/api/saved-jokes', async (req, res) => {
  const { data, error } = await supabase.from('saved_jokes')
    .select('id, category, setup, punchline')
    .order('saved_at', { ascending: false });

  if (error) return res.status(500).json({ message: 'Could not load saved jokes.' });
  res.json(data);
});

app.post('/api/saved-jokes', async (req, res) => {
  const { id, category, setup, punchline, signature } = req.body || {};
  const joke = { id, category, setup, punchline };
  if (signature !== signJoke(joke)) {
    return res.status(400).json({ message: 'Get a new joke before saving.' });
  }

  const { error } = await supabase.from('saved_jokes').insert(joke);
  if (error?.code === '23505') {
    return res.status(409).json({ message: 'This joke is already saved.' });
  }
  if (error) return res.status(500).json({ message: 'Could not save this joke.' });
  res.status(201).json(joke);
});

app.use((error, req, res, next) => {
  if (req.path === '/api/joke') {
    return res.status(502).json({ message: 'Could not get a joke. Please try again.' });
  }
  res.status(error.status || 500).json({ message: 'Could not process the request.' });
});

if (require.main === module) {
  app.listen(port, () => console.log('Joke Jar is running at http://localhost:' + port));
}
module.exports = app;

const getButton = document.getElementById('get');
const saveButton = document.getElementById('save');
const feedback = document.getElementById('feedback');
const chart = document.getElementById('chart');
let currentJoke;
let savedJokes = [];

async function getJoke() {
  getButton.disabled = true;
  getButton.textContent = 'Loading…';
  saveButton.disabled = true;
  feedback.textContent = '';

  try {
    const response = await fetch('/api/joke');
    if (!response.ok) throw new Error();
    currentJoke = await response.json();
    document.getElementById('category').textContent = currentJoke.category;
    document.getElementById('setup').textContent = currentJoke.setup;
    document.getElementById('punchline').textContent = currentJoke.punchline;
  } catch {
    feedback.textContent = 'Could not get a joke. Please try again.';
  }

  getButton.disabled = false;
  getButton.textContent = 'Get a joke';
  updateSaveButton();
}

function updateSaveButton() {
  if (!currentJoke) return;
  const saved = savedJokes.some(joke => joke.id === currentJoke.id);
  saveButton.textContent = saved ? 'Saved' : 'Save joke';
  saveButton.disabled = saved || !currentJoke.signature;
}

async function saveJoke() {
  getButton.disabled = true;
  saveButton.disabled = true;
  feedback.textContent = '';

  try {
    const response = await fetch('/api/saved-jokes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentJoke)
    });
    const result = await response.json();
    if (response.ok || response.status === 409) {
      const text = response.ok ? 'Joke saved.' : result.message;
      if (window.Toastify) {
        Toastify({ text, duration: 2400, gravity: 'bottom', position: 'center' }).showToast();
      } else {
        feedback.textContent = text;
      }
      await loadSavedJokes();
    } else {
      feedback.textContent = result.message;
    }
  } catch {
    feedback.textContent = 'Could not save the joke. Please try again.';
  }

  getButton.disabled = false;
  updateSaveButton();
}

async function loadSavedJokes() {
  const message = document.getElementById('message');
  const list = document.getElementById('jokes');
  try {
    const response = await fetch('/api/saved-jokes');
    if (!response.ok) throw new Error();
    savedJokes = await response.json();
  } catch {
    message.textContent = 'Could not load the collection. Refresh to try again.';
    return;
  }

  message.textContent = savedJokes.length ? '' : 'No jokes saved yet.';
  list.replaceChildren();

  // Home shows the two newest jokes. Saved jokes shows the full collection.
  const visible = getButton ? savedJokes.slice(0, 2) : savedJokes;
  for (const joke of visible) {
    const item = document.createElement('li');
    const setup = document.createElement('strong');
    const punchline = document.createElement('p');
    setup.textContent = joke.setup;
    punchline.textContent = joke.punchline;
    item.append(setup, punchline);
    list.append(item);
  }

  if (getButton && !getButton.disabled) updateSaveButton();
  if (chart && savedJokes.length) showCategories();
}

function showCategories() {
  const counts = {};
  for (const joke of savedJokes) {
    const type = joke.category.toLowerCase();
    counts[type] = (counts[type] || 0) + 1;
  }

  const types = Object.keys(counts);
  const labels = types.map(type => type[0].toUpperCase() + type.slice(1) + ' (' + counts[type] + ')');
  document.getElementById('summary').hidden = false;
  chart.setAttribute('aria-label', labels.join(', '));
  if (!window.Chart) {
    chart.parentElement.textContent = labels.join(', ');
    return;
  }

  chart.parentElement.style.height = types.length * 42 + 'px';
  new Chart(chart, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ data: Object.values(counts), backgroundColor: '#ffda69', barThickness: 14 }]
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false, beginAtZero: true, max: Math.max(...Object.values(counts)) },
        y: { grid: { display: false }, ticks: { color: '#f3f3f3', font: { size: 14 } } }
      }
    }
  });
}

if (getButton) {
  getButton.addEventListener('click', getJoke);
  saveButton.addEventListener('click', saveJoke);
}
loadSavedJokes();

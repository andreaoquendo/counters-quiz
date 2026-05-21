const grid = document.getElementById('counter-grid');
const btnStart = document.getElementById('btn-start');
const btnAll = document.getElementById('btn-all');
const btnClear = document.getElementById('btn-clear');
const startHint = document.getElementById('start-hint');

const slider = document.getElementById('question-count');
const countValue = document.getElementById('count-value');
const btnMinus = document.getElementById('btn-count-minus');
const btnPlus = document.getElementById('btn-count-plus');

const selected = new Set();
let selectedLevel = 1;
let questionCount = 10;

function updateCountUI() {
  countValue.textContent = questionCount;
  slider.value = questionCount;
  btnMinus.disabled = questionCount <= parseInt(slider.min, 10);
  btnPlus.disabled  = questionCount >= parseInt(slider.max, 10);
}

slider.addEventListener('input', () => {
  questionCount = parseInt(slider.value, 10);
  updateCountUI();
});

btnMinus.addEventListener('click', () => {
  const step = parseInt(slider.step, 10);
  questionCount = Math.max(parseInt(slider.min, 10), questionCount - step);
  updateCountUI();
});

btnPlus.addEventListener('click', () => {
  const step = parseInt(slider.step, 10);
  questionCount = Math.min(parseInt(slider.max, 10), questionCount + step);
  updateCountUI();
});

updateCountUI();

function renderCards() {
  COUNTERS.forEach(c => {
    const card = document.createElement('div');
    card.className = 'counter-card';
    card.dataset.id = c.id;
    card.style.setProperty('--accent', c.color);
    card.innerHTML = `
      <div class="check">✓</div>
      <div class="card-emoji">${c.emoji}</div>
      <div class="card-kanji">${c.kanji}</div>
      <div class="card-kana">${c.kana}</div>
      <div class="card-romaji">${c.romaji}</div>
      <div class="card-meaning">${c.meaning}</div>
      <div class="card-desc">${c.description}</div>
      <div class="card-examples">${c.exampleEmojis.join(' ')}</div>
    `;
    card.addEventListener('click', () => toggle(c.id, card));
    grid.appendChild(card);
  });
}

function toggle(id, card) {
  if (selected.has(id)) {
    selected.delete(id);
    card.classList.remove('selected');
  } else {
    selected.add(id);
    card.classList.add('selected');
  }
  updateStart();
}

function updateStart() {
  const n = selected.size;
  btnStart.disabled = n === 0;
  startHint.textContent = n === 0
    ? 'Select at least one counter to begin'
    : `${n} counter${n > 1 ? 's' : ''} selected — ready!`;
}

btnAll.addEventListener('click', () => {
  document.querySelectorAll('.counter-card').forEach(card => {
    selected.add(card.dataset.id);
    card.classList.add('selected');
  });
  updateStart();
});

btnClear.addEventListener('click', () => {
  selected.clear();
  document.querySelectorAll('.counter-card').forEach(card => {
    card.classList.remove('selected');
  });
  updateStart();
});

document.querySelectorAll('.btn-level').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-level').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedLevel = parseInt(btn.dataset.level, 10);
  });
});

btnStart.addEventListener('click', () => {
  localStorage.setItem('selectedCounters', JSON.stringify([...selected]));
  localStorage.setItem('quizLevel', String(selectedLevel));
  localStorage.setItem('questionCount', String(questionCount));
  window.location.href = 'quiz.html';
});

renderCards();

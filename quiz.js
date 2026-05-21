const selectedIds    = JSON.parse(localStorage.getItem('selectedCounters') || '[]');
const quizLevel      = parseInt(localStorage.getItem('quizLevel') || '1', 10);
const questionCount  = parseInt(localStorage.getItem('questionCount') || '10', 10);

if (selectedIds.length === 0) {
  window.location.href = 'index.html';
}

const selectedCounters = COUNTERS.filter(c => selectedIds.includes(c.id));
const counterMap = Object.fromEntries(COUNTERS.map(c => [c.id, c]));

// ── Helpers ────────────────────────────────────────────────────
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ── Build question pool ────────────────────────────────────────
// Each entry: { counterId, example, conjugation }
const rawPool = [];
selectedIds.forEach(id => {
  const counter = counterMap[id];
  counter.examples.forEach(ex => {
    counter.conjugations.forEach(conj => {
      rawPool.push({ counterId: id, example: ex, conjugation: conj });
    });
  });
});
shuffle(rawPool);
const pool = rawPool.slice(0, questionCount);

// ── State ──────────────────────────────────────────────────────
let current = 0;
let score   = 0;
const perCounter = {};
selectedIds.forEach(id => { perCounter[id] = { correct: 0, total: 0 }; });

// ── DOM refs ───────────────────────────────────────────────────
const qNumber    = document.getElementById('q-number');
const qEmoji     = document.getElementById('q-emoji');
const qWord      = document.getElementById('q-word');
const qEnglish   = document.getElementById('q-english');
const qPrompt    = document.getElementById('q-prompt');
const qCounter   = document.getElementById('q-counter');
const qScore     = document.getElementById('q-score');
const progFill   = document.getElementById('progress-fill');
const answersGrid  = document.getElementById('answers-grid');
const feedbackBar  = document.getElementById('feedback-bar');
const btnNext      = document.getElementById('btn-next');
const quizScreen   = document.getElementById('quiz-screen');
const resultsScreen = document.getElementById('results-screen');

// ── Build choices for a question ──────────────────────────────
// Returns [{counterId, reading}] — 1 correct + up to 3 distractors
function buildChoices(correctId, num) {
  const correctReading = counterMap[correctId].conjugations.find(c => c.num === num).reading;

  const distractorPool = [
    ...selectedCounters.filter(c => c.id !== correctId),
    ...COUNTERS.filter(c => c.id !== correctId && !selectedIds.includes(c.id))
  ];
  shuffle(distractorPool);

  const distractors = [];
  for (const c of distractorPool) {
    if (distractors.length >= 3) break;
    const conj = c.conjugations.find(x => x.num === num);
    if (conj && conj.reading !== correctReading) {
      distractors.push({ counterId: c.id, reading: conj.reading });
    }
  }

  return shuffle([{ counterId: correctId, reading: correctReading }, ...distractors]);
}

// ── Render one question ────────────────────────────────────────
function renderQuestion() {
  const { counterId, example, conjugation } = pool[current];
  const isNani = conjugation.num === 'nani';

  qNumber.textContent  = conjugation.display;
  qEmoji.textContent   = example.emoji;
  qWord.textContent    = example.word;
  qEnglish.textContent = isNani
    ? `How many ${example.english}?`
    : `${conjugation.display} ${example.english}`;
  qPrompt.innerHTML = isNani
    ? 'なんと聞きますか？<br><small>How do you ask "how many?"</small>'
    : 'なんと読みますか？<br><small>How do you read this?</small>';

  qCounter.textContent = `Question ${current + 1} / ${pool.length}`;
  qScore.textContent   = `${score} correct`;
  progFill.style.width = `${(current / pool.length) * 100}%`;

  feedbackBar.className = 'feedback-bar';
  feedbackBar.textContent = '';
  btnNext.classList.remove('visible');

  const choices = buildChoices(counterId, conjugation.num);

  answersGrid.innerHTML = '';
  choices.forEach(choice => {
    const counter = counterMap[choice.counterId];
    const btn = document.createElement('button');
    btn.className = 'btn-answer';
    btn.dataset.counterId = choice.counterId;
    btn.innerHTML = `
      <span class="ans-reading">${choice.reading}</span>
      ${quizLevel === 1
        ? `<span class="ans-hint">${counter.kana} · ${counter.meaning}</span>`
        : ''}
    `;
    btn.addEventListener('click', () => handleAnswer(choice.counterId, counterId, conjugation.reading));
    answersGrid.appendChild(btn);
  });
}

// ── Handle answer ──────────────────────────────────────────────
function handleAnswer(chosenId, correctId, correctReading) {
  answersGrid.querySelectorAll('.btn-answer').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.counterId === correctId) btn.classList.add('correct');
  });

  perCounter[correctId].total++;

  if (chosenId === correctId) {
    score++;
    perCounter[correctId].correct++;
    Sounds.correct();
    feedbackBar.textContent = `⭕ 正解！  ${correctReading}`;
    feedbackBar.className   = 'feedback-bar correct';
  } else {
    answersGrid.querySelectorAll('.btn-answer').forEach(btn => {
      if (btn.dataset.counterId === chosenId) btn.classList.add('wrong');
    });
    Sounds.wrong();
    const ctr = counterMap[correctId];
    feedbackBar.textContent = `✕ ${correctReading}  (${ctr.kana} · ${ctr.meaning})`;
    feedbackBar.className   = 'feedback-bar wrong';
  }

  qScore.textContent = `${score} correct`;
  btnNext.classList.add('visible');
}

// ── Next ───────────────────────────────────────────────────────
btnNext.addEventListener('click', () => {
  current++;
  if (current >= pool.length) showResults();
  else renderQuestion();
});

// ── Results ────────────────────────────────────────────────────
function showResults() {
  quizScreen.style.display  = 'none';
  resultsScreen.style.display = 'block';

  const pct   = Math.round((score / pool.length) * 100);
  const stars = pct >= 80 ? '★★★' : pct >= 50 ? '★★' : '★';
  const emoji = pct >= 80 ? '🎉' : pct >= 50 ? '😊' : '💪';
  const title = pct >= 80 ? 'Excellent! すごい！' : pct >= 50 ? 'Good effort! がんばった！' : 'Keep going! もう一度！';

  document.getElementById('res-emoji').textContent = emoji;
  document.getElementById('res-title').textContent = title;
  document.getElementById('res-score').textContent = `${score} / ${pool.length}`;
  document.getElementById('res-stars').textContent = stars;
  progFill.style.width = '100%';

  const rows = document.getElementById('breakdown-rows');
  rows.innerHTML = '';
  selectedIds.forEach(id => {
    const stat = perCounter[id];
    if (stat.total === 0) return;
    const c = counterMap[id];
    const p = Math.round((stat.correct / stat.total) * 100);
    const fillClass = p >= 80 ? '' : p >= 50 ? 'mid' : 'low';

    const row = document.createElement('div');
    row.className = 'breakdown-row';
    row.innerHTML = `
      <div class="breakdown-kana" style="color:${c.color}">${c.kana}</div>
      <div class="breakdown-bar-wrap">
        <div class="breakdown-bar">
          <div class="breakdown-fill ${fillClass}" style="width:${p}%"></div>
        </div>
      </div>
      <div class="breakdown-pct">${stat.correct}/${stat.total}</div>
    `;
    rows.appendChild(row);
  });

  document.getElementById('btn-retry').addEventListener('click', () => {
    window.location.reload();
  });
}

// ── Start ──────────────────────────────────────────────────────
renderQuestion();

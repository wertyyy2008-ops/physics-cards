const sectionsElement = document.querySelector('#sections');
const sectionsScroll = document.querySelector('#sections-scroll');
const sectionsPrev = document.querySelector('#sections-prev');
const sectionsNext = document.querySelector('#sections-next');
const cardsElement = document.querySelector('#cards');
const sectionTitle = document.querySelector('#current-section');
const countElement = document.querySelector('#card-count');
const moreButton = document.querySelector('#more');
const shuffleButton = document.querySelector('#shuffle');
const batchSize = 12;
const welcomeDialog = document.querySelector('#welcome-dialog');
document.querySelector('#welcome-close').addEventListener('click', () => welcomeDialog.close());
if (typeof welcomeDialog.showModal === 'function') welcomeDialog.showModal();
let selectedSection = -1;
let deck = [];
let visibleCount = batchSize;
let mode = 'formulas';
let currentSections = window.FORMULA_SECTIONS;

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function cardWord(count) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'карточек';
  if (last === 1) return 'карточка';
  if (last >= 2 && last <= 4) return 'карточки';
  return 'карточек';
}

function renderSections() {
  sectionsElement.replaceChildren();
  const labels = ['Все разделы', ...currentSections.map(section => section.title)];
  labels.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `section-button${selectedSection === index - 1 ? ' active' : ''}`;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(selectedSection === index - 1));
    button.addEventListener('click', () => {
      selectedSection = index - 1;
      createDeck();
      sectionsElement.querySelectorAll('.section-button').forEach((item, buttonIndex) => {
        const active = buttonIndex === index;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderCards();
    });
    sectionsElement.append(button);
  });
}

function updateSectionArrows() {
  sectionsPrev.disabled = sectionsScroll.scrollLeft <= 1;
  sectionsNext.disabled = sectionsScroll.scrollLeft + sectionsScroll.clientWidth >= sectionsScroll.scrollWidth - 1;
}

function createDeck() {
  const sections = selectedSection === -1 ? currentSections : [currentSections[selectedSection]];
  deck = shuffle(sections.flatMap(section => (section.cards || []).map(card => ({ ...card, topic: section.title }))));
  deck = deck.map((card, index) => ({ ...card, formulaFirst: index % 2 === 0, flipped: false }));
  visibleCount = batchSize;
}

function renderCardContent(content, card, showFormula) {
  content.className = `card-content ${showFormula ? 'formula' : 'definition'}`;
  content.replaceChildren();
  if (showFormula && card.formulaImage) {
    const image = document.createElement('img');
    image.src = card.formulaImage;
    image.alt = card.formula || 'Формула';
    image.loading = 'lazy';
    content.append(image);
  } else {
    content.textContent = showFormula ? card.formula : card.definition;
  }
}

function cardAccessibleLabel(card, showFormula) {
  const content = showFormula ? (card.formula || 'Формула на изображении') : card.definition;
  return `${card.topic}. ${card.flipped ? 'Ответ' : 'Вопрос'}. ${content}. Нажмите, чтобы перевернуть карточку`;
}

function renderCards() {
  cardsElement.replaceChildren();
  sectionTitle.textContent = selectedSection === -1 ? 'Все разделы' : currentSections[selectedSection].title;
  countElement.textContent = `${deck.length} ${cardWord(deck.length)}`;
  deck.slice(0, visibleCount).forEach((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `flashcard${card.flipped ? ' is-flipped' : ''}`;
    button.setAttribute('aria-pressed', String(card.flipped));
    const top = document.createElement('span');
    top.className = 'card-top';
    const topic = document.createElement('span');
    topic.className = 'card-topic';
    topic.textContent = card.topic;
    const number = document.createElement('span');
    number.className = 'card-index';
    number.textContent = String(index + 1).padStart(2, '0');
    top.append(topic, number);
    const content = document.createElement('span');
    let showFormula = card.formulaFirst !== card.flipped;
    renderCardContent(content, card, showFormula);
    button.setAttribute('aria-label', cardAccessibleLabel(card, showFormula));
    const bottom = document.createElement('span');
    bottom.className = 'card-bottom';
    const hint = document.createElement('span');
    hint.textContent = card.flipped ? 'Нажми, чтобы вернуться' : 'Нажми, чтобы проверить';
    const action = document.createElement('span');
    action.className = 'card-action';
    action.setAttribute('aria-hidden', 'true');
    action.textContent = '↗';
    bottom.append(hint, action);
    button.append(top, content, bottom);
    button.addEventListener('click', () => {
      card.flipped = !card.flipped;
      const newShowFormula = card.formulaFirst !== card.flipped;
      button.classList.toggle('is-flipped', card.flipped);
      button.setAttribute('aria-pressed', String(card.flipped));
      renderCardContent(content, card, newShowFormula);
      button.setAttribute('aria-label', cardAccessibleLabel(card, newShowFormula));
      hint.textContent = card.flipped ? 'Нажми, чтобы вернуться' : 'Нажми, чтобы проверить';
    });
    cardsElement.append(button);
  });
  moreButton.hidden = visibleCount >= deck.length;
}

const quizTopic = document.querySelector('#quiz-topic');
const quizCount = document.querySelector('#quiz-count');
const topicPicker = document.querySelector('#topic-picker');
const topicToggle = document.querySelector('#quiz-topic-toggle');
const topicList = document.querySelector('#quiz-topic-list');
const topicValue = document.querySelector('#quiz-topic-value');
const quizSetup = document.querySelector('#quiz-setup');
const quizPlay = document.querySelector('#quiz-play');
const quizResult = document.querySelector('#quiz-result');
let quizDeck = [];
let quizIndex = 0;
let quizMistakes = [];
let quizAnswered = false;
let quizSections = window.FORMULA_SECTIONS;
let quizKind = 'formulas';

function quizPool() {
  if (quizKind === 'mixed') {
    const groups = [
      { sections: window.FORMULA_SECTIONS, kind: 'formulas' },
      { sections: window.TERM_SECTIONS, kind: 'terms' }
    ];
    return groups.flatMap(group => group.sections
      .filter(section => quizTopic.value === 'all' || section.title === quizTopic.value)
      .flatMap(section => section.cards.map(card => ({ ...card, topic: section.title, kind: group.kind }))));
  }
  const sections = quizTopic.value === 'all' ? quizSections : [quizSections[Number(quizTopic.value)]];
  return sections.flatMap(section => section.cards.map(card => ({ ...card, topic: section.title, kind: quizKind })));
}

function updateQuizCount() {
  const count = quizPool().length;
  quizCount.max = count;
  quizCount.value = Math.max(1, Math.min(Math.floor(Number(quizCount.value) || 1), count));
  document.querySelector('#quiz-available').textContent = `Доступно вопросов: ${count}`;
}

function setTopicPickerOpen(open) {
  topicList.hidden = !open;
  topicToggle.setAttribute('aria-expanded', String(open));
  if (open) topicList.querySelector('[aria-selected="true"]').focus();
}

function chooseQuizTopic(option) {
  quizTopic.value = option.dataset.value;
  topicValue.textContent = option.textContent;
  topicList.querySelectorAll('[role="option"]').forEach(item => {
    const selected = item === option;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  });
  setTopicPickerOpen(false);
  topicToggle.focus();
  updateQuizCount();
}

function renderQuizTopics() {
  quizTopic.replaceChildren();
  topicList.replaceChildren();
  const topics = quizKind === 'mixed'
    ? [{ title: 'Все разделы', value: 'all' }, ...[...new Set([...window.FORMULA_SECTIONS, ...window.TERM_SECTIONS].map(section => section.title))].map(title => ({ title, value: title }))]
    : [{ title: 'Все разделы', value: 'all' }, ...quizSections.map((section, index) => ({ title: section.title, value: String(index) }))];
  topics.forEach((item, index) => {
    const nativeOption = document.createElement('option');
    nativeOption.value = item.value;
    nativeOption.textContent = item.title;
    quizTopic.append(nativeOption);
    const option = document.createElement('button');
    option.type = 'button'; option.setAttribute('role', 'option'); option.dataset.value = item.value;
    option.textContent = item.title; option.setAttribute('aria-selected', String(index === 0)); option.tabIndex = index === 0 ? 0 : -1;
    option.addEventListener('click', () => chooseQuizTopic(option));
    topicList.append(option);
  });
  topicValue.textContent = 'Все разделы';
  setTopicPickerOpen(false);
  updateQuizCount();
}

function renderQuizPrompt(container, card) {
  container.replaceChildren();
  if (card.kind === 'terms') {
    const term = document.createElement('strong');
    term.className = 'quiz-term';
    term.textContent = card.formula;
    container.append(term);
    return;
  }
  const image = document.createElement('img');
  image.src = card.formulaImage;
  image.alt = 'Формула';
  container.append(image);
}

function showQuestion() {
  const card = quizDeck[quizIndex];
  quizAnswered = false;
  document.querySelector('#quiz-progress').textContent = `Вопрос ${quizIndex + 1} из ${quizDeck.length}`;
  document.querySelector('#quiz-question').textContent = card.kind === 'terms' ? 'Что означает этот термин?' : 'Что это за формула?';
  const formula = document.querySelector('#quiz-formula');
  renderQuizPrompt(formula, card);
  const answers = document.querySelector('#quiz-answers');
  answers.replaceChildren();
  const answerSections = card.kind === 'terms' ? window.TERM_SECTIONS : window.FORMULA_SECTIONS;
  const allDefinitions = [...new Set(answerSections.flatMap(section => section.cards.map(item => item.definition)))];
  const options = shuffle([card.definition, ...shuffle(allDefinitions.filter(value => value !== card.definition)).slice(0, 3)]);
  options.forEach(option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.addEventListener('click', () => {
      if (quizAnswered) return;
      quizAnswered = true;
      const correct = option === card.definition;
      button.classList.add(correct ? 'correct' : 'incorrect');
      if (!correct) quizMistakes.push({ card, answer: option });
      answers.querySelectorAll('button').forEach(item => { item.disabled = true; if (item.textContent === card.definition) item.classList.add('correct'); });
      document.querySelector('#quiz-feedback').textContent = correct ? 'Умница, всё верно! ♥' : `Ничего страшного, ты учишься ♡ Правильный ответ — ${card.definition.replace(/[.]+$/, '')}.`;
      document.querySelector('#quiz-next').hidden = false;
    });
    answers.append(button);
  });
  document.querySelector('#quiz-feedback').textContent = '';
  document.querySelector('#quiz-next').hidden = true;
}

function finishQuiz() {
  quizPlay.hidden = true;
  quizResult.hidden = false;
  document.querySelector('#quiz-score').textContent = `Верных ответов: ${quizDeck.length - quizMistakes.length} из ${quizDeck.length}. ${quizMistakes.length ? 'Ошибки помогают запоминать, у тебя всё получится ♥' : 'Всё правильно, замечательно! ♥'}`;
  const review = document.querySelector('#quiz-review');
  review.replaceChildren();
  quizMistakes.forEach(({ card, answer }) => {
    const row = document.createElement('div');
    row.className = 'quiz-review-item';
    const prompt = document.createElement('div'); prompt.className = 'quiz-review-prompt'; renderQuizPrompt(prompt, card);
    const yours = document.createElement('p'); yours.textContent = `Твой ответ: ${answer}`;
    const correct = document.createElement('p'); correct.textContent = `Правильный ответ: ${card.definition}`;
    row.append(prompt, yours, correct); review.append(row);
  });
}

if (Array.isArray(window.FORMULA_SECTIONS) && window.FORMULA_SECTIONS.length) {
  createDeck();
  renderSections();
  updateSectionArrows();
  sectionsScroll.addEventListener('scroll', updateSectionArrows, { passive: true });
  window.addEventListener('resize', updateSectionArrows);
  sectionsPrev.addEventListener('click', () => { sectionsScroll.scrollLeft -= sectionsScroll.clientWidth * 0.8; updateSectionArrows(); });
  sectionsNext.addEventListener('click', () => { sectionsScroll.scrollLeft += sectionsScroll.clientWidth * 0.8; updateSectionArrows(); });
  renderCards();
  shuffleButton.addEventListener('click', () => { createDeck(); renderCards(); });
  moreButton.addEventListener('click', () => { visibleCount += batchSize; renderCards(); });
  document.querySelectorAll('.mode-button').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('.mode-button').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    document.querySelector('#study-cards').hidden = mode === 'quiz';
    document.querySelector('#quiz').hidden = mode !== 'quiz';
    if (mode === 'quiz') { quizSetup.hidden = false; quizPlay.hidden = true; quizResult.hidden = true; updateQuizCount(); return; }
    currentSections = mode === 'terms' ? window.TERM_SECTIONS : window.FORMULA_SECTIONS;
    document.querySelector('.source-note').hidden = mode === 'terms';
    selectedSection = -1; sectionsScroll.scrollLeft = 0; createDeck(); renderSections(); renderCards(); updateSectionArrows();
  }));
  renderQuizTopics();
  document.querySelectorAll('input[name="quiz-kind"]').forEach(input => input.addEventListener('change', () => {
    quizKind = input.value;
    quizSections = quizKind === 'terms' ? window.TERM_SECTIONS : window.FORMULA_SECTIONS;
    renderQuizTopics();
  }));
  topicToggle.addEventListener('click', () => setTopicPickerOpen(topicList.hidden));
  topicList.addEventListener('keydown', event => {
    const options = Array.from(topicList.querySelectorAll('[role="option"]'));
    const index = options.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); setTopicPickerOpen(false); topicToggle.focus(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
    }
  });
  document.addEventListener('click', event => { if (!topicPicker.contains(event.target)) setTopicPickerOpen(false); });
  quizTopic.addEventListener('change', updateQuizCount);
  quizCount.addEventListener('change', updateQuizCount);
  document.querySelector('#quiz-start').addEventListener('click', () => { updateQuizCount(); quizDeck = shuffle(quizPool()).slice(0, Number(quizCount.value)); quizIndex = 0; quizMistakes = []; quizSetup.hidden = true; quizResult.hidden = true; quizPlay.hidden = false; showQuestion(); });
  document.querySelector('#quiz-next').addEventListener('click', () => { if (!quizAnswered) return; quizIndex += 1; if (quizIndex === quizDeck.length) finishQuiz(); else showQuestion(); });
  document.querySelector('#quiz-restart').addEventListener('click', () => { quizResult.hidden = true; quizSetup.hidden = false; });
} else {
  document.querySelector('#error').hidden = false;
  moreButton.hidden = true;
  shuffleButton.hidden = true;
}

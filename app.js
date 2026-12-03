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
let selectedSection = -1;
let deck = [];
let visibleCount = batchSize;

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
  const labels = ['Все разделы', ...window.FORMULA_SECTIONS.map(section => section.title)];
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
  const sections = selectedSection === -1 ? window.FORMULA_SECTIONS : [window.FORMULA_SECTIONS[selectedSection]];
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
  sectionTitle.textContent = selectedSection === -1 ? 'Все разделы' : window.FORMULA_SECTIONS[selectedSection].title;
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
    const showFormula = card.formulaFirst !== card.flipped;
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
} else {
  document.querySelector('#error').hidden = false;
  moreButton.hidden = true;
  shuffleButton.hidden = true;
}

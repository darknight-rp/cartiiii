const suits = ["♠", "♥", "♦", "♣"];
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const values = { A: 11, J: 10, Q: 10, K: 10 };
const accountsKey = "cardRoyaleAccounts";
const activeAccountKey = "cardRoyaleActiveAccount";
const difficultyMultipliers = { easy: 0.8, medium: 1, hard: 1.5 };
const unlockLevels = {
  blackjack: 1,
  war: 1,
  redblack: 1,
  mines: 2,
  klondike: 3,
  suit: 4,
  baccarat: 5,
  pyramid: 6,
  snap: 7,
  lucky13: 8,
  higher: 9,
  memory: 10,
};

const titles = {
  blackjack: { kicker: "Блекджек", title: "Събери 21, без да прегориш" },
  war: { kicker: "Война", title: "По-силната карта взима рунда" },
  memory: { kicker: "Памет", title: "Открий всички еднакви двойки" },
  higher: { kicker: "По-висока / По-ниска", title: "Познай посоката на следващата карта" },
  redblack: { kicker: "Червено / Черно", title: "Фарм режим: познай цвета" },
  suit: { kicker: "Лов на боя", title: "Познай точната боя за голям XP" },
  lucky13: { kicker: "Щастливо 13", title: "Две карти, една прогноза" },
  baccarat: { kicker: "Мини Бакара", title: "Кой ще е по-близо до 9?" },
  snap: { kicker: "Щрак", title: "Реагирай на еднакви рангове" },
  pyramid: { kicker: "Пирамида 13", title: "Чисти двойки със сбор 13" },
  klondike: { kicker: "Клондайк", title: "Пасианс с фондации и колони" },
  mines: { kicker: "Minesweeper", title: "Отваряй клетки, без да удариш мина" },
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const state = {
  currentGame: "blackjack",
  playerScore: 0,
  dealerScore: 0,
  streak: 0,
  deck: [],
  playerHand: [],
  dealerHand: [],
  blackjackOver: false,
  warDeck: [],
  memoryCards: [],
  memoryOpen: [],
  memoryLock: false,
  higherDeck: [],
  higherCurrent: null,
  redBlackDeck: [],
  suitDeck: [],
  luckyDeck: [],
  baccaratDeck: [],
  snapDeck: [],
  snapPair: [],
  pyramidDeck: [],
  pyramidCards: [],
  pyramidOpen: [],
  klondikeStock: [],
  klondikeWaste: [],
  klondikeFoundations: { "♠": [], "♥": [], "♦": [], "♣": [] },
  klondikeTableau: [],
  klondikeSelection: null,
  minesCells: [],
  minesMode: "reveal",
  minesOver: false,
  minesTotal: 10,
  minesCols: 10,
  minesRows: 8,
  pendingGame: "",
  difficulty: "medium",
  accountName: "",
  isGuest: false,
  profile: { level: 1, xp: 0 },
};

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(accountsKey)) || {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(accountsKey, JSON.stringify(accounts));
}

function cleanEmail(value) {
  return value.trim().toLowerCase();
}

function getPassword() {
  return $("#accountPasswordInput").value;
}

function setAuthMessage(text) {
  $("#authMessage").textContent = text;
}

function displayName(email) {
  if (!email) return "Гост";
  return email.split("@")[0].slice(0, 18);
}

function loadAccount(email) {
  const accounts = getAccounts();
  state.accountName = email;
  state.isGuest = false;
  state.profile = accounts[email]?.profile || { level: 1, xp: 0 };
  localStorage.setItem(activeAccountKey, email);
  renderProfile();
  $("#authScreen").classList.add("hidden");
  showLobby();
}

function createAccount() {
  const email = cleanEmail($("#accountEmailInput").value);
  const password = getPassword();
  if (!email.includes("@") || !email.includes(".")) {
    setAuthMessage("Въведи валиден имейл.");
    return;
  }
  if (password.length < 4) {
    setAuthMessage("Паролата трябва да е поне 4 символа.");
    return;
  }
  const accounts = getAccounts();
  if (accounts[email]) {
    setAuthMessage("Този имейл вече има акаунт. Натисни Влез.");
    return;
  }
  accounts[email] = { password, profile: { level: 1, xp: 0 } };
  saveAccounts(accounts);
  loadAccount(email);
}

function loginAccount() {
  const email = cleanEmail($("#accountEmailInput").value);
  const password = getPassword();
  const accounts = getAccounts();
  if (!accounts[email]) {
    setAuthMessage("Няма акаунт с този имейл.");
    return;
  }
  if (accounts[email].password !== password) {
    setAuthMessage("Грешна парола.");
    return;
  }
  loadAccount(email);
}

function playAsGuest() {
  state.accountName = "";
  state.isGuest = true;
  state.profile = { level: 1, xp: 0 };
  localStorage.removeItem(activeAccountKey);
  renderProfile();
  $("#authScreen").classList.add("hidden");
  showLobby();
}

function logout() {
  document.body.classList.remove("arena-mode");
  localStorage.removeItem(activeAccountKey);
  state.accountName = "";
  state.isGuest = false;
  state.profile = { level: 1, xp: 0 };
  $("#arena").classList.add("hidden");
  $("#lobby").classList.add("hidden");
  $("#difficultyScreen").classList.add("hidden");
  $("#authScreen").classList.remove("hidden");
}

function xpNeeded(level = state.profile.level) {
  return 500 + (level - 1) * 320;
}

function saveProfile() {
  if (!state.accountName || state.isGuest) return;
  const accounts = getAccounts();
  if (!accounts[state.accountName]) return;
  accounts[state.accountName].profile = state.profile;
  saveAccounts(accounts);
}

function renderProfile() {
  const needed = xpNeeded();
  const pct = Math.min(100, Math.round((state.profile.xp / needed) * 100));
  ["lobbyLevel", "arenaLevel"].forEach((id) => {
    const node = $(`#${id}`);
    if (node) node.textContent = state.profile.level;
  });
  ["lobbyXp", "arenaXp"].forEach((id) => {
    const node = $(`#${id}`);
    if (node) node.textContent = state.profile.xp;
  });
  ["lobbyXpNext", "arenaXpNext"].forEach((id) => {
    const node = $(`#${id}`);
    if (node) node.textContent = needed;
  });
  ["lobbyXpFill", "arenaXpFill"].forEach((id) => {
    const node = $(`#${id}`);
    if (node) node.style.width = `${pct}%`;
  });
  const profileName = $("#profileName");
  const arenaName = $("#arenaProfileName");
  const name = state.isGuest ? "Гост (без XP)" : displayName(state.accountName);
  if (profileName) profileName.textContent = name;
  if (arenaName) arenaName.textContent = name;
  const modalName = $("#profileModalName");
  const modalLevel = $("#profileModalLevel");
  const modalXp = $("#profileModalXp");
  const modalMode = $("#profileModalMode");
  const modalFill = $("#profileModalXpFill");
  const modalText = $("#profileModalXpText");
  if (modalName) modalName.textContent = name;
  if (modalLevel) modalLevel.textContent = state.profile.level;
  if (modalXp) modalXp.textContent = state.profile.xp;
  if (modalMode) modalMode.textContent = state.isGuest ? "Гост" : "Акаунт";
  if (modalFill) modalFill.style.width = `${pct}%`;
  if (modalText) modalText.textContent = `${state.profile.xp} / ${needed} XP`;
  renderUnlocks();
}

function addXp(amount, reason = "XP") {
  if (state.isGuest) {
    showReward("Гост режим: няма XP");
    return;
  }
  const earned = Math.max(1, Math.floor(amount * 0.22 * difficultyMultipliers[state.difficulty]));
  state.profile.xp += earned;
  let leveled = false;
  while (state.profile.xp >= xpNeeded()) {
    state.profile.xp -= xpNeeded();
    state.profile.level += 1;
    leveled = true;
  }
  saveProfile();
  renderProfile();
  showReward(leveled ? `НОВ LEVEL! +${earned} XP` : `+${earned} XP ${reason}`);
}

function showReward(text) {
  const toast = $("#rewardToast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.remove("show");
  window.requestAnimationFrame(() => toast.classList.add("show"));
}

function isUnlocked(game) {
  return state.isGuest || state.profile.level >= (unlockLevels[game] || 1);
}

function renderUnlocks() {
  $$(".game-tile").forEach((tile) => {
    const game = tile.dataset.game;
    const level = unlockLevels[game] || 1;
    const locked = !isUnlocked(game);
    tile.classList.toggle("locked", locked);
    tile.classList.toggle("account-hidden", !state.isGuest && locked);
    tile.setAttribute("aria-disabled", locked ? "true" : "false");
    let note = tile.querySelector(".lock-note");
    if (!note) {
      note = document.createElement("span");
      note.className = "lock-note";
      tile.appendChild(note);
    }
    note.textContent = state.isGuest ? "Гост: без XP" : locked ? `Отключва се на level ${level}` : "Отключена";
  });
}

function makeDeck() {
  return suits.flatMap((suit) =>
    ranks.map((rank, index) => ({
      id: `${rank}${suit}`,
      suit,
      rank,
      value: values[rank] || index + 1,
      color: suit === "♥" || suit === "♦" ? "red" : "black",
    })),
  );
}

function shuffle(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function draw(deckName = "deck") {
  if (state[deckName].length === 0) state[deckName] = shuffle(makeDeck());
  return state[deckName].pop();
}

function cardElement(card, hidden = false) {
  const div = document.createElement("div");
  div.className = hidden ? "card back" : `card ${card.color}`;
  div.dataset.rank = card.rank;
  div.dataset.suit = card.suit;
  div.innerHTML = `<span class="suit">${hidden ? "♠" : card.suit}</span>`;
  return div;
}

function renderScores() {
  $("#playerScore").textContent = state.playerScore;
  $("#dealerScore").textContent = state.dealerScore;
  $("#streakScore").textContent = state.streak;
}

function setStatus(text) {
  $("#statusPill").textContent = text;
}

function resetScore(status) {
  state.playerScore = 0;
  state.dealerScore = 0;
  state.streak = 0;
  setStatus(status);
  renderScores();
}

function handValue(hand) {
  let total = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter((card) => card.rank === "A").length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function simpleValue(card) {
  if (card.rank === "A") return 1;
  if (["J", "Q", "K"].includes(card.rank)) return 10;
  return Number(card.rank);
}

function rankOrder(card) {
  return ranks.indexOf(card.rank) + 1;
}

function baccaratValue(cards) {
  return cards.reduce((sum, card) => sum + simpleValue(card), 0) % 10;
}

function chooseGame(game) {
  if (!isUnlocked(game)) {
    const level = unlockLevels[game] || 1;
    alert(`Тази игра се отключва на level ${level}.`);
    return;
  }
  state.pendingGame = game;
  $("#authScreen").classList.add("hidden");
  $("#lobby").classList.add("hidden");
  $("#arena").classList.add("hidden");
  $("#difficultyScreen").classList.remove("hidden");
  $("#difficultyTitle").textContent = titles[game].kicker;
}

function startSelectedDifficulty(difficulty) {
  state.difficulty = difficulty;
  showArena(state.pendingGame);
}

function showArena(game) {
  document.body.classList.add("arena-mode");
  $("#authScreen").classList.add("hidden");
  $("#difficultyScreen").classList.add("hidden");
  $("#lobby").classList.add("hidden");
  $("#arena").classList.remove("hidden");
  switchGame(game);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function showLobby() {
  closeProfileModal();
  document.body.classList.remove("arena-mode");
  $("#authScreen").classList.add("hidden");
  $("#difficultyScreen").classList.add("hidden");
  $("#arena").classList.add("hidden");
  $("#lobby").classList.remove("hidden");
  renderProfile();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function openProfileModal() {
  renderProfile();
  $("#profileModal").classList.remove("hidden");
}

function closeProfileModal() {
  $("#profileModal").classList.add("hidden");
}

function renderBlackjack(showDealer = false) {
  $("#dealerHand").replaceChildren(...state.dealerHand.map((card, index) => cardElement(card, index === 1 && !showDealer)));
  $("#playerHand").replaceChildren(...state.playerHand.map((card) => cardElement(card)));
  $("#playerScore").textContent = handValue(state.playerHand);
  $("#dealerScore").textContent = showDealer ? handValue(state.dealerHand) : handValue([state.dealerHand[0]]);
  $("#streakScore").textContent = state.streak;
  $("#hitBtn").disabled = state.blackjackOver;
  $("#standBtn").disabled = state.blackjackOver;
}

function newBlackjack() {
  state.deck = shuffle(makeDeck());
  state.blackjackOver = false;
  state.playerHand = [draw(), draw()];
  state.dealerHand = [draw(), draw()];
  setStatus("Твой ход");
  renderBlackjack(false);
}

function finishBlackjack(result) {
  state.blackjackOver = true;
  if (result === "win") {
    state.streak += 1;
    setStatus("Печелиш ръката");
    addXp(45 + state.streak * 3, "Blackjack");
  } else if (result === "lose") {
    state.streak = 0;
    setStatus("Крупието печели");
    addXp(5, "опит");
  } else {
    setStatus("Равенство");
    addXp(12, "равенство");
  }
  renderBlackjack(true);
}

function blackjackHit() {
  if (state.blackjackOver) return;
  state.playerHand.push(draw());
  const total = handValue(state.playerHand);
  if (total > 21) finishBlackjack("lose");
  else if (total === 21) blackjackStand();
  else {
    setStatus(`Имаш ${total}`);
    renderBlackjack(false);
  }
}

function blackjackStand() {
  while (handValue(state.dealerHand) < 17) state.dealerHand.push(draw());
  const player = handValue(state.playerHand);
  const dealer = handValue(state.dealerHand);
  if (dealer > 21 || player > dealer) finishBlackjack("win");
  else if (player < dealer) finishBlackjack("lose");
  else finishBlackjack("push");
}

function resetWar() {
  state.warDeck = shuffle(makeDeck());
  $("#warPlayerCard").innerHTML = "";
  $("#warCpuCard").innerHTML = "";
  resetScore("Готов за дуел");
}

function warDraw() {
  const player = draw("warDeck");
  const cpu = draw("warDeck");
  $("#warPlayerCard").replaceChildren(cardElement(player));
  $("#warCpuCard").replaceChildren(cardElement(cpu));
  if (player.value > cpu.value) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus("Рунд за теб");
    addXp(12 + state.streak, "War");
  } else if (player.value < cpu.value) {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus("Рунд за CPU");
    addXp(3, "опит");
  } else {
    setStatus("Война: равни карти");
    addXp(5, "равенство");
  }
  renderScores();
}

function resetMemory() {
  const base = shuffle(makeDeck()).slice(0, 9);
  state.memoryCards = shuffle([...base, ...base].map((card, index) => ({ ...card, uid: `${card.id}-${index}`, revealed: false, matched: false })));
  state.memoryOpen = [];
  state.memoryLock = false;
  resetScore("Намери двойка");
  renderMemory();
}

function renderMemory() {
  const grid = $("#memoryGrid");
  grid.innerHTML = "";
  state.memoryCards.forEach((card, index) => {
    const button = document.createElement("button");
    button.className = `memory-card${card.revealed ? " revealed" : ""}${card.matched ? " matched" : ""}`;
    button.type = "button";
    button.textContent = card.revealed || card.matched ? `${card.rank}${card.suit}` : "♠";
    button.disabled = card.matched || state.memoryLock;
    button.addEventListener("click", () => flipMemory(index));
    grid.appendChild(button);
  });
}

function flipMemory(index) {
  const card = state.memoryCards[index];
  if (state.memoryLock || card.revealed || card.matched) return;
  card.revealed = true;
  state.memoryOpen.push(index);
  renderMemory();
  if (state.memoryOpen.length !== 2) return;
  const [firstIndex, secondIndex] = state.memoryOpen;
  const first = state.memoryCards[firstIndex];
  const second = state.memoryCards[secondIndex];
  if (first.id === second.id) {
    first.matched = true;
    second.matched = true;
    state.playerScore += 1;
    state.streak += 1;
    state.memoryOpen = [];
    setStatus("Точна двойка");
    addXp(14 + state.streak, "Memory");
    renderScores();
    renderMemory();
    if (state.memoryCards.every((item) => item.matched)) {
      setStatus("Всички двойки са открити");
      addXp(90, "чиста дъска");
    }
    return;
  }
  state.dealerScore += 1;
  state.streak = 0;
  state.memoryLock = true;
  setStatus("Опитай пак");
  renderScores();
  window.setTimeout(() => {
    first.revealed = false;
    second.revealed = false;
    state.memoryOpen = [];
    state.memoryLock = false;
    renderMemory();
  }, 760);
}

function resetHigher() {
  state.higherDeck = shuffle(makeDeck());
  state.higherCurrent = draw("higherDeck");
  resetScore("Избери посока");
  $("#higherCard").replaceChildren(cardElement(state.higherCurrent));
}

function guessHigher(direction) {
  const next = draw("higherDeck");
  const current = state.higherCurrent;
  $("#higherCard").replaceChildren(cardElement(next));
  state.higherCurrent = next;
  const correct = direction === "higher" ? next.value > current.value : next.value < current.value;
  if (next.value === current.value) {
    setStatus("Същата стойност");
    addXp(4, "равна карта");
    return;
  }
  if (correct) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus("Познато");
    addXp(18 + state.streak * 2, "серия");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus("Грешна посока");
    addXp(4, "опит");
  }
  renderScores();
}

function resetRedBlack() {
  state.redBlackDeck = shuffle(makeDeck());
  $("#redBlackCard").replaceChildren(cardElement({ rank: "?", suit: "♠", color: "black" }, true));
  resetScore("Избери червено или черно");
}

function guessRedBlack(color) {
  const card = draw("redBlackDeck");
  $("#redBlackCard").replaceChildren(cardElement(card));
  if (card.color === color) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus("Цветът е познат");
    addXp(10 + state.streak, "фарм");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus("Грешен цвят");
    addXp(2, "опит");
  }
  renderScores();
}

function resetSuit() {
  state.suitDeck = shuffle(makeDeck());
  $("#suitCard").replaceChildren(cardElement({ rank: "?", suit: "♠", color: "black" }, true));
  resetScore("Избери боя");
}

function guessSuit(suit) {
  const card = draw("suitDeck");
  $("#suitCard").replaceChildren(cardElement(card));
  if (card.suit === suit) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus("Точна боя");
    addXp(38 + state.streak * 4, "Suit Hunt");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus(`Беше ${card.suit}`);
    addXp(5, "опит");
  }
  renderScores();
}

function resetLucky13() {
  state.luckyDeck = shuffle(makeDeck());
  $("#luckyHand").innerHTML = "";
  resetScore("Познай сбора");
}

function guessLucky13(choice) {
  const cards = [draw("luckyDeck"), draw("luckyDeck")];
  const sum = cards.reduce((total, card) => total + simpleValue(card), 0);
  $("#luckyHand").replaceChildren(...cards.map((card) => cardElement(card)));
  const result = sum === 13 ? "exact" : sum > 13 ? "over" : "under";
  if (choice === result) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus(`Познато: сбор ${sum}`);
    addXp(result === "exact" ? 55 : 24 + state.streak * 2, "Lucky 13");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus(`Грешно: сбор ${sum}`);
    addXp(5, "опит");
  }
  renderScores();
}

function resetBaccarat() {
  state.baccaratDeck = shuffle(makeDeck());
  $("#baccaratPlayer").innerHTML = "";
  $("#baccaratBanker").innerHTML = "";
  resetScore("Избери страна");
}

function betBaccarat(choice) {
  const player = [draw("baccaratDeck"), draw("baccaratDeck")];
  const banker = [draw("baccaratDeck"), draw("baccaratDeck")];
  const playerValue = baccaratValue(player);
  const bankerValue = baccaratValue(banker);
  const winner = playerValue === bankerValue ? "tie" : playerValue > bankerValue ? "player" : "banker";
  $("#baccaratPlayer").replaceChildren(...player.map((card) => cardElement(card)));
  $("#baccaratBanker").replaceChildren(...banker.map((card) => cardElement(card)));
  if (choice === winner) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus(`Познато: ${playerValue} срещу ${bankerValue}`);
    addXp(winner === "tie" ? 80 : 34 + state.streak * 3, "Baccarat");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus(`Не: ${playerValue} срещу ${bankerValue}`);
    addXp(6, "опит");
  }
  renderScores();
}

function resetSnap() {
  state.snapDeck = shuffle(makeDeck());
  state.snapPair = [];
  $("#snapCardOne").innerHTML = "";
  $("#snapCardTwo").innerHTML = "";
  resetScore("Избери Snap или не");
  dealSnap();
}

function dealSnap() {
  state.snapPair = [draw("snapDeck"), draw("snapDeck")];
  $("#snapCardOne").replaceChildren(cardElement(state.snapPair[0]));
  $("#snapCardTwo").replaceChildren(cardElement(state.snapPair[1]));
}

function guessSnap(isSnap) {
  const match = state.snapPair[0].rank === state.snapPair[1].rank;
  if (isSnap === match) {
    state.playerScore += 1;
    state.streak += 1;
    setStatus(match ? "Snap! Точна реакция" : "Правилно, не са еднакви");
    addXp(match ? 42 + state.streak * 3 : 14 + state.streak, "Snap");
  } else {
    state.dealerScore += 1;
    state.streak = 0;
    setStatus(match ? "Изпусна Snap" : "Фалшив Snap");
    addXp(4, "опит");
  }
  renderScores();
  dealSnap();
}

function resetPyramid() {
  state.pyramidDeck = shuffle(makeDeck());
  state.pyramidCards = Array.from({ length: 12 }, () => ({ ...draw("pyramidDeck"), cleared: false, selected: false }));
  state.pyramidOpen = [];
  resetScore("Избери две карти със сбор 13");
  renderPyramid();
}

function renderPyramid() {
  const grid = $("#pyramidGrid");
  grid.innerHTML = "";
  state.pyramidCards.forEach((card, index) => {
    const button = document.createElement("button");
    button.className = `pyramid-card ${card.color}${card.selected ? " selected" : ""}${card.cleared ? " cleared" : ""}`;
    button.type = "button";
    button.disabled = card.cleared;
    button.textContent = card.cleared ? "✓" : `${card.rank}${card.suit}`;
    button.addEventListener("click", () => pickPyramid(index));
    grid.appendChild(button);
  });
}

function pickPyramid(index) {
  const card = state.pyramidCards[index];
  if (card.cleared) return;
  card.selected = !card.selected;
  state.pyramidOpen = state.pyramidCards.map((item, itemIndex) => (item.selected ? itemIndex : -1)).filter((itemIndex) => itemIndex >= 0);
  if (state.pyramidOpen.length > 2) {
    state.pyramidCards[state.pyramidOpen[0]].selected = false;
    state.pyramidOpen.shift();
  }
  if (state.pyramidOpen.length === 2) {
    const [a, b] = state.pyramidOpen;
    const sum = simpleValue(state.pyramidCards[a]) + simpleValue(state.pyramidCards[b]);
    if (sum === 13) {
      state.pyramidCards[a].cleared = true;
      state.pyramidCards[b].cleared = true;
      state.playerScore += 1;
      state.streak += 1;
      setStatus("Чифт за 13");
      addXp(28 + state.streak * 3, "Pyramid");
      if (state.pyramidCards.every((item) => item.cleared)) {
        setStatus("Пирамидата е изчистена");
        addXp(120, "перфектно");
      }
    } else {
      state.dealerScore += 1;
      state.streak = 0;
      setStatus(`Сбор ${sum}, трябва 13`);
      addXp(4, "опит");
    }
    state.pyramidCards.forEach((item) => {
      item.selected = false;
    });
    state.pyramidOpen = [];
    renderScores();
  }
  renderPyramid();
}

function resetKlondike() {
  const deck = shuffle(makeDeck()).map((card) => ({ ...card, faceUp: false }));
  state.klondikeFoundations = { "♠": [], "♥": [], "♦": [], "♣": [] };
  state.klondikeWaste = [];
  state.klondikeTableau = Array.from({ length: 7 }, (_, col) => {
    const pile = deck.splice(0, col + 1);
    pile[pile.length - 1].faceUp = true;
    return pile;
  });
  state.klondikeStock = deck;
  clearKlondikeSelection();
  resetScore("Тегли карта или качвай аса");
  renderKlondike();
}

function topFoundationSuit(suit) {
  const pile = state.klondikeFoundations[suit];
  return pile[pile.length - 1];
}

function canMoveToFoundation(card) {
  if (!card || !card.faceUp) return false;
  const top = topFoundationSuit(card.suit);
  if (!top) return card.rank === "A";
  return rankOrder(card) === rankOrder(top) + 1;
}

function canMoveToTableau(card, destinationPile) {
  if (!card || !card.faceUp) return false;
  const top = destinationPile[destinationPile.length - 1];
  if (!top) return card.rank === "K";
  if (!top.faceUp || top.color === card.color) return false;
  return rankOrder(card) === rankOrder(top) - 1;
}

function isValidTableauSequence(cards) {
  if (!cards.length || cards.some((card) => !card.faceUp)) return false;
  for (let i = 1; i < cards.length; i += 1) {
    const prev = cards[i - 1];
    const next = cards[i];
    if (prev.color === next.color || rankOrder(next) !== rankOrder(prev) - 1) return false;
  }
  return true;
}

function clearKlondikeSelection() {
  state.klondikeSelection = null;
}

function scoreKlondikeMove(label) {
  state.playerScore += 1;
  state.streak += 1;
  setStatus(label);
  addXp(20 + state.streak * 2, "Клондайк");
  renderScores();
}

function renderKlondike() {
  const stock = $("#klondikeStock");
  stock.textContent = state.klondikeStock.length ? `Тесте ${state.klondikeStock.length}` : "Ново минаване";

  const waste = $("#klondikeWaste");
  waste.innerHTML = "";
  const wasteTop = state.klondikeWaste[state.klondikeWaste.length - 1];
  waste.classList.toggle("selected-pile", state.klondikeSelection?.type === "waste");
  if (wasteTop) waste.appendChild(cardElement({ ...wasteTop, faceUp: true }));
  waste.draggable = Boolean(wasteTop);
  waste.ondragstart = (event) => {
    if (!wasteTop) return;
    state.klondikeSelection = { type: "waste" };
    event.dataTransfer.setData("text/plain", "waste");
  };

  const foundations = $("#klondikeFoundations");
  foundations.innerHTML = "";
  suits.forEach((suit) => {
    const pile = document.createElement("div");
    pile.className = "foundation-slot";
    pile.addEventListener("click", () => moveSelectedToFoundation(suit));
    pile.addEventListener("dragover", allowDrop);
    pile.addEventListener("drop", () => moveSelectedToFoundation(suit));
    const top = topFoundationSuit(suit);
    if (top) pile.appendChild(cardElement(top));
    else pile.textContent = suit;
    foundations.appendChild(pile);
  });

  const tableau = $("#klondikeTableau");
  tableau.innerHTML = "";
  state.klondikeTableau.forEach((pile, col) => {
    const column = document.createElement("div");
    column.className = "tableau-column";
    column.classList.toggle("selected-pile", state.klondikeSelection?.type === "tableau" && state.klondikeSelection.col === col);
    column.addEventListener("click", () => moveSelectedToTableau(col));
    column.addEventListener("dragover", allowDrop);
    column.addEventListener("drop", () => moveSelectedToTableau(col));
    pile.forEach((card, row) => {
      const button = document.createElement("button");
      const selected = state.klondikeSelection?.type === "tableau" && state.klondikeSelection.col === col && row >= state.klondikeSelection.row;
      button.className = `tableau-card${selected ? " selected-card" : ""}`;
      button.type = "button";
      button.draggable = card.faceUp;
      button.style.marginTop = row ? "-58px" : "0";
      button.appendChild(cardElement(card, !card.faceUp));
      button.addEventListener("dragstart", (event) => {
        if (!card.faceUp) return;
        state.klondikeSelection = { type: "tableau", col, row };
        event.dataTransfer.setData("text/plain", `tableau:${col}:${row}`);
      });
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        handleTableauCardClick(col, row);
      });
      column.appendChild(button);
    });
    tableau.appendChild(column);
  });
}

function allowDrop(event) {
  event.preventDefault();
}

function drawKlondikeStock() {
  if (!state.klondikeStock.length) {
    state.klondikeStock = state.klondikeWaste.reverse().map((card) => ({ ...card, faceUp: false }));
    state.klondikeWaste = [];
    setStatus("Тестето е обърнато наново");
    renderKlondike();
    return;
  }
  const card = state.klondikeStock.pop();
  card.faceUp = true;
  state.klondikeWaste.push(card);
  clearKlondikeSelection();
  setStatus(`Отвори ${card.rank}${card.suit}`);
  renderKlondike();
}

function selectWaste() {
  if (!state.klondikeWaste.length) return;
  state.klondikeSelection = { type: "waste" };
  setStatus("Избрана е отворената карта");
  renderKlondike();
}

function handleTableauCardClick(col, row) {
  const pile = state.klondikeTableau[col];
  const card = pile[row];
  if (!card.faceUp) {
    if (row === pile.length - 1) {
      card.faceUp = true;
      state.playerScore += 1;
      setStatus(`Обърна ${card.rank}${card.suit}`);
      addXp(8, "обръщане");
      renderScores();
      renderKlondike();
    }
    return;
  }

  if (state.klondikeSelection && moveSelectedToTableau(col)) return;

  const sequence = pile.slice(row);
  if (!isValidTableauSequence(sequence)) {
    setStatus("Тази последователност не може да се мести");
    return;
  }
  state.klondikeSelection = { type: "tableau", col, row };
  setStatus(`Избра ${card.rank}${card.suit}`);
  renderKlondike();
}

function moveWasteToFoundation() {
  const card = state.klondikeWaste[state.klondikeWaste.length - 1];
  if (!canMoveToFoundation(card)) {
    setStatus("Отворената карта не може да се качи");
    return false;
  }
  state.klondikeWaste.pop();
  state.klondikeFoundations[card.suit].push(card);
  clearKlondikeSelection();
  scoreKlondikeMove(`Качи ${card.rank}${card.suit}`);
  renderKlondike();
  checkKlondikeWin();
  return true;
}

function moveTableauToFoundation(col) {
  const pile = state.klondikeTableau[col];
  const card = pile[pile.length - 1];
  if (!canMoveToFoundation(card)) {
    setStatus("Тази карта още не може да се качи");
    return false;
  }
  pile.pop();
  state.klondikeFoundations[card.suit].push(card);
  if (pile.length) pile[pile.length - 1].faceUp = true;
  clearKlondikeSelection();
  scoreKlondikeMove(`Качи ${card.rank}${card.suit}`);
  renderKlondike();
  checkKlondikeWin();
  return true;
}

function moveSelectedToFoundation(suit) {
  const selection = state.klondikeSelection;
  if (!selection) return false;

  let card;
  if (selection.type === "waste") {
    card = state.klondikeWaste[state.klondikeWaste.length - 1];
  } else {
    const pile = state.klondikeTableau[selection.col];
    if (selection.row !== pile.length - 1) {
      setStatus("Във фондация се качва само най-горната карта");
      return false;
    }
    card = pile[pile.length - 1];
  }

  if (card.suit !== suit || !canMoveToFoundation(card)) {
    setStatus("Не може да се качи там");
    return false;
  }

  if (selection.type === "waste") {
    state.klondikeWaste.pop();
  } else {
    const pile = state.klondikeTableau[selection.col];
    pile.pop();
    if (pile.length) pile[pile.length - 1].faceUp = true;
  }
  state.klondikeFoundations[suit].push(card);
  clearKlondikeSelection();
  scoreKlondikeMove(`Качи ${card.rank}${card.suit}`);
  renderKlondike();
  checkKlondikeWin();
  return true;
}

function moveSelectedToTableau(destinationCol) {
  const selection = state.klondikeSelection;
  if (!selection) return false;

  let movingCards;
  if (selection.type === "waste") {
    movingCards = [state.klondikeWaste[state.klondikeWaste.length - 1]];
  } else {
    if (selection.col === destinationCol) return false;
    movingCards = state.klondikeTableau[selection.col].slice(selection.row);
  }

  if (!isValidTableauSequence(movingCards) || !canMoveToTableau(movingCards[0], state.klondikeTableau[destinationCol])) {
    setStatus("Не може да се сложи в тази колона");
    return false;
  }

  if (selection.type === "waste") {
    state.klondikeWaste.pop();
  } else {
    const sourcePile = state.klondikeTableau[selection.col];
    sourcePile.splice(selection.row);
    if (sourcePile.length) sourcePile[sourcePile.length - 1].faceUp = true;
  }

  state.klondikeTableau[destinationCol].push(...movingCards);
  clearKlondikeSelection();
  scoreKlondikeMove(`Премести ${movingCards[0].rank}${movingCards[0].suit}`);
  renderKlondike();
  return true;
}

function autoKlondike() {
  clearKlondikeSelection();
  if (moveWasteToFoundation()) return;
  for (let col = 0; col < state.klondikeTableau.length; col += 1) {
    if (moveTableauToFoundation(col)) return;
  }
  setStatus("Няма автоматичен ход");
}

function checkKlondikeWin() {
  const total = suits.reduce((sum, suit) => sum + state.klondikeFoundations[suit].length, 0);
  if (total === 52) {
    setStatus("Клондайк е завършен");
    addXp(300, "перфектен пасианс");
  }
}

function resetMines() {
  const { cols, rows } = getMinesDimensions();
  const total = cols * rows;
  const level = state.isGuest ? 1 : state.profile.level;
  const density = { easy: 0.11, medium: 0.15, hard: 0.2 }[state.difficulty] || 0.15;
  const mines = Math.min(Math.floor(total * 0.34), Math.max(8, Math.round(total * density) + level));
  state.minesCols = cols;
  state.minesRows = rows;
  state.minesTotal = mines;
  state.minesMode = "reveal";
  state.minesOver = false;
  state.minesCells = Array.from({ length: total }, (_, index) => ({
    index,
    mine: false,
    open: false,
    flag: false,
    count: 0,
  }));
  shuffle([...Array(total).keys()]).slice(0, mines).forEach((index) => {
    state.minesCells[index].mine = true;
  });
  state.minesCells.forEach((cell) => {
    cell.count = neighbors(cell.index, cols, rows).filter((idx) => state.minesCells[idx].mine).length;
  });
  openStartingSafeCell();
  resetScore(`Level ${level}: ${mines} мини`);
  $("#minesMessage").textContent = "Първата безопасна клетка е отворена. Ляв клик отваря, десен клик слага флаг.";
  renderMines();
}

function getMinesDimensions() {
  const rows = { easy: 7, medium: 8, hard: 9 }[state.difficulty] || 8;
  const sidePanel = window.innerWidth > 860 ? 230 : 28;
  const availableWidth = Math.max(420, window.innerWidth - sidePanel - 44);
  const availableHeight = Math.max(260, window.innerHeight - 250);
  const ratio = Math.min(3.6, Math.max(1.8, availableWidth / availableHeight));
  const cols = Math.min(30, Math.max(rows + 4, Math.round(rows * ratio)));
  return { cols, rows };
}

function openStartingSafeCell() {
  const zero = state.minesCells.find((cell) => !cell.mine && cell.count === 0);
  const safe = zero || state.minesCells.find((cell) => !cell.mine);
  if (safe) safe.open = true;
}

function neighbors(index, cols = 12, rows = 10) {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const found = [];
  for (let r = row - 1; r <= row + 1; r += 1) {
    for (let c = col - 1; c <= col + 1; c += 1) {
      if (r === row && c === col) continue;
      if (r >= 0 && r < rows && c >= 0 && c < cols) found.push(r * cols + c);
    }
  }
  return found;
}

function renderMines() {
  const grid = $("#minesGrid");
  grid.innerHTML = "";
  grid.style.setProperty("--mines-cols", state.minesCols);
  grid.style.setProperty("--mines-rows", state.minesRows);
  const safeLeft = state.minesCells.filter((cell) => !cell.mine && !cell.open).length;
  const unopened = state.minesCells.filter((cell) => !cell.open).length;
  $("#minesSafeLeft").textContent = safeLeft;
  $("#minesUnopened").textContent = unopened;
  $("#minesCount").textContent = state.minesTotal;
  $("#minesRevealModeBtn").classList.toggle("primary", state.minesMode === "reveal");
  $("#minesFlagModeBtn").classList.toggle("primary", state.minesMode === "flag");

  state.minesCells.forEach((cell) => {
    const button = document.createElement("button");
    button.className = `mine-cell${cell.open ? " open" : ""}${cell.flag ? " flagged" : ""}`;
    button.type = "button";
    button.textContent = cell.open ? (cell.mine ? "✹" : cell.count || "") : cell.flag ? "⚑" : "";
    button.addEventListener("click", () => revealMineCell(cell.index));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      toggleMineFlag(cell.index);
    });
    grid.appendChild(button);
  });
  window.requestAnimationFrame(fitMinesGrid);
}

function toggleMineFlag(index) {
  if (state.minesOver) return;
  const cell = state.minesCells[index];
  if (!cell.open) cell.flag = !cell.flag;
  $("#minesMessage").textContent = cell.flag ? "Сложи флаг." : "Махна флага.";
  renderMines();
}

function clickMine(index) {
  if (state.minesMode === "flag") {
    toggleMineFlag(index);
    return;
  }
  revealMineCell(index);
}

function revealMineCell(index) {
  if (state.minesOver) return;
  const cell = state.minesCells[index];
  if (cell.flag || cell.open) return;
  if (cell.mine) {
    cell.open = true;
    state.minesOver = true;
    state.dealerScore += 1;
    state.streak = 0;
    setStatus("Бум! Удари мина");
    $("#minesMessage").textContent = "Тук имаше мина.";
    addXp(5, "опит");
    state.minesCells.forEach((item) => {
      if (item.mine) item.open = true;
    });
    renderScores();
    renderMines();
    return;
  }
  floodOpen(index);
  state.playerScore += 1;
  state.streak += 1;
  const message = cell.count === 0 ? "Няма мина около тази клетка." : `Няма мина. Около нея има ${cell.count}.`;
  setStatus("Няма мина");
  $("#minesMessage").textContent = message;
  addXp(8 + state.streak, "Minesweeper");
  if (state.minesCells.every((item) => item.mine || item.open)) {
    state.minesOver = true;
    setStatus("Полето е изчистено");
    $("#minesMessage").textContent = "Победа! Всички безопасни клетки са отворени.";
    addXp(180, "чисто поле");
  }
  renderScores();
  renderMines();
}

function floodOpen(index) {
  const stack = [index];
  while (stack.length) {
    const current = stack.pop();
    const cell = state.minesCells[current];
    if (cell.open || cell.flag || cell.mine) continue;
    cell.open = true;
    if (cell.count === 0) {
      neighbors(current, state.minesCols, state.minesRows).forEach((idx) => {
        if (!state.minesCells[idx].open) stack.push(idx);
      });
    }
  }
}

function fitMinesGrid() {
  const grid = $("#minesGrid");
  if (!grid || state.currentGame !== "mines") return;
  const gap = Number.parseFloat(getComputedStyle(grid).gap) || 8;
  const parentWidth = grid.parentElement.clientWidth;
  const parentHeight = grid.clientHeight || grid.parentElement.clientHeight;
  const cellByWidth = (parentWidth - gap * (state.minesCols - 1)) / state.minesCols;
  const cellByHeight = (parentHeight - gap * (state.minesRows - 1)) / state.minesRows;
  const size = Math.max(18, Math.floor(Math.min(cellByWidth, cellByHeight)));
  grid.style.setProperty("--mine-size", `${size}px`);
  grid.style.width = `${size * state.minesCols + gap * (state.minesCols - 1)}px`;
  grid.style.height = `${size * state.minesRows + gap * (state.minesRows - 1)}px`;
}

function switchGame(game) {
  state.currentGame = game;
  $$(".game-view").forEach((view) => view.classList.toggle("active", view.id === game));
  $("#gameTable").className = `table table-${game}`;
  $("#gameKicker").textContent = titles[game].kicker;
  $("#gameTitle").textContent = titles[game].title;
  if (game === "blackjack") {
    state.playerScore = 0;
    state.dealerScore = 0;
    state.streak = 0;
    newBlackjack();
  }
  if (game === "war") resetWar();
  if (game === "memory") resetMemory();
  if (game === "higher") resetHigher();
  if (game === "redblack") resetRedBlack();
  if (game === "suit") resetSuit();
  if (game === "lucky13") resetLucky13();
  if (game === "baccarat") resetBaccarat();
  if (game === "snap") resetSnap();
  if (game === "pyramid") resetPyramid();
  if (game === "klondike") resetKlondike();
  if (game === "mines") resetMines();
}

function boot() {
  $("#createAccountBtn").addEventListener("click", createAccount);
  $("#loginAccountBtn").addEventListener("click", loginAccount);
  $("#guestPlayBtn").addEventListener("click", playAsGuest);
  $("#accountPasswordInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter") loginAccount();
  });
  $$(".game-tile").forEach((button) => button.addEventListener("click", () => chooseGame(button.dataset.game)));
  $$(".difficulty-option").forEach((button) => button.addEventListener("click", () => startSelectedDifficulty(button.dataset.difficulty)));
  $("#difficultyBackBtn").addEventListener("click", showLobby);
  $("#backToLobbyBtn").addEventListener("click", showLobby);
  $("#logoutBtn").addEventListener("click", logout);
  $("#profileSettingsBtn").addEventListener("click", openProfileModal);
  $("#arenaProfileName").addEventListener("click", openProfileModal);
  $("#closeProfileModalBtn").addEventListener("click", closeProfileModal);
  $("#modalBackLobbyBtn").addEventListener("click", () => {
    closeProfileModal();
    showLobby();
  });
  $("#modalLogoutBtn").addEventListener("click", logout);
  $("#modalNewMinesBtn").addEventListener("click", () => {
    closeProfileModal();
    if (state.currentGame === "mines") resetMines();
    else chooseGame("mines");
  });
  $("#hitBtn").addEventListener("click", blackjackHit);
  $("#standBtn").addEventListener("click", blackjackStand);
  $("#newBlackjackBtn").addEventListener("click", newBlackjack);
  $("#warDrawBtn").addEventListener("click", warDraw);
  $("#warResetBtn").addEventListener("click", resetWar);
  $("#memoryResetBtn").addEventListener("click", resetMemory);
  $("#higherBtn").addEventListener("click", () => guessHigher("higher"));
  $("#lowerBtn").addEventListener("click", () => guessHigher("lower"));
  $("#higherResetBtn").addEventListener("click", resetHigher);
  $("#guessRedBtn").addEventListener("click", () => guessRedBlack("red"));
  $("#guessBlackBtn").addEventListener("click", () => guessRedBlack("black"));
  $("#redBlackResetBtn").addEventListener("click", resetRedBlack);
  $$(".suit-controls button").forEach((button) => button.addEventListener("click", () => guessSuit(button.dataset.suit)));
  $("#under13Btn").addEventListener("click", () => guessLucky13("under"));
  $("#exact13Btn").addEventListener("click", () => guessLucky13("exact"));
  $("#over13Btn").addEventListener("click", () => guessLucky13("over"));
  $("#betPlayerBtn").addEventListener("click", () => betBaccarat("player"));
  $("#betBankerBtn").addEventListener("click", () => betBaccarat("banker"));
  $("#betTieBtn").addEventListener("click", () => betBaccarat("tie"));
  $("#snapYesBtn").addEventListener("click", () => guessSnap(true));
  $("#snapNoBtn").addEventListener("click", () => guessSnap(false));
  $("#snapResetBtn").addEventListener("click", resetSnap);
  $("#pyramidResetBtn").addEventListener("click", resetPyramid);
  $("#klondikeStock").addEventListener("click", drawKlondikeStock);
  $("#klondikeWaste").addEventListener("click", selectWaste);
  $("#klondikeMoveFoundationBtn").addEventListener("click", moveWasteToFoundation);
  $("#klondikeAutoBtn").addEventListener("click", autoKlondike);
  $("#klondikeResetBtn").addEventListener("click", resetKlondike);
  $("#minesRevealModeBtn").addEventListener("click", () => {
    state.minesMode = "reveal";
    $("#minesMessage").textContent = "Ляв клик върху клетка я отваря.";
    renderMines();
  });
  $("#minesFlagModeBtn").addEventListener("click", () => {
    state.minesMode = "flag";
    $("#minesMessage").textContent = "Десен клик върху клетка слага или маха флаг.";
    renderMines();
  });
  $("#minesResetBtn").addEventListener("click", resetMines);
  $("#minesTopResetBtn").addEventListener("click", resetMines);
  window.addEventListener("resize", fitMinesGrid);

  $("#arena").classList.add("hidden");
  $("#lobby").classList.add("hidden");
  $("#difficultyScreen").classList.add("hidden");
  const active = localStorage.getItem(activeAccountKey);
  if (active && getAccounts()[active]) loadAccount(active);
  else $("#authScreen").classList.remove("hidden");
}

boot();

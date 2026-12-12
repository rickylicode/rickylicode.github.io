const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const LANGUAGE_KEY = "one-page:language";
const savedLanguage = localStorage.getItem(LANGUAGE_KEY);
const state = {
  days: [],
  translations: new Map(),
  index: 0,
  language: savedLanguage === "en" ? "en" : "zh",
};

const UI = {
  zh: {
    brand: "一页", brandLabel: "一页首页", description: "每天用一物、一句、一观和一问，留住今天。",
    navObject: "一物", navSentence: "一句", navView: "一观", navQuestion: "一问", archiveButton: "往日",
    languageSwitch: "EN", languageLabel: "Switch to English", heroNote: "原创视觉演绎<br>非历史原作",
    objectPrefix: "今日一物", pageLabel: "第 {page} 页", threadLabel: "本期线索",
    sentenceLabel: "今日一句", objectLabel: "今日一物", viewLabel: "今日一观",
    questionLabel: "今日一问",
    answerLabel: "写给今天的自己", answerPlaceholder: "可以只写一句。答案仅保存在你现在使用的设备里。",
    privacy: "不会上传，也没有人评判。", saved: "已经留在这台设备里。",
    cardSaved: "卡片已经下载，可以发到微信或朋友圈。", saveAnswer: "保存回答", makeCard: "生成今日卡片",
    previousDay: "← 前一页", openArchive: "打开往日", nextDay: "后一页 →", archiveLabel: "往日",
    archiveTitle: "每一天，<br>都会留下来。", closeArchive: "关闭 ×", footerName: "一页 · 世界审美日历",
    footerCredit: "图片原创生成 · 文字原创整理", sharePage: "分享这一页", linkCopied: "链接已复制", email: "写信",
    loading: "正在展开今日一页…", unavailable: "这一页暂时没有展开，请稍后再来。", knowledgeLink: "{label} ↗",
    cardSentence: "今日一句", cardQuestion: "今日一问", cardAnswer: "我的回答", cardBrand: "一页 · www.rickyli.com",
  },
  en: {
    brand: "One Page", brandLabel: "One Page home", description: "One object, one sentence, one way of seeing, and one question for each day.",
    navObject: "Object", navSentence: "Sentence", navView: "View", navQuestion: "Question", archiveButton: "Archive",
    languageSwitch: "中文", languageLabel: "切换到中文", heroNote: "ORIGINAL VISUAL INTERPRETATION<br>NOT A HISTORICAL ARTWORK",
    objectPrefix: "OBJECT OF THE DAY", pageLabel: "PAGE {page}", threadLabel: "TODAY'S THREAD",
    sentenceLabel: "A Sentence for Today", objectLabel: "Object of the Day", viewLabel: "A Way of Seeing",
    questionLabel: "Today's Question",
    answerLabel: "A note to yourself", answerPlaceholder: "One sentence is enough. Your answer stays only on this device.",
    privacy: "Nothing is uploaded. No one is judging.", saved: "Saved on this device.",
    cardSaved: "The card has been downloaded and is ready to share.", saveAnswer: "Save answer", makeCard: "Create today's card",
    previousDay: "← Previous", openArchive: "Open archive", nextDay: "Next →", archiveLabel: "Archive",
    archiveTitle: "Every day,<br>kept in one place.", closeArchive: "Close ×", footerName: "One Page · A Daily Aesthetic Calendar",
    footerCredit: "Original generated images · Original editorial writing", sharePage: "Share this page", linkCopied: "Link copied", email: "Email",
    loading: "Opening today's page…", unavailable: "This page could not be opened. Please try again later.", knowledgeLink: "Source: {label} ↗",
    cardSentence: "A SENTENCE FOR TODAY", cardQuestion: "TODAY'S QUESTION", cardAnswer: "MY ANSWER", cardBrand: "One Page · www.rickyli.com",
  },
};

const text = () => UI[state.language];
const answerKey = (date) => `one-page:answer:${date}`;
const normalizeAnswer = (value = "") => [...value.trim()].slice(0, 120).join("");
const formatParts = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day };
};

const todayInLosAngeles = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};

function localizedDay(day) {
  if (state.language !== "en") return day;
  return { ...day, ...(state.translations.get(day.date) || {}) };
}

function setText(selector, value) { $(selector).textContent = value; }

function formatCardDate(iso) {
  const { year, month, day } = formatParts(iso);
  if (state.language === "en") {
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    return `${months[month - 1]} ${String(day).padStart(2, "0")} · ${year}`;
  }
  return iso.replaceAll("-", " · ");
}

function applyInterfaceLanguage() {
  const copy = text();
  document.documentElement.lang = state.language === "en" ? "en" : "zh-CN";
  $("meta[name='description']").content = copy.description;
  $("meta[property='og:description']").content = copy.description;
  $("#brand").textContent = copy.brand;
  $("#brand").setAttribute("aria-label", copy.brandLabel);
  $("#language-toggle").textContent = copy.languageSwitch;
  $("#language-toggle").setAttribute("aria-label", copy.languageLabel);
  $("#hero-note").innerHTML = copy.heroNote;
  $("#thread").dataset.label = copy.threadLabel;
  $("#archive-title").innerHTML = copy.archiveTitle;
  $("#footer-name").textContent = copy.footerName;
  $("#footer-credit").textContent = copy.footerCredit;
  $("#answer").placeholder = copy.answerPlaceholder;
  $$('[data-i18n]').forEach((element) => {
    const value = copy[element.dataset.i18n];
    if (value) element.textContent = value;
  });
  if (!state.days.length) {
    setText("#loading", copy.loading);
    return;
  }
  renderArchive();
  render(state.days[state.index], false, false);
}

function render(day, pushState = true, scrollToTop = true) {
  state.index = state.days.findIndex((item) => item.date === day.date);
  const copy = text();
  const content = localizedDay(day);
  const date = formatParts(day.date);
  const image = $("#hero-image");
  image.src = day.image;
  image.alt = content.alt;
  const month = state.language === "en"
    ? new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(`${day.date}T00:00:00Z`)).toUpperCase()
    : `${date.month}月`;
  setText("#hero-month", month);
  setText("#hero-day", String(date.day).padStart(2, "0"));
  setText("#hero-year", `${date.year} · ${copy.pageLabel.replace("{page}", String(state.index + 1).padStart(3, "0"))}`);
  setText("#hero-object", `${copy.objectPrefix} · ${content.objectName}`);
  setText("#hero-title", content.title);
  const dateNote = $("#date-note");
  dateNote.textContent = content.dateNote;
  dateNote.href = day.dateSource.url;
  dateNote.setAttribute("aria-label", `${content.dateNote} — ${day.dateSource.label}`);
  $("#thread").replaceChildren(...content.threads.map((word) => Object.assign(document.createElement("span"), { textContent: word })));
  setText("#quote-text", `“${content.quote}”`);
  setText("#quote-source", `—— ${content.quoteSource}`);
  setText("#object-headline", content.headline);
  $("#object-body").replaceChildren(...content.body.map((value) => Object.assign(document.createElement("p"), { textContent: value })));
  const knowledge = $("#knowledge-source");
  knowledge.href = day.knowledgeSource.url;
  knowledge.textContent = copy.knowledgeLink.replace("{label}", day.knowledgeSource.label);
  setText("#view-heading", content.viewHeadline);
  setText("#view-text", content.view);
  setText("#question-text", content.question);
  $("#answer").value = normalizeAnswer(localStorage.getItem(answerKey(day.date)) || "");
  setText("#save-state", copy.privacy);
  $("#prev-day").disabled = state.index === 0;
  $("#next-day").disabled = state.index === state.days.length - 1;
  document.title = `${content.title} · ${copy.brand}`;
  $$(".archive-card").forEach((card) => card.classList.toggle("is-current", card.dataset.date === day.date));
  if (pushState) history.pushState({ date: day.date }, "", `?date=${day.date}`);
  if (scrollToTop) window.scrollTo({ top: 0, behavior: "instant" });
}

function renderArchive() {
  const grid = $("#archive-grid");
  grid.replaceChildren(...state.days.slice().reverse().map((day) => {
    const content = localizedDay(day);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "archive-card";
    card.dataset.date = day.date;
    const image = Object.assign(document.createElement("img"), { src: day.image, alt: "", loading: "lazy" });
    const small = Object.assign(document.createElement("small"), { textContent: day.date.replaceAll("-", ".") });
    const title = Object.assign(document.createElement("h3"), { textContent: content.title });
    card.append(image, small, title);
    card.addEventListener("click", () => { render(day); closeArchive(); });
    return card;
  }));
}

function openArchive() { $("#archive").hidden = false; $("#today").hidden = true; $("#archive").scrollIntoView(); }
function closeArchive() { $("#archive").hidden = true; $("#today").hidden = false; window.scrollTo({ top: 0 }); }

function saveAnswer() {
  const day = state.days[state.index];
  const answer = normalizeAnswer($("#answer").value);
  $("#answer").value = answer;
  localStorage.setItem(answerKey(day.date), answer);
  setText("#save-state", text().saved);
}

function roundedImage(ctx, image, x, y, width, height, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.clip();
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale, sh = height / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
  ctx.restore();
}

function wrapText(ctx, value, x, y, maxWidth, lineHeight, maxLines = 8) {
  const words = state.language === "en" ? value.split(/(\s+)/) : [...value];
  let line = "", lines = [];
  for (const word of words) {
    const trial = line + word;
    if (ctx.measureText(trial).width > maxWidth && line.trim()) { lines.push(line.trim()); line = word.trimStart(); }
    else line = trial;
  }
  if (line.trim()) lines.push(line.trim());
  lines.slice(0, maxLines).forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
  return Math.min(lines.length, maxLines) * lineHeight;
}

async function makeShareCard() {
  saveAnswer();
  const day = state.days[state.index];
  const content = localizedDay(day);
  const copy = text();
  const cardWidth = 1200;
  const cardHeight = 1800;
  const canvas = $("#share-canvas");
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  const ctx = canvas.getContext("2d");
  const image = new Image(); image.crossOrigin = "anonymous"; image.src = day.image;
  await image.decode();
  await document.fonts.ready;
  const footerBaseline = 1696;
  const answerBottom = footerBaseline - 76;
  ctx.fillStyle = "#efe9dc"; ctx.fillRect(0, 0, cardWidth, cardHeight);
  roundedImage(ctx, image, 72, 72, 1056, 704, 2);
  const gradient = ctx.createLinearGradient(0, 420, 0, 776); gradient.addColorStop(0, "rgba(8,24,30,0)"); gradient.addColorStop(1, "rgba(8,24,30,.78)");
  ctx.fillStyle = gradient; ctx.fillRect(72, 360, 1056, 416);
  ctx.fillStyle = "#fff8e8"; ctx.font = `500 ${state.language === "en" ? 68 : 82}px Songti SC, STSong, Georgia, serif`; ctx.fillText(content.title, 116, 674);
  ctx.font = "700 23px ui-monospace, monospace"; ctx.fillText(formatCardDate(day.date), 116, 726);

  ctx.fillStyle = "#b85d3d"; ctx.font = "700 22px sans-serif"; ctx.fillText(copy.cardSentence, 86, 850);
  ctx.fillStyle = "#17313a"; ctx.font = `500 ${state.language === "en" ? 38 : 42}px Songti SC, STSong, Georgia, serif`;
  const quoteHeight = wrapText(ctx, `“${content.quote}”`, 86, 908, 1020, 60, 3);
  const sourceY = 918 + quoteHeight;
  ctx.fillStyle = "rgba(23,49,58,.62)"; ctx.font = "400 24px Songti SC, STSong, Georgia, serif"; ctx.fillText(`— ${content.quoteSource}`, 86, sourceY);

  const questionLabelY = sourceY + 76;
  ctx.fillStyle = "#b85d3d"; ctx.font = "700 22px sans-serif"; ctx.fillText(copy.cardQuestion, 86, questionLabelY);
  ctx.fillStyle = "#17313a"; ctx.font = `500 ${state.language === "en" ? 38 : 42}px Songti SC, STSong, Georgia, serif`;
  const qHeight = wrapText(ctx, content.question, 86, questionLabelY + 58, 1020, 58, 3);
  const answer = normalizeAnswer($("#answer").value);
  if (answer) {
    const dividerY = questionLabelY + 78 + qHeight;
    ctx.strokeStyle = "rgba(23,49,58,.2)"; ctx.beginPath(); ctx.moveTo(86, dividerY); ctx.lineTo(1114, dividerY); ctx.stroke();
    ctx.fillStyle = "#b85d3d"; ctx.font = "700 20px sans-serif"; ctx.fillText(copy.cardAnswer, 86, dividerY + 48);
    const answerY = dividerY + 98;
    const answerLines = Math.max(1, Math.min(5, Math.floor((answerBottom - answerY) / 44) + 1));
    ctx.font = "400 30px Songti SC, STSong, Georgia, serif"; ctx.fillStyle = "rgba(23,49,58,.82)"; wrapText(ctx, answer, 86, answerY, 1020, 44, answerLines);
  }
  ctx.font = "700 22px sans-serif"; ctx.fillStyle = "#b85d3d"; ctx.fillText(copy.cardBrand, 86, footerBaseline);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const filename = state.language === "en" ? `One-Page-${day.date}.png` : `一页-${day.date}.png`;
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: `${content.title} · ${copy.brand}`, text: content.question }).catch(() => {});
  } else {
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = file.name; link.click(); URL.revokeObjectURL(link.href);
    setText("#save-state", copy.cardSaved);
  }
}

async function shareLink() {
  const day = state.days[state.index];
  const content = localizedDay(day);
  const url = new URL(location.href); url.searchParams.set("date", day.date);
  if (navigator.share) await navigator.share({ title: `${content.title} · ${text().brand}`, text: content.question, url: url.href }).catch(() => {});
  else { await navigator.clipboard.writeText(url.href); $("#share-link").textContent = text().linkCopied; }
}

function toggleLanguage() {
  state.language = state.language === "zh" ? "en" : "zh";
  localStorage.setItem(LANGUAGE_KEY, state.language);
  applyInterfaceLanguage();
}

async function init() {
  try {
    applyInterfaceLanguage();
    const [daysResponse, translationsResponse] = await Promise.all([
      fetch("data/days.json", { cache: "no-store" }),
      fetch("data/days.en.json", { cache: "no-store" }),
    ]);
    if (!daysResponse.ok || !translationsResponse.ok) throw new Error("content unavailable");
    state.days = (await daysResponse.json()).sort((a, b) => a.date.localeCompare(b.date));
    state.translations = new Map((await translationsResponse.json()).map((day) => [day.date, day]));
    if (!state.days.length) throw new Error("content empty");
    renderArchive();
    const requested = new URLSearchParams(location.search).get("date");
    const today = todayInLosAngeles();
    const chosen = state.days.find((day) => day.date === requested) || [...state.days].reverse().find((day) => day.date <= today) || state.days[0];
    render(chosen, false);
    $("#loading").remove(); $("#app").hidden = false;
  } catch (error) {
    $("#loading").textContent = text().unavailable;
  }
}

$$('.archive-open').forEach((button) => button.addEventListener('click', openArchive));
$(".archive-close").addEventListener("click", closeArchive);
$("#language-toggle").addEventListener("click", toggleLanguage);
$("#prev-day").addEventListener("click", () => render(state.days[state.index - 1]));
$("#next-day").addEventListener("click", () => render(state.days[state.index + 1]));
$("#save-answer").addEventListener("click", saveAnswer);
$("#make-card").addEventListener("click", makeShareCard);
$("#share-link").addEventListener("click", shareLink);
window.addEventListener("popstate", (event) => {
  const date = event.state?.date || new URLSearchParams(location.search).get("date");
  const day = state.days.find((item) => item.date === date); if (day) render(day, false);
});
init();

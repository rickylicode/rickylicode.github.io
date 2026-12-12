const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const state = { days: [], index: 0 };

const formatParts = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day };
};

const todayInLosAngeles = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};

const answerKey = (date) => `one-page:answer:${date}`;
const normalizeAnswer = (value = "") => [...value.trim()].slice(0, 120).join("");

function setText(selector, value) { $(selector).textContent = value; }

function render(day, pushState = true) {
  state.index = state.days.findIndex((item) => item.date === day.date);
  const date = formatParts(day.date);
  const image = $("#hero-image");
  image.src = day.image;
  image.alt = day.alt;
  setText("#hero-month", `${date.month}月`);
  setText("#hero-day", String(date.day).padStart(2, "0"));
  setText("#hero-year", `${date.year} · 第 ${String(state.index + 1).padStart(3, "0")} 页`);
  setText("#hero-object", `今日一物 · ${day.objectName}`);
  setText("#hero-title", day.title);
  const dateNote = $("#date-note");
  dateNote.textContent = day.dateNote;
  dateNote.href = day.dateSource.url;
  dateNote.setAttribute("aria-label", `${day.dateNote}，来源：${day.dateSource.label}`);
  $("#thread").replaceChildren(...day.threads.map((word) => Object.assign(document.createElement("span"), { textContent: word })));
  setText("#quote-text", `“${day.quote}”`);
  setText("#quote-source", `—— ${day.quoteSource}`);
  setText("#object-headline", day.headline);
  $("#object-body").replaceChildren(...day.body.map((text) => Object.assign(document.createElement("p"), { textContent: text })));
  const knowledge = $("#knowledge-source");
  knowledge.href = day.knowledgeSource.url;
  knowledge.textContent = `${day.knowledgeSource.label} ↗`;
  setText("#view-text", day.view);
  setText("#question-text", day.question);
  $("#answer").value = normalizeAnswer(localStorage.getItem(answerKey(day.date)) || "");
  setText("#save-state", "不会上传，也没有人评判。");
  $("#prev-day").disabled = state.index === 0;
  $("#next-day").disabled = state.index === state.days.length - 1;
  document.title = `${day.title} · 一页`;
  $$(".archive-card").forEach((card) => card.classList.toggle("is-current", card.dataset.date === day.date));
  if (pushState) history.pushState({ date: day.date }, "", `?date=${day.date}`);
  window.scrollTo({ top: 0, behavior: "instant" });
}

function renderArchive() {
  const grid = $("#archive-grid");
  grid.replaceChildren(...state.days.slice().reverse().map((day) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "archive-card";
    card.dataset.date = day.date;
    const image = Object.assign(document.createElement("img"), { src: day.image, alt: "", loading: "lazy" });
    const small = Object.assign(document.createElement("small"), { textContent: day.date.replaceAll("-", ".") });
    const title = Object.assign(document.createElement("h3"), { textContent: day.title });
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
  setText("#save-state", "已经留在这台设备里。");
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

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 8) {
  const chars = [...text]; let line = "", lines = [];
  for (const char of chars) {
    const trial = line + char;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = char; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((value, index) => ctx.fillText(value, x, y + index * lineHeight));
  return Math.min(lines.length, maxLines) * lineHeight;
}

async function makeShareCard() {
  saveAnswer();
  const day = state.days[state.index];
  const canvas = $("#share-canvas"), ctx = canvas.getContext("2d");
  const image = new Image(); image.crossOrigin = "anonymous"; image.src = day.image;
  await image.decode();
  ctx.fillStyle = "#efe9dc"; ctx.fillRect(0, 0, 1200, 1800);
  roundedImage(ctx, image, 72, 72, 1056, 704, 2);
  const gradient = ctx.createLinearGradient(0, 420, 0, 776); gradient.addColorStop(0, "rgba(8,24,30,0)"); gradient.addColorStop(1, "rgba(8,24,30,.78)");
  ctx.fillStyle = gradient; ctx.fillRect(72, 360, 1056, 416);
  ctx.fillStyle = "#fff8e8"; ctx.font = "500 82px Songti SC, STSong, serif"; ctx.fillText(day.title, 116, 674);
  ctx.font = "700 23px ui-monospace, monospace"; ctx.fillText(day.date.replaceAll("-", " · "), 116, 726);

  ctx.fillStyle = "#b85d3d"; ctx.font = "700 22px sans-serif"; ctx.fillText("今日一句", 86, 850);
  ctx.fillStyle = "#17313a"; ctx.font = "500 42px Songti SC, STSong, serif";
  const quoteHeight = wrapText(ctx, `“${day.quote}”`, 86, 908, 1020, 60, 3);
  const sourceY = 918 + quoteHeight;
  ctx.fillStyle = "rgba(23,49,58,.62)"; ctx.font = "400 24px Songti SC, STSong, serif"; ctx.fillText(`—— ${day.quoteSource}`, 86, sourceY);

  const questionLabelY = sourceY + 76;
  ctx.fillStyle = "#b85d3d"; ctx.font = "700 22px sans-serif"; ctx.fillText("今日一问", 86, questionLabelY);
  ctx.fillStyle = "#17313a"; ctx.font = "500 42px Songti SC, STSong, serif";
  const qHeight = wrapText(ctx, day.question, 86, questionLabelY + 58, 1020, 58, 3);
  const answer = normalizeAnswer($("#answer").value);
  if (answer) {
    const dividerY = questionLabelY + 78 + qHeight;
    ctx.strokeStyle = "rgba(23,49,58,.2)"; ctx.beginPath(); ctx.moveTo(86, dividerY); ctx.lineTo(1114, dividerY); ctx.stroke();
    ctx.fillStyle = "#b85d3d"; ctx.font = "700 20px sans-serif"; ctx.fillText("我的回答", 86, dividerY + 48);
    ctx.font = "400 30px Songti SC, STSong, serif"; ctx.fillStyle = "rgba(23,49,58,.82)"; wrapText(ctx, answer, 86, dividerY + 98, 1020, 44, 5);
  }
  ctx.font = "700 22px sans-serif"; ctx.fillStyle = "#b85d3d"; ctx.fillText("一页 · www.rickyli.com", 86, 1760);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], `一页-${day.date}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: `${day.title} · 一页`, text: day.question }).catch(() => {});
  } else {
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = file.name; link.click(); URL.revokeObjectURL(link.href);
    setText("#save-state", "卡片已经下载，可以发到微信或朋友圈。");
  }
}

async function shareLink() {
  const day = state.days[state.index];
  const url = new URL(location.href); url.searchParams.set("date", day.date);
  if (navigator.share) await navigator.share({ title: `${day.title} · 一页`, text: day.question, url: url.href }).catch(() => {});
  else { await navigator.clipboard.writeText(url.href); $("#share-link").textContent = "链接已复制"; }
}

async function init() {
  try {
    const response = await fetch("data/days.json", { cache: "no-store" });
    if (!response.ok) throw new Error("content unavailable");
    state.days = (await response.json()).sort((a, b) => a.date.localeCompare(b.date));
    if (!state.days.length) throw new Error("content empty");
    renderArchive();
    const requested = new URLSearchParams(location.search).get("date");
    const today = todayInLosAngeles();
    const chosen = state.days.find((day) => day.date === requested) || [...state.days].reverse().find((day) => day.date <= today) || state.days[0];
    render(chosen, false);
    $("#loading").remove(); $("#app").hidden = false;
  } catch (error) {
    $("#loading").textContent = "这一页暂时没有展开，请稍后再来。";
  }
}

$$('.archive-open').forEach((button) => button.addEventListener('click', openArchive));
$(".archive-close").addEventListener("click", closeArchive);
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

const params = new URLSearchParams(window.location.search);
const surveyId = Number(params.get("id"));

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
const content = document.getElementById("content");
const summaryBox = document.getElementById("summary");
const emptyNote = document.getElementById("empty-note");
const details = document.getElementById("details");
const chartSection = document.getElementById("chart-section");
const questionBox = document.getElementById("question-stats");
const submissionsBox = document.getElementById("submissions");

const TYPE_LABELS = {
  single: "Один вариант",
  multiple: "Несколько вариантов",
  text: "Текстовый ответ",
};
const BUCKETS = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];
const MAX_ROWS = 100;
let currentSubmissions = [];
let currentIsTest = false;

function goToLogin() {
  clearToken();
  window.location.href = "login.html";
}

function showFatal(text) {
  pageTitle.textContent = text;
  pageSubtitle.textContent = "";
  content.hidden = true;
}

function formatNumber(value) {
  return String(Math.round(value * 100) / 100);
}

function formatDateTime(isoString) {
  return new Date(isoString + "Z").toLocaleString("ru-RU");
}

function tile(value, label) {
  const node = el("div", "tile");
  node.appendChild(el("div", "tile-value", value));
  node.appendChild(el("div", "tile-label", label));
  return node;
}

function renderSummary(stats) {
  summaryBox.replaceChildren();
  summaryBox.appendChild(tile(String(stats.submissions_count), "прохождений"));
  if (stats.is_test && stats.submissions_count > 0) {
    summaryBox.appendChild(
      tile(formatNumber(stats.avg_score) + " из " + formatNumber(stats.max_score), "средний балл")
    );
    summaryBox.appendChild(tile(formatNumber(stats.avg_percent) + "%", "средний результат"));
  }
}

function barRow(option, isTest) {
  const row = el("div", "bar-row");
  const mark = isTest && option.is_correct ? " ✓" : "";
  row.appendChild(el("span", "bar-label", option.text + mark));

  const track = el("div", "bar-track");
  const fill = el("div", isTest && option.is_correct ? "bar-fill correct" : "bar-fill");
  fill.style.width = Math.min(option.percent, 100) + "%";
  track.appendChild(fill);
  row.appendChild(track);

  row.appendChild(el("span", "bar-value", option.count + " · " + formatNumber(option.percent) + "%"));
  return row;
}

function renderQuestionStat(qs, index, weights, stats) {
  const card = el("div", "stat-card");
  card.appendChild(el("h3", "", index + 1 + ". " + qs.text));

  const meta = [TYPE_LABELS[qs.type] || qs.type];
  meta.push("ответили " + qs.answered + " из " + stats.submissions_count);
  if (stats.is_test) {
    const weight = weights.get(qs.question_id);
    const total = weight !== undefined ? " из " + formatNumber(weight) : "";
    meta.push("средний балл " + formatNumber(qs.avg_points) + total);
  }
  card.appendChild(el("p", "muted", meta.join(" · ")));

  if (qs.type === "text") {
    if (qs.text_answers.length === 0) {
      card.appendChild(el("p", "muted", "Текстовых ответов пока нет."));
    } else {
      const list = el("ul", "text-answers");
      for (const answer of qs.text_answers) {
        list.appendChild(el("li", "", answer));
      }
      card.appendChild(list);
    }
  } else {
    for (const option of qs.options) {
      card.appendChild(barRow(option, stats.is_test));
    }
  }
  return card;
}

function renderChart(submissions) {
  if (typeof Chart === "undefined") {
    return;
  }
  const scored = submissions.filter((s) => s.max_score > 0);
  if (scored.length === 0) {
    return;
  }

  const counts = [0, 0, 0, 0, 0];
  for (const s of scored) {
    const percent = (s.score / s.max_score) * 100;
    const bucket = Math.min(Math.floor(percent / 20), 4);
    counts[bucket] += 1;
  }

  chartSection.hidden = false;
  new Chart(document.getElementById("chart"), {
    type: "bar",
    data: {
      labels: BUCKETS,
      datasets: [{ label: "Прохождений", data: counts, backgroundColor: "#2f6fed" }],
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });
}

function tableRow(cells, tag) {
  const row = document.createElement("tr");
  for (const text of cells) {
    row.appendChild(el(tag, "", text));
  }
  return row;
}

function renderSubmissions(list, isTest) {
  submissionsBox.replaceChildren();

  const head = isTest ? ["Респондент", "Результат", "Дата"] : ["Респондент", "Дата"];
  const table = el("table", "data-table");
  const thead = document.createElement("thead");
  thead.appendChild(tableRow(head, "th"));
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const s of list.slice(0, MAX_ROWS)) {
    const cells = [s.respondent_name || "Аноним"];
    if (isTest) {
      cells.push(formatNumber(s.score) + " из " + formatNumber(s.max_score));
    }
    cells.push(formatDateTime(s.submitted_at));
    tbody.appendChild(tableRow(cells, "td"));
  }
  table.appendChild(tbody);

  const wrap = el("div", "table-wrap");
  wrap.appendChild(table);
  submissionsBox.appendChild(wrap);

  if (list.length > MAX_ROWS) {
    submissionsBox.appendChild(
      el("p", "muted", "Показаны последние " + MAX_ROWS + " из " + list.length + ".")
    );
  }
}

function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replaceAll('"', '""') + '"';
}

function csvNumber(value) {
  return formatNumber(value).replace(".", ",");
}

function downloadCsv() {
  const header = currentIsTest
    ? ["Респондент", "Баллы", "Максимум", "Дата"]
    : ["Респондент", "Дата"];
  const lines = [header.map(csvCell).join(";")];

  for (const s of currentSubmissions) {
    const row = [s.respondent_name || "Аноним"];
    if (currentIsTest) {
      row.push(csvNumber(s.score), csvNumber(s.max_score));
    }
    row.push(formatDateTime(s.submitted_at));
    lines.push(row.map(csvCell).join(";"));
  }

  const text = "\ufeff" + lines.join("\r\n");
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "results-survey-" + surveyId + ".csv";
  link.click();
  URL.revokeObjectURL(url);
}

document.getElementById("download-csv").addEventListener("click", downloadCsv);

async function load() {
  if (!getToken()) {
    goToLogin();
    return;
  }
  if (!Number.isInteger(surveyId) || surveyId <= 0) {
    showFatal("Некорректная ссылка");
    return;
  }

  try {
    const [surveyRes, statsRes, subsRes] = await Promise.all([
      apiFetch("/surveys/" + surveyId),
      apiFetch("/surveys/" + surveyId + "/stats"),
      apiFetch("/surveys/" + surveyId + "/submissions"),
    ]);

    if ([surveyRes, statsRes, subsRes].some((r) => r.status === 401)) {
      goToLogin();
      return;
    }
    if (surveyRes.status === 404) {
      showFatal("Опрос не найден");
      return;
    }
    if (!surveyRes.ok || !statsRes.ok || !subsRes.ok) {
      showFatal("Не удалось загрузить статистику");
      return;
    }

    const survey = await surveyRes.json();
    const stats = await statsRes.json();
    const submissions = await subsRes.json();
    currentSubmissions = submissions;
    currentIsTest = stats.is_test;

    document.title = "Статистика: " + survey.title;
    pageTitle.textContent = survey.title;
    pageSubtitle.textContent = "Опрос №" + survey.id + " · " + (stats.is_test ? "тест" : "опрос");

    renderSummary(stats);
    content.hidden = false;

    if (stats.submissions_count === 0) {
      emptyNote.hidden = false;
      return;
    }

    const weights = new Map(survey.questions.map((q) => [q.id, q.weight]));
    stats.questions.forEach((qs, index) => {
      questionBox.appendChild(renderQuestionStat(qs, index, weights, stats));
    });
    renderSubmissions(submissions, stats.is_test);
    details.hidden = false;
    renderChart(submissions);
  } catch (error) {
    showFatal("Не удалось связаться с сервером.");
  }
}

document.getElementById("back").addEventListener("click", () => {
  window.location.href = "cabinet.html";
});

load();
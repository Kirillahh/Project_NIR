const params = new URLSearchParams(window.location.search);
const surveyId = Number(params.get("id"));

const titleBox = document.getElementById("title");
const descBox = document.getElementById("description");
const form = document.getElementById("take-form");
const questionsBox = document.getElementById("questions");
const nameInput = document.getElementById("respondent-name");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submit-btn");
const resultBox = document.getElementById("result");

let survey = null;
const questionNodes = [];

function showFatal(text) {
  titleBox.textContent = text;
  descBox.textContent = "";
  form.hidden = true;
}

function formatNumber(value) {
  return String(Math.round(value * 100) / 100);
}

function renderQuestion(q, index) {
  const block = el("div", "question");

  const heading = el("h3", "", index + 1 + ". " + q.text);
  if (q.is_required) {
    heading.appendChild(el("span", "required", " *"));
  }
  block.appendChild(heading);

  const hints = [];
  if (q.type === "multiple") {
    hints.push("Можно выбрать несколько вариантов");
  }
  if (survey.is_test) {
    hints.push("Максимум баллов: " + formatNumber(q.weight));
  }
  if (hints.length > 0) {
    block.appendChild(el("p", "muted", hints.join(" · ")));
  }

  const inputs = [];
  if (q.type === "text") {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 2000;
    input.placeholder = "Ваш ответ";
    input.setAttribute("aria-label", q.text);
    block.appendChild(input);
    inputs.push(input);
  } else {
    for (const option of q.options) {
      const label = el("label", "option");
      const input = document.createElement("input");
      input.type = q.type === "single" ? "radio" : "checkbox";
      input.name = "q" + q.id;
      input.value = option.id;
      label.appendChild(input);
      label.appendChild(el("span", "", option.text));
      block.appendChild(label);
      inputs.push(input);
    }
  }

  questionNodes.push({ question: q, inputs: inputs });
  return block;
}

function collectAnswers() {
  const answers = [];
  for (const [index, node] of questionNodes.entries()) {
    const q = node.question;
    let answer = null;

    if (q.type === "text") {
      const text = node.inputs[0].value.trim();
      if (text) {
        answer = { question_id: q.id, text: text };
      }
    } else {
      const ids = node.inputs.filter((i) => i.checked).map((i) => Number(i.value));
      if (ids.length > 0) {
        answer = { question_id: q.id, selected_option_ids: ids };
      }
    }

    if (answer) {
      answers.push(answer);
    } else if (q.is_required) {
      return { error: "Ответьте на вопрос " + (index + 1) };
    }
  }
  return { answers: answers };
}

function showResult(data) {
  form.hidden = true;
  resultBox.replaceChildren();
  resultBox.appendChild(el("h2", "", "Спасибо за ответы!"));

  if (data.is_test) {
    const percent = data.max_score > 0 ? Math.round((data.score / data.max_score) * 100) : 0;
    resultBox.appendChild(
      el("p", "result-score", formatNumber(data.score) + " из " + formatNumber(data.max_score))
    );
    resultBox.appendChild(el("p", "muted", "Это " + percent + "% от максимума"));

    const list = el("div", "result-list");
    const byId = new Map(data.answers.map((a) => [a.question_id, a]));
    questionNodes.forEach(({ question }, index) => {
      const r = byId.get(question.id);
      if (!r) {
        return;
      }
      const row = el("div", "result-row");
      row.appendChild(el("span", "", index + 1 + ". " + question.text));

      let status = "bad";
      if (r.max_points > 0 && r.points >= r.max_points) {
        status = "ok";
      } else if (r.points > 0) {
        status = "part";
      }
      row.appendChild(
        el("span", status, formatNumber(r.points) + " из " + formatNumber(r.max_points))
      );
      list.appendChild(row);
    });
    resultBox.appendChild(list);
  } else {
    resultBox.appendChild(el("p", "muted", "Ваши ответы сохранены."));
  }
  
  const again = el("button", "secondary", "Пройти ещё раз");
  again.type = "button";
  again.addEventListener("click", () => window.location.reload());
  resultBox.appendChild(again);

  resultBox.hidden = false;
  window.scrollTo(0, 0);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";

  const collected = collectAnswers();
  if (collected.error) {
    message.textContent = collected.error;
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await apiFetch("/public/surveys/" + surveyId + "/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        respondent_name: nameInput.value.trim() || null,
        answers: collected.answers,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      message.textContent = errorText(data);
      submitBtn.disabled = false;
      return;
    }
    showResult(data);
  } catch (error) {
    message.textContent = "Не удалось связаться с сервером.";
    submitBtn.disabled = false;
  }
});

async function load() {
  if (!Number.isInteger(surveyId) || surveyId <= 0) {
    showFatal("Некорректная ссылка");
    return;
  }

  try {
    const response = await apiFetch("/public/surveys/" + surveyId);
    if (response.status === 404) {
      showFatal("Опрос не найден или ещё не опубликован");
      return;
    }
    if (!response.ok) {
      showFatal("Не удалось загрузить опрос");
      return;
    }

    survey = await response.json();
    document.title = survey.title;
    titleBox.textContent = survey.title;
    descBox.textContent = survey.description;

    if (survey.questions.length === 0) {
      descBox.textContent = "В этом опросе пока нет вопросов.";
      return;
    }

    survey.questions.forEach((q, index) => {
      questionsBox.appendChild(renderQuestion(q, index));
    });
    form.hidden = false;
  } catch (error) {
    showFatal("Не удалось связаться с сервером.");
  }
}

load();
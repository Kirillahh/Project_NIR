const titleInput = document.getElementById("survey-title");
const descInput = document.getElementById("survey-description");
const testBox = document.getElementById("survey-is-test");
const questionsBox = document.getElementById("questions");
const message = document.getElementById("message");
const saveBtn = document.getElementById("save");

const MAX_OPTIONS = 10;
const TYPE_LABELS = {
  single: "Один вариант",
  multiple: "Несколько вариантов",
  text: "Текстовый ответ",
};

const questions = [];
let nextUid = 1;

function goToLogin() {
  clearToken();
  window.location.href = "login.html";
}

function newOption() {
  return { text: "", is_correct: false };
}

function newQuestion() {
  return {
    uid: nextUid++,
    text: "",
    type: "single",
    weight: 1,
    is_required: false,
    correct_text: "",
    options: [newOption(), newOption()],
  };
}
function moveItem(array, from, to) {
  const [item] = array.splice(from, 1);
  array.splice(to, 0, item);
}

function field(labelText, control) {
  const label = el("label", "field", labelText);
  label.appendChild(control);
  return label;
}

function changeType(q, type) {
  q.type = type;
  if (type !== "text") {
    while (q.options.length < 2) {
      q.options.push(newOption());
    }
  }
  if (type === "single") {
    let found = false;
    for (const o of q.options) {
      if (o.is_correct && found) {
        o.is_correct = false;
      }
      if (o.is_correct) {
        found = true;
      }
    }
  }
  render();
}

function renderOption(q, o, i, isTest) {
  const row = el("div", "opt-row");
  const handle = el("span", "drag-handle opt-handle", "⋮⋮");
  handle.title = "Перетащите, чтобы изменить порядок";
  row.appendChild(handle);

  if (isTest) {
    const mark = document.createElement("input");
    mark.type = q.type === "single" ? "radio" : "checkbox";
    mark.name = "correct-" + q.uid;
    mark.checked = o.is_correct;
    mark.title = "Правильный вариант";
    mark.setAttribute("aria-label", "Правильный вариант");
    mark.addEventListener("change", () => {
      if (q.type === "single") {
        q.options.forEach((x) => {
          x.is_correct = false;
        });
        o.is_correct = true;
      } else {
        o.is_correct = mark.checked;
      }
    });
    row.appendChild(mark);
  }

  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 300;
  input.placeholder = "Вариант " + (i + 1);
  input.setAttribute("aria-label", "Вариант " + (i + 1));
  input.value = o.text;
  input.addEventListener("input", () => {
    o.text = input.value;
  });
  row.appendChild(input);

  const del = el("button", "danger btn-small", "✕");
  del.type = "button";
  del.setAttribute("aria-label", "Удалить вариант");
  del.disabled = q.options.length <= 2;
  del.addEventListener("click", () => {
    q.options.splice(i, 1);
    render();
  });
  row.appendChild(del);

  return row;
}

function renderQuestion(q, index) {
  const isTest = testBox.checked;
  const block = el("div", "question");

  const head = el("div", "q-head");
  const handle = el("span", "drag-handle q-handle", "⋮⋮");
  handle.title = "Перетащите, чтобы изменить порядок";
  const title = el("div", "q-title");
  title.appendChild(handle);
  title.appendChild(el("h3", "", "Вопрос " + (index + 1)));
  head.appendChild(title);
  const removeBtn = el("button", "danger btn-small", "Удалить вопрос");
  removeBtn.type = "button";
  removeBtn.addEventListener("click", () => {
    questions.splice(index, 1);
    render();
  });
  head.appendChild(removeBtn);
  block.appendChild(head);

  const textInput = document.createElement("input");
  textInput.type = "text";
  textInput.maxLength = 500;
  textInput.value = q.text;
  textInput.addEventListener("input", () => {
    q.text = textInput.value;
  });
  block.appendChild(field("Текст вопроса", textInput));

  const select = document.createElement("select");
  for (const [value, label] of Object.entries(TYPE_LABELS)) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }
  select.value = q.type;
  select.addEventListener("change", () => changeType(q, select.value));
  block.appendChild(field("Тип вопроса", select));

  const settings = el("div", "q-settings");
  if (isTest) {
    const weight = document.createElement("input");
    weight.type = "number";
    weight.min = "0.5";
    weight.step = "0.5";
    weight.value = q.weight;
    weight.addEventListener("input", () => {
      q.weight = Number(weight.value);
    });
    settings.appendChild(field("Вес (баллы)", weight));
  }
  const reqLabel = el("label", "check");
  const req = document.createElement("input");
  req.type = "checkbox";
  req.checked = q.is_required;
  req.addEventListener("change", () => {
    q.is_required = req.checked;
  });
  reqLabel.append(req, " Обязательный вопрос");
  settings.appendChild(reqLabel);
  block.appendChild(settings);

  if (q.type === "text") {
    if (isTest) {
      const correct = document.createElement("input");
      correct.type = "text";
      correct.maxLength = 200;
      correct.value = q.correct_text;
      correct.addEventListener("input", () => {
        q.correct_text = correct.value;
      });
      block.appendChild(
        field("Правильный ответ (регистр и пробелы по краям не важны)", correct)
      );
    }
  } else {
    block.appendChild(
      el("p", "muted", isTest ? "Варианты ответа (отметьте правильные)" : "Варианты ответа")
    );
        const list = el("div", "options-list");
    q.options.forEach((o, i) => {
      list.appendChild(renderOption(q, o, i, isTest));
    });
    Sortable.create(list, {
      animation: 150,
      handle: ".opt-handle",
      onEnd: (evt) => {
        if (evt.oldIndex === evt.newIndex) {
          return;
        }
        moveItem(q.options, evt.oldIndex, evt.newIndex);
        render();
      },
    });
    block.appendChild(list);
    if (q.options.length < MAX_OPTIONS) {
      const addOpt = el("button", "secondary btn-small add-option", "+ Вариант");
      addOpt.type = "button";
      addOpt.addEventListener("click", () => {
        q.options.push(newOption());
        render();
      });
      block.appendChild(addOpt);
    }
  }

  return block;
}

function render() {
  questionsBox.replaceChildren();
  if (questions.length === 0) {
    questionsBox.appendChild(el("p", "empty", "Вопросов пока нет. Добавьте первый."));
    return;
  }
  questions.forEach((q, index) => {
    questionsBox.appendChild(renderQuestion(q, index));
  });
}

function buildPayload() {
  const title = titleInput.value.trim();
  if (!title) {
    return { error: "Введите название опроса" };
  }
  if (questions.length === 0) {
    return { error: "Добавьте хотя бы один вопрос" };
  }

  const isTest = testBox.checked;
  const result = [];

  for (const [index, q] of questions.entries()) {
    const n = index + 1;
    const text = q.text.trim();
    if (!text) {
      return { error: "Вопрос " + n + ": введите текст" };
    }

    const item = {
      text: text,
      type: q.type,
      is_required: q.is_required,
      weight: isTest ? q.weight : 1,
    };

    if (isTest && !(q.weight > 0)) {
      return { error: "Вопрос " + n + ": вес должен быть больше нуля" };
    }

    if (q.type === "text") {
      const correct = q.correct_text.trim();
      if (isTest) {
        if (!correct) {
          return { error: "Вопрос " + n + ": укажите правильный ответ" };
        }
        item.correct_text = correct;
      }
    } else {
      const options = q.options.map((o) => ({
        text: o.text.trim(),
        is_correct: isTest && o.is_correct,
      }));
      if (options.some((o) => !o.text)) {
        return { error: "Вопрос " + n + ": заполните все варианты" };
      }
      if (isTest) {
        const correctCount = options.filter((o) => o.is_correct).length;
        if (q.type === "single" && correctCount !== 1) {
          return { error: "Вопрос " + n + ": отметьте один правильный вариант" };
        }
        if (q.type === "multiple" && correctCount < 1) {
          return { error: "Вопрос " + n + ": отметьте хотя бы один правильный вариант" };
        }
      }
      item.options = options;
    }

    result.push(item);
  }

  return {
    payload: {
      title: title,
      description: descInput.value.trim(),
      is_test: isTest,
      questions: result,
    },
  };
}

saveBtn.addEventListener("click", async () => {
  message.textContent = "";
  const built = buildPayload();
  if (built.error) {
    message.textContent = built.error;
    return;
  }

  saveBtn.disabled = true;
  try {
    const response = await apiFetch("/surveys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(built.payload),
    });
    if (response.status === 401) {
      goToLogin();
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      message.textContent = errorText(data);
      saveBtn.disabled = false;
      return;
    }
    window.location.href = "cabinet.html";
  } catch (error) {
    message.textContent = "Не удалось связаться с сервером.";
    saveBtn.disabled = false;
  }
});

document.getElementById("add-question").addEventListener("click", () => {
  questions.push(newQuestion());
  render();
});

testBox.addEventListener("change", render);

document.getElementById("back").addEventListener("click", () => {
  window.location.href = "cabinet.html";
});

Sortable.create(questionsBox, {
  animation: 150,
  handle: ".q-handle",
  draggable: ".question",
  onEnd: (evt) => {
    if (evt.oldIndex === evt.newIndex) {
      return;
    }
    moveItem(questions, evt.oldIndex, evt.newIndex);
    render();
  },
});

if (!getToken()) {
  goToLogin();
} else {
  questions.push(newQuestion());
  render();
}
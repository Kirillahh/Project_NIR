const info = document.getElementById("user-info");
const listBox = document.getElementById("survey-list");
const message = document.getElementById("message");
const createForm = document.getElementById("create-form");

function goToLogin() {
  clearToken();
  window.location.href = "login.html";
}



function formatDate(isoString) {
  return new Date(isoString + "Z").toLocaleDateString("ru-RU");
}
function surveyLink(survey) {
  return new URL("take.html?id=" + survey.id, window.location.href).href;
}

async function copyLink(survey, button) {
  const link = surveyLink(survey);
  try {
    await navigator.clipboard.writeText(link);
    button.textContent = "Скопировано";
    setTimeout(() => {
      button.textContent = "Копировать ссылку";
    }, 1500);
  } catch (error) {
    prompt("Скопируйте ссылку", link);
  }
}

async function runAction(makeRequest) {
  message.textContent = "";
  try {
    const response = await makeRequest();
    if (response.status === 401) {
      goToLogin();
      return false;
    }
    if (!response.ok) {
      const data = await response.json();
      message.textContent = errorText(data);
      return false;
    }
    await loadSurveys();
    return true;
  } catch (error) {
    message.textContent = "Не удалось связаться с сервером.";
    return false;
  }
}

async function loadUser() {
  const response = await apiFetch("/auth/me");
  if (response.status === 401) {
    goToLogin();
    return false;
  }
  const user = await response.json();
  info.textContent = "Вы вошли как " + user.email;
  return true;
}

async function loadSurveys() {
  const response = await apiFetch("/surveys");
  if (response.status === 401) {
    goToLogin();
    return;
  }
  const surveys = await response.json();
  renderSurveys(surveys);
}

function renderSurveys(surveys) {
  listBox.replaceChildren();
  if (surveys.length === 0) {
    listBox.appendChild(el("p", "empty", "У вас пока нет опросов. Создайте первый выше."));
    return;
  }
  const newestFirst = [...surveys].reverse();
  for (const survey of newestFirst) {
    listBox.appendChild(createSurveyItem(survey));
  }
}

function createSurveyItem(survey) {
  const item = el("article", "survey-item");
  item.appendChild(el("h3", "", survey.title));

  const meta = el("div", "survey-meta");
  meta.appendChild(el("span", "", "№" + survey.id));
  meta.appendChild(el("span", "badge", survey.is_test ? "Тест" : "Опрос"));
  meta.appendChild(
    el(
      "span",
      survey.is_published ? "badge published" : "badge",
      survey.is_published ? "Опубликован" : "Черновик"
    )
  );
  meta.appendChild(el("span", "", "Создан " + formatDate(survey.created_at)));
  item.appendChild(meta);

  const actions = el("div", "actions");

  const publishBtn = el(
    "button",
    "secondary",
    survey.is_published ? "Снять с публикации" : "Опубликовать"
  );
  publishBtn.type = "button";
  publishBtn.addEventListener("click", () => togglePublish(survey));

  const deleteBtn = el("button", "danger", "Удалить");
  deleteBtn.type = "button";
  deleteBtn.addEventListener("click", () => deleteSurvey(survey));

  const renameBtn = el("button", "secondary", "Переименовать");
  renameBtn.type = "button";
  renameBtn.addEventListener("click", () => renameSurvey(survey));

  const editBtn = el("button", "secondary", "Редактировать");
  editBtn.type = "button";
  editBtn.addEventListener("click", () => {
    window.location.href = "builder.html?id=" + survey.id;
  });

  actions.append(publishBtn, renameBtn, editBtn, deleteBtn);
    if (survey.is_published) {
    const linkBtn = el("button", "secondary", "Копировать ссылку");
    linkBtn.type = "button";
    linkBtn.addEventListener("click", () => copyLink(survey, linkBtn));
    actions.appendChild(linkBtn);
  }
    const statsBtn = el("button", "secondary", "Статистика");
  statsBtn.type = "button";
  statsBtn.addEventListener("click", () => {
    window.location.href = "stats.html?id=" + survey.id;
  });

  actions.append(publishBtn, renameBtn, editBtn, statsBtn, deleteBtn);
  item.appendChild(actions);
  return item;
  
}

async function togglePublish(survey) {
  await runAction(() =>
    apiFetch("/surveys/" + survey.id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: survey.title,
        description: survey.description,
        is_test: survey.is_test,
        is_published: !survey.is_published,
      }),
    })
  );
}
async function renameSurvey(survey) {
  const answer = prompt("Новое название", survey.title);
  if (answer === null) {
    return;
  }
  const title = answer.trim();
  if (!title || title === survey.title) {
    return;
  }
  await runAction(() =>
    apiFetch("/surveys/" + survey.id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title,
        description: survey.description,
        is_test: survey.is_test,
        is_published: survey.is_published,
      }),
    })
  );
}

async function deleteSurvey(survey) {
  const question =
    "Удалить опрос «" + survey.title + "»? Вместе с ним удалятся вопросы и все результаты.";
  if (!confirm(question)) {
    return;
  }
  await runAction(() => apiFetch("/surveys/" + survey.id, { method: "DELETE" }));
}

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = document.getElementById("new-title").value.trim();
  if (!title) {
    message.textContent = "Введите название опроса";
    return;
  }
  const ok = await runAction(() =>
    apiFetch("/surveys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title,
        is_test: document.getElementById("new-is-test").checked,
      }),
    })
  );
  if (ok) {
    createForm.reset();
  }
});

document.getElementById("logout").addEventListener("click", goToLogin);
document.getElementById("open-builder").addEventListener("click", () => {
  window.location.href = "builder.html";
});

async function init() {
  if (!getToken()) {
    goToLogin();
    return;
  }
  try {
    const ok = await loadUser();
    if (ok) {
      await loadSurveys();
    }
  } catch (error) {
    info.textContent = "Не удалось связаться с сервером.";
  }
}

init();
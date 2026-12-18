(function () {
  if (!getToken()) {
    return;
  }
  const actions = document.getElementById("hero-actions");
  actions.replaceChildren();

  const toCabinet = el("a", "btn-link", "Перейти в кабинет");
  toCabinet.href = "cabinet.html";
  const toBuilder = el("a", "btn-link secondary", "Создать опрос");
  toBuilder.href = "builder.html";

  actions.append(toCabinet, toBuilder);
})();
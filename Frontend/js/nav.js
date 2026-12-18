(function () {
  const current = window.location.pathname.split("/").pop() || "index.html";

  const nav = el("nav", "site-nav");
  const inner = el("div", "site-nav-inner");

  const brand = el("a", "brand", "Опросы и тесты");
  brand.href = "index.html";
  inner.appendChild(brand);

  const links = el("div", "nav-links");

  function addLink(text, href, extraClass) {
    const a = el("a", "nav-link" + (extraClass ? " " + extraClass : ""), text);
    a.href = href;
    if (href === current) {
      a.classList.add("active");
    }
    links.appendChild(a);
  }

  if (getToken()) {
    addLink("Кабинет", "cabinet.html");
    addLink("Конструктор", "builder.html", "optional");

    const out = el("button", "nav-btn", "Выйти");
    out.type = "button";
    out.addEventListener("click", () => {
      clearToken();
      window.location.href = "login.html";
    });
    links.appendChild(out);
  } else {
    addLink("Войти", "login.html");
    addLink("Регистрация", "register.html", "primary");
  }

  inner.appendChild(links);
  nav.appendChild(inner);
  document.body.prepend(nav);
})();
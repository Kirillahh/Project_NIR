const form = document.getElementById("login-form");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";

  const body = new URLSearchParams({
    username: document.getElementById("email").value,
    password: document.getElementById("password").value,
  });

  try {
    const response = await apiFetch("/auth/login", { method: "POST", body: body });
    const data = await response.json();

    if (!response.ok) {
      message.textContent = errorText(data);
      return;
    }

    saveToken(data.access_token);
    window.location.href = "cabinet.html";
  } catch (error) {
    message.textContent = "Не удалось связаться с сервером. Он запущен?";
  }
});
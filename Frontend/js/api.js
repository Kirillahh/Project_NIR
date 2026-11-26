const API_URL = "http://127.0.0.1:8000";

function getToken() {
  return localStorage.getItem("token");
}

function saveToken(token) {
  localStorage.setItem("token", token);
}

function clearToken() {
  localStorage.removeItem("token");
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers["Authorization"] = "Bearer " + token;
  }
  return fetch(API_URL + path, { ...options, headers });
}

function errorText(data) {
  if (!data || !data.detail) {
    return "Что-то пошло не так";
  }
  if (typeof data.detail === "string") {
    return data.detail;
  }
  return data.detail.map((e) => e.msg).join("; ");
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}
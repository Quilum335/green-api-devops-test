const API_URL = "https://api.green-api.com";

const form = document.querySelector("#api-form");
const output = document.querySelector("#responseOutput");
const buttons = [...document.querySelectorAll("[data-method]")];

const fields = {
  idInstance: document.querySelector("#idInstance"),
  apiTokenInstance: document.querySelector("#apiTokenInstance"),
  messageChatId: document.querySelector("#messageChatId"),
  messageText: document.querySelector("#messageText"),
  fileChatId: document.querySelector("#fileChatId"),
  fileUrl: document.querySelector("#fileUrl"),
};

buttons.forEach((button) => {
  button.addEventListener("click", () => handleMethod(button.dataset.method, button));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
});

async function handleMethod(method, button) {
  try {
    setLoading(button, true);
    showResponse(`Выполняется ${method}...`);

    const { url, options } = buildRequest(method);
    const response = await fetch(url, options);
    const text = await response.text();
    const body = parseResponse(text);

    if (!response.ok) {
      showResponse({
        error: true,
        status: response.status,
        statusText: response.statusText,
        response: body,
      });
      return;
    }

    showResponse(body);
  } catch (error) {
    showResponse({
      error: true,
      message: error instanceof Error ? error.message : String(error),
    });
  } finally {
    setLoading(button, false);
  }
}

function buildRequest(method) {
  const idInstance = getRequiredValue(fields.idInstance, "Укажите idInstance");
  const apiTokenInstance = getRequiredValue(fields.apiTokenInstance, "Укажите ApiTokenInstance");
  const url = `${API_URL}/waInstance${encodeURIComponent(idInstance)}/${method}/${encodeURIComponent(apiTokenInstance)}`;

  if (method === "getSettings" || method === "getStateInstance") {
    return {
      url,
      options: {
        method: "GET",
      },
    };
  }

  if (method === "sendMessage") {
    const chatId = normalizeChatId(getRequiredValue(fields.messageChatId, "Укажите chatId для sendMessage"));
    const message = getRequiredValue(fields.messageText, "Укажите текст сообщения");

    return jsonRequest(url, {
      chatId,
      message,
    });
  }

  if (method === "sendFileByUrl") {
    const chatId = normalizeChatId(getRequiredValue(fields.fileChatId, "Укажите chatId для sendFileByUrl"));
    const urlFile = getRequiredValue(fields.fileUrl, "Укажите URL файла");

    return jsonRequest(url, {
      chatId,
      urlFile,
      fileName: getFileName(urlFile),
    });
  }

  throw new Error(`Неизвестный метод: ${method}`);
}

function jsonRequest(url, body) {
  return {
    url,
    options: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  };
}

function getRequiredValue(field, message) {
  const value = field.value.trim();

  if (!value) {
    field.focus();
    throw new Error(message);
  }

  return value;
}

function normalizeChatId(value) {
  if (value.includes("@")) {
    return value;
  }

  const digits = value.replace(/[^\d]/g, "");

  if (!digits) {
    throw new Error("chatId должен содержать номер телефона или полный идентификатор чата");
  }

  return `${digits}@c.us`;
}

function getFileName(urlFile) {
  try {
    const url = new URL(urlFile);
    const lastSegment = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "");
    return lastSegment || "file";
  } catch {
    throw new Error("urlFile должен быть корректным URL");
  }
}

function parseResponse(text) {
  if (!text) {
    return "";
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function showResponse(value) {
  output.value = typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function setLoading(activeButton, isLoading) {
  buttons.forEach((button) => {
    button.disabled = isLoading;
  });

  if (activeButton) {
    activeButton.textContent = isLoading ? "loading..." : activeButton.dataset.method;
  }
}

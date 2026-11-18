let currentThreadId = localStorage.getItem("travel_thread_id") || null;
let latestAnswerMarkdown = "";
let latestTrip = {};
const REQUEST_TIMEOUT_MS = 180000;   // multi-agent runs can take a while

function setPrompt(text) {
  document.getElementById("userInput").value = text;
}

function setLoading(isLoading) {
  const sendBtn = document.getElementById("sendBtn");
  const btnText = document.getElementById("btnText");
  const btnLoader = document.getElementById("btnLoader");

  sendBtn.disabled = isLoading;

  if (isLoading) {
    btnText.classList.add("hidden");
    btnLoader.classList.remove("hidden");
  } else {
    btnText.classList.remove("hidden");
    btnLoader.classList.add("hidden");
  }
}

function showError(message) {
  const errorBox = document.getElementById("errorBox");

  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  const errorBox = document.getElementById("errorBox");

  errorBox.classList.add("hidden");
  errorBox.textContent = "";
}

function renderNotice(boxId, title, items) {
  const box = document.getElementById(boxId);
  if (!box) return;

  box.replaceChildren();
  if (!items || items.length === 0) {
    box.classList.add("hidden");
    return;
  }

  const heading = document.createElement("strong");
  heading.textContent = title;

  const list = document.createElement("ul");
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });

  box.append(heading, list);
  box.classList.remove("hidden");
}

function showResult(data) {
  // the AE flag emoji renders as the letters "AE" on Windows, so strip flag emoji
  const text = data.answer.replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, "").trim();

  latestAnswerMarkdown = text;
  latestTrip = data.trip || {};

  const resultSection = document.getElementById("resultSection");
  const resultBox = document.getElementById("resultBox");
  const threadInfo = document.getElementById("threadInfo");

  if (typeof marked !== "undefined" && typeof DOMPurify !== "undefined") {
    resultBox.innerHTML = DOMPurify.sanitize(marked.parse(text));
    resultBox.querySelectorAll("a").forEach((a) => {
      a.target = "_blank";                  // booking links open in a new tab
      a.rel = "noopener noreferrer";
    });
  } else {
    resultBox.innerText = text;             // safe fallback: plain text
  }

  renderNotice("assumptionsBox", "Assumptions I made. Reply below to change any:", data.assumptions);
  renderNotice("warningsBox", "Some live data could not be retrieved:", data.warnings);

  threadInfo.textContent = `Thread ID: ${data.thread_id}`;
  resultSection.classList.remove("hidden");
  resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function sendMessage() {
  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn.disabled) return;             // blocks double-submit (e.g. Ctrl+Enter while loading)

  hideError();

  const input = document.getElementById("userInput");
  const message = input.value.trim();

  if (!message) {
    showError("Please enter your travel request first.");
    return;
  }

  setLoading(true);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("/api/travel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message, thread_id: currentThreadId }),
      signal: controller.signal,
    });

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server error (${response.status}). Please try again.`);
    }

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Something went wrong.");
    }

    currentThreadId = data.thread_id;
    localStorage.setItem("travel_thread_id", currentThreadId);

    showResult(data);
  } catch (error) {
    showError(
      error.name === "AbortError"
        ? "This is taking too long. Please try again."
        : error.message
    );
  } finally {
    clearTimeout(timer);
    setLoading(false);
  }
}

function newTrip() {
  currentThreadId = null;
  localStorage.removeItem("travel_thread_id");
  latestAnswerMarkdown = "";
  latestTrip = {};
  document.getElementById("userInput").value = "";
  document.getElementById("resultSection").classList.add("hidden");
  hideError();
}

function copyResult() {
  const resultBox = document.getElementById("resultBox");
  const text = latestAnswerMarkdown || resultBox.innerText;

  if (!text) {
    return;
  }

  navigator.clipboard
    .writeText(text)
    .then(() => {
      const copyBtn = document.querySelector(".copy-btn");
      const oldText = copyBtn.textContent;

      copyBtn.textContent = "Copied!";

      setTimeout(() => {
        copyBtn.textContent = oldText;
      }, 1400);
    })
    .catch(() => {
      showError("Could not copy result.");
    });
}

function downloadPDF() {
  const pdfContent = document.getElementById("pdfContent");

  if (!latestAnswerMarkdown) {
    showError("No travel plan available to download.");
    return;
  }
  document.title = pdfFilename().replace(".pdf", "");   // becomes the default file name
  window.print();                                       // user picks "Save as PDF"

  const downloadBtn = document.querySelector(".download-btn");
  const oldText = downloadBtn.textContent;

  downloadBtn.textContent = "Preparing PDF...";
  downloadBtn.disabled = true;

  function pdfFilename() {
    const dest = (latestTrip.destination || "trip").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `travel-plan-${dest}.pdf`;
  }

  const options = {
    margin: 0.5,
    filename: pdfFilename(),
    image: { type: "jpeg", quality: 0.95 },
    html2canvas: { scale: 1.5, useCORS: true, backgroundColor: "#ffffff" },
    jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
    pagebreak: {
      mode: ["css", "legacy"],                      // no avoid-all
      avoid: ["h2", "h3", "h4", "tr", "li"],        // targeted: don't slice these
    },
  };

  html2pdf()
    .set(options)
    .from(pdfContent)
    .save()
    .then(() => {
      downloadBtn.textContent = oldText;
      downloadBtn.disabled = false;
    })
    .catch(() => {
      downloadBtn.textContent = oldText;
      downloadBtn.disabled = false;
      showError("Could not download PDF.");
    });
}

document.addEventListener("keydown", function (event) {
  if (event.ctrlKey && event.key === "Enter") {
    sendMessage();
  }
});

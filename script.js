// script.js
const micBtn = document.getElementById("micBtn");
const sendBtn = document.getElementById("sendBtn");
const muteBtn = document.getElementById("muteBtn");
const clearBtn = document.getElementById("clearBtn");
const questionInput = document.getElementById("questionInput");
const chatBox = document.getElementById("chatBox");
const statusBox = document.getElementById("statusBox");

const API_KEY = "AIzaSyChf_Lb1cKqP8_TUAXNaB5yyjkaU3Z1-2E";

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();
recognition.lang = "en-US";
recognition.interimResults = false;
recognition.maxAlternatives = 1;

let silenceTimer = null;
let isMuted = false;

micBtn.addEventListener("click", () => {
  updateStatus("Listening...", "listening");
  recognition.start();
  startSilenceTimer();
});

sendBtn.addEventListener("click", () => {
  const text = questionInput.value.trim();
  if (text) handleUserInput(text);
});

questionInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    const text = questionInput.value.trim();
    if (text) handleUserInput(text);
  }
});

recognition.onspeechstart = () => {
  resetSilenceTimer();
};

recognition.onresult = async (event) => {
  clearSilenceTimer();
  const transcript = event.results[0][0].transcript;
  questionInput.value = "";
  addBubble(transcript, "user");
  await fetchReply(transcript);
};

recognition.onend = () => {
  clearSilenceTimer();
  updateStatus("Tap the mic or type below", "");
};

recognition.onerror = (event) => {
  clearSilenceTimer();
  alert("Speech recognition error: " + event.error);
  updateStatus("Error occurred", "");
};

async function handleUserInput(prompt) {
  questionInput.value = "";
  addBubble(prompt, "user");
  await fetchReply(prompt);
}

// Function to fetch reply from Gemini API
async function fetchReply(prompt) {
  updateStatus("Processing...", "processing");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${API_KEY}`;
  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ]
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response from Gemini.";

    addBubble(reply, "ai");
    if (!isMuted) {
      updateStatus("Speaking...", "speaking");
      speakReply(reply);
    } else {
      updateStatus("Tap the mic or type below", "");
    }
  } catch (err) {
    console.error("API error:", err);
    addBubble("Error getting response.", "ai");
    updateStatus("Error occurred", "");
  }
}

function speakReply(text) {
  if (isMuted) {
    updateStatus("Tap the mic or type below", "");
    return; // Don't speak if muted
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.onend = () => updateStatus("Tap the mic or type below", "");
  speechSynthesis.speak(utterance);
}

function updateStatus(message, cssClass) {
  statusBox.textContent = message;
  statusBox.className = "status " + cssClass;
}

function addBubble(text, sender) {
  const bubble = document.createElement("div");
  bubble.className = `bubble ${sender}`;
  bubble.textContent = text;
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function startSilenceTimer() {
  silenceTimer = setTimeout(() => {
    recognition.stop();
    updateStatus("No speech detected. Stopped.", "");
  }, 3000);
}

function resetSilenceTimer() {
  clearSilenceTimer();
  startSilenceTimer();
}

function clearSilenceTimer() {
  if (silenceTimer) {
    clearTimeout(silenceTimer);
    silenceTimer = null;
  }
}

muteBtn.addEventListener("click", () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? "🔈 Unmute" : "🔇 Mute";

  if (isMuted) {
    speechSynthesis.cancel(); // Instantly stop any speaking
    updateStatus("Tap the mic or type below", "");
  }
});

clearBtn.addEventListener("click", () => {
  chatBox.innerHTML = "";
});

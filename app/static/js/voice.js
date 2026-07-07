function toggleMenu(button) {
  button.classList.toggle("active");
  const navMenu = document.getElementById("nav-menu");
  navMenu.classList.toggle("show");

  const homeButton = document.querySelector(".home-button");

  // active 상태이면 홈버튼 숨기기, 아니면 다시 보이기
  if (button.classList.contains("active")) {
    homeButton.style.display = "none";
  } else {
    homeButton.style.display = "inline-block";
  }
}

window.toggleMenu = toggleMenu;

const OLLAMA_API_URL = "/send_message";

let voices = [];

// 🔹 음성 리스트가 준비되면 저장
window.speechSynthesis.onvoiceschanged = () => {
  voices = window.speechSynthesis.getVoices();
};

// 🔹 DOM 로드 후 버튼 클릭 이벤트 설정
document.addEventListener("DOMContentLoaded", function () {
  const voiceButton = document.getElementById("voice-input");
  voiceButton.addEventListener("click", () => {
    // ✅ 모바일 브라우저에서 TTS 허용 트리거 (무음 발화)
    const trigger = new SpeechSynthesisUtterance("안녕하세요");
    trigger.volume = 0;
    trigger.lang = "ko-KR";
    window.speechSynthesis.speak(trigger);

    // 음성 인식 시작
    startVoiceRecognition();
  });
});

// 🎤 음성 인식 설정
const recognition = new (window.SpeechRecognition ||
  window.webkitSpeechRecognition)();
recognition.lang = "ko-KR";

recognition.onresult = function (event) {
  const transcript = event.results[0][0].transcript;
  console.log("🎙️ 음성 인식 결과:", transcript);
  sendMessage(transcript);
};

recognition.onerror = function (event) {
  console.error("❌ 음성 인식 오류:", event.error);
};

function startVoiceRecognition() {
  const voiceButton = document.getElementById("voice-input");
  voiceButton.classList.add("active");
  recognition.start();
}

recognition.onend = function () {
  const voiceButton = document.getElementById("voice-input");
  voiceButton.classList.remove("active");
};

// 💬 Ollama로 메시지 전송
function sendMessage(userInput) {
  if (!userInput) return;

  const loadingMessage = document.getElementById("loading-message");
  loadingMessage.innerHTML =
    '<span id="loading"></span> <div id="load">대답을 생성중입니다.</div>';
  loadingMessage.style.display = "block";

  fetch(OLLAMA_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: userInput }),
  })
    .then((response) => response.json())
    .then((data) => {
      const botReply =
        data.response || "⚠️ 오류 발생: 모델이 응답하지 않습니다.";

      let cleanText = botReply
        .replace(/<br>/g, "\n")
        .replace(/<\/?a[^>]*>/g, "");

      let lines = cleanText
        .split("\n")
        .filter((line) => line.trim() !== "" && !line.includes("🔗"));

      let finalText = lines.join(". ");
      finalText = finalText
        .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
        .trim();

      console.log("🤖 챗봇 응답:", finalText);

      speakText(finalText);

      setTimeout(() => {
        loadingMessage.style.display = "none";
      }, 500);
    })
    .catch((error) => {
      console.error("❌ fetch 오류:", error);
      loadingMessage.textContent = "⚠️ 오류 발생: " + error;
    });
}

// 🔊 음성 출력 함수
function speakText(text) {
  if (!window.speechSynthesis) {
    console.error("TTS 기능이 지원되지 않는 브라우저입니다.");
    return;
  }

  // 🔹 음성 리스트 확보 (없으면 즉시 갱신 시도)
  if (voices.length === 0) {
    voices = window.speechSynthesis.getVoices();
  }

  // 🔹 한국어 음성 탐색 (느슨한 조건)
  const koreanVoice =
    voices.find((v) => v.lang.startsWith("ko")) ||
    voices.find((v) => v.lang.includes("KR")) ||
    voices[0];

  if (!koreanVoice) {
    console.warn("⚠️ 한국어 음성을 찾을 수 없습니다. 기본 음성 사용");
  }

  // 🔹 숫자 점 표기 교정 (1.5 → 1점5)
  text = text.replace(/([-]?\d+)\.(\d+)/g, "$1 점 $2");

  // 🔹 기존 발화 중단
  window.speechSynthesis.cancel();

  // 🔹 문장 단위 분리
  const sentences = text
    .split(/([.!?])/)
    .filter((s) => s.trim().length > 0 && !/[.!?]/.test(s));

  // 🔹 문장별 자연스러운 발화
  sentences.forEach((sentence, index) => {
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.lang = "ko-KR";
    utterance.voice = koreanVoice;
    utterance.rate = 1.1;
    utterance.pitch = 1.1;
    utterance.volume = 1.0;

    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, index * 900);
  });
}

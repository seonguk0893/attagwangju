function toggleMenu(button) {
  button.classList.toggle("active");
  document.getElementById("nav-menu").classList.toggle("show");
}

const answers = {
  purpose: null,
  interest: null,
  companion: null,
  activity: null,
};

function selectAnswer(category, value) {
  answers[category] = value;

  // 버튼 하이라이트
  const buttons = document.querySelectorAll(`#${category} button`);
  buttons.forEach((btn) => {
    // textContent 좌우 공백 제거 후 비교
    if (btn.textContent.trim() === value) {
      btn.style.backgroundColor = "#4CAF50";
      btn.style.color = "#fff";
    } else {
      btn.style.backgroundColor = "";
      btn.style.color = "";
    }
  });
}

function nextStep(stepNumber) {
  // 모든 step 숨기기
  document.querySelectorAll(".step").forEach((el) => {
    el.style.display = "none";
  });
  // 선택한 step 보여주기
  document.getElementById("step" + stepNumber).style.display = "block";
}

function showDetailSchedule(day) {
  nextStep(4);

  // 기존 상세 일정 모두 숨기기
  document.querySelectorAll(".detail-schedule").forEach((el) => {
    el.style.display = "none";
  });

  // 선택한 요일 상세 일정만 표시
  document.getElementById("detail-" + day).style.display = "block";
}

function saveSchedule() {
  alert("일정이 저장되었습니다!");
}

function analyzePreference() {
  if (
    !answers.purpose ||
    !answers.interest ||
    !answers.companion ||
    !answers.activity
  ) {
    alert("모든 항목을 선택해 주세요.");
    return;
  }

  // 성향 유형 매핑
  const typeMapping = {
    // 문화탐방 + 예술 조합
    문화탐방_예술_가족_실내: {
      type: "가족 문화예술형",
      keywords: ["미술관", "박물관", "공연장", "전시회"],
    },
    문화탐방_예술_가족_야외: {
      type: "야외 가족 예술형",
      keywords: ["야외공연장", "조각공원", "예술거리", "문화마을"],
    },
    // ... 나머지 typeMapping 객체 내용은 그대로 유지 ...
  };

  // 사용자 선택을 키로 조합
  const userKey = `${answers.purpose}_${answers.interest}_${answers.companion}_${answers.activity}`;

  // 기본 유형 (매칭되는 것이 없을 경우)
  let result = {
    type: "커스텀 여행형",
    keywords: ["관광명소", "지역 명물", "체험", "맛집"],
  };

  // 매칭되는 유형이 있으면 해당 유형으로 설정
  if (typeMapping[userKey]) {
    result = typeMapping[userKey];
  }

  document.getElementById("analyzingModal").style.display = "flex";

  setTimeout(() => {
    document.getElementById("analyzingModal").style.display = "none";
    document.getElementById("step1").style.display = "none";
    document.getElementById("step2").style.display = "block";

    document.querySelector(
      "#step2 p:nth-child(2)"
    ).innerHTML = `<strong>추천 성향</strong> ${result.type}`;
    document.querySelector(
      "#step2 p:nth-child(3)"
    ).innerHTML = `<strong>추천 키워드</strong> ${result.keywords.join(", ")}`;
  }, 2000);
}

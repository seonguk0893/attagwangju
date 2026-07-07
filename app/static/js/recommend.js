import { gwangjuCourses, restaurants } from "./gwangju_course.js";

/* -----------------------------------------------------------
0. 거리 계산 함수 (Haversine)
----------------------------------------------------------- */
function getDistance(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); // meters
}

/* -----------------------------------------------------------
1. 맛집 좌표 준비
----------------------------------------------------------- */
async function preloadRestaurantCoords() {
  const geocoder = new kakao.maps.services.Geocoder();

  await Promise.all(
    restaurants.map(
      (r) =>
        new Promise((resolve) => {
          geocoder.addressSearch(r.location, (res, status) => {
            if (status === kakao.maps.services.Status.OK) {
              r.lat = parseFloat(res[0].y);
              r.lng = parseFloat(res[0].x);
            } else {
              r.lat = null;
              r.lng = null;
            }
            resolve();
          });
        })
    )
  );
}

/* -----------------------------------------------------------
1-1. 코스 스팟 좌표 준비
----------------------------------------------------------- */
async function preloadCourseCoords(courses) {
  const geocoder = new kakao.maps.services.Geocoder();

  const tasks = courses.flatMap((course) =>
    course.spots.map(
      (spot) =>
        new Promise((resolve) => {
          geocoder.addressSearch(spot.address, (res, status) => {
            if (status === kakao.maps.services.Status.OK) {
              spot.lat = parseFloat(res[0].y);
              spot.lng = parseFloat(res[0].x);
            } else {
              spot.lat = null;
              spot.lng = null;
            }
            resolve();
          });
        })
    )
  );

  await Promise.all(tasks);
}

/* -----------------------------------------------------------
2. 옵션 토글
----------------------------------------------------------- */
function toggleMenu(button) {
  button.classList.toggle("active");
  const navMenu = document.getElementById("nav-menu");
  navMenu.classList.toggle("show");
  document.querySelector(".home-button").style.display =
    button.classList.contains("active") ? "none" : "inline-block";
}
window.toggleMenu = toggleMenu;

/* -----------------------------------------------------------
3. 페이지 전환
----------------------------------------------------------- */
function showPage(pageId) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
  window.scrollTo(0, 0);
}
window.showPage = showPage;

/* -----------------------------------------------------------
4. AI 추천 코스 계산
----------------------------------------------------------- */
function generateRecommendation(survey) {
  const energyMap = { relax: "적음", normal: "보통", active: "많음" };
  const userEnergy = energyMap[survey.energy];

  const scored = gwangjuCourses
    .map((course) => {
      let score = 0;
      score +=
        course.categories.filter((c) => survey.style.includes(c)).length * 15;
      if (course.tags.includes(survey.companion)) score += 10;
      score += course.energy === userEnergy ? 8 : userEnergy === "보통" ? 3 : 0;
      return { course, score };
    })
    .sort((a, b) => b.score - a.score);

  return { courses: scored.slice(0, survey.duration).map((c) => c.course) };
}

/* -----------------------------------------------------------
5. 추천 맛집: 거리 기반 + 근처 스팟 표시
----------------------------------------------------------- */
function pickTopRestaurantsWithSpot(courses, count = 7) {
  const allSpots = courses.flatMap((c) => c.spots);

  return restaurants
    .filter((r) => r.lat && r.lng)
    .map((r) => {
      let nearestSpot = null;
      let minDist = Infinity;

      allSpots.forEach((spot) => {
        if (spot.lat && spot.lng) {
          const d = getDistance(spot.lat, spot.lng, r.lat, r.lng);
          if (d < minDist) {
            minDist = d;
            nearestSpot = spot.name;
          }
        }
      });

      return { ...r, dist: minDist, nearestSpot };
    })
    .sort((a, b) => a.dist - b.dist)
    .slice(0, count);
}

/* -----------------------------------------------------------
6. 결과 화면 표시
----------------------------------------------------------- */
async function displayResult(result) {
  const courses = result.courses;

  // 코스 좌표 계산
  await preloadCourseCoords(courses);

  const selectedRestaurants = pickTopRestaurantsWithSpot(courses, 7);

  let html = `
    <div class="header">
      <h1>🎉 추천 여행 코스</h1>
      <p class="summary">당신의 취향에 맞춘 일정입니다!<br/>일정을 클릭하면 상세 정보가 표시됩니다.</p>
      
    </div>

    <div id="spotDetailModal" class="spot-detail-modal">
      <div class="modal-content">
        <span class="close-btn" id="closeSpotModal">&times;</span>
        <img id="detailImg" />
        <h2 id="detailName"></h2>
        <p id="detailDescription"></p>
\        <p><strong>📍</strong> <span id="detailAddress"></span></p>
        <p><strong>☎️</strong> <span id="detailTel"></span></p>
        <div id="detailTags"></div>
        <div id="detailMap" style="width:100%; height:220px; margin-top:15px; border-radius:12px;"></div>
      </div>
    </div>
  `;

  courses.forEach((course, index) => {
    const dayNumber = index + 1;
    const hours = Math.floor(course.duration / 60);
    const minutes = course.duration % 60;

    html += `
      <div class="day-section">
        <div class="day-title">
          <div class="day-number">${dayNumber}일차</div>${course.name}
        </div>
        <div class="day-duration">예상 소요시간: ${hours}시간 ${minutes}분</div>
    `;

    course.spots.forEach((spot) => {
      html += `
        <div class="spot-card" data-spot='${JSON.stringify(spot)}'>
          <div class="spot-name">${spot.name}</div>
          <div class="spot-description">${spot.description}</div>
          <div class="spot-address">📍 ${spot.address}</div>
          <div class="spot-categories"><span>${spot.category}</span></div>
        </div>
      `;
    });

    html += `</div>`;
  });

  html += `
    <div class="restaurant-section">
      <div class="section-title">🍜 코스 근처 추천 맛집</div>
      <p style="font-size:14px; color:#888; margin-bottom:10px;">
        ※ 거리값은 직선거리 기준이며, 실제 도보 이용 시 더 걸릴 수 있습니다.
      </p>
      <div class="restaurant-grid">
        ${selectedRestaurants
          .map(
            (r) => `
          <div class="restaurant-card">
            <div class="restaurant-name">${r.name}</div>
            <div class="restaurant-desc">${r.description}</div>
            <div class="restaurant-location">📍 ${r.location}</div>
            <div class="restaurant-tel">☎️ ${r.tel}</div>
            <div class="restaurant-dist">${r.nearestSpot}에서 ➡ 약 ${Math.round(
              r.dist
            )}m </div>
          </div>
        `
          )
          .join("")}
      </div>
    </div>

    <div class="actions">
      <button class="btn-secondary" id="saveScheduleBtn">🖼 일정 저장하기</button>
      <button class="btn-primary" id="retryBtn">🔄 다시 추천받기</button>
    </div>
  `;

  const container = document.getElementById("resultContent");
  container.innerHTML = html;

  container
    .querySelectorAll(".spot-card")
    .forEach((el) =>
      el.addEventListener("click", () =>
        openSpotDetail(JSON.parse(el.dataset.spot))
      )
    );

  document
    .getElementById("closeSpotModal")
    .addEventListener("click", closeSpotDetail);
  document
    .getElementById("retryBtn")
    .addEventListener("click", () => showPage("surveyPage"));
  document
    .getElementById("saveScheduleBtn")
    .addEventListener("click", saveScheduleAsImage);
}

/* -----------------------------------------------------------
7. 스팟 상세 모달 + 지도
----------------------------------------------------------- */
function openSpotDetail(spot) {
  document.getElementById("detailName").innerText = spot.name;
  document.getElementById("detailDescription").innerText = spot.description;
  document.getElementById("detailAddress").innerText = spot.address;
  document.getElementById("detailTel").innerText = spot.tel || "-";

  const imgEl = document.getElementById("detailImg");
  if (spot.img) {
    imgEl.src = spot.img;
    imgEl.style.display = "block";
  } else {
    imgEl.style.display = "none";
  }

  const geocoder = new kakao.maps.services.Geocoder();
  geocoder.addressSearch(spot.address, (res, status) => {
    if (status !== kakao.maps.services.Status.OK) return;
    showDetailMap(parseFloat(res[0].y), parseFloat(res[0].x));
  });

  document.getElementById("spotDetailModal").style.display = "flex";
}

function showDetailMap(lat, lng) {
  const mapContainer = document.getElementById("detailMap");
  const map = new kakao.maps.Map(mapContainer, {
    center: new kakao.maps.LatLng(lat, lng),
    level: 4,
  });
  new kakao.maps.Marker({ map, position: new kakao.maps.LatLng(lat, lng) });
  window._detailMap = map;
}

function closeSpotDetail() {
  document.getElementById("spotDetailModal").style.display = "none";
}

/* -----------------------------------------------------------
8. 일정 저장
----------------------------------------------------------- */
function saveScheduleAsImage() {
  const wrapper = document.createElement("div");
  wrapper.style.padding = "20px";
  wrapper.style.background = "#fff";
  wrapper.style.width = "820px";
  wrapper.style.borderRadius = "12px";

  document
    .querySelectorAll(".day-section, .restaurant-section")
    .forEach((el) => wrapper.appendChild(el.cloneNode(true)));

  document.body.appendChild(wrapper);
  html2canvas(wrapper, { scale: 2 }).then((canvas) => {
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "광주_여행코스.png";
    link.click();
    document.body.removeChild(wrapper);
  });
}

/* -----------------------------------------------------------
9. DOMContentLoaded 초기 실행
----------------------------------------------------------- */
window.addEventListener("DOMContentLoaded", async () => {
  document
    .getElementById("startBtn")
    ?.addEventListener("click", () => showPage("surveyPage"));
  document
    .getElementById("backToHome")
    ?.addEventListener("click", () => showPage("mainPage"));

  document.querySelectorAll(".option").forEach((option) => {
    option.addEventListener("click", (e) => {
      if (e.target.tagName === "INPUT") return;
      const input = option.querySelector("input");
      if (input.type === "checkbox") {
        input.checked = !input.checked;
        option.classList.toggle("selected", input.checked);
      } else if (input.type === "radio") {
        document
          .querySelectorAll(`input[name="${input.name}"]`)
          .forEach((r) => r.closest(".option").classList.remove("selected"));
        input.checked = true;
        option.classList.add("selected");
      }
    });
  });

  await preloadRestaurantCoords();

  const surveyForm = document.getElementById("surveyForm");
  surveyForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(surveyForm);
    const surveyData = {
      style: formData.getAll("style"),
      companion: formData.get("companion"),
      energy: formData.get("energy"),
      duration: parseInt(formData.get("duration")),
    };

    if (
      !surveyData.style.length ||
      !surveyData.companion ||
      !surveyData.energy ||
      !surveyData.duration
    ) {
      alert("모든 질문에 답변해주세요!");
      return;
    }

    document.getElementById("loadingModal").style.display = "flex";
    setTimeout(async () => {
      const result = generateRecommendation(surveyData);
      await displayResult(result);
      document.getElementById("loadingModal").style.display = "none";
      showPage("resultPage");
    }, 8000);
  });
});

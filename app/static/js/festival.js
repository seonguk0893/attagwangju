import { fetchEvents } from "./fetchEvents.js";

const itemsPerPage = 6;
let currentPage = 1;
let selectedCategory = "축제/행사";
let events = []; // fetch된 데이터를 저장할 변수

const eventList = document.getElementById("event-list");
const pagination = document.getElementById("pagination");
const modal = document.getElementById("event-modal");
const modalImg = document.getElementById("modal-img");
const modalTitle = document.getElementById("modal-title");
const modalDate = document.getElementById("modal-date");
const modalTime = document.getElementById("modal-time");
const modalPlace = document.getElementById("modal-place");
const modalDesc = document.getElementById("modal-desc");
const modalClose = document.getElementById("modal-close");
const categoryTabs = document.querySelectorAll(".category-tab");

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

// 카테고리 필터링된 이벤트 가져오기
function getFilteredEvents() {
  if (selectedCategory === "전체") return events;
  return events.filter((e) => e.category === selectedCategory);
}

// 페이지 렌더링
function renderPage(page) {
  currentPage = page;
  const filteredEvents = getFilteredEvents();
  const start = (page - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const currentEvents = filteredEvents.slice(start, end);

  eventList.innerHTML = "";

  currentEvents.forEach((event) => {
    const eventItem = document.createElement("div");
    eventItem.style.border = "1px solid #ccc";
    eventItem.style.padding = "0.5rem";
    eventItem.style.borderRadius = "8px";
    eventItem.style.textAlign = "center";
    eventItem.style.cursor = "pointer";

    eventItem.innerHTML = `
      <img src="${event.img}" alt="${event.title}" style="max-width:100%; max-height:230px; width:auto; height:auto; object-fit:contain; border-radius: 6px; display:block; margin:0 auto;" />
      <h4 style="font-size:1.2rem; margin:0.5rem 0 0.3rem;">${event.title}</h4>
      <p style="margin:0; font-weight:600;">일정: ${event.date}</p>
    `;

    eventItem.onclick = () => showModal(event);
    eventList.appendChild(eventItem);
  });

  renderPagination(filteredEvents.length);
}

// pagination
function renderPagination(totalItems) {
  pagination.innerHTML = "";
  const pageCount = Math.ceil(totalItems / itemsPerPage);
  const maxVisible = 5; // 한 번에 보이는 최대 버튼 수

  if (pageCount === 0) return;

  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = startPage + maxVisible - 1;

  if (endPage > pageCount) {
    endPage = pageCount;
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  // 이전 버튼
  const prevBtn = document.createElement("button");
  prevBtn.textContent = "Prev";
  prevBtn.disabled = currentPage === 1;
  prevBtn.onclick = () => renderPage(currentPage - 1);
  pagination.appendChild(prevBtn);

  // 페이지 버튼
  for (let i = startPage; i <= endPage; i++) {
    const btn = document.createElement("button");
    btn.className = "page-btn";
    btn.textContent = i;
    if (i === currentPage) btn.style.fontWeight = "bold";
    if (i === currentPage) btn.classList.add("active");
    btn.onclick = () => renderPage(i);
    pagination.appendChild(btn);
  }

  // 다음 버튼
  const nextBtn = document.createElement("button");
  nextBtn.textContent = "Next";
  nextBtn.disabled = currentPage === pageCount;
  nextBtn.onclick = () => renderPage(currentPage + 1);
  pagination.appendChild(nextBtn);
}

// 모달 띄우기
function showModal(event) {
  modalImg.src = event.img;
  modalTitle.textContent = event.title;
  modalDate.textContent = `일정: ${event.date}`;
  modalTime.textContent = event.time ? `시간: ${event.time}` : "";
  modalPlace.textContent = event.place ? `장소: ${event.place}` : "";

  // 새로운 정보 추가
  const contactText = event.contact ? `문의: ${event.contact}` : "";
  const hostText = event.host ? `주최: ${event.host}` : "";
  const feeText = event.fee ? `요금: ${event.fee}` : "";

  // 기존 description 아래에 표시
  modalDesc.innerHTML = `
    ${event.description.replace(/\n/g, "<br>")}
    ${contactText ? `<p>${contactText}</p>` : ""}
    ${hostText ? `<p>${hostText}</p>` : ""}
    ${feeText ? `<p>${feeText}</p>` : ""}
  `;

  modal.style.display = "flex";
}

// 모달 닫기
modalClose.onclick = () => {
  modal.style.display = "none";
};

// 카테고리 탭 버튼 클릭 처리
categoryTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    selectedCategory = tab.dataset.category;
    categoryTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    renderPage(1);
  });
});

// 초기 렌더링 - fetch 후 렌더링
async function init() {
  try {
    events = await fetchEvents();
    renderPage(1);
  } catch (err) {
    console.error("행사 데이터를 불러오지 못했습니다:", err);
  }
}

init();

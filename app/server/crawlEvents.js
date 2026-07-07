//실행 명령어 : node server/crawlEvents.js

const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");

const categories = [
  {
    name: "축제/행사",
    url: "https://tour.gwangju.go.kr/home/tour/culture/festival.cs?m=315",
  },
  {
    name: "전시",
    url: "https://tour.gwangju.go.kr/home/tour/culture/exhibiition.cs?category=&stateSelect=ing&searchType=&searchKeyword=",
  },
  {
    name: "공연",
    url: "https://tour.gwangju.go.kr/home/tour/culture/performance.cs?m=317",
  },
  {
    name: "교육/체험",
    url: "https://tour.gwangju.go.kr/home/tour/culture/edu.cs?m=318",
  },
];

// 한 페이지 크롤링
async function crawlPage(url) {
  const { data } = await axios.get(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  const $ = cheerio.load(data);
  const results = [];

  $(".festivalList .item").each((i, el) => {
    const img = $(el).find("p.img img").attr("src")?.trim() || "";
    const title = $(el).find("dl dt").text().trim();
    const li = $(el).find("dd ul li");

    const event = {
      category: "", // 나중에 채움
      title,
      img,
      date: li.eq(0).find(".txt").text().trim(),
      time: li.eq(1).find(".txt").text().trim(),
      place: li.eq(2).find(".txt").text().trim(),
      contact: li.eq(3).find(".txt").text().trim(),
      host: li.eq(4).find(".txt").text().trim(),
      organizer: li.eq(5).find(".txt").text().trim(),
      fee: li.eq(6).find(".txt").text().trim(),
      link: $(el).find("a.btnView").attr("href") || "",
      description: "",
    };
    results.push(event);
  });

  return results;
}

// 카테고리 전체 페이지 크롤링 (pageIndex 기반 반복)
async function crawlCategory({ name, url }) {
  let pageIndex = 1;
  const categoryResults = [];

  while (true) {
    const pageUrl = `${url}&pageIndex=${pageIndex}`;
    const results = await crawlPage(pageUrl);

    if (!results.length) break; // 결과가 없으면 종료

    results.forEach((e) => (e.category = name));
    categoryResults.push(...results);
    console.log(`${name} 페이지 ${pageIndex}: ${results.length}건`);

    pageIndex++;
  }

  return categoryResults;
}

async function crawlAll() {
  const allEvents = [];
  for (const cat of categories) {
    const list = await crawlCategory(cat);
    allEvents.push(...list);
    console.log(`${cat.name}: ${list.length}건 크롤링 완료`);
  }

  fs.writeFileSync("./data/events.json", JSON.stringify(allEvents, null, 2));
  console.log("✅ 모든 행사 저장 완료");
}

crawlAll().catch(console.error);

from flask import Flask, render_template, send_from_directory, send_file, request, jsonify # type: ignore
import requests
from io import BytesIO
import datetime
import re


app = Flask(__name__, static_folder="")  # app/ 폴더 기준


# OpenWeatherMap API 정보
WEATHER_API_KEY = "2dc3123de16c3df61202dc8b4f9b0277"
WEATHER_API_URL = "http://api.openweathermap.org/data/2.5/weather"

# Ollama API 주소
OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "kanana-model:latest"

TYPECAST_API_KEY = "__pltVDgHGsY6Zf9Kr5VJQboHrvMWuCUZu2VY5oadbof9"

TYPECAST_HEADERS = {
    "X-API-KEY": TYPECAST_API_KEY,
    "Content-Type": "application/json"

}

VOICE_ID = "tc_619d7f42c14fccfc4953e159"

@app.route("/get_tts", methods=["POST"])
def get_tts():
    text = request.json.get("text", "").strip()
    if not text:
        return jsonify({"error": "텍스트가 비어있습니다."}), 400

    try:
        # 1. 음성 생성 요청
        speak_res = requests.post(
        "https://api.typecast.ai/v1/text-to-speech",
        headers=TYPECAST_HEADERS,

        json={
            "voice_id": VOICE_ID,
            "text": text,
            "model": "ssfm-v30",
            "language": "kor",
            "output": {
                "audio_format": "mp3"
            }
        }
)
        speak_res.raise_for_status()

        audio_data = BytesIO(speak_res.content)

        return send_file(
            audio_data,
            mimetype="audio/mpeg",
            download_name="tts.mp3"
        )

    except Exception as e:
        print("TTS 생성 중 오류 발생:", e)
        return jsonify({"error": "TTS 처리 중 오류 발생", "detail": str(e)}), 500
    
    
# 정적 파일 제공 (data/events.json)
@app.route("/data/<path:filename>")
def data_files(filename):
    return send_from_directory("data", filename)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/recommend")
def recommend():
    return render_template("recommend.html")

@app.route("/festival")
def festival():
    return render_template("festival.html")

@app.route("/voice")
def voice():
    return render_template("voice.html")

@app.route("/send_message", methods=["POST"])
def send_message():
    user_input = request.json.get("message")
    
    # 날씨 관련 질문이면 날씨 API 호출
    if "날씨" in user_input or "날씨 어때" in user_input or "날씨 알려줘" in user_input:
        return get_weather(user_input)
    
    # 날짜 관련 질문 감지
    if is_date_question(user_input):
        today = datetime.datetime.now()
        date_str = today.strftime("%Y년 %m월 %d일")  # YYYY년 MM월 DD일 형식
        day_of_week = get_korean_weekday(today.weekday())  # 요일 가져오기
        return jsonify({"response": f"오늘은 {date_str} {day_of_week} 입니다."})
    
    if is_time_question(user_input):
            now = datetime.datetime.now()
            hour = now.hour
            minute = now.minute
            second = now.second
            time_str = f"{hour}시 {minute}분 {second}초"
            return jsonify({"response": f"현재 시간은 {time_str}입니다."})
        
    print("사용자 입력:", user_input)

    payload = {
        "model": MODEL_NAME,
        "prompt": user_input,
        "num_predict": 256,
        "num_ctx": 512,
        "temperature": 0.6,
        "stream": False,
        "stop": ""
    }

    try:
        response = requests.post(OLLAMA_URL, json=payload)
        if response.status_code == 200:
            bot_reply = response.json().get("response", "")
        else:
            bot_reply = "⚠️ Ollama 응답 오류"
    except Exception as e:
        bot_reply = f"⚠️ 예외 발생: {str(e)}"

    return jsonify({"response": bot_reply})


KOREAN_TO_ENGLISH_CITY = {
    "서울": "Seoul",
    "부산": "Busan",
    "대구": "Daegu",
    "인천": "Incheon",
    "광주": "Gwangju",
    "대전": "Daejeon",
    "울산": "Ulsan",
    "세종": "Sejong",
    "경기도": "Gyeonggi-do",
    "강원도": "Gangwon-do",
    "충청북도": "Chungcheongbuk-do",
    "충청남도": "Chungcheongnam-do",
    "전라북도": "Jeollabuk-do",
    "전라남도": "Jeollanam-do",
    "경상북도": "Gyeongsangbuk-do",
    "경상남도": "Gyeongsangnam-do",
    "충북": "Chungcheongbuk-do",
    "충남": "Chungcheongnam-do",
    "전북": "Jeollabuk-do",
    "전남": "Jeollanam-do",
    "경북": "Gyeongsangbuk-do",
    "경남": "Gyeongsangnam-do",
    "제주": "Jeju",
    "제주도": "Jeju"
}

ENGLISH_TO_KOREAN_CITY = {v: k for k, v in KOREAN_TO_ENGLISH_CITY.items()}

# 날씨 API 호출 함수
def get_weather(user_input=None):
    default_city = "광주"
    korean_city = extract_city_name(user_input) if user_input else default_city
    city = KOREAN_TO_ENGLISH_CITY.get(korean_city, "Gwangju")  # 한글 → 영어 변환

    params = {
        "q": city,
        "appid": WEATHER_API_KEY,
        "units": "metric",
        "lang": "kr",
    }

    response = requests.get(WEATHER_API_URL, params=params)

    if response.status_code == 200:
        data = response.json()
        temperature = round(data["main"]["temp"], 1)
        feels_like = round(data["main"]["feels_like"], 1)
        description = data["weather"][0]["description"]
        city_name = data["name"]
        
        korean_city_name = ENGLISH_TO_KOREAN_CITY.get(city_name, korean_city)
        
        return jsonify(
            {
                "response": f"오늘 {korean_city_name}의 날씨는 {description} 입니다. 현재 온도는 {temperature}°C이며, 체감온도는 {feels_like}°C입니다."
            }
        )
    else:
        return jsonify({"response": f"⚠️ '{korean_city}' 지역의 날씨 정보를 불러오는 데 실패했습니다."})
    
# 사용자 입력에서 도시명 추출
def extract_city_name(user_input):
    for city in KOREAN_TO_ENGLISH_CITY.keys():
        if city in user_input:
            return city

    return "광주" 

def is_date_question(user_input):
    date_patterns = [
        r"오늘 날짜", 
        r"오늘 몇 월 며칠", 
        r"오늘 며칠", 
        r"지금 날짜", 
        r"오늘은 무슨 요일", 
        r"무슨 날",
        r"날짜",
        r"몇월 며칠",
        r"몇월",
        r"며칠",
        r"몇 월",
        r"요일"     
    ]
    
    for pattern in date_patterns:
        if re.search(pattern, user_input):
            return True
    return False

def is_time_question(user_input):
    time_patterns = [
        r"몇 시", 
        r"몇 분",
        r"지금 몇 시", 
        r"현재 시간", 
        r"시간",
        r"몇시",
        r"몇분"
    ]
    
    for pattern in time_patterns:
        if re.search(pattern, user_input):
            return True
    return False
    
def get_korean_weekday(weekday_index):
    weekdays = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"]
    return weekdays[weekday_index]

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
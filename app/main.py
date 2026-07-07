from flask import Flask, render_template, send_from_directory, request, jsonify # type: ignore
import requests

app = Flask(__name__, static_folder="")  # app/ 폴더 기준

# Ollama API 주소
OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "clova:latest"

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

@app.route("/survey")
def survey():
    return render_template("survey.html")

@app.route("/voice")
def voice():
    return render_template("voice.html")

@app.route("/send_message", methods=["POST"])
def send_message():
    user_input = request.json.get("message")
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

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
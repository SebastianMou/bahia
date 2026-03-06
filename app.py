import os
import requests
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

GEMINI_KEY = os.environ.get("GEMINI_KEY")
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent"

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/generate", methods=["POST"])
def generate():
    if not GEMINI_KEY:
        return jsonify({"error": "API key not configured"}), 500

    data = request.get_json()
    prompt = data.get("prompt", "")

    if not prompt:
        return jsonify({"error": "No prompt provided"}), 400

    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.9,
            "maxOutputTokens": 1024,
            "stopSequences": []
        }
    }

    resp = requests.post(
        f"{GEMINI_URL}?key={GEMINI_KEY}",
        json=payload,
        headers={"Content-Type": "application/json"}
    )

    result = resp.json()

    if "error" in result:
        return jsonify({"error": result["error"]["message"]}), 500

    text = result["candidates"][0]["content"]["parts"][0]["text"].strip()
    return jsonify({"text": text})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)

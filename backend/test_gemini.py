import requests
import json

# Test Gemini API directly
GEMINI_API_KEY = "AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk"

MODEL_NAME = "gemini-1.5-flash-latest"
url = (
    "https://generativelanguage.googleapis.com/v1/models/"
    f"{MODEL_NAME}:generateContent?key={GEMINI_API_KEY}"
)

# Simple test request
test_data = {
    "contents": [
        {
            "role": "user",
            "parts": [{"text": "Generate a simple JSON object with a test field set to 'success'"}]
        }
    ],
    "generationConfig": {
        "temperature": 0.2,
        "maxOutputTokens": 1000
    }
}

print("Testing Gemini API...")
print(f"URL: {url[:80]}...")
print(f"Request: {json.dumps(test_data, indent=2)}")

try:
    response = requests.post(
        url,
        json=test_data,
        headers={"Content-Type": "application/json"},
        timeout=30,
    )
    print(f"\nStatus Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"\nResponse: {json.dumps(data, indent=2)}")
        
        if "candidates" in data and len(data["candidates"]) > 0:
            content = data["candidates"][0]["content"]["parts"][0]["text"]
            print(f"\nExtracted Content:\n{content}")
            print("\n✅ Gemini API is working!")
        else:
            print("\n❌ No candidates in response")
    else:
        print(f"\n❌ Error: {response.text}")
        
except Exception as e:
    print(f"\n❌ Exception: {str(e)}")

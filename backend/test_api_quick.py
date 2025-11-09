#!/usr/bin/env python3
"""Quick API test to verify Gemini is working"""
import sys
sys.path.append('.')
from api_helpers import get_gemini_response

print("=" * 60)
print("TESTING GEMINI API")
print("=" * 60)

# Test with a simple itinerary request
messages = [
    {
        "role": "system",
        "content": "You are a travel itinerary generator. Return ONLY valid JSON."
    },
    {
        "role": "user",
        "content": """Create a 2-day travel itinerary for Tokyo from 2025-11-12 to 2025-11-13.

Return ONLY this JSON format:
{
  "destination": "Tokyo",
  "totalBudgetINR": "30000",
  "budgetBreakdown": {
    "accommodation": "16000",
    "food": "6000",
    "activities": "5000",
    "transportation": "2000",
    "miscellaneous": "1000"
  },
  "days": [
    {
      "day": 1,
      "date": "2025-11-12",
      "dailyBudgetINR": "15000",
      "activities": [
        {
          "time": "09:00",
          "title": "Senso-ji Temple Visit",
          "description": "Explore Tokyo's oldest temple in Asakusa",
          "duration": "2 hours",
          "tips": "Arrive early to avoid crowds",
          "cost": "0",
          "location": {
            "name": "Senso-ji Temple",
            "address": "2-3-1 Asakusa, Taito City, Tokyo"
          }
        }
      ]
    }
  ]
}"""
    }
]

print("\n📤 Sending request to Gemini API...")
print("Destination: Tokyo")
print("Duration: 2 days")
print()

result = get_gemini_response(messages)

print("\n📥 Response received:")
print("=" * 60)

if result.get("success"):
    print("✅ SUCCESS! Gemini API is working!")
    print()
    content = result.get("content", "")
    
    # Check if it's JSON
    import json
    try:
        data = json.loads(content)
        print("✅ Response is valid JSON")
        print()
        print("Destination:", data.get("destination"))
        print("Total Budget:", data.get("totalBudgetINR"))
        print("Number of days:", len(data.get("days", [])))
        
        if data.get("destination") == "Tokyo":
            print()
            print("✅ REAL AI RESPONSE - Tokyo-specific content!")
        else:
            print()
            print("⚠️  WARNING: Destination doesn't match (might be mock data)")
            
    except json.JSONDecodeError as e:
        print("❌ Response is not valid JSON")
        print(f"Error: {e}")
        print()
        print("Content preview:")
        print(content[:500])
else:
    print("❌ FAILED! Gemini API is not working")
    print()
    print("Error:", result.get("error"))
    print()
    print("⚠️  App will use MOCK DATA (hardcoded itineraries)")
    print()
    print("To fix:")
    print("1. Check your Gemini API key")
    print("2. Visit: https://makersuite.google.com/app/apikey")
    print("3. Create a new API key")
    print("4. Update backend/api_helpers.py line 16")

print()
print("=" * 60)

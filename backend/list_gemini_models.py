#!/usr/bin/env python3
"""List available Gemini models"""
import requests
import json

GEMINI_API_KEY = "AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk"

print("=" * 60)
print("LISTING AVAILABLE GEMINI MODELS")
print("=" * 60)
print()

# Try to list models
url = f"https://generativelanguage.googleapis.com/v1beta/models?key={GEMINI_API_KEY}"

print(f"Requesting: {url[:80]}...")
print()

try:
    response = requests.get(url, timeout=10)
    print(f"Status Code: {response.status_code}")
    print()
    
    if response.status_code == 200:
        data = response.json()
        models = data.get('models', [])
        
        print(f"✅ Found {len(models)} models:")
        print()
        
        for model in models:
            name = model.get('name', 'Unknown')
            display_name = model.get('displayName', 'Unknown')
            supported_methods = model.get('supportedGenerationMethods', [])
            
            if 'generateContent' in supported_methods:
                print(f"✅ {name}")
                print(f"   Display Name: {display_name}")
                print(f"   Methods: {', '.join(supported_methods)}")
                print()
        
        print("=" * 60)
        print("RECOMMENDED MODEL TO USE:")
        print("=" * 60)
        
        # Find the best model
        for model in models:
            name = model.get('name', '')
            methods = model.get('supportedGenerationMethods', [])
            
            if 'generateContent' in methods and 'gemini-1.5' in name.lower():
                print(f"✅ {name}")
                break
        
    elif response.status_code == 400:
        print("❌ API Key Invalid or Expired")
        print()
        print("Error:", response.text)
        print()
        print("To fix:")
        print("1. Go to: https://makersuite.google.com/app/apikey")
        print("2. Create a new API key")
        print("3. Update backend/api_helpers.py line 16")
        
    elif response.status_code == 403:
        print("❌ API Key Forbidden")
        print()
        print("Error:", response.text)
        print()
        print("Possible reasons:")
        print("- API key doesn't have permission")
        print("- Gemini API not enabled for this project")
        print("- Billing not set up")
        
    else:
        print(f"❌ Error: {response.status_code}")
        print()
        print(response.text)
        
except requests.exceptions.Timeout:
    print("❌ Request timed out")
    print("Check your internet connection")
    
except Exception as e:
    print(f"❌ Exception: {str(e)}")

print()
print("=" * 60)

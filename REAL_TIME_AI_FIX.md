# Real-Time AI Itinerary Fix

## Problem
You're seeing hardcoded mock itineraries instead of real AI-generated content because the Gemini API is failing and falling back to mock data.

## Root Cause
The Gemini API is either:
1. **Rate limited** - Too many requests
2. **Invalid API key** - Key expired or incorrect
3. **Model unavailable** - Gemini model not accessible
4. **Network issues** - Can't reach Google's servers

## Solution Steps

### Step 1: Test Gemini API

Run the test script to check if Gemini is working:

```bash
cd backend
python test_gemini.py
```

**Expected Output (Success):**
```
Testing Gemini API...
Status Code: 200
✅ Gemini API is working!
```

**If you see errors:**
```
Status Code: 400/403/429
❌ Error: [error message]
```

### Step 2: Get a New Gemini API Key

If the API key is invalid:

1. **Go to**: https://makersuite.google.com/app/apikey
2. **Sign in** with your Google account
3. **Click**: "Create API Key"
4. **Copy** the new key

### Step 3: Update the API Key

**Option A: Update in code** (Quick fix)

Edit `backend/api_helpers.py` line 16:
```python
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "YOUR_NEW_API_KEY_HERE")
```

**Option B: Use environment variable** (Recommended)

Create `backend/.env` file:
```bash
GEMINI_API_KEY=YOUR_NEW_API_KEY_HERE
WEATHER_API_KEY=d0a4f0e922e9455dae955912252804
HERE_MAPS_API_KEY=OBPIKcttrjPlhI0QmzM3bMbsUaIs4fzWIzN8ZB4n-4w
```

### Step 4: Restart Backend Server

```bash
cd backend
python server.py
```

Watch the logs for:
```
INFO - Gemini API Key: AIzaS...
INFO - Attempting Gemini model: v1beta/models/gemini-1.5-flash-latest
INFO - Gemini API response status code: 200
INFO - Response is valid JSON
✅ Gemini content extracted
```

### Step 5: Test in Frontend

1. **Clear browser cache** (Ctrl+Shift+Delete)
2. **Refresh** the page (Ctrl+F5)
3. **Generate a new itinerary**
4. **Check backend logs** for Gemini API calls

## Improvements Made

### 1. Increased Token Limit
**File**: `backend/api_helpers.py` (line 308)

**Before**:
```python
"maxOutputTokens": 8000
```

**After**:
```python
"maxOutputTokens": 16000  # Allows longer itineraries
```

### 2. Better Temperature Settings
**File**: `backend/api_helpers.py` (line 307-310)

```python
"temperature": 0.7,      # More creative (was 0.2)
"maxOutputTokens": 16000, # Longer responses
"topP": 0.95,            # More diverse (was 0.8)
"topK": 40               # More options (was 10)
```

### 3. Enhanced Error Logging
**File**: `backend/api_helpers.py` (line 330-341)

Now logs:
- Status code
- Full error response
- Error details in JSON format

## How to Verify It's Working

### Check Backend Logs

**Mock Data (Bad)**:
```
❌ All Gemini model attempts failed
❌ Falling back to mock response for testing
❌ Mock itinerary generated successfully
```

**Real AI (Good)**:
```
✅ Attempting Gemini model: v1beta/models/gemini-1.5-flash-latest
✅ Gemini API response status code: 200
✅ Gemini content extracted: {"destination":"Bali"...
✅ Response is valid JSON
```

### Check Frontend

**Mock Data Indicators**:
- Same activities for all destinations
- Generic descriptions
- Dates might be wrong
- Budget seems unrealistic

**Real AI Indicators**:
- Unique activities per destination
- Detailed, specific descriptions
- Correct dates
- Realistic budgets
- Different content each time

## Troubleshooting

### Error: "API key not valid"
**Solution**: Get a new API key from Google AI Studio

### Error: "429 Too Many Requests"
**Solution**: Wait 1 minute, then try again. Gemini has rate limits.

### Error: "Model not found"
**Solution**: The model name might have changed. Check Google AI docs.

### Error: "Response is not valid JSON"
**Solution**: The AI returned text instead of JSON. This is handled automatically with cleaning.

## Alternative: Use OpenAI Instead

If Gemini keeps failing, you can switch to OpenAI:

### 1. Get OpenAI API Key
- Go to: https://platform.openai.com/api-keys
- Create new key

### 2. Install OpenAI Package
```bash
cd backend
pip install openai
```

### 3. Create OpenAI Helper Function

Add to `backend/api_helpers.py`:

```python
import openai

def get_openai_response(messages):
    """Get response from OpenAI GPT-4"""
    openai.api_key = os.getenv("OPENAI_API_KEY", "your-key-here")
    
    try:
        response = openai.ChatCompletion.create(
            model="gpt-4-turbo-preview",
            messages=messages,
            max_tokens=16000,
            temperature=0.7
        )
        
        content = response.choices[0].message.content
        return {"success": True, "content": content}
    except Exception as e:
        logger.error(f"OpenAI API error: {str(e)}")
        return {"success": False, "error": str(e)}
```

### 4. Update get_groq_response

```python
def get_groq_response(messages):
    # Try OpenAI first
    result = get_openai_response(messages)
    if result.get("success"):
        return result
    
    # Fallback to Gemini
    result = get_gemini_response(messages)
    if result.get("success"):
        return result
    
    # Last resort: mock data
    return get_mock_itinerary_response(messages)
```

## Expected Behavior After Fix

### Before:
- ❌ Same itinerary for all destinations
- ❌ Hardcoded dates (January 2024)
- ❌ Generic activities
- ❌ Not personalized

### After:
- ✅ Unique itinerary for each destination
- ✅ Correct dates from your selection
- ✅ Destination-specific activities
- ✅ Personalized to your interests
- ✅ Real-time AI generation
- ✅ Different content each time

## Testing Checklist

- [ ] Run `python test_gemini.py` - Should show ✅
- [ ] Check backend logs - Should see "Gemini API response status code: 200"
- [ ] Generate itinerary for Bali - Should get Bali-specific content
- [ ] Generate itinerary for Tokyo - Should get different Tokyo content
- [ ] Check dates - Should match your selection
- [ ] Check budget - Should be realistic for destination
- [ ] Generate again - Should get different activities

## Support

If you're still seeing mock data after following all steps:

1. **Share backend logs** - Copy the console output
2. **Test API directly** - Run `python test_gemini.py`
3. **Check API quota** - Visit Google AI Studio dashboard
4. **Try different model** - Edit preferred_models list in api_helpers.py

The key is getting the Gemini API working. Once it works, you'll get real-time, personalized itineraries! 🚀

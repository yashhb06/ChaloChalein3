# Gemini API Troubleshooting Guide

## 🔍 Quick Checks

### 1. **Test Gemini API Directly**

Run the test script:
```bash
cd backend
python test_gemini.py
```

**Expected Output:**
```
✅ Gemini API is working!
```

**If it fails:**
- Check API key is correct
- Verify internet connection
- Check if API key has proper permissions

---

### 2. **Verify Backend is Running**

```bash
cd backend
python app.py
```

**Should see:**
```
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:5000
```

---

### 3. **Check Backend Logs**

When generating itinerary, look for these logs:
```
Getting Gemini response for X messages
Making request to Gemini API
Number of contents: X
Gemini API response status code: 200
Gemini content extracted: ...
Response is valid JSON
```

**If you see:**
- `Gemini API error:` - API key issue or rate limit
- `Falling back to mock response` - API failed, using fallback
- `Response is not valid JSON` - Gemini returned invalid JSON

---

## 🐛 Common Issues & Fixes

### **Issue 1: API Key Invalid**

**Symptoms:**
- Status code 400 or 403
- Error: "API key not valid"

**Fix:**
1. Verify API key: `AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk`
2. Check in Google AI Studio: https://makersuite.google.com/app/apikey
3. Ensure API key has Gemini API enabled

---

### **Issue 2: Rate Limit Exceeded**

**Symptoms:**
- Status code 429
- Error: "Resource exhausted"

**Fix:**
- Wait a few minutes
- Gemini free tier: 15 requests per minute
- Consider upgrading if needed

---

### **Issue 3: Invalid JSON Response**

**Symptoms:**
- "Response is not valid JSON"
- Itinerary not displaying

**Fix:**
The code automatically cleans JSON, but if it still fails:
1. Check backend logs for the raw response
2. Gemini might be adding explanations before/after JSON
3. The `clean_json_response` function should handle this

---

### **Issue 4: Alternating Message Error**

**Symptoms:**
- Error: "Please ensure that multiturn requests alternate between user and model"

**Fix:**
✅ Already handled in code - messages are automatically combined if consecutive

---

### **Issue 5: Backend Not Starting**

**Symptoms:**
- `python app.py` fails
- Import errors

**Fix:**
```bash
pip install fastapi uvicorn requests python-dotenv
```

---

## 🔧 Manual Testing Steps

### **Step 1: Test API Key**
```bash
cd backend
python test_gemini.py
```

### **Step 2: Start Backend**
```bash
cd backend
python app.py
```

### **Step 3: Test Backend Endpoint**

Open browser or use curl:
```bash
curl -X POST http://localhost:5000/api/test-groq
```

**Expected:**
```json
{
  "success": true,
  "content": "..."
}
```

### **Step 4: Generate Itinerary**

1. Open frontend: http://localhost:3000
2. Enter destination: "Paris"
3. Select dates
4. Click "Generate Itinerary"
5. Check browser console (F12) for errors
6. Check backend terminal for logs

---

## 📊 Expected Log Flow

### **Successful Itinerary Generation:**

```
INFO: Getting Gemini response for 2 messages
INFO: Number of contents: 1
INFO: Making request to Gemini API
INFO: Request payload: {...}
INFO: Gemini API response status code: 200
INFO: Gemini API raw response: {...}
INFO: Gemini content extracted: {"destination":"Paris"...
INFO: Response is valid JSON
```

### **Failed with Fallback:**

```
INFO: Getting Gemini response for 2 messages
ERROR: Gemini API error: {...}
INFO: Falling back to mock response for testing
INFO: Generating mock itinerary for Paris
```

---

## 🔍 Debug Checklist

- [ ] API key is correct: `AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk`
- [ ] Backend is running on port 5000
- [ ] Frontend is running on port 3000
- [ ] No CORS errors in browser console
- [ ] Backend logs show "Gemini API response status code: 200"
- [ ] Response contains valid JSON
- [ ] Itinerary has "days" array
- [ ] Each day has "activities" array

---

## 🛠️ Quick Fixes

### **Fix 1: Restart Backend**
```bash
# Stop backend (Ctrl+C)
cd backend
python app.py
```

### **Fix 2: Clear Browser Cache**
- Press Ctrl+Shift+Delete
- Clear cache and reload

### **Fix 3: Check Frontend API URL**

In `frontend/src/utils/api.js`:
```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

### **Fix 4: Verify Gemini API Key**

In `backend/api_helpers.py` line 16:
```python
GEMINI_API_KEY = "AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk"
```

---

## 📝 Test Itinerary Request

**Manual API Test:**

```bash
curl -X POST http://localhost:5000/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "system",
        "content": "Generate a travel itinerary in JSON format"
      },
      {
        "role": "user",
        "content": "Plan a 3-day trip to Paris"
      }
    ]
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "content": "{\"destination\":\"Paris\",\"days\":[...]}"
}
```

---

## 🎯 Verification Steps

### **1. API Key Works:**
```bash
python backend/test_gemini.py
```
✅ Should print "Gemini API is working!"

### **2. Backend Works:**
```bash
curl http://localhost:5000/api/health
```
✅ Should return `{"status":"healthy"}`

### **3. Gemini Endpoint Works:**
```bash
curl -X POST http://localhost:5000/api/test-groq
```
✅ Should return success with content

### **4. Frontend Connects:**
- Open http://localhost:3000
- Open browser console (F12)
- Should see no CORS errors

---

## 🚨 Emergency Fallback

If Gemini API is not working, the app will automatically use mock itineraries:

**Mock Response Triggers:**
- API status code != 200
- Network error
- Invalid JSON response
- Any exception

**Mock Itinerary:**
- 8 days of activities
- Realistic budget
- Proper JSON structure
- Works offline

---

## 📞 Support

### **Check These:**
1. Backend logs in terminal
2. Browser console (F12)
3. Network tab in DevTools
4. Gemini API status: https://status.cloud.google.com/

### **Common Error Messages:**

| Error | Meaning | Fix |
|-------|---------|-----|
| `API key not valid` | Wrong key | Verify API key |
| `Resource exhausted` | Rate limit | Wait or upgrade |
| `Invalid JSON` | Bad response | Check logs |
| `Connection refused` | Backend down | Start backend |
| `CORS error` | CORS issue | Check CORS config |

---

## ✅ Success Indicators

**Backend:**
- ✅ "Gemini API response status code: 200"
- ✅ "Response is valid JSON"
- ✅ "Gemini content extracted"

**Frontend:**
- ✅ Itinerary displays with 8 days
- ✅ Activities have locations
- ✅ Budget shows correctly
- ✅ Map displays markers

---

## 🎉 If Everything Works

You should see:
1. Backend logs show successful Gemini API calls
2. Frontend displays generated itinerary
3. Map shows all locations
4. Budget calculations are accurate
5. AI modifications work
6. Version history saves properly

**Enjoy your AI-powered travel planner!** ✈️🗺️

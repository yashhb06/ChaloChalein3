# Testing Guide - Map Display Fix

## Quick Test Steps

### 1. Start the Application (if not running)

**Backend:**
```bash
cd backend
python -m uvicorn app:app --reload --port 5000
```

**Frontend:**
```bash
cd frontend
npm start
```

### 2. Generate an Itinerary

1. Go to http://localhost:3000
2. Click "Plan Your Trip" or navigate to chatbot
3. Fill in the form:
   - **Destination:** Paris (or any city)
   - **Dates:** Select 8 days
   - **Interests:** Select 2-3 interests
   - **Transportation:** Any option
   - **Companions:** Any option
4. Click "Generate Itinerary"

### 3. Check the Map

Once the itinerary is generated, scroll down to see the map. You should see:

#### ✅ Markers You Should See:

1. **🎯 Red Marker** - Main destination (Paris)
   - Should be in the center
   - Click it to see "Main Destination" popup

2. **🟠 Orange Numbered Markers** - Itinerary places
   - Should see numbers 1, 2, 3, 4, 5, 6, 7, 8 (for 8 days)
   - Each represents an activity from your itinerary
   - Click any marker to see:
     - Activity name
     - Day number and time
     - Description
     - Cost in ₹
     - Duration

3. **🔵 Blue Markers** - Attractions
   - Tourist spots near your destination
   - Click to see attraction details

4. **🟢 Green Markers** - Restaurants
   - Dining options nearby
   - Click to see restaurant info

5. **🟣 Purple Markers** - Hotels
   - Accommodation options
   - Click to see hotel details

#### ✅ Lines You Should See:

1. **Orange Dashed Lines** - Itinerary routes
   - Connect consecutive itinerary places
   - Shows the path between Day 1 → Day 2 → Day 3, etc.

#### ✅ UI Elements:

1. **Map Legend (Top Right)**
   - Shows all marker types with colors
   - Should list:
     - Main Destination (red)
     - Itinerary Places (orange)
     - Attractions (blue)
     - Restaurants (green)
     - Hotels (purple)
     - Itinerary Routes (orange line)

2. **Route Info Panel (Bottom Left)** - If routes calculated
   - Shows distance and duration
   - Lists each route segment

### 4. Verify Console Logs

Open browser DevTools (F12) and check the Console tab. You should see:

```
Geocoding itinerary places...
Geocoded: [Location Name] [coordinates]
Geocoded places: [array with coordinates]
Fetching recommendations for: Paris at [48.8566, 2.3522]
Recommendations received: [array of POIs]
Calculating routes for itinerary places: [places]
Route calculated: [Place A] → [Place B]
Total routes calculated: 7
```

### 5. Test Interactions

#### Click on Markers:
- ✅ Each marker should show a popup with details
- ✅ Itinerary markers show day number, time, cost
- ✅ Recommendation markers show category badge

#### Zoom and Pan:
- ✅ Map should be zoomable with mouse wheel
- ✅ Map should be draggable
- ✅ All markers should remain visible

#### Map Bounds:
- ✅ Map should auto-zoom to show all markers
- ✅ No markers should be cut off at edges

## Troubleshooting

### Problem: Only seeing main destination marker

**Check:**
1. Open DevTools Console (F12)
2. Look for errors in red
3. Check if geocoding is happening:
   ```
   Geocoding itinerary places...
   ```

**Solutions:**
- Refresh the page
- Check if backend is running (http://localhost:5000/docs)
- Verify itinerary was generated successfully

### Problem: No recommendations (attractions, hotels, restaurants)

**Check Console for:**
```
Fetching recommendations for: [destination]
Recommendations received: []
```

**Solutions:**
- The destination might not have many POIs in OpenStreetMap
- Try a major city like Paris, Tokyo, New York, London
- Check internet connection (Overpass API needs to be accessible)

### Problem: No routes between itinerary places

**Check Console for:**
```
Calculating routes for itinerary places: []
```

**Solutions:**
- Routes need at least 2 itinerary places with coordinates
- Check if geocoding succeeded for all places
- OSRM routing service might be temporarily unavailable

### Problem: Markers are clustered in one spot

**Possible Causes:**
- All activities have the same location name
- Geocoding returned the same coordinates for different places

**Solution:**
- Generate a new itinerary with more diverse locations
- Try a different destination

## Test Cases

### Test Case 1: Short Trip (3 days)
- **Destination:** Mumbai
- **Duration:** 3 days
- **Expected:** 3 numbered orange markers + main destination + recommendations

### Test Case 2: Long Trip (8 days)
- **Destination:** Paris
- **Duration:** 8 days
- **Expected:** 8 numbered orange markers + main destination + recommendations + 7 route lines

### Test Case 3: Domestic Trip
- **Destination:** Jaipur
- **Duration:** 5 days
- **Expected:** 5 numbered markers + Indian attractions and restaurants

### Test Case 4: International Trip
- **Destination:** Tokyo
- **Duration:** 7 days
- **Expected:** 7 numbered markers + Japanese attractions and restaurants

## Expected Results Summary

| Element | Count | Color | Shape |
|---------|-------|-------|-------|
| Main Destination | 1 | Red | Circle with 🎯 |
| Itinerary Places | 8 (for 8-day trip) | Orange | Circle with day number |
| Attractions | 5-15 | Blue | Small circle |
| Restaurants | 5-15 | Green | Small circle |
| Hotels | 3-10 | Purple | Small circle |
| Routes | 7 (for 8 places) | Orange | Dashed line |

## Performance Expectations

- **Itinerary Generation:** 5-15 seconds
- **Geocoding Places:** 2-5 seconds (depends on number of activities)
- **Fetching Recommendations:** 1-3 seconds
- **Calculating Routes:** 2-4 seconds
- **Total Map Load Time:** 5-12 seconds after itinerary generation

## API Rate Limits

Be aware of these free API limits:

1. **Nominatim (Geocoding):** 1 request per second
   - Our code respects this automatically
   
2. **OSRM (Routing):** No strict limit but be reasonable
   
3. **Overpass (POI):** 2 requests per second
   - We make 1 request per destination

## Success Criteria

✅ **All markers visible** - Main destination + itinerary places + recommendations
✅ **Correct colors** - Red, orange, blue, green, purple as per legend
✅ **Routes displayed** - Orange dashed lines between consecutive places
✅ **Popups work** - Click any marker to see details
✅ **Map auto-zooms** - All markers fit in view
✅ **Legend accurate** - Matches actual markers on map
✅ **No console errors** - Check DevTools console
✅ **Smooth performance** - No lag or freezing

## Screenshots to Take

For documentation, capture:
1. Full map view with all markers
2. Zoomed view of itinerary markers with numbers
3. Popup of an itinerary place
4. Route info panel
5. Map legend
6. Console logs showing successful geocoding

## Next Steps After Testing

If everything works:
- ✅ Mark the issue as resolved
- ✅ Document any edge cases found
- ✅ Consider adding more POI categories

If issues found:
- 📝 Note the specific problem
- 📝 Check console for error messages
- 📝 Try different destinations
- 📝 Report back with details

---

**Happy Testing! 🗺️✨**

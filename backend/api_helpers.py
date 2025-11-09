import os
import requests
from typing import Dict, List, Any, Optional
import json
from dotenv import load_dotenv
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("api_helpers")

# Load environment variables from .env file if available
load_dotenv()

# Set API keys directly if not found in environment
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "AIzaSyCPCnce2vu_BjJQt-JodP1FHW-MWxdYSnk")
WEATHER_API_KEY = os.getenv("WEATHER_API_KEY", "d0a4f0e922e9455dae955912252804")
HERE_MAPS_API_KEY = os.getenv("HERE_MAPS_API_KEY", "OBPIKcttrjPlhI0QmzM3bMbsUaIs4fzWIzN8ZB4n-4w")
HERE_MAPS_APP_ID = os.getenv("HERE_MAPS_APP_ID", "26aBRNeYysMtOJuAmUpJ")

# Print API keys for debugging (remove in production)
logger.info(f"WeatherAPI Key: {WEATHER_API_KEY[:5]}...")
logger.info(f"HERE Maps API Key: {HERE_MAPS_API_KEY[:5]}...")
logger.info(f"Gemini API Key: {GEMINI_API_KEY[:5]}...")

def get_weather_forecast(city: str) -> Dict[str, Any]:
    """
    Get weather forecast for a specific city using WeatherAPI.com
    
    Args:
        city: The city name to get weather for
        
    Returns:
        Dictionary containing weather data or error message
    """
    logger.info(f"Getting weather forecast for {city}")
    try:
        # Make API call to WeatherAPI.com - use HTTPS instead of HTTP
        url = "https://api.weatherapi.com/v1/current.json"
        params = {
            "key": WEATHER_API_KEY,
            "q": city,
            "aqi": "no"
        }
        
        logger.info(f"Making request to {url} with params: {params}")
        response = requests.get(url, params=params)
        
        # Check if request was successful
        status_code = response.status_code
        logger.info(f"Weather API response status code: {status_code}")
        
        if status_code != 200:
            logger.error(f"Weather API error: {response.text}")
            return {"error": f"Weather API returned status code {status_code}: {response.text}"}
            
        response.raise_for_status()
        data = response.json()
        
        # Process the weather data to a simplified format
        if "location" in data and "current" in data:
            location = data["location"]["name"]
            region = data["location"]["region"]
            country = data["location"]["country"]
            
            temperature = data["current"]["temp_c"]
            description = data["current"]["condition"]["text"]
            icon = data["current"]["condition"]["icon"]
            
            result = {
                "location": f"{location}, {region}, {country}",
                "temperature": temperature,
                "description": description,
                "icon": icon,
                "raw_data": data
            }
            logger.info(f"Weather data retrieved successfully for {city}")
            return result
        else:
            logger.error(f"Unexpected API response format: {data}")
            return {"error": "Unexpected API response format"}
    
    except requests.exceptions.RequestException as e:
        logger.error(f"Weather API request failed: {str(e)}")
        return {"error": f"Weather API request failed: {str(e)}"}
    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON from Weather API: {str(e)}")
        return {"error": "Invalid response from Weather API"}
    except Exception as e:
        logger.error(f"Unexpected error in get_weather_forecast: {str(e)}")
        return {"error": f"An unexpected error occurred: {str(e)}"}

def get_location_search(query: str) -> Dict[str, Any]:
    """
    Search for locations using HERE Maps API
    
    Args:
        query: The search query for locations
        
    Returns:
        Dictionary containing location data or error message
    """
    logger.info(f"Searching for locations with query: {query}")
    try:
        # Make API call to HERE Maps Geocoding API
        url = "https://geocode.search.hereapi.com/v1/geocode"
        params = {
            "q": query,
            "apiKey": HERE_MAPS_API_KEY,
            "lang": "en-US"
        }
        
        logger.info(f"Making request to {url} with query: {query}")
        response = requests.get(url, params=params)
        
        # Check if request was successful
        status_code = response.status_code
        logger.info(f"HERE Maps API response status code: {status_code}")
        
        if status_code != 200:
            logger.error(f"HERE Maps API error: {response.text}")
            return {"success": False, "error": f"HERE Maps API returned status code {status_code}: {response.text}"}
            
        response.raise_for_status()
        data = response.json()
        
        if "items" in data:
            locations = []
            for item in data["items"]:
                locations.append({
                    "name": item.get("title", "Unknown location"),
                    "address": item.get("address", {}).get("label", "No address available"),
                    "position": {
                        "lat": item.get("position", {}).get("lat"),
                        "lng": item.get("position", {}).get("lng")
                    },
                    "types": item.get("resultType", "unknown")
                })
            
            logger.info(f"Found {len(locations)} locations for query: {query}")
            return {
                "success": True,
                "locations": locations,
                "raw_data": data
            }
        else:
            logger.warning(f"No locations found for query: {query}")
            return {"success": False, "error": "No locations found"}
    
    except requests.exceptions.RequestException as e:
        logger.error(f"HERE Maps API request failed: {str(e)}")
        return {"success": False, "error": f"HERE Maps API request failed: {str(e)}"}
    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON from HERE Maps API: {str(e)}")
        return {"success": False, "error": "Invalid response from HERE Maps API"}
    except Exception as e:
        logger.error(f"Unexpected error in get_location_search: {str(e)}")
        return {"success": False, "error": f"An unexpected error occurred: {str(e)}"}

def get_route(origin: str, destination: str) -> Dict[str, Any]:
    """
    Get route between two locations using HERE Maps API
    
    Args:
        origin: Starting location (address or coordinates)
        destination: Ending location (address or coordinates)
        
    Returns:
        Dictionary containing route data or error message
    """
    logger.info(f"Getting route from {origin} to {destination}")
    try:
        # Make API call to HERE Maps Routing API
        url = "https://router.hereapi.com/v8/routes"
        params = {
            "transportMode": "car",
            "origin": origin,
            "destination": destination,
            "return": "summary,polyline",
            "apiKey": HERE_MAPS_API_KEY
        }
        
        logger.info(f"Making request to {url}")
        response = requests.get(url, params=params)
        
        # Check if request was successful
        status_code = response.status_code
        logger.info(f"HERE Maps Routing API response status code: {status_code}")
        
        if status_code != 200:
            logger.error(f"HERE Maps Routing API error: {response.text}")
            return {"success": False, "error": f"HERE Maps Routing API returned status code {status_code}: {response.text}"}
            
        response.raise_for_status()
        data = response.json()
        
        if "routes" in data and len(data["routes"]) > 0:
            route = data["routes"][0]
            sections = route.get("sections", [])
            
            if len(sections) > 0:
                summary = sections[0].get("summary", {})
                logger.info(f"Route found: {summary.get('length', 0)}m, {summary.get('duration', 0)}s")
                return {
                    "success": True,
                    "distance": summary.get("length", 0),  # in meters
                    "duration": summary.get("duration", 0),  # in seconds
                    "polyline": sections[0].get("polyline", ""),
                    "raw_data": data
                }
        
        logger.warning(f"No route found between {origin} and {destination}")
        return {"success": False, "error": "No route found"}
    
    except requests.exceptions.RequestException as e:
        logger.error(f"HERE Maps Routing API request failed: {str(e)}")
        return {"success": False, "error": f"HERE Maps API request failed: {str(e)}"}
    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON from HERE Maps Routing API: {str(e)}")
        return {"success": False, "error": "Invalid response from HERE Maps API"}
    except Exception as e:
        logger.error(f"Unexpected error in get_route: {str(e)}")
        return {"success": False, "error": f"An unexpected error occurred: {str(e)}"}

def get_gemini_response(messages: List[Dict[str, str]]) -> Dict[str, Any]:
    """
    Get response from Google Gemini API or fallback to mock response for testing
    
    Args:
        messages: List of message dictionaries with role and content
        
    Returns:
        Dictionary with success status and content or error message
    """
    logger.info(f"Getting Gemini response for {len(messages)} messages")
    
    try:
        # Convert messages to Gemini format
        # Gemini uses "contents" with "parts" instead of "messages"
        gemini_contents = []
        system_message = ""
        
        # First, collect system messages
        for msg in messages:
            if msg.get("role") == "system":
                system_message += msg.get("content", "") + "\n\n"
        
        # Then process all messages
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            
            # Skip system messages as we've already collected them
            if role == "system":
                continue
            
            # Gemini uses "user" and "model" roles
            gemini_role = "model" if role == "assistant" else "user"
            
            # For the first user message, prepend system message
            if role == "user" and system_message and len(gemini_contents) == 0:
                content = system_message + content
                system_message = ""  # Clear it so we don't add it again
            
            gemini_contents.append({
                "role": gemini_role,
                "parts": [{"text": content}]
            })
        
        # Gemini requires alternating user/model messages
        # If we have consecutive messages from the same role, combine them
        cleaned_contents = []
        for i, msg in enumerate(gemini_contents):
            if cleaned_contents and cleaned_contents[-1]["role"] == msg["role"]:
                # Combine with previous message
                cleaned_contents[-1]["parts"][0]["text"] += "\n\n" + msg["parts"][0]["text"]
            else:
                cleaned_contents.append(msg)
        
        gemini_contents = cleaned_contents
        
        # Ensure we start with a user message
        if gemini_contents and gemini_contents[0]["role"] != "user":
            gemini_contents.insert(0, {
                "role": "user",
                "parts": [{"text": "Hello"}]
            })
        
        # Gemini model configuration
        base_url = "https://generativelanguage.googleapis.com"
        preferred_models = [
            "v1beta/models/gemini-2.5-flash",
            "v1beta/models/gemini-2.0-flash",
            "v1beta/models/gemini-flash-latest",
            "v1beta/models/gemini-2.5-pro",
            "v1beta/models/gemini-pro-latest",
        ]
        last_error = None
        
        for model_path in preferred_models:
            url = f"{base_url}/{model_path}:generateContent?key={GEMINI_API_KEY}"
            logger.info(f"Attempting Gemini model: {model_path}")

            json_data = {
                "contents": gemini_contents,
                "generationConfig": {
                    "temperature": 0.7,
                    "maxOutputTokens": 16000,
                    "topP": 0.95,
                    "topK": 40
                }
            }
            
            headers = {
                "Content-Type": "application/json"
            }
            
            logger.info("Making request to Gemini API")
            logger.info(f"Number of contents: {len(gemini_contents)}")
            logger.debug(f"Gemini request payload: {json.dumps(json_data, indent=2)[:2000]}...")
            response = requests.post(url, json=json_data, headers=headers, timeout=60)
            status_code = response.status_code
            logger.info(f"Gemini API response status code: {status_code}")

            if status_code == 404:
                last_error = response.text
                logger.warning(f"Gemini model not available ({model_path}). Trying next model...")
                continue
            
            if status_code != 200:
                last_error = response.text
                logger.error(f"Gemini API error with {model_path}")
                logger.error(f"Status code: {status_code}")
                logger.error(f"Response: {response.text[:500]}")
                # Don't continue, try to use the response if it has content
                try:
                    error_data = response.json()
                    logger.error(f"Error details: {json.dumps(error_data, indent=2)[:500]}")
                except:
                    pass
                continue
            
            data = response.json()
            logger.info(f"Gemini API raw response: {json.dumps(data, indent=2)[:500]}...")
            
            # Extract content from Gemini response
            if "candidates" in data and len(data["candidates"]) > 0:
                candidate = data["candidates"][0]
                if "content" in candidate and "parts" in candidate["content"]:
                    content = candidate["content"]["parts"][0]["text"]
                    logger.info(f"Gemini content extracted: {content[:200]}...")  # Log first 200 chars
                    
                    # Try to validate JSON if it's supposed to be JSON
                    if any("itinerary" in msg.get("content", "").lower() for msg in messages):
                        try:
                            json.loads(content)
                            logger.info("Response is valid JSON")
                        except json.JSONDecodeError as json_error:
                            logger.warning(f"Response is not valid JSON: {json_error}")
                            cleaned_content = clean_json_response(content)
                            try:
                                json.loads(cleaned_content)
                                logger.info("Cleaned response is valid JSON")
                                content = cleaned_content
                            except json.JSONDecodeError:
                                logger.error("Could not clean response to valid JSON")
                                return {"success": False, "error": "AI response is not valid JSON and could not be cleaned"}
                    
                    return {"success": True, "content": content}

            logger.error(f"No content received from Gemini API using {model_path}: {data}")
            last_error = data
        
        # If all models failed, fallback to mock response
        logger.error(f"All Gemini model attempts failed. Last error: {last_error}")
        logger.info("Falling back to mock response for testing")
        return get_mock_itinerary_response(messages)
    
    except requests.exceptions.RequestException as e:
        logger.error(f"Gemini API request failed: {str(e)}")
        # Fallback to mock response for testing
        logger.info("Falling back to mock response for testing due to request failure")
        return get_mock_itinerary_response(messages)
    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON from Gemini API: {str(e)}")
        return {"success": False, "error": "Invalid response from Gemini API"}
    except Exception as e:
        logger.error(f"Unexpected error in get_gemini_response: {str(e)}")
        # Fallback to mock response for testing
        logger.info("Falling back to mock response for testing due to unexpected error")
        return get_mock_itinerary_response(messages)

def get_mock_itinerary_response(messages: List[Dict[str, str]]) -> Dict[str, Any]:
    """
    Generate a mock itinerary response for testing when the real API is not available
    
    Args:
        messages: List of message dictionaries with role and content
        
    Returns:
        Dictionary with success status and mock content
    """
    logger.info("Generating mock itinerary response for testing")
    
    # Extract destination and duration from user message if available
    from datetime import datetime, timedelta
    destination = "New York"
    num_days = 8  # Default to 8 days
    base_date = datetime.now()  # Default to current date
    
    for msg in messages:
        if msg.get("role") == "user" and "itinerary" in msg.get("content", "").lower():
            content = msg.get("content", "")
            
            # Extract destination
            if "trip to" in content:
                start = content.find("trip to") + 8
                end = content.find(" from", start) if " from" in content[start:] else content.find(",", start)
                if end == -1:
                    end = len(content)
                destination = content[start:end].strip()
            
            # Extract number of days and start date from date range
            import re
            date_pattern = r'\d{4}-\d{2}-\d{2}'
            dates = re.findall(date_pattern, content)
            if len(dates) >= 2:
                start_date = datetime.strptime(dates[0], '%Y-%m-%d')
                end_date = datetime.strptime(dates[1], '%Y-%m-%d')
                num_days = (end_date - start_date).days + 1
                base_date = start_date  # Use actual start date instead of hardcoded date
            break
    
    # Determine if international or domestic for realistic budgets
    is_international = destination.lower() not in ['mumbai', 'delhi', 'bangalore', 'kolkata', 'chennai', 'hyderabad', 'pune', 'jaipur', 'goa', 'kerala', 'agra', 'varanasi']
    
    # Calculate realistic budgets
    daily_budget = 15000 if is_international else 5000
    accommodation_per_day = 8000 if is_international else 2500
    food_per_day = 3000 if is_international else 1200
    activities_per_day = 2500 if is_international else 1000
    transport_per_day = 1500 if is_international else 500
    
    total_accommodation = accommodation_per_day * num_days
    total_food = food_per_day * num_days
    total_activities = activities_per_day * num_days
    total_transport = transport_per_day * num_days
    total_misc = int((total_accommodation + total_food + total_activities + total_transport) * 0.1)
    total_budget = total_accommodation + total_food + total_activities + total_transport + total_misc
    
    # Define destination-specific experiences
    destination_experiences = {
        'paris': {
            'iconic': 'Eiffel Tower visit with skip-the-line access',
            'hidden_gem': 'Le Marais district for boutique shopping and historic architecture',
            'food': 'Traditional French patisserie cooking class',
            'culture': 'Evening Seine River cruise with live music',
            'nature': 'Luxembourg Gardens picnic experience'
        },
        'tokyo': {
            'iconic': 'Senso-ji Temple and Asakusa district exploration',
            'hidden_gem': 'Golden Gai izakaya hopping tour',
            'food': 'Tsukiji Outer Market sushi breakfast',
            'culture': 'Traditional tea ceremony in Rikugien Garden',
            'nature': 'Shinjuku Gyoen National Garden hanami (cherry blossom viewing)'
        },
        'bali': {
            'iconic': 'Sunrise trek at Mount Batur',
            'hidden_gem': 'Tirta Gangga water palace and rice terraces',
            'food': 'Balinese cooking class in Ubud',
            'culture': 'Traditional Kecak fire dance performance',
            'nature': 'Sacred Monkey Forest exploration'
        },
        'new york': {
            'iconic': 'Statue of Liberty and Ellis Island tour',
            'hidden_gem': 'High Line walk and Chelsea Market food tour',
            'food': 'Pizza tasting in Brooklyn',
            'culture': 'Broadway show and Times Square at night',
            'nature': 'Central Park bike tour'
        },
        'dubai': {
            'iconic': 'Burj Khalifa At the Top experience',
            'hidden_gem': 'Al Fahidi Historical District walking tour',
            'food': 'Dhow cruise dinner with Emirati cuisine',
            'culture': 'Desert safari with Bedouin camp experience',
            'nature': 'Dubai Miracle Garden visit'
        },
        'default': {
            'iconic': 'Guided city highlights tour',
            'hidden_gem': 'Local neighborhood walking tour',
            'food': 'Traditional cooking class with market visit',
            'culture': 'Cultural performance or museum visit',
            'nature': 'Scenic outdoor experience'
        }
    }

    # Get experiences for the destination or use defaults
    dest_key = destination.lower()
    experiences = destination_experiences.get(dest_key, destination_experiences['default'])
    
    # Generate days with rich, varied activities
    days = []
    activity_templates = [
        # Day 1 - Arrival & Orientation
        {
            "morning": {
                "title": f"Arrival & Welcome to {destination}", 
                "desc": f"Settle into your accommodation and get oriented with the city. We've selected a charming boutique hotel in the heart of {destination} with easy access to major attractions. Take some time to unpack and refresh after your journey.", 
                "cost": 0,
                "duration": "Flexible",
                "tips": "Consider taking a short walk around your neighborhood to get your bearings. Ask the hotel staff for their personal recommendations for local dining.",
                "type": "arrival"
            },
            "afternoon": {
                "title": "Neighborhood Food Tour", 
                "desc": f"Begin your culinary journey with a guided food tour through {destination}'s most beloved local eateries. Sample 6-8 signature dishes while learning about the city's food culture and history from your local guide.", 
                "cost": 4500 if is_international else 1800,
                "duration": "3-4 hours",
                "tips": "Come hungry and wear comfortable walking shoes. Don't forget to bring a reusable water bottle.",
                "type": "food"
            },
            "evening": {
                "title": "Welcome Dinner with a View", 
                "desc": f"Enjoy a special welcome dinner at a highly-rated restaurant with stunning views of {destination}. The menu features modern interpretations of local specialties made with seasonal ingredients.", 
                "cost": 6000 if is_international else 2500,
                "duration": "2-2.5 hours",
                "tips": "Make reservations in advance for the best tables. Consider the chef's tasting menu for the full experience.",
                "type": "dining"
            }
        },
        # Day 2 - Iconic Sights & Culture
        {
            "morning": {
                "title": f"{experiences['iconic']}",
                "desc": f"Start your day with a guided tour of {destination}'s most iconic landmark. Your expert guide will share fascinating stories and historical context that bring this must-see attraction to life.",
                "cost": 3500 if is_international else 1200,
                "duration": "3-4 hours",
                "tips": "Arrive early to beat the crowds. Wear comfortable shoes and bring a hat/sunscreen for sun protection.",
                "type": "sightseeing"
            },
            "afternoon": {
                "title": "Local Market & Cooking Class",
                "desc": f"Visit a vibrant local market with your chef guide to select fresh ingredients, then learn to prepare authentic {destination} dishes in a hands-on cooking class. Enjoy the fruits of your labor for lunch.",
                "cost": 5000 if is_international else 2000,
                "duration": "4 hours",
                "tips": "Let your guide know about any dietary restrictions in advance. Bring your appetite and curiosity!",
                "type": "food"
            },
            "evening": {
                "title": "Sunset & Cultural Performance",
                "desc": f"Experience {destination}'s rich cultural heritage with an evening of traditional music and dance. The performance is held in a historic venue and showcases the region's artistic traditions.",
                "cost": 4000 if is_international else 1500,
                "duration": "2 hours",
                "tips": "Arrive 30 minutes early to explore the venue. Some performances may have photography restrictions.",
                "type": "culture"
            }
        },
        # Day 3 - Nature & Adventure
        {
            "morning": {
                "title": f"{experiences['nature']}",
                "desc": f"Escape the city for a morning immersed in {destination}'s stunning natural beauty. Your guide will lead you through scenic landscapes, pointing out native flora and fauna along the way.",
                "cost": 3000 if is_international else 1000,
                "duration": "3-4 hours",
                "tips": "Wear sturdy walking shoes and dress in layers. Bring water, sunscreen, and a camera.",
                "type": "nature"
            },
            "afternoon": {
                "title": f"{experiences['hidden_gem']}",
                "desc": f"Discover one of {destination}'s best-kept secrets with a local guide. This off-the-beaten-path experience offers authentic insights into daily life away from the tourist crowds.",
                "cost": 2500 if is_international else 800,
                "duration": "2-3 hours",
                "tips": "Be open to trying new things and interacting with locals. Small purchases help support the community.",
                "type": "local_experience"
            },
            "evening": {
                "title": "Rooftop Dining Experience",
                "desc": f"Dine under the stars at one of {destination}'s most sought-after rooftop restaurants, offering panoramic city views and innovative cuisine that highlights local ingredients.",
                "cost": 7000 if is_international else 3000,
                "duration": "2-2.5 hours",
                "tips": "Reservations are essential, especially for sunset. Smart casual attire is recommended.",
                "type": "dining"
            }
        },
        # Day 4 - Free Day & Optional Activities
        {
            "morning": {
                "title": "Free Morning to Explore",
                "desc": f"Enjoy a leisurely morning to revisit your favorite spots or discover new ones. We've included some recommendations based on your interests, or simply relax and enjoy your accommodation's amenities.",
                "cost": 0,
                "duration": "Flexible",
                "tips": "Ask your hotel concierge for personalized recommendations based on your interests.",
                "type": "free_time"
            },
            "afternoon": {
                "title": "Optional Activity: Choose Your Adventure",
                "desc": f"Select from these curated experiences: 1) Private shopping tour with a stylist 2) Photography walk with a local pro 3) Behind-the-scenes cultural experience 4) Foodie bike tour of {destination}'s best eateries.",
                "cost": 4000 if is_international else 1500,
                "duration": "3-4 hours",
                "tips": "Book at least 24 hours in advance. Some activities may have age/health restrictions.",
                "type": "optional"
            },
            "evening": {
                "title": "Farewell Dinner with Local Host",
                "desc": f"Celebrate your final night with a special dinner at a local family's home or a chef's table experience. Enjoy authentic home-cooked dishes and personal stories about life in {destination}.",
                "cost": 5000 if is_international else 2000,
                "duration": "2.5-3 hours",
                "tips": "This is a great opportunity to ask any remaining questions about local culture and customs.",
                "type": "dining"
            }
        }
    ]
    
    # base_date is already set from the date extraction above
    for i in range(num_days):
        current_date = base_date + timedelta(days=i)
        template = activity_templates[i % len(activity_templates)]
        
        activities = [
            {
                "time": "09:00",
                "title": template["morning"]["title"],
                "description": template["morning"]["desc"] + f" This is a perfect way to start Day {i+1} in {destination}.",
                "duration": "3 hours",
                "tips": "Start early to avoid crowds and enjoy cooler temperatures.",
                "cost": str(template["morning"]["cost"]),
                "location": {
                    "name": f"{destination} {template['morning']['title'].split()[0]} Area",
                    "address": f"{destination} City Center"
                }
            },
            {
                "time": "13:00",
                "title": template["afternoon"]["title"],
                "description": template["afternoon"]["desc"] + f" Spend your afternoon immersed in the local culture of {destination}.",
                "duration": "3 hours",
                "tips": "Book in advance during peak season for better prices.",
                "cost": str(template["afternoon"]["cost"]),
                "location": {
                    "name": f"{destination} {template['afternoon']['title'].split()[0]} District",
                    "address": f"{destination} Downtown"
                }
            },
            {
                "time": "18:00",
                "title": template["evening"]["title"],
                "description": template["evening"]["desc"] + f" End your day with a memorable experience in {destination}.",
                "duration": "2 hours",
                "tips": "Arrive early to get the best spots and views.",
                "cost": str(template["evening"]["cost"]),
                "location": {
                    "name": f"{destination} {template['evening']['title'].split()[0]} Location",
                    "address": f"{destination} Evening District"
                }
            }
        ]
        
        day_cost = sum(int(act["cost"]) for act in activities)
        
        days.append({
            "day": i + 1,
            "date": current_date.strftime("%Y-%m-%d"),
            "title": f"Day {i+1} - {['Arrival & Exploration', 'Cultural Immersion', 'Adventure Day', 'Relaxation & Leisure', 'Historical Journey', 'Nature & Wildlife', 'Shopping & Entertainment', 'Farewell Tour'][i % 8]}",
            "description": f"Experience the best of {destination} with a carefully curated selection of activities.",
            "dailyBudgetINR": str(day_cost + accommodation_per_day),
            "activities": activities
        })
    
    mock_itinerary = {
        "destination": destination,
        "totalBudgetINR": str(total_budget),
        "budgetBreakdown": {
            "accommodation": str(total_accommodation),
            "food": str(total_food),
            "activities": str(total_activities),
            "transportation": str(total_transport),
            "miscellaneous": str(total_misc)
        },
        "days": days
    }
    
    # Convert to JSON string
    mock_content = json.dumps(mock_itinerary, indent=2)
    logger.info(f"Mock itinerary generated successfully for {num_days} days in {destination}")
    
    return {"success": True, "content": mock_content}

# Alias for compatibility with server.py
def get_groq_response(messages: List[Dict[str, str]]) -> Dict[str, Any]:
    """
    Alias for get_gemini_response for backward compatibility
    """
    return get_gemini_response(messages)

def get_gemini_recommendations(destination: str, interests: List[str], duration: int) -> Dict[str, Any]:
    """
    Get AI-generated recommendations for hotels, restaurants, and places using Gemini API
    """
    logger.info(f"Getting Gemini recommendations for {destination}")
    
    interests_str = ", ".join(interests) if interests else "general tourism"
    
    prompt = f"""Generate comprehensive recommendations for a {duration}-day trip to {destination} with interests in {interests_str}.

Return ONLY valid JSON with this exact structure (no markdown, no code blocks):

{{
  "hotels": [
    {{
      "name": "Hotel Name",
      "rating": 4.5,
      "price": "₹5,000 - ₹8,000",
      "address": "Full address",
      "amenities": ["WiFi", "Pool", "Restaurant"],
      "description": "Brief description"
    }}
  ],
  "restaurants": [
    {{
      "name": "Restaurant Name",
      "rating": 4.6,
      "cuisine": "Cuisine Type",
      "price": "₹500 - ₹1,000",
      "address": "Full address",
      "specialties": ["Dish 1", "Dish 2"],
      "description": "Brief description"
    }}
  ],
  "places": [
    {{
      "name": "Place Name",
      "rating": 4.5,
      "category": "Museum/Park/Shopping/etc",
      "address": "Full address",
      "description": "Brief description",
      "entryFee": "₹500 or Free"
    }}
  ]
}}

IMPORTANT:
1. Provide 8-10 real hotels in {destination} (mix of luxury, mid-range, and budget options)
2. Provide 8-10 real restaurants in {destination} (mix of fine dining, casual, street food, cafes)
3. Provide 10-12 real tourist places in {destination} (mix of historical, cultural, natural, entertainment)
4. All prices in Indian Rupees (INR)
5. Use realistic ratings (3.5-5.0)
6. Include variety in categories and price ranges
7. Return ONLY valid JSON - no explanations
8. Ensure all recommendations are real, well-known establishments"""

    messages = [
        {
            "role": "system",
            "content": "You are a travel recommendation expert. Return ONLY valid JSON with no markdown formatting."
        },
        {
            "role": "user",
            "content": prompt
        }
    ]
    
    try:
        response = get_gemini_response(messages)
        if response.get("success"):
            content = response.get("content", "{}")
            # Clean and parse JSON
            cleaned_content = clean_json_response(content)
            recommendations = json.loads(cleaned_content)
            logger.info(f"Gemini recommendations generated successfully for {destination}")
            return {"success": True, "recommendations": recommendations}
        else:
            logger.error("Failed to get Gemini recommendations")
            return {"success": False, "error": "Failed to generate recommendations"}
    except Exception as e:
        logger.error(f"Error getting Gemini recommendations: {str(e)}")
        return {"success": False, "error": str(e)}

def clean_json_response(text: str) -> str:
    """
    Clean up common JSON formatting issues in AI responses
    
    Args:
        text: Raw text from AI response
        
    Returns:
        Cleaned text that should be valid JSON
    """
    if not text:
        return text
    
    cleaned = text.strip()
    
    # Remove markdown code blocks
    import re
    cleaned = re.sub(r'^```(?:json)?\s*', '', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'```$', '', cleaned, flags=re.MULTILINE)
    cleaned = cleaned.strip()
    
    # Remove any text before the first {
    first_brace = cleaned.find('{')
    if first_brace > 0:
        cleaned = cleaned[first_brace:]
    
    # Remove any text after the last }
    last_brace = cleaned.rfind('}')
    if last_brace > 0:
        cleaned = cleaned[:last_brace + 1]
    
    # Fix common JSON issues
    cleaned = re.sub(r'}\s*{', '},{', cleaned)  # Missing commas between objects
    cleaned = re.sub(r'\]\s*\[', '],[', cleaned)  # Missing commas between arrays
    cleaned = re.sub(r'"\s*"', '","', cleaned)   # Missing commas between strings
    cleaned = re.sub(r',\s*([}\]])', r'\1', cleaned)  # Trailing commas
    
    return cleaned

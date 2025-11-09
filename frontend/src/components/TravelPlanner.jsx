import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const GROQ_API_URL = process.env.REACT_APP_GROQ_API_URL || 'http://localhost:5000/api';
// GROQ_API_KEY no longer needed with your backend implementation

import { 
  Form, Input, DatePicker, Select, Button, Steps, Card, 
  Typography, Space, message, Spin, Tag, Alert, Tabs, 
  Statistic, Modal, List, Badge, Row, Col, Radio, Avatar, TimePicker
} from 'antd';
import dayjs from 'dayjs';
import { 
  EnvironmentOutlined, CalendarOutlined, CarOutlined, 
  HeartOutlined, RocketOutlined, EditOutlined,
  PlusOutlined, CloudOutlined, CompassOutlined,
  MessageOutlined, SendOutlined, CustomerServiceOutlined,
  DeleteOutlined, HistoryOutlined, RobotOutlined,
  CloseOutlined, CheckOutlined, FolderOpenOutlined,
  ClockCircleOutlined, EyeOutlined
} from '@ant-design/icons';
import MapComponent from './MapComponent';
import WeatherForecast from './WeatherForecast';
import BudgetDisplay from './BudgetDisplay';
import TripMap from './TripMap';
import { getWeather, searchLocations, getRoute, getGroqResponse } from '../utils/api';

// Destructure Typography components
const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;
const { TabPane } = Tabs;

const TravelPlanner = () => {
  const navigate = useNavigate();
  const location = window.location;
  const [currentStep, setCurrentStep] = useState(0);
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Check if we're in edit mode from URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const editTripId = params.get('edit');
    const tripId = params.get('tripId');
    
    if (editTripId || tripId) {
      const idToLoad = editTripId || tripId;
      const tripToEdit = allTrips.find(t => t.id === idToLoad);
      
      if (tripToEdit) {
        setIsEditMode(true);
        loadTrip(idToLoad);
        setCurrentStep(2); // Skip to itinerary step
      } else {
        message.warning('Trip not found. Creating a new trip instead.');
      }
    }
  }, [location.search]);
  const [loading, setLoading] = useState(false);
  
  // My Trips state - MUST be declared before formData
  const [allTrips, setAllTrips] = useState([]);
  
  const [formData, setFormData] = useState(() => {
    // Check for edit mode in URL
    const searchParams = new URLSearchParams(location.search);
    const editTripId = searchParams.get('edit');
    
    if (editTripId) {
      // Try to get from location state first, then from localStorage
      const tripToEdit = location.state?.trip;
      if (tripToEdit) {
        return {
          destination: tripToEdit.destination,
          startDate: dayjs(tripToEdit.startDate),
          endDate: dayjs(tripToEdit.endDate),
          transportation: tripToEdit.currentItinerary?.transportation || 'flight',
          companions: tripToEdit.currentItinerary?.companions || 'solo',
          interests: tripToEdit.currentItinerary?.interests || [],
          notes: tripToEdit.currentItinerary?.notes || ''
        };
      }
    }
    
    // Default form data
    return {
      destination: '',
      startDate: dayjs(),
      endDate: dayjs().add(3, 'day'),
      transportation: 'flight',
      companions: 'solo',
      interests: [],
      notes: ''
    };
  });
  
  // State for API responses
  const [weatherData, setWeatherData] = useState(null);
  const [locations, setLocations] = useState([]);

  const [rawResponse, setRawResponse] = useState(null);
  const [itinerary, setItinerary] = useState(null);
  const [searchInitiated, setSearchInitiated] = useState(false);
  const [currentTripId, setCurrentTripId] = useState(null);
  const [showMyTrips, setShowMyTrips] = useState(false);
  
  // Version history state (now per trip)
  const [itineraryHistory, setItineraryHistory] = useState([]);
  const [currentVersion, setCurrentVersion] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  
  // Editing state
  const [editingActivity, setEditingActivity] = useState(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  
  // Add Activity state
  const [isAddActivityModalOpen, setIsAddActivityModalOpen] = useState(false);
  const [newActivity, setNewActivity] = useState({
    dayIndex: 0,
    title: '',
    time: '',
    duration: '',
    description: '',
    location: { name: '' },
    cost: 0
  });
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [helpMessages, setHelpMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [helpInput, setHelpInput] = useState('');
  
  // AI modification chat state
  const [isModifyChatOpen, setIsModifyChatOpen] = useState(false);
  const [modifyMessages, setModifyMessages] = useState([]);
  const [modifyInput, setModifyInput] = useState('');

  // Calculate trip duration
  const duration = formData.endDate.diff(formData.startDate, 'day') + 1;

  // Load all trips from localStorage on mount
  useEffect(() => {
    const savedTrips = localStorage.getItem('myTrips');
    if (savedTrips) {
      try {
        const parsed = JSON.parse(savedTrips);
        setAllTrips(parsed);
      } catch (error) {
        console.error('Failed to load trips:', error);
      }
    }
  }, []);

  // Handle edit trip from location state
  useEffect(() => {
    if (location.state?.editTripId) {
      const tripId = location.state.editTripId;
      const savedTrips = localStorage.getItem('myTrips');
      if (savedTrips) {
        try {
          const trips = JSON.parse(savedTrips);
          const tripToEdit = trips.find(t => t.id === tripId);
          if (tripToEdit) {
            // Load the trip into form
            setFormData({
              destination: tripToEdit.destination,
              startDate: dayjs(tripToEdit.startDate),
              endDate: dayjs(tripToEdit.endDate),
              transportation: tripToEdit.currentItinerary?.transportation || 'flight',
              companions: tripToEdit.currentItinerary?.companions || 'solo',
              interests: tripToEdit.currentItinerary?.interests || [],
              notes: tripToEdit.currentItinerary?.notes || ''
            });
            setItinerary(tripToEdit.currentItinerary);
            setCurrentTripId(tripId);
            setItineraryHistory(tripToEdit.versionHistory || []);
            setCurrentStep(0); // Go to Plan Trip step
            message.success('Trip loaded for editing');
            
            // Clear the location state
            navigate(location.pathname, { replace: true, state: {} });
          }
        } catch (error) {
          console.error('Failed to load trip for editing:', error);
          message.error('Failed to load trip');
        }
      }
    }
  }, [location.state, navigate, location.pathname]);

  // Create or update a trip
  const saveTrip = useCallback((itineraryData, isNewTrip = false) => {
    if (!itineraryData) return null;
    
    const tripId = currentTripId || `trip_${Date.now()}`;
    const destination = itineraryData.destination || formData.destination;
    
    // Get the existing trip if it exists
    const existingTrip = allTrips.find(t => t.id === tripId);
    
    // Create version history - save the current itinerary as a version before updating
    let versionHistory = [];
    if (!isNewTrip && existingTrip?.currentItinerary) {
      versionHistory = [
        {
          ...existingTrip.currentItinerary,
          timestamp: existingTrip.updatedAt || new Date().toISOString()
        },
        ...(existingTrip.versionHistory || [])
      ].slice(0, 10); // Keep only the last 10 versions
    }
    
    const trip = {
      id: tripId,
      destination: destination,
      startDate: formData.startDate.format('YYYY-MM-DD'),
      endDate: formData.endDate.format('YYYY-MM-DD'),
      createdAt: existingTrip?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      currentItinerary: itineraryData,
      versionHistory: versionHistory
    };
    
    const updatedTrips = allTrips.filter(t => t.id !== tripId);
    updatedTrips.unshift(trip); // Add to beginning
    
    setAllTrips(updatedTrips);
    setCurrentTripId(tripId);
    localStorage.setItem('myTrips', JSON.stringify(updatedTrips));
    
    // Show success message
    if (isNewTrip) {
      message.success('Trip saved successfully!');
    } else {
      message.success('Trip updated! Previous version saved to history.');
    }
    
    return tripId;
  }, [currentTripId, formData, allTrips]);

  // Load a specific trip
  const loadTrip = useCallback((tripId, viewMode = false, editMode = false) => {
    const trip = allTrips.find(t => t.id === tripId);
    if (!trip) {
      message.error('Trip not found');
      return;
    }
    
    // If in edit mode, navigate to the edit page
    if (editMode) {
      navigate(`/edit-trip/${tripId}`);
      return;
    }
    
    // If in view mode, navigate to the view page
    if (viewMode) {
      navigate(`/trip/${tripId}`);
      return;
    }
    
    // Default: navigate to the view page
    navigate(`/trip/${tripId}`);
  }, [allTrips, navigate]);

  // Delete a trip
  const deleteTrip = useCallback((tripId) => {
    Modal.confirm({
      title: 'Delete Trip?',
      content: 'Are you sure you want to delete this trip and all its versions? This cannot be undone.',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        const updatedTrips = allTrips.filter(t => t.id !== tripId);
        setAllTrips(updatedTrips);
        localStorage.setItem('myTrips', JSON.stringify(updatedTrips));
        
        if (currentTripId === tripId) {
          setCurrentTripId(null);
          setItinerary(null);
          setItineraryHistory([]);
        }
        
        message.success('Trip deleted successfully');
      }
    });
  }, [allTrips, currentTripId]);

  // Auto-save itinerary to version history (now trip-specific)
  const saveItineraryVersion = useCallback((itineraryData, changeDescription = 'Manual save') => {
    if (!itineraryData) return;
    
    const version = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      itinerary: JSON.parse(JSON.stringify(itineraryData)), // Deep clone
      description: changeDescription,
      version: itineraryHistory.length + 1
    };
    
    const newHistory = [...itineraryHistory, version];
    setItineraryHistory(newHistory);
    setCurrentVersion(newHistory.length - 1);
    
    // Update the current trip with new version
    if (currentTripId) {
      const updatedTrips = allTrips.map(trip => {
        if (trip.id === currentTripId) {
          return {
            ...trip,
            currentItinerary: itineraryData,
            versionHistory: newHistory.slice(-20), // Keep last 20 versions
            updatedAt: new Date().toISOString()
          };
        }
        return trip;
      });
      setAllTrips(updatedTrips);
      localStorage.setItem('myTrips', JSON.stringify(updatedTrips));
    }
    
    console.log('Saved version:', version.version, changeDescription);
  }, [itineraryHistory, currentTripId, allTrips]);

  // Load version from history
  const loadVersion = useCallback((versionIndex) => {
    if (versionIndex >= 0 && versionIndex < itineraryHistory.length) {
      const version = itineraryHistory[versionIndex];
      setItinerary(JSON.parse(JSON.stringify(version.itinerary))); // Deep clone
      setCurrentVersion(versionIndex);
      message.success(`Loaded version ${version.version} from ${new Date(version.timestamp).toLocaleString()}`);
    }
  }, [itineraryHistory]);

  // Delete activity from itinerary
  const deleteActivity = useCallback((dayIndex, activityIndex) => {
    if (!itinerary || !itinerary.days) return;
    
    const updatedItinerary = JSON.parse(JSON.stringify(itinerary));
    const activity = updatedItinerary.days[dayIndex].activities[activityIndex];
    
    updatedItinerary.days[dayIndex].activities.splice(activityIndex, 1);
    
    // Recalculate daily budget
    const dailyTotal = updatedItinerary.days[dayIndex].activities.reduce((sum, act) => {
      return sum + (parseInt(act.cost || 0));
    }, 0);
    updatedItinerary.days[dayIndex].dailyBudgetINR = dailyTotal.toString();
    
    setItinerary(updatedItinerary);
    saveItineraryVersion(updatedItinerary, `Deleted activity: ${activity.title}`);
    message.success('Activity deleted successfully');
  }, [itinerary, saveItineraryVersion]);

  // Delete entire day from itinerary
  const deleteDay = useCallback((dayIndex) => {
    if (!itinerary || !itinerary.days) return;
    
    Modal.confirm({
      title: 'Delete Entire Day?',
      content: `Are you sure you want to delete Day ${dayIndex + 1}? This action will remove all activities for this day.`,
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        const updatedItinerary = JSON.parse(JSON.stringify(itinerary));
        const deletedDay = updatedItinerary.days[dayIndex];
        
        updatedItinerary.days.splice(dayIndex, 1);
        
        // Renumber remaining days
        updatedItinerary.days.forEach((day, idx) => {
          day.day = idx + 1;
        });
        
        setItinerary(updatedItinerary);
        saveItineraryVersion(updatedItinerary, `Deleted Day ${deletedDay.day}`);
        message.success('Day deleted successfully');
      }
    });
  }, [itinerary, saveItineraryVersion]);

  // Edit activity
  const editActivity = useCallback((dayIndex, activityIndex) => {
    if (!itinerary || !itinerary.days) return;
    
    setEditingActivity({
      dayIndex,
      activityIndex,
      data: JSON.parse(JSON.stringify(itinerary.days[dayIndex].activities[activityIndex]))
    });
    setIsEditModalVisible(true);
  }, [itinerary]);

  // Save edited activity
  const saveEditedActivity = useCallback((updatedActivity) => {
    if (!editingActivity || !itinerary) return;
    
    const updatedItinerary = JSON.parse(JSON.stringify(itinerary));
    const originalActivity = updatedItinerary.days[editingActivity.dayIndex].activities[editingActivity.activityIndex];
    
    // Merge updated fields with original activity to preserve location and other fields
    updatedItinerary.days[editingActivity.dayIndex].activities[editingActivity.activityIndex] = {
      ...originalActivity,
      ...updatedActivity,
      location: originalActivity.location // Preserve location object
    };
    
    // Recalculate daily budget
    const dailyTotal = updatedItinerary.days[editingActivity.dayIndex].activities.reduce((sum, act) => {
      return sum + (parseInt(act.cost || 0));
    }, 0);
    updatedItinerary.days[editingActivity.dayIndex].dailyBudgetINR = dailyTotal.toString();
    
    setItinerary(updatedItinerary);
    saveItineraryVersion(updatedItinerary, `Edited activity: ${updatedActivity.title}`);
    setIsEditModalVisible(false);
    setEditingActivity(null);
    message.success('Activity updated successfully');
  }, [editingActivity, itinerary, saveItineraryVersion]);

  // AI-powered itinerary modification
  const handleModifyWithAI = async (userRequest) => {
    if (!userRequest.trim() || !itinerary) return;
    
    setIsProcessing(true);
    setModifyMessages(prev => [...prev, { role: 'user', content: userRequest }]);
    
    try {
      const prompt = `You are an AI travel assistant helping to modify an existing itinerary. 

Current Itinerary:
${JSON.stringify(itinerary, null, 2)}

User Request: ${userRequest}

Please provide the COMPLETE modified itinerary in the EXACT same JSON format. Make the requested changes while keeping the rest of the itinerary intact. Ensure all fields are preserved (destination, totalBudgetINR, budgetBreakdown, days array with all activities).

Return ONLY the JSON object, no explanations or markdown.`;

      const response = await axios.post('http://localhost:5000/api/chat/completions', {
        messages: [
          {
            role: 'system',
            content: 'You are a travel itinerary modification assistant. Return ONLY valid JSON with the complete modified itinerary. No explanations, no markdown, just pure JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      console.log('AI Modification Response:', response.data);
      
      let modifiedItinerary;
      if (response.data.content) {
        const cleanedResponse = response.data.content.trim()
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim();
        
        modifiedItinerary = JSON.parse(cleanedResponse);
      } else if (response.data.choices && response.data.choices[0]) {
        const content = response.data.choices[0].message.content.trim()
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim();
        
        modifiedItinerary = JSON.parse(content);
      }

      if (modifiedItinerary && modifiedItinerary.days) {
        setItinerary(modifiedItinerary);
        saveItineraryVersion(modifiedItinerary, `AI Modification: ${userRequest.substring(0, 50)}...`);
        
        setModifyMessages(prev => [...prev, { 
          role: 'assistant', 
          content: `✅ I've successfully modified your itinerary based on your request: "${userRequest}". The changes have been applied and saved to version history.` 
        }]);
        
        message.success('Itinerary modified successfully!');
      } else {
        throw new Error('Invalid itinerary structure received');
      }
      
    } catch (error) {
      console.error('AI Modification Error:', error);
      setModifyMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `❌ Sorry, I couldn't modify the itinerary. Error: ${error.message}. Please try rephrasing your request or use manual editing.` 
      }]);
      message.error('Failed to modify itinerary with AI');
    } finally {
      setIsProcessing(false);
      setModifyInput('');
    }
  };

  // Auto-save when itinerary changes
  useEffect(() => {
    if (itinerary && itinerary.days && itineraryHistory.length > 0) {
      // Auto-save after 2 seconds of no changes
      const timer = setTimeout(() => {
        const lastVersion = itineraryHistory[itineraryHistory.length - 1];
        const currentItineraryStr = JSON.stringify(itinerary);
        const lastVersionStr = JSON.stringify(lastVersion?.itinerary);
        
        if (currentItineraryStr !== lastVersionStr) {
          saveItineraryVersion(itinerary, 'Auto-save');
        }
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [itinerary, itineraryHistory, saveItineraryVersion]);


  // Interest options
  const interestOptions = [
    { label: 'History', value: 'history', icon: '🏛️' },
    { label: 'Art', value: 'art', icon: '🎨' },
    { label: 'Food', value: 'food', icon: '🍽️' },
    { label: 'Nature', value: 'nature', icon: '🌿' },
    { label: 'Adventure', value: 'adventure', icon: '🧗' },
    { label: 'Shopping', value: 'shopping', icon: '🛍️' },
    { label: 'Nightlife', value: 'nightlife', icon: '🌃' },
    { label: 'Relaxation', value: 'relaxation', icon: '🧘' },
    { label: 'Family', value: 'family', icon: '👨‍👩‍👧‍👦' },
    { label: 'Culture', value: 'culture', icon: '🎭' }
  ];
  
  // Transportation options
  const transportationOptions = [
    { label: 'Flight', value: 'flight', icon: '✈️' },
    { label: 'Train', value: 'train', icon: '🚆' },
    { label: 'Bus', value: 'bus', icon: '🚌' },
    { label: 'Car', value: 'car', icon: '🚗' }
  ];
  
  // Companion options
  const companionOptions = [
    { label: 'Solo', value: 'solo', icon: '🧍' },
    { label: 'Couple', value: 'couple', icon: '👫' },
    { label: 'Family', value: 'family', icon: '👨‍👩‍👧' },
    { label: 'Friends', value: 'friends', icon: '👥' }
  ];

  const fetchWeatherData = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching weather for:', formData.destination);
      
      const data = await getWeather(formData.destination);
      console.log('Weather data:', data);
      
      const processedData = {
        location: data.location,
        current: { 
          temp: data.temperature,
          conditions: data.description,
          icon: data.icon || ''
        },
        forecast: data.forecast || []
      };
      
      setWeatherData(processedData);
    } catch (error) {
      console.error('Error fetching weather:', error);
      message.error('Could not fetch weather data');
      
      // Fallback data
      setWeatherData({
        location: formData.destination,
        current: { 
          temp: 25, 
          conditions: 'Partly Cloudy',
          icon: 'partly-cloudy'
        },
        forecast: Array(7).fill().map((_, i) => ({
          day: dayjs().add(i + 1, 'day').format('ddd'),
          temp: Math.round(20 + Math.random() * 10),
          conditions: ['Sunny', 'Cloudy', 'Partly Cloudy', 'Rainy'][Math.floor(Math.random() * 4)]
        }))
      });
    } finally {
      setLoading(false);
    }
  }, [formData.destination]);

  // Fetch location suggestions
  const fetchLocationSuggestions = useCallback(async () => {
    try {
      setLoading(true);
  
      const data = await searchLocations(formData.destination);
      console.log('Location data:', data);
      
      const processedLocations = data.locations.map(location => ({
        id: location.id,
        name: location.name,
        address: location.address,
        category: location.category || 'Attraction',
        position: [location.position.lat, location.position.lng],
        rating: location.rating || 4.0,
        photo: location.photo || 'https://via.placeholder.com/150'
      }));
      
      setLocations(processedLocations);
    } catch (error) {
      console.error('Error fetching locations:', error);
      message.error('Could not fetch location suggestions');
      
      // Fallback data
      setLocations([
        {
          id: 'place1',
          name: 'Popular Attraction 1',
          address: formData.destination,
          category: 'Attraction',
          position: [51.505, -0.09],
          rating: 4.5,
          photo: 'https://via.placeholder.com/150'       }
      ]);
    } finally {
      setLoading(false);
    }
  }, [formData.destination]);

  // Utility function to create a valid JSON itinerary from scratch
  const createDefaultItinerary = () => {
    const days = [];
    const duration = formData.endDate.diff(formData.startDate, 'day') + 1;
    
    // More comprehensive budget calculation based on destination type
    const dest = formData.destination.toLowerCase();
    
    // Categorize destinations for accurate budgeting
    const indianCities = ['mumbai', 'delhi', 'bangalore', 'kolkata', 'chennai', 'hyderabad', 'pune', 'jaipur', 'goa', 'kerala', 'agra', 'varanasi', 'udaipur', 'jodhpur', 'rishikesh', 'manali', 'shimla'];
    const expensiveInternational = ['tokyo', 'new york', 'london', 'paris', 'sydney', 'singapore', 'zurich', 'geneva', 'oslo', 'copenhagen', 'dubai', 'hong kong'];
    const moderateInternational = ['rome', 'barcelona', 'madrid', 'berlin', 'amsterdam', 'prague', 'vienna', 'budapest', 'lisbon', 'athens', 'istanbul'];
    const budgetInternational = ['bangkok', 'bali', 'vietnam', 'cambodia', 'nepal', 'sri lanka', 'philippines', 'malaysia', 'indonesia', 'laos'];
    
    const isIndian = indianCities.some(city => dest.includes(city));
    const isExpensive = expensiveInternational.some(city => dest.includes(city));
    const isModerate = moderateInternational.some(city => dest.includes(city));
    const isBudget = budgetInternational.some(city => dest.includes(city));
    
    // Realistic daily budgets in INR
    let accommodationPerDay, foodPerDay, activityPerDay, transportPerDay;
    
    if (isIndian) {
      // Indian destinations
      const isMajorCity = ['mumbai', 'delhi', 'bangalore'].some(city => dest.includes(city));
      accommodationPerDay = isMajorCity ? 3500 : 2000;
      foodPerDay = isMajorCity ? 1500 : 800;
      activityPerDay = isMajorCity ? 1200 : 600;
      transportPerDay = isMajorCity ? 600 : 300;
    } else if (isExpensive) {
      // Expensive international destinations
      accommodationPerDay = 12000;
      foodPerDay = 4500;
      activityPerDay = 3500;
      transportPerDay = 2000;
    } else if (isModerate) {
      // Moderate international destinations
      accommodationPerDay = 7000;
      foodPerDay = 2500;
      activityPerDay = 2000;
      transportPerDay = 1200;
    } else if (isBudget) {
      // Budget international destinations
      accommodationPerDay = 3000;
      foodPerDay = 1200;
      activityPerDay = 1000;
      transportPerDay = 600;
    } else {
      // Default international
      accommodationPerDay = 8000;
      foodPerDay = 3000;
      activityPerDay = 2500;
      transportPerDay = 1500;
    }
    
    const accommodationCost = accommodationPerDay * duration;
    const foodCost = foodPerDay * duration;
    const activityCost = activityPerDay * duration;
    const transportationCost = transportPerDay * duration;
    const miscCost = Math.round(0.15 * (accommodationCost + foodCost + activityCost + transportationCost));
    
    const totalBudget = accommodationCost + foodCost + activityCost + transportationCost + miscCost;
    
    const dayTitles = [
      "Arrival and Orientation",
      "Historic Landmarks Exploration",
      "Cultural Immersion Day",
      "Local Cuisine and Shopping",
      "Nature and Outdoor Adventure",
      "Art and Museum Tour",
      "Relaxation and Scenic Views"
    ];
    
    for (let i = 0; i < duration; i++) {
      // Clone the date to avoid modifying the original
      const currentDate = formData.startDate.clone().add(i, 'day');
      const formattedDate = currentDate.format('YYYY-MM-DD');
      const dayTitle = dayTitles[i % dayTitles.length];
      
      const activities = [
        {
          time: "09:00",
          title: "Morning Exploration",
          description: `Start your day exploring the highlights of ${formData.destination}. Spend the morning visiting key landmarks and getting oriented with the city layout. The morning hours offer the best lighting for photography and smaller crowds at popular attractions.`,
          duration: "3 hours",
          tips: "Start early to avoid crowds and bring comfortable walking shoes.",
          cost: activityPerDay.toString(),
          costINR: activityPerDay.toString(),
          location: {
            name: "City Center",
            address: `${formData.destination} Main Square`
          }
        },
        {
          time: "12:30",
          title: "Local Cuisine Experience",
          description: `Enjoy authentic ${formData.destination} cuisine at a well-regarded local restaurant. This is a perfect opportunity to try regional specialties and rest after your morning activities. Many restaurants offer lunch specials that are more affordable than dinner menus.`,
          duration: "1.5 hours",
          tips: "Ask for the daily specials and try the local wine or beverage pairings.",
          cost: Math.round(foodPerDay * 0.6).toString(),
          costINR: Math.round(foodPerDay * 0.6).toString(),
          location: {
            name: "Local Cuisine Restaurant",
            address: `${formData.destination} Restaurant District`
          }
        },
        {
          time: "14:00",
          title: "Afternoon Cultural Activity",
          description: `Visit a museum or cultural site that aligns with your interest in ${formData.interests.join(', ')}. This afternoon timing allows you to spend a few hours immersed in the culture and history of the region, enhanced by your morning context of the city.`,
          duration: "3 hours",
          tips: "Many museums offer discounted tickets in the afternoon. Check if they have a guided tour available.",
          cost: Math.round(activityPerDay * 0.7).toString(),
          costINR: Math.round(activityPerDay * 0.7).toString(),
          location: {
            name: "Cultural Attraction",
            address: `${formData.destination} Cultural District`
          }
        },
        {
          time: "19:00",
          title: "Evening Dining and Entertainment",
          description: `Experience the vibrant evening atmosphere of ${formData.destination} with dinner at a recommended restaurant followed by a leisurely stroll or evening entertainment option. The city takes on a different character in the evening with beautiful lighting and a relaxed ambiance.`,
          duration: "2-3 hours",
          tips: "Make reservations in advance, especially during peak tourist season.",
          cost: Math.round(foodPerDay * 0.4 + activityPerDay * 0.3).toString(),
          costINR: Math.round(foodPerDay * 0.4 + activityPerDay * 0.3).toString(),
          location: {
            name: "Evening Venue",
            address: `${formData.destination} Evening District`
          }
        }
      ];
      
      // Calculate actual daily budget from activities + accommodation
      const dailyActivityCost = activities.reduce((sum, act) => sum + parseInt(act.cost || 0), 0);
      const actualDailyBudget = dailyActivityCost + accommodationPerDay;
      
      days.push({
        day: i + 1,
        date: formattedDate,
        title: dayTitle,
        description: `Day ${i+1} focuses on ${dayTitle.toLowerCase()}, giving you a perfect balance of structured activities and free time to explore at your own pace.`,
        dailyBudgetINR: actualDailyBudget.toString(),
        activities
      });
    }
    
    return {
      destination: formData.destination,
      totalBudgetINR: totalBudget.toString(),
      budgetBreakdown: {
        accommodation: accommodationCost.toString(),
        food: foodCost.toString(),
        activities: activityCost.toString(),
        transportation: transportationCost.toString(),
        miscellaneous: miscCost.toString()
      },
      days
    };
  };

  // Generate itinerary
  const generateItinerary = async () => {
    setLoading(true);
    try {
      // Compose prompt for itinerary generation
      const tripDuration = formData.endDate.diff(formData.startDate, 'day') + 1;
      const prompt = `Create a comprehensive ${tripDuration}-day travel itinerary for a trip to ${formData.destination} from ${formData.startDate.format('YYYY-MM-DD')} to ${formData.endDate.format('YYYY-MM-DD')}. 

CRITICAL: You MUST generate ALL ${tripDuration} days in a SINGLE response. Do not truncate or summarize. Include complete details for every single day.

Trip Details:
- Destination: ${formData.destination}
- Duration: ${tripDuration} days (${formData.startDate.format('YYYY-MM-DD')} to ${formData.endDate.format('YYYY-MM-DD')})
- Interests: ${formData.interests.join(', ')}
- Traveling with: ${formData.companions}
- Transportation: ${formData.transportation}
- Additional notes: ${formData.notes || 'None'}

For EACH of the ${tripDuration} days, provide 3-4 activities with:
1. Detailed description (2-3 sentences minimum) with context and why it's worth visiting
2. Practical details (duration, timing, entry fees)
3. Insider tips and recommendations
4. Specific location information with name and address
5. Realistic cost in Indian Rupees (INR)

Budget Guidelines (use realistic INR costs):
- Indian destinations: ₹2000-4000/day for accommodation, ₹800-1500/day for food
- Budget international: ₹3000-5000/day for accommodation, ₹1200-2000/day for food
- Moderate international: ₹7000-10000/day for accommodation, ₹2500-3500/day for food
- Expensive international: ₹12000-18000/day for accommodation, ₹4500-6000/day for food

Return the complete ${tripDuration}-day itinerary in this exact JSON format:
{
  "destination": "${formData.destination}",
  "totalBudgetINR": "50000",
  "budgetBreakdown": {
    "accommodation": "20000",
    "food": "15000",
    "activities": "8000",
    "transportation": "5000",
    "miscellaneous": "2000"
  },
  "days": [
    {
      "day": 1,
      "date": "${formData.startDate.format('YYYY-MM-DD')}",
      "dailyBudgetINR": "25000",
      "activities": [
        {
          "time": "09:00",
          "title": "Activity Title",
          "description": "Detailed description of the activity",
          "duration": "2 hours",
          "tips": "Helpful tips for this activity",
          "cost": "1000",
          "location": {
            "name": "Location Name",
            "address": "Full address"
          }
        }
      ]
    }
  ]
}
      IMPORTANT: 
1. Generate ALL ${tripDuration} days - do not stop early or truncate
2. Return ONLY valid JSON with no additional text before or after
3. Do not include markdown code blocks (no \`\`\`json)
4. Ensure all budget figures are realistic for ${formData.destination}
5. Each day must have 3-4 complete activities with all required fields`;
      
      console.log("Sending itinerary request to backend:", prompt);
      
      // Call backend API to get itinerary
      const response = await axios.post('http://localhost:5000/api/chat/completions', {
        messages: [
          {
            role: "system",
            content: `You are an expert travel itinerary generator. CRITICAL REQUIREMENTS:
1. Generate ALL ${tripDuration} days in ONE complete response - never truncate or stop early
2. Return ONLY valid JSON - no explanations, no markdown, no code blocks
3. The JSON must be directly parseable by JSON.parse()
4. Ensure all arrays have proper commas between elements (no trailing commas)
5. All budget values must be realistic numbers in Indian Rupees (INR)
6. Each day must have complete activity details with all required fields
7. Validate your JSON structure before returning - it must be perfect

If you cannot fit all ${tripDuration} days in one response, prioritize completeness over detail, but you MUST include all days.`
          },
          {
            role: "user",
            content: prompt
          }
        ]
      });
      
      console.log("Raw response from backend:", response.data);
      console.log("Response data type:", typeof response.data);
      console.log("Response data keys:", Object.keys(response.data || {}));
      console.log("Response status:", response.status);
      
      // Handle different response formats
      let responseData = response.data;
      if (responseData && typeof responseData === 'object') {
        // If response.data is already the content (direct response)
        if (responseData.content !== undefined) {
          // Standard format: {success: true, content: "..."}
          if (!responseData.success) {
            throw new Error(responseData.error || "Backend returned an error");
          }
        } else if (responseData.destination || responseData.days) {
          // Direct itinerary object
          responseData = { success: true, content: JSON.stringify(responseData) };
        } else {
          // Unknown format, try to stringify it
          console.log("Unknown response format, attempting to stringify:", responseData);
          responseData = { success: true, content: JSON.stringify(responseData) };
        }
      }
      
      if (!responseData || !responseData.content) {
        console.error("Invalid response format:", responseData);
        throw new Error("Invalid response format from the server");
      }
      
      let rawText = responseData.content || '';
      console.log("Raw text from GROQ:", rawText);
      
      // Check if this is a mock response
      if (rawText.includes('Times Square') && rawText.includes('Central Park')) {
        message.info("Using demo itinerary data. To get personalized AI-generated itineraries, please add a valid GROQ API key.");
      }
  
      // Store the raw response for display in case of error
      setRawResponse(rawText);
      
      // Clean up the text and parse JSON
      const parsed = parseItineraryJSON(rawText);
      
      if (parsed) {
        setItinerary(parsed);
        const tripId = saveTrip(parsed, true); // Create new trip
        setCurrentTripId(tripId);
        saveItineraryVersion(parsed, 'Initial itinerary generated');
        console.log("Successfully parsed itinerary:", parsed);
      } else {
        // Create a fallback itinerary from the raw text
        console.log("Creating fallback itinerary from text");
        const fallbackItinerary = createFallbackItinerary(rawText);
        setItinerary(fallbackItinerary);
        const tripId = saveTrip(fallbackItinerary, true); // Create new trip
        setCurrentTripId(tripId);
        saveItineraryVersion(fallbackItinerary, 'Initial itinerary generated (fallback)');
        message.warning("The itinerary couldn't be parsed correctly. A fallback version has been created.");
      }
    } catch (err) {
      console.error("Error generating itinerary:", err);
      console.error("Error details:", {
        message: err.message,
        stack: err.stack,
        response: err.response
      });
      
      let errorMessage = "Could not generate the itinerary. ";
      if (err.response) {
        errorMessage += `Server error: ${err.response.status} - ${err.response.statusText}`;
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += "Unknown error occurred";
      }
      
      message.error(errorMessage);
      
      // Create a default itinerary as last resort
      try {
        const defaultItinerary = createDefaultItinerary();
        console.log("Created default itinerary template:", defaultItinerary);
        setItinerary(defaultItinerary);
        const tripId = saveTrip(defaultItinerary, true); // Create new trip
        setCurrentTripId(tripId);
        saveItineraryVersion(defaultItinerary, 'Default itinerary template');
        setRawResponse(`Error generating itinerary: ${errorMessage}\n\nPlease try again or contact support if the issue persists.`);
      } catch (fallbackError) {
        console.error("Even default itinerary creation failed:", fallbackError);
        setItinerary(null);
        setRawResponse(`Failed to create even a default itinerary. Error: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Robust JSON parsing function
  const parseItineraryJSON = (rawText) => {
    if (!rawText || typeof rawText !== 'string') {
      console.log("parseItineraryJSON: Invalid input", { rawText, type: typeof rawText });
      return null;
    }

    let cleanedText = rawText.trim();
    console.log("parseItineraryJSON: Original text length:", rawText.length);
    
    // Remove markdown code blocks
    cleanedText = cleanedText.replace(/^```(?:json)?\s*/i, '').replace(/```$/gm, '').trim();
    console.log("parseItineraryJSON: After markdown cleanup, length:", cleanedText.length);
    
    // Try direct parsing first
    try {
      const parsed = JSON.parse(cleanedText);
      console.log("parseItineraryJSON: Direct parsing successful");
      if (isValidItinerary(parsed)) {
        console.log("parseItineraryJSON: Valid itinerary structure found");
        return parsed;
      } else {
        console.log("parseItineraryJSON: Parsed but invalid structure:", parsed);
      }
    } catch (error) {
      console.log("parseItineraryJSON: Direct JSON parsing failed:", error.message);
      console.log("parseItineraryJSON: Error position:", error.message.match(/position (\d+)/)?.[1]);
    }
    
    // Try to extract JSON object from text
    try {
      const firstBrace = cleanedText.indexOf('{');
      const lastBrace = cleanedText.lastIndexOf('}');
      
      if (firstBrace !== -1 && lastBrace !== -1) {
        const extractedJson = cleanedText.slice(firstBrace, lastBrace + 1);
        console.log("parseItineraryJSON: Extracted JSON length:", extractedJson.length);
        const parsed = JSON.parse(extractedJson);
        if (isValidItinerary(parsed)) {
          console.log("parseItineraryJSON: Extracted JSON parsing successful");
          return parsed;
        } else {
          console.log("parseItineraryJSON: Extracted but invalid structure:", parsed);
        }
      } else {
        console.log("parseItineraryJSON: No braces found in text");
      }
    } catch (error) {
      console.log("parseItineraryJSON: Extracted JSON parsing failed:", error.message);
    }
    
    // Try to fix common JSON issues
    try {
      const fixedJson = fixCommonJSONIssues(cleanedText);
      console.log("parseItineraryJSON: Fixed JSON length:", fixedJson.length);
      const parsed = JSON.parse(fixedJson);
      if (isValidItinerary(parsed)) {
        console.log("parseItineraryJSON: Fixed JSON parsing successful");
        return parsed;
      } else {
        console.log("parseItineraryJSON: Fixed but invalid structure:", parsed);
      }
    } catch (error) {
      console.log("parseItineraryJSON: Fixed JSON parsing failed:", error.message);
    }
    
    // Try comprehensive JSON fixing as last resort
    try {
      const comprehensiveFixed = comprehensiveJSONFix(cleanedText);
      console.log("parseItineraryJSON: Comprehensive fixed JSON length:", comprehensiveFixed.length);
      const parsed = JSON.parse(comprehensiveFixed);
      if (isValidItinerary(parsed)) {
        console.log("parseItineraryJSON: Comprehensive fixed JSON parsing successful");
        return parsed;
      } else {
        console.log("parseItineraryJSON: Comprehensive fixed but invalid structure:", parsed);
      }
    } catch (error) {
      console.log("parseItineraryJSON: Comprehensive fixed JSON parsing failed:", error.message);
    }
    
    console.log("parseItineraryJSON: All parsing attempts failed");
    return null;
  };

  // Validate itinerary structure
  const isValidItinerary = (data) => {
    return data && 
           typeof data === 'object' && 
           data.destination && 
           Array.isArray(data.days) && 
           data.days.length > 0;
  };

  // Fix common JSON formatting issues
  const fixCommonJSONIssues = (text) => {
    let fixed = text;
    
    // Fix missing commas between object properties
    fixed = fixed.replace(/}(\s*){/g, '},{');
    fixed = fixed.replace(/](\s*)\[/g, '],[');
    
    // Fix missing commas between array elements
    fixed = fixed.replace(/"(\s*)"/g, '","');
    
    // Fix trailing commas
    fixed = fixed.replace(/,(\s*)(}|\])/g, '$1$2');
    
    // Fix missing commas between string array elements
    fixed = fixed.replace(/}(\s*)\{/g, '},{');
    fixed = fixed.replace(/](\s*)\[/g, '],[');
    
    // Handle missing commas between string array elements
    fixed = fixed.replace(/"(\s+)"/g, '","');
    
    return fixed;
  };

  // More comprehensive JSON fixing function
  const comprehensiveJSONFix = (text) => {
    let fixed = text;
    
    // Remove any text before the first {
    const firstBrace = fixed.indexOf('{');
    if (firstBrace > 0) {
      fixed = fixed.substring(firstBrace);
    }
    
    // Remove any text after the last }
    const lastBrace = fixed.lastIndexOf('}');
    if (lastBrace > 0) {
      fixed = fixed.substring(0, lastBrace + 1);
    }
    
    // Fix missing commas between object properties
    fixed = fixed.replace(/}(\s*){/g, '},{');
    fixed = fixed.replace(/](\s*)\[/g, '],[');
    
    // Fix missing commas between array elements
    fixed = fixed.replace(/"(\s*)"/g, '","');
    
    // Fix trailing commas
    fixed = fixed.replace(/,(\s*)(}|\])/g, '$1$2');
    
    // Fix missing quotes around property names
    fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
    
    // Fix single quotes to double quotes
    fixed = fixed.replace(/'/g, '"');
    
    // Fix missing quotes around string values
    fixed = fixed.replace(/:\s*([^",\{\}\[\]\s][^,\{\}\[\]]*[^",\{\}\[\]\s])\s*([,}\]])/g, ':"$1"$2');
    
    // Fix missing commas between properties
    fixed = fixed.replace(/"\s*}\s*"/g, '","');
    fixed = fixed.replace(/"\s*]\s*"/g, '","');
    
    // Fix missing commas between objects in arrays
    fixed = fixed.replace(/}\s*{/g, '},{');
    fixed = fixed.replace(/]\s*\[/g, '],[');
    
    return fixed;
  };

  // Create fallback itinerary from raw text
  const createFallbackItinerary = (rawText) => {
    const fallbackItinerary = {
      destination: formData.destination,
      totalBudgetINR: "Not available",
      budgetBreakdown: {
        accommodation: "Not provided",
        food: "Not provided",
        activities: "Not provided",
        transportation: "Not provided",
        miscellaneous: "Not provided"
      },
      days: []
    };
    
    // Try to extract day information
    const dayMatches = rawText.match(/day\s*\d+/gi) || [];
    const daysCount = Math.min(dayMatches.length, formData.endDate.diff(formData.startDate, 'day') + 1);
    
    if (daysCount === 0) {
      // Create at least one day
      const daysCount = formData.endDate.diff(formData.startDate, 'day') + 1;
      for (let i = 0; i < daysCount; i++) {
        fallbackItinerary.days.push({
          day: i + 1,
          date: formData.startDate.clone().add(i, 'day').format('YYYY-MM-DD'),
          dailyBudgetINR: "Not available",
          activities: [{
            time: "09:00",
            title: "Default Day Plan",
            description: "See raw text for details. This is a fallback itinerary created when structured content couldn't be parsed from the AI response.",
            duration: "Full day",
            tips: "Please try regenerating the itinerary for more detailed suggestions.",
            cost: "Information not available",
            location: { 
              name: "Location information unavailable",
              address: "Address not available" 
            }
          }]
        });
      }
    } else {
      // Create days based on extracted information
      for (let i = 0; i < daysCount; i++) {
        fallbackItinerary.days.push({
          day: i + 1,
          date: formData.startDate.clone().add(i, 'day').format('YYYY-MM-DD'),
          dailyBudgetINR: "Not available",
          activities: [{
            time: "09:00",
            title: `Day ${i + 1} Plan`,
            description: "See raw text for details. This is a fallback itinerary created when structured content couldn't be parsed from the AI response.",
            duration: "Full day",
            tips: "Please try regenerating the itinerary for more detailed suggestions.",
            cost: "Information not available",
            location: { 
              name: "Location information unavailable",
              address: "Address not available" 
            }
          }]
        });
      }
    }
    
    return fallbackItinerary;
  };
  


  // Effect to fetch weather and locations when search is initiated
  useEffect(() => {
    if (searchInitiated && formData.destination) {
      fetchWeatherData();
      fetchLocationSuggestions(); // Re-enabled to provide map data
      setSearchInitiated(false);
    }
  }, [searchInitiated, formData.destination, fetchWeatherData, fetchLocationSuggestions]);

  // Handle form data changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle next step
  const handleNext = () => {
    if (currentStep === 3) {
      generateItinerary();
      setCurrentStep(4);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };
  // Handle previous step
  const handlePrev = () => {
    setCurrentStep(prev => prev - 1);
  };

  // Handle search button click
  const handleSearch = () => {
    if (formData.destination) {
      setSearchInitiated(true);
    }
  };

  // Check if current step is valid
  const isStepValid = () => {
    switch (currentStep) {
      case 0:
        return !!formData.destination;
      case 1:
        return formData.startDate && formData.endDate;
      case 2:
        return !!formData.transportation;
      case 3:
        return formData.interests.length > 0;
      default:
        return true;
    }
  };

  // Chat message handler
  const handleHelpMessage = async (messageOrEvent) => {
    // Check if no message content or if input is empty
    if (!helpInput.trim() && typeof messageOrEvent !== 'string') {
      return;
    }
    
    // Get message content (either from parameter or from input state)
    const messageContent = typeof messageOrEvent === 'string' ? messageOrEvent : helpInput;
    
    const newMessage = { role: 'user', content: messageContent };
    setHelpMessages(prev => [...prev, newMessage]);
    setIsProcessing(true);

    try {
      // Prepare the context for the LLM
      const context = {
        destination: formData.destination,
        startDate: formData.startDate ? formData.startDate.format('YYYY-MM-DD') : null,
        endDate: formData.endDate ? formData.endDate.format('YYYY-MM-DD') : null,
        interests: formData.interests,
        companions: formData.companions,
        transportation: formData.transportation
      };

      console.log("Sending chat request to backend with context:", context);
      
      // Call API directly
      const response = await axios.post(`${GROQ_API_URL}/chat/completions`, {
        messages: [
          {
            role: "system",
            content: `You are a helpful travel assistant for ChaloChalein. 
            The user is planning a trip with the following details:
            - Destination: ${context.destination || 'Not specified'}
            - Travel Dates: ${context.startDate || 'Not specified'} to ${context.endDate || 'Not specified'}
            - Interests: ${context.interests?.join(', ') || 'Not specified'}
            - Traveling with: ${context.companions || 'Not specified'}
            - Transportation: ${context.transportation || 'Not specified'}

            Provide a detailed, personalized response to the user's query. 
            Use the context to make your response more relevant and helpful.
            Be conversational but professional.
            Include specific recommendations and tips when relevant.
            If the user asks about a specific destination, provide detailed information about that place.
            If the user asks about timing or seasons, consider the destination's climate and peak seasons.
            If the user asks about activities, suggest things that match their interests.
            Always be helpful and encouraging.`
          },
          {
            role: "user",
            content: messageContent
          }
        ]
      });

      console.log("Chat response from backend:", response.data);
      
      // Get the response from API
      // The chat/completions endpoint returns {success: true, content: "response text"}
      if (!response.data || !response.data.content) {
        throw new Error("Invalid response format from the server");
      }
      
      const finalResponse = response.data.content;

      // Add a small delay for a more natural feel
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setHelpMessages(prev => [...prev, { role: 'assistant', content: finalResponse }]);
    } catch (error) {
      console.error('Error processing message:', error);
      let errorMessage = 'An unexpected error occurred';
      
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error("Server responded with error:", error.response.data);
        errorMessage = error.response.data?.detail || error.response.data?.error || error.message;
      } else if (error.request) {
        // The request was made but no response was received
        console.error("No response received:", error.request);
        errorMessage = "No response received from the server. Please check if the backend is running.";
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error("Error setting up request:", error.message);
        errorMessage = error.message;
      }
      
      setHelpMessages(prev => [...prev, {
        role: 'assistant',
        content: `I'm having trouble processing your request: ${errorMessage}. Please try again later.`
      }]);
    } finally {
      setIsProcessing(false);
      setHelpInput('');
    }
  };

  // Render destination step
  const renderDestinationStep = () => (
    <div className="step-content">
      <Title level={4}>Where would you like to go?</Title>
      <Paragraph>Enter your destination to start planning your perfect trip.</Paragraph>
      
      <Form layout="vertical">
        <Form.Item 
          label="Destination" 
          required
          validateStatus={formData.destination ? 'success' : 'error'}
          help={!formData.destination && 'Please enter a destination'}
        >
          <Input.Search
            size="large"
            placeholder="e.g., Paris, Tokyo, New York"
            prefix={<EnvironmentOutlined />}
            value={formData.destination}
            onChange={e => handleInputChange('destination', e.target.value)}
            onSearch={handleSearch}
            enterButton="Search"
            loading={loading}
          />
        </Form.Item>
        
        <div className="popular-destinations">
          <Text type="secondary">Popular destinations:</Text>
          <div className="tag-container">
            {['Paris', 'Bali', 'Tokyo', 'New York', 'Rome'].map(city => (
              <Tag
                key={city}
                color="blue"
                style={{ cursor: 'pointer', margin: '4px' }}
                onClick={() => {
                  handleInputChange('destination', city);
                  setSearchInitiated(true);
                }}
              >
                {city}
              </Tag>
            ))}
          </div>
        </div>
      </Form>
    </div>
  );

  // Render dates step
  const renderDatesStep = () => ( 
    <div className="step-content">
      <Title level={4}>When are you planning to visit {formData.destination}?</Title>
      <Paragraph>Select your travel dates to help us create the perfect itinerary.</Paragraph>
      
      <Form layout="vertical">
        <Form.Item 
          label="Travel Dates" 
          required
        >
          <DatePicker.RangePicker
            size="large"
            format="YYYY-MM-DD"
            value={[formData.startDate, formData.endDate]}
            onChange={(dates) => {
              if (dates) {
                handleInputChange('startDate', dates[0]);
                handleInputChange('endDate', dates[1]);
              }
            }}
            style={{ width: '100%' }}
          />
        </Form.Item>
        
        <div className="trip-summary">
          <Card size="small">
            <Text>Trip duration: <strong>{duration} days</strong></Text>
          </Card>
        </div>
      </Form>
    </div>
  );

  // Render transportation step
  const renderTransportationStep = () => (
    <div className="step-content">
      <Title level={4}>How will you be traveling?</Title>
      <Paragraph>Select your preferred mode of transportation.</Paragraph>
      
      <Form layout="vertical">
        <Form.Item label="Transportation">
          <Radio.Group 
            className="travel-mode-group"
            value={formData.transportation}
            onChange={e => handleInputChange('transportation', e.target.value)}
            size="large"
          >
            <Space direction="vertical">
              {transportationOptions.map(option => (
                <Radio.Button value={option.value} key={option.value}>
                  <Space>
                    <span>{option.icon}</span>
                    <span>{option.label}</span>
                  </Space>
                </Radio.Button>
              ))}
            </Space>
          </Radio.Group>
        </Form.Item>
        
        <Form.Item label="Who are you traveling with?">
          <Radio.Group 
            className="companion-group"
            value={formData.companions}
            onChange={e => handleInputChange('companions', e.target.value)}
            size="large"
          >
            <Space direction="vertical">
              {companionOptions.map(option => (
                <Radio.Button value={option.value} key={option.value}>
                  <Space>
                    <span>{option.icon}</span>
                    <span>{option.label}</span>
                  </Space>
                </Radio.Button>
              ))}
            </Space>
          </Radio.Group>
        </Form.Item>
      </Form>
    </div>
  );

  // Render interests step
  const renderInterestsStep = () => (
    <div className="step-content">
      <Title level={4}>What are your interests?</Title>
      <Paragraph>Select activities and experiences you'd like to include in your trip.</Paragraph>
      
      <Form layout="vertical">
        <Form.Item 
          label="Interests" 
          required
          validateStatus={formData.interests.length > 0 ? 'success' : 'error'}
          help={formData.interests.length === 0 && 'Please select at least one interest'}
        >
          <div className="interest-tags">
            {interestOptions.map(option => {
              const isSelected = formData.interests.includes(option.value);
              return (
                <Tag
                  key={option.value}
                  color={isSelected ? 'blue' : 'default'}
                  style={{ 
                    cursor: 'pointer', 
                    margin: '8px', 
                    padding: '8px 12px',
                    fontSize: '16px'
                  }}
                  onClick={() => {
                    const newInterests = isSelected
                      ? formData.interests.filter(i => i !== option.value)
                      : [...formData.interests, option.value];
                    handleInputChange('interests', newInterests);
                  }}
                >
                  <Space>
                    <span>{option.icon}</span>
                    <span>{option.label}</span>
                  </Space>
                </Tag>
              );
            })}
          </div>
        </Form.Item>
        
        <Form.Item label="Additional Notes (Optional)">
          <Input.TextArea
            placeholder="Any specific preferences or requirements for your trip?"
            value={formData.notes}
            onChange={e => handleInputChange('notes', e.target.value)}
            rows={4}
          />
        </Form.Item>
      </Form>
    </div>
  );

  // Render itinerary step
  const renderItineraryStep = () => (
    <div className="step-content">
      <Title level={4}>Your Personalized Itinerary for {formData.destination}</Title>
      <Paragraph>Here's your day-by-day plan based on your preferences.</Paragraph>
      
      {itinerary && itinerary.days && Array.isArray(itinerary.days) ? (
        <div>
            <div className="itinerary-container">
              <Tabs defaultActiveKey="0" tabPosition="left">
                {itinerary.days.map((day, index) => (
                  <TabPane 
                    tab={`Day ${day.day}: ${new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`} 
                    key={index}
                  >
                <Card 
                  title={
                    <div>
                      <Title level={4} style={{ margin: 0 }}>
                        Day {day.day}: {new Date(day.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </Title>
                      {day.title && <Text type="secondary" style={{ fontSize: '16px' }}>{day.title}</Text>}
                    </div>
                  }
                  style={{ marginBottom: '20px' }}
                >
                  {day.description && (
                    <Paragraph style={{ fontSize: '16px', marginBottom: '20px' }}>
                      {day.description}
                    </Paragraph>
                  )}
                  
                  {/* Calculate and display daily budget from activities */}
                  {(() => {
                    let dailyTotal = 0;
                    if (day.activities && Array.isArray(day.activities)) {
                      day.activities.forEach(activity => {
                        if (activity.cost) {
                          const cost = parseInt(activity.cost.toString().replace(/[^0-9]/g, ''));
                          if (!isNaN(cost)) {
                            dailyTotal += cost;
                          }
                        }
                      });
                    }
                    
                    // Show calculated budget if available, otherwise show the provided dailyBudgetINR
                    const budgetToShow = dailyTotal > 0 ? dailyTotal : day.dailyBudgetINR;
                    
                    if (budgetToShow) {
                      return (
                        <Alert
                          message={
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Estimated Daily Budget</span>
                              <span style={{ fontWeight: 'bold' }}>
                                {(() => {
                                  try {
                                    if (dailyTotal > 0) {
                                      // Show calculated budget
                                      return dailyTotal.toLocaleString('en-IN') + ' ₹';
                                    } else {
                                      // Show provided budget
                                      const numStr = day.dailyBudgetINR.toString().replace(/[^0-9]/g, '');
                                      const num = parseInt(numStr);
                                      return isNaN(num) ? day.dailyBudgetINR : num.toLocaleString('en-IN') + ' ₹';
                                    }
                                  } catch (e) {
                                    return budgetToShow;
                                  }
                                })()}
                              </span>
                            </div>
                          }
                          type={dailyTotal > 0 ? "success" : "info"}
                          style={{ marginBottom: '16px' }}
                          description={dailyTotal > 0 ? "Calculated from actual activity costs" : "Estimated budget"}
                        />
                      );
                    }
                    return null;
                  })()}
                  
                  {day.activities.map((activity, actIndex) => (
                    <Card 
                      key={actIndex}
                      type="inner" 
                      style={{ marginBottom: '16px', borderLeft: `4px solid ${getActivityColor(activity.time)}` }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {/* Header with time, title, and action buttons */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ flex: 1 }}>
                            <Title level={5} style={{ margin: 0 }}>
                              {activity.title || activity.description.split('.')[0]}
                            </Title>
                            <Tag color={getActivityColor(activity.time)} style={{ marginTop: '4px' }}>
                              {activity.time}
                              {activity.duration && ` (${activity.duration})`}
                            </Tag>
                          </div>
                          <Space size="small">
                            <Button 
                              type="text" 
                              size="small" 
                              icon={<EditOutlined />}
                              onClick={() => editActivity(index, actIndex)}
                              title="Edit activity"
                            />
                            <Button 
                              type="text" 
                              size="small" 
                              danger
                              icon={<DeleteOutlined />}
                              onClick={() => {
                                Modal.confirm({
                                  title: 'Delete Activity?',
                                  content: `Are you sure you want to delete "${activity.title}"?`,
                                  okText: 'Yes, Delete',
                                  okType: 'danger',
                                  cancelText: 'Cancel',
                                  onOk: () => deleteActivity(index, actIndex)
                                });
                              }}
                              title="Delete activity"
                            />
                          </Space>
                        </div>
                        
                        {/* Location information */}
                        {activity.location && (
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <EnvironmentOutlined style={{ marginRight: '8px', color: '#1890ff' }} />
                            <div>
                              <Text strong>{activity.location.name || 'Location not specified'}</Text>
                              {activity.location.address && (
                                <div><Text type="secondary">{activity.location.address}</Text></div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {/* Activity description */}
                        <Paragraph style={{ margin: '8px 0' }}>
                          {activity.description}
                        </Paragraph>
                        
                        {/* Details row */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '8px' }}>
                          {activity.cost && (
                            <div>
                              <Text type="secondary" strong>Cost:</Text> {activity.cost}
                            </div>
                          )}
                          {activity.costINR && (
                            <div>
                              <Text type="secondary" strong>Cost in INR:</Text>
                              <Text style={{ color: '#1890ff', fontWeight: 'bold' }}> 
                                {(() => {
                                  try {
                                    const numStr = activity.costINR.toString().replace(/[^0-9]/g, '');
                                    const num = parseInt(numStr);
                                    return isNaN(num) ? activity.costINR : num.toLocaleString('en-IN') + ' ₹';
                                  } catch (e) {
                                    return activity.costINR;
                                  }
                                })()}
                              </Text>
                            </div>
                          )}
                          {activity.tips && (
                            <div style={{ flex: '1 0 100%' }}>
                              <Text type="secondary" strong>Tips:</Text> {activity.tips}
                            </div>
                          )}
                        </div>
                        
                        {/* Tags */}
                        <div className="activity-tags" style={{ marginTop: '8px' }}>
                          {getActivityTags(activity.description || '').map(tag => (
                            <Tag color="blue" key={tag}>{tag}</Tag>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </Card>
              </TabPane>
            ))}
          </Tabs>

          {/* Weather Forecast - Below itinerary on left side */}
          <div style={{ marginTop: '24px' }}>
            <WeatherForecast 
              destination={formData.destination}
              startDate={formData.startDate?.format('YYYY-MM-DD')}
              endDate={formData.endDate?.format('YYYY-MM-DD')}
              days={itinerary?.days || []}
              initialDaysToShow={2}
            />
          </div>
          
          {/* Action buttons - Below weather forecast */}
          <div className="itinerary-actions" style={{ marginTop: '24px' }}>
            <Space wrap>
              <Button 
                icon={<RobotOutlined />} 
                onClick={() => setIsModifyChatOpen(true)}
                style={{ backgroundColor: '#722ed1', borderColor: '#722ed1', color: 'white' }}
              >
                Modify with AI
              </Button>
              <Button 
                icon={<HistoryOutlined />} 
                onClick={() => setShowHistory(true)}
                disabled={itineraryHistory.length === 0}
              >
                Version History ({itineraryHistory.length})
              </Button>
              <Button icon={<PlusOutlined />} onClick={() => setIsAddActivityModalOpen(true)} className="add-activity">Add Activity</Button>
              <Button onClick={() => shareItinerary()} className="share-button">Share</Button>
              <Button onClick={() => printItinerary()} className="print-button">Print</Button>
            </Space>
          </div>
            </div>
        </div>
      ) : rawResponse ? (
        <div className="raw-itinerary-json" style={{ whiteSpace: 'pre-wrap', backgroundColor: '#f0f0f0', padding: '16px', borderRadius: '8px', marginTop: '16px' }}>
          <Title level={5}>Raw Itinerary Response (Parsing Failed)</Title>
          <div style={{ marginBottom: '16px' }}>
            <Text type="secondary">
              The response couldn't be parsed as valid JSON. Here's the raw response from the server:
            </Text>
          </div>
          
          {/* Show parsing diagnostics */}
          <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#fff3cd', borderRadius: '4px', border: '1px solid #ffeaa7' }}>
            <Text strong>Parsing Diagnostics:</Text>
            <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
              <li>Response length: {rawResponse.length} characters</li>
              <li>Contains JSON braces: {rawResponse.includes('{') && rawResponse.includes('}') ? 'Yes' : 'No'}</li>
              <li>Contains markdown: {rawResponse.includes('```') ? 'Yes' : 'No'}</li>
              <li>First brace position: {rawResponse.indexOf('{') !== -1 ? rawResponse.indexOf('{') : 'Not found'}</li>
              <li>Last brace position: {rawResponse.lastIndexOf('}') !== -1 ? rawResponse.lastIndexOf('}') : 'Not found'}</li>
            </ul>
          </div>
          
          <Card style={{ maxHeight: '500px', overflow: 'auto' }}>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{rawResponse}</pre>
          </Card>
          
          <div style={{ marginTop: '16px' }}>
            <Space>
              <Button 
                type="primary" 
                onClick={() => generateItinerary()} 
                icon={<RocketOutlined />}
              >
                Try Generating Again
              </Button>
              <Button 
                onClick={() => {
                  // Try to manually fix common issues
                  const fixed = comprehensiveJSONFix(rawResponse);
                  try {
                    const parsed = JSON.parse(fixed);
                    if (isValidItinerary(parsed)) {
                      setItinerary(parsed);
                      setRawResponse(null);
                      message.success('Successfully parsed manually fixed JSON!');
                    } else {
                      message.error('Manual fix failed - invalid structure');
                    }
                  } catch (error) {
                    message.error(`Manual fix failed: ${error.message}`);
                  }
                }}
              >
                Try Manual Fix
              </Button>
            </Space>
          </div>
        </div>
      ) : (
        <div className="loading-container" style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
          <div style={{ marginTop: '16px' }}>
            Generating your personalized itinerary...
          </div>
        </div>
      )}
    </div>
  );

  // Helper function to get time period for badge classes
  const getTimePeriod = (time) => {
    const hour = parseInt(time.split(':')[0]);
    if (hour < 12) return 'morning';
    if (hour < 15) return 'lunch';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  // Helper function to get color based on time of day
  const getActivityColor = (time) => {
    const hour = parseInt(time.split(':')[0]);
    if (hour < 12) return '#1890ff'; // Morning - blue
    if (hour < 15) return '#52c41a'; // Lunch - green
    if (hour < 18) return '#722ed1'; // Afternoon - purple
    return '#fa8c16'; // Evening - orange
  };

  // Helper function to extract activity tags
  const getActivityTags = (description) => {
    const tags = [];
    const lowerDesc = description.toLowerCase();
    
    // Activity type tags
    if (lowerDesc.includes('visit') || lowerDesc.includes('explore') || lowerDesc.includes('tour')) 
      tags.push('Sightseeing');
    if (lowerDesc.includes('lunch') || lowerDesc.includes('dinner') || lowerDesc.includes('breakfast') || lowerDesc.includes('café') || lowerDesc.includes('restaurant')) 
      tags.push('Dining');
    if (lowerDesc.includes('museum') || lowerDesc.includes('gallery') || lowerDesc.includes('exhibition')) 
      tags.push('Museum');
    if (lowerDesc.includes('park') || lowerDesc.includes('garden') || lowerDesc.includes('nature')) 
      tags.push('Outdoors');
    if (lowerDesc.includes('shop') || lowerDesc.includes('market') || lowerDesc.includes('store')) 
      tags.push('Shopping');
    
    // Return at most 2 tags
    return tags.slice(0, 2);
  };

  // Save itinerary to localStorage
  const saveItinerary = () => {
    try {
      localStorage.setItem('savedItinerary', JSON.stringify({
        destination: formData.destination,
        dates: [formData.startDate.format('YYYY-MM-DD'), formData.endDate.format('YYYY-MM-DD')],
        itinerary: itinerary
      }));
      message.success('Itinerary saved successfully!');
    } catch (error) {
      console.error('Error saving itinerary:', error);
      message.error('Could not save itinerary');
    }
  };

  // Add new activity to itinerary
  const handleAddActivity = () => {
    if (!newActivity.title || !newActivity.time) {
      message.error('Please fill in activity title and time');
      return;
    }
    
    const updatedItinerary = { ...itinerary };
    if (!updatedItinerary.days[newActivity.dayIndex]) {
      message.error('Invalid day selected');
      return;
    }
    
    const activityToAdd = {
      time: newActivity.time,
      title: newActivity.title,
      duration: newActivity.duration || '2 hours',
      description: newActivity.description || '',
      location: { name: newActivity.location.name || formData.destination },
      cost: newActivity.cost || 0
    };
    
    updatedItinerary.days[newActivity.dayIndex].activities.push(activityToAdd);
    setItinerary(updatedItinerary);
    saveItineraryVersion(updatedItinerary, `Added activity: ${newActivity.title}`);
    
    // Reset form
    setNewActivity({
      dayIndex: 0,
      title: '',
      time: '',
      duration: '',
      description: '',
      location: { name: '' },
      cost: 0
    });
    setIsAddActivityModalOpen(false);
    message.success('Activity added successfully!');
  };

  // Share itinerary
  const shareItinerary = () => {
    message.info('Sharing functionality will be implemented in a future update');
  };

  // Print itinerary
  const printItinerary = () => {
    window.print();
  };

  // Render budget summary component
  const renderBudgetSummary = () => {
    if (!itinerary) return null;
    
    // Calculate total budget from itinerary activities
    let totalBudget = 0;
    let accommodationCost = 0;
    let foodCost = 0;
    let activitiesCost = 0;
    let transportationCost = 0;
    
    if (itinerary && Array.isArray(itinerary)) {
      itinerary.forEach(day => {
        if (day.activities && Array.isArray(day.activities)) {
          day.activities.forEach(activity => {
            if (activity.cost) {
              const cost = parseInt(activity.cost.toString().replace(/[^0-9]/g, ''));
              if (!isNaN(cost)) {
                totalBudget += cost;
                
                // Categorize costs based on activity type
                const activityType = (activity.title || '').toLowerCase();
                if (activityType.includes('hotel') || activityType.includes('accommodation') || activityType.includes('stay')) {
                  accommodationCost += cost;
                } else if (activityType.includes('lunch') || activityType.includes('dinner') || activityType.includes('breakfast') || activityType.includes('food') || activityType.includes('restaurant')) {
                  foodCost += cost;
                } else if (activityType.includes('flight') || activityType.includes('train') || activityType.includes('bus') || activityType.includes('car') || activityType.includes('transport')) {
                  transportationCost += cost;
                } else {
                  activitiesCost += cost;
                }
              }
            }
          });
        }
      });
    }
    
    // If no costs found in activities, try to use the existing budget structure
    if (totalBudget === 0 && itinerary.totalBudgetINR) {
      const existingBudget = parseInt(itinerary.totalBudgetINR.toString().replace(/[^0-9]/g, ''));
      if (!isNaN(existingBudget)) {
        totalBudget = existingBudget;
      }
    }
    
    // If still no budget, try to calculate from daily budgets
    if (totalBudget === 0 && itinerary.days && Array.isArray(itinerary.days)) {
      itinerary.days.forEach(day => {
        if (day.dailyBudgetINR) {
          const dailyBudget = parseInt(day.dailyBudgetINR.toString().replace(/[^0-9]/g, ''));
          if (!isNaN(dailyBudget)) {
            totalBudget += dailyBudget;
          }
        }
      });
    }
    
    const budgetBreakdown = {
      accommodation: accommodationCost > 0 ? accommodationCost.toString() : "Not provided",
      food: foodCost > 0 ? foodCost.toString() : "Not provided",
      activities: activitiesCost > 0 ? activitiesCost.toString() : "Not provided",
      transportation: transportationCost > 0 ? transportationCost.toString() : "Not provided",
      miscellaneous: "Not provided"
    };
    
    // Format the budget string to show only numbers
    const formatBudget = (budgetStr) => {
      if (!budgetStr) return "Not available";
      
      // Extract the number and format with commas for thousands
      const numericValue = parseInt(budgetStr.toString().replace(/[^0-9]/g, ''));
      if (isNaN(numericValue)) return budgetStr;
      
      return numericValue.toLocaleString('en-IN') + " ₹";
    };
    
    return (
      <Card 
        title={<Title level={4}>Estimated Trip Budget</Title>}
        style={{ marginBottom: '24px' }}
        className="budget-summary-card"
      >
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <Title level={2} style={{ color: '#1890ff', margin: 0 }}>
            {totalBudget > 0 ? formatBudget(totalBudget.toString()) : "Not available"}
          </Title>
          <Text type="secondary">Total estimated cost in Indian Rupees</Text>
        </div>
        
        <Title level={5}>Budget Breakdown</Title>
        <div className="budget-breakdown" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
          <Card size="small" style={{ width: 'calc(50% - 8px)' }}>
            <Statistic 
              title="Accommodation" 
              value={formatBudget(budgetBreakdown.accommodation)} 
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
          <Card size="small" style={{ width: 'calc(50% - 8px)' }}>
            <Statistic 
              title="Food" 
              value={formatBudget(budgetBreakdown.food)} 
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
          <Card size="small" style={{ width: 'calc(50% - 8px)' }}>
            <Statistic 
              title="Activities" 
              value={formatBudget(budgetBreakdown.activities)} 
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
          <Card size="small" style={{ width: 'calc(50% - 8px)' }}>
            <Statistic 
              title="Transportation" 
              value={formatBudget(budgetBreakdown.transportation)} 
              valueStyle={{ fontSize: '18px' }}
            />
          </Card>
        </div>
        
        <Alert
          message="Budget Note"
          description="This budget is calculated from the actual costs in your itinerary. Actual expenses may vary based on your choices, season of travel, and accommodation preferences."
          type="info"
          showIcon
        />
      </Card>
    );
  };

  // Render current step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return renderDestinationStep();
      case 1:
        return renderDatesStep();
      case 2:
        return renderTransportationStep();
      case 3:
        return renderInterestsStep();
      case 4:
        return renderItineraryStep();
      default:
        return null;
    }
  };

  // Render sidebar content
  const renderSidebar = () => (
    <div className="planner-sidebar">
      {weatherData && (
        <div className="weather-card">
          <div className="weather-icon">
            <CloudOutlined style={{ fontSize: '2rem' }} />
          </div>
          <div className="weather-details">
            <div className="weather-location">{weatherData.location}</div>
            <div className="temp">{weatherData.current.temp}°C</div>
            <div className="conditions">{weatherData.current.conditions}</div>
          </div>
        </div>
      )}
      
      <div style={{
        marginBottom: '16px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '12px 20px',
        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.15)',
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        flexWrap: 'wrap'
      }}>
        <div style={{
          fontSize: '18px',
          fontWeight: 700,
          color: 'white',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          minWidth: '140px'
        }}>
          ✈️ Trip Summary
        </div>
        
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>📍</span>
            <div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Destination</div>
              <div style={{ fontSize: '16px', fontWeight: 700 }}>{formData.destination}</div>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>📅</span>
            <div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Dates</div>
              <div style={{ fontSize: '16px', fontWeight: 700 }}>{formData.startDate.format('MMM D')} - {formData.endDate.format('MMM D, YYYY')}</div>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>⏱️</span>
            <div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Duration</div>
              <div style={{ fontSize: '16px', fontWeight: 700 }}>{duration} days</div>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>✈️</span>
            <div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Transport</div>
              <div style={{ fontSize: '16px', fontWeight: 700 }}>{transportationOptions.find(opt => opt.value === formData.transportation)?.label || formData.transportation}</div>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
            <span style={{ fontSize: '20px' }}>👥</span>
            <div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Traveling With</div>
              <div style={{ fontSize: '16px', fontWeight: 700 }}>{companionOptions.find(opt => opt.value === formData.companions)?.label || formData.companions}</div>
            </div>
          </div>
          
          {formData.interests.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
              <span style={{ fontSize: '20px' }}>❤️</span>
              <div>
                <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Interests</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {formData.interests.map(interest => {
                    const interestOption = interestOptions.find(opt => opt.value === interest);
                    return (
                      <span key={interest} style={{ 
                        background: 'rgba(255,255,255,0.2)',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 600
                      }}>
                        {interestOption?.icon} {interestOption?.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Show Map and Budget cards on right side after itinerary generation */}
      {itinerary && itinerary.days && Array.isArray(itinerary.days) && (
        <>
          {/* Map & Recommendations - Right after Trip Summary */}
          <div style={{ marginTop: '24px' }}>
            <TripMap 
              destination={formData.destination}
              activities={itinerary?.days?.flatMap(day => day.activities || []) || []}
              interests={formData.interests}
              duration={duration}
            />
          </div>

          {/* Budget Display */}
          <div style={{ marginTop: '24px' }}>
            <BudgetDisplay 
              itinerary={itinerary}
            />
          </div>
        </>
      )}

      <div className="trip-summary-card" style={{ display: 'none' }}>
        <h2>Trip Summary</h2>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Destination:</div>
          <div className="trip-info-value">{formData.destination}</div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Dates:</div>
          <div className="trip-info-value">
            {formData.startDate.format('MMM D')} - {formData.endDate.format('MMM D, YYYY')}
          </div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Duration:</div>
          <div className="trip-info-value">{duration} days</div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Transportation:</div>
          <div className="trip-info-value">{formData.transportation}</div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Traveling with:</div>
          <div className="trip-info-value">{formData.companions}</div>
        </div>
        
        {formData.interests.length > 0 && (
          <div className="trip-info-item">
            <div className="trip-info-label">Interests:</div>
            <div className="trip-info-value">
              {formData.interests.map(interest => {
                const interestOption = interestOptions.find(opt => opt.value === interest);
                return interestOption?.label;
              }).join(', ')}
            </div>
          </div>
        )}
      </div>

      <div className="trip-summary-card" style={{ display: 'none' }}>
        <h2>Trip Summary</h2>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Destination:</div>
          <div className="trip-info-value">{formData.destination}</div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Dates:</div>
          <div className="trip-info-value">
            {formData.startDate.format('MMM D')} - {formData.endDate.format('MMM D, YYYY')}
          </div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Duration:</div>
          <div className="trip-info-value">{duration} days</div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Transportation:</div>
          <div className="trip-info-value">
            {transportationOptions.find(opt => opt.value === formData.transportation)?.label || formData.transportation}
          </div>
        </div>
        
        <div className="trip-info-item">
          <div className="trip-info-label">Traveling with:</div>
          <div className="trip-info-value">
            {companionOptions.find(opt => opt.value === formData.companions)?.label || formData.companions}
          </div>
        </div>
        
        {formData.interests.length > 0 && (
          <div className="trip-info-item">
            <div className="trip-info-label">Interests:</div>
            <div className="trip-info-value">
              {formData.interests.map(interest => {
                const interestOption = interestOptions.find(opt => opt.value === interest);
                return (
                  <Tag key={interest} style={{ marginBottom: '0.5rem' }}>
                    {interestOption?.icon} {interestOption?.label}
                  </Tag>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Render chat
  const renderChat = () => {
    return (
      <>
        <div 
          className="floating-chat-button" 
          onClick={() => setIsChatOpen(true)}
        >
          <Button type="primary" shape="circle" icon={<CustomerServiceOutlined className="chat-icon" />} />
          <span className="chat-label">Ask me</span>
        </div>

        <Modal
          title={
            <div className="chat-modal-header">
              <div className="chat-modal-title">Travel Assistant</div>
            </div>
          }
          open={isChatOpen}
          onCancel={() => setIsChatOpen(false)}
          footer={null}
          className="chat-modal"
          width={400}
          style={{ top: 20 }}
          styles={{ body: { padding: 0, height: '500px', display: 'flex', flexDirection: 'column' } }}
        >
          <div className="chat-messages">
            {helpMessages.length === 0 ? (
              <div className="welcome-message">
                <div className="welcome-icon">✨</div>
                <div>
                  <p>Hi there! I'm your personal travel assistant.</p>
                  <p>Let me help you plan your trip to {formData.destination || 'your dream destination'}.</p>
                  <p className="welcome-time">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ) : (
              helpMessages.map((msg, index) => (
                <div 
                  key={index} 
                  className={`chat-message ${msg.role === 'user' ? 'user-message' : 'bot-message'}`}
                >
                  {msg.content}
                </div>
              ))
            )}
            
            {isProcessing && (
              <div className="chat-message bot-message">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
          </div>
          
          <div className="chat-input">
            <Input 
              placeholder="Type your message..." 
              value={helpInput} 
              onChange={(e) => setHelpInput(e.target.value)}
              onPressEnter={() => handleHelpMessage()}
              disabled={isProcessing}
            />
            <Button 
              type="primary" 
              onClick={() => handleHelpMessage()}
              disabled={isProcessing || !helpInput.trim()}
              icon={<SendOutlined />}
              className="send-button"
            />
          </div>
        </Modal>
      </>
    );
  };

  return (
    <div className="travel-planner">
      <div className="planner-header">
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          marginBottom: '24px',
          padding: '0 24px'
        }}>
          <Title level={2} style={{ margin: 0 }}>Plan Your Trip to {formData.destination || 'Your Dream Destination'}</Title>
        </div>
        <Steps current={currentStep} style={{ maxWidth: '800px', margin: '24px auto' }}>
          <Step title="Destination" icon={<EnvironmentOutlined />} />
          <Step title="Dates" icon={<CalendarOutlined />} />
          <Step title="Travel" icon={<CarOutlined />} />
          <Step title="Interests" icon={<HeartOutlined />} />
          <Step title="Itinerary" icon={<RocketOutlined />} />
        </Steps>
      </div>

      <div className="travel-planner-layout">
        {/* Main content area */}
        <div className="planner-main">
          <div className="step-card" style={{ borderRadius: '12px', padding: '1.5rem' }}>
            {loading && currentStep !== 4 ? (
              <div className="loading-container" style={{ textAlign: 'center', padding: '40px' }}>
                <Spin size="large" />
                <div style={{ marginTop: '16px', color: '#ffffff' }}>
                  Loading...
                </div>
              </div>
            ) : (
              renderStepContent()
            )}
            
            <div className="step-actions">
              <div className="step-buttons">
                {currentStep > 0 && (
                  <Button 
                    onClick={handlePrev}
                    style={{ marginRight: '8px' }}
                    className="prev-button"
                  >
                    Previous
                  </Button>
                )}
                
                {currentStep < 4 && (
                  <Button 
                    type="primary" 
                    onClick={handleNext}
                    disabled={!isStepValid()}
                    className={`next-button${currentStep === 3 ? ' generate-itinerary-button' : ''}`}
                  >
                    {currentStep === 3 ? 'Generate Itinerary' : 'Next'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Sidebar area */}
        <div className="planner-sidebar">
          {renderSidebar()}
        </div>
      </div>

      {/* Chat */}
      {renderChat()}

      {/* Edit Activity Modal */}
      <Modal
        title="Edit Activity"
        open={isEditModalVisible}
        onCancel={() => {
          setIsEditModalVisible(false);
          setEditingActivity(null);
        }}
        footer={null}
        width={600}
      >
        {editingActivity && (
          <Form
            layout="vertical"
            initialValues={editingActivity.data}
            onFinish={(values) => saveEditedActivity(values)}
          >
            <Form.Item label="Title" name="title" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item label="Time" name="time" rules={[{ required: true }]}>
              <Input placeholder="e.g., 09:00" />
            </Form.Item>
            <Form.Item label="Duration" name="duration">
              <Input placeholder="e.g., 2 hours" />
            </Form.Item>
            <Form.Item label="Description" name="description" rules={[{ required: true }]}>
              <Input.TextArea rows={4} />
            </Form.Item>
            <Form.Item label="Cost (INR)" name="cost">
              <Input placeholder="e.g., 1500" />
            </Form.Item>
            <Form.Item label="Tips" name="tips">
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" icon={<CheckOutlined />}>
                  Save Changes
                </Button>
                <Button onClick={() => setIsEditModalVisible(false)} icon={<CloseOutlined />}>
                  Cancel
                </Button>
              </Space>
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* Version History Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HistoryOutlined />
            <span>Version History</span>
          </div>
        }
        open={showHistory}
        onCancel={() => setShowHistory(false)}
        footer={null}
        width={800}
      >
        <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
          {itineraryHistory.length === 0 ? (
            <Alert
              message="No version history yet"
              description="Changes to your itinerary will be automatically saved here."
              type="info"
            />
          ) : (
            <List
              dataSource={[...itineraryHistory].reverse()}
              renderItem={(version, idx) => {
                const actualIndex = itineraryHistory.length - 1 - idx;
                const isCurrent = actualIndex === currentVersion;
                return (
                  <List.Item
                    style={{
                      backgroundColor: isCurrent ? '#e6f7ff' : 'transparent',
                      padding: '16px',
                      borderRadius: '8px',
                      marginBottom: '8px'
                    }}
                    actions={[
                      <Button
                        size="small"
                        type={isCurrent ? 'primary' : 'default'}
                        onClick={() => loadVersion(actualIndex)}
                        disabled={isCurrent}
                      >
                        {isCurrent ? 'Current' : 'Load'}
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<Avatar icon={<HistoryOutlined />} />}
                      title={
                        <div>
                          <Text strong>Version {version.version}</Text>
                          {isCurrent && <Tag color="blue" style={{ marginLeft: '8px' }}>Current</Tag>}
                        </div>
                      }
                      description={
                        <div>
                          <div>{version.description}</div>
                          <Text type="secondary" style={{ fontSize: '12px' }}>
                            {new Date(version.timestamp).toLocaleString()}
                          </Text>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          )}
        </div>
      </Modal>

      {/* AI Modification Chat Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RobotOutlined style={{ color: '#722ed1' }} />
            <span>Modify Itinerary with AI</span>
          </div>
        }
        open={isModifyChatOpen}
        onCancel={() => setIsModifyChatOpen(false)}
        footer={null}
        width={700}
      >
        <div style={{ display: 'flex', flexDirection: 'column', height: '500px' }}>
          {/* Chat messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '16px' }}>
            {modifyMessages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
                <RobotOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                <Title level={4}>AI Itinerary Assistant</Title>
                <Paragraph>
                  Tell me how you'd like to modify your itinerary. For example:
                </Paragraph>
                <ul style={{ textAlign: 'left', display: 'inline-block' }}>
                  <li>"Replace Day 2 afternoon activity with a museum visit"</li>
                  <li>"Add more food experiences to Day 3"</li>
                  <li>"Make Day 1 more relaxing"</li>
                  <li>"Change all morning activities to start at 10 AM"</li>
                  <li>"Reduce the budget for Day 4"</li>
                </ul>
              </div>
            ) : (
              <List
                dataSource={modifyMessages}
                renderItem={(msg) => (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      marginBottom: '12px'
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '70%',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        backgroundColor: msg.role === 'user' ? '#1890ff' : 'white',
                        color: msg.role === 'user' ? 'white' : 'black',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                )}
              />
            )}
            {isProcessing && (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <Spin tip="AI is modifying your itinerary..." />
              </div>
            )}
          </div>

          {/* Input area */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Input.TextArea
              value={modifyInput}
              onChange={(e) => setModifyInput(e.target.value)}
              placeholder="Describe how you want to modify your itinerary..."
              autoSize={{ minRows: 2, maxRows: 4 }}
              onPressEnter={(e) => {
                if (e.shiftKey) return;
                e.preventDefault();
                handleModifyWithAI(modifyInput);
              }}
              disabled={isProcessing}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={() => handleModifyWithAI(modifyInput)}
              disabled={!modifyInput.trim() || isProcessing}
              style={{ height: 'auto' }}
            >
              Send
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Activity Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlusOutlined style={{ color: '#1890ff' }} />
            <span>Add New Activity</span>
          </div>
        }
        open={isAddActivityModalOpen}
        onCancel={() => setIsAddActivityModalOpen(false)}
        onOk={handleAddActivity}
        okText="Add Activity"
        width={600}
      >
        <Form layout="vertical" style={{ marginTop: '20px' }}>
          <Form.Item label="Select Day" required>
            <Select
              value={newActivity.dayIndex}
              onChange={(value) => setNewActivity({ ...newActivity, dayIndex: value })}
              placeholder="Choose which day to add the activity"
            >
              {itinerary?.days?.map((day, index) => (
                <Select.Option key={index} value={index}>
                  Day {index + 1} - {day.date}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Activity Title" required>
            <Input
              value={newActivity.title}
              onChange={(e) => setNewActivity({ ...newActivity, title: e.target.value })}
              placeholder="e.g., Visit Local Museum"
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Time" required>
                <Input
                  value={newActivity.time}
                  onChange={(e) => setNewActivity({ ...newActivity, time: e.target.value })}
                  placeholder="e.g., 10:00 AM"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Duration">
                <Input
                  value={newActivity.duration}
                  onChange={(e) => setNewActivity({ ...newActivity, duration: e.target.value })}
                  placeholder="e.g., 2 hours"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Location">
            <Input
              value={newActivity.location.name}
              onChange={(e) => setNewActivity({ ...newActivity, location: { name: e.target.value } })}
              placeholder="e.g., City Museum, Downtown"
            />
          </Form.Item>

          <Form.Item label="Description">
            <Input.TextArea
              value={newActivity.description}
              onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
              placeholder="Brief description of the activity"
              rows={3}
            />
          </Form.Item>

          <Form.Item label="Estimated Cost (₹)">
            <Input
              type="number"
              value={newActivity.cost}
              onChange={(e) => setNewActivity({ ...newActivity, cost: parseInt(e.target.value) || 0 })}
              placeholder="e.g., 500"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* My Trips Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FolderOpenOutlined style={{ color: '#52c41a' }} />
            <span>My Trips</span>
          </div>
        }
        open={showMyTrips}
        onCancel={() => setShowMyTrips(false)}
        footer={null}
        width={900}
      >
        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {allTrips.length === 0 ? (
            <Alert
              message="No trips yet"
              description="Start planning your first trip! Once you generate an itinerary, it will be saved here."
              type="info"
              showIcon
            />
          ) : (
            <List
              dataSource={allTrips}
              renderItem={(trip) => (
                <Card
                  key={trip.id}
                  style={{
                    marginBottom: '16px',
                    border: trip.id === currentTripId ? '2px solid #1890ff' : '1px solid #d9d9d9',
                    backgroundColor: trip.id === currentTripId ? '#e6f7ff' : 'white'
                  }}
                  hoverable
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <Title level={4} style={{ margin: '0 0 8px 0' }}>
                        <EnvironmentOutlined style={{ marginRight: '8px', color: '#1890ff' }} />
                        {trip.destination}
                        {trip.id === currentTripId && (
                          <Tag color="blue" style={{ marginLeft: '8px' }}>Current</Tag>
                        )}
                      </Title>
                      
                      <Space direction="vertical" size="small" style={{ width: '100%' }}>
                        <div>
                          <CalendarOutlined style={{ marginRight: '8px', color: '#52c41a' }} />
                          <Text strong>Dates:</Text> {dayjs(trip.startDate).format('MMM D, YYYY')} - {dayjs(trip.endDate).format('MMM D, YYYY')}
                          <Text type="secondary"> ({dayjs(trip.endDate).diff(dayjs(trip.startDate), 'day') + 1} days)</Text>
                        </div>
                        
                        <div>
                          <ClockCircleOutlined style={{ marginRight: '8px', color: '#faad14' }} />
                          <Text strong>Created:</Text> {new Date(trip.createdAt).toLocaleString()}
                        </div>
                        
                        <div>
                          <HistoryOutlined style={{ marginRight: '8px', color: '#722ed1' }} />
                          <Text strong>Versions:</Text> {trip.versionHistory.length} saved versions
                        </div>
                        
                        {trip.updatedAt !== trip.createdAt && (
                          <div>
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              Last updated: {new Date(trip.updatedAt).toLocaleString()}
                            </Text>
                          </div>
                        )}
                      </Space>

                      {/* Version History Preview */}
                      {trip.versionHistory.length > 0 && (
                        <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                          <Text strong style={{ fontSize: '12px', color: '#666' }}>Recent Changes:</Text>
                          <List
                            size="small"
                            dataSource={trip.versionHistory.slice(-3).reverse()}
                            renderItem={(version) => (
                              <List.Item style={{ padding: '4px 0', border: 'none' }}>
                                <Text style={{ fontSize: '12px' }}>
                                  <Tag color="blue" style={{ fontSize: '10px' }}>v{version.version}</Tag>
                                  {version.description}
                                  <Text type="secondary" style={{ marginLeft: '8px', fontSize: '11px' }}>
                                    {new Date(version.timestamp).toLocaleString()}
                                  </Text>
                                </Text>
                              </List.Item>
                            )}
                          />
                        </div>
                      )}
                    </div>

                    <Space direction="vertical" size="small" style={{ minWidth: '200px' }}>
                      <Button
                        type="primary"
                        onClick={() => loadTrip(trip.id, true)}  // Pass true for view mode
                        icon={<EyeOutlined />}
                        block
                      >
                        View Trip
                      </Button>
                      
                      {/* Version Selector for Edit */}
                      {trip.versionHistory && trip.versionHistory.length > 0 && (
                        <Select
                          defaultValue="current"
                          style={{ width: '100%' }}
                          placeholder="Select version to edit"
                          onChange={(value) => {
                            if (value === 'current') {
                              navigate(`/edit-trip/${trip.id}`);
                            } else {
                              // Load specific version for editing
                              const versionIndex = parseInt(value);
                              const version = trip.versionHistory[versionIndex];
                              const tripWithVersion = {
                                ...trip,
                                currentItinerary: version
                              };
                              navigate(`/edit-trip/${trip.id}`, {
                                state: { trip: tripWithVersion, isVersion: true }
                              });
                            }
                          }}
                        >
                          <Select.Option value="current">
                            <Space>
                              <EditOutlined />
                              Edit Current Version
                            </Space>
                          </Select.Option>
                          <Select.OptGroup label="Edit Previous Versions">
                            {trip.versionHistory.map((version, index) => (
                              <Select.Option key={index} value={index.toString()}>
                                <Space>
                                  <HistoryOutlined />
                                  Version {trip.versionHistory.length - index}
                                  <Text type="secondary" style={{ fontSize: '11px' }}>
                                    ({new Date(version.timestamp).toLocaleDateString()})
                                  </Text>
                                </Space>
                              </Select.Option>
                            ))}
                          </Select.OptGroup>
                        </Select>
                      )}
                      
                      {/* Simple Edit Button if no versions */}
                      {(!trip.versionHistory || trip.versionHistory.length === 0) && (
                        <Button
                          type="primary"
                          onClick={() => loadTrip(trip.id, false, true)}
                          icon={<EditOutlined />}
                          block
                        >
                          Edit Trip
                        </Button>
                      )}
                      
                      <Button
                        onClick={() => loadTrip(trip.id, true)}
                        icon={<HistoryOutlined />}
                        block
                      >
                        View All Versions
                      </Button>
                      <Button
                        danger
                        onClick={() => deleteTrip(trip.id)}
                        icon={<DeleteOutlined />}
                        block
                      >
                        Delete
                      </Button>
                    </Space>
                  </div>
                </Card>
              )}
            />
          )}
        </div>
      </Modal>
    </div>
  );
};

export default TravelPlanner;
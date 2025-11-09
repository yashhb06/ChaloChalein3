import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, Typography, Tag, Space, Spin, Empty, Tabs, message } from 'antd';
import { 
  EnvironmentOutlined, 
  HomeOutlined, 
  ShopOutlined, 
  CompassOutlined,
  StarOutlined
} from '@ant-design/icons';
import MapComponent from './MapComponent';
import axios from 'axios';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const TripMap = ({ destination, activities = [], interests = [], duration = 3 }) => {
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState({
    hotels: [],
    restaurants: [],
    places: []
  });
  
  // Track if recommendations have been fetched for this destination
  const fetchedDestinationRef = useRef(null);
  
  // Create stable references for arrays
  const stableInterests = useMemo(() => JSON.stringify(interests), [interests]);
  const stableActivities = useMemo(() => JSON.stringify(activities), [activities]);

  useEffect(() => {
    // Only fetch if destination changed
    if (destination && destination !== fetchedDestinationRef.current) {
      fetchedDestinationRef.current = destination;
      generateRecommendations();
    }
  }, [destination]);

  const generateRecommendations = async () => {
    setLoading(true);
    
    try {
      console.log('Fetching AI recommendations for:', destination);
      
      // Call Gemini API for real recommendations
      const response = await axios.post('http://localhost:5000/api/recommendations', {
        destination: destination,
        interests: interests,
        duration: duration
      });
      
      if (response.data.success && response.data.recommendations) {
        const aiRecommendations = response.data.recommendations;
        
        // Add image emojis to the recommendations
        const processedRecommendations = {
          hotels: (aiRecommendations.hotels || []).map(hotel => ({
            ...hotel,
            image: '🏨',
            amenities: hotel.amenities || []
          })),
          restaurants: (aiRecommendations.restaurants || []).map(restaurant => ({
            ...restaurant,
            image: restaurant.cuisine?.toLowerCase().includes('cafe') ? '☕' : '🍽️',
            specialties: restaurant.specialties || []
          })),
          places: (aiRecommendations.places || []).map(place => ({
            ...place,
            image: place.category?.toLowerCase().includes('museum') ? '🏛️' : 
                   place.category?.toLowerCase().includes('park') ? '🌳' :
                   place.category?.toLowerCase().includes('shop') ? '🛍️' : '📍'
          }))
        };
        
        setRecommendations(processedRecommendations);
        console.log('AI recommendations loaded successfully');
      } else {
        throw new Error('Failed to get recommendations from API');
      }
    } catch (error) {
      console.error('Error fetching AI recommendations:', error);
      message.error('Failed to load recommendations. Please try again.');
      
      // Fallback to activity-based places only
      setRecommendations({
        hotels: [],
        restaurants: [],
        places: activities.length > 0 ? activities.map((activity, index) => ({
          name: activity.title || `Attraction ${index + 1}`,
          rating: 4.0 + (Math.random() * 0.9),
          category: 'Tourist Attraction',
          address: activity.location?.name || `${destination}`,
          description: activity.description || 'Popular tourist destination',
          image: '📍'
        })) : []
      });
    } finally {
      setLoading(false);
    }
  };

  const renderHotelCard = (hotel, index) => (
    <Card
      key={index}
      style={{ 
        marginBottom: 16,
        borderRadius: '12px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        border: '1px solid #f0f0f0',
        transition: 'all 0.3s ease'
      }}
      bodyStyle={{ padding: '20px' }}
      hoverable
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateX(8px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateX(0)';
        e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
      }}
    >
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ fontSize: 48 }}>{hotel.image}</div>
        <div style={{ flex: 1 }}>
          <Title level={5} style={{ margin: 0, marginBottom: 8 }}>
            {hotel.name}
          </Title>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#fadb14', fontSize: '16px' }}>
                {'⭐'.repeat(Math.floor(hotel.rating))}
                {hotel.rating % 1 >= 0.5 ? '⭐' : ''}
              </span>
              <Text strong style={{ color: '#faad14', fontSize: '15px' }}>
                {hotel.rating}
              </Text>
              <Text type="secondary" style={{ fontSize: '13px' }}>
                / 5.0
              </Text>
            </div>
            <div>
              <Text strong>Price: </Text>
              <Text>{hotel.price} per night</Text>
            </div>
            <div>
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              <Text type="secondary">{hotel.address}</Text>
            </div>
            <div>
              <Space wrap>
                {hotel.amenities.map((amenity, i) => (
                  <Tag key={i} color="blue">{amenity}</Tag>
                ))}
              </Space>
            </div>
          </Space>
        </div>
      </div>
    </Card>
  );

  const renderRestaurantCard = (restaurant, index) => (
    <Card
      key={index}
      style={{ marginBottom: 16 }}
      hoverable
    >
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ fontSize: 48 }}>{restaurant.image}</div>
        <div style={{ flex: 1 }}>
          <Title level={5} style={{ margin: 0, marginBottom: 8 }}>
            {restaurant.name}
          </Title>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#fadb14', fontSize: '16px' }}>
                {'⭐'.repeat(Math.floor(restaurant.rating))}
                {restaurant.rating % 1 >= 0.5 ? '⭐' : ''}
              </span>
              <Text strong style={{ color: '#faad14', fontSize: '15px' }}>
                {restaurant.rating}
              </Text>
              <Text type="secondary" style={{ fontSize: '13px' }}>
                / 5.0
              </Text>
            </div>
            <div>
              <Text strong>Cuisine: </Text>
              <Text>{restaurant.cuisine}</Text>
            </div>
            <div>
              <Text strong>Price Range: </Text>
              <Text>{restaurant.price}</Text>
            </div>
            <div>
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              <Text type="secondary">{restaurant.address}</Text>
            </div>
            <div>
              <Space wrap>
                {restaurant.specialties.map((specialty, i) => (
                  <Tag key={i} color="green">{specialty}</Tag>
                ))}
              </Space>
            </div>
          </Space>
        </div>
      </div>
    </Card>
  );

  const renderPlaceCard = (place, index) => (
    <Card
      key={index}
      style={{ marginBottom: 16 }}
      hoverable
    >
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ fontSize: 48 }}>{place.image}</div>
        <div style={{ flex: 1 }}>
          <Title level={5} style={{ margin: 0, marginBottom: 8 }}>
            {place.name}
          </Title>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#fadb14', fontSize: '16px' }}>
                {'⭐'.repeat(Math.floor(place.rating))}
                {place.rating % 1 >= 0.5 ? '⭐' : ''}
              </span>
              <Text strong style={{ color: '#faad14', fontSize: '15px' }}>
                {place.rating.toFixed(1)}
              </Text>
              <Text type="secondary" style={{ fontSize: '13px' }}>
                / 5.0
              </Text>
            </div>
            <div>
              <Tag color="purple">{place.category}</Tag>
            </div>
            <div>
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              <Text type="secondary">{place.address}</Text>
            </div>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {place.description}
            </Paragraph>
          </Space>
        </div>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
          <Title level={4} style={{ marginTop: 16 }}>
            Loading recommendations...
          </Title>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      title={
        <Space>
          <CompassOutlined style={{ fontSize: '20px' }} />
          <span style={{ fontSize: '18px', fontWeight: 600 }}>Recommendations & Map</span>
        </Space>
      }
      style={{
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #e8e8e8',
        background: 'linear-gradient(135deg, #fa8c1615 0%, #f5222d15 100%)'
      }}
      headStyle={{
        borderRadius: '16px 16px 0 0',
        background: 'linear-gradient(135deg, #fa8c16 0%, #f5222d 100%)',
        color: 'white',
        borderBottom: 'none',
        padding: '16px 24px'
      }}
      bodyStyle={{ padding: '24px' }}
    >
      <Tabs defaultActiveKey="hotels">
        <TabPane 
          tab={
            <span>
              <HomeOutlined />
              Hotels ({recommendations.hotels.length})
            </span>
          } 
          key="hotels"
        >
          {recommendations.hotels.map((hotel, index) => renderHotelCard(hotel, index))}
        </TabPane>
        
        <TabPane 
          tab={
            <span>
              <ShopOutlined />
              Restaurants ({recommendations.restaurants.length})
            </span>
          } 
          key="restaurants"
        >
          {recommendations.restaurants.map((restaurant, index) => renderRestaurantCard(restaurant, index))}
        </TabPane>
        
        <TabPane 
          tab={
            <span>
              <EnvironmentOutlined />
              Places ({recommendations.places.length})
            </span>
          } 
          key="places"
        >
          {recommendations.places.map((place, index) => renderPlaceCard(place, index))}
        </TabPane>
      </Tabs>
      
      {/* Interactive Map with All Recommendations */}
      <Card 
        style={{ marginTop: 16 }}
        title={
          <Space>
            <CompassOutlined />
            <span>Interactive Map - {destination}</span>
          </Space>
        }
      >
        <MapComponent
          searchQuery={destination}
          height="500px"
          zoom={12}
          showSearchResults={true}
          itinerary={{
            days: activities.length > 0 ? [{
              day: 1,
              activities: activities.map(activity => ({
                title: activity.title,
                location: activity.location || { name: activity.title, address: destination },
                description: activity.description
              }))
            }] : []
          }}
          hotels={recommendations.hotels}
          restaurants={recommendations.restaurants}
          places={recommendations.places}
        />
        
        {/* Map Legend */}
        <Card style={{ marginTop: 16, backgroundColor: '#f9f9f9' }}>
          <Title level={5} style={{ marginBottom: 12 }}>🗺️ Map Legend</Title>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ 
                width: 24, 
                height: 24, 
                borderRadius: '50%', 
                backgroundColor: '#f5222d',
                border: '3px solid white',
                boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                flexShrink: 0
              }} />
              <Text strong>Main Destination</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ 
                width: 28, 
                height: 28, 
                borderRadius: '50%', 
                backgroundColor: '#1890ff',
                border: '3px solid white',
                boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '12px'
              }}>1</div>
              <Text strong>Itinerary Places (numbered by day)</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ 
                width: 24, 
                height: 24, 
                borderRadius: '50%', 
                backgroundColor: '#52c41a',
                border: '3px solid white',
                boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                flexShrink: 0
              }} />
              <Text strong>Restaurants & Cafes</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ 
                width: 24, 
                height: 24, 
                borderRadius: '50%', 
                backgroundColor: '#722ed1',
                border: '3px solid white',
                boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                flexShrink: 0
              }} />
              <Text strong>Hotels & Accommodations</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ 
                width: 3, 
                height: 24, 
                backgroundColor: '#fa8c16',
                flexShrink: 0
              }} />
              <Text strong>Route Between Activities</Text>
            </div>
          </Space>
        </Card>
      </Card>
    </Card>
  );
};

export default TripMap;

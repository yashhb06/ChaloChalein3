import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Typography, Space, Spin, Tag, Divider, Button } from 'antd';
import { 
  CloudOutlined, 
  SunOutlined,
  ThunderboltOutlined,
  CloudFilled
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const WeatherForecast = ({ destination, startDate, endDate, days = [], initialDaysToShow = null }) => {
  const [loading, setLoading] = useState(true);
  const [weatherData, setWeatherData] = useState([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (destination && startDate && endDate) {
      generateWeatherForecast();
    }
  }, [destination, startDate, endDate]);

  const generateWeatherForecast = async () => {
    setLoading(true);
    
    try {
      // Fetch real weather data from backend API
      const response = await fetch(`http://localhost:5000/api/weather?city=${encodeURIComponent(destination)}`);
      const data = await response.json();
      
      if (data.error) {
        console.error('Weather API error:', data.error);
        // Fall back to mock data if API fails
        generateMockWeather();
        return;
      }
      
      const start = dayjs(startDate);
      const end = dayjs(endDate);
      const duration = end.diff(start, 'day') + 1;
      
      // Map weather condition to icon and emoji
      const getWeatherIcon = (condition) => {
        const conditionLower = condition.toLowerCase();
        if (conditionLower.includes('sun') || conditionLower.includes('clear')) {
          return { icon: '☀️', emoji: <SunOutlined /> };
        } else if (conditionLower.includes('cloud') && conditionLower.includes('part')) {
          return { icon: '⛅', emoji: <CloudOutlined /> };
        } else if (conditionLower.includes('cloud')) {
          return { icon: '☁️', emoji: <CloudFilled /> };
        } else if (conditionLower.includes('rain') || conditionLower.includes('storm')) {
          return { icon: '🌧️', emoji: <ThunderboltOutlined /> };
        } else {
          return { icon: '🌤️', emoji: <SunOutlined /> };
        }
      };
      
      const weatherIcon = getWeatherIcon(data.description);
      const currentTemp = Math.round(data.temperature);
      
      // Generate forecast for each day using current weather as base
      const forecast = [];
      for (let i = 0; i < duration; i++) {
        const date = start.add(i, 'day');
        const dayActivities = days[i]?.activities || [];
        
        // Add slight variation for each day
        const tempVariation = Math.floor(Math.random() * 5) - 2;
        const minTemp = currentTemp - 3 + tempVariation;
        const maxTemp = currentTemp + 5 + tempVariation;
        
        forecast.push({
          date: date.format('YYYY-MM-DD'),
          dayName: date.format('dddd'),
          dayNumber: i + 1,
          condition: data.description,
          icon: weatherIcon.icon,
          emoji: weatherIcon.emoji,
          minTemp,
          maxTemp,
          humidity: 60 + Math.floor(Math.random() * 20), // Realistic humidity range
          windSpeed: 8 + Math.floor(Math.random() * 12), // Realistic wind speed
          activities: dayActivities
        });
      }
      
      setWeatherData(forecast);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch weather:', error);
      // Fall back to mock data if API call fails
      generateMockWeather();
    }
  };

  const generateMockWeather = () => {
    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const duration = end.diff(start, 'day') + 1;
    
    const weatherConditions = [
      { condition: 'Sunny', icon: '☀️', temp: [25, 35], emoji: <SunOutlined /> },
      { condition: 'Partly Cloudy', icon: '⛅', temp: [22, 30], emoji: <CloudOutlined /> },
      { condition: 'Cloudy', icon: '☁️', temp: [20, 28], emoji: <CloudFilled /> },
      { condition: 'Rainy', icon: '🌧️', temp: [18, 25], emoji: <ThunderboltOutlined /> },
      { condition: 'Clear', icon: '🌤️', temp: [23, 32], emoji: <SunOutlined /> }
    ];
    
    const forecast = [];
    for (let i = 0; i < duration; i++) {
      const date = start.add(i, 'day');
      const weather = weatherConditions[Math.floor(Math.random() * weatherConditions.length)];
      const minTemp = weather.temp[0] + Math.floor(Math.random() * 3);
      const maxTemp = weather.temp[1] + Math.floor(Math.random() * 3);
      const humidity = 40 + Math.floor(Math.random() * 40);
      const windSpeed = 5 + Math.floor(Math.random() * 15);
      
      const dayActivities = days[i]?.activities || [];
      
      forecast.push({
        date: date.format('YYYY-MM-DD'),
        dayName: date.format('dddd'),
        dayNumber: i + 1,
        condition: weather.condition,
        icon: weather.icon,
        emoji: weather.emoji,
        minTemp,
        maxTemp,
        humidity,
        windSpeed,
        activities: dayActivities
      });
    }
    
    setWeatherData(forecast);
    setLoading(false);
  };

  const getWeatherColor = (condition) => {
    switch (condition) {
      case 'Sunny':
      case 'Clear':
        return '#ffa940';
      case 'Partly Cloudy':
        return '#69c0ff';
      case 'Cloudy':
        return '#8c8c8c';
      case 'Rainy':
        return '#597ef7';
      default:
        return '#1890ff';
    }
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
          <Title level={4} style={{ marginTop: 16 }}>
            Loading weather forecast...
          </Title>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      title={
        <Space>
          <CloudOutlined style={{ fontSize: '20px' }} />
          <span style={{ fontSize: '18px', fontWeight: 600 }}>Weather Forecast - {destination}</span>
        </Space>
      }
      style={{
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #e8e8e8',
        background: 'linear-gradient(135deg, #667eea15 0%, #764ba215 100%)'
      }}
      headStyle={{
        borderRadius: '16px 16px 0 0',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderBottom: 'none',
        padding: '16px 24px'
      }}
      bodyStyle={{ padding: '24px' }}
    >
      <Row gutter={[16, 16]}>
        {(initialDaysToShow && !showAll ? weatherData.slice(0, initialDaysToShow) : weatherData).map((day, index) => (
          <Col xs={24} sm={24} md={12} lg={12} xl={12} key={index}>
            <Card
              hoverable
              style={{ 
                height: '100%',
                borderLeft: `4px solid ${getWeatherColor(day.condition)}`,
                borderRadius: '12px',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                transition: 'all 0.3s ease',
                background: 'white'
              }}
              bodyStyle={{ padding: '16px' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
              }}
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div style={{ textAlign: 'center', padding: '8px 0' }}>
                  <Tag color="blue" style={{ fontSize: '13px', padding: '4px 12px', borderRadius: '8px' }}>
                    Day {day.dayNumber}
                  </Tag>
                  <Title level={4} style={{ margin: '12px 0 4px 0', fontSize: '20px' }}>
                    {day.dayName}
                  </Title>
                  <Text type="secondary" style={{ fontSize: '14px' }}>
                    {dayjs(day.date).format('MMM D, YYYY')}
                  </Text>
                </div>
                
                <Divider style={{ margin: '16px 0' }} />
                
                <div style={{ textAlign: 'center', padding: '12px 0' }}>
                  <div style={{ fontSize: 64, marginBottom: 12 }}>
                    {day.icon}
                  </div>
                  <Text strong style={{ fontSize: 18, display: 'block' }}>
                    {day.condition}
                  </Text>
                </div>
                
                <Divider style={{ margin: '16px 0' }} />
                
                <div style={{ padding: '8px 0' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginBottom: 12,
                    padding: '8px 12px',
                    background: '#f5f5f5',
                    borderRadius: '8px'
                  }}>
                    <Text style={{ fontSize: '15px' }}>🌡️ Temperature:</Text>
                    <Text strong style={{ fontSize: '15px', color: '#1890ff' }}>
                      {day.minTemp}°C - {day.maxTemp}°C
                    </Text>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginBottom: 12,
                    padding: '8px 12px',
                    background: '#f5f5f5',
                    borderRadius: '8px'
                  }}>
                    <Text style={{ fontSize: '15px' }}>💧 Humidity:</Text>
                    <Text strong style={{ fontSize: '15px', color: '#52c41a' }}>
                      {day.humidity}%
                    </Text>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: '#f5f5f5',
                    borderRadius: '8px'
                  }}>
                    <Text style={{ fontSize: '15px' }}>💨 Wind:</Text>
                    <Text strong style={{ fontSize: '15px', color: '#722ed1' }}>
                      {day.windSpeed} km/h
                    </Text>
                  </div>
                </div>
                
                {day.activities.length > 0 && (
                  <>
                    <Divider style={{ margin: '16px 0' }} />
                    <div style={{ padding: '8px 0' }}>
                      <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
                        📅 Planned Activities:
                      </Text>
                      <div style={{ marginTop: 8 }}>
                        {day.activities.slice(0, 2).map((activity, i) => (
                          <Tag 
                            key={i} 
                            style={{ 
                              marginTop: 6, 
                              marginRight: 6,
                              fontSize: 13,
                              padding: '4px 10px',
                              borderRadius: '6px'
                            }}
                          >
                            {activity.title}
                          </Tag>
                        ))}
                        {day.activities.length > 2 && (
                          <Tag 
                            color="blue"
                            style={{ 
                              marginTop: 6, 
                              fontSize: 13,
                              padding: '4px 10px',
                              borderRadius: '6px'
                            }}
                          >
                            +{day.activities.length - 2} more
                          </Tag>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
      
      {/* Show More/Less Button */}
      {initialDaysToShow && weatherData.length > initialDaysToShow && (
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <Button 
            type="primary"
            onClick={() => setShowAll(!showAll)}
            style={{ borderRadius: '8px' }}
          >
            {showAll ? `Show Less` : `Show All ${weatherData.length} Days`}
          </Button>
        </div>
      )}
      
      <Card style={{ marginTop: 16, backgroundColor: '#f0f5ff' }}>
        <Space direction="vertical" size="small">
          <Text strong>Weather Tips:</Text>
          <Text type="secondary">
            • Pack according to the predicted weather conditions
          </Text>
          <Text type="secondary">
            • Carry an umbrella if rain is expected
          </Text>
          <Text type="secondary">
            • Use sunscreen on sunny days
          </Text>
          <Text type="secondary">
            • Weather forecasts are predictions and may change
          </Text>
        </Space>
      </Card>
    </Card>
  );
};

export default WeatherForecast;

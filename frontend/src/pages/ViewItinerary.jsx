import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  Card, Row, Col, Typography, Button, Divider, Tag, 
  Space, Statistic, Tabs, List, Alert, Spin, Empty, Result,
  Timeline, Badge, Checkbox, Modal, message, Select, Dropdown, Menu, Input
} from 'antd';
import { 
  EnvironmentOutlined, CalendarOutlined, CarOutlined, 
  HeartOutlined, EditOutlined, ArrowLeftOutlined,
  ClockCircleOutlined, DollarOutlined, TeamOutlined,
  HomeOutlined, FrownOutlined, LoadingOutlined,
  CheckCircleOutlined, FireOutlined, ShoppingOutlined,
  BankOutlined, CompassOutlined, RestOutlined, HistoryOutlined,
  EyeOutlined, RollbackOutlined, DownOutlined, CloudOutlined
} from '@ant-design/icons';
import TripMap from '../components/TripMap';
import WeatherForecast from '../components/WeatherForecast';
import BudgetDisplay from '../components/BudgetDisplay';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;

const ViewItinerary = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [trip, setTrip] = useState(null);
  const [originalTrip, setOriginalTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('itinerary');
  const [selectedVersion, setSelectedVersion] = useState('current');
  const [viewingVersion, setViewingVersion] = useState(null);

  // Debug log to verify new code is loaded
  console.log('ViewItinerary loaded with new tabs - Version 2.0');

  useEffect(() => {
    const loadTrip = () => {
      try {
        console.log('Loading trip with ID:', tripId);
        const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
        
        // Find the trip by ID
        const foundTrip = savedTrips.find(t => t.id === tripId);
        
        if (foundTrip) {
          console.log('Found trip:', foundTrip);
          
          // Check if a specific version was passed via location.state
          if (location.state?.trip && location.state?.isVersion) {
            const versionItinerary = location.state.trip.currentItinerary;
            const versionIndex = location.state.versionIndex;
            
            // Use the base trip data but with the version's itinerary
            const tripWithVersion = {
              ...foundTrip,
              currentItinerary: versionItinerary
            };
            
            setTrip(tripWithVersion);
            setOriginalTrip(foundTrip);
            setSelectedVersion(versionIndex);
            setViewingVersion(versionItinerary);
            message.info(`Viewing Version ${foundTrip.versionHistory.length - versionIndex}`);
          } else {
            // Load current version
            setTrip(foundTrip);
            setOriginalTrip(foundTrip);
          }
        } else {
          console.error('Trip not found in saved trips');
          // Try case-insensitive search as a fallback
          const caseInsensitiveTrip = savedTrips.find(
            t => t.id.toLowerCase() === tripId.toLowerCase()
          );
          
          if (caseInsensitiveTrip) {
            console.log('Found trip with case-insensitive match:', caseInsensitiveTrip);
            window.history.replaceState({}, '', `/trip/${caseInsensitiveTrip.id}`);
            setTrip(caseInsensitiveTrip);
            setOriginalTrip(caseInsensitiveTrip);
          } else {
            console.error('No matching trip found with ID:', tripId);
            setTrip(null);
          }
        }
      } catch (error) {
        console.error('Error loading trip:', error);
        setTrip(null);
      } finally {
        setLoading(false);
      }
    };

    if (tripId) {
      // Reset loading state when tripId changes
      setLoading(true);
      setTrip(null);
      
      // Add a small delay to ensure the component updates properly
      const timer = setTimeout(() => {
        loadTrip();
      }, 100);
      
      return () => clearTimeout(timer);
    } else {
      setLoading(false);
      setTrip(null);
    }
  }, [tripId, location.state]);

  // Render loading state
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '80vh',
        textAlign: 'center',
        padding: '20px'
      }}>
        <Spin 
          indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} 
          size="large" 
        />
        <Title level={4} style={{ marginTop: 20 }}>Loading your trip...</Title>
        <Text type="secondary">Just a moment while we fetch your itinerary</Text>
      </div>
    );
  }

  // Render trip not found state
  if (!trip) {
    return (
      <div style={{ 
        padding: '40px 24px',
        maxWidth: '800px',
        margin: '0 auto',
        textAlign: 'center'
      }}>
        <Result
          icon={<FrownOutlined style={{ color: '#ffa940' }} />}
          title="Trip Not Found"
          subTitle={
            <>
              <p>We couldn't find the trip you're looking for.</p>
              <p>It may have been deleted or the link might be incorrect.</p>
            </>
          }
          extra={[
            <Button 
              type="primary" 
              key="home" 
              icon={<HomeOutlined />} 
              onClick={() => navigate('/')}
              style={{ marginRight: '8px' }}
            >
              Go Home
            </Button>,
            <Button 
              key="back" 
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(-1)}
            >
              Go Back
            </Button>
          ]}
        />
      </div>
    );
  }

  // Extract trip data
  const { destination, startDate, endDate, currentItinerary } = trip;
  const duration = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
  
  // Format date
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Calculate total budget from itinerary
  const calculateTotalBudget = () => {
    if (currentItinerary?.budget?.totalBudgetINR) {
      return currentItinerary.budget.totalBudgetINR;
    }
    
    // Calculate from daily budgets
    if (currentItinerary?.days) {
      const total = currentItinerary.days.reduce((sum, day) => {
        const dailyBudget = parseFloat(day.dailyBudgetINR) || 0;
        return sum + dailyBudget;
      }, 0);
      
      if (total > 0) return total;
    }
    
    // Calculate from activity costs
    if (currentItinerary?.days) {
      const total = currentItinerary.days.reduce((sum, day) => {
        const dayTotal = (day.activities || []).reduce((daySum, activity) => {
          return daySum + (parseFloat(activity.cost) || 0);
        }, 0);
        return sum + dayTotal;
      }, 0);
      
      if (total > 0) return total;
    }
    
    return null;
  };

  const totalBudget = calculateTotalBudget();

  // Handle edit button click
  const handleEdit = () => {
    navigate(`/edit-trip/${tripId}`);
  };

  // Handle back button click
  const handleBack = () => {
    navigate(-1);
  };

  // Handle version selection
  const handleViewVersion = (versionIndex) => {
    if (versionIndex === 'current') {
      setTrip(originalTrip);
      setSelectedVersion('current');
      setViewingVersion(null);
      message.success('Viewing current version');
    } else {
      const version = originalTrip?.versionHistory?.[versionIndex];
      if (version) {
        setTrip({
          ...originalTrip,
          currentItinerary: version
        });
        setSelectedVersion(versionIndex);
        setViewingVersion(version);
        message.success(`Viewing version from ${new Date(version.timestamp).toLocaleString()}`);
      }
    }
    setActiveTab('itinerary');
  };

  // Handle restore version
  const handleRestoreVersion = (versionIndex) => {
    Modal.confirm({
      title: 'Restore Version',
      content: 'Are you sure you want to restore this version? This will create a new version with this content.',
      okText: 'Yes, Restore',
      cancelText: 'Cancel',
      onOk: () => {
        const version = originalTrip?.versionHistory?.[versionIndex];
        if (version) {
          // Create a new version with the restored content
          const updatedTrip = {
            ...originalTrip,
            currentItinerary: version,
            updatedAt: new Date().toISOString(),
            versionHistory: [
              {
                ...originalTrip.currentItinerary,
                timestamp: originalTrip.updatedAt || new Date().toISOString()
              },
              ...(originalTrip.versionHistory || [])
            ].slice(0, 10) // Keep only last 10 versions
          };

          // Save to localStorage
          const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
          const updatedTrips = savedTrips.map(t => 
            t.id === tripId ? updatedTrip : t
          );
          localStorage.setItem('myTrips', JSON.stringify(updatedTrips));

          // Update state
          setTrip(updatedTrip);
          setOriginalTrip(updatedTrip);
          setSelectedVersion('current');
          setViewingVersion(null);
          message.success('Version restored successfully!');
        }
      }
    });
  };

  // Generate AI budget and packing list
  const generateAIContent = (type) => {
    const { destination, startDate, endDate, currentItinerary } = trip;
    const duration = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
    
    if (type === 'budget') {
      // Generate realistic budget based on destination and duration
      const baseDaily = 5000; // Base daily budget in INR
      const accommodation = duration * 3000;
      const food = duration * 2000;
      const activities = duration * 2500;
      const transportation = 5000 + (duration * 1000);
      const miscellaneous = duration * 500;
      const total = accommodation + food + activities + transportation + miscellaneous;

      return {
        accommodation,
        food,
        activities,
        transportation,
        miscellaneous,
        totalBudgetINR: total
      };
    } else if (type === 'packing') {
      // Generate packing list based on destination and duration
      return {
        essentials: [
          'Passport/ID and copies',
          'Travel insurance documents',
          'Credit cards and local currency',
          'Universal power adapter',
          'Phone and charger',
          'Medications and first aid kit',
          'Travel itinerary and confirmations'
        ],
        clothing: [
          'Comfortable walking shoes',
          'Weather-appropriate clothing',
          'Light jacket or sweater',
          'Hat and sunglasses',
          'Formal outfit (if needed)',
          `${duration} sets of casual wear`
        ],
        toiletries: [
          'Toothbrush and toothpaste',
          'Shampoo and soap',
          'Sunscreen',
          'Personal hygiene items',
          'Travel-size toiletries'
        ],
        electronics: [
          'Camera',
          'Power bank',
          'Headphones',
          'Laptop/tablet (if needed)'
        ]
      };
    }
  };

  // Handle generate budget
  const handleGenerateBudget = () => {
    const budget = generateAIContent('budget');
    const updatedTrip = {
      ...originalTrip,
      currentItinerary: {
        ...originalTrip.currentItinerary,
        budget
      },
      updatedAt: new Date().toISOString()
    };

    // Save to localStorage
    const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
    const updatedTrips = savedTrips.map(t => 
      t.id === tripId ? updatedTrip : t
    );
    localStorage.setItem('myTrips', JSON.stringify(updatedTrips));

    // Update state
    setTrip(updatedTrip);
    setOriginalTrip(updatedTrip);
    message.success('Budget generated successfully!');
  };

  // Handle generate packing list
  const handleGeneratePackingList = () => {
    const packingList = generateAIContent('packing');
    const updatedTrip = {
      ...originalTrip,
      currentItinerary: {
        ...originalTrip.currentItinerary,
        packingList
      },
      updatedAt: new Date().toISOString()
    };

    // Save to localStorage
    const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
    const updatedTrips = savedTrips.map(t => 
      t.id === tripId ? updatedTrip : t
    );
    localStorage.setItem('myTrips', JSON.stringify(updatedTrips));

    // Update state
    setTrip(updatedTrip);
    setOriginalTrip(updatedTrip);
    message.success('Packing list generated successfully!');
  };

  // Render version history tab
  const renderVersionHistory = () => {
    const versionHistory = originalTrip?.versionHistory || [];
    
    if (versionHistory.length === 0) {
      return (
        <Empty 
          description="No version history available"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Text type="secondary">
            Version history will be created automatically when you edit your trip.
          </Text>
        </Empty>
      );
    }

    return (
      <div>
        <Alert
          message="Version History"
          description="View and restore previous versions of your itinerary. Each edit creates a new version."
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
        />
        
        <Timeline mode="left">
          {/* Current Version */}
          <Timeline.Item
            color="green"
            dot={<CheckCircleOutlined style={{ fontSize: '16px' }} />}
          >
            <Card
              size="small"
              style={{
                backgroundColor: selectedVersion === 'current' ? '#f6ffed' : 'white',
                border: selectedVersion === 'current' ? '1px solid #b7eb8f' : '1px solid #f0f0f0'
              }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Badge status="success" />
                    <Text strong>Current Version</Text>
                    {selectedVersion === 'current' && <Tag color="green">Viewing</Tag>}
                  </Space>
                  <Text type="secondary">
                    {new Date(originalTrip.updatedAt || originalTrip.createdAt).toLocaleString()}
                  </Text>
                </div>
                <Text type="secondary">
                  {originalTrip.currentItinerary?.days?.length || 0} days planned
                </Text>
                <Space>
                  <Button
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() => handleViewVersion('current')}
                    type={selectedVersion === 'current' ? 'primary' : 'default'}
                  >
                    View
                  </Button>
                </Space>
              </Space>
            </Card>
          </Timeline.Item>

          {/* Previous Versions */}
          {versionHistory.map((version, index) => (
            <Timeline.Item
              key={index}
              color="blue"
              dot={<HistoryOutlined style={{ fontSize: '16px' }} />}
            >
              <Card
                size="small"
                style={{
                  backgroundColor: selectedVersion === index ? '#e6f7ff' : 'white',
                  border: selectedVersion === index ? '1px solid #91d5ff' : '1px solid #f0f0f0'
                }}
              >
                <Space direction="vertical" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Space>
                      <Badge status="default" />
                      <Text strong>Version {versionHistory.length - index}</Text>
                      {selectedVersion === index && <Tag color="blue">Viewing</Tag>}
                    </Space>
                    <Text type="secondary">
                      {new Date(version.timestamp).toLocaleString()}
                    </Text>
                  </div>
                  <Text type="secondary">
                    {version.days?.length || 0} days planned
                  </Text>
                  <Space>
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => handleViewVersion(index)}
                      type={selectedVersion === index ? 'primary' : 'default'}
                    >
                      View
                    </Button>
                    <Button
                      size="small"
                      icon={<RollbackOutlined />}
                      onClick={() => handleRestoreVersion(index)}
                    >
                      Restore
                    </Button>
                  </Space>
                </Space>
              </Card>
            </Timeline.Item>
          ))}
        </Timeline>
      </div>
    );
  };

  // Render activity item
  const renderActivity = (activity, index) => (
    <div key={index} style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
        <ClockCircleOutlined style={{ marginRight: 8, color: '#1890ff' }} />
        <Text strong>{activity.time}</Text>
        <Text style={{ margin: '0 12px' }}>-</Text>
        <Text strong style={{ flex: 1 }}>{activity.title}</Text>
        {activity.cost > 0 && (
          <Text type="secondary">
            <DollarOutlined /> {activity.cost.toLocaleString()} INR
          </Text>
        )}
      </div>
      <div style={{ marginLeft: 32 }}>
        <Paragraph style={{ marginBottom: 8 }}>{activity.description}</Paragraph>
        {activity.location && (
          <div style={{ marginBottom: 8 }}>
            <EnvironmentOutlined style={{ marginRight: 8 }} />
            <a 
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.location.name + ' ' + trip?.destination)}`}
              target="_blank" 
              rel="noopener noreferrer"
            >
              {activity.location.name}
            </a>
          </div>
        )}
        {activity.tips && (
          <div style={{ marginBottom: 8 }}>
            <Text type="secondary" style={{ fontStyle: 'italic' }}>
              💡 {activity.tips}
            </Text>
          </div>
        )}
      </div>
      <Divider style={{ margin: '12px 0' }} />
    </div>
  );

  // Render day itinerary
  const renderDayItinerary = (day, index) => {
    return (
      <Card 
        key={index} 
        title={<span style={{ fontSize: '18px', fontWeight: 600 }}>{`Day ${index + 1}: ${day.title || `Exploring ${destination}`}`}</span>}
        style={{ 
          marginBottom: 24,
          borderRadius: '12px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
          border: '1px solid #f0f0f0',
          transition: 'all 0.3s ease'
        }}
        headStyle={{ 
          borderBottom: '1px solid #f0f0f0',
          background: 'linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%)',
          borderRadius: '12px 12px 0 0'
        }}
        bodyStyle={{ padding: '20px' }}
        hoverable
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
        }}
      >
        {day.description && <Paragraph style={{ marginBottom: 16 }}>{day.description}</Paragraph>}
        
        <Tabs defaultActiveKey="activities">
          <TabPane tab="Activities" key="activities">
            {day.activities && day.activities.length > 0 ? (
              day.activities.map((activity, i) => renderActivity(activity, i))
            ) : (
              <Text type="secondary">No activities planned for this day.</Text>
            )}
          </TabPane>
          <TabPane tab="Restaurants" key="restaurants">
            {day.activities && day.activities.filter(a => a.type === 'restaurant' || a.title?.toLowerCase().includes('lunch') || a.title?.toLowerCase().includes('dinner') || a.title?.toLowerCase().includes('breakfast')).length > 0 ? (
              day.activities.filter(a => a.type === 'restaurant' || a.title?.toLowerCase().includes('lunch') || a.title?.toLowerCase().includes('dinner') || a.title?.toLowerCase().includes('breakfast')).map((activity, i) => renderActivity(activity, i))
            ) : (
              <Empty 
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No restaurants planned for this day"
              />
            )}
          </TabPane>
          <TabPane tab="Notes" key="notes">
            <TextArea 
              rows={4} 
              placeholder="Add your personal notes here..."
              style={{ marginTop: 8 }}
            />
          </TabPane>
        </Tabs>
      </Card>
    );
  };

  // Render budget section
  const renderBudget = () => {
    if (!trip?.currentItinerary?.budget) {
      return (
        <Empty 
          description="No budget information available" 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }

    const { budget } = trip.currentItinerary;
    return (
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Accommodation" 
            value={budget.accommodation || 0} 
            prefix={<HomeOutlined />} 
            suffix="INR"
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Food & Drinks" 
            value={budget.food || 0} 
            prefix={<RestOutlined />} 
            suffix="INR"
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Activities" 
            value={budget.activities || 0} 
            prefix={<CompassOutlined />} 
            suffix="INR"
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Transportation" 
            value={budget.transportation || 0} 
            prefix={<CarOutlined />} 
            suffix="INR"
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Miscellaneous" 
            value={budget.miscellaneous || 0} 
            prefix={<ShoppingOutlined />} 
            suffix="INR"
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Statistic 
            title="Total Budget" 
            value={budget.totalBudgetINR || 0} 
            prefix={<DollarOutlined />} 
            suffix="INR"
            valueStyle={{ color: '#3f8600' }}
          />
        </Col>
      </Row>
    );
  };

  // Render packing list section
  const renderPackingList = () => {
    if (!trip?.currentItinerary?.packingList || trip.currentItinerary.packingList.length === 0) {
      return (
        <Empty 
          description="No packing list available" 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }

    return (
      <List
        dataSource={trip.currentItinerary.packingList}
        renderItem={(item, index) => (
          <List.Item key={index}>
            <List.Item.Meta
              avatar={<CheckCircleOutlined style={{ color: '#52c41a', fontSize: '20px' }} />}
              title={item}
            />
          </List.Item>
        )}
      />
    );
  };

  // Check if trip data is valid
  if (!trip.currentItinerary) {
    return (
      <div style={{ 
        padding: '40px 24px',
        maxWidth: '800px',
        margin: '0 auto',
        textAlign: 'center'
      }}>
        <Result
          status="error"
          title="Invalid Trip Data"
          subTitle="The trip data appears to be corrupted or incomplete."
          extra={[
            <Button 
              type="primary" 
              key="home" 
              onClick={() => navigate('/')}
            >
              Go Home
            </Button>
          ]}
        />
      </div>
    );
  }

  // Main component render
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '20px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        paddingBottom: 16,
        borderBottom: '1px solid #f0f0f0'
      }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          style={{ marginRight: 16 }}
        >
          Back to Trips
        </Button>
        <Space>
          {/* Version Selector Dropdown */}
          {originalTrip?.versionHistory?.length > 0 && (
            <Dropdown
              overlay={
                <Menu
                  selectedKeys={[selectedVersion === 'current' ? 'current' : `version-${selectedVersion}`]}
                  onClick={({ key }) => {
                    if (key === 'current') {
                      handleViewVersion('current');
                    } else {
                      const index = parseInt(key.split('-')[1]);
                      handleViewVersion(index);
                    }
                  }}
                >
                  <Menu.Item key="current" icon={<CheckCircleOutlined />}>
                    <Space>
                      <Text strong>Current Version</Text>
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {new Date(originalTrip.updatedAt || originalTrip.createdAt).toLocaleDateString()}
                      </Text>
                    </Space>
                  </Menu.Item>
                  <Menu.Divider />
                  <Menu.ItemGroup title="Previous Versions">
                    {originalTrip.versionHistory.map((version, index) => (
                      <Menu.Item key={`version-${index}`} icon={<HistoryOutlined />}>
                        <Space>
                          <Text>Version {originalTrip.versionHistory.length - index}</Text>
                          <Text type="secondary" style={{ fontSize: '12px' }}>
                            {new Date(version.timestamp).toLocaleDateString()}
                          </Text>
                        </Space>
                      </Menu.Item>
                    ))}
                  </Menu.ItemGroup>
                </Menu>
              }
              trigger={['click']}
            >
              <Button icon={<HistoryOutlined />}>
                <Space>
                  {selectedVersion === 'current' ? 'Current Version' : `Version ${originalTrip.versionHistory.length - selectedVersion}`}
                  <DownOutlined />
                </Space>
              </Button>
            </Dropdown>
          )}
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={handleEdit}
          >
            Edit Trip
          </Button>
        </Space>
      </div>

      <Card
        title={
          <Space>
            <Title level={2} style={{ margin: 0, color: 'white', fontSize: '24px' }}>
              {destination} Itinerary
            </Title>
            {selectedVersion !== 'current' && (
              <Tag color="orange" icon={<HistoryOutlined />} style={{ borderRadius: '12px' }}>
                Viewing Old Version
              </Tag>
            )}
          </Space>
        }
        style={{ 
          marginTop: '24px',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          border: '1px solid #e8e8e8'
        }}
        headStyle={{
          borderRadius: '16px 16px 0 0',
          background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
          borderBottom: 'none',
          padding: '20px 24px'
        }}
        bodyStyle={{ padding: '24px' }}
      >
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={6}>
            <Statistic
              title="Destination"
              value={destination}
              prefix={<EnvironmentOutlined />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Statistic
              title="Duration"
              value={`${duration} ${duration > 1 ? 'days' : 'day'}`}
              prefix={<CalendarOutlined />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Statistic
              title="Dates"
              value={`${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Statistic
              title="Estimated Budget"
              value={totalBudget ? `₹${totalBudget.toLocaleString('en-IN')}` : 'N/A'}
              prefix={<DollarOutlined />}
              valueStyle={{ color: totalBudget ? '#3f8600' : undefined }}
            />
          </Col>
        </Row>

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab={<span><CompassOutlined /> Itinerary</span>} key="itinerary">
            {currentItinerary?.days?.length > 0 ? (
              currentItinerary.days.map((day, index) => renderDayItinerary(day, index))
            ) : (
              <Alert
                message="No itinerary found"
                description="This trip doesn't have any planned activities yet."
                type="info"
                showIcon
              />
            )}
          </TabPane>
          <TabPane tab={<span><DollarOutlined /> Budget</span>} key="budget">
            <BudgetDisplay 
              itinerary={currentItinerary}
            />
          </TabPane>
          <TabPane tab="Packing List" key="packing">
            {currentItinerary?.packingList ? (
              <Card 
                title="Packing List"
                extra={
                  <Button 
                    type="primary" 
                    icon={<FireOutlined />}
                    onClick={handleGeneratePackingList}
                    size="small"
                  >
                    Regenerate with AI
                  </Button>
                }
              >
                <Row gutter={[16, 16]}>
                  <Col xs={24} md={12}>
                    <Title level={4}>
                      <ShoppingOutlined /> Essentials
                    </Title>
                    <List
                      dataSource={currentItinerary.packingList.essentials || []}
                      renderItem={item => (
                        <List.Item>
                          <Checkbox>{item}</Checkbox>
                        </List.Item>
                      )}
                    />
                  </Col>
                  <Col xs={24} md={12}>
                    <Title level={4}>
                      <ShoppingOutlined /> Clothing
                    </Title>
                    <List
                      dataSource={currentItinerary.packingList.clothing || []}
                      renderItem={item => (
                        <List.Item>
                          <Checkbox>{item}</Checkbox>
                        </List.Item>
                      )}
                    />
                  </Col>
                  <Col xs={24} md={12}>
                    <Title level={4}>
                      <ShoppingOutlined /> Toiletries
                    </Title>
                    <List
                      dataSource={currentItinerary.packingList.toiletries || []}
                      renderItem={item => (
                        <List.Item>
                          <Checkbox>{item}</Checkbox>
                        </List.Item>
                      )}
                    />
                  </Col>
                  <Col xs={24} md={12}>
                    <Title level={4}>
                      <ShoppingOutlined /> Electronics
                    </Title>
                    <List
                      dataSource={currentItinerary.packingList.electronics || []}
                      renderItem={item => (
                        <List.Item>
                          <Checkbox>{item}</Checkbox>
                        </List.Item>
                      )}
                    />
                  </Col>
                </Row>
              </Card>
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span>
                    <Text type="secondary">No packing list available yet.</Text>
                    <br />
                    <Text type="secondary">Generate an AI-powered packing list for your trip.</Text>
                  </span>
                }
              >
                <Button 
                  type="primary" 
                  icon={<FireOutlined />}
                  onClick={handleGeneratePackingList}
                  size="large"
                >
                  Generate Packing List with AI
                </Button>
              </Empty>
            )}
          </TabPane>
          <TabPane tab={<span><CloudOutlined /> Weather</span>} key="weather">
            <WeatherForecast 
              destination={trip?.destination}
              startDate={trip?.startDate}
              endDate={trip?.endDate}
              days={currentItinerary?.days || []}
              initialDaysToShow={currentItinerary?.days?.length || 2}
            />
          </TabPane>
          <TabPane tab={<span><EnvironmentOutlined /> Recommendations</span>} key="recommendations">
            <TripMap 
              destination={trip?.destination}
              activities={currentItinerary?.days?.flatMap(day => day.activities || []) || []}
              interests={currentItinerary?.interests || []}
              duration={duration}
            />
          </TabPane>
          <TabPane 
            tab={
              <span>
                <HistoryOutlined /> Version History
                {originalTrip?.versionHistory?.length > 0 && (
                  <Badge 
                    count={originalTrip.versionHistory.length} 
                    style={{ marginLeft: 8 }}
                  />
                )}
              </span>
            } 
            key="versions"
          >
            {renderVersionHistory()}
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default ViewItinerary;

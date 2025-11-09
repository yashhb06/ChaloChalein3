import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  Card, Row, Col, Typography, Button, Form, Input, TimePicker, 
  Space, message, Spin, Modal, InputNumber, Divider, Tag, Tabs, Select
} from 'antd';
import { 
  ArrowLeftOutlined, SaveOutlined, PlusOutlined, DeleteOutlined,
  ClockCircleOutlined, EnvironmentOutlined, DollarOutlined,
  EditOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import TripMap from '../components/TripMap';
import WeatherForecast from '../components/WeatherForecast';
import BudgetDisplay from '../components/BudgetDisplay';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { TabPane } = Tabs;

const EditItinerary = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm();
  
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editedItinerary, setEditedItinerary] = useState(null);

  useEffect(() => {
    const loadTrip = () => {
      try {
        // Always load the base trip from localStorage first
        const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
        const foundTrip = savedTrips.find(t => t.id === tripId);
        
        if (!foundTrip) {
          message.error('Trip not found');
          navigate('/my-trips');
          return;
        }

        // Check if a specific version was passed via location.state
        if (location.state?.trip && location.state?.isVersion) {
          const versionItinerary = location.state.trip.currentItinerary;
          
          // Use the base trip data but with the version's itinerary
          setTrip(foundTrip);
          setEditedItinerary(JSON.parse(JSON.stringify(versionItinerary)));
          message.info('Editing a previous version. Saving will create a new version.');
        } else {
          // Load current version
          setTrip(foundTrip);
          setEditedItinerary(JSON.parse(JSON.stringify(foundTrip.currentItinerary)));
        }
      } catch (error) {
        console.error('Error loading trip:', error);
        message.error('Failed to load trip');
        navigate('/my-trips');
      } finally {
        setLoading(false);
      }
    };

    if (tripId) {
      loadTrip();
    }
  }, [tripId, navigate, location.state]);

  const handleSave = () => {
    setSaving(true);
    
    try {
      // Get existing trips
      const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
      const existingTrip = savedTrips.find(t => t.id === tripId);
      
      if (!existingTrip) {
        message.error('Trip not found');
        setSaving(false);
        return;
      }

      // Create version history - save current itinerary as a version
      const versionHistory = [
        {
          ...existingTrip.currentItinerary,
          timestamp: existingTrip.updatedAt || new Date().toISOString()
        },
        ...(existingTrip.versionHistory || [])
      ].slice(0, 10); // Keep only last 10 versions

      // Update trip with new itinerary
      const updatedTrip = {
        ...existingTrip,
        currentItinerary: editedItinerary,
        updatedAt: new Date().toISOString(),
        versionHistory: versionHistory
      };

      // Save to localStorage
      const updatedTrips = savedTrips.map(t => 
        t.id === tripId ? updatedTrip : t
      );
      localStorage.setItem('myTrips', JSON.stringify(updatedTrips));

      message.success('Trip updated! Previous version saved to history.');
      
      // Navigate back to view page
      setTimeout(() => {
        navigate(`/trip/${tripId}`);
      }, 500);
      
    } catch (error) {
      console.error('Error saving trip:', error);
      message.error('Failed to save trip');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    Modal.confirm({
      title: 'Discard Changes?',
      content: 'Are you sure you want to discard your changes?',
      okText: 'Yes, Discard',
      cancelText: 'No, Continue Editing',
      onOk: () => {
        navigate('/my-trips');
      }
    });
  };

  const updateActivity = (dayIndex, activityIndex, field, value) => {
    const newItinerary = JSON.parse(JSON.stringify(editedItinerary)); // Deep clone
    if (!newItinerary.days[dayIndex].activities[activityIndex]) {
      newItinerary.days[dayIndex].activities[activityIndex] = {};
    }
    newItinerary.days[dayIndex].activities[activityIndex][field] = value;
    setEditedItinerary(newItinerary);
  };

  const addActivity = (dayIndex) => {
    const newItinerary = JSON.parse(JSON.stringify(editedItinerary)); // Deep clone
    if (!newItinerary.days[dayIndex].activities) {
      newItinerary.days[dayIndex].activities = [];
    }
    newItinerary.days[dayIndex].activities.push({
      time: '09:00',
      title: 'New Activity',
      description: '',
      location: { name: '' },
      cost: 0,
      tips: ''
    });
    setEditedItinerary(newItinerary);
    message.success('Activity added');
  };

  const deleteActivity = (dayIndex, activityIndex) => {
    Modal.confirm({
      title: 'Delete Activity?',
      content: 'Are you sure you want to delete this activity?',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        const newItinerary = { ...editedItinerary };
        newItinerary.days[dayIndex].activities.splice(activityIndex, 1);
        setEditedItinerary(newItinerary);
        message.success('Activity deleted');
      }
    });
  };

  const updateDayTitle = (dayIndex, title) => {
    const newItinerary = JSON.parse(JSON.stringify(editedItinerary));
    newItinerary.days[dayIndex].title = title;
    setEditedItinerary(newItinerary);
  };

  const updateDayDescription = (dayIndex, description) => {
    const newItinerary = JSON.parse(JSON.stringify(editedItinerary));
    newItinerary.days[dayIndex].description = description;
    setEditedItinerary(newItinerary);
  };

  const addDay = () => {
    const newItinerary = JSON.parse(JSON.stringify(editedItinerary));
    const dayNumber = newItinerary.days.length + 1;
    newItinerary.days.push({
      title: `Day ${dayNumber}`,
      description: '',
      activities: []
    });
    setEditedItinerary(newItinerary);
    message.success(`Day ${dayNumber} added`);
  };

  const removeDay = (dayIndex) => {
    if (editedItinerary.days.length <= 1) {
      message.warning('Cannot remove the last day');
      return;
    }
    
    Modal.confirm({
      title: 'Remove Day?',
      content: `Are you sure you want to remove Day ${dayIndex + 1} and all its activities?`,
      okText: 'Yes, Remove',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        const newItinerary = JSON.parse(JSON.stringify(editedItinerary));
        newItinerary.days.splice(dayIndex, 1);
        setEditedItinerary(newItinerary);
        message.success('Day removed');
      }
    });
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '80vh' 
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!trip || !editedItinerary) {
    return null;
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        paddingBottom: 16,
        borderBottom: '2px solid #1890ff'
      }}>
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Title level={2} style={{ margin: 0 }}>
            <EditOutlined /> Edit {trip.destination} Itinerary
          </Title>
        </Space>
        <Space>
          <Button
            type="primary"
            size="large"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={saving}
          >
            Save Changes
          </Button>
        </Space>
      </div>

      {/* Trip Info */}
      <Card style={{ 
        marginBottom: 24, 
        background: 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)',
        borderRadius: '12px',
        border: '2px solid #91d5ff',
        boxShadow: '0 4px 16px rgba(24, 144, 255, 0.1)'
      }}>
        <Row gutter={16}>
          <Col span={8}>
            <Text strong style={{ fontSize: '15px' }}>Destination:</Text> <Text style={{ fontSize: '15px' }}>{trip.destination}</Text>
          </Col>
          <Col span={8}>
            <Text strong style={{ fontSize: '15px' }}>Dates:</Text> <Text style={{ fontSize: '15px' }}>{new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}</Text>
          </Col>
          <Col span={8}>
            <Text strong style={{ fontSize: '15px' }}>Duration:</Text> <Text style={{ fontSize: '15px' }}>{editedItinerary.days?.length || 0} days</Text>
          </Col>
        </Row>
      </Card>

      {/* Days */}
      {editedItinerary.days?.map((day, dayIndex) => (
        <Card
          key={dayIndex}
          title={
            <Space>
              <Tag color="blue" style={{ borderRadius: '8px', padding: '4px 12px', fontSize: '14px' }}>Day {dayIndex + 1}</Tag>
              <Input
                value={day.title}
                onChange={(e) => updateDayTitle(dayIndex, e.target.value)}
                placeholder="Day title"
                style={{ width: 300, fontSize: '16px', fontWeight: 600 }}
                bordered={false}
              />
            </Space>
          }
          style={{ 
            marginBottom: 24,
            borderRadius: '12px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
            border: '2px solid #e6f7ff',
            transition: 'all 0.3s ease'
          }}
          headStyle={{
            background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
            borderRadius: '12px 12px 0 0',
            borderBottom: '2px solid #91d5ff'
          }}
          bodyStyle={{ padding: '24px' }}
          extra={
            <Space>
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => removeDay(dayIndex)}
                size="small"
              >
                Remove Day
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => addActivity(dayIndex)}
                size="small"
              >
                Add Activity
              </Button>
            </Space>
          }
        >
          {/* Day Description */}
          <div style={{ marginBottom: 16 }}>
            <Text strong>Day Description:</Text>
            <TextArea
              value={day.description}
              onChange={(e) => updateDayDescription(dayIndex, e.target.value)}
              placeholder="Describe what this day is about..."
              rows={2}
              style={{ marginTop: 8 }}
            />
          </div>

          <Divider />

          {/* Activities */}
          {day.activities?.map((activity, activityIndex) => (
            <Card
              key={activityIndex}
              size="small"
              style={{ marginBottom: 16, backgroundColor: '#fafafa' }}
              extra={
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => deleteActivity(dayIndex, activityIndex)}
                  size="small"
                >
                  Delete
                </Button>
              }
            >
              <Row gutter={[16, 16]}>
                <Col xs={24} md={6}>
                  <Text strong><ClockCircleOutlined /> Time:</Text>
                  <Input
                    value={activity.time}
                    onChange={(e) => updateActivity(dayIndex, activityIndex, 'time', e.target.value)}
                    placeholder="09:00"
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={6}>
                  <Text strong>Type:</Text>
                  <Select
                    value={activity.type || 'activity'}
                    onChange={(value) => updateActivity(dayIndex, activityIndex, 'type', value)}
                    style={{ width: '100%', marginTop: 4 }}
                  >
                    <Select.Option value="activity">🎯 Activity</Select.Option>
                    <Select.Option value="restaurant">🍽️ Restaurant</Select.Option>
                    <Select.Option value="hotel">🏨 Hotel</Select.Option>
                    <Select.Option value="transport">🚗 Transport</Select.Option>
                  </Select>
                </Col>
                <Col xs={24} md={6}>
                  <Text strong>Activity Title:</Text>
                  <Input
                    value={activity.title}
                    onChange={(e) => updateActivity(dayIndex, activityIndex, 'title', e.target.value)}
                    placeholder="Activity name"
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={6}>
                  <Text strong><DollarOutlined /> Cost (INR):</Text>
                  <InputNumber
                    value={activity.cost}
                    onChange={(value) => updateActivity(dayIndex, activityIndex, 'cost', value)}
                    placeholder="0"
                    style={{ width: '100%', marginTop: 4 }}
                    min={0}
                  />
                </Col>
                <Col xs={24}>
                  <Text strong>Description:</Text>
                  <TextArea
                    value={activity.description}
                    onChange={(e) => updateActivity(dayIndex, activityIndex, 'description', e.target.value)}
                    placeholder="Describe the activity..."
                    rows={2}
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={12}>
                  <Text strong><EnvironmentOutlined /> Location:</Text>
                  <Input
                    value={activity.location?.name}
                    onChange={(e) => updateActivity(dayIndex, activityIndex, 'location', { name: e.target.value })}
                    placeholder="Location name"
                    style={{ marginTop: 4 }}
                  />
                </Col>
                <Col xs={24} md={12}>
                  <Text strong>💡 Tips:</Text>
                  <Input
                    value={activity.tips}
                    onChange={(e) => updateActivity(dayIndex, activityIndex, 'tips', e.target.value)}
                    placeholder="Helpful tips..."
                    style={{ marginTop: 4 }}
                  />
                </Col>
              </Row>
            </Card>
          ))}

          {(!day.activities || day.activities.length === 0) && (
            <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
              No activities yet. Click "Add Activity" to get started.
            </div>
          )}
        </Card>
      ))}

      {/* Add Day Button */}
      <Card style={{ marginBottom: 24, textAlign: 'center', backgroundColor: '#f0f5ff' }}>
        <Button
          type="dashed"
          size="large"
          icon={<PlusOutlined />}
          onClick={addDay}
          block
        >
          Add New Day
        </Button>
      </Card>

      {/* Additional Information Tabs */}
      <Card style={{ marginBottom: 24 }}>
        <Tabs defaultActiveKey="budget">
          <TabPane tab="Budget (Real-time)" key="budget">
            <BudgetDisplay 
              itinerary={editedItinerary}
            />
          </TabPane>
          <TabPane tab="Weather Forecast" key="weather">
            <WeatherForecast 
              destination={trip.destination}
              startDate={trip.startDate}
              endDate={trip.endDate}
              days={editedItinerary?.days || []}
            />
          </TabPane>
          <TabPane tab="Map & Recommendations" key="map">
            <TripMap 
              destination={trip.destination}
              activities={editedItinerary?.days?.flatMap(day => day.activities || []) || []}
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* Save Button at Bottom */}
      <div style={{ 
        position: 'sticky', 
        bottom: 20, 
        textAlign: 'center',
        padding: '16px',
        backgroundColor: 'white',
        boxShadow: '0 -2px 8px rgba(0,0,0,0.1)',
        borderRadius: '8px'
      }}>
        <Space size="large">
          <Button
            size="large"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={saving}
          >
            Save Changes & Create New Version
          </Button>
        </Space>
      </div>
    </div>
  );
};

export default EditItinerary;

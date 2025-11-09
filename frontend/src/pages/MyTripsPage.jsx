import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, Row, Col, Typography, Button, Space, Tag, List, Empty, 
  Divider, Timeline, Badge, Modal, message, Collapse
} from 'antd';
import { 
  EnvironmentOutlined, CalendarOutlined, EditOutlined, 
  EyeOutlined, DeleteOutlined, HistoryOutlined, 
  PlusOutlined, ClockCircleOutlined, FolderOpenOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Panel } = Collapse;

const MyTripsPage = () => {
  const navigate = useNavigate();
  const [allTrips, setAllTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = () => {
    try {
      const savedTrips = JSON.parse(localStorage.getItem('myTrips') || '[]');
      setAllTrips(savedTrips);
    } catch (error) {
      console.error('Error loading trips:', error);
      message.error('Failed to load trips');
    } finally {
      setLoading(false);
    }
  };

  const deleteTrip = (tripId) => {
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
        message.success('Trip deleted successfully');
      }
    });
  };

  const viewTrip = (tripId) => {
    navigate(`/trip/${tripId}`);
  };

  const editTrip = (tripId) => {
    navigate(`/edit-trip/${tripId}`);
  };

  const viewVersion = (tripId, versionIndex) => {
    const trip = allTrips.find(t => t.id === tripId);
    if (trip && trip.versionHistory[versionIndex]) {
      const version = trip.versionHistory[versionIndex];
      const tripWithVersion = {
        ...trip,
        currentItinerary: version
      };
      navigate(`/trip/${tripId}`, {
        state: { trip: tripWithVersion, isVersion: true, versionIndex }
      });
    }
  };

  const editVersion = (tripId, versionIndex) => {
    const trip = allTrips.find(t => t.id === tripId);
    if (trip && trip.versionHistory[versionIndex]) {
      const version = trip.versionHistory[versionIndex];
      const tripWithVersion = {
        ...trip,
        currentItinerary: version
      };
      navigate(`/edit-trip/${tripId}`, {
        state: { trip: tripWithVersion, isVersion: true }
      });
    }
  };

  const createNewTrip = () => {
    navigate('/plan');
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <Title level={3}>Loading your trips...</Title>
      </div>
    );
  }

  if (allTrips.length === 0) {
    return (
      <div style={{ 
        maxWidth: 800, 
        margin: '40px auto', 
        padding: '40px',
        textAlign: 'center' 
      }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <div>
              <Title level={3}>No Trips Yet</Title>
              <Paragraph>
                Start planning your first trip and it will appear here!
              </Paragraph>
            </div>
          }
        >
          <Button 
            type="primary" 
            size="large"
            icon={<PlusOutlined />}
            onClick={createNewTrip}
          >
            Create Your First Trip
          </Button>
        </Empty>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 32 
      }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>
            <FolderOpenOutlined style={{ marginRight: 12, color: '#52c41a' }} />
            My Trips
          </Title>
          <Text type="secondary">
            {allTrips.length} {allTrips.length === 1 ? 'trip' : 'trips'} saved
          </Text>
        </div>
        <Button 
          type="primary" 
          size="large"
          icon={<PlusOutlined />}
          onClick={createNewTrip}
        >
          Create New Trip
        </Button>
      </div>

      {/* Trips List */}
      <Row gutter={[24, 24]}>
        {allTrips.map((trip) => (
          <Col xs={24} lg={12} key={trip.id}>
            <Card
              hoverable
              style={{ height: '100%' }}
              bodyStyle={{ padding: 24 }}
            >
              {/* Trip Header */}
              <div style={{ marginBottom: 16 }}>
                <Title level={3} style={{ margin: 0, marginBottom: 8 }}>
                  <EnvironmentOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                  {trip.destination}
                </Title>
                <Space wrap>
                  <Tag color="blue">
                    <CalendarOutlined /> {dayjs(trip.startDate).format('MMM D')} - {dayjs(trip.endDate).format('MMM D, YYYY')}
                  </Tag>
                  <Tag color="green">
                    {dayjs(trip.endDate).diff(dayjs(trip.startDate), 'day') + 1} days
                  </Tag>
                  {trip.versionHistory && trip.versionHistory.length > 0 && (
                    <Tag color="purple">
                      <HistoryOutlined /> {trip.versionHistory.length} versions
                    </Tag>
                  )}
                </Space>
              </div>

              {/* Trip Info */}
              <div style={{ marginBottom: 16 }}>
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                  <div>
                    <ClockCircleOutlined style={{ marginRight: 8, color: '#faad14' }} />
                    <Text type="secondary">Created: {new Date(trip.createdAt).toLocaleString()}</Text>
                  </div>
                  {trip.updatedAt !== trip.createdAt && (
                    <div>
                      <ClockCircleOutlined style={{ marginRight: 8, color: '#52c41a' }} />
                      <Text type="secondary">Updated: {new Date(trip.updatedAt).toLocaleString()}</Text>
                    </div>
                  )}
                </Space>
              </div>

              <Divider />

              {/* Version History */}
              {trip.versionHistory && trip.versionHistory.length > 0 && (
                <Collapse 
                  ghost 
                  style={{ marginBottom: 16 }}
                  items={[
                    {
                      key: '1',
                      label: (
                        <Space>
                          <HistoryOutlined />
                          <Text strong>Version History ({trip.versionHistory.length})</Text>
                        </Space>
                      ),
                      children: (
                        <Timeline
                          mode="left"
                          items={[
                            // Current version
                            {
                              color: 'green',
                              dot: <ClockCircleOutlined style={{ fontSize: '16px' }} />,
                              children: (
                                <div>
                                  <Space direction="vertical" size="small">
                                    <Space>
                                      <Badge status="success" />
                                      <Text strong>Current Version</Text>
                                    </Space>
                                    <Text type="secondary" style={{ fontSize: '12px' }}>
                                      {new Date(trip.updatedAt || trip.createdAt).toLocaleString()}
                                    </Text>
                                    <Space>
                                      <Button 
                                        size="small" 
                                        icon={<EyeOutlined />}
                                        onClick={() => viewTrip(trip.id)}
                                      >
                                        View
                                      </Button>
                                      <Button 
                                        size="small" 
                                        type="primary"
                                        icon={<EditOutlined />}
                                        onClick={() => editTrip(trip.id)}
                                      >
                                        Edit
                                      </Button>
                                    </Space>
                                  </Space>
                                </div>
                              )
                            },
                            // Previous versions
                            ...trip.versionHistory.map((version, index) => ({
                              color: 'blue',
                              dot: <HistoryOutlined style={{ fontSize: '16px' }} />,
                              children: (
                                <div key={index}>
                                  <Space direction="vertical" size="small">
                                    <Space>
                                      <Badge status="default" />
                                      <Text>Version {trip.versionHistory.length - index}</Text>
                                    </Space>
                                    <Text type="secondary" style={{ fontSize: '12px' }}>
                                      {new Date(version.timestamp).toLocaleString()}
                                    </Text>
                                    <Space>
                                      <Button 
                                        size="small" 
                                        icon={<EyeOutlined />}
                                        onClick={() => viewVersion(trip.id, index)}
                                      >
                                        View
                                      </Button>
                                      <Button 
                                        size="small" 
                                        type="primary"
                                        icon={<EditOutlined />}
                                        onClick={() => editVersion(trip.id, index)}
                                      >
                                        Edit
                                      </Button>
                                    </Space>
                                  </Space>
                                </div>
                              )
                            }))
                          ]}
                        />
                      )
                    }
                  ]}
                />
              )}

              {/* Action Buttons */}
              <Space style={{ width: '100%' }} direction="vertical">
                <Row gutter={8}>
                  <Col span={12}>
                    <Button 
                      type="primary" 
                      block
                      icon={<EyeOutlined />}
                      onClick={() => viewTrip(trip.id)}
                    >
                      View Trip
                    </Button>
                  </Col>
                  <Col span={12}>
                    <Button 
                      type="default" 
                      block
                      icon={<EditOutlined />}
                      onClick={() => editTrip(trip.id)}
                    >
                      Edit Trip
                    </Button>
                  </Col>
                </Row>
                <Button 
                  danger 
                  block
                  icon={<DeleteOutlined />}
                  onClick={() => deleteTrip(trip.id)}
                >
                  Delete Trip
                </Button>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default MyTripsPage;

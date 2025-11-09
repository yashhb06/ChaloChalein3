import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Progress, Space, Typography, Tag, Divider } from 'antd';
import { 
  DollarOutlined,
  HomeOutlined,
  ShopOutlined,
  CarOutlined,
  HeartOutlined
} from '@ant-design/icons';

const { Title, Text } = Typography;

const BudgetDisplay = ({ itinerary, onBudgetUpdate }) => {
  const [budget, setBudget] = useState(null);

  useEffect(() => {
    if (itinerary) {
      calculateBudget();
    }
  }, [itinerary]);

  const calculateBudget = () => {
    // Calculate budget from itinerary activities
    let accommodationCost = 0;
    let foodCost = 0;
    let activitiesCost = 0;
    let transportationCost = 0;
    let miscellaneousCost = 0;

    if (itinerary.days && itinerary.days.length > 0) {
      const duration = itinerary.days.length;
      
      // Calculate from activities
      itinerary.days.forEach(day => {
        if (day.activities) {
          day.activities.forEach(activity => {
            if (activity.cost) {
              activitiesCost += Number(activity.cost) || 0;
            }
          });
        }
      });

      // If budget exists in itinerary, use it
      if (itinerary.budget) {
        accommodationCost = Number(itinerary.budget.accommodation) || 0;
        foodCost = Number(itinerary.budget.food) || 0;
        transportationCost = Number(itinerary.budget.transportation) || 0;
        miscellaneousCost = Number(itinerary.budget.miscellaneous) || 0;
        
        // Use calculated activities cost if higher
        if (activitiesCost > (Number(itinerary.budget.activities) || 0)) {
          activitiesCost = activitiesCost;
        } else {
          activitiesCost = Number(itinerary.budget.activities) || 0;
        }
      } else {
        // Generate default budget based on duration
        accommodationCost = duration * 3000;
        foodCost = duration * 2000;
        transportationCost = 5000 + (duration * 1000);
        miscellaneousCost = duration * 500;
      }
    }

    const totalBudget = accommodationCost + foodCost + activitiesCost + transportationCost + miscellaneousCost;

    const budgetData = {
      accommodation: accommodationCost,
      food: foodCost,
      activities: activitiesCost,
      transportation: transportationCost,
      miscellaneous: miscellaneousCost,
      total: totalBudget
    };

    setBudget(budgetData);
    
    // Notify parent component of budget update
    if (onBudgetUpdate) {
      onBudgetUpdate(budgetData);
    }
  };

  if (!budget) {
    return null;
  }

  const getCategoryPercentage = (amount) => {
    return budget.total > 0 ? ((amount / budget.total) * 100).toFixed(1) : 0;
  };

  const getCategoryColor = (category) => {
    const colors = {
      accommodation: '#1890ff',
      food: '#52c41a',
      activities: '#faad14',
      transportation: '#722ed1',
      miscellaneous: '#eb2f96'
    };
    return colors[category] || '#1890ff';
  };

  return (
    <Card 
      title={
        <Space>
          <DollarOutlined style={{ fontSize: '20px' }} />
          <span style={{ fontSize: '18px', fontWeight: 600 }}>Budget Breakdown</span>
          <Tag color="green" style={{ borderRadius: '12px', padding: '2px 12px' }}>Real-time</Tag>
        </Space>
      }
      style={{
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #e8e8e8',
        background: 'linear-gradient(135deg, #52c41a15 0%, #73d13d15 100%)'
      }}
      headStyle={{
        borderRadius: '16px 16px 0 0',
        background: 'linear-gradient(135deg, #52c41a 0%, #73d13d 100%)',
        color: 'white',
        borderBottom: 'none',
        padding: '16px 24px'
      }}
      bodyStyle={{ padding: '24px' }}
    >
      {/* Total Budget */}
      <Card 
        style={{ 
          marginBottom: 24, 
          background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)',
          borderRadius: '12px',
          border: '2px solid #91d5ff',
          boxShadow: '0 4px 16px rgba(24, 144, 255, 0.1)'
        }}
      >
        <Statistic
          title={<span style={{ fontSize: '16px', fontWeight: 600 }}>Total Estimated Budget</span>}
          value={budget.total}
          prefix="₹"
          valueStyle={{ color: '#3f8600', fontSize: 36, fontWeight: 700 }}
        />
      </Card>

      {/* Budget Categories */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8}>
          <Card 
            hoverable
            style={{
              borderRadius: '12px',
              border: `2px solid ${getCategoryColor('accommodation')}20`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              transition: 'all 0.3s ease'
            }}
            bodyStyle={{ padding: '20px' }}
          >
            <Statistic
              title={<span style={{ fontWeight: 600 }}>Accommodation</span>}
              value={budget.accommodation}
              prefix={<HomeOutlined style={{ color: getCategoryColor('accommodation') }} />}
              suffix="INR"
              valueStyle={{ color: getCategoryColor('accommodation'), fontWeight: 600 }}
            />
            <Progress 
              percent={getCategoryPercentage(budget.accommodation)} 
              strokeColor={getCategoryColor('accommodation')}
              size="small"
              style={{ marginTop: 12 }}
              strokeWidth={8}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card hoverable>
            <Statistic
              title="Food & Drinks"
              value={budget.food}
              prefix={<ShopOutlined />}
              suffix="INR"
              valueStyle={{ color: getCategoryColor('food') }}
            />
            <Progress 
              percent={getCategoryPercentage(budget.food)} 
              strokeColor={getCategoryColor('food')}
              size="small"
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card hoverable>
            <Statistic
              title="Activities"
              value={budget.activities}
              prefix={<HeartOutlined />}
              suffix="INR"
              valueStyle={{ color: getCategoryColor('activities') }}
            />
            <Progress 
              percent={getCategoryPercentage(budget.activities)} 
              strokeColor={getCategoryColor('activities')}
              size="small"
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card hoverable>
            <Statistic
              title="Transportation"
              value={budget.transportation}
              prefix={<CarOutlined />}
              suffix="INR"
              valueStyle={{ color: getCategoryColor('transportation') }}
            />
            <Progress 
              percent={getCategoryPercentage(budget.transportation)} 
              strokeColor={getCategoryColor('transportation')}
              size="small"
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8}>
          <Card hoverable>
            <Statistic
              title="Miscellaneous"
              value={budget.miscellaneous}
              prefix={<DollarOutlined />}
              suffix="INR"
              valueStyle={{ color: getCategoryColor('miscellaneous') }}
            />
            <Progress 
              percent={getCategoryPercentage(budget.miscellaneous)} 
              strokeColor={getCategoryColor('miscellaneous')}
              size="small"
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>
      </Row>

      <Divider />

      {/* Budget Tips */}
      <Card style={{ backgroundColor: '#fffbe6' }}>
        <Space direction="vertical" size="small">
          <Text strong>💡 Budget Tips:</Text>
          <Text type="secondary">
            • Budget updates automatically when you edit activities
          </Text>
          <Text type="secondary">
            • Activity costs are calculated from your itinerary
          </Text>
          <Text type="secondary">
            • Consider adding 10-15% buffer for unexpected expenses
          </Text>
        </Space>
      </Card>
    </Card>
  );
};

export default BudgetDisplay;

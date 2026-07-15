import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Spin } from 'antd';
import {
  UserOutlined, MobileOutlined, TagsOutlined, AlertOutlined,
  CheckCircleOutlined, WarningOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { dashboardApi } from '../api/endpoints';
import type { DashboardStats } from '../api/types';
import dayjs from 'dayjs';
import type { JSX } from 'react';

export default function Dashboard(): JSX.Element {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .stats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) return <Spin style={{ display: 'block', margin: '80px auto' }} />;

  const statusChart = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        name: '设备状态',
        type: 'pie',
        radius: ['40%', '70%'],
        data: stats.devicesByStatus.map((d) => ({ value: d.count, name: d.status })),
      },
    ],
  };

  const onlineChart = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        name: '在线情况',
        type: 'pie',
        radius: '70%',
        data: [
          { value: stats.devices.online, name: '在线 Online', itemStyle: { color: '#52c41a' } },
          { value: stats.devices.offline, name: '离线 Offline', itemStyle: { color: '#d9d9d9' } },
        ],
      },
    ],
  };

  return (
    <div>
      <Row gutter={16}>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="用户数 Users" value={stats.users} prefix={<UserOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="设备总数 Devices" value={stats.devices.total} prefix={<MobileOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="在线设备 Online" value={stats.devices.online} valueStyle={{ color: '#52c41a' }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="启用关键词 Keywords" value={stats.keywords} prefix={<TagsOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="命中总数 Hits" value={stats.hits.total} prefix={<AlertOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="stat-card">
            <Statistic title="待处理告警 Alerts" value={stats.hits.unacknowledged} valueStyle={{ color: '#cf1322' }} prefix={<WarningOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="设备在线情况">
            <ReactECharts option={onlineChart} style={{ height: 280 }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="设备状态分布">
            <ReactECharts option={statusChart} style={{ height: 280 }} />
          </Card>
        </Col>
      </Row>

      <Card title="最近操作 Recent Activity" style={{ marginTop: 16 }}>
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={stats.recentActivity}
          columns={[
            { title: '用户', dataIndex: 'username', width: 140 },
            { title: '操作', dataIndex: 'action', width: 140, render: (a: string) => <Tag>{a}</Tag> },
            { title: '资源', dataIndex: 'resource', width: 140 },
            { title: '详情', dataIndex: 'detail' },
            {
              title: '时间',
              dataIndex: 'createdAt',
              width: 180,
              render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss'),
            },
          ]}
        />
      </Card>
    </div>
  );
}

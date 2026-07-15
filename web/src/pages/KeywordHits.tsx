import { useEffect, useState, useCallback } from 'react';
import {
  Table, Space, Input, Select, Tag, Button, Row, Col, Card, Statistic, Badge,
  DatePicker, Tabs, App as AntdApp,
} from 'antd';
import { DownloadOutlined, ReloadOutlined, AlertOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { hitApi } from '../api/endpoints';
import type { KeywordHit, HitStats, Severity } from '../api/types';
import { useAuth } from '../store/auth';
import dayjs from 'dayjs';
import type { JSX } from 'react';

const { RangePicker } = DatePicker;

const SEVERITY_COLORS: Record<Severity, string> = {
  LOW: 'blue',
  MEDIUM: 'gold',
  HIGH: 'orange',
  CRITICAL: 'red',
};

function StatsPanel({ stats }: { stats: HitStats | null }): JSX.Element {
  if (!stats) return <></>;
  const severityChart = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: stats.bySeverity.map((s) => ({
          value: s.count,
          name: s.severity,
        })),
      },
    ],
  };
  const topChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: 100, right: 20, top: 20, bottom: 20 },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: stats.topKeywords.map((k) => k.term).reverse() },
    series: [{ type: 'bar', data: stats.topKeywords.map((k) => k.count).reverse(), itemStyle: { color: '#1677ff' } }],
  };
  return (
    <>
      <Row gutter={16}>
        <Col span={6}>
          <Card>
            <Statistic title="命中总数" value={stats.total} prefix={<AlertOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="待处理" value={stats.unacknowledged} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card size="small" title="按来源模块">
            <Space wrap>
              {stats.byModule.map((m) => (
                <Tag key={m.module} color="processing">
                  {m.module || '(空)'}: {m.count}
                </Tag>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>
      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={10}>
          <Card title="按严重级别分布">
            <ReactECharts option={severityChart} style={{ height: 260 }} />
          </Card>
        </Col>
        <Col span={14}>
          <Card title="Top 关键词">
            <ReactECharts option={topChart} style={{ height: 260 }} />
          </Card>
        </Col>
      </Row>
    </>
  );
}

function HitTable({ alertsOnly }: { alertsOnly: boolean }): JSX.Element {
  const [data, setData] = useState<KeywordHit[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [severity, setSeverity] = useState<string | undefined>();
  const [sourceModule, setSourceModule] = useState('');
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [loading, setLoading] = useState(false);
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('hit:write'));
  const canExport = useAuth((s) => s.hasPermission('export:read'));

  const buildParams = useCallback(() => {
    const params: Record<string, unknown> = { page, pageSize, q, severity, sourceModule };
    if (range) {
      params.from = range[0].toISOString();
      params.to = range[1].toISOString();
    }
    return params;
  }, [page, pageSize, q, severity, sourceModule, range]);

  const load = useCallback(() => {
    setLoading(true);
    const fn = alertsOnly ? hitApi.alerts : hitApi.list;
    fn(buildParams())
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [alertsOnly, buildParams]);

  useEffect(() => {
    load();
  }, [load]);

  const ack = async (id: number) => {
    await hitApi.ack(id);
    message.success('已确认');
    load();
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="搜索关键词/命中文本"
          allowClear
          onSearch={(v) => {
            setPage(1);
            setQ(v);
          }}
          style={{ width: 220 }}
        />
        <Input
          placeholder="来源模块"
          allowClear
          onChange={(e) => setSourceModule(e.target.value)}
          onPressEnter={() => {
            setPage(1);
            load();
          }}
          style={{ width: 150 }}
        />
        <Select
          allowClear
          placeholder="严重级别"
          style={{ width: 130 }}
          value={severity}
          onChange={(v) => {
            setPage(1);
            setSeverity(v);
          }}
          options={(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Severity[]).map((s) => ({ value: s, label: s }))}
        />
        <RangePicker showTime onChange={(v) => setRange(v as [dayjs.Dayjs, dayjs.Dayjs] | null)} />
        <Button icon={<ReloadOutlined />} onClick={load}>
          查询
        </Button>
        {canExport && (
          <Button icon={<DownloadOutlined />} onClick={() => hitApi.export(buildParams())}>
            导出CSV
          </Button>
        )}
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={data}
        size="small"
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: '关键词', dataIndex: 'keywordTerm' },
          {
            title: '严重级别',
            dataIndex: 'severity',
            width: 100,
            render: (s: Severity) => <Tag color={SEVERITY_COLORS[s]}>{s}</Tag>,
          },
          { title: '命中文本', dataIndex: 'matchedText', ellipsis: true },
          { title: '来源模块', dataIndex: 'sourceModule', width: 130 },
          { title: '设备UID', dataIndex: 'deviceUid', ellipsis: true },
          {
            title: '发生时间',
            dataIndex: 'occurredAt',
            width: 160,
            render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss'),
          },
          {
            title: '状态',
            dataIndex: 'acknowledged',
            width: 90,
            render: (a: boolean) => <Badge status={a ? 'success' : 'error'} text={a ? '已处理' : '待处理'} />,
          },
          {
            title: '操作',
            width: 90,
            render: (_: unknown, r: KeywordHit) =>
              !r.acknowledged && canWrite ? <a onClick={() => ack(r.id)}>确认</a> : null,
          },
        ]}
      />
    </div>
  );
}

export default function KeywordHits(): JSX.Element {
  const [stats, setStats] = useState<HitStats | null>(null);

  useEffect(() => {
    hitApi.stats().then(setStats);
  }, []);

  return (
    <Tabs
      items={[
        {
          key: 'stats',
          label: '统计概览',
          children: <StatsPanel stats={stats} />,
        },
        { key: 'all', label: '全部命中', children: <HitTable alertsOnly={false} /> },
        {
          key: 'alerts',
          label: (
            <Badge dot={!!stats && stats.unacknowledged > 0}>
              <span>告警 (高危未处理)</span>
            </Badge>
          ),
          children: <HitTable alertsOnly />,
        },
      ]}
    />
  );
}

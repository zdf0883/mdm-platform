import { useEffect, useState, useCallback } from 'react';
import { Table, Space, Input, Select, Tag, Button, Tabs, App as AntdApp } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { logApi } from '../api/endpoints';
import type { SystemLog, OperationLog, DeviceLog } from '../api/types';
import { useAuth } from '../store/auth';
import dayjs from 'dayjs';
import type { JSX } from 'react';

const LEVEL_COLORS: Record<string, string> = {
  DEBUG: 'default',
  INFO: 'blue',
  WARN: 'orange',
  ERROR: 'red',
};

function SystemLogTab(): JSX.Element {
  const [data, setData] = useState<SystemLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [level, setLevel] = useState<string | undefined>();
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    logApi
      .system({ page, pageSize, level, q })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, level, q]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search placeholder="搜索消息" allowClear onSearch={setQ} style={{ width: 220 }} />
        <Select
          allowClear
          placeholder="级别"
          style={{ width: 120 }}
          value={level}
          onChange={setLevel}
          options={['DEBUG', 'INFO', 'WARN', 'ERROR'].map((l) => ({ value: l, label: l }))}
        />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
      </Space>
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={data}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          { title: '级别', dataIndex: 'level', width: 90, render: (l: string) => <Tag color={LEVEL_COLORS[l]}>{l}</Tag> },
          { title: '来源', dataIndex: 'source', width: 120 },
          { title: '消息', dataIndex: 'message' },
          { title: '时间', dataIndex: 'createdAt', width: 170, render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss') },
        ]}
      />
    </div>
  );
}

function OperationLogTab(): JSX.Element {
  const [data, setData] = useState<OperationLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const canExport = useAuth((s) => s.hasPermission('export:read'));

  const load = useCallback(() => {
    setLoading(true);
    logApi
      .operation({ page, pageSize, q })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, q]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search placeholder="搜索用户/资源/详情" allowClear onSearch={setQ} style={{ width: 240 }} />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
        {canExport && (
          <Button icon={<DownloadOutlined />} onClick={() => logApi.exportOperation()}>
            导出CSV
          </Button>
        )}
      </Space>
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={data}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          { title: '用户', dataIndex: 'username', width: 130 },
          { title: '操作', dataIndex: 'action', width: 130, render: (a: string) => <Tag>{a}</Tag> },
          { title: '资源', dataIndex: 'resource', width: 140 },
          { title: '详情', dataIndex: 'detail' },
          { title: 'IP', dataIndex: 'ip', width: 130 },
          { title: '时间', dataIndex: 'createdAt', width: 170, render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss') },
        ]}
      />
    </div>
  );
}

function DeviceLogTab(): JSX.Element {
  const [data, setData] = useState<DeviceLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [level, setLevel] = useState<string | undefined>();
  const [deviceUid, setDeviceUid] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    logApi
      .device({ page, pageSize, level, deviceUid })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, level, deviceUid]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search placeholder="设备UID" allowClear onSearch={setDeviceUid} style={{ width: 220 }} />
        <Select
          allowClear
          placeholder="级别"
          style={{ width: 120 }}
          value={level}
          onChange={setLevel}
          options={['DEBUG', 'INFO', 'WARN', 'ERROR'].map((l) => ({ value: l, label: l }))}
        />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
      </Space>
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={data}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          { title: '级别', dataIndex: 'level', width: 90, render: (l: string) => <Tag color={LEVEL_COLORS[l]}>{l}</Tag> },
          { title: '设备UID', dataIndex: 'deviceUid', width: 200, ellipsis: true },
          { title: 'Tag', dataIndex: 'tag', width: 130 },
          { title: '消息', dataIndex: 'message' },
          { title: '时间', dataIndex: 'occurredAt', width: 170, render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss') },
        ]}
      />
    </div>
  );
}

export default function Logs(): JSX.Element {
  return (
    <Tabs
      items={[
        { key: 'operation', label: '操作日志', children: <OperationLogTab /> },
        { key: 'system', label: '系统日志', children: <SystemLogTab /> },
        { key: 'device', label: '设备日志', children: <DeviceLogTab /> },
      ]}
    />
  );
}

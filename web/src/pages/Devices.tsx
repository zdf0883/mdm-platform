import { useEffect, useState, useCallback } from 'react';
import {
  Table, Space, Input, Select, Tag, Badge, Button, Modal, Form, Popconfirm,
  Progress, Descriptions, App as AntdApp,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { deviceApi, policyApi } from '../api/endpoints';
import type { Device, Policy, DeviceStatus } from '../api/types';
import { useAuth } from '../store/auth';
import dayjs from 'dayjs';
import type { JSX } from 'react';

const STATUS_COLORS: Record<DeviceStatus, string> = {
  PENDING: 'orange',
  ACTIVE: 'green',
  INACTIVE: 'default',
  LOST: 'red',
  RETIRED: 'purple',
};

export default function Devices(): JSX.Element {
  const [data, setData] = useState<Device[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Device | null>(null);
  const [detail, setDetail] = useState<Device | null>(null);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('device:write'));

  const load = useCallback(() => {
    setLoading(true);
    deviceApi
      .list({ page, pageSize, q, status })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, q, status]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    policyApi.list().then(setPolicies);
  }, []);

  const openEdit = (d: Device) => {
    setEditing(d);
    form.setFieldsValue({
      name: d.name,
      status: d.status,
      policyIds: d.status ? [] : [],
    });
    // load device detail for assigned policies
    deviceApi.get(d.id).then((full) => {
      const assigned = (full as unknown as { devicePolicies?: { policyId: number }[] }).devicePolicies?.map(
        (dp) => dp.policyId,
      );
      form.setFieldsValue({ policyIds: assigned ?? [] });
    });
  };

  const submitEdit = async () => {
    if (!editing) return;
    const values = await form.validateFields();
    await deviceApi.update(editing.id, { name: values.name, status: values.status });
    if (values.policyIds) {
      await deviceApi.assignPolicies(editing.id, values.policyIds);
    }
    message.success('已保存');
    setEditing(null);
    load();
  };

  const remove = async (id: number) => {
    await deviceApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="搜索名称/UID/序列号"
          allowClear
          onSearch={(v) => {
            setPage(1);
            setQ(v);
          }}
          style={{ width: 260 }}
        />
        <Select
          allowClear
          placeholder="状态筛选"
          style={{ width: 160 }}
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
          options={(['PENDING', 'ACTIVE', 'INACTIVE', 'LOST', 'RETIRED'] as DeviceStatus[]).map((s) => ({
            value: s,
            label: s,
          }))}
        />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={data}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 60 },
          {
            title: '在线',
            dataIndex: 'online',
            width: 80,
            render: (o: boolean) => <Badge status={o ? 'success' : 'default'} text={o ? '在线' : '离线'} />,
          },
          { title: '名称', dataIndex: 'name' },
          { title: 'UID', dataIndex: 'deviceUid', ellipsis: true },
          { title: '型号', dataIndex: 'model' },
          { title: '厂商', dataIndex: 'manufacturer' },
          { title: '系统', dataIndex: 'osVersion', width: 90 },
          {
            title: '电量',
            dataIndex: 'batteryLevel',
            width: 110,
            render: (b: number) => <Progress percent={b} size="small" />,
          },
          {
            title: '状态',
            dataIndex: 'status',
            width: 100,
            render: (s: DeviceStatus) => <Tag color={STATUS_COLORS[s]}>{s}</Tag>,
          },
          { title: '持有人', dataIndex: ['owner', 'username'], render: (v: string) => v ?? '-' },
          {
            title: '最后在线',
            dataIndex: 'lastSeenAt',
            width: 160,
            render: (t: string | null) => (t ? dayjs(t).format('MM-DD HH:mm:ss') : '-'),
          },
          {
            title: '操作',
            width: 170,
            render: (_: unknown, r: Device) => (
              <Space>
                <a onClick={() => setDetail(r)}>详情</a>
                {canWrite && <a onClick={() => openEdit(r)}>编辑</a>}
                {canWrite && (
                  <Popconfirm title="确认删除?" onConfirm={() => remove(r.id)}>
                    <a style={{ color: '#cf1322' }}>删除</a>
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]}
      />

      {/* Edit modal */}
      <Modal title="编辑设备" open={!!editing} onOk={submitEdit} onCancel={() => setEditing(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="设备名称">
            <Input />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              options={(['PENDING', 'ACTIVE', 'INACTIVE', 'LOST', 'RETIRED'] as DeviceStatus[]).map((s) => ({
                value: s,
                label: s,
              }))}
            />
          </Form.Item>
          <Form.Item name="policyIds" label="分配策略">
            <Select
              mode="multiple"
              options={policies.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="选择要下发的策略"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Detail modal */}
      <Modal title="设备详情" open={!!detail} footer={null} onCancel={() => setDetail(null)} width={640}>
        {detail && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="设备UID">{detail.deviceUid}</Descriptions.Item>
            <Descriptions.Item label="名称">{detail.name}</Descriptions.Item>
            <Descriptions.Item label="型号">{detail.model}</Descriptions.Item>
            <Descriptions.Item label="厂商">{detail.manufacturer}</Descriptions.Item>
            <Descriptions.Item label="系统版本">{detail.osVersion}</Descriptions.Item>
            <Descriptions.Item label="App版本">{detail.appVersion}</Descriptions.Item>
            <Descriptions.Item label="IMEI">{detail.imei || '-'}</Descriptions.Item>
            <Descriptions.Item label="序列号">{detail.serialNumber || '-'}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={STATUS_COLORS[detail.status]}>{detail.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="电量">{detail.batteryLevel}%</Descriptions.Item>
            <Descriptions.Item label="最后IP">{detail.lastIp || '-'}</Descriptions.Item>
            <Descriptions.Item label="最后在线">
              {detail.lastSeenAt ? dayjs(detail.lastSeenAt).format('YYYY-MM-DD HH:mm:ss') : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, Switch, Tag, Popconfirm, App as AntdApp } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { appVersionApi } from '../api/endpoints';
import type { AppVersion } from '../api/types';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

export default function AppVersions(): JSX.Element {
  const [data, setData] = useState<AppVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppVersion | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('config:write'));

  const load = () => {
    setLoading(true);
    appVersionApi
      .list()
      .then(setData)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true, forceUpdate: false });
    setModalOpen(true);
  };
  const openEdit = (v: AppVersion) => {
    setEditing(v);
    form.setFieldsValue(v);
    setModalOpen(true);
  };
  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) await appVersionApi.update(editing.id, values);
      else await appVersionApi.create(values);
      message.success('已保存');
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };
  const remove = async (id: number) => {
    await appVersionApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            发布新版本
          </Button>
        )}
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={data}
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: '版本名', dataIndex: 'versionName', width: 120 },
          { title: '版本号', dataIndex: 'versionCode', width: 100 },
          { title: '下载地址', dataIndex: 'downloadUrl', ellipsis: true },
          { title: '更新说明', dataIndex: 'changelog', ellipsis: true },
          {
            title: '强制更新',
            dataIndex: 'forceUpdate',
            width: 100,
            render: (f: boolean) => (f ? <Tag color="red">强制</Tag> : <Tag>可选</Tag>),
          },
          {
            title: '启用',
            dataIndex: 'enabled',
            width: 90,
            render: (e: boolean) => (e ? <Tag color="green">启用</Tag> : <Tag>禁用</Tag>),
          },
          canWrite
            ? {
                title: '操作',
                width: 130,
                render: (_: unknown, r: AppVersion) => (
                  <Space>
                    <a onClick={() => openEdit(r)}>编辑</a>
                    <Popconfirm title="确认删除?" onConfirm={() => remove(r.id)}>
                      <a style={{ color: '#cf1322' }}>删除</a>
                    </Popconfirm>
                  </Space>
                ),
              }
            : { title: '操作', width: 1, render: () => null },
        ]}
      />
      <Modal title={editing ? '编辑版本' : '发布新版本'} open={modalOpen} onOk={submit} onCancel={() => setModalOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="versionName" label="版本名 (如 1.0.1)" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="versionCode" label="版本号 (整数递增)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="downloadUrl" label="下载地址">
            <Input placeholder="https://.../app.apk" />
          </Form.Item>
          <Form.Item name="changelog" label="更新说明">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="forceUpdate" label="强制更新" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

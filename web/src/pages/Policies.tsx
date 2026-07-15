import { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, Switch, Tag, Popconfirm, App as AntdApp } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { policyApi } from '../api/endpoints';
import type { Policy } from '../api/types';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

export default function Policies(): JSX.Element {
  const [data, setData] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('policy:write'));

  const load = () => {
    setLoading(true);
    policyApi
      .list()
      .then(setData)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true, payload: '{\n  "require_screen_lock": true\n}' });
    setModalOpen(true);
  };
  const openEdit = (p: Policy) => {
    setEditing(p);
    form.setFieldsValue({
      name: p.name,
      description: p.description,
      enabled: p.enabled,
      payload: JSON.stringify(p.payload, null, 2),
    });
    setModalOpen(true);
  };

  const submit = async () => {
    const values = await form.validateFields();
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(values.payload || '{}');
    } catch {
      message.error('策略内容不是合法的 JSON');
      return;
    }
    const body = { name: values.name, description: values.description, enabled: values.enabled, payload };
    try {
      if (editing) await policyApi.update(editing.id, body);
      else await policyApi.create(body);
      message.success('已保存');
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };
  const remove = async (id: number) => {
    await policyApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增策略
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
          { title: '名称', dataIndex: 'name' },
          { title: '描述', dataIndex: 'description' },
          {
            title: '内容',
            dataIndex: 'payload',
            render: (p: Record<string, unknown>) => (
              <code style={{ fontSize: 12 }}>{JSON.stringify(p)}</code>
            ),
          },
          { title: '版本', dataIndex: 'version', width: 70 },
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
                render: (_: unknown, r: Policy) => (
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
      <Modal
        title={editing ? '编辑策略' : '新增策略'}
        open={modalOpen}
        onOk={submit}
        onCancel={() => setModalOpen(false)}
        width={600}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item name="payload" label="策略内容 (JSON)" rules={[{ required: true }]}>
            <Input.TextArea rows={8} style={{ fontFamily: 'monospace' }} />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

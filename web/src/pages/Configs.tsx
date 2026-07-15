import { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, Switch, Tag, Popconfirm, App as AntdApp } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { configApi } from '../api/endpoints';
import type { Config } from '../api/types';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

export default function Configs(): JSX.Element {
  const [data, setData] = useState<Config[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Config | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('config:write'));

  const load = () => {
    setLoading(true);
    configApi
      .list()
      .then(setData)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true, category: 'general' });
    setModalOpen(true);
  };
  const openEdit = (c: Config) => {
    setEditing(c);
    form.setFieldsValue(c);
    setModalOpen(true);
  };
  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) await configApi.update(editing.id, values);
      else await configApi.create(values);
      message.success('已保存');
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };
  const remove = async (id: number) => {
    await configApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增配置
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
          { title: '配置键', dataIndex: 'configKey' },
          { title: '配置值', dataIndex: 'configValue' },
          { title: '分类', dataIndex: 'category', render: (c: string) => <Tag>{c}</Tag> },
          { title: '描述', dataIndex: 'description' },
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
                render: (_: unknown, r: Config) => (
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
      <Modal title={editing ? '编辑配置' : '新增配置'} open={modalOpen} onOk={submit} onCancel={() => setModalOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="configKey" label="配置键" rules={[{ required: true }]}>
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item name="configValue" label="配置值">
            <Input />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

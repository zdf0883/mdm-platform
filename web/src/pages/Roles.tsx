import { useEffect, useState } from 'react';
import {
  Table, Button, Space, Modal, Form, Input, Tag, Transfer, Popconfirm, App as AntdApp,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { roleApi } from '../api/endpoints';
import type { Role, Permission } from '../api/types';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

export default function Roles(): JSX.Element {
  const [roles, setRoles] = useState<Role[]>([]);
  const [perms, setPerms] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [targetKeys, setTargetKeys] = useState<string[]>([]);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('role:write'));

  const load = () => {
    setLoading(true);
    roleApi
      .list()
      .then(setRoles)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    roleApi.permissions().then(setPerms);
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setTargetKeys([]);
    setModalOpen(true);
  };

  const openEdit = (r: Role) => {
    setEditing(r);
    form.setFieldsValue({ name: r.name, description: r.description });
    setTargetKeys(r.permissions);
    setModalOpen(true);
  };

  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        await roleApi.update(editing.id, { description: values.description, permissionCodes: targetKeys });
        message.success('已更新');
      } else {
        await roleApi.create({ name: values.name, description: values.description, permissionCodes: targetKeys });
        message.success('已创建');
      }
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };

  const remove = async (id: number) => {
    await roleApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增角色
          </Button>
        )}
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={roles}
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: '角色名', dataIndex: 'name', render: (n: string) => <Tag color="geekblue">{n}</Tag> },
          { title: '描述', dataIndex: 'description' },
          { title: '用户数', dataIndex: 'userCount', width: 90 },
          {
            title: '权限数',
            dataIndex: 'permissions',
            width: 90,
            render: (p: string[]) => p.length,
          },
          {
            title: '系统角色',
            dataIndex: 'isSystem',
            width: 100,
            render: (s: boolean) => (s ? <Tag>系统</Tag> : <Tag color="cyan">自定义</Tag>),
          },
          canWrite
            ? {
                title: '操作',
                width: 160,
                render: (_: unknown, r: Role) => (
                  <Space>
                    <a onClick={() => openEdit(r)}>编辑权限</a>
                    {!r.isSystem && (
                      <Popconfirm title="确认删除?" onConfirm={() => remove(r.id)}>
                        <a style={{ color: '#cf1322' }}>删除</a>
                      </Popconfirm>
                    )}
                  </Space>
                ),
              }
            : { title: '操作', width: 1, render: () => null },
        ]}
      />

      <Modal
        title={editing ? `编辑角色: ${editing.name}` : '新增角色'}
        open={modalOpen}
        onOk={submit}
        onCancel={() => setModalOpen(false)}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="角色名" rules={[{ required: !editing }]}>
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item label="权限分配">
            <Transfer
              dataSource={perms.map((p) => ({ key: p.code, title: `${p.name} (${p.code})`, group: p.group }))}
              targetKeys={targetKeys}
              onChange={(keys) => setTargetKeys(keys as string[])}
              render={(item) => item.title}
              listStyle={{ width: 260, height: 320 }}
              titles={['可选', '已分配']}
              showSearch
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

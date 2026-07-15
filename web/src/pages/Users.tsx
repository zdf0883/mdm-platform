import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Space, Input, Modal, Form, Select, Switch, Popconfirm, Tag, App as AntdApp,
} from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { userApi, roleApi } from '../api/endpoints';
import type { User, Role } from '../api/types';
import { useAuth } from '../store/auth';
import dayjs from 'dayjs';
import type { JSX } from 'react';

export default function Users(): JSX.Element {
  const [data, setData] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('user:write'));

  const load = useCallback(() => {
    setLoading(true);
    userApi
      .list({ page, pageSize, q })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, q]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    roleApi.list().then(setRoles);
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true });
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    form.setFieldsValue({
      username: u.username,
      email: u.email,
      fullName: u.fullName,
      roleId: u.roleId,
      department: u.department,
      phone: u.phone,
      enabled: u.enabled,
    });
    setModalOpen(true);
  };

  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        const patch = { ...values };
        if (!patch.password) delete patch.password;
        delete patch.username;
        await userApi.update(editing.id, patch);
        message.success('已更新');
      } else {
        await userApi.create(values);
        message.success('已创建');
      }
      setModalOpen(false);
      load();
    } catch {
      /* validation or interceptor */
    }
  };

  const remove = async (id: number) => {
    await userApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="搜索用户名/邮箱/姓名"
          allowClear
          onSearch={(v) => {
            setPage(1);
            setQ(v);
          }}
          style={{ width: 260 }}
        />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增用户
          </Button>
        )}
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
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: '用户名', dataIndex: 'username' },
          { title: '姓名', dataIndex: 'fullName' },
          { title: '邮箱', dataIndex: 'email' },
          { title: '部门', dataIndex: 'department' },
          { title: '角色', dataIndex: ['role', 'name'], render: (n: string) => <Tag color="blue">{n}</Tag> },
          {
            title: '状态',
            dataIndex: 'enabled',
            render: (e: boolean) => (e ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag>),
          },
          {
            title: '最后登录',
            dataIndex: 'lastLoginAt',
            render: (t: string | null) => (t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'),
          },
          canWrite
            ? {
                title: '操作',
                width: 160,
                render: (_: unknown, r: User) => (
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
        title={editing ? '编辑用户' : '新增用户'}
        open={modalOpen}
        onOk={submit}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: !editing }]}>
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item name="password" label={editing ? '密码 (留空不修改)' : '密码'} rules={[{ required: !editing, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="fullName" label="姓名">
            <Input />
          </Form.Item>
          <Form.Item name="roleId" label="角色" rules={[{ required: true }]}>
            <Select options={roles.map((r) => ({ value: r.id, label: r.name }))} />
          </Form.Item>
          <Form.Item name="department" label="部门">
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="电话">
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

import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Space, Input, Select, Switch, Modal, Form, Tag, Popconfirm,
  Tabs, App as AntdApp,
} from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { keywordApi } from '../api/endpoints';
import type { Keyword, KeywordCategory, Severity } from '../api/types';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

const SEVERITY_COLORS: Record<Severity, string> = {
  LOW: 'blue',
  MEDIUM: 'gold',
  HIGH: 'orange',
  CRITICAL: 'red',
};

function KeywordTab(): JSX.Element {
  const [data, setData] = useState<Keyword[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [severity, setSeverity] = useState<string | undefined>();
  const [enabled, setEnabled] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [cats, setCats] = useState<KeywordCategory[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Keyword | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('keyword:write'));

  const load = useCallback(() => {
    setLoading(true);
    keywordApi
      .list({ page, pageSize, q, categoryId, severity, enabled })
      .then((res) => {
        setData(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, q, categoryId, severity, enabled]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    keywordApi.categories().then(setCats);
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ severity: 'MEDIUM', matchType: 'CONTAINS', enabled: true });
    setModalOpen(true);
  };
  const openEdit = (k: Keyword) => {
    setEditing(k);
    form.setFieldsValue({
      term: k.term,
      categoryId: k.categoryId,
      severity: k.severity,
      matchType: k.matchType,
      enabled: k.enabled,
      description: k.description,
    });
    setModalOpen(true);
  };

  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        await keywordApi.update(editing.id, values);
        message.success('已更新');
      } else {
        await keywordApi.create(values);
        message.success('已创建');
      }
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };

  const toggle = async (k: Keyword) => {
    await keywordApi.toggle(k.id);
    load();
  };
  const remove = async (id: number) => {
    await keywordApi.remove(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="搜索关键词"
          allowClear
          onSearch={(v) => {
            setPage(1);
            setQ(v);
          }}
          style={{ width: 220 }}
        />
        <Select
          allowClear
          placeholder="分类"
          style={{ width: 150 }}
          value={categoryId}
          onChange={(v) => {
            setPage(1);
            setCategoryId(v);
          }}
          options={cats.map((c) => ({ value: c.id, label: c.name }))}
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
        <Select
          allowClear
          placeholder="状态"
          style={{ width: 120 }}
          value={enabled}
          onChange={(v) => {
            setPage(1);
            setEnabled(v);
          }}
          options={[
            { value: 'true', label: '启用' },
            { value: 'false', label: '禁用' },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={load}>
          刷新
        </Button>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增关键词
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
          { title: 'ID', dataIndex: 'id', width: 60 },
          { title: '关键词', dataIndex: 'term' },
          { title: '分类', dataIndex: ['category', 'name'], render: (n: string) => (n ? <Tag>{n}</Tag> : '-') },
          {
            title: '严重级别',
            dataIndex: 'severity',
            width: 110,
            render: (s: Severity) => <Tag color={SEVERITY_COLORS[s]}>{s}</Tag>,
          },
          { title: '匹配方式', dataIndex: 'matchType', width: 110 },
          { title: '描述', dataIndex: 'description' },
          { title: '版本', dataIndex: 'version', width: 70 },
          {
            title: '启用',
            dataIndex: 'enabled',
            width: 90,
            render: (_: boolean, r: Keyword) =>
              canWrite ? <Switch checked={r.enabled} onChange={() => toggle(r)} /> : r.enabled ? '是' : '否',
          },
          canWrite
            ? {
                title: '操作',
                width: 130,
                render: (_: unknown, r: Keyword) => (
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
        title={editing ? '编辑关键词' : '新增关键词'}
        open={modalOpen}
        onOk={submit}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="term" label="关键词" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="categoryId" label="分类">
            <Select allowClear options={cats.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="severity" label="严重级别" rules={[{ required: true }]}>
            <Select options={(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Severity[]).map((s) => ({ value: s, label: s }))} />
          </Form.Item>
          <Form.Item name="matchType" label="匹配方式" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'CONTAINS', label: 'CONTAINS 包含' },
                { value: 'EXACT', label: 'EXACT 精确' },
                { value: 'REGEX', label: 'REGEX 正则' },
              ]}
            />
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

function CategoryTab(): JSX.Element {
  const [cats, setCats] = useState<KeywordCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KeywordCategory | null>(null);
  const [form] = Form.useForm();
  const { message } = AntdApp.useApp();
  const canWrite = useAuth((s) => s.hasPermission('keyword:write'));

  const load = () => {
    setLoading(true);
    keywordApi
      .categories()
      .then(setCats)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };
  const openEdit = (c: KeywordCategory) => {
    setEditing(c);
    form.setFieldsValue({ name: c.name, description: c.description });
    setModalOpen(true);
  };
  const submit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) await keywordApi.updateCategory(editing.id, values);
      else await keywordApi.createCategory(values);
      message.success('已保存');
      setModalOpen(false);
      load();
    } catch {
      /* ignore */
    }
  };
  const remove = async (id: number) => {
    await keywordApi.removeCategory(id);
    message.success('已删除');
    load();
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canWrite && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增分类
          </Button>
        )}
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={cats}
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: '分类名', dataIndex: 'name' },
          { title: '描述', dataIndex: 'description' },
          { title: '关键词数', dataIndex: 'keywordCount', width: 110 },
          canWrite
            ? {
                title: '操作',
                width: 130,
                render: (_: unknown, r: KeywordCategory) => (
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
      <Modal title={editing ? '编辑分类' : '新增分类'} open={modalOpen} onOk={submit} onCancel={() => setModalOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分类名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default function Keywords(): JSX.Element {
  return (
    <Tabs
      items={[
        { key: 'keywords', label: '关键词库', children: <KeywordTab /> },
        { key: 'categories', label: '分类管理', children: <CategoryTab /> },
      ]}
    />
  );
}

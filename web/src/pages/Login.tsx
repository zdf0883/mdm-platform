import { useState } from 'react';
import { Form, Input, Button, Typography, App as AntdApp } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/endpoints';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

export default function Login(): JSX.Element {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuth((s) => s.setAuth);
  const { message } = AntdApp.useApp();

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const result = await authApi.login(values.username, values.password);
      setAuth(result.token, result.user);
      message.success('登录成功');
      navigate('/dashboard');
    } catch {
      /* handled by interceptor */
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="login-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            MDM 管理后台
          </Typography.Title>
          <Typography.Text type="secondary">企业移动设备管理平台</Typography.Text>
        </div>
        <Form onFinish={onFinish} size="large" initialValues={{ username: 'admin', password: 'Admin@123' }}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名 Username" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码 Password" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登录 Login
            </Button>
          </Form.Item>
        </Form>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          默认管理员: admin / Admin@123
        </Typography.Text>
      </div>
    </div>
  );
}

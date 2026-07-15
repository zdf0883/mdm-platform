import { useState } from 'react';
import { Layout, Menu, Dropdown, Avatar, Space, Typography } from 'antd';
import {
  DashboardOutlined, UserOutlined, TeamOutlined, MobileOutlined,
  TagsOutlined, AlertOutlined, SafetyOutlined, SettingOutlined,
  FileTextOutlined, LogoutOutlined, AndroidOutlined, DownOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/auth';
import type { JSX } from 'react';

const { Header, Sider, Content } = Layout;

interface NavItem {
  key: string;
  icon: JSX.Element;
  label: string;
  perm?: string;
}

const NAV: NavItem[] = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘 Dashboard', perm: 'dashboard:read' },
  { key: '/devices', icon: <MobileOutlined />, label: '设备管理 Devices', perm: 'device:read' },
  { key: '/keywords', icon: <TagsOutlined />, label: '关键词 Keywords', perm: 'keyword:read' },
  { key: '/hits', icon: <AlertOutlined />, label: '命中记录 Hits', perm: 'hit:read' },
  { key: '/users', icon: <UserOutlined />, label: '用户管理 Users', perm: 'user:read' },
  { key: '/roles', icon: <TeamOutlined />, label: '角色权限 Roles', perm: 'role:read' },
  { key: '/policies', icon: <SafetyOutlined />, label: '策略管理 Policies', perm: 'policy:read' },
  { key: '/configs', icon: <SettingOutlined />, label: '配置管理 Configs', perm: 'config:read' },
  { key: '/app-versions', icon: <AndroidOutlined />, label: '版本管理 Versions', perm: 'config:read' },
  { key: '/logs', icon: <FileTextOutlined />, label: '系统日志 Logs', perm: 'log:read' },
];

export default function MainLayout(): JSX.Element {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, hasPermission } = useAuth();

  const items = NAV.filter((n) => !n.perm || hasPermission(n.perm)).map((n) => ({
    key: n.key,
    icon: n.icon,
    label: n.label,
  }));

  const userMenu = {
    items: [
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录 Logout',
        onClick: () => {
          logout();
          navigate('/login');
        },
      },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} theme="dark">
        <div className="logo">{collapsed ? 'MDM' : 'MDM 管理后台'}</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={items}
          onClick={(e) => navigate(e.key)}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            企业移动设备管理平台
          </Typography.Title>
          <Dropdown menu={userMenu}>
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} />
              <span>{user?.fullName || user?.username}</span>
              <Typography.Text type="secondary">({user?.role})</Typography.Text>
              <DownOutlined />
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ margin: 16 }}>
          <div style={{ padding: 16, background: '#fff', borderRadius: 8, minHeight: '100%' }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}

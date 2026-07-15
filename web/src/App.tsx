import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './store/auth';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Roles from './pages/Roles';
import Devices from './pages/Devices';
import Keywords from './pages/Keywords';
import KeywordHits from './pages/KeywordHits';
import Policies from './pages/Policies';
import Configs from './pages/Configs';
import Logs from './pages/Logs';
import AppVersions from './pages/AppVersions';
import { JSX } from 'react';

function RequireAuth({ children }: { children: JSX.Element }): JSX.Element {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App(): JSX.Element {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="roles" element={<Roles />} />
        <Route path="devices" element={<Devices />} />
        <Route path="keywords" element={<Keywords />} />
        <Route path="hits" element={<KeywordHits />} />
        <Route path="policies" element={<Policies />} />
        <Route path="configs" element={<Configs />} />
        <Route path="logs" element={<Logs />} />
        <Route path="app-versions" element={<AppVersions />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

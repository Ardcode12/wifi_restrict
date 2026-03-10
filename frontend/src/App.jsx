import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import DashboardHome from './pages/DashboardHome';
import UserManagement from './pages/UserManagement';
import BlockedWebsites from './pages/BlockedWebsites';
import Logs from './pages/Logs';
import ActiveSessions from './pages/ActiveSessions';
import { LayoutDashboard, Users, ShieldBan, ScrollText, Activity, LogOut, Wifi, ChevronLeft, ChevronRight } from 'lucide-react';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (requiredRole && user.role !== requiredRole && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const sidebarLinks = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
  { path: '/dashboard/users', label: 'Users', icon: Users, adminOnly: true },
  { path: '/dashboard/blocked', label: 'Blocked Sites', icon: ShieldBan, adminOnly: true },
  { path: '/dashboard/logs', label: 'Logs', icon: ScrollText, adminOnly: true },
  { path: '/dashboard/sessions', label: 'Sessions', icon: Activity, adminOnly: true },
];

const AdminLayout = ({ children }) => {
  const { logout, user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);

  const getPageTitle = () => {
    const current = sidebarLinks.find(l => l.path === location.pathname);
    return current ? current.label : 'Dashboard';
  };

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-[72px]' : 'w-64'} bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white flex flex-col transition-all duration-300 ease-in-out border-r border-slate-700/50`}>
        {/* Logo */}
        <div className={`flex items-center gap-3 p-4 border-b border-slate-700/50 ${collapsed ? 'justify-center' : ''}`}>
          <div className="p-2 bg-blue-600 rounded-lg flex-shrink-0 shadow-lg shadow-blue-600/20">
            <Wifi size={20} />
          </div>
          {!collapsed && (
            <div>
              <h1 className="font-bold text-sm tracking-wide">WiFi Admin</h1>
              <p className="text-[10px] text-slate-400 tracking-widest uppercase">Control Panel</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {sidebarLinks.map((link) => {
            if (link.adminOnly && user?.role !== 'admin') return null;
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group
                                    ${isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                  }
                                    ${collapsed ? 'justify-center' : ''}
                                `}
                title={collapsed ? link.label : ''}
              >
                <Icon size={18} className={`flex-shrink-0 ${isActive ? '' : 'group-hover:scale-110 transition-transform'}`} />
                {!collapsed && <span>{link.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-slate-700/50 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0) || user?.username?.charAt(0) || 'A'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold truncate">{user?.name || user?.username}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">{user?.role}</p>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            className={`flex items-center gap-3 w-full px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all ${collapsed ? 'justify-center' : ''}`}
            title="Logout"
          >
            <LogOut size={18} />
            {!collapsed && <span>Logout</span>}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 rounded-lg transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /><span>Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 shadow-sm flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">{getPageTitle()}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Logged in as</p>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">{user?.username}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.charAt(0) || user?.username?.charAt(0) || 'A'}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950">
          {children}
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={<ProtectedRoute><AdminLayout><DashboardHome /></AdminLayout></ProtectedRoute>} />
        <Route path="/dashboard/users" element={<ProtectedRoute requiredRole="admin"><AdminLayout><UserManagement /></AdminLayout></ProtectedRoute>} />
        <Route path="/dashboard/blocked" element={<ProtectedRoute requiredRole="admin"><AdminLayout><BlockedWebsites /></AdminLayout></ProtectedRoute>} />
        <Route path="/dashboard/logs" element={<ProtectedRoute requiredRole="admin"><AdminLayout><Logs /></AdminLayout></ProtectedRoute>} />
        <Route path="/dashboard/sessions" element={<ProtectedRoute requiredRole="admin"><AdminLayout><ActiveSessions /></AdminLayout></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

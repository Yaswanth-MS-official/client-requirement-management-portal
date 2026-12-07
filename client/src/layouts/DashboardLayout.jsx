import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  FolderKanban,
  FileText,
  CheckSquare,
  UsersRound,
  MessageSquare,
  FolderOpen,
  BarChart3,
  Bell,
  ShieldCheck,
  Settings,
  UserCircle,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Layers,
  Flag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import { Avatar } from '../components/ui/Avatar';
import api from '../services/api';

const NAV_BY_ROLE = {
  admin: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Clients', to: '/clients', icon: Briefcase },
    { label: 'Employees', to: '/employees', icon: Users },
    { label: 'Project Managers', to: '/managers', icon: UsersRound },
    { label: 'Departments', to: '/departments', icon: Building2 },
    { label: 'Projects', to: '/projects', icon: FolderKanban },
    { label: 'Requirements', to: '/requirements', icon: FileText },
    { label: 'Tasks', to: '/tasks', icon: CheckSquare },
    { label: 'Teams', to: '/teams', icon: UsersRound },
    { label: 'Documents', to: '/documents', icon: FolderOpen },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Activity Logs', to: '/activity-logs', icon: ShieldCheck },
    { label: 'Settings', to: '/settings', icon: Settings },
  ],
  manager: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'My Projects', to: '/projects', icon: FolderKanban },
    { label: 'Clients', to: '/clients', icon: Briefcase },
    { label: 'Requirements', to: '/requirements', icon: FileText },
    { label: 'Task Management', to: '/tasks', icon: CheckSquare },
    { label: 'Team Management', to: '/teams', icon: UsersRound },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Documents', to: '/documents', icon: FolderOpen },
    { label: 'Reports', to: '/reports', icon: BarChart3 },
    { label: 'Notifications', to: '/notifications', icon: Bell },
  ],
  employee: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'My Projects', to: '/projects', icon: FolderKanban },
    { label: 'My Tasks', to: '/tasks', icon: CheckSquare },
    { label: 'Documents', to: '/documents', icon: FolderOpen },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/notifications', icon: Bell },
  ],
  client: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'My Projects', to: '/projects', icon: FolderKanban },
    { label: 'Requirements', to: '/requirements', icon: FileText },
    { label: 'Milestones', to: '/milestones', icon: Flag },
    { label: 'Documents', to: '/documents', icon: FolderOpen },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/notifications', icon: Bell },
  ],
};

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { unreadNotifications, setUnreadNotifications } = useSocket();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api
      .get('/notifications?unreadOnly=true')
      .then((res) => setUnreadNotifications(res.data.data.unreadCount || 0))
      .catch(() => {});
  }, []);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.employee;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          {(!collapsed || isMobile) && (
            <span className="font-bold text-slate-900 dark:text-white truncate">ReqFlow</span>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Collapse sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              {item.to === '/notifications' && unreadNotifications > 0 && (!collapsed || isMobile) && (
                <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-rose-500 text-white">
                  {unreadNotifications}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
        <NavLink
          to="/profile"
          onClick={() => isMobile && setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`
          }
        >
          <UserCircle className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>My Profile</span>}
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen overflow-hidden flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-xl z-10">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {user?.role} Workspace
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>

            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Avatar src={user?.avatar} name={user?.name} size="sm" />
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[130px]">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                  {user?.jobTitle || user?.role}
                </p>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

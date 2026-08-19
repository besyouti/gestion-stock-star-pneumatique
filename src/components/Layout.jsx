import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, Truck, Users, ShoppingCart, ShoppingBag,
  Bell, BarChart3, Bot, Settings, ChevronLeft, ChevronRight,
  Menu, X, Search, Star, Zap, LogOut
} from 'lucide-react';
import { useStore } from '../store/useStore';
import ChatbotWidget from './ChatbotWidget';

const NAV_ITEMS = [
  {
    section: 'Principal',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Tableau de bord' },
    ]
  },
  {
    section: 'Gestion',
    items: [
      { to: '/products', icon: Package, label: 'Produits' },
      { to: '/suppliers', icon: Truck, label: 'Fournisseurs' },
      { to: '/customers', icon: Users, label: 'Clients' },
    ]
  },
  {
    section: 'Transactions',
    items: [
      { to: '/sales', icon: ShoppingCart, label: 'Ventes' },
      { to: '/purchases', icon: ShoppingBag, label: 'Achats' },
    ]
  },
  {
    section: 'Analytiques',
    items: [
      { to: '/alerts', icon: Bell, label: 'Alertes', badge: true },
      { to: '/reports', icon: BarChart3, label: 'Rapports' },
      { to: '/ai', icon: Bot, label: 'Assistant IA' },
    ]
  },
  {
    section: 'Système',
    items: [
      { to: '/settings', icon: Settings, label: 'Paramètres' },
    ]
  },
];

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const products = useStore(s => s.products);
  const user = useStore(s => s.user);
  const logout = useStore(s => s.logout);
  const lowStockCount = products.filter(p => p.stock <= p.threshold).length;

  const getPageTitle = () => {
    const map = {
      '/': 'Tableau de bord',
      '/products': 'Produits',
      '/suppliers': 'Fournisseurs',
      '/customers': 'Clients',
      '/sales': 'Ventes',
      '/purchases': 'Achats',
      '/alerts': 'Alertes & Notifications',
      '/reports': 'Rapports',
      '/ai': 'Assistant IA',
      '/settings': 'Paramètres',
    };
    return map[location.pathname] || 'Star Pneumatique';
  };

  return (
    <div className="app-layout">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo" style={{ padding: '0 12px' }}>
          <img src="/logo.png" alt="Star Pneumatique" style={{ height: '40px', objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none'; }} />
          <div className="sidebar-logo-text" style={{ marginLeft: 10 }}>
            <div className="sidebar-logo-title">Star</div>
            <div className="sidebar-logo-subtitle">Pneumatique</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((section) => (
            <div className="nav-section" key={section.section}>
              <div className="nav-section-title">{section.section}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <item.icon className="nav-icon" size={20} />
                  <span className="nav-text">{item.label}</span>
                  {item.badge && lowStockCount > 0 && (
                    <span className="nav-badge">{lowStockCount}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer" style={{ padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="sidebar-user" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="sidebar-avatar" style={{
              width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-primary))',
              color: 'white', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            {!collapsed && (
              <div className="sidebar-user-info" style={{ overflow: 'hidden' }}>
                <div className="sidebar-user-name" style={{ fontWeight: 600, fontSize: '13px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {user?.name || 'Administrateur'}
                </div>
                <div className="sidebar-user-role" style={{ fontSize: '11px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                  {user?.role || 'Accès total'}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={logout}
              title="Déconnexion"
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: 'none',
                color: '#EF4444',
                padding: '8px',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease'
              }}
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </aside>

      {/* Toggle Button */}
      <button
        className={`sidebar-toggle ${collapsed ? 'collapsed' : ''}`}
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Développer' : 'Réduire'}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Main Content */}
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Header */}
        <header className="header">
          {/* Mobile menu button */}
          <button
            className="btn-ghost header-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ display: 'none' }}
            id="mobile-menu-btn"
          >
            <Menu size={20} />
          </button>

          <div className="header-breadcrumb">
            <Zap size={16} color="var(--color-primary)" />
            <span className="header-breadcrumb-title">{getPageTitle()}</span>
          </div>

          {/* Search */}
          <div className="header-search">
            <Search size={15} color="var(--color-text-muted)" />
            <input placeholder="Rechercher..." />
          </div>

          <div className="header-actions">
            <NavLink to="/alerts">
              <button className="header-btn" title="Alertes">
                <Bell size={18} />
                {lowStockCount > 0 && <span className="notif-dot" />}
              </button>
            </NavLink>
            <NavLink to="/settings">
              <button className="header-btn" title="Paramètres">
                <Settings size={18} />
              </button>
            </NavLink>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-container fade-enter">
          {children}
        </main>
      </div>

      {/* Chatbot flottant — masqué sur la page Assistant IA (déjà en plein écran) */}
      {location.pathname !== '/ai' && <ChatbotWidget />}
    </div>
  );
}

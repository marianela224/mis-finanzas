import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Heart, LayoutDashboard, Receipt, PiggyBank, Target, LogOut, History } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

const Layout = () => {
  const { currentUser, coupleData, logout } = useAuth();

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={24} />, label: 'Dashboard' },
    { path: '/gastos', icon: <Receipt size={24} />, label: 'Gastos' },
    { path: '/ahorros', icon: <PiggyBank size={24} />, label: 'Ahorros' },
    { path: '/metas', icon: <Target size={24} />, label: 'Metas' },
    { path: '/historial', icon: <History size={24} />, label: 'Historial' },
  ];

  return (
    <div className="app-layout">
      {/* Sidebar / Bottom Nav */}
      <nav className="sidebar">
        <div className="logo-area">
          <div className="logo-icon">
            <Heart size={24} fill="white" color="white" />
          </div>
          <h1 className="app-title">Nuestra Finanza</h1>
        </div>
        
        <div className="user-greeting">
          Hola, <span>
            {coupleData
              ? (coupleData.person2 ? `${coupleData.person1} & ${coupleData.person2}` : coupleData.person1)
              : 'Cargando...'}
          </span>
        </div>

        <div className="nav-links">
          {navItems.map((item) => (
            <NavLink 
              key={item.path}
              to={item.path} 
              className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            >
              <div className="nav-icon">{item.icon}</div>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <button className="logout-btn" onClick={logout}>
          <LogOut size={24} />
          <span className="nav-label">Salir</span>
        </button>
      </nav>

      {/* Bottom Nav Mobile */}
      <nav className="bottom-nav">
        {navItems.map((item) => (
          <NavLink 
            key={item.path}
            to={item.path} 
            className={({ isActive }) => isActive ? 'bottom-item active' : 'bottom-item'}
            aria-label={item.label}
          >
            <div className="nav-icon">{item.icon}</div>
            <span className="bottom-label">{item.label}</span>
          </NavLink>
        ))}
        <button className="bottom-item logout-bottom" onClick={logout} aria-label="Salir">
          <div className="nav-icon"><LogOut size={24} /></div>
          <span className="bottom-label">Salir</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="main-content">
        <div className="page-wrapper">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;

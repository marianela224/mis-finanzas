import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Heart, LayoutDashboard, Receipt, PiggyBank, Target, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

const Layout = () => {
  const { currentUser, logout } = useAuth();

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={24} />, label: 'Dashboard' },
    { path: '/gastos', icon: <Receipt size={24} />, label: 'Gastos' },
    { path: '/ahorros', icon: <PiggyBank size={24} />, label: 'Ahorros' },
    { path: '/metas', icon: <Target size={24} />, label: 'Metas' },
  ];

  return (
    <div className="app-layout">
      {/* Sidebar / Bottom Nav */}
      <nav className="glass-panel sidebar">
        <div className="sidebar-header">
          <Heart className="heart-icon" size={32} fill="var(--primary-color)" color="var(--primary-color)" />
          <h1 className="app-title">Nuestra Finanza</h1>
        </div>
        
        <div className="user-greeting">
          Hola, <span>{currentUser?.name}</span>
        </div>

        <ul className="nav-links">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink 
                to={item.path} 
                className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
              >
                {item.icon}
                <span className="nav-label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <button className="logout-btn" onClick={logout}>
          <LogOut size={24} />
          <span className="nav-label">Salir</span>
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

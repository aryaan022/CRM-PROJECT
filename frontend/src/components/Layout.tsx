import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuth } from '../context/AuthContext';

export const Layout: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;

  // Determine current page header title
  const getHeaderTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard Overview';
    if (path.startsWith('/customers')) return 'Customer CRM Hub';
    if (path.startsWith('/products')) return 'Product & Inventory Stock';
    if (path.startsWith('/challans')) return 'Sales Challans Ledger';
    return 'Mini ERP Operations';
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-wrapper">
        <header className="main-header">
          <h2 className="header-title">{getHeaderTitle()}</h2>
          <div className="header-actions">
            <span className="text-sm font-semibold badge badge-primary">
              System Access: {user.role}
            </span>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

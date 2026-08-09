import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  FileText, 
  LogOut 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  // Filter menu items by role
  const showCustomers = ['Admin', 'Sales', 'Accounts'].includes(user.role);
  const showProducts = ['Admin', 'Warehouse', 'Sales', 'Accounts'].includes(user.role);
  const showChallans = ['Admin', 'Sales', 'Warehouse', 'Accounts'].includes(user.role);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">Operations Portal</div>
      </div>
      
      <nav className="sidebar-menu">
        <NavLink 
          to="/" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          end
        >
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        {showCustomers && (
          <NavLink 
            to="/customers" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Users size={18} />
            <span>Customers CRM</span>
          </NavLink>
        )}

        {showProducts && (
          <NavLink 
            to="/products" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Package size={18} />
            <span>Inventory Catalog</span>
          </NavLink>
        )}

        {showChallans && (
          <NavLink 
            to="/challans" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <FileText size={18} />
            <span>Sales Challans</span>
          </NavLink>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <span className="user-name">{user.username}</span>
          <span className="user-role">{user.role}</span>
        </div>
        <button className="btn btn-secondary text-sm" onClick={logout} style={{ width: '100%' }}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

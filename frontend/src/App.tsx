import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Customers } from './pages/Customers';
import { Products } from './pages/Products';
import { Challans } from './pages/Challans';
import { ChallanStudio } from './pages/ChallanStudio';

const ProtectedApp: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: 'var(--bg-app)'
      }}>
        <p className="font-semibold text-lg" style={{ color: 'var(--text-muted)' }}>
          Verifying session credentials...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Filter routes based on user role permissions (RBAC)
  const canAccessCustomers = ['Admin', 'Sales', 'Accounts'].includes(user.role);
  const canAccessProducts = ['Admin', 'Warehouse', 'Sales', 'Accounts'].includes(user.role);
  const canAccessChallans = ['Admin', 'Sales', 'Warehouse', 'Accounts'].includes(user.role);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        
        {canAccessCustomers && (
          <Route path="/customers" element={<Customers />} />
        )}
        
        {canAccessProducts && (
          <Route path="/products" element={<Products />} />
        )}
        
        {canAccessChallans && (
          <>
            <Route path="/challans" element={<Challans />} />
            {['Admin', 'Sales'].includes(user.role) && (
              <Route path="/challans/composer" element={<ChallanStudio />} />
            )}
          </>
        )}
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ProtectedApp />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

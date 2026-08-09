import React, { useEffect, useState } from 'react';
import { apiRequest, useAuth } from '../context/AuthContext';
import { 
  Users, 
  Package, 
  AlertTriangle, 
  Calendar, 
  FileText, 
  AlertOctagon, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface DashboardMetrics {
  totalCustomers: number;
  totalProducts: number;
  actionRequired: {
    lowStock: number;
    criticallyLow: number;
    draftChallans: number;
    followUpsToday: number;
  };
  recentChallans: any[];
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const data = await apiRequest('/dashboard');
        setMetrics(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <p className="font-semibold text-lg" style={{ color: 'var(--text-muted)' }}>Loading system dashboard...</p>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="alert alert-danger" style={{ margin: '1.5rem 0' }}>
        <span>{error || 'An error occurred while fetching metrics.'}</span>
      </div>
    );
  }

  const { actionRequired } = metrics;
  
  const showStockAlerts = ['Admin', 'Warehouse'].includes(user?.role || '');
  const showFollowUpAlerts = ['Admin', 'Sales'].includes(user?.role || '');
  const showDraftChallanAlerts = ['Admin', 'Sales', 'Accounts'].includes(user?.role || '');

  const hasActionItems = 
    (showStockAlerts && (actionRequired.criticallyLow > 0 || actionRequired.lowStock > 0)) || 
    (showFollowUpAlerts && actionRequired.followUpsToday > 0) || 
    (showDraftChallanAlerts && actionRequired.draftChallans > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Metrics Row */}
      <div className="grid grid-3">
        <div className="card stat-card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <div className="stat-icon" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <Users size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Customers</span>
            <span className="stat-value">{metrics.totalCustomers}</span>
          </div>
        </div>

        <div className="card stat-card" style={{ borderLeft: '4px solid var(--info)' }}>
          <div className="stat-icon" style={{ backgroundColor: 'var(--info-light)', color: 'var(--info)' }}>
            <Package size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Products Catalog</span>
            <span className="stat-value">{metrics.totalProducts}</span>
          </div>
        </div>

        <div className="card stat-card" style={{ borderLeft: '4px solid var(--success)' }}>
          <div className="stat-icon" style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
            <TrendingUp size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Operations Health</span>
            <span className="stat-value" style={{ fontSize: '1.4rem', fontWeight: 600 }}>Active</span>
          </div>
        </div>
      </div>

      {/* Action Required & Recent Activity */}
      <div className="grid grid-2">
        {/* Action Items */}
        <div className="card" style={{ gap: '1.25rem' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />
              <span>Action Required</span>
            </h3>
            <span className="badge badge-warning">Priority Alerts</span>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {showStockAlerts && actionRequired.criticallyLow > 0 && (
              <div className="alert alert-danger" style={{ padding: '14px', borderRadius: 'var(--radius-sm)' }}>
                <AlertOctagon size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <div>
                    <strong className="text-sm">Critically Low Stock Warning</strong>
                    <p className="text-xs" style={{ opacity: 0.95 }}>{actionRequired.criticallyLow} products have exactly 0 stock available.</p>
                  </div>
                  <Link to="/products?filter=low-stock" className="btn btn-secondary text-xs" style={{ padding: '6px 10px', color: 'var(--danger)', borderColor: 'var(--danger-light)' }}>
                    Restock
                  </Link>
                </div>
              </div>
            )}

            {showStockAlerts && actionRequired.lowStock > 0 && (
              <div className="alert alert-warning" style={{ padding: '14px', borderRadius: 'var(--radius-sm)' }}>
                <AlertTriangle size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <div>
                    <strong className="text-sm">Low-Stock Alert</strong>
                    <p className="text-xs" style={{ opacity: 0.95 }}>{actionRequired.lowStock} products are below their minimum threshold.</p>
                  </div>
                  <Link to="/products?filter=low-stock" className="btn btn-secondary text-xs" style={{ padding: '6px 10px', color: 'var(--warning)', borderColor: 'var(--warning-light)' }}>
                    View List
                  </Link>
                </div>
              </div>
            )}

            {showFollowUpAlerts && actionRequired.followUpsToday > 0 && (
              <div className="alert alert-info" style={{ padding: '14px', borderRadius: 'var(--radius-sm)' }}>
                <Calendar size={18} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <div>
                    <strong className="text-sm">Customer Follow-ups Due Today</strong>
                    <p className="text-xs" style={{ opacity: 0.95 }}>You have {actionRequired.followUpsToday} scheduled CRM follow-ups today.</p>
                  </div>
                  <Link to="/customers" className="btn btn-secondary text-xs" style={{ padding: '6px 10px', color: 'var(--info)', borderColor: 'var(--info-light)' }}>
                    Contact
                  </Link>
                </div>
              </div>
            )}

            {showDraftChallanAlerts && actionRequired.draftChallans > 0 && (
              <div className="alert alert-info" style={{ padding: '14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'hsl(220, 20%, 94%)', borderColor: 'var(--border)', color: 'var(--text-main)' }}>
                <FileText size={18} style={{ marginTop: '2px', flexShrink: 0, color: 'var(--text-muted)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <div>
                    <strong className="text-sm">Pending Draft Challans</strong>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>There are {actionRequired.draftChallans} sales challans saved as draft.</p>
                  </div>
                  <Link to="/challans?status=Draft" className="btn btn-secondary text-xs" style={{ padding: '6px 10px' }}>
                    Process
                  </Link>
                </div>
              </div>
            )}

            {!hasActionItems && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                <p className="text-sm">🎉 Excellent! No pending alerts or priority tasks required today.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Challans */}
        <div className="card" style={{ gap: '1.25rem' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} style={{ color: 'var(--primary)' }} />
              <span>Recent Sales Challans</span>
            </h3>
            <Link to="/challans" className="btn btn-secondary text-xs" style={{ padding: '6px 12px' }}>
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th style={{ padding: '8px 12px' }}>Challan #</th>
                  <th style={{ padding: '8px 12px' }}>Customer</th>
                  <th style={{ padding: '8px 12px' }}>Amount</th>
                  <th style={{ padding: '8px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {metrics.recentChallans.map((challan) => (
                  <tr key={challan.id}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                      <Link to={`/challans?open=${challan.id}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                        {challan.challanNumber}
                      </Link>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {challan.customer?.businessName || challan.customer?.name}
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 500 }}>
                      ₹{parseFloat(challan.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span className={`badge badge-${
                        challan.status === 'Confirmed' ? 'success' : 
                        challan.status === 'Draft' ? 'warning' : 'danger'
                      }`}>
                        {challan.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {metrics.recentChallans.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>
                      No challans recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

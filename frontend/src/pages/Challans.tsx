import React, { useEffect, useState } from 'react';
import { apiRequest, useAuth } from '../context/AuthContext';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  Search, 
  Plus, 
  FileText, 
  Calendar, 
  Printer, 
  CheckCircle, 
  AlertCircle, 
  X,
  Building,
  User,
  MapPin,
  Phone,
  Mail,
  FileSpreadsheet
} from 'lucide-react';

interface ChallanItem {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  unitPrice: string;
  quantity: number;
  subtotal: string;
}

interface Challan {
  id: number;
  challanNumber: string;
  customerId: number;
  totalQuantity: number;
  totalAmount: string;
  status: 'Draft' | 'Confirmed' | 'Cancelled';
  createdBy: number;
  confirmedBy: number | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: {
    name: string;
    mobile: string;
    email: string;
    businessName: string;
    gstNumber: string | null;
    address: string;
  };
  items?: ChallanItem[];
  creator?: {
    username: string;
    role: string;
  };
  confirmer?: {
    username: string;
    role: string;
  };
}

export const Challans: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // List states
  const [challans, setChallans] = useState<Challan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail Modal States
  const [selectedChallanId, setSelectedChallanId] = useState<number | null>(null);
  const [selectedChallan, setSelectedChallan] = useState<Challan | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const isSalesOrAdmin = ['Admin', 'Sales'].includes(user?.role || '');

  // Fetch list
  const fetchChallans = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: '10',
        status: statusFilter
      });
      const data = await apiRequest(`/challans?${queryParams.toString()}`);
      setChallans(data.challans);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch challan records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallans();
  }, [page, statusFilter]);

  // Open Detailed View
  const openDetailModal = async (challanId: number) => {
    setSelectedChallanId(challanId);
    setSearchParams({ open: String(challanId) }); // set URL parameter
    setModalLoading(true);
    setModalError(null);
    try {
      const data = await apiRequest(`/challans/${challanId}`);
      setSelectedChallan(data);
    } catch (err: any) {
      alert(err.message || 'Failed to load details.');
      closeDetailModal();
    } finally {
      setModalLoading(false);
    }
  };

  const closeDetailModal = () => {
    setSelectedChallanId(null);
    setSelectedChallan(null);
    setSearchParams({}); // clear URL params
  };

  // Check URL parameters on mount
  useEffect(() => {
    const openId = searchParams.get('open');
    if (openId) {
      const id = parseInt(openId, 10);
      if (!isNaN(id)) {
        openDetailModal(id);
      }
    }
  }, [searchParams]);

  // Confirm Draft Challan
  const handleConfirmChallan = async () => {
    if (!selectedChallan) return;
    setActionLoading(true);
    setModalError(null);
    try {
      await apiRequest(`/challans/${selectedChallan.id}/confirm`, {
        method: 'POST'
      });
      
      // Reload detail
      const refreshed = await apiRequest(`/challans/${selectedChallan.id}`);
      setSelectedChallan(refreshed);
      
      // Reload list
      fetchChallans();
      alert('Challan confirmed and inventory adjusted successfully.');
    } catch (err: any) {
      setModalError(err.message || 'Confirmation failed.');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel Draft Challan
  const handleCancelChallan = async () => {
    if (!selectedChallan) return;
    if (!window.confirm('Are you sure you want to cancel this draft challan? This is a terminal state.')) return;
    
    setActionLoading(true);
    setModalError(null);
    try {
      await apiRequest(`/challans/${selectedChallan.id}/cancel`, {
        method: 'POST'
      });
      
      // Reload detail
      const refreshed = await apiRequest(`/challans/${selectedChallan.id}`);
      setSelectedChallan(refreshed);
      
      // Reload list
      fetchChallans();
      alert('Challan cancelled.');
    } catch (err: any) {
      setModalError(err.message || 'Cancellation failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Action Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            style={{ width: '150px' }}
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {isSalesOrAdmin && (
          <Link to="/challans/composer" className="btn btn-primary">
            <Plus size={18} />
            <span>Compose Challan</span>
          </Link>
        )}
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <p className="font-semibold text-muted">Retrieving sales challans ledger...</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Challan Number</th>
                  <th>Date Created</th>
                  <th>Customer Company</th>
                  <th>Item Quantity</th>
                  <th>Total Price</th>
                  <th>Status</th>
                  <th className="no-print">Action</th>
                </tr>
              </thead>
              <tbody>
                {challans.map((challan) => (
                  <tr key={challan.id} style={{ cursor: 'pointer' }} onClick={() => openDetailModal(challan.id)}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{challan.challanNumber}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {new Date(challan.createdAt).toLocaleDateString()}
                    </td>
                    <td>{challan.customer?.businessName || challan.customer?.name}</td>
                    <td>{challan.totalQuantity} items</td>
                    <td style={{ fontWeight: 550 }}>
                      ₹{parseFloat(challan.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span className={`badge badge-${
                        challan.status === 'Confirmed' ? 'success' :
                        challan.status === 'Draft' ? 'warning' : 'danger'
                      }`}>
                        {challan.status}
                      </span>
                    </td>
                    <td className="no-print" onClick={(e) => e.stopPropagation()}>
                      <button 
                        className="btn btn-secondary text-xs" 
                        style={{ padding: '6px 10px', display: 'flex', gap: '4px' }}
                        onClick={() => openDetailModal(challan.id)}
                      >
                        <FileText size={13} />
                        <span>Invoice</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {challans.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No challans found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <span className="text-sm text-muted">
                Showing page {page} of {totalPages} ({total} challans total)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-secondary text-xs" 
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button 
                  className="btn btn-secondary text-xs" 
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Invoice Detail Modal */}
      {selectedChallanId !== null && (
        <div className="modal-backdrop no-print" onClick={closeDetailModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={20} />
                <span>Sales Challan Details</span>
              </h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                {!modalLoading && selectedChallan && (
                  <button className="btn btn-secondary text-sm" onClick={handlePrint} style={{ padding: '6px 12px' }}>
                    <Printer size={15} />
                    <span>Print / PDF</span>
                  </button>
                )}
                <button className="btn btn-secondary btn-icon" onClick={closeDetailModal} style={{ border: 'none' }}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {modalLoading || !selectedChallan ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem' }}>
                <p className="font-semibold text-muted">Retrieving invoice snapshot data...</p>
              </div>
            ) : (
              <div>
                <div className="modal-body printable-invoice-container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2rem' }}>
                  
                  {modalError && (
                    <div className="alert alert-danger" style={{ display: 'flex', gap: '8px' }}>
                      <AlertCircle size={18} style={{ flexShrink: 0 }} />
                      <span>{modalError}</span>
                    </div>
                  )}

                  {/* 1. Invoice Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--primary)', paddingBottom: '1.25rem', alignItems: 'flex-start' }}>
                    <div>
                      <h1 style={{ fontSize: '1.75rem', fontFamily: 'var(--font-display)', color: 'var(--primary)', fontWeight: 700, letterSpacing: '-0.02em' }}>
                        DISTRIBUTION ERP
                      </h1>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Wholesale & Distribution Logistics
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>DELIVERY CHALLAN</span>
                      <span className="font-semibold text-sm" style={{ color: 'var(--text-muted)' }}>Challan No: {selectedChallan.challanNumber}</span>
                      <span className="text-xs" style={{ color: 'var(--text-light)' }}>
                        Date: {new Date(selectedChallan.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* 2. Client Info */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', backgroundColor: 'hsl(220, 20%, 98%)', padding: '1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    <div>
                      <h4 className="text-xs font-bold" style={{ color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                        Issued To: (Customer CRM)
                      </h4>
                      <h3 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>
                        {selectedChallan.customer?.businessName}
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <User size={13} />
                          <span>Contact: {selectedChallan.customer?.name}</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Phone size={13} />
                          <span>Phone: {selectedChallan.customer?.mobile}</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Mail size={13} />
                          <span>Email: {selectedChallan.customer?.email}</span>
                        </span>
                        {selectedChallan.customer?.gstNumber && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FileSpreadsheet size={13} />
                            <span>GSTIN: <b>{selectedChallan.customer.gstNumber}</b></span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold" style={{ color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                        Delivery Address:
                      </h4>
                      <div style={{ display: 'flex', gap: '6px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <MapPin size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{selectedChallan.customer?.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Items list */}
                  <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
                    <table className="table" style={{ width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '40px', padding: '8px 10px' }}>#</th>
                          <th style={{ padding: '8px 10px' }}>Product description (Snapshot)</th>
                          <th style={{ width: '100px', padding: '8px 10px' }}>SKU</th>
                          <th style={{ width: '100px', padding: '8px 10px', textAlign: 'right' }}>Unit Price</th>
                          <th style={{ width: '80px', padding: '8px 10px', textAlign: 'center' }}>Qty</th>
                          <th style={{ width: '120px', padding: '8px 10px', textAlign: 'right' }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedChallan.items?.map((item, idx) => (
                          <tr key={item.id}>
                            <td style={{ padding: '10px', color: 'var(--text-light)', fontSize: '0.85rem' }}>{idx + 1}</td>
                            <td style={{ padding: '10px', fontWeight: 550 }}>{item.productName}</td>
                            <td style={{ padding: '10px', fontSize: '0.85rem' }}>{item.sku}</td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              ₹{parseFloat(item.unitPrice).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px', textAlign: 'center', fontWeight: 600 }}>{item.quantity}</td>
                            <td style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>
                              ₹{parseFloat(item.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 4. Totals Row */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '2px solid var(--border)', paddingTop: '1.25rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '220px', fontSize: '0.9rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Total Items Qty:</span>
                        <strong style={{ fontSize: '1.05rem' }}>{selectedChallan.totalQuantity} units</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--primary)' }}>Grand Total (INR):</span>
                        <strong style={{ fontSize: '1.2rem', color: 'var(--primary)' }}>
                          ₹{parseFloat(selectedChallan.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* 5. Signatures */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', marginTop: '2rem', borderTop: '1px dashed var(--border)', paddingTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <div>
                      <p>Prepared By: <b>{selectedChallan.creator?.username}</b> ({selectedChallan.creator?.role})</p>
                      <p>Date: {new Date(selectedChallan.createdAt).toLocaleDateString()} {new Date(selectedChallan.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    {selectedChallan.status === 'Confirmed' ? (
                      <div style={{ textAlign: 'right' }}>
                        <p>Confirmed By: <b>{selectedChallan.confirmer?.username}</b> ({selectedChallan.confirmer?.role})</p>
                        <p>Date: {selectedChallan.confirmedAt ? new Date(selectedChallan.confirmedAt).toLocaleDateString() : ''} {selectedChallan.confirmedAt ? new Date(selectedChallan.confirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <span className={`badge badge-${selectedChallan.status === 'Draft' ? 'warning' : 'danger'}`} style={{ fontSize: '0.85rem' }}>
                          Status: {selectedChallan.status}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer confirmation buttons (Only visible in modal footer for draft status + Sales/Admin role) */}
                {selectedChallan.status === 'Draft' && isSalesOrAdmin && (
                  <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '1rem 2rem' }}>
                    <button className="btn btn-danger" onClick={handleCancelChallan} disabled={actionLoading} style={{ marginRight: 'auto' }}>
                      Cancel Challan
                    </button>
                    <button className="btn btn-secondary" onClick={closeDetailModal} disabled={actionLoading}>
                      Close
                    </button>
                    <button className="btn btn-primary" onClick={handleConfirmChallan} disabled={actionLoading} style={{ backgroundColor: 'var(--success)' }}>
                      {actionLoading ? 'Confirming...' : 'Confirm Delivery'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

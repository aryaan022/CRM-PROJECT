import React, { useEffect, useState } from 'react';
import { apiRequest, useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  Search, 
  Building, 
  Package, 
  DollarSign, 
  AlertTriangle,
  CheckCircle,
  FileText,
  X 
} from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  businessName: string;
  mobile: string;
}

interface Product {
  id: number;
  name: string;
  sku: string;
  unitPrice: string;
  currentStock: number;
  warehouseLocation: string;
}

interface ChallanItemRow {
  productId: number;
  productName: string;
  sku: string;
  unitPrice: number;
  currentStock: number;
  quantity: number;
  subtotal: number;
}

export const ChallanStudio: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Master lists
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Selection states
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustPopover, setShowCustPopover] = useState(false);

  const [itemRows, setItemRows] = useState<ChallanItemRow[]>([
    { productId: 0, productName: '', sku: '', unitPrice: 0, currentStock: 0, quantity: 1, subtotal: 0 }
  ]);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const isEditable = ['Admin', 'Sales'].includes(user?.role || '');

  // Load master data on mount
  useEffect(() => {
    const loadMasterData = async () => {
      try {
        // Fetch all customers for search
        const custData = await apiRequest('/customers?limit=100');
        setCustomers(custData.customers);
        
        // Fetch all products for row selections
        const prodData = await apiRequest('/products?limit=100');
        setProducts(prodData.products);
      } catch (err: any) {
        setError(err.message || 'Failed to load master lookup data.');
      }
    };

    loadMasterData();
  }, []);

  // Filter customers for suggestions
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.businessName.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setSelectedCustomer(customer);
    setCustomerSearch(`${customer.businessName} (${customer.name})`);
    setShowCustPopover(false);
  };

  const handleAddRow = () => {
    setItemRows([
      ...itemRows,
      { productId: 0, productName: '', sku: '', unitPrice: 0, currentStock: 0, quantity: 1, subtotal: 0 }
    ]);
  };

  const handleRemoveRow = (index: number) => {
    const updated = [...itemRows];
    updated.splice(index, 1);
    setItemRows(updated.length === 0 ? [{ productId: 0, productName: '', sku: '', unitPrice: 0, currentStock: 0, quantity: 1, subtotal: 0 }] : updated);
  };

  const handleProductChange = (index: number, productId: number) => {
    const updated = [...itemRows];
    const product = products.find(p => p.id === productId);

    if (product) {
      updated[index] = {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        unitPrice: parseFloat(product.unitPrice),
        currentStock: product.currentStock,
        quantity: updated[index].quantity,
        subtotal: parseFloat(product.unitPrice) * updated[index].quantity
      };
    } else {
      updated[index] = {
        productId: 0,
        productName: '',
        sku: '',
        unitPrice: 0,
        currentStock: 0,
        quantity: 1,
        subtotal: 0
      };
    }
    setItemRows(updated);
  };

  const handleQtyChange = (index: number, qtyStr: string) => {
    const qty = parseInt(qtyStr, 10) || 0;
    const updated = [...itemRows];
    updated[index].quantity = qty;
    updated[index].subtotal = updated[index].unitPrice * qty;
    setItemRows(updated);
  };

  // Math totals
  const totalQuantity = itemRows.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = itemRows.reduce((sum, item) => sum + item.subtotal, 0);

  // Validate items for stock
  const hasStockErrors = itemRows.some(item => item.productId > 0 && item.quantity > item.currentStock);
  const isFormValid = selectedCustomerId !== null && itemRows.every(item => item.productId > 0 && item.quantity > 0);

  // Handle Save Draft
  const handleSaveDraft = async () => {
    if (!isFormValid) return;
    setLoading(true);
    setError(null);
    try {
      const payload = {
        customerId: selectedCustomerId,
        items: itemRows.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      };

      const challan = await apiRequest('/challans', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      alert(`Challan ${challan.challanNumber} saved as Draft.`);
      navigate('/challans');
    } catch (err: any) {
      setError(err.message || 'Failed to save draft challan.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger Confirm Flow
  const triggerConfirmFlow = () => {
    if (!isFormValid || hasStockErrors) return;
    setIsConfirmModalOpen(true);
  };

  // Run Confirmation Transaction (Create -> Confirm Sequence)
  const handleConfirmChallan = async () => {
    setLoading(true);
    setError(null);
    setIsConfirmModalOpen(false);

    try {
      const payload = {
        customerId: selectedCustomerId,
        items: itemRows.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      };

      // 1. Create Draft
      const challan = await apiRequest('/challans', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      // 2. Immediately Confirm
      await apiRequest(`/challans/${challan.id}/confirm`, {
        method: 'POST'
      });

      alert(`Challan ${challan.challanNumber} confirmed successfully and inventory stock updated!`);
      navigate('/challans');
    } catch (err: any) {
      setError(err.message || 'Transaction failed during confirmation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* State errors */}
      {error && (
        <div className="alert alert-danger" style={{ display: 'flex', gap: '8px' }}>
          <span>{error}</span>
        </div>
      )}

      {!isEditable && (
        <div className="alert alert-info">
          <span>You are logged in as {user?.role}. Only Sales and Admin roles have permission to generate sales challans.</span>
        </div>
      )}

      <div className="challan-grid">
        
        {/* Main Work Area */}
        <div className="card" style={{ gap: '1.5rem', flexGrow: 1 }}>
          <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
            <FileText size={20} style={{ color: 'var(--primary)' }} />
            <span>Sales Challan Composer</span>
          </h3>

          {/* 1. Customer Selection */}
          <div className="form-group" style={{ position: 'relative', marginBottom: 0 }}>
            <label className="form-label">Search Customer / Business *</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Type customer name or company..."
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setSelectedCustomerId(null);
                  setSelectedCustomer(null);
                  setShowCustPopover(true);
                }}
                onFocus={() => setShowCustPopover(true)}
                disabled={loading || !isEditable}
                style={{ paddingLeft: '38px' }}
              />
              <Building size={16} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-light)'
              }} />
            </div>

            {showCustPopover && customerSearch.trim() && (
              <div className="search-results-popover">
                {filteredCustomers.map(customer => (
                  <div 
                    key={customer.id} 
                    className="search-item"
                    onClick={() => handleSelectCustomer(customer)}
                  >
                    <strong>{customer.businessName}</strong> — {customer.name}
                  </div>
                ))}
                {filteredCustomers.length === 0 && (
                  <div style={{ padding: '12px', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No matching customer found.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Items Grid */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span className="form-label">Compose Product Rows *</span>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {itemRows.map((row, index) => {
                const isStockError = row.productId > 0 && row.quantity > row.currentStock;
                
                return (
                  <div key={index} style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '2.5fr 1fr 1fr 1fr 40px', 
                    gap: '12px', 
                    alignItems: 'start',
                    border: '1px solid var(--border)',
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isStockError ? 'var(--danger-light)' : 'transparent',
                    borderColor: isStockError ? 'hsl(346, 84%, 85%)' : 'var(--border)'
                  }}>
                    {/* Product Selection */}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <select
                        className="form-control"
                        value={row.productId}
                        onChange={(e) => handleProductChange(index, parseInt(e.target.value, 10))}
                        disabled={loading || !isEditable}
                      >
                        <option value={0}>Choose a Product...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                        ))}
                      </select>
                      {row.productId > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px 0 4px', fontSize: '0.75rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>SKU: <b>{row.sku}</b></span>
                          <span className={`font-semibold ${row.currentStock <= 5 ? 'color-danger' : 'text-success'}`} style={{ color: row.currentStock === 0 ? 'var(--danger)' : row.currentStock <= 5 ? 'var(--warning)' : 'var(--success)' }}>
                            Stock: {row.currentStock} avail
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Unit Price */}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <input
                        type="text"
                        className="form-control"
                        value={row.productId > 0 ? `₹${row.unitPrice.toFixed(2)}` : '—'}
                        disabled
                        style={{ textAlign: 'right' }}
                      />
                    </div>

                    {/* Quantity */}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={row.quantity}
                        onChange={(e) => handleQtyChange(index, e.target.value)}
                        disabled={loading || row.productId === 0 || !isEditable}
                        style={{ textAlign: 'center' }}
                      />
                      {isStockError && (
                        <span style={{ color: 'var(--danger)', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                          <AlertTriangle size={10} />
                          <span>Shortage!</span>
                        </span>
                      )}
                    </div>

                    {/* Subtotal */}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <input
                        type="text"
                        className="form-control"
                        value={row.productId > 0 ? `₹${row.subtotal.toFixed(2)}` : '—'}
                        disabled
                        style={{ textAlign: 'right', fontWeight: 500 }}
                      />
                    </div>

                    {/* Remove Row Button */}
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={() => handleRemoveRow(index)}
                      disabled={loading || !isEditable}
                      style={{ border: 'none', color: 'var(--text-light)', height: '38px', width: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>

            {isEditable && (
              <button 
                type="button" 
                className="btn btn-secondary text-xs" 
                onClick={handleAddRow}
                style={{ alignSelf: 'flex-start', marginTop: '4px', display: 'flex', gap: '6px' }}
                disabled={loading}
              >
                <Plus size={14} />
                <span>Add Product Item Row</span>
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Summary Pane */}
        <div className="card" style={{ height: 'fit-content', gap: '1.25rem' }}>
          <h4 style={{ fontSize: '1.05rem', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Challan Overview</h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Customer Business</span>
              <strong style={{ color: selectedCustomer ? 'var(--text-main)' : 'var(--text-light)' }}>
                {selectedCustomer?.businessName || 'Not Selected'}
              </strong>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Customer Contact</span>
              <span style={{ color: selectedCustomer ? 'var(--text-main)' : 'var(--text-light)' }}>
                {selectedCustomer?.name || '—'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '10px', marginTop: '4px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Total Product Qty</span>
              <strong style={{ fontSize: '1.05rem' }}>{totalQuantity} items</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Grand Total Amount</span>
              <strong style={{ fontSize: '1.2rem', color: 'var(--primary)' }}>
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </strong>
            </div>
          </div>

          {hasStockErrors && (
            <div className="alert alert-warning text-xs" style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><b>Inventory Shortage detected!</b> You cannot confirm a challan with quantities exceeding available warehouse stock levels. However, you may still save it as a <b>Draft</b>.</span>
            </div>
          )}

          {isEditable ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ width: '100%' }}
                onClick={handleSaveDraft}
                disabled={loading || !isFormValid}
              >
                Save as Draft
              </button>

              <button 
                type="button" 
                className="btn btn-primary" 
                style={{ width: '100%', display: 'flex', gap: '6px' }}
                onClick={triggerConfirmFlow}
                disabled={loading || !isFormValid || hasStockErrors}
              >
                <CheckCircle size={16} />
                <span>Confirm Delivery</span>
              </button>
            </div>
          ) : (
            <div className="alert alert-info text-xs" style={{ marginTop: '8px' }}>
              <span>Composer is view-only. Check sandbox log-in users for sales/admin roles.</span>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog Modal */}
      {isConfirmModalOpen && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle size={18} style={{ color: 'var(--success)' }} />
                <span>Confirm Sales Challan</span>
              </h3>
              <button className="btn btn-secondary btn-icon" onClick={() => setIsConfirmModalOpen(false)} style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p className="text-sm" style={{ color: 'var(--text-main)' }}>
                Are you sure you want to <b>Confirm</b> this delivery challan?
              </p>
              <ul className="text-xs" style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>Decreases physical product inventory stock.</li>
                <li>Writes audit ledger StockLog logs for all products.</li>
                <li>Transitions state status to terminal <b>Confirmed</b> status.</li>
              </ul>
              <div className="alert alert-info text-xs" style={{ display: 'flex', gap: '6px' }}>
                <span>This action runs inside a database transaction and cannot be reverted.</span>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsConfirmModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmChallan} style={{ backgroundColor: 'var(--success)' }}>
                Execute Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

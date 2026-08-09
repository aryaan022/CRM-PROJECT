import React, { useEffect, useState } from 'react';
import { apiRequest, useAuth } from '../context/AuthContext';
import { 
  Search, 
  Plus, 
  Package, 
  AlertTriangle, 
  Tag, 
  MapPin, 
  Activity, 
  Calendar,
  X,
  TrendingDown,
  TrendingUp,
  Sliders,
  Edit2
} from 'lucide-react';

interface StockLog {
  id: number;
  productId: number;
  quantityChanged: number;
  movementType: 'IN' | 'OUT';
  reason: string;
  referenceType: string | null;
  referenceId: string | null;
  createdBy: number;
  createdAt: string;
  creator?: {
    username: string;
    role: string;
  };
}

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  unitPrice: string;
  currentStock: number;
  minStockAlert: number;
  warehouseLocation: string;
  createdAt: string;
  updatedAt: string;
}

export const Products: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Drawer state
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Adjust Stock Modal State
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjustLoading, setAdjustLoading] = useState(false);

  // Product Form Modal State (Add / Edit)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'Add' | 'Edit'>('Add');
  const [formError, setFormError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formMinStock, setFormMinStock] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formInitialStock, setFormInitialStock] = useState('');

  const isEditable = ['Admin', 'Warehouse'].includes(user?.role || '');

  // Parse URL query filters (useful from dashboard links!)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('filter') === 'low-stock') {
      setLowStockFilter(true);
    }
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
        lowStock: String(lowStockFilter),
      });
      const data = await apiRequest(`/products?${queryParams.toString()}`);
      setProducts(data.products);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve products list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, lowStockFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  // Drawer Detail Fetch (Logs + Details)
  const openDetailsDrawer = async (productId: number) => {
    setSelectedProductId(productId);
    setDrawerLoading(true);
    try {
      const prodData = await apiRequest(`/products/${productId}`);
      setSelectedProduct(prodData);
      
      const logsData = await apiRequest(`/products/${productId}/logs`);
      setStockLogs(logsData);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch details.');
      setSelectedProductId(null);
    } finally {
      setDrawerLoading(false);
    }
  };

  const closeDetailsDrawer = () => {
    setSelectedProductId(null);
    setSelectedProduct(null);
    setStockLogs([]);
  };

  // Handle Stock Adjustment Submit
  const handleStockAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(adjustQty, 10);
    if (isNaN(qty) || qty === 0) {
      setAdjustError('Please enter a non-zero integer for the stock quantity.');
      return;
    }
    if (!adjustReason.trim()) {
      setAdjustError('Reason for stock adjustment is required.');
      return;
    }

    setAdjustLoading(true);
    setAdjustError(null);
    try {
      const updatedProduct = await apiRequest(`/products/${selectedProduct!.id}/stock-adjustment`, {
        method: 'POST',
        body: JSON.stringify({
          quantity: qty,
          reason: adjustReason.trim(),
        }),
      });

      // Update state
      setSelectedProduct(updatedProduct);
      
      // Reload logs
      const logsData = await apiRequest(`/products/${selectedProduct!.id}/logs`);
      setStockLogs(logsData);

      // Update in table
      setProducts(products.map(p => p.id === updatedProduct.id ? updatedProduct : p));
      
      // Close Modal
      setIsAdjustModalOpen(false);
      setAdjustQty('');
      setAdjustReason('');
      alert('Stock adjustment submitted successfully.');
    } catch (err: any) {
      setAdjustError(err.message || 'Adjustment failed.');
    } finally {
      setAdjustLoading(false);
    }
  };

  // Setup Form Modal for Add/Edit
  const openFormModal = (mode: 'Add' | 'Edit', product?: Product) => {
    setFormMode(mode);
    setFormError(null);
    if (mode === 'Edit' && product) {
      setFormName(product.name);
      setFormSku(product.sku);
      setFormCategory(product.category);
      setFormPrice(String(product.unitPrice));
      setFormMinStock(String(product.minStockAlert));
      setFormLocation(product.warehouseLocation);
      setFormInitialStock('');
    } else {
      setFormName('');
      setFormSku('');
      setFormCategory('');
      setFormPrice('');
      setFormMinStock('5');
      setFormLocation('');
      setFormInitialStock('0');
    }
    setIsFormModalOpen(true);
  };

  // Submit Product Add/Edit Form
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formSku || !formCategory || !formPrice || !formMinStock || !formLocation) {
      setFormError('All fields marked as required are mandatory.');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      let result;
      if (formMode === 'Add') {
        result = await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify({
            name: formName,
            sku: formSku,
            category: formCategory,
            unitPrice: parseFloat(formPrice),
            minStockAlert: parseInt(formMinStock, 10),
            warehouseLocation: formLocation,
            initialStock: parseInt(formInitialStock, 10) || 0,
          }),
        });
      } else {
        result = await apiRequest(`/products/${selectedProduct!.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: formName,
            sku: formSku,
            category: formCategory,
            unitPrice: parseFloat(formPrice),
            minStockAlert: parseInt(formMinStock, 10),
            warehouseLocation: formLocation,
          }),
        });

        // Update details in drawer if open
        if (selectedProduct && selectedProduct.id === result.id) {
          setSelectedProduct(result);
        }
      }

      setIsFormModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save product details.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Search & Filter Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '400px' }}>
          <div style={{ position: 'relative', flexGrow: 1 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '38px' }}
            />
            <Search size={16} style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-light)'
            }} />
          </div>
          <button type="submit" className="btn btn-secondary" style={{ padding: '10px 14px' }}>Search</button>
        </form>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 500, color: 'var(--text-muted)' }}>
            <input
              type="checkbox"
              checked={lowStockFilter}
              onChange={(e) => { setLowStockFilter(e.target.checked); setPage(1); }}
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <span>⚠️ Show Low-Stock Alerts</span>
          </label>

          {isEditable && (
            <button className="btn btn-primary" onClick={() => openFormModal('Add')}>
              <Plus size={18} />
              <span>Add Product</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <p className="font-semibold text-muted">Retrieving inventory catalog...</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU / Code</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Stock Level</th>
                  <th>Warehouse Location</th>
                  <th className="no-print">Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const isCritical = product.currentStock === 0;
                  const isLow = product.currentStock <= product.minStockAlert && !isCritical;
                  
                  return (
                    <tr key={product.id} style={{ cursor: 'pointer' }} onClick={() => openDetailsDrawer(product.id)}>
                      <td style={{ fontWeight: 600 }}>{product.sku}</td>
                      <td style={{ fontWeight: 500 }}>{product.name}</td>
                      <td>{product.category}</td>
                      <td style={{ fontWeight: 500 }}>
                        ₹{parseFloat(product.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <span className={`badge badge-${
                          isCritical ? 'danger' :
                          isLow ? 'warning' : 'success'
                        }`} style={{ fontWeight: 700, padding: '4px 12px' }}>
                          {product.currentStock} {isCritical ? '(Out)' : isLow ? '(Low)' : ''}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <MapPin size={13} />
                          <span>{product.warehouseLocation}</span>
                        </span>
                      </td>
                      <td className="no-print" onClick={(e) => e.stopPropagation()}>
                        <button 
                          className="btn btn-secondary text-xs" 
                          style={{ padding: '6px 10px', display: 'flex', gap: '4px' }}
                          onClick={() => openDetailsDrawer(product.id)}
                        >
                          <Activity size={13} />
                          <span>Ledger</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No products found matching the criteria.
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
                Showing page {page} of {totalPages} ({total} products total)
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

      {/* Product Detail & Ledger Drawer */}
      {selectedProductId !== null && (
        <div className="drawer-backdrop" onClick={closeDetailsDrawer}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>
                  {drawerLoading ? 'Loading Catalog Item...' : selectedProduct?.name}
                </h3>
                {!drawerLoading && selectedProduct && (
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    SKU: {selectedProduct.sku}
                  </span>
                )}
              </div>
              <button className="btn btn-secondary btn-icon" onClick={closeDetailsDrawer} style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            {drawerLoading || !selectedProduct ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexGrow: 1 }}>
                <p className="font-semibold text-muted">Retrieving ledger log history...</p>
              </div>
            ) : (
              <div className="drawer-content">
                {/* Details Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-info" style={{ display: 'flex', gap: '4px' }}>
                      <Tag size={12} />
                      <span>{selectedProduct.category}</span>
                    </span>
                    <span className={`badge badge-${
                      selectedProduct.currentStock === 0 ? 'danger' :
                      selectedProduct.currentStock <= selectedProduct.minStockAlert ? 'warning' : 'success'
                    }`} style={{ fontWeight: 700 }}>
                      Current Stock: {selectedProduct.currentStock}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '4px' }}>
                    <div>
                      <span className="form-label" style={{ fontSize: '0.75rem' }}>Unit Selling Price</span>
                      <p className="font-semibold" style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>
                        ₹{parseFloat(selectedProduct.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <span className="form-label" style={{ fontSize: '0.75rem' }}>Warehouse Location</span>
                      <p className="font-semibold" style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: 'var(--text-light)' }} />
                        <span>{selectedProduct.warehouseLocation}</span>
                      </p>
                    </div>
                    <div>
                      <span className="form-label" style={{ fontSize: '0.75rem' }}>Min Alert Threshold</span>
                      <p className="text-sm font-semibold">{selectedProduct.minStockAlert} units</p>
                    </div>
                  </div>

                  {isEditable && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                      <button 
                        className="btn btn-secondary text-xs" 
                        style={{ display: 'flex', gap: '6px', padding: '8px 12px' }}
                        onClick={() => openFormModal('Edit', selectedProduct)}
                      >
                        <Edit2 size={12} />
                        <span>Edit Product Info</span>
                      </button>

                      <button 
                        className="btn btn-primary text-xs" 
                        style={{ display: 'flex', gap: '6px', padding: '8px 12px' }}
                        onClick={() => {
                          setAdjustQty('');
                          setAdjustReason('');
                          setAdjustError(null);
                          setIsAdjustModalOpen(true);
                        }}
                      >
                        <Sliders size={12} />
                        <span>Adjust Stock Level</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Stock Movement Logs */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1 }}>
                  <h4 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Activity size={16} />
                    <span>Stock Movement Ledger</span>
                  </h4>

                  <div className="timeline" style={{ marginTop: '10px' }}>
                    {stockLogs.map((log) => {
                      const isAddition = log.movementType === 'IN';
                      
                      return (
                        <div className="timeline-item" key={log.id}>
                          <div className="timeline-dot" style={{ 
                            backgroundColor: isAddition ? 'var(--success-light)' : 'var(--danger-light)',
                            borderColor: isAddition ? 'var(--success)' : 'var(--danger)'
                          }}>
                            {isAddition ? (
                              <TrendingUp size={12} style={{ color: 'var(--success)' }} />
                            ) : (
                              <TrendingDown size={12} style={{ color: 'var(--danger)' }} />
                            )}
                          </div>
                          
                          <div className="timeline-body">
                            <div className="timeline-meta">
                              <span style={{ fontWeight: 700, color: isAddition ? 'var(--success)' : 'var(--danger)', fontSize: '0.9rem' }}>
                                {isAddition ? '+' : ''}{log.quantityChanged} units
                              </span>
                              <span>
                                {new Date(log.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-main)' }}>{log.reason}</p>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-light)', marginTop: '4px' }}>
                              <span>Ref: {log.referenceType} ({log.referenceId || 'N/A'})</span>
                              <span>By: {log.creator?.username || 'System'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {stockLogs.length === 0 && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem' }}>
                        No inventory log logs found for this product.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {isAdjustModalOpen && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} />
                <span>Adjust Stock: {selectedProduct?.name}</span>
              </h3>
              <button className="btn btn-secondary btn-icon" onClick={() => setIsAdjustModalOpen(false)} style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleStockAdjustmentSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {adjustError && (
                  <div className="alert alert-danger" style={{ marginBottom: 0 }}>
                    <span>{adjustError}</span>
                  </div>
                )}

                <div className="alert alert-info text-xs" style={{ display: 'flex', gap: '8px' }}>
                  <span>To add stock, enter a positive number (e.g. <b>50</b>). To remove stock, enter a negative number (e.g. <b>-10</b>).</span>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Quantity Change *</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="e.g. 25 or -5"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    required
                    disabled={adjustLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Reason for Adjustment *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Delivery from Supplier, Damaged item correction"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    required
                    disabled={adjustLoading}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsAdjustModalOpen(false)} disabled={adjustLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={adjustLoading}>
                  {adjustLoading ? 'Submitting...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Information Form Modal (Add / Edit) */}
      {isFormModalOpen && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={18} />
                <span>{formMode === 'Add' ? 'Add New Product to Catalog' : 'Edit Product Information'}</span>
              </h3>
              <button className="btn btn-secondary btn-icon" onClick={() => setIsFormModalOpen(false)} style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                {formError && (
                  <div className="alert alert-danger" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                  <label className="form-label">Product Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Coca Cola 500ml"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">SKU / Unique Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. COKE-500"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    required
                    disabled={formLoading || formMode === 'Edit'} // lock SKU on edit
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Beverages"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Unit Price (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    placeholder="e.g. 40.00"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Min Stock Threshold Alert *</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="5"
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(e.target.value)}
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Warehouse Shelf / Location *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Aisle A-1"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    required
                    disabled={formLoading}
                  />
                </div>

                {formMode === 'Add' && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Initial Stock Level (Optional)</label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="0"
                      value={formInitialStock}
                      onChange={(e) => setFormInitialStock(e.target.value)}
                      disabled={formLoading}
                    />
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsFormModalOpen(false)} disabled={formLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>
                  {formLoading ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

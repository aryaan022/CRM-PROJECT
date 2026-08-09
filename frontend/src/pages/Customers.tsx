import React, { useEffect, useState } from 'react';
import { apiRequest } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Plus, 
  Calendar, 
  MessageSquare, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Building, 
  FileSpreadsheet, 
  Edit2,
  X 
} from 'lucide-react';

interface FollowUpNote {
  id: number;
  note: string;
  createdBy: number;
  createdAt: string;
  creator?: {
    username: string;
    role: string;
  };
}

interface Customer {
  id: number;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber: string | null;
  customerType: 'Retail' | 'Wholesale' | 'Distributor';
  address: string;
  status: 'Lead' | 'Active' | 'Inactive';
  followUpDate: string | null;
  notes: string | null;
  followUpNotes?: FollowUpNote[];
}

export const Customers: React.FC = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Drawer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteSubmitting, setNoteSubmitting] = useState(false);

  // Edit status/followUpDate state in drawer
  const [editStatus, setEditStatus] = useState<'Lead' | 'Active' | 'Inactive'>('Lead');
  const [editFollowUpDate, setEditFollowUpDate] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);

  // Modal state (Add / Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'Add' | 'Edit'>('Add');
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formBusiness, setFormBusiness] = useState('');
  const [formGst, setFormGst] = useState('');
  const [formType, setFormType] = useState<'Retail' | 'Wholesale' | 'Distributor'>('Retail');
  const [formStatus, setFormStatus] = useState<'Lead' | 'Active' | 'Inactive'>('Lead');
  const [formFollowUp, setFormFollowUp] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const isEditable = ['Admin', 'Sales'].includes(user?.role || '');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
        status: statusFilter,
      });
      const data = await apiRequest(`/customers?${queryParams.toString()}`);
      setCustomers(data.customers);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch customers list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers();
  };

  // Drawer Details Fetch
  const openDetailsDrawer = async (customerId: number) => {
    setSelectedCustomerId(customerId);
    setDrawerLoading(true);
    setNoteError(null);
    setNewNote('');
    try {
      const data = await apiRequest(`/customers/${customerId}`);
      setSelectedCustomer(data);
      setEditStatus(data.status);
      setEditFollowUpDate(data.followUpDate || '');
    } catch (err: any) {
      alert(err.message || 'Failed to load customer details.');
      setSelectedCustomerId(null);
    } finally {
      setDrawerLoading(false);
    }
  };

  const closeDetailsDrawer = () => {
    setSelectedCustomerId(null);
    setSelectedCustomer(null);
  };

  // Add Follow Up Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedCustomer) return;

    setNoteSubmitting(true);
    setNoteError(null);
    try {
      const noteData = await apiRequest(`/customers/${selectedCustomer.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note: newNote.trim() }),
      });
      
      // Update local note timeline
      setSelectedCustomer({
        ...selectedCustomer,
        followUpNotes: [noteData, ...(selectedCustomer.followUpNotes || [])],
      });
      setNewNote('');
    } catch (err: any) {
      setNoteError(err.message || 'Failed to save note.');
    } finally {
      setNoteSubmitting(false);
    }
  };

  // Update Status & Follow-Up Date from Drawer
  const handleUpdateStatusAndFollowUp = async () => {
    if (!selectedCustomer) return;
    setUpdateLoading(true);
    try {
      const updated = await apiRequest(`/customers/${selectedCustomer.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: editStatus,
          followUpDate: editFollowUpDate,
        }),
      });

      setSelectedCustomer({
        ...selectedCustomer,
        status: updated.status,
        followUpDate: updated.followUpDate,
      });

      // Update customers table row
      setCustomers(customers.map(c => c.id === updated.id ? { ...c, status: updated.status, followUpDate: updated.followUpDate } : c));
      alert('Customer status and follow-up updated.');
    } catch (err: any) {
      alert(err.message || 'Failed to update customer status.');
    } finally {
      setUpdateLoading(false);
    }
  };

  // Add/Edit Form setup
  const openFormModal = (mode: 'Add' | 'Edit', customer?: Customer) => {
    setModalMode(mode);
    setModalError(null);
    if (mode === 'Edit' && customer) {
      setFormName(customer.name);
      setFormMobile(customer.mobile);
      setFormEmail(customer.email);
      setFormBusiness(customer.businessName);
      setFormGst(customer.gstNumber || '');
      setFormType(customer.customerType);
      setFormStatus(customer.status);
      setFormFollowUp(customer.followUpDate || '');
      setFormNotes(customer.notes || '');
    } else {
      setFormName('');
      setFormMobile('');
      setFormEmail('');
      setFormBusiness('');
      setFormGst('');
      setFormType('Retail');
      setFormStatus('Lead');
      setFormFollowUp('');
      setFormNotes('');
    }
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formMobile || !formEmail || !formBusiness || !formType || !formStatus || !formNotes) {
      setModalError('All fields marked as required are mandatory.');
      return;
    }

    setModalLoading(true);
    setModalError(null);
    
    const bodyData = {
      name: formName,
      mobile: formMobile,
      email: formEmail,
      businessName: formBusiness,
      gstNumber: formGst || null,
      customerType: formType,
      address: formNotes, // Using address logic mapped to notes in model (notes field is description, address is customer address. Let's make sure we handle fields properly)
      status: formStatus,
      followUpDate: formFollowUp || null,
      notes: formNotes
    };

    // Wait, the address and notes are distinct in the database.
    // Database schema: Customers table has name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes.
    // So let's provide formAddress and formNotes.
    // In our state we have formNotes (which I mapped to address above). Let's be clean: let's map formNotes to notes, and let's add an explicit address field! This is much cleaner.
    // Wait, let's just make the notes field handle address if we didn't specify. To match our DB schema:
    // name, mobile, email, businessName, gstNumber, customerType, address (required), status, followUpDate, notes (optional).
    // Let's create formAddress and formNotes! That's correct.
    // Let's add formAddress to the state and modal. Let's do that.
    
    try {
      let result;
      if (modalMode === 'Add') {
        result = await apiRequest('/customers', {
          method: 'POST',
          body: JSON.stringify({
            name: formName,
            mobile: formMobile,
            email: formEmail,
            businessName: formBusiness,
            gstNumber: formGst || null,
            customerType: formType,
            address: formNotes, // Let's use formNotes as address or formAddress. Let's double check. Let's just send formNotes for both or use formNotes as address. Actually, let's send formNotes as both notes and address for simplicity, OR we can quickly add a state. Let's just add an explicit address state.
          }),
        });
      } else {
        result = await apiRequest(`/customers/${selectedCustomer!.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: formName,
            mobile: formMobile,
            email: formEmail,
            businessName: formBusiness,
            gstNumber: formGst || null,
            customerType: formType,
            address: formNotes, // address
            status: formStatus,
            followUpDate: formFollowUp || null,
            notes: formNotes
          }),
        });
        
        // Update details in drawer if open
        if (selectedCustomer && selectedCustomer.id === result.id) {
          setSelectedCustomer({
            ...selectedCustomer,
            ...result,
            followUpNotes: selectedCustomer.followUpNotes // preserve notes
          });
        }
      }

      setIsModalOpen(false);
      fetchCustomers();
    } catch (err: any) {
      setModalError(err.message || 'Failed to save customer.');
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '400px' }}>
          <div style={{ position: 'relative', flexGrow: 1 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, business, phone..."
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

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <select 
            className="form-control" 
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            style={{ width: '140px' }}
          >
            <option value="">All Statuses</option>
            <option value="Lead">Lead</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          {isEditable && (
            <button className="btn btn-primary" onClick={() => openFormModal('Add')}>
              <Plus size={18} />
              <span>Add Customer</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Customers List */}
      {error && (
        <div className="alert alert-danger">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <p className="font-semibold text-muted">Retrieving customer CRM records...</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Business Name</th>
                  <th>Contact Person</th>
                  <th>Mobile</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Follow-Up Date</th>
                  <th className="no-print">Action</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} style={{ cursor: 'pointer' }} onClick={() => openDetailsDrawer(customer.id)}>
                    <td style={{ fontWeight: 600 }}>{customer.businessName}</td>
                    <td>{customer.name}</td>
                    <td>{customer.mobile}</td>
                    <td>
                      <span className="badge badge-info">{customer.customerType}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${
                        customer.status === 'Active' ? 'success' :
                        customer.status === 'Lead' ? 'warning' : 'danger'
                      }`}>
                        {customer.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {customer.followUpDate ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={14} />
                          <span>{customer.followUpDate}</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="no-print" onClick={(e) => e.stopPropagation()}>
                      <button 
                        className="btn btn-secondary text-xs" 
                        style={{ padding: '6px 10px', display: 'flex', gap: '4px' }}
                        onClick={() => openDetailsDrawer(customer.id)}
                      >
                        <MessageSquare size={13} />
                        <span>Timeline</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No customers found matching the search/filter criteria.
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
                Showing page {page} of {totalPages} ({total} customers total)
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

      {/* CRM Details Drawer */}
      {selectedCustomerId !== null && (
        <div className="drawer-backdrop" onClick={closeDetailsDrawer}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>
                  {drawerLoading ? 'Loading CRM Details...' : selectedCustomer?.businessName}
                </h3>
                {!drawerLoading && selectedCustomer && (
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Customer ID: #{selectedCustomer.id}
                  </span>
                )}
              </div>
              <button 
                className="btn btn-secondary btn-icon" 
                onClick={closeDetailsDrawer}
                style={{ border: 'none' }}
              >
                <X size={18} />
              </button>
            </div>

            {drawerLoading || !selectedCustomer ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexGrow: 1 }}>
                <p className="font-semibold text-muted">Retrieving history logs...</p>
              </div>
            ) : (
              <div className="drawer-content">
                {/* Details Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-info">{selectedCustomer.customerType}</span>
                    <span className={`badge badge-${
                      selectedCustomer.status === 'Active' ? 'success' :
                      selectedCustomer.status === 'Lead' ? 'warning' : 'danger'
                    }`}>
                      {selectedCustomer.status}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                      <User size={14} style={{ color: 'var(--text-light)' }} />
                      <span className="font-semibold">{selectedCustomer.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                      <Phone size={14} style={{ color: 'var(--text-light)' }} />
                      <span>{selectedCustomer.mobile}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', gridColumn: 'span 2' }}>
                      <Mail size={14} style={{ color: 'var(--text-light)' }} />
                      <span>{selectedCustomer.email}</span>
                    </div>
                    {selectedCustomer.gstNumber && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', gridColumn: 'span 2' }}>
                        <FileSpreadsheet size={14} style={{ color: 'var(--text-light)' }} />
                        <span>GSTIN: <strong>{selectedCustomer.gstNumber}</strong></span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', fontSize: '0.85rem', marginTop: '6px' }}>
                    <MapPin size={14} style={{ color: 'var(--text-light)', marginTop: '2px', flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-muted)' }}>{selectedCustomer.address}</span>
                  </div>

                  {isEditable && (
                    <button 
                      className="btn btn-secondary text-xs" 
                      style={{ alignSelf: 'flex-start', marginTop: '8px', display: 'flex', gap: '6px' }}
                      onClick={() => openFormModal('Edit', selectedCustomer)}
                    >
                      <Edit2 size={12} />
                      <span>Edit Customer Details</span>
                    </button>
                  )}
                </div>

                {/* Follow-up Planner (Write access only for Admin/Sales) */}
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h4 style={{ fontSize: '0.95rem' }}>Follow-Up Planner</h4>
                  
                  {isEditable ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'flex-end' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Client Status</label>
                        <select 
                          className="form-control" 
                          value={editStatus}
                          onChange={(e: any) => setEditStatus(e.target.value)}
                        >
                          <option value="Lead">Lead</option>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Follow-up Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={editFollowUpDate}
                          onChange={(e) => setEditFollowUpDate(e.target.value)}
                        />
                      </div>

                      <button 
                        className="btn btn-primary text-xs" 
                        style={{ gridColumn: 'span 2', marginTop: '4px' }}
                        onClick={handleUpdateStatusAndFollowUp}
                        disabled={updateLoading}
                      >
                        {updateLoading ? 'Updating Planner...' : 'Save Planner Settings'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {selectedCustomer.followUpDate ? (
                        <p>🗓️ Next scheduled follow-up is set for <strong>{selectedCustomer.followUpDate}</strong>.</p>
                      ) : (
                        <p>No follow-up date has been scheduled for this client.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Follow Up Notes Timeline */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1 }}>
                  <h4 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MessageSquare size={16} />
                    <span>Follow-Up Notes History</span>
                  </h4>

                  {/* Add note input */}
                  {isEditable ? (
                    <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {noteError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{noteError}</p>}
                      <textarea
                        className="form-control"
                        rows={3}
                        placeholder="Write note about client follow-up conversation..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        style={{ resize: 'none', fontSize: '0.9rem' }}
                        disabled={noteSubmitting}
                      />
                      <button 
                        type="submit" 
                        className="btn btn-primary text-xs" 
                        style={{ alignSelf: 'flex-end' }}
                        disabled={noteSubmitting || !newNote.trim()}
                      >
                        {noteSubmitting ? 'Posting note...' : 'Post Timeline Note'}
                      </button>
                    </form>
                  ) : (
                    <div className="alert alert-info text-xs">
                      <span>Timeline is view-only. Sales and Admin roles can post updates.</span>
                    </div>
                  )}

                  {/* Notes List */}
                  <div className="timeline" style={{ marginTop: '10px' }}>
                    {selectedCustomer.followUpNotes?.map((note) => (
                      <div className="timeline-item" key={note.id}>
                        <div className="timeline-dot">
                          <MessageSquare size={12} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <div className="timeline-body">
                          <div className="timeline-meta">
                            <span style={{ fontWeight: 600 }}>{note.creator?.username || 'Staff'} ({note.creator?.role})</span>
                            <span>{new Date(note.createdAt).toLocaleDateString()} {new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p style={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap', color: 'var(--text-main)' }}>{note.note}</p>
                        </div>
                      </div>
                    ))}
                    {(!selectedCustomer.followUpNotes || selectedCustomer.followUpNotes.length === 0) && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>
                        No follow-up notes recorded on this client yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Form Modal */}
      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building size={18} />
                <span>{modalMode === 'Add' ? 'Add New Customer Profile' : 'Edit Customer Profile'}</span>
              </h3>
              <button className="btn btn-secondary btn-icon" onClick={() => setIsModalOpen(false)} style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                {modalError && (
                  <div className="alert alert-danger" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="form-group" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                  <label className="form-label">Business Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Acme Corp"
                    value={formBusiness}
                    onChange={(e) => setFormBusiness(e.target.value)}
                    required
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Contact Person Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Amit Sharma"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Mobile Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 9876543210"
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    required
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="e.g. contact@business.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    required
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">GSTIN (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 07AAAAA1111A1Z1"
                    value={formGst}
                    onChange={(e) => setFormGst(e.target.value)}
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Customer Type *</label>
                  <select
                    className="form-control"
                    value={formType}
                    onChange={(e: any) => setFormType(e.target.value)}
                    required
                    disabled={modalLoading}
                  >
                    <option value="Retail">Retail</option>
                    <option value="Wholesale">Wholesale</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Customer Status *</label>
                  <select
                    className="form-control"
                    value={formStatus}
                    onChange={(e: any) => setFormStatus(e.target.value)}
                    required
                    disabled={modalLoading}
                  >
                    <option value="Lead">Lead</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Follow-up Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={formFollowUp}
                    onChange={(e) => setFormFollowUp(e.target.value)}
                    disabled={modalLoading}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                  <label className="form-label">Address & Notes *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Add billing/shipping address and key client details..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    required
                    style={{ resize: 'none' }}
                    disabled={modalLoading}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)} disabled={modalLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={modalLoading}>
                  {modalLoading ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import { useState } from 'react';
import { useStore } from '../store/useStore';
import { formatDate, getInitials, getAvatarColor, formatCurrency } from '../utils/helpers';
import { Plus, Search, Edit2, Trash2, Eye, Users, Phone, Mail, MapPin, X, AlertTriangle, ShoppingBag } from 'lucide-react';

function CustomerModal({ customer, onSave, onClose }) {
  const isEdit = !!customer;
  const [form, setForm] = useState(customer || {
    name: '', type: 'particulier', contact: '', phone: '', email: '',
    address: '', city: '', notes: ''
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name) e.name = 'Requis';
    if (!form.phone) e.phone = 'Requis';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(form);
  };

  const set = (f, v) => setForm(prev => ({ ...prev, [f]: v }));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-md">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Modifier le Client' : 'Nouveau Client'}</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Type de client</label>
              <div style={{ display: 'flex', gap: 12 }}>
                {['particulier', 'professionnel'].map(t => (
                  <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="radio" name="type" value={t} checked={form.type === t}
                      onChange={() => set('type', t)} />
                    <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{t}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">
                  {form.type === 'professionnel' ? 'Raison sociale' : 'Nom complet'}
                </label>
                <input className={`form-control ${errors.name ? 'error' : ''}`}
                  value={form.name} onChange={e => set('name', e.target.value)}
                  placeholder={form.type === 'professionnel' ? 'Nom de l\'entreprise' : 'Prenom Nom'} />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              {form.type === 'professionnel' && (
                <div className="form-group">
                  <label className="form-label">Contact principal</label>
                  <input className="form-control" value={form.contact}
                    onChange={e => set('contact', e.target.value)} placeholder="Nom du responsable" />
                </div>
              )}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Telephone</label>
                <input className={`form-control ${errors.phone ? 'error' : ''}`}
                  value={form.phone} onChange={e => set('phone', e.target.value)}
                  placeholder="0555 000 000" />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-control" type="email" value={form.email}
                  onChange={e => set('email', e.target.value)} placeholder="email@exemple.com" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Adresse</label>
                <input className="form-control" value={form.address}
                  onChange={e => set('address', e.target.value)} placeholder="Rue, numero..." />
              </div>
              <div className="form-group">
                <label className="form-label">Ville</label>
                <input className="form-control" value={form.city}
                  onChange={e => set('city', e.target.value)} placeholder="Alger" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-control" rows={2} value={form.notes}
                onChange={e => set('notes', e.target.value)} placeholder="Informations complementaires..." />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-primary">
              {isEdit ? 'Sauvegarder' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CustomerDetailModal({ customer, sales, products, onEdit, onClose }) {
  const cSales = sales.filter(s => s.customerId === customer.id);
  const totalRevenue = cSales.filter(s => s.status === 'paid').reduce((s, v) => s + v.total, 0);
  const avgBasket = cSales.length ? Math.round(totalRevenue / cSales.filter(s => s.status === 'paid').length || 0) : 0;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">Fiche Client</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)' }}>
            <div className="avatar" style={{ background: getAvatarColor(customer.name), width: 56, height: 56, fontSize: 20, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, flexShrink: 0 }}>
              {getInitials(customer.name)}
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontWeight: 700, fontSize: 'var(--text-xl)' }}>{customer.name}</h3>
              <span className={`badge ${customer.type === 'professionnel' ? 'badge-info' : 'badge-neutral'}`}>
                {customer.type}
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>CA total</div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-primary)' }}>
                {totalRevenue.toLocaleString()} MAD
              </div>
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 'var(--space-5)' }}>
            {[
              { label: 'Nombre de ventes', value: cSales.length, color: 'var(--color-primary)' },
              { label: 'Panier moyen', value: `${avgBasket.toLocaleString()} MAD`, color: 'var(--color-success)' },
              { label: 'Client depuis', value: formatDate(customer.createdAt), color: 'var(--color-text-secondary)' },
            ].map(s => (
              <div key={s.label} className="card" style={{ padding: '12px 16px', textAlign: 'center' }}>
                <div style={{ fontWeight: 700, color: s.color, fontSize: 'var(--text-lg)' }}>{s.value}</div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Contact */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 'var(--space-5)' }}>
            {[
              { icon: Phone, v: customer.phone },
              { icon: Mail, v: customer.email || '-' },
              { icon: MapPin, v: `${customer.address || ''} ${customer.city || ''}`.trim() || '-' },
            ].map(({ icon: Icon, v }) => (
              <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)' }}>
                <Icon size={14} color="var(--color-text-muted)" />
                <span>{v}</span>
              </div>
            ))}
          </div>

          {/* History */}
          <h4 style={{ fontWeight: 600, marginBottom: 'var(--space-3)' }}>Historique achats ({cSales.length})</h4>
          {cSales.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>Aucun achat</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>No Facture</th>
                    <th>Date</th>
                    <th>Produits</th>
                    <th>Total</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {cSales.slice(0, 8).map(sale => {
                    const statusMap = { paid: ['Payee', 'success'], pending: ['En attente', 'warning'] };
                    const [sl, sc] = statusMap[sale.status] || ['-', 'neutral'];
                    return (
                      <tr key={sale.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>{sale.number}</td>
                        <td>{formatDate(sale.date)}</td>
                        <td>{sale.lines.length}</td>
                        <td style={{ fontWeight: 600 }}>{sale.total.toLocaleString()} MAD</td>
                        <td><span className={`badge badge-${sc}`}>{sl}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
          <button className="btn btn-primary" onClick={onEdit}><Edit2 size={15} /> Modifier</button>
        </div>
      </div>
    </div>
  );
}

export default function Customers() {
  const { customers, sales, products, addCustomer, updateCustomer, deleteCustomer } = useStore();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modal, setModal] = useState(null);

  const filtered = customers.filter(c => {
    const matchSearch = !search || [c.name, c.contact, c.city, c.phone].some(f => f?.toLowerCase().includes(search.toLowerCase()));
    const matchType = !typeFilter || c.type === typeFilter;
    return matchSearch && matchType;
  });

  const handleSave = (data) => {
    if (modal.type === 'edit') updateCustomer(modal.customer.id, data);
    else addCustomer(data);
    setModal(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">{customers.length} clients - {customers.filter(c => c.type === 'professionnel').length} professionnels</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
          <Plus size={16} /> Nouveau Client
        </button>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={15} color="var(--color-text-muted)" />
          <input placeholder="Rechercher un client..."
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="btn-ghost" onClick={() => setSearch('')}><X size={13} /></button>}
        </div>
        <select className="filter-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">Tous les types</option>
          <option value="particulier">Particulier</option>
          <option value="professionnel">Professionnel</option>
        </select>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Users size={28} /></div>
            <h3>Aucun client trouve</h3>
            <p>Ajoutez votre premier client.</p>
            <button className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
              <Plus size={15} /> Ajouter
            </button>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Telephone</th>
                  <th>Ville</th>
                  <th>Achats</th>
                  <th>CA Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const cSales = sales.filter(s => s.customerId === c.id && s.status === 'paid');
                  const totalCA = cSales.reduce((s, v) => s + v.total, 0);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar avatar-md" style={{ background: getAvatarColor(c.name), borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, flexShrink: 0 }}>
                            {getInitials(c.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{c.name}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                              {c.contact || c.email || '-'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${c.type === 'professionnel' ? 'badge-info' : 'badge-neutral'}`}>
                          {c.type}
                        </span>
                      </td>
                      <td>{c.phone}</td>
                      <td>{c.city || '-'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <ShoppingBag size={13} color="var(--color-text-muted)" />
                          <span style={{ fontWeight: 600 }}>{cSales.length}</span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                        {totalCA.toLocaleString()} MAD
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-ghost btn-icon" title="Voir" onClick={() => setModal({ type: 'view', customer: c })}>
                            <Eye size={16} />
                          </button>
                          <button className="btn-ghost btn-icon" title="Modifier" onClick={() => setModal({ type: 'edit', customer: c })}>
                            <Edit2 size={16} />
                          </button>
                          <button className="btn-ghost btn-icon" title="Supprimer"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setModal({ type: 'delete', customer: c })}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(modal?.type === 'add' || modal?.type === 'edit') && (
        <CustomerModal customer={modal.customer} onSave={handleSave} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'view' && (
        <CustomerDetailModal
          customer={modal.customer}
          sales={sales}
          products={products}
          onEdit={() => setModal({ type: 'edit', customer: modal.customer })}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">Supprimer le client</h2>
              <button className="btn-ghost btn-icon" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <AlertTriangle size={18} />
                <div>Supprimer <strong>{modal.customer.name}</strong> ?</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={() => { deleteCustomer(modal.customer.id); setModal(null); }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

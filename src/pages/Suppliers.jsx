import { useState } from 'react';
import { useStore } from '../store/useStore';
import { formatDate, formatCurrency, getInitials, getAvatarColor, truncate } from '../utils/helpers';
import { Plus, Search, Edit2, Trash2, Eye, Truck, Phone, Mail, MapPin, X, AlertTriangle } from 'lucide-react';

function SupplierModal({ supplier, onSave, onClose }) {
  const isEdit = !!supplier;
  const [form, setForm] = useState(supplier || {
    name: '', contact: '', phone: '', email: '', address: '', city: '', rib: '', notes: ''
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
          <h2 className="modal-title">{isEdit ? 'Modifier le Fournisseur' : 'Nouveau Fournisseur'}</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Raison sociale</label>
              <input className={`form-control ${errors.name ? 'error' : ''}`}
                value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Nom de l'entreprise" />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact principal</label>
                <input className="form-control" value={form.contact}
                  onChange={e => set('contact', e.target.value)} placeholder="Nom du contact" />
              </div>
              <div className="form-group">
                <label className="form-label required">Telephone</label>
                <input className={`form-control ${errors.phone ? 'error' : ''}`}
                  value={form.phone} onChange={e => set('phone', e.target.value)}
                  placeholder="0555 000 000" />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-control" type="email" value={form.email}
                  onChange={e => set('email', e.target.value)} placeholder="email@exemple.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Ville</label>
                <input className="form-control" value={form.city}
                  onChange={e => set('city', e.target.value)} placeholder="Alger" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Adresse complete</label>
              <input className="form-control" value={form.address}
                onChange={e => set('address', e.target.value)} placeholder="Numero, Rue, Zone..." />
            </div>
            <div className="form-group">
              <label className="form-label">RIB / Coordonnees bancaires</label>
              <input className="form-control" value={form.rib}
                onChange={e => set('rib', e.target.value)} placeholder="BNx 000 000 ..." />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-control" rows={2} value={form.notes}
                onChange={e => set('notes', e.target.value)} placeholder="Notes internes..." />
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

function SupplierDetailModal({ supplier, purchases, products, onEdit, onClose }) {
  const supplierPurchases = purchases.filter(p => p.supplierId === supplier.id);
  const totalSpent = supplierPurchases.filter(p => p.status === 'received').reduce((s, p) => s + p.total, 0);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">Fiche Fournisseur</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)' }}>
            <div className="avatar avatar-lg" style={{ background: getAvatarColor(supplier.name), width: 56, height: 56, fontSize: 20 }}>
              {getInitials(supplier.name)}
            </div>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-xl)' }}>{supplier.name}</h3>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>{supplier.contact}</div>
            </div>
            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Total achats</div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-primary)' }}>
                {Number(totalSpent).toLocaleString()} MAD
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
            {[
              { icon: Phone, label: 'Telephone', value: supplier.phone },
              { icon: Mail, label: 'Email', value: supplier.email || '-' },
              { icon: MapPin, label: 'Adresse', value: supplier.address || '-' },
              { icon: MapPin, label: 'Ville', value: supplier.city || '-' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 36, height: 36, background: 'var(--color-primary-50)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={16} color="var(--color-primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{label}</div>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Purchase History */}
          <h4 style={{ fontWeight: 600, marginBottom: 'var(--space-3)' }}>
            Historique commandes ({supplierPurchases.length})
          </h4>
          {supplierPurchases.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>Aucune commande</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Date</th>
                    <th>Produits</th>
                    <th>Total</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierPurchases.slice(0, 8).map(p => {
                    const statusMap = { received: ['Recue', 'success'], partial: ['Partielle', 'warning'], pending: ['En attente', 'info'] };
                    const [sl, sc] = statusMap[p.status] || ['-', 'neutral'];
                    return (
                      <tr key={p.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>{p.number}</td>
                        <td>{formatDate(p.date)}</td>
                        <td>{p.lines.length}</td>
                        <td style={{ fontWeight: 600 }}>{Number(p.total).toLocaleString()} MAD</td>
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

export default function Suppliers() {
  const { suppliers, purchases, products, addSupplier, updateSupplier, deleteSupplier } = useStore();
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);

  const filtered = suppliers.filter(s =>
    !search || [s.name, s.contact, s.city, s.email].some(f => f?.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSave = (data) => {
    if (modal.type === 'edit') updateSupplier(modal.supplier.id, data);
    else addSupplier(data);
    setModal(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Fournisseurs</h1>
          <p className="page-subtitle">{suppliers.length} fournisseurs enregistres</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
          <Plus size={16} /> Nouveau Fournisseur
        </button>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={15} color="var(--color-text-muted)" />
          <input placeholder="Rechercher un fournisseur..."
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="btn-ghost" onClick={() => setSearch('')}><X size={13} /></button>}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Truck size={28} /></div>
            <h3>Aucun fournisseur</h3>
            <p>Ajoutez votre premier fournisseur.</p>
            <button className="btn btn-primary" onClick={() => setModal({ type: 'add' })}>
              <Plus size={15} /> Ajouter
            </button>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fournisseur</th>
                  <th>Contact</th>
                  <th>Telephone</th>
                  <th>Ville</th>
                  <th>Commandes</th>
                  <th>Total achats</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const sPurchases = purchases.filter(p => p.supplierId === s.id);
                  const total = sPurchases.filter(p => p.status === 'received').reduce((sum, p) => sum + p.total, 0);
                  return (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar avatar-md" style={{ background: getAvatarColor(s.name) }}>
                            {getInitials(s.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{s.name}</div>
                            {s.rib && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{s.rib}</div>}
                          </div>
                        </div>
                      </td>
                      <td>{s.contact || '-'}</td>
                      <td>
                        <a href={`tel:${s.phone}`} style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Phone size={13} /> {s.phone}
                        </a>
                      </td>
                      <td>{s.city || '-'}</td>
                      <td>
                        <span className="badge badge-info">{sPurchases.length}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{total.toLocaleString()} MAD</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-ghost btn-icon" title="Voir" onClick={() => setModal({ type: 'view', supplier: s })}>
                            <Eye size={16} />
                          </button>
                          <button className="btn-ghost btn-icon" title="Modifier" onClick={() => setModal({ type: 'edit', supplier: s })}>
                            <Edit2 size={16} />
                          </button>
                          <button className="btn-ghost btn-icon" title="Supprimer"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setModal({ type: 'delete', supplier: s })}>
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
        <SupplierModal supplier={modal.supplier} onSave={handleSave} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'view' && (
        <SupplierDetailModal
          supplier={modal.supplier}
          purchases={purchases}
          products={products}
          onEdit={() => setModal({ type: 'edit', supplier: modal.supplier })}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">Confirmer la suppression</h2>
              <button className="btn-ghost btn-icon" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <AlertTriangle size={18} />
                <div>Supprimer <strong>{modal.supplier.name}</strong> ?</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={() => { deleteSupplier(modal.supplier.id); setModal(null); }}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

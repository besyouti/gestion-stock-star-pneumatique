import { useState } from 'react';
import { useStore } from '../store/useStore';
import { formatDate, formatCurrency, formatDimension, getPurchaseStatus } from '../utils/helpers';
import { Plus, Search, X, Eye, Trash2, ShoppingBag, AlertTriangle, Check, Package } from 'lucide-react';

function PurchaseModal({ onSave, onClose }) {
  const { suppliers, products } = useStore();
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState([]);
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});

  const addLine = () => setLines(prev => [...prev, { productId: '', quantity: 1, unitPrice: 0, total: 0 }]);
  const removeLine = (idx) => setLines(prev => prev.filter((_, i) => i !== idx));

  const updateLine = (idx, field, value) => {
    setLines(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'productId') {
        const p = products.find(pr => pr.id === value);
        if (p) next[idx].unitPrice = p.price_buy;
      }
      next[idx].total = (Number(next[idx].quantity) || 0) * (Number(next[idx].unitPrice) || 0);
      return next;
    });
  };

  const total = lines.reduce((s, l) => s + (l.total || 0), 0);

  const validate = () => {
    const e = {};
    if (!supplierId) e.supplier = 'Selectionnez un fournisseur';
    if (lines.length === 0) e.lines = 'Ajoutez au moins un produit';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({
      supplierId,
      lines: lines.map(l => ({
        productId: l.productId,
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice),
        total: l.total,
      })),
      total,
      status: 'pending',
      expectedDate,
      notes,
    });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-xl">
        <div className="modal-header">
          <h2 className="modal-title">Nouveau Bon de Commande</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Fournisseur</label>
              <select className={`form-control ${errors.supplier ? 'error' : ''}`}
                value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                <option value="">-- Selectionner un fournisseur --</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {errors.supplier && <span className="form-error">{errors.supplier}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Date de livraison prevue</label>
              <input className="form-control" type="date" value={expectedDate}
                onChange={e => setExpectedDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ margin: 0 }}>Produits a commander</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}>
              <Plus size={13} /> Ajouter
            </button>
          </div>
          {errors.lines && <div className="form-error mb-2">{errors.lines}</div>}

          {lines.length === 0 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '2px dashed var(--color-border)', color: 'var(--color-text-muted)' }}>
              Cliquez sur "Ajouter" pour commencer
            </div>
          )}

          {lines.map((line, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 'var(--space-3)', alignItems: 'center', padding: 'var(--space-3)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-2)' }}>
              <select className="form-control" value={line.productId}
                onChange={e => updateLine(idx, 'productId', e.target.value)}>
                <option value="">-- Produit --</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.brand} {p.name} - {formatDimension(p.width, p.height, p.diameter)} (Stock: {p.stock})
                  </option>
                ))}
              </select>
              <input className="form-control" type="number" min="1" value={line.quantity}
                onChange={e => updateLine(idx, 'quantity', e.target.value)} placeholder="Qte" />
              <input className="form-control" type="number" value={line.unitPrice}
                onChange={e => updateLine(idx, 'unitPrice', e.target.value)} placeholder="Prix achat" />
              <div style={{ fontWeight: 700, textAlign: 'right', color: 'var(--color-primary)' }}>
                {formatCurrency(line.total)}
              </div>
              <button type="button" className="btn-ghost btn-icon" style={{ color: 'var(--color-danger)' }}
                onClick={() => removeLine(idx)}>
                <X size={16} />
              </button>
            </div>
          ))}

          {lines.length > 0 && (
            <div style={{ textAlign: 'right', marginTop: 'var(--space-3)', fontSize: 'var(--text-lg)', fontWeight: 700 }}>
              Total: <span style={{ color: 'var(--color-primary)' }}>{formatCurrency(total)}</span>
            </div>
          )}

          <div className="form-group mt-4">
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={notes}
              onChange={e => setNotes(e.target.value)} placeholder="Notes de commande..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            <ShoppingBag size={15} /> Creer le bon de commande
          </button>
        </div>
      </div>
    </div>
  );
}

function PurchaseDetailModal({ purchase, supplier, products, onReceive, onClose }) {
  const pLines = purchase.lines.map(l => ({
    ...l,
    product: products.find(p => p.id === l.productId),
  }));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">BC {purchase.number}</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-5)', padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Fournisseur</div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>{supplier?.name || '-'}</div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>Date: {formatDate(purchase.date)}</div>
              {purchase.expectedDate && (
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                  Livraison prevue: {formatDate(purchase.expectedDate)}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Statut</div>
              {(() => { const s = getPurchaseStatus(purchase.status); return <span className={`badge badge-${s.color}`}>{s.label}</span>; })()}
              <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-primary)', marginTop: 8 }}>
                {formatCurrency(purchase.total)}
              </div>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Dimensions</th>
                <th>Qte</th>
                <th>Prix achat</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {pLines.map((l, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{l.product ? `${l.product.brand} ${l.product.name}` : '-'}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--color-primary)' }}>
                    {l.product ? formatDimension(l.product.width, l.product.height, l.product.diameter) : '-'}
                  </td>
                  <td style={{ fontWeight: 600 }}>{l.quantity}</td>
                  <td>{formatCurrency(l.unitPrice)}</td>
                  <td style={{ fontWeight: 700 }}>{formatCurrency(l.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
          {purchase.status !== 'received' && (
            <button className="btn btn-success" onClick={onReceive}>
              <Check size={15} /> Marquer comme recue
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Purchases() {
  const { purchases, suppliers, products, addPurchase, receivePurchase, deletePurchase } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState(null);

  const filtered = purchases.filter(p => {
    const s = suppliers.find(su => su.id === p.supplierId);
    const matchSearch = !search || [p.number, s?.name].some(f => f?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalPending = purchases.filter(p => p.status === 'pending').reduce((s, p) => s + p.total, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Achats Fournisseurs</h1>
          <p className="page-subtitle">{purchases.length} commandes · {purchases.filter(p => p.status === 'pending').length} en attente</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'new' })}>
          <Plus size={16} /> Nouveau BC
        </button>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
        {[
          { label: 'Total commandes', value: purchases.length, color: 'var(--color-primary)' },
          { label: 'En attente', value: purchases.filter(p => p.status === 'pending').length, color: 'var(--color-warning)' },
          { label: 'Recues', value: purchases.filter(p => p.status === 'received').length, color: 'var(--color-success)' },
          { label: 'Montant en attente', value: `${totalPending.toLocaleString()} MAD`, color: 'var(--color-danger)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ fontWeight: 700, color: s.color, fontSize: 'var(--text-xl)', fontFamily: 'var(--font-display)' }}>{s.value}</div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={15} color="var(--color-text-muted)" />
          <input placeholder="Rechercher par N° ou fournisseur..."
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="btn-ghost" onClick={() => setSearch('')}><X size={13} /></button>}
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="pending">En attente</option>
          <option value="partial">Partielle</option>
          <option value="received">Recue</option>
        </select>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Package size={28} /></div>
            <h3>Aucune commande</h3>
            <p>Creez votre premier bon de commande.</p>
            <button className="btn btn-primary" onClick={() => setModal({ type: 'new' })}>
              <Plus size={15} /> Creer un BC
            </button>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>N° BC</th>
                  <th>Fournisseur</th>
                  <th>Date</th>
                  <th>Livraison prevue</th>
                  <th>Produits</th>
                  <th>Total</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const supplier = suppliers.find(s => s.id === p.supplierId);
                  const status = getPurchaseStatus(p.status);
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>{p.number}</td>
                      <td style={{ fontWeight: 500 }}>{supplier?.name || '-'}</td>
                      <td>{formatDate(p.date)}</td>
                      <td>{p.expectedDate ? formatDate(p.expectedDate) : '-'}</td>
                      <td><span className="badge badge-neutral">{p.lines.length}</span></td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(p.total)}</td>
                      <td><span className={`badge badge-${status.color}`}>{status.label}</span></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-ghost btn-icon" title="Voir" onClick={() => setModal({ type: 'view', purchase: p })}>
                            <Eye size={16} />
                          </button>
                          {p.status !== 'received' && (
                            <button className="btn-ghost btn-icon" title="Marquer recue"
                              style={{ color: 'var(--color-success)' }}
                              onClick={() => receivePurchase(p.id)}>
                              <Check size={16} />
                            </button>
                          )}
                          <button className="btn-ghost btn-icon" title="Supprimer"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setModal({ type: 'delete', purchase: p })}>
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

      {modal?.type === 'new' && <PurchaseModal onSave={(data) => { addPurchase(data); setModal(null); }} onClose={() => setModal(null)} />}
      {modal?.type === 'view' && (
        <PurchaseDetailModal
          purchase={modal.purchase}
          supplier={suppliers.find(s => s.id === modal.purchase.supplierId)}
          products={products}
          onReceive={() => { receivePurchase(modal.purchase.id); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">Supprimer la commande</h2>
              <button className="btn-ghost btn-icon" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <AlertTriangle size={18} />
                <div>Supprimer le BC <strong>{modal.purchase.number}</strong> ?</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={() => { deletePurchase(modal.purchase.id); setModal(null); }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

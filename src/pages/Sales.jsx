import { useState } from 'react';
import { useStore } from '../store/useStore';
import { formatDate, formatCurrency, formatDimension, getSaleStatus } from '../utils/helpers';
import {
  Plus, Search, X, Eye, Trash2, FileText, ShoppingCart,
  AlertTriangle, Printer
} from 'lucide-react';

function SaleModal({ onSave, onClose }) {
  const { customers, products } = useStore();
  const [customerId, setCustomerId] = useState('');
  const [lines, setLines] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('especes');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const tvaRate = 0.20;

  const addLine = () => {
    setLines(prev => [...prev, { productId: '', quantity: 1, unitPrice: 0, total: 0 }]);
  };
  const removeLine = (idx) => setLines(prev => prev.filter((_, i) => i !== idx));
  const updateLine = (idx, field, value) => {
    setLines(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'productId') {
        const p = products.find(p => p.id === value);
        if (p) next[idx].unitPrice = p.price_sell;
      }
      next[idx].total = (Number(next[idx].quantity) || 0) * (Number(next[idx].unitPrice) || 0);
      return next;
    });
  };

  const subtotal = lines.reduce((s, l) => s + (l.total || 0), 0);
  const discountAmt = Math.round(subtotal * (Number(discount) / 100));
  const afterDiscount = subtotal - discountAmt;
  const tva = Math.round(afterDiscount * tvaRate);
  const total = afterDiscount + tva;

  const validate = () => {
    const e = {};
    if (!customerId) e.customer = 'Selectionnez un client';
    if (lines.length === 0) e.lines = 'Ajoutez au moins un produit';
    lines.forEach((l, i) => {
      if (!l.productId) e[`line-${i}`] = 'Produit requis';
      if (!l.quantity || l.quantity <= 0) e[`qty-${i}`] = 'Quantite invalide';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({
      customerId,
      lines: lines.map(l => ({ productId: l.productId, quantity: Number(l.quantity), unitPrice: Number(l.unitPrice), total: l.total })),
      subtotal, discount: Number(discount), tva, total, status: 'paid', paymentMethod, notes,
    });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-xl">
        <div className="modal-header">
          <h2 className="modal-title">Nouvelle Vente / Facture</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="form-row" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label required">Client</label>
              <select className={`form-control ${errors.customer ? 'error' : ''}`} value={customerId} onChange={e => setCustomerId(e.target.value)}>
                <option value="">-- Selectionner un client --</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.customer && <span className="form-error">{errors.customer}</span>}
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Mode de paiement</label>
              <select className="form-control" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                <option value="especes">Especes</option>
                <option value="virement">Virement</option>
                <option value="cheque">Cheque</option>
                <option value="carte">Carte</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
              <label className="form-label" style={{ margin: 0 }}>Lignes de produits</label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}><Plus size={13} /> Ajouter un produit</button>
            </div>
            {errors.lines && <div className="form-error mb-2">{errors.lines}</div>}
            {lines.length === 0 && (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', color: 'var(--color-text-muted)', border: '2px dashed var(--color-border)' }}>
                Cliquez sur "Ajouter un produit" pour commencer
              </div>
            )}
            {lines.map((line, idx) => {
              const selProduct = products.find(p => p.id === line.productId);
              return (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 'var(--space-3)', alignItems: 'center', padding: 'var(--space-3)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-2)' }}>
                  <div>
                    <select className={`form-control ${errors[`line-${idx}`] ? 'error' : ''}`} value={line.productId} onChange={e => updateLine(idx, 'productId', e.target.value)}>
                      <option value="">-- Produit --</option>
                      {products.map(p => <option key={p.id} value={p.id} disabled={p.stock === 0}>{p.brand} {p.name} - {formatDimension(p.width, p.height, p.diameter)} (Stock: {p.stock})</option>)}
                    </select>
                    {selProduct && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 3 }}>Stock: {selProduct.stock} | Prix: {formatCurrency(selProduct.price_sell)}</div>}
                  </div>
                  <div>
                    <input className={`form-control ${errors[`qty-${idx}`] ? 'error' : ''}`} type="number" min="1" value={line.quantity} onChange={e => updateLine(idx, 'quantity', e.target.value)} placeholder="Qte" />
                    {selProduct && Number(line.quantity) > selProduct.stock && <div className="form-error">Stock insuffisant</div>}
                  </div>
                  <input className="form-control" type="number" value={line.unitPrice} onChange={e => updateLine(idx, 'unitPrice', e.target.value)} placeholder="Prix" />
                  <div style={{ fontWeight: 700, textAlign: 'right', color: 'var(--color-primary)' }}>{formatCurrency(line.total)}</div>
                  <button type="button" className="btn-ghost btn-icon" style={{ color: 'var(--color-danger)' }} onClick={() => removeLine(idx)}><X size={16} /></button>
                </div>
              );
            })}
          </div>

          {lines.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ width: 300, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', padding: 'var(--space-4)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 'var(--text-sm)' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>Sous-total HT</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>Remise (%)</span>
                  <input type="number" min="0" max="100" value={discount} onChange={e => setDiscount(e.target.value)} style={{ width: 70, padding: '4px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-sm)', textAlign: 'right', outline: 'none' }} />
                </div>
                {discountAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 'var(--text-sm)', color: 'var(--color-success)' }}><span>Remise</span><span>-{formatCurrency(discountAmt)}</span></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 'var(--text-sm)' }}>
                  <span style={{ color: 'var(--color-text-muted)' }}>TVA (20%)</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(tva)}</span>
                </div>
                <div style={{ height: 1, background: 'var(--color-border)', margin: '12px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-lg)', fontWeight: 700 }}>
                  <span>Total TTC</span>
                  <span style={{ color: 'var(--color-primary)' }}>{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="form-group mt-4">
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes ou conditions de paiement..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit}><FileText size={15} /> Creer la facture</button>
        </div>
      </div>
    </div>
  );
}

function InvoiceModal({ sale, customer, products, settings, onClose }) {
  const saleLines = sale.lines.map(l => ({ ...l, product: products.find(p => p.id === l.productId) }));
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header no-print">
          <h2 className="modal-title">Facture {sale.number}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => window.print()}><Printer size={14} /> Imprimer</button>
            <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
          </div>
        </div>
        <div className="modal-body" id="invoice-print">
          <div className="invoice-container">
            <div className="invoice-header">
              <div>
                <div className="invoice-company-name">{settings.companyName}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {settings.companyAddress}<br />{settings.companyPhone} | {settings.companyEmail}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', fontFamily: 'var(--font-display)' }}>FACTURE</div>
                <div className="invoice-number" style={{ marginTop: 4 }}>N° {sale.number}</div>
                <div className="invoice-number">Date : {formatDate(sale.date)}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 }}>
              <div style={{ background: 'var(--color-bg)', padding: 16, borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)', textTransform: 'uppercase' }}>Facture a</div>
                <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>{customer?.name || '-'}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>{customer?.address || ''}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>{customer?.phone || ''}</div>
              </div>
              <div style={{ background: 'var(--color-primary)', color: 'white', padding: 16, borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 'var(--text-xs)', textTransform: 'uppercase', opacity: 0.8 }}>Resume</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)', marginBottom: 4 }}>
                  <span style={{ opacity: 0.8 }}>Mode de paiement</span>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{sale.paymentMethod}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-lg)', fontWeight: 700 }}>
                  <span>Total TTC</span><span>{formatCurrency(sale.total)}</span>
                </div>
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
              <thead>
                <tr style={{ background: '#F8FAFC' }}>
                  {['#', 'Designation', 'Dimensions', 'Qte', 'Prix unit.', 'Total'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 600, borderBottom: '2px solid var(--color-border)', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {saleLines.map((l, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--color-text-muted)' }}>{i + 1}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13, fontWeight: 600 }}>{l.product ? `${l.product.brand} ${l.product.name}` : '-'}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13, fontFamily: 'monospace', color: 'var(--color-primary)' }}>{l.product ? formatDimension(l.product.width, l.product.height, l.product.diameter) : '-'}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13 }}>{l.quantity}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13 }}>{formatCurrency(l.unitPrice)}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13, fontWeight: 700 }}>{formatCurrency(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ width: 260 }}>
                {[['Sous-total HT', formatCurrency(sale.subtotal)], ...(sale.discount ? [['Remise', `-${sale.discount}%`]] : []), ['TVA (20%)', formatCurrency(sale.tva)]].map(([l, v]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, borderBottom: '1px solid var(--color-border)' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>{l}</span><span style={{ fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: 16, fontWeight: 800, color: 'var(--color-primary)' }}>
                  <span>Total TTC</span><span>{formatCurrency(sale.total)}</span>
                </div>
              </div>
            </div>
            {sale.notes && <div style={{ marginTop: 24, padding: 12, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--color-text-muted)' }}><strong>Notes:</strong> {sale.notes}</div>}
            <div style={{ marginTop: 32, textAlign: 'center', fontSize: 11, color: 'var(--color-text-muted)' }}>Merci de votre confiance - {settings.companyName}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Sales() {
  const { sales, customers, products, settings, addSale, updateSaleStatus, deleteSale } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modal, setModal] = useState(null);

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

  let filtered = [...sales];
  if (search) filtered = filtered.filter(s => { const c = customers.find(cu => cu.id === s.customerId); return [s.number, c?.name].some(f => f?.toLowerCase().includes(search.toLowerCase())); });
  if (statusFilter) filtered = filtered.filter(s => s.status === statusFilter);
  if (dateFilter === 'today') filtered = filtered.filter(s => s.date === today);
  if (dateFilter === 'month') filtered = filtered.filter(s => s.date >= startOfMonth);

  const totalFiltered = filtered.reduce((s, v) => s + (v.status === 'paid' ? v.total : 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des Ventes</h1>
          <p className="page-subtitle">{sales.length} ventes · {filtered.length} affichees</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'new' })}><Plus size={16} /> Nouvelle Vente</button>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
        {[
          { label: 'CA affiche', value: `${totalFiltered.toLocaleString()} MAD`, color: 'var(--color-primary)' },
          { label: 'Payees', value: filtered.filter(s => s.status === 'paid').length, color: 'var(--color-success)' },
          { label: 'En attente', value: filtered.filter(s => s.status === 'pending').length, color: 'var(--color-warning)' },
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
          <input placeholder="N° facture ou client..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="btn-ghost" onClick={() => setSearch('')}><X size={13} /></button>}
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="paid">Payees</option>
          <option value="pending">En attente</option>
          <option value="cancelled">Annulees</option>
        </select>
        <select className="filter-select" value={dateFilter} onChange={e => setDateFilter(e.target.value)}>
          <option value="">Toutes les dates</option>
          <option value="today">Aujourd'hui</option>
          <option value="month">Ce mois</option>
        </select>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><ShoppingCart size={28} /></div>
            <h3>Aucune vente trouvee</h3>
            <p>Creez votre premiere vente.</p>
            <button className="btn btn-primary" onClick={() => setModal({ type: 'new' })}><Plus size={15} /> Nouvelle Vente</button>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>N° Facture</th><th>Client</th><th>Date</th><th>Produits</th><th>Paiement</th><th>Total TTC</th><th>Statut</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(sale => {
                  const customer = customers.find(c => c.id === sale.customerId);
                  const status = getSaleStatus(sale.status);
                  return (
                    <tr key={sale.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>{sale.number}</td>
                      <td style={{ fontWeight: 500 }}>{customer?.name || '-'}</td>
                      <td>{formatDate(sale.date)}</td>
                      <td><span className="badge badge-neutral">{sale.lines.length} produit(s)</span></td>
                      <td style={{ textTransform: 'capitalize', fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{sale.paymentMethod}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(sale.total)}</td>
                      <td><span className={`badge badge-${status.color}`}>{status.label}</span></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn-ghost btn-icon" title="Voir" onClick={() => setModal({ type: 'view', sale })}><Eye size={16} /></button>
                          {sale.status === 'pending' && (
                            <button className="btn-ghost btn-icon" style={{ color: 'var(--color-success)' }} onClick={() => updateSaleStatus(sale.id, 'paid')}>✓</button>
                          )}
                          <button className="btn-ghost btn-icon" style={{ color: 'var(--color-danger)' }} onClick={() => setModal({ type: 'delete', sale })}><Trash2 size={16} /></button>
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

      {modal?.type === 'new' && <SaleModal onSave={(data) => { addSale(data); setModal(null); }} onClose={() => setModal(null)} />}
      {modal?.type === 'view' && <InvoiceModal sale={modal.sale} customer={customers.find(c => c.id === modal.sale.customerId)} products={products} settings={settings} onClose={() => setModal(null)} />}
      {modal?.type === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 className="modal-title">Supprimer la vente</h2>
              <button className="btn-ghost btn-icon" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <AlertTriangle size={18} />
                <div>Supprimer la facture <strong>{modal.sale.number}</strong> ?<br /><small>Le stock ne sera pas restaure.</small></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={() => { deleteSale(modal.sale.id); setModal(null); }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

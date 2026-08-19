import { useState } from 'react';
import { useStore } from '../store/useStore';
import {
  formatCurrency, formatDimension, getStockStatus, filterProducts,
  getUniqueBrands, calcMargin, getInitials, getAvatarColor, formatDate
} from '../utils/helpers';
import {
  Plus, Search, Filter, Edit2, Trash2, Eye, Package,
  AlertTriangle, ChevronUp, ChevronDown, X, Grid, List
} from 'lucide-react';

// ---- Product Form Modal ----
function ProductModal({ product, categories, onSave, onClose }) {
  const isEdit = !!product;
  const [form, setForm] = useState(product || {
    name: '', brand: '', category: '', width: '', height: '', diameter: '',
    price_buy: '', price_sell: '', stock: '', threshold: 10, description: '',
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name) e.name = 'Requis';
    if (!form.brand) e.brand = 'Requis';
    if (!form.price_buy || isNaN(form.price_buy)) e.price_buy = 'Prix invalide';
    if (!form.price_sell || isNaN(form.price_sell)) e.price_sell = 'Prix invalide';
    if (form.stock === '' || isNaN(form.stock)) e.stock = 'Requis';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...form,
      price_buy: Number(form.price_buy),
      price_sell: Number(form.price_sell),
      stock: Number(form.stock),
      threshold: Number(form.threshold) || 10,
      width: Number(form.width) || null,
      height: Number(form.height) || null,
      diameter: Number(form.diameter) || null,
    });
  };

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Modifier le Produit' : 'Ajouter un Produit'}</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Nom du produit</label>
                <input className={`form-control ${errors.name ? 'error' : ''}`}
                  value={form.name} onChange={e => set('name', e.target.value)}
                  placeholder="Ex: Pilot Sport 4" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label required">Marque</label>
                <input className={`form-control ${errors.brand ? 'error' : ''}`}
                  value={form.brand} onChange={e => set('brand', e.target.value)}
                  placeholder="Ex: Michelin" list="brands-list" />
                <datalist id="brands-list">
                  {['Michelin', 'Continental', 'Goodyear', 'Bridgestone', 'Pirelli', 'Hankook', 'General Tire'].map(b => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
                {errors.brand && <span className="form-error">{errors.brand}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Categorie</label>
              <select className="form-control" value={form.category} onChange={e => set('category', e.target.value)}>
                <option value="">-- Selectionner --</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Largeur (mm)</label>
                <input className="form-control" type="number" value={form.width}
                  onChange={e => set('width', e.target.value)} placeholder="225" />
              </div>
              <div className="form-group">
                <label className="form-label">Hauteur (%)</label>
                <input className="form-control" type="number" value={form.height}
                  onChange={e => set('height', e.target.value)} placeholder="45" />
              </div>
              <div className="form-group">
                <label className="form-label">Diametre (pouces)</label>
                <input className="form-control" type="number" value={form.diameter}
                  onChange={e => set('diameter', e.target.value)} placeholder="17" />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Prix d'achat (MAD)</label>
                <input className={`form-control ${errors.price_buy ? 'error' : ''}`}
                  type="number" value={form.price_buy}
                  onChange={e => set('price_buy', e.target.value)} placeholder="0" />
                {errors.price_buy && <span className="form-error">{errors.price_buy}</span>}
              </div>
              <div className="form-group">
                <label className="form-label required">Prix de vente (MAD)</label>
                <input className={`form-control ${errors.price_sell ? 'error' : ''}`}
                  type="number" value={form.price_sell}
                  onChange={e => set('price_sell', e.target.value)} placeholder="0" />
                {errors.price_sell && <span className="form-error">{errors.price_sell}</span>}
                {form.price_buy && form.price_sell && (
                  <span className="form-hint">
                    Marge: {calcMargin(Number(form.price_buy), Number(form.price_sell))}%
                  </span>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Stock actuel</label>
                <input className={`form-control ${errors.stock ? 'error' : ''}`}
                  type="number" value={form.stock}
                  onChange={e => set('stock', e.target.value)} placeholder="0" />
                {errors.stock && <span className="form-error">{errors.stock}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Seuil d'alerte</label>
                <input className="form-control" type="number" value={form.threshold}
                  onChange={e => set('threshold', e.target.value)} placeholder="10" />
                <span className="form-hint">Alerte quand stock &lt;= seuil</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={3} value={form.description}
                onChange={e => set('description', e.target.value)}
                placeholder="Description du produit..." />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-primary">
              {isEdit ? 'Sauvegarder' : 'Ajouter le produit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---- Delete Confirm Modal ----
function DeleteModal({ product, onConfirm, onClose }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2 className="modal-title">Confirmer la suppression</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="alert alert-danger">
            <AlertTriangle size={18} />
            <div>
              <strong>Attention !</strong> Cette action est irreversible.
              <br />Supprimer <strong>{product.brand} {product.name}</strong> ?
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-danger" onClick={onConfirm}>Supprimer</button>
        </div>
      </div>
    </div>
  );
}

// ---- Product Detail Modal ----
function ProductDetailModal({ product, category, onEdit, onClose }) {
  const status = getStockStatus(product.stock, product.threshold);
  const margin = calcMargin(product.price_buy, product.price_sell);
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-md">
        <div className="modal-header">
          <h2 className="modal-title">Details du Produit</h2>
          <button className="btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          {/* Product Image Placeholder */}
          <div style={{
            height: 160, background: 'linear-gradient(135deg,#EBF5FB,#D6EAF8)',
            borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', marginBottom: 'var(--space-5)', color: '#1565C0'
          }}>
            <Package size={64} strokeWidth={1} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div>
              <div className="form-label">Marque</div>
              <div style={{ fontWeight: 600 }}>{product.brand}</div>
            </div>
            <div>
              <div className="form-label">Modele</div>
              <div style={{ fontWeight: 600 }}>{product.name}</div>
            </div>
            <div>
              <div className="form-label">Dimensions</div>
              <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                {formatDimension(product.width, product.height, product.diameter)}
              </div>
            </div>
            <div>
              <div className="form-label">Categorie</div>
              <div style={{ fontWeight: 600 }}>{category?.name || '-'}</div>
            </div>
            <div>
              <div className="form-label">Prix d'achat</div>
              <div style={{ fontWeight: 600 }}>{formatCurrency(product.price_buy)}</div>
            </div>
            <div>
              <div className="form-label">Prix de vente</div>
              <div style={{ fontWeight: 600, color: 'var(--color-success)' }}>{formatCurrency(product.price_sell)}</div>
            </div>
            <div>
              <div className="form-label">Stock</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 'var(--text-xl)' }}>{product.stock}</span>
                <span className={`badge badge-${status.color}`}>{status.label}</span>
              </div>
            </div>
            <div>
              <div className="form-label">Marge beneficiaire</div>
              <div style={{ fontWeight: 700, color: 'var(--color-success)', fontSize: 'var(--text-xl)' }}>
                {margin}%
              </div>
            </div>
          </div>

          {product.description && (
            <div style={{ marginTop: 'var(--space-4)' }}>
              <div className="form-label">Description</div>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                {product.description}
              </p>
            </div>
          )}

          <div style={{ marginTop: 'var(--space-4)' }}>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(100, (product.stock / (product.threshold * 3)) * 100)}%`,
                  background: product.stock === 0 ? 'var(--color-danger)' :
                    product.stock <= product.threshold ? 'var(--color-warning)' : 'var(--color-success)'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 4 }}>
              <span>0</span>
              <span>Seuil: {product.threshold}</span>
              <span>{product.threshold * 3}+</span>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
          <button className="btn btn-primary" onClick={onEdit}>
            <Edit2 size={15} /> Modifier
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN PRODUCTS PAGE
// ============================================================
export default function Products() {
  const { products, categories, addProduct, updateProduct, deleteProduct } = useStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [viewMode, setViewMode] = useState('table'); // table | grid
  const [modalState, setModalState] = useState(null); // null | { type: 'add'|'edit'|'delete'|'view', product? }

  const brands = getUniqueBrands(products);

  // Filter & sort
  let filtered = filterProducts(products, search, catFilter, brandFilter);
  if (stockFilter === 'ok') filtered = filtered.filter(p => p.stock > p.threshold);
  if (stockFilter === 'low') filtered = filtered.filter(p => p.stock > 0 && p.stock <= p.threshold);
  if (stockFilter === 'out') filtered = filtered.filter(p => p.stock === 0);

  filtered = [...filtered].sort((a, b) => {
    let va = a[sortField]; let vb = b[sortField];
    if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    return sortDir === 'asc' ? va - vb : vb - va;
  });

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  const handleSave = (data) => {
    if (modalState.type === 'edit') {
      updateProduct(modalState.product.id, data);
    } else {
      addProduct(data);
    }
    setModalState(null);
  };

  const handleDelete = () => {
    deleteProduct(modalState.product.id);
    setModalState(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Catalogue Produits</h1>
          <p className="page-subtitle">{products.length} references - {filtered.length} affichees</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setViewMode(v => v === 'table' ? 'grid' : 'table')}>
            {viewMode === 'table' ? <Grid size={15} /> : <List size={15} />}
            {viewMode === 'table' ? 'Vue grille' : 'Vue liste'}
          </button>
          <button className="btn btn-primary" onClick={() => setModalState({ type: 'add' })}>
            <Plus size={16} /> Ajouter un pneu
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="stats-row mb-4">
        {[
          { label: 'Total', value: products.length, color: 'var(--color-primary)' },
          { label: 'En stock', value: products.filter(p => p.stock > p.threshold).length, color: 'var(--color-success)' },
          { label: 'Critiques', value: products.filter(p => p.stock > 0 && p.stock <= p.threshold).length, color: 'var(--color-warning)' },
          { label: 'Rupture', value: products.filter(p => p.stock === 0).length, color: 'var(--color-danger)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: '10px 16px', flex: '0 1 auto' }}>
            <div className="stat-item-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-item-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <Search size={15} color="var(--color-text-muted)" />
          <input placeholder="Rechercher par nom, marque, dimension..."
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="btn-ghost" onClick={() => setSearch('')}><X size={13} /></button>}
        </div>
        <select className="filter-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">Toutes categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={brandFilter} onChange={e => setBrandFilter(e.target.value)}>
          <option value="">Toutes marques</option>
          {brands.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className="filter-select" value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
          <option value="">Tout le stock</option>
          <option value="ok">En stock</option>
          <option value="low">Stock faible</option>
          <option value="out">Rupture</option>
        </select>
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="card">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Package size={28} /></div>
              <h3>Aucun produit trouve</h3>
              <p>Modifiez vos filtres ou ajoutez un nouveau pneu.</p>
              <button className="btn btn-primary" onClick={() => setModalState({ type: 'add' })}>
                <Plus size={15} /> Ajouter un pneu
              </button>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('brand')} className={sortField === 'brand' ? 'sorted' : ''}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        Marque / Modele <SortIcon field="brand" />
                      </span>
                    </th>
                    <th>Dimensions</th>
                    <th>Categorie</th>
                    <th onClick={() => handleSort('price_buy')} className={sortField === 'price_buy' ? 'sorted' : ''}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        P. Achat <SortIcon field="price_buy" />
                      </span>
                    </th>
                    <th onClick={() => handleSort('price_sell')} className={sortField === 'price_sell' ? 'sorted' : ''}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        P. Vente <SortIcon field="price_sell" />
                      </span>
                    </th>
                    <th>Marge</th>
                    <th onClick={() => handleSort('stock')} className={sortField === 'stock' ? 'sorted' : ''}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        Stock <SortIcon field="stock" />
                      </span>
                    </th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => {
                    const cat = categories.find(c => c.id === p.category);
                    const status = getStockStatus(p.stock, p.threshold);
                    const margin = calcMargin(p.price_buy, p.price_sell);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.brand}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{p.name}</div>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>
                            {formatDimension(p.width, p.height, p.diameter)}
                          </span>
                        </td>
                        <td>
                          {cat ? (
                            <span className="badge" style={{ background: cat.color + '20', color: cat.color }}>
                              {cat.name}
                            </span>
                          ) : '-'}
                        </td>
                        <td>{formatCurrency(p.price_buy)}</td>
                        <td style={{ fontWeight: 600 }}>{formatCurrency(p.price_sell)}</td>
                        <td>
                          <span style={{ color: margin > 30 ? 'var(--color-success)' : margin > 15 ? 'var(--color-warning)' : 'var(--color-danger)', fontWeight: 700 }}>
                            {margin}%
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>{p.stock}</span>
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginLeft: 4 }}>unites</span>
                        </td>
                        <td><span className={`badge badge-${status.color}`}>{status.label}</span></td>
                        <td>
                          <div className="table-actions">
                            <button className="btn-ghost btn-icon" title="Voir" onClick={() => setModalState({ type: 'view', product: p })}>
                              <Eye size={16} />
                            </button>
                            <button className="btn-ghost btn-icon" title="Modifier" onClick={() => setModalState({ type: 'edit', product: p })}>
                              <Edit2 size={16} />
                            </button>
                            <button className="btn-ghost btn-icon" title="Supprimer"
                              style={{ color: 'var(--color-danger)' }}
                              onClick={() => setModalState({ type: 'delete', product: p })}>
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
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="products-grid">
          {filtered.map(p => {
            const cat = categories.find(c => c.id === p.category);
            const status = getStockStatus(p.stock, p.threshold);
            return (
              <div key={p.id} className="product-card" onClick={() => setModalState({ type: 'view', product: p })}>
                <div className="product-image">
                  <Package size={60} color="#CBD5E1" strokeWidth={1} />
                  <div className="product-stock-badge">
                    <span className={`badge badge-${status.color}`}>{status.label}</span>
                  </div>
                </div>
                <div className="product-info">
                  <div className="product-brand">{p.brand}</div>
                  <div className="product-name">{p.name}</div>
                  <div className="product-dim">{formatDimension(p.width, p.height, p.diameter)}</div>
                  <div className="product-price-row">
                    <div className="product-price">{formatCurrency(p.price_sell)}</div>
                    <div className="product-stock">Stock: {p.stock}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {(modalState?.type === 'add' || modalState?.type === 'edit') && (
        <ProductModal
          product={modalState.product}
          categories={categories}
          onSave={handleSave}
          onClose={() => setModalState(null)}
        />
      )}
      {modalState?.type === 'delete' && (
        <DeleteModal
          product={modalState.product}
          onConfirm={handleDelete}
          onClose={() => setModalState(null)}
        />
      )}
      {modalState?.type === 'view' && (
        <ProductDetailModal
          product={modalState.product}
          category={categories.find(c => c.id === modalState.product.category)}
          onEdit={() => setModalState({ type: 'edit', product: modalState.product })}
          onClose={() => setModalState(null)}
        />
      )}
    </div>
  );
}

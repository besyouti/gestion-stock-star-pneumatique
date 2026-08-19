import { useStore } from '../store/useStore';
import { formatCurrency, formatDimension } from '../utils/helpers';
import { AlertTriangle, ShoppingBag, Package, Bell, TrendingUp, Zap } from 'lucide-react';

export default function Alerts() {
  const { products, suppliers, sales } = useStore();

  const outOfStock = products.filter(p => p.stock === 0);
  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.threshold);
  const criticalStock = products.filter(p => p.stock > p.threshold && p.stock <= p.threshold * 1.5);

  // Calculate recommendation: based on average monthly sales
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
  const salesThisYear = sales.filter(s => s.status === 'paid' && s.date >= startOfYear);
  const monthsElapsed = now.getMonth() + 1;

  const getRecommendedOrder = (product) => {
    const totalSold = salesThisYear.reduce((sum, sale) => {
      const line = sale.lines.find(l => l.productId === product.id);
      return sum + (line ? line.quantity : 0);
    }, 0);
    const avgMonthly = Math.ceil(totalSold / monthsElapsed);
    return Math.max(10, avgMonthly * 2); // 2 months of stock
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Alertes & Notifications</h1>
          <p className="page-subtitle">
            {outOfStock.length + lowStock.length} produits nécessitent une attention
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span className="badge badge-danger" style={{ padding: '8px 16px', fontSize: 'var(--text-sm)' }}>
            {outOfStock.length} rupture(s)
          </span>
          <span className="badge badge-warning" style={{ padding: '8px 16px', fontSize: 'var(--text-sm)' }}>
            {lowStock.length} stock critique
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--space-6)' }}>
        {[
          { label: 'Ruptures de Stock', value: outOfStock.length, icon: Package, color: 'red', desc: 'Réappro immédiate' },
          { label: 'Stock Critique', value: lowStock.length, icon: AlertTriangle, color: 'orange', desc: 'En dessous du seuil' },
          { label: 'À surveiller', value: criticalStock.length, icon: Bell, color: 'purple', desc: 'Proche du seuil' },
          { label: 'OK', value: products.length - outOfStock.length - lowStock.length - criticalStock.length, icon: Zap, color: 'green', desc: 'Stock suffisant' },
        ].map(item => (
          <div key={item.label} className={`kpi-card ${item.color}`} style={{ cursor: 'default' }}>
            <div className="kpi-icon-wrap">
              <item.icon size={22} />
            </div>
            <div className="kpi-info">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value">{item.value}</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{item.desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Ruptures de stock */}
      {outOfStock.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-5)', borderLeft: '4px solid var(--color-danger)' }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Package size={18} color="var(--color-danger)" />
              <span className="card-title" style={{ color: 'var(--color-danger)' }}>
                Ruptures de Stock — Action immédiate requise
              </span>
            </div>
            <span className="badge badge-danger">{outOfStock.length}</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Dimensions</th>
                  <th>Stock</th>
                  <th>Seuil</th>
                  <th>Qté recommandée</th>
                  <th>Valeur réappro.</th>
                </tr>
              </thead>
              <tbody>
                {outOfStock.map(p => {
                  const qty = getRecommendedOrder(p);
                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.brand} {p.name}</td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--color-primary)' }}>
                        {formatDimension(p.width, p.height, p.diameter)}
                      </td>
                      <td>
                        <span className="badge badge-danger">RUPTURE</span>
                      </td>
                      <td>{p.threshold}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{qty} unités</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(qty * p.price_buy)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Critique */}
      {lowStock.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-5)', borderLeft: '4px solid var(--color-warning)' }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="var(--color-warning)" />
              <span className="card-title" style={{ color: 'var(--color-warning)' }}>
                Stock Critique — Commander bientôt
              </span>
            </div>
            <span className="badge badge-warning">{lowStock.length}</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Dimensions</th>
                  <th>Stock actuel</th>
                  <th>Seuil</th>
                  <th>Qté recommandée</th>
                  <th>Couverture estimée</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map(p => {
                  const qty = getRecommendedOrder(p);
                  const totalSold = salesThisYear.reduce((sum, s) => {
                    const l = s.lines.find(l => l.productId === p.id);
                    return sum + (l ? l.quantity : 0);
                  }, 0);
                  const avgDaily = totalSold / (monthsElapsed * 30);
                  const daysLeft = avgDaily > 0 ? Math.round(p.stock / avgDaily) : 999;
                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.brand} {p.name}</td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--color-primary)' }}>
                        {formatDimension(p.width, p.height, p.diameter)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar" style={{ width: 60 }}>
                            <div className="progress-fill" style={{
                              width: `${Math.min(100, (p.stock / p.threshold) * 100)}%`,
                              background: 'var(--color-warning)'
                            }} />
                          </div>
                          <span style={{ fontWeight: 700, color: 'var(--color-warning)' }}>{p.stock}</span>
                        </div>
                      </td>
                      <td>{p.threshold}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{qty} unités</span>
                      </td>
                      <td>
                        <span style={{ fontSize: 'var(--text-xs)', color: daysLeft < 14 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 600 }}>
                          {daysLeft > 365 ? 'Suffisant' : `~${daysLeft} jours`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recommandations IA */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="var(--color-primary)" />
            <span className="card-title">Recommandations de Réapprovisionnement</span>
          </div>
          <span className="badge badge-info">Basé sur l'historique</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {[...outOfStock, ...lowStock].slice(0, 8).map(p => {
              const qty = getRecommendedOrder(p);
              const supplier = suppliers[Math.floor(Math.random() * suppliers.length)];
              return (
                <div key={p.id} style={{
                  display: 'flex', alignItems: 'center', gap: 'var(--space-4)',
                  padding: 'var(--space-3) var(--space-4)', background: 'var(--color-bg)',
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)'
                }}>
                  <div style={{ width: 36, height: 36, background: 'var(--color-primary-50)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Package size={18} color="var(--color-primary)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{p.brand} {p.name}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {formatDimension(p.width, p.height, p.diameter)} · Stock: {p.stock}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Commander</div>
                    <div style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: 'var(--text-lg)' }}>{qty}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Coût estimé</div>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>{formatCurrency(qty * p.price_buy)}</div>
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', maxWidth: 120, textAlign: 'right' }}>
                    {supplier?.name || '—'}
                  </div>
                </div>
              );
            })}
          </div>
          {outOfStock.length === 0 && lowStock.length === 0 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-success)' }}>
              <Zap size={40} style={{ margin: '0 auto var(--space-3)' }} />
              <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>Tous les stocks sont suffisants !</div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>Aucune action requise pour le moment.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

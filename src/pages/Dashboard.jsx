import { useStore } from '../store/useStore';
import { formatCurrency, formatDate, formatDimension, formatCompact } from '../utils/helpers';
import {
  Package, DollarSign, AlertTriangle, TrendingUp, ShoppingCart,
  Users, ArrowUpRight, ArrowDownRight, BarChart2, Activity
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell
} from 'recharts';

// Custom Tooltip for charts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'white',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 14px',
        boxShadow: 'var(--shadow-lg)',
        fontSize: 'var(--text-sm)',
      }}>
        <p style={{ fontWeight: 600, marginBottom: 4, color: 'var(--color-text-primary)' }}>{label}</p>
        {payload.map((entry, i) => (
          <p key={i} style={{ color: entry.color }}>
            {entry.name}: {typeof entry.value === 'number' && entry.value > 1000
              ? formatCurrency(entry.value)
              : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// KPI Card Component
function KpiCard({ label, value, icon: Icon, color, trend, trendLabel, subtitle }) {
  const trendDir = trend > 0 ? 'up' : trend < 0 ? 'down' : 'neutral';
  return (
    <div className={`kpi-card ${color}`}>
      <div className="kpi-icon-wrap">
        <Icon size={24} />
      </div>
      <div className="kpi-info">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {subtitle && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{subtitle}</div>}
        {trend !== undefined && trend !== null && (
          <div className={`kpi-trend ${trendDir}`}>
            {trendDir === 'up' ? <ArrowUpRight size={13} /> : trendDir === 'down' ? <ArrowDownRight size={13} /> : null}
            {Math.abs(trend)}% {trendLabel}
          </div>
        )}
      </div>
    </div>
  );
}

// Rank badge colors
const rankColor = (i) => {
  if (i === 0) return 'gold';
  if (i === 1) return 'silver';
  if (i === 2) return 'bronze';
  return '';
};

const PIE_COLORS = ['#1565C0', '#1E88E5', '#0D9488', '#7C3AED', '#D97706'];

export default function Dashboard() {
  const { products, sales, customers } = useStore();

  // Computed stats
  const totalStock = products.reduce((s, p) => s + p.stock, 0);
  const stockValue = products.reduce((s, p) => s + p.stock * p.price_sell, 0);
  const lowStockProducts = products.filter(p => p.stock > 0 && p.stock <= p.threshold);
  const outOfStock = products.filter(p => p.stock === 0);
  const criticalCount = lowStockProducts.length + outOfStock.length;

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

  const salesPaid = sales.filter(s => s.status === 'paid');
  const salesToday = salesPaid.filter(s => s.date === today);
  const salesThisMonth = salesPaid.filter(s => s.date >= startOfMonth);
  const salesLastMonth = salesPaid.filter(s => s.date >= lastMonthStart && s.date <= lastMonthEnd);
  const salesThisYear = salesPaid.filter(s => s.date >= startOfYear);

  const caToday = salesToday.reduce((s, v) => s + v.total, 0);
  const caMonth = salesThisMonth.reduce((s, v) => s + v.total, 0);
  const caLastMonth = salesLastMonth.reduce((s, v) => s + v.total, 0);
  const caYear = salesThisYear.reduce((s, v) => s + v.total, 0);
  const trendMonth = caLastMonth ? Math.round(((caMonth - caLastMonth) / caLastMonth) * 100) : null;

  // Top products
  const productSales = {};
  salesThisYear.forEach(sale => {
    sale.lines.forEach(line => {
      if (!productSales[line.productId]) productSales[line.productId] = { qty: 0, revenue: 0 };
      productSales[line.productId].qty += line.quantity;
      productSales[line.productId].revenue += line.total;
    });
  });

  const topProducts = Object.entries(productSales)
    .sort(([, a], [, b]) => b.qty - a.qty)
    .slice(0, 10)
    .map(([id, data]) => ({ product: products.find(p => p.id === id), ...data }))
    .filter(item => item.product);

  // Monthly chart data (last 12 months)
  const monthlySales = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const endD = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthStart = d.toISOString().split('T')[0];
    const monthEnd = endD.toISOString().split('T')[0];
    const monthName = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
    const ms = salesPaid.filter(s => s.date >= monthStart && s.date <= monthEnd);
    const revenue = ms.reduce((s, v) => s + v.total, 0);
    monthlySales.push({ month: monthName, 'CA (MAD)': revenue, 'Nb ventes': ms.length });
  }

  // Category distribution for pie
  const { categories } = useStore();
  const catData = categories.map(cat => ({
    name: cat.name,
    value: products.filter(p => p.category === cat.id).reduce((s, p) => s + p.stock, 0),
  })).filter(c => c.value > 0);

  // Recent sales
  const recentSales = [...sales].slice(0, 5);

  return (
    <div>
      {/* KPI Grid */}
      <div className="kpi-grid">
        <KpiCard
          label="Stock Total"
          value={formatCompact(totalStock) + ' pneus'}
          icon={Package}
          color="blue"
          subtitle={`${products.length} references`}
        />
        <KpiCard
          label="Valeur du Stock"
          value={formatCurrency(stockValue)}
          icon={DollarSign}
          color="green"
          subtitle="Prix de vente"
        />
        <KpiCard
          label="Alertes Critique"
          value={criticalCount}
          icon={AlertTriangle}
          color={criticalCount > 0 ? 'red' : 'green'}
          subtitle={`${outOfStock.length} rupture(s)`}
        />
        <KpiCard
          label="CA du Jour"
          value={formatCurrency(caToday)}
          icon={TrendingUp}
          color="teal"
          subtitle={`${salesToday.length} vente(s)`}
        />
        <KpiCard
          label="CA du Mois"
          value={formatCurrency(caMonth)}
          icon={BarChart2}
          color="purple"
          trend={trendMonth}
          trendLabel="vs mois prec."
        />
        <KpiCard
          label="Clients"
          value={customers.length}
          icon={Users}
          color="orange"
          subtitle={`${salesThisMonth.length} ventes ce mois`}
        />
      </div>

      {/* Charts Grid */}
      <div className="dashboard-grid">
        {/* Sales Area Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Evolution des Ventes</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                CA mensuel - 12 derniers mois
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="badge badge-success">
                {formatCurrency(caYear)} cette annee
              </span>
            </div>
          </div>
          <div className="card-body">
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySales} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1565C0" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#1565C0" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => formatCompact(v)} tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="CA (MAD)"
                    stroke="#1565C0"
                    strokeWidth={2.5}
                    fill="url(#colorCA)"
                    dot={{ fill: '#1565C0', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Stock by Category Pie */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Stock par Categorie</div>
          </div>
          <div className="card-body">
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={catData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {catData.map((entry, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [v + ' pneus', '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
              {catData.map((c, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div className="color-dot" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                    <span style={{ color: 'var(--color-text-secondary)' }}>{c.name}</span>
                  </div>
                  <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{c.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Bar Chart */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Nombre de Ventes Mensuelles</div>
          </div>
          <div className="card-body">
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySales} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Nb ventes" fill="#1E88E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Top 10 Products */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Top 10 Pneus Vendus</div>
            <span className="badge badge-info">Annee en cours</span>
          </div>
          <div className="card-body" style={{ padding: '0 var(--space-4) var(--space-4)' }}>
            {topProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                Aucune vente enregistree
              </div>
            ) : (
              topProducts.map((item, idx) => (
                <div key={idx} className="top-product-item">
                  <div className={`top-product-rank ${rankColor(idx)}`}>{idx + 1}</div>
                  <div className="top-product-info">
                    <div className="top-product-name">{item.product.brand} {item.product.name}</div>
                    <div className="top-product-dim">
                      {formatDimension(item.product.width, item.product.height, item.product.diameter)}
                    </div>
                  </div>
                  <div className="top-product-sales">{item.qty} unites</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Sales */}
        <div className="card dashboard-full">
          <div className="card-header">
            <div className="card-title">Ventes Recentes</div>
            <a href="/sales" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-primary)', fontWeight: 500 }}>
              Voir tout {'->'}
            </a>
          </div>
          <div className="table-container" style={{ borderRadius: 0, border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>No Facture</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Produits</th>
                  <th>Total</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map(sale => {
                  const customer = useStore.getState().customers.find(c => c.id === sale.customerId);
                  const statusMap = { paid: ['Payee', 'success'], pending: ['En attente', 'warning'], cancelled: ['Annulee', 'danger'] };
                  const [statusLabel, statusColor] = statusMap[sale.status] || ['-', 'neutral'];
                  return (
                    <tr key={sale.id}>
                      <td style={{ fontWeight: 600, color: 'var(--color-primary)', fontFamily: 'monospace' }}>
                        {sale.number}
                      </td>
                      <td>{customer?.name || '-'}</td>
                      <td>{formatDate(sale.date)}</td>
                      <td>{sale.lines.length} produit(s)</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(sale.total)}</td>
                      <td><span className={`badge badge-${statusColor}`}>{statusLabel}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Critical Stock Alerts */}
        {criticalCount > 0 && (
          <div className="card dashboard-full">
            <div className="card-header">
              <div className="card-title" style={{ color: 'var(--color-danger)' }}>
                Produits en Alerte de Stock
              </div>
              <a href="/alerts" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-primary)', fontWeight: 500 }}>
                Gerer les alertes {'->'}
              </a>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...outOfStock, ...lowStockProducts].slice(0, 6).map(p => (
                <div key={p.id} className="alert-card" style={{ borderLeftColor: p.stock === 0 ? 'var(--color-danger)' : 'var(--color-warning)' }}>
                  <div style={{ flex: 1 }}>
                    <strong>{p.brand} {p.name}</strong>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginLeft: 8 }}>
                      {formatDimension(p.width, p.height, p.diameter)}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}`}>
                      {p.stock === 0 ? 'RUPTURE' : `${p.stock} restants`}
                    </span>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 2 }}>
                      Seuil: {p.threshold}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useStore } from '../store/useStore';
import { formatCurrency, formatDate, exportToCsv } from '../utils/helpers';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend
} from 'recharts';
import { Download, FileText, Calendar, TrendingUp, Package, DollarSign } from 'lucide-react';

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'white', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '10px 14px', boxShadow: 'var(--shadow-lg)', fontSize: 'var(--text-sm)' }}>
        <p style={{ fontWeight: 600, marginBottom: 4 }}>{label}</p>
        {payload.map((e, i) => (
          <p key={i} style={{ color: e.color }}>
            {e.name}: {e.value > 1000 ? formatCurrency(e.value) : e.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

export default function Reports() {
  const { products, sales, purchases, customers, suppliers } = useStore();
  const [period, setPeriod] = useState('month');
  const [activeTab, setActiveTab] = useState('overview');

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];

  const filteredSales = sales.filter(s => {
    if (s.status !== 'paid') return false;
    if (period === 'month') return s.date >= startOfMonth;
    if (period === 'year') return s.date >= startOfYear;
    return true;
  });

  const totalRevenue = filteredSales.reduce((s, v) => s + v.total, 0);
  const totalCost = filteredSales.reduce((s, v) => {
    return s + v.lines.reduce((ls, l) => {
      const p = products.find(pr => pr.id === l.productId);
      return ls + (p ? p.price_buy * l.quantity : 0);
    }, 0);
  }, 0);
  const grossProfit = totalRevenue - totalCost;
  const margin = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 100) : 0;

  const monthlyData = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const endD = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const ms = d.toISOString().split('T')[0];
    const me = endD.toISOString().split('T')[0];
    const monthName = d.toLocaleDateString('fr-FR', { month: 'short' });
    const mSales = sales.filter(s => s.status === 'paid' && s.date >= ms && s.date <= me);
    const revenue = mSales.reduce((s, v) => s + v.total, 0);
    const cost = mSales.reduce((s, v) => {
      return s + v.lines.reduce((ls, l) => {
        const p = products.find(pr => pr.id === l.productId);
        return ls + (p ? p.price_buy * l.quantity : 0);
      }, 0);
    }, 0);
    monthlyData.push({
      month: monthName,
      'CA (MAD)': revenue,
      'Cout (MAD)': cost,
      'Profit (MAD)': revenue - cost,
      'Nb ventes': mSales.length,
    });
  }

  const productSales = {};
  filteredSales.forEach(sale => {
    sale.lines.forEach(line => {
      if (!productSales[line.productId]) productSales[line.productId] = { qty: 0, revenue: 0, cost: 0 };
      productSales[line.productId].qty += line.quantity;
      productSales[line.productId].revenue += line.total;
      const p = products.find(pr => pr.id === line.productId);
      if (p) productSales[line.productId].cost += p.price_buy * line.quantity;
    });
  });

  const topProducts = Object.entries(productSales)
    .sort(([, a], [, b]) => b.revenue - a.revenue)
    .slice(0, 10)
    .map(([id, data]) => ({
      product: products.find(p => p.id === id),
      ...data,
      profit: data.revenue - data.cost,
    }))
    .filter(item => item.product);

  const customerRevenue = {};
  filteredSales.forEach(sale => {
    if (!customerRevenue[sale.customerId]) customerRevenue[sale.customerId] = { count: 0, total: 0 };
    customerRevenue[sale.customerId].count++;
    customerRevenue[sale.customerId].total += sale.total;
  });

  const topCustomers = Object.entries(customerRevenue)
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, 8)
    .map(([id, data]) => ({
      customer: customers.find(c => c.id === id),
      ...data,
    }))
    .filter(item => item.customer);

  const exportProductsExcel = () => {
    exportToCsv(
      topProducts.map(item => ({
        Marque: item.product.brand,
        Modele: item.product.name,
        'Qte vendue': item.qty,
        'CA (MAD)': item.revenue,
        'Cout (MAD)': Math.round(item.cost),
        'Profit (MAD)': Math.round(item.profit),
      })),
      'rapport-produits-star-pneumatique'
    );
  };

  const exportSalesExcel = () => {
    exportToCsv(
      filteredSales.map(s => {
        const c = customers.find(cu => cu.id === s.customerId);
        return {
          'N Facture': s.number,
          Client: c?.name || '-',
          Date: s.date,
          'Total TTC': s.total,
          'Mode paiement': s.paymentMethod,
          Statut: s.status,
        };
      }),
      'rapport-ventes-star-pneumatique'
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Rapports & Analyses</h1>
          <p className="page-subtitle">Analyse detaillee des performances commerciales</p>
        </div>
        <div className="page-actions">
          <select className="filter-select" value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="month">Ce mois</option>
            <option value="year">Cette annee</option>
            <option value="all">Tout</option>
          </select>
          <button className="btn btn-secondary" onClick={exportSalesExcel}>
            <Download size={15} /> Excel Ventes
          </button>
          <button className="btn btn-secondary" onClick={exportProductsExcel}>
            <Download size={15} /> Excel Produits
          </button>
        </div>
      </div>

      <div className="tabs">
        {[
          { id: 'overview', label: 'Vue Generale' },
          { id: 'products', label: 'Produits' },
          { id: 'customers', label: 'Clients' },
          { id: 'profit', label: 'Rentabilite' },
        ].map(tab => (
          <button key={tab.id} className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div>
          <div className="kpi-grid" style={{ marginBottom: 'var(--space-6)' }}>
            {[
              { label: "Chiffre d'Affaires", value: formatCurrency(totalRevenue), icon: TrendingUp, color: 'blue' },
              { label: 'Cout des Ventes', value: formatCurrency(totalCost), icon: Package, color: 'orange' },
              { label: 'Benefice Brut', value: formatCurrency(grossProfit), icon: DollarSign, color: 'green' },
              { label: 'Marge Brute', value: `${margin}%`, icon: Calendar, color: margin > 25 ? 'green' : 'orange' },
            ].map(item => (
              <div key={item.label} className={`kpi-card ${item.color}`}>
                <div className="kpi-icon-wrap"><item.icon size={22} /></div>
                <div className="kpi-info">
                  <div className="kpi-label">{item.label}</div>
                  <div className="kpi-value">{item.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card mb-6">
            <div className="card-header">
              <div className="card-title">CA vs Couts vs Profit - 12 derniers mois</div>
            </div>
            <div className="card-body">
              <div style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => (v / 1000).toFixed(0) + 'K'} tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="CA (MAD)" fill="#1565C0" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Cout (MAD)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Profit (MAD)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Nombre de Ventes Mensuelles</div>
            </div>
            <div className="card-body">
              <div style={{ height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718096' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#718096' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="Nb ventes" stroke="#7C3AED" strokeWidth={2.5} dot={{ fill: '#7C3AED', r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Performance Produits</div>
              <button className="btn btn-secondary btn-sm" onClick={exportProductsExcel}>
                <Download size={13} /> Excel
              </button>
            </div>
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Produit</th>
                    <th>Qte vendue</th>
                    <th>CA realise</th>
                    <th>Cout total</th>
                    <th>Profit</th>
                    <th>Marge</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((item, idx) => {
                    const m = item.revenue > 0 ? Math.round(((item.revenue - item.cost) / item.revenue) * 100) : 0;
                    return (
                      <tr key={idx}>
                        <td style={{ fontWeight: 700, color: 'var(--color-text-muted)' }}>{idx + 1}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{item.product.brand} {item.product.name}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                            {item.product.width}/{item.product.height} R{item.product.diameter}
                          </div>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{item.qty} unites</td>
                        <td style={{ fontWeight: 600 }}>{formatCurrency(item.revenue)}</td>
                        <td>{formatCurrency(Math.round(item.cost))}</td>
                        <td style={{ fontWeight: 700, color: 'var(--color-success)' }}>{formatCurrency(Math.round(item.profit))}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="progress-bar" style={{ width: 60 }}>
                              <div className="progress-fill" style={{
                                width: `${m}%`,
                                background: m > 30 ? 'var(--color-success)' : m > 15 ? 'var(--color-warning)' : 'var(--color-danger)'
                              }} />
                            </div>
                            <span style={{ fontWeight: 700, color: m > 30 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                              {m}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Meilleurs Clients</div>
          </div>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Nb achats</th>
                  <th>Panier moyen</th>
                  <th>CA total</th>
                </tr>
              </thead>
              <tbody>
                {topCustomers.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700, color: 'var(--color-text-muted)' }}>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.customer.name}</td>
                    <td>
                      <span className={`badge ${item.customer.type === 'professionnel' ? 'badge-info' : 'badge-neutral'}`}>
                        {item.customer.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{item.count}</td>
                    <td>{formatCurrency(Math.round(item.total / item.count))}</td>
                    <td style={{ fontWeight: 700, color: 'var(--color-success)' }}>{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profit' && (
        <div>
          <div className="card mb-4">
            <div className="card-header">
              <div className="card-title">Analyse de Rentabilite</div>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-5)', marginBottom: 'var(--space-6)' }}>
                {[
                  { label: "Chiffre d'Affaires Total", value: formatCurrency(totalRevenue), sub: '100%', color: 'var(--color-primary)' },
                  { label: 'Cout des Marchandises', value: formatCurrency(totalCost), sub: `${totalRevenue > 0 ? Math.round((totalCost / totalRevenue) * 100) : 0}% du CA`, color: 'var(--color-warning)' },
                  { label: 'Benefice Brut', value: formatCurrency(grossProfit), sub: `Marge: ${margin}%`, color: 'var(--color-success)' },
                ].map(s => (
                  <div key={s.label} style={{ textAlign: 'center', padding: 'var(--space-5)', background: 'var(--color-bg)', borderRadius: 'var(--radius-lg)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 4 }}>{s.label}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 4 }}>{s.sub}</div>
                  </div>
                ))}
              </div>

              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => (v / 1000).toFixed(0) + 'K'} tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="Profit (MAD)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Valeur du Stock Actuel</div>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div style={{ padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 4 }}>Valeur au prix d'achat</div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-primary)' }}>
                    {formatCurrency(products.reduce((s, p) => s + p.stock * p.price_buy, 0))}
                  </div>
                </div>
                <div style={{ padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 4 }}>Valeur au prix de vente</div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-success)' }}>
                    {formatCurrency(products.reduce((s, p) => s + p.stock * p.price_sell, 0))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

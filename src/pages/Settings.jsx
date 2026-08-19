import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Save, RefreshCw, Database, Building2 } from 'lucide-react';

export default function Settings() {
  const { settings, updateSettings, resetToDemo } = useStore();
  const [form, setForm] = useState({ ...settings });
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('company');

  const set = (f, v) => setForm(prev => ({ ...prev, [f]: v }));

  const handleSave = () => {
    updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    if (window.confirm('Reinitialiser toutes les donnees avec les donnees de demonstration ? Cette action est irreversible.')) {
      resetToDemo();
      alert('Donnees reinitialisees avec succes !');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Parametres</h1>
          <p className="page-subtitle">Configuration de l'application Star Pneumatique</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          {saved ? '✓ Sauvegarde !' : <><Save size={15} /> Sauvegarder</>}
        </button>
      </div>

      <div className="tabs">
        {[
          { id: 'company', label: 'Entreprise', icon: Building2 },
          { id: 'finance', label: 'Finance & Stock', icon: Database },
          { id: 'data', label: 'Donnees', icon: Database },
        ].map(tab => (
          <button key={tab.id} className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'company' && (
        <div className="card" style={{ maxWidth: 640 }}>
          <div className="card-header">
            <div className="card-title">Informations de l'entreprise</div>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Nom de l'entreprise</label>
              <input className="form-control" value={form.companyName}
                onChange={e => set('companyName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Adresse</label>
              <input className="form-control" value={form.companyAddress}
                onChange={e => set('companyAddress', e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Telephone</label>
                <input className="form-control" value={form.companyPhone}
                  onChange={e => set('companyPhone', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-control" type="email" value={form.companyEmail}
                  onChange={e => set('companyEmail', e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'finance' && (
        <div className="card" style={{ maxWidth: 640 }}>
          <div className="card-header">
            <div className="card-title">Finance & Gestion des stocks</div>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Devise</label>
                <select className="form-control" value={form.currency}
                  onChange={e => set('currency', e.target.value)}>
                  <option value="MAD">MAD - Dirham Marocain</option>
                  <option value="TND">TND - Dinar Tunisien</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="USD">USD - Dollar</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Taux TVA (%)</label>
                <input className="form-control" type="number" min="0" max="100"
                  value={form.tvaRate} onChange={e => set('tvaRate', Number(e.target.value))} />
                <span className="form-hint">TVA appliquee sur les factures de vente</span>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Seuil d'alerte stock global (unites)</label>
              <input className="form-control" type="number" min="1"
                value={form.lowStockThreshold}
                onChange={e => set('lowStockThreshold', Number(e.target.value))} />
              <span className="form-hint">
                Seuil par defaut pour les nouveaux produits. Chaque produit peut avoir son propre seuil.
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'data' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', maxWidth: 640 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Gestion des donnees</div>
            </div>
            <div className="card-body">
              <div className="alert alert-info" style={{ marginBottom: 'var(--space-4)' }}>
                <Database size={18} />
                <div>
                  <strong>Stockage local</strong> - Toutes les donnees sont sauvegardees dans le navigateur
                  (localStorage). Elles persistent entre les sessions sur cet appareil.
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Reinitialiser avec donnees de demo</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      Restore les 20 produits, 8 clients, 5 fournisseurs et 80 ventes de demonstration
                    </div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={handleReset}>
                    <RefreshCw size={13} /> Reinitialiser
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-4)', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Version de l'application</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>Star Pneumatique ERP v1.0.0</div>
                  </div>
                  <span className="badge badge-success">A jour</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Architecture technique</div>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                {[
                  ['Frontend', 'React 18 + Vite'],
                  ['Etat', 'Zustand + localStorage'],
                  ['Graphiques', 'Recharts'],
                  ['Icones', 'Lucide React'],
                  ['Exports', 'CSV natif / Print'],
                  ['Design', 'CSS Variables'],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--color-border)', fontSize: 'var(--text-sm)' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
                    <span style={{ fontWeight: 600 }}>{value}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--color-primary-50)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-xs)', color: 'var(--color-primary)' }}>
                <strong>Migration backend :</strong> Cette application est concue pour etre facilement migree vers ASP.NET Core + SQL Server.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

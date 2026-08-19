// ============================================================
// UTILITY FUNCTIONS — Star Pneumatique
// ============================================================

// Generate unique ID
export const generateId = (prefix = 'id') => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
};

// Format currency
export const formatCurrency = (amount, currency = 'MAD') => {
  if (isNaN(amount)) return '0 MAD';
  return new Intl.NumberFormat('fr-MA', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' ' + currency;
};

// Format date
export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

// Format relative time
export const formatRelative = (dateStr) => {
  if (!dateStr) return '';
  const now = new Date();
  const d = new Date(dateStr);
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return "À l'instant";
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)}j`;
  return formatDate(dateStr);
};

// Format tire dimensions
export const formatDimension = (width, height, diameter) => {
  if (!width || !height || !diameter) return '—';
  return `${width}/${height} R${diameter}`;
};

// Get stock status
export const getStockStatus = (stock, threshold) => {
  if (stock === 0) return { label: 'Rupture', color: 'danger' };
  if (stock <= threshold) return { label: 'Critique', color: 'warning' };
  if (stock <= threshold * 2) return { label: 'Faible', color: 'warning' };
  return { label: 'OK', color: 'success' };
};

// Get sale status
export const getSaleStatus = (status) => {
  const map = {
    paid: { label: 'Payée', color: 'success' },
    pending: { label: 'En attente', color: 'warning' },
    cancelled: { label: 'Annulée', color: 'danger' },
  };
  return map[status] || { label: status, color: 'neutral' };
};

// Get purchase status
export const getPurchaseStatus = (status) => {
  const map = {
    received: { label: 'Reçue', color: 'success' },
    partial: { label: 'Partielle', color: 'warning' },
    pending: { label: 'En attente', color: 'info' },
    cancelled: { label: 'Annulée', color: 'danger' },
  };
  return map[status] || { label: status, color: 'neutral' };
};

// Filter products by search
export const filterProducts = (products, query, category, brand) => {
  return products.filter(p => {
    const dim = formatDimension(p.width, p.height, p.diameter);
    const matchQuery = !query || [p.name, p.brand, dim, p.description].some(f =>
      f?.toLowerCase().includes(query.toLowerCase())
    );
    const matchCat = !category || p.category === category;
    const matchBrand = !brand || p.brand === brand;
    return matchQuery && matchCat && matchBrand;
  });
};

// Get unique brands from products
export const getUniqueBrands = (products) => {
  return [...new Set(products.map(p => p.brand))].filter(Boolean).sort();
};

// Calculate profit margin
export const calcMargin = (buyPrice, sellPrice) => {
  if (!buyPrice || !sellPrice || buyPrice === 0) return 0;
  return Math.round(((sellPrice - buyPrice) / sellPrice) * 100);
};

// Sort array by field
export const sortBy = (arr, field, direction = 'asc') => {
  return [...arr].sort((a, b) => {
    const va = a[field];
    const vb = b[field];
    if (typeof va === 'string') {
      return direction === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    }
    return direction === 'asc' ? va - vb : vb - va;
  });
};

// Get avatar initials
export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
};

// Avatar color based on name
export const getAvatarColor = (name) => {
  const colors = [
    '#1565C0', '#0D9488', '#7C3AED', '#D97706', '#DC2626',
    '#059669', '#2563EB', '#DB2777', '#0891B2', '#65A30D',
  ];
  const idx = (name || '').charCodeAt(0) % colors.length;
  return colors[idx];
};

// Truncate text
export const truncate = (str, length = 30) => {
  if (!str) return '';
  return str.length > length ? str.slice(0, length) + '...' : str;
};

// Number formatter (compact)
export const formatCompact = (n) => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return String(n);
};

// Calculate trend percentage
export const calcTrend = (current, previous) => {
  if (!previous || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

// Get month name
export const getMonthName = (monthIdx) => {
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  return months[monthIdx];
};

// Export to CSV
export const exportToCsv = (data, filename) => {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(h => `"${row[h] ?? ''}"`).join(','))
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename + '.csv';
  link.click();
};

// PDF export helper
export const printElement = (elementId) => {
  const el = document.getElementById(elementId);
  if (!el) return;
  const w = window.open('', '_blank');
  w.document.write('<html><head><title>Star Pneumatique</title>');
  w.document.write('<style>body{font-family:Inter,sans-serif;color:#0D1B2E}table{width:100%;border-collapse:collapse}td,th{padding:8px 12px;border:1px solid #E2E8F0;font-size:13px}th{background:#F8FAFC;font-weight:600}</style>');
  w.document.write('</head><body>');
  w.document.write(el.innerHTML);
  w.document.write('</body></html>');
  w.document.close();
  setTimeout(() => { w.print(); w.close(); }, 500);
};

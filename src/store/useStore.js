// ============================================================
// STORE DE DONNÉES — Star Pneumatique
// Zustand store avec persistance localStorage
// ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateId, formatDate } from '../utils/helpers';

// ============================================================
// DONNÉES DE DÉMONSTRATION
// ============================================================

const DEMO_CATEGORIES = [
  { id: 'cat-1', name: 'Tourisme', color: '#1565C0' },
  { id: 'cat-2', name: '4x4 / SUV', color: '#0D9488' },
  { id: 'cat-3', name: 'Utilitaire', color: '#7C3AED' },
  { id: 'cat-4', name: 'Camion', color: '#D97706' },
  { id: 'cat-5', name: 'Moto', color: '#DC2626' },
];

const DEMO_PRODUCTS = [
  { id: 'p-001', name: 'Pilot Sport 4', brand: 'Michelin', category: 'cat-1', width: 225, height: 45, diameter: 17, price_buy: 1850, price_sell: 2500, stock: 45, threshold: 10, description: 'Pneu haute performance pour véhicules sportifs', image: null, createdAt: '2024-01-15' },
  { id: 'p-002', name: 'Energy Saver+', brand: 'Michelin', category: 'cat-1', width: 195, height: 65, diameter: 15, price_buy: 1200, price_sell: 1700, stock: 32, threshold: 10, description: 'Économie de carburant et longue durée', image: null, createdAt: '2024-01-15' },
  { id: 'p-003', name: 'ContiSportContact 5', brand: 'Continental', category: 'cat-1', width: 235, height: 40, diameter: 18, price_buy: 1950, price_sell: 2700, stock: 18, threshold: 8, description: 'Performance et sécurité sur route sèche et mouillée', image: null, createdAt: '2024-02-01' },
  { id: 'p-004', name: 'EfficientGrip', brand: 'Goodyear', category: 'cat-1', width: 205, height: 55, diameter: 16, price_buy: 1350, price_sell: 1900, stock: 5, threshold: 10, description: 'Efficacité et performance toutes saisons', image: null, createdAt: '2024-02-10' },
  { id: 'p-005', name: 'Dueler H/T 685', brand: 'Bridgestone', category: 'cat-2', width: 265, height: 65, diameter: 17, price_buy: 2200, price_sell: 3100, stock: 24, threshold: 8, description: 'Confort et durabilité pour SUV', image: null, createdAt: '2024-02-15' },
  { id: 'p-006', name: 'Latitude Sport 3', brand: 'Michelin', category: 'cat-2', width: 255, height: 55, diameter: 18, price_buy: 2500, price_sell: 3400, stock: 15, threshold: 6, description: 'Performance SUV sur route et terrain varié', image: null, createdAt: '2024-03-01' },
  { id: 'p-007', name: 'Grabber AT3', brand: 'General Tire', category: 'cat-2', width: 245, height: 70, diameter: 16, price_buy: 1700, price_sell: 2350, stock: 3, threshold: 8, description: 'Tout-terrain extrême', image: null, createdAt: '2024-03-10' },
  { id: 'p-008', name: 'Cargo Vector 2', brand: 'Goodyear', category: 'cat-3', width: 215, height: 75, diameter: 16, price_buy: 1500, price_sell: 2100, stock: 20, threshold: 10, description: 'Utilitaire toutes saisons', image: null, createdAt: '2024-03-15' },
  { id: 'p-009', name: 'Agilis 3', brand: 'Michelin', category: 'cat-3', width: 225, height: 70, diameter: 15, price_buy: 1300, price_sell: 1850, stock: 28, threshold: 10, description: 'Longue durée de vie pour utilitaires légers', image: null, createdAt: '2024-04-01' },
  { id: 'p-010', name: 'X MultiWay 3D', brand: 'Michelin', category: 'cat-4', width: 315, height: 70, diameter: 22, price_buy: 6500, price_sell: 8800, stock: 8, threshold: 4, description: 'Longue distance poids lourd', image: null, createdAt: '2024-04-10' },
  { id: 'p-011', name: 'Conti Hybrid HD3', brand: 'Continental', category: 'cat-4', width: 295, height: 60, diameter: 22, price_buy: 5800, price_sell: 7800, stock: 6, threshold: 4, description: 'Efficacité carburant pour PL', image: null, createdAt: '2024-04-15' },
  { id: 'p-012', name: 'Pilot Road 4', brand: 'Michelin', category: 'cat-5', width: 120, height: 70, diameter: 17, price_buy: 950, price_sell: 1400, stock: 0, threshold: 8, description: 'Moto routière haute performance', image: null, createdAt: '2024-05-01' },
  { id: 'p-013', name: 'Scorpion Verde', brand: 'Pirelli', category: 'cat-2', width: 235, height: 55, diameter: 19, price_buy: 2300, price_sell: 3200, stock: 12, threshold: 6, description: 'SUV éco-friendly', image: null, createdAt: '2024-05-10' },
  { id: 'p-014', name: 'Ventus S1 Evo3', brand: 'Hankook', category: 'cat-1', width: 225, height: 35, diameter: 19, price_buy: 1600, price_sell: 2200, stock: 14, threshold: 8, description: 'Sport ultra-haute performance', image: null, createdAt: '2024-05-15' },
  { id: 'p-015', name: 'Primacy 4', brand: 'Michelin', category: 'cat-1', width: 205, height: 60, diameter: 16, price_buy: 1400, price_sell: 1950, stock: 22, threshold: 10, description: 'Confort et sécurité longue durée', image: null, createdAt: '2024-06-01' },
  { id: 'p-016', name: 'CrossClimate+', brand: 'Michelin', category: 'cat-1', width: 215, height: 55, diameter: 16, price_buy: 1550, price_sell: 2150, stock: 2, threshold: 10, description: 'Toutes saisons certifié hiver', image: null, createdAt: '2024-06-10' },
  { id: 'p-017', name: 'P Zero', brand: 'Pirelli', category: 'cat-1', width: 245, height: 40, diameter: 20, price_buy: 2800, price_sell: 3800, stock: 10, threshold: 6, description: 'Performance extrême', image: null, createdAt: '2024-06-15' },
  { id: 'p-018', name: 'Turanza T005', brand: 'Bridgestone', category: 'cat-1', width: 205, height: 55, diameter: 16, price_buy: 1350, price_sell: 1900, stock: 35, threshold: 10, description: 'Confort premium', image: null, createdAt: '2024-07-01' },
  { id: 'p-019', name: 'Winter Contact TS870', brand: 'Continental', category: 'cat-1', width: 205, height: 55, diameter: 16, price_buy: 1500, price_sell: 2100, stock: 18, threshold: 8, description: 'Pneu hiver haute performance', image: null, createdAt: '2024-07-10' },
  { id: 'p-020', name: 'Blizzak LM005', brand: 'Bridgestone', category: 'cat-1', width: 225, height: 50, diameter: 17, price_buy: 1700, price_sell: 2350, stock: 9, threshold: 8, description: 'Traction hiver exceptionnelle', image: null, createdAt: '2024-07-15' },
];

const DEMO_SUPPLIERS = [
  { id: 's-001', name: 'Michelin Maroc', contact: 'Youssef Benali', phone: '0661 234 567', email: 'youssef@michelin-ma.com', address: 'Zone Industrielle Aïn Sebaâ, Casablanca', city: 'Casablanca', rib: 'Attijariwafa 007 001 123456789', notes: 'Fournisseur principal', createdAt: '2024-01-01' },
  { id: 's-002', name: 'PneuPro Distribution', contact: 'Hamid Tazi', phone: '0662 987 654', email: 'hamid@pneupro.ma', address: '15 Avenue Hassan II, Rabat', city: 'Rabat', rib: 'BMCE 002 015 987654321', notes: 'Livraison rapide 48h', createdAt: '2024-01-15' },
  { id: 's-003', name: 'Continental Maghreb', contact: 'Khalid Alaoui', phone: '0663 246 810', email: 'khalid@continental-mg.com', address: 'Bd. Mohammed V, Marrakech', city: 'Marrakech', rib: 'CIH 003 020 246810135', notes: 'Spécialiste premium', createdAt: '2024-02-01' },
  { id: 's-004', name: 'Goodyear Maroc Import', contact: 'Rachid Fassi', phone: '0664 369 258', email: 'rachid@goodyear-ma.com', address: 'Zone Franche Tanger Med, Tanger', city: 'Tanger', rib: 'BCP 007 025 369258147', notes: 'Importateur officiel', createdAt: '2024-02-15' },
  { id: 's-005', name: 'Auto Parts Maghreb', contact: 'Fatima Amrani', phone: '0665 741 852', email: 'fatima@autoparts-mg.ma', address: 'Quartier Industriel Sidi Bernoussi, Casablanca', city: 'Casablanca', rib: 'Attijariwafa 004 018 741852963', notes: 'Multi-marques toutes catégories', createdAt: '2024-03-01' },
];

const DEMO_CUSTOMERS = [
  { id: 'c-001', name: 'Garage Central Casablanca', type: 'professionnel', contact: 'Youssef Cherkaoui', phone: '0661 111 222', email: 'garage.central@gmail.com', address: '25 Boulevard Anfa, Casablanca', city: 'Casablanca', notes: 'Client fidèle depuis 2022', createdAt: '2022-03-15' },
  { id: 'c-002', name: 'Auto Service Rabat', type: 'professionnel', contact: 'Hassan Bennani', phone: '0662 333 444', email: 'autoservice.rabat@outlook.com', address: '8 Avenue Fal Ould Oumeir, Rabat', city: 'Rabat', notes: 'Commandes hebdomadaires', createdAt: '2022-06-20' },
  { id: 'c-003', name: 'Mohammed El Idrissi', type: 'particulier', contact: 'Mohammed El Idrissi', phone: '0663 555 666', email: 'idrissi.m@yahoo.fr', address: '47 Résidence Al Amal, Fès', city: 'Fès', notes: '', createdAt: '2023-01-10' },
  { id: 'c-004', name: 'Transport Maghreb Express', type: 'professionnel', contact: 'Abderrahim Ziani', phone: '0664 777 888', email: 'transport.maghreb@gmail.com', address: 'Zone Logistique, Tanger', city: 'Tanger', notes: 'Pneus camions principalement', createdAt: '2023-03-25' },
  { id: 'c-005', name: 'Karim Ouazzani', type: 'particulier', contact: 'Karim Ouazzani', phone: '0665 999 000', email: 'k.ouazzani@hotmail.com', address: '12 Quartier Guéliz, Marrakech', city: 'Marrakech', notes: '', createdAt: '2023-05-08' },
  { id: 'c-006', name: 'Vulcanisation Moderne Agadir', type: 'professionnel', contact: 'Omar Sabri', phone: '0666 112 233', email: 'vulca.agadir@gmail.com', address: '34 Rue Secteur Industriel, Agadir', city: 'Agadir', notes: 'Achète par lot de 20+', createdAt: '2023-07-14' },
  { id: 'c-007', name: 'Nadia Lahlou', type: 'particulier', contact: 'Nadia Lahlou', phone: '0667 445 556', email: 'nlahlou@gmail.com', address: '8 Résidence Palmeraie, Marrakech', city: 'Marrakech', notes: '', createdAt: '2023-09-20' },
  { id: 'c-008', name: 'Garage Atlas Mécanique', type: 'professionnel', contact: 'Rachid Berrada', phone: '0668 667 778', email: 'garage.atlas@email.ma', address: 'Quartier Sidi Bernoussi, Casablanca', city: 'Casablanca', notes: 'Client premium, remise 5%', createdAt: '2023-11-05' },
];

// Générer des ventes historiques réalistes
function generateSales() {
  const sales = [];
  const now = new Date();

  const saleTemplates = [
    { customerId: 'c-001', products: [{ productId: 'p-001', qty: 4, price: 2500 }, { productId: 'p-015', qty: 2, price: 1950 }] },
    { customerId: 'c-002', products: [{ productId: 'p-005', qty: 4, price: 3100 }] },
    { customerId: 'c-003', products: [{ productId: 'p-002', qty: 4, price: 1700 }] },
    { customerId: 'c-004', products: [{ productId: 'p-010', qty: 6, price: 8800 }] },
    { customerId: 'c-005', products: [{ productId: 'p-014', qty: 4, price: 2200 }] },
    { customerId: 'c-006', products: [{ productId: 'p-018', qty: 8, price: 1900 }, { productId: 'p-019', qty: 4, price: 2100 }] },
    { customerId: 'c-007', products: [{ productId: 'p-013', qty: 4, price: 3200 }] },
    { customerId: 'c-008', products: [{ productId: 'p-017', qty: 4, price: 3800 }, { productId: 'p-003', qty: 2, price: 2700 }] },
    { customerId: 'c-001', products: [{ productId: 'p-006', qty: 4, price: 3400 }] },
    { customerId: 'c-002', products: [{ productId: 'p-009', qty: 6, price: 1850 }] },
    { customerId: 'c-003', products: [{ productId: 'p-020', qty: 4, price: 2350 }] },
    { customerId: 'c-006', products: [{ productId: 'p-004', qty: 4, price: 1900 }] },
  ];

  for (let i = 0; i < 80; i++) {
    const template = saleTemplates[i % saleTemplates.length];
    const daysAgo = Math.floor(i * 3.5);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    const lines = template.products.map(p => ({
      productId: p.productId,
      quantity: p.qty,
      unitPrice: p.price,
      total: p.qty * p.price,
    }));

    const subtotal = lines.reduce((s, l) => s + l.total, 0);
    const tva = Math.round(subtotal * 0.19);
    const total = subtotal + tva;

    sales.push({
      id: `v-${String(i + 1).padStart(4, '0')}`,
      number: `FAC-2024-${String(i + 1).padStart(4, '0')}`,
      customerId: template.customerId,
      lines,
      subtotal,
      tva,
      discount: 0,
      total,
      status: i < 5 ? 'pending' : 'paid',
      paymentMethod: ['espèces', 'virement', 'chèque'][i % 3],
      date: date.toISOString().split('T')[0],
      notes: '',
      createdAt: date.toISOString(),
    });
  }

  return sales.reverse();
}

// Générer des achats fournisseurs
function generatePurchases() {
  const purchases = [];
  const now = new Date();

  const templates = [
    { supplierId: 's-001', products: [{ productId: 'p-001', qty: 20, price: 18500 }, { productId: 'p-002', qty: 20, price: 12000 }, { productId: 'p-015', qty: 15, price: 14000 }] },
    { supplierId: 's-002', products: [{ productId: 'p-005', qty: 12, price: 22000 }, { productId: 'p-006', qty: 10, price: 25000 }] },
    { supplierId: 's-003', products: [{ productId: 'p-003', qty: 15, price: 19500 }, { productId: 'p-019', qty: 20, price: 15000 }] },
    { supplierId: 's-004', products: [{ productId: 'p-004', qty: 20, price: 13500 }, { productId: 'p-008', qty: 15, price: 15000 }] },
    { supplierId: 's-005', products: [{ productId: 'p-010', qty: 8, price: 65000 }, { productId: 'p-011', qty: 6, price: 58000 }] },
  ];

  for (let i = 0; i < 20; i++) {
    const template = templates[i % templates.length];
    const daysAgo = Math.floor(i * 15);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    const lines = template.products.map(p => ({
      productId: p.productId,
      quantity: p.qty,
      unitPrice: p.price,
      total: p.qty * p.price,
    }));

    const total = lines.reduce((s, l) => s + l.total, 0);

    purchases.push({
      id: `a-${String(i + 1).padStart(4, '0')}`,
      number: `BC-2024-${String(i + 1).padStart(4, '0')}`,
      supplierId: template.supplierId,
      lines,
      total,
      status: i < 2 ? 'pending' : i < 4 ? 'partial' : 'received',
      date: date.toISOString().split('T')[0],
      expectedDate: new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: '',
      createdAt: date.toISOString(),
    });
  }

  return purchases;
}

// ============================================================
// ZUSTAND STORE
// ============================================================

export const useStore = create(
  persist(
    (set, get) => ({
      // ---- State ----
      categories: DEMO_CATEGORIES,
      products: DEMO_PRODUCTS,
      suppliers: DEMO_SUPPLIERS,
      customers: DEMO_CUSTOMERS,
      sales: generateSales(),
      purchases: generatePurchases(),
      stockMovements: [],
      notifications: [],
      // ---- Auth State ----
      registeredUsers: [
        {
          id: 'u-001',
          name: 'Administrateur',
          email: 'admin@star-pneumatique.ma',
          password: 'admin',
          role: 'Administrateur',
          createdAt: '2026-01-01'
        },
        {
          id: 'u-002',
          name: 'Youssef Vendeur',
          email: 'vendeur@star-pneumatique.ma',
          password: 'vendeur',
          role: 'Caissier / Vendeur',
          createdAt: '2026-01-01'
        }
      ],
      user: null,
      isAuthenticated: false,

      registerUser: ({ name, email, password, role }) => {
        const { registeredUsers } = get();
        const normalizedEmail = email.trim().toLowerCase();
        const existing = registeredUsers.find(u => u.email.toLowerCase() === normalizedEmail);

        if (existing) {
          return { success: false, error: 'Un compte avec cette adresse email existe déjà.' };
        }

        const newUser = {
          id: generateId('u'),
          name: name.trim(),
          email: normalizedEmail,
          password: password,
          role: role || 'Administrateur',
          createdAt: new Date().toISOString().split('T')[0]
        };

        set(state => ({
          registeredUsers: [...state.registeredUsers, newUser],
          user: { name: newUser.name, email: newUser.email, role: newUser.role },
          isAuthenticated: true,
        }));

        return { success: true };
      },

      login: (email, password) => {
        const { registeredUsers } = get();
        const normalizedEmail = email.trim().toLowerCase();
        const found = registeredUsers.find(
          u => u.email.toLowerCase() === normalizedEmail && u.password === password
        );

        if (!found) {
          return { success: false, error: 'Adresse email ou mot de passe incorrect. Veuillez vérifier vos identifiants ou créer un compte.' };
        }

        set({
          user: { name: found.name, email: found.email, role: found.role },
          isAuthenticated: true,
        });

        return { success: true };
      },

      logout: () => set({ isAuthenticated: false, user: null }),

      settings: {
        currency: 'MAD',
        tvaRate: 20,
        companyName: 'Star Pneumatique',
        companyAddress: 'Zone Industrielle Aïn Sebaâ, Casablanca, Maroc',
        companyPhone: '0661 000 000',
        companyEmail: 'contact@starpneumatique.ma',
        lowStockThreshold: 5,
      },

      // ---- PRODUCTS ----
      addProduct: (product) => set((state) => ({
        products: [...state.products, { ...product, id: generateId('p'), createdAt: new Date().toISOString().split('T')[0] }]
      })),
      updateProduct: (id, data) => set((state) => ({
        products: state.products.map(p => p.id === id ? { ...p, ...data } : p)
      })),
      deleteProduct: (id) => set((state) => ({
        products: state.products.filter(p => p.id !== id)
      })),

      // ---- CATEGORIES ----
      addCategory: (cat) => set((state) => ({
        categories: [...state.categories, { ...cat, id: generateId('cat') }]
      })),
      updateCategory: (id, data) => set((state) => ({
        categories: state.categories.map(c => c.id === id ? { ...c, ...data } : c)
      })),
      deleteCategory: (id) => set((state) => ({
        categories: state.categories.filter(c => c.id !== id)
      })),

      // ---- SUPPLIERS ----
      addSupplier: (sup) => set((state) => ({
        suppliers: [...state.suppliers, { ...sup, id: generateId('s'), createdAt: new Date().toISOString().split('T')[0] }]
      })),
      updateSupplier: (id, data) => set((state) => ({
        suppliers: state.suppliers.map(s => s.id === id ? { ...s, ...data } : s)
      })),
      deleteSupplier: (id) => set((state) => ({
        suppliers: state.suppliers.filter(s => s.id !== id)
      })),

      // ---- CUSTOMERS ----
      addCustomer: (cust) => set((state) => ({
        customers: [...state.customers, { ...cust, id: generateId('c'), createdAt: new Date().toISOString().split('T')[0] }]
      })),
      updateCustomer: (id, data) => set((state) => ({
        customers: state.customers.map(c => c.id === id ? { ...c, ...data } : c)
      })),
      deleteCustomer: (id) => set((state) => ({
        customers: state.customers.filter(c => c.id !== id)
      })),

      // ---- SALES ----
      addSale: (sale) => {
        const { products } = get();
        // Déduire le stock
        const updatedProducts = products.map(p => {
          const line = sale.lines.find(l => l.productId === p.id);
          if (line) return { ...p, stock: Math.max(0, p.stock - line.quantity) };
          return p;
        });
        const newSale = {
          ...sale,
          id: generateId('v'),
          number: `FAC-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
          date: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          sales: [newSale, ...state.sales],
          products: updatedProducts,
        }));
        return newSale;
      },
      updateSaleStatus: (id, status) => set((state) => ({
        sales: state.sales.map(s => s.id === id ? { ...s, status } : s)
      })),
      deleteSale: (id) => set((state) => ({
        sales: state.sales.filter(s => s.id !== id)
      })),

      // ---- PURCHASES ----
      addPurchase: (purchase) => set((state) => ({
        purchases: [
          {
            ...purchase,
            id: generateId('a'),
            number: `BC-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
            date: new Date().toISOString().split('T')[0],
            createdAt: new Date().toISOString(),
          },
          ...state.purchases,
        ]
      })),
      receivePurchase: (id) => {
        const { purchases, products } = get();
        const purchase = purchases.find(p => p.id === id);
        if (!purchase || purchase.status === 'received') return;
        const updatedProducts = products.map(p => {
          const line = purchase.lines.find(l => l.productId === p.id);
          if (line) return { ...p, stock: p.stock + line.quantity };
          return p;
        });
        set((state) => ({
          purchases: state.purchases.map(p => p.id === id ? { ...p, status: 'received' } : p),
          products: updatedProducts,
        }));
      },
      deletePurchase: (id) => set((state) => ({
        purchases: state.purchases.filter(p => p.id !== id)
      })),

      // ---- SETTINGS ----
      updateSettings: (data) => set((state) => ({
        settings: { ...state.settings, ...data }
      })),

      // ---- RESET (demo) ----
      resetToDemo: () => set({
        categories: DEMO_CATEGORIES,
        products: DEMO_PRODUCTS,
        suppliers: DEMO_SUPPLIERS,
        customers: DEMO_CUSTOMERS,
        sales: generateSales(),
        purchases: generatePurchases(),
      }),
    }),
    {
      name: 'star-pneumatique-store',
      version: 3,
    }
  )
);

// ---- SELECTORS ----
export const useProducts = () => useStore(s => s.products);
export const useCategories = () => useStore(s => s.categories);
export const useSuppliers = () => useStore(s => s.suppliers);
export const useCustomers = () => useStore(s => s.customers);
export const useSales = () => useStore(s => s.sales);
export const usePurchases = () => useStore(s => s.purchases);
export const useSettings = () => useStore(s => s.settings);

// ---- COMPUTED SELECTORS ----
export const useDashboardData = () => {
  const { products, sales, purchases, settings } = useStore();

  const totalStock = products.reduce((s, p) => s + p.stock, 0);
  const stockValue = products.reduce((s, p) => s + p.stock * p.price_sell, 0);
  const lowStockProducts = products.filter(p => p.stock <= p.threshold);
  const outOfStock = products.filter(p => p.stock === 0);

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];

  const salesPaid = sales.filter(s => s.status === 'paid');
  const salesToday = salesPaid.filter(s => s.date === today);
  const salesThisMonth = salesPaid.filter(s => s.date >= startOfMonth);
  const salesThisYear = salesPaid.filter(s => s.date >= startOfYear);

  const caToday = salesToday.reduce((s, v) => s + v.total, 0);
  const caMonth = salesThisMonth.reduce((s, v) => s + v.total, 0);
  const caYear = salesThisYear.reduce((s, v) => s + v.total, 0);

  // Top products by sales quantity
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
    .map(([id, data]) => ({
      product: products.find(p => p.id === id),
      ...data,
    }))
    .filter(item => item.product);

  // Monthly sales for chart (last 12 months)
  const monthlySales = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const endD = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthStart = d.toISOString().split('T')[0];
    const monthEnd = endD.toISOString().split('T')[0];
    const monthName = d.toLocaleDateString('fr-FR', { month: 'short' });
    const monthSales = salesPaid.filter(s => s.date >= monthStart && s.date <= monthEnd);
    const revenue = monthSales.reduce((s, v) => s + v.total, 0);
    const count = monthSales.length;
    monthlySales.push({ month: monthName, revenue, count });
  }

  // Category stock distribution
  const categoryStock = [];

  return {
    totalStock,
    stockValue,
    lowStockProducts,
    outOfStock,
    caToday,
    caMonth,
    caYear,
    topProducts,
    monthlySales,
    totalCustomers: useStore.getState().customers.length,
    totalSales: salesPaid.length,
  };
};

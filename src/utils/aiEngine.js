// ============================================================
// MOTEUR IA — Star Pneumatique
// Comprend le langage naturel (conversation simple + questions
// métier) et interroge la base de données (store Zustand) pour
// produire des réponses précises et chiffrées.
// ============================================================

import { formatCurrency, formatDimension, formatDate, calcMargin } from './helpers';

// ------------------------------------------------------------
// Utilitaires de langage
// ------------------------------------------------------------

// Marques diacritiques combinantes (é -> e + U+0301) et apostrophes typographiques
const DIACRITICS = new RegExp('[\\u0300-\\u036f]', 'g');
const APOSTROPHES = new RegExp('[\\u0027\\u2018\\u2019\\u0060]', 'g');

// Minuscules + suppression des accents pour comparer sans surprise
export const normalize = (str) =>
  (str || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .replace(APOSTROPHES, ' ')
    .replace(/-/g, ' ') // "qui es-tu", "FAC-2024-0003" -> mots séparés
    .replace(/\s+/g, ' ')
    .trim();

// Mot entier ("ca" ne doit pas matcher "cadre" ni "chercher")
const word = (q, ...words) =>
  words.some((w) => new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`).test(q));

// Simple sous-chaîne (pour les racines : "vent" -> vente/ventes/vendu)
const part = (q, ...words) => words.some((w) => q.includes(w));

const sum = (arr, fn) => arr.reduce((acc, item) => acc + (fn(item) || 0), 0);

const iso = (d) => d.toISOString().split('T')[0];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ------------------------------------------------------------
// Contexte : tous les agrégats calculés une seule fois
// ------------------------------------------------------------

function buildContext(store) {
  const products = store.products || [];
  const sales = store.sales || [];
  const purchases = store.purchases || [];
  const customers = store.customers || [];
  const suppliers = store.suppliers || [];
  const categories = store.categories || [];
  const settings = store.settings || {};

  const now = new Date();
  const today = iso(now);
  const yesterday = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const startOfWeek = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
  const startOfMonth = iso(new Date(now.getFullYear(), now.getMonth(), 1));
  const startOfPrevMonth = iso(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const endOfPrevMonth = iso(new Date(now.getFullYear(), now.getMonth(), 0));
  const startOfYear = iso(new Date(now.getFullYear(), 0, 1));

  const salesPaid = sales.filter((s) => s.status === 'paid');
  const salesPending = sales.filter((s) => s.status === 'pending');

  const inRange = (list, from, to) =>
    list.filter((s) => s.date >= from && (!to || s.date <= to));

  const salesToday = salesPaid.filter((s) => s.date === today);
  const salesYesterday = salesPaid.filter((s) => s.date === yesterday);
  const salesWeek = inRange(salesPaid, startOfWeek);
  const salesMonth = inRange(salesPaid, startOfMonth);
  const salesPrevMonth = inRange(salesPaid, startOfPrevMonth, endOfPrevMonth);
  const salesYear = inRange(salesPaid, startOfYear);

  const outOfStock = products.filter((p) => p.stock === 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.threshold);

  const totalStock = sum(products, (p) => p.stock);
  const stockValueSell = sum(products, (p) => p.stock * p.price_sell);
  const stockValueBuy = sum(products, (p) => p.stock * p.price_buy);

  const productById = (id) => products.find((p) => p.id === id);

  // Ventes agrégées par produit sur une liste de ventes
  const statsByProduct = (list) => {
    const acc = {};
    list.forEach((sale) => {
      (sale.lines || []).forEach((line) => {
        if (!acc[line.productId]) acc[line.productId] = { qty: 0, revenue: 0 };
        acc[line.productId].qty += line.quantity;
        acc[line.productId].revenue += line.total;
      });
    });
    return Object.entries(acc)
      .map(([id, data]) => ({ product: productById(id), ...data }))
      .filter((item) => item.product)
      .sort((a, b) => b.qty - a.qty);
  };

  const statsByCustomer = (list) => {
    const acc = {};
    list.forEach((sale) => {
      if (!acc[sale.customerId]) acc[sale.customerId] = { total: 0, count: 0 };
      acc[sale.customerId].total += sale.total;
      acc[sale.customerId].count += 1;
    });
    return Object.entries(acc)
      .map(([id, data]) => ({ customer: customers.find((c) => c.id === id), ...data }))
      .filter((item) => item.customer)
      .sort((a, b) => b.total - a.total);
  };

  // Coût d'achat des marchandises vendues
  const costOf = (list) =>
    sum(list, (sale) =>
      sum(sale.lines || [], (line) => {
        const p = productById(line.productId);
        return p ? p.price_buy * line.quantity : 0;
      })
    );

  return {
    products, sales, purchases, customers, suppliers, categories, settings,
    now, today, yesterday, startOfMonth, startOfYear,
    salesPaid, salesPending,
    salesToday, salesYesterday, salesWeek, salesMonth, salesPrevMonth, salesYear,
    caToday: sum(salesToday, (s) => s.total),
    caYesterday: sum(salesYesterday, (s) => s.total),
    caWeek: sum(salesWeek, (s) => s.total),
    caMonth: sum(salesMonth, (s) => s.total),
    caPrevMonth: sum(salesPrevMonth, (s) => s.total),
    caYear: sum(salesYear, (s) => s.total),
    outOfStock, lowStock, totalStock, stockValueSell, stockValueBuy,
    productById, statsByProduct, statsByCustomer, costOf,
  };
}

// ------------------------------------------------------------
// Reconnaissance d'entités dans la question
// ------------------------------------------------------------

// Dimension type "225/45 R17", "225 45 17", "225/45R17"
function findDimension(q) {
  const m = q.match(/(\d{3})\s*[/\-x ]\s*(\d{2})\s*(?:r\s*)?(\d{2})\b/);
  if (!m) return null;
  return { width: +m[1], height: +m[2], diameter: +m[3] };
}

function findProducts(q, products) {
  const dim = findDimension(q);
  const scored = [];

  products.forEach((p) => {
    let score = 0;
    const name = normalize(p.name);
    const brand = normalize(p.brand);

    if (name && q.includes(name)) {
      score += 20 + name.length;
    } else {
      const tokens = name.split(' ').filter((t) => t.length > 3);
      const hits = tokens.filter((t) => q.includes(t));
      if (tokens.length && hits.length === tokens.length) score += 12;
      else if (hits.length >= 2) score += 8;
    }

    if (brand && q.includes(brand)) score += 4;
    if (dim && dim.width === p.width && dim.height === p.height && dim.diameter === p.diameter) {
      score += 25;
    }

    if (score >= 8) scored.push({ p, score });
  });

  return scored.sort((a, b) => b.score - a.score).map((s) => s.p);
}

function findBrand(q, products) {
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))];
  return brands.find((b) => q.includes(normalize(b))) || null;
}

function findCategory(q, categories) {
  return categories.find((c) => {
    const n = normalize(c.name);
    return q.includes(n) || n.split(' / ').some((alias) => alias.length > 2 && q.includes(alias));
  }) || null;
}

// Recherche par nom sur clients / fournisseurs.
// Un seul mot suffit s'il n'appartient qu'à une seule fiche.
function matchByName(q, list) {
  const frequency = {};
  list.forEach((entity) => {
    new Set(normalize(entity.name).split(' ').filter((t) => t.length > 3)).forEach((t) => {
      frequency[t] = (frequency[t] || 0) + 1;
    });
  });

  const scored = [];
  list.forEach((entity) => {
    const name = normalize(entity.name);
    if (!name) return;
    if (q.includes(name)) {
      scored.push({ entity, score: 100 });
      return;
    }
    const tokens = [...new Set(name.split(' ').filter((t) => t.length > 3))];
    const hits = tokens.filter((t) => q.includes(t));
    if (!hits.length) return;
    const isUnique = hits.some((t) => frequency[t] === 1);
    if (hits.length >= 2 || isUnique) {
      scored.push({ entity, score: hits.length * 10 + (isUnique ? 5 : 0) });
    }
  });

  return scored.sort((a, b) => b.score - a.score).map((s) => s.entity);
}

// ------------------------------------------------------------
// Conversation simple (small talk)
// ------------------------------------------------------------

function smallTalk(q, ctx) {
  const company = ctx.settings.companyName || 'Star Pneumatique';

  if (word(q, 'bonjour', 'bjr', 'salut', 'bonsoir', 'hello', 'hi', 'hey', 'coucou', 'salam', 'slm', 'ahlan', 'cc')) {
    return pick([
      `Bonjour ! Je suis l'assistant IA de **${company}**. Comment puis-je vous aider aujourd'hui ?`,
      `Bonjour ! Ravi de vous voir. Posez-moi une question sur votre **stock**, vos **ventes** ou vos **clients**.`,
      `Salut ! Je suis connecté à votre base de données. Demandez-moi par exemple *"CA du mois"* ou *"produits en rupture"*.`,
    ]);
  }

  if (part(q, 'ca va', 'comment vas tu', 'comment allez vous', 'tu vas bien', 'ca roule')) {
    return `Très bien, merci ! Je viens d'analyser vos **${ctx.products.length} références** et **${ctx.sales.length} ventes**. Et vous, que puis-je faire pour vous ?`;
  }

  if (word(q, 'merci', 'thanks', 'thank', 'thx', 'chokran', 'choukran')) {
    return pick([
      `Avec plaisir ! N'hésitez pas si vous avez une autre question.`,
      `Je vous en prie. Je reste disponible pour analyser vos données.`,
    ]);
  }

  if (part(q, 'au revoir', 'a bientot', 'bonne journee', 'bonne soiree') || word(q, 'bye', 'ciao', 'adieu')) {
    return `Au revoir ! Bonne journée et bonnes ventes chez ${company}.`;
  }

  if (part(q, 'qui es tu', 'qui etes vous', 'tu es qui', 'ton nom', 'tu t appelles', 'presente toi', 'c est quoi ton nom')) {
    return `Je suis l'**assistant IA de ${company}**.\n\nJe suis branché directement sur votre base de données : produits, stock, ventes, achats, clients et fournisseurs. Je réponds en langage naturel avec des chiffres réels, jamais inventés.`;
  }

  if (part(q, 'que peux tu faire', 'que sais tu faire', 'tes fonctions', 'tu sers a quoi', 'comment ca marche') || word(q, 'aide', 'help', 'aidez', 'commandes')) {
    return helpMessage();
  }

  if (part(q, 'quelle heure', 'quel jour', 'date du jour', 'on est quel')) {
    return `Nous sommes le **${formatDate(ctx.today)}**, il est **${ctx.now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}**.`;
  }

  if (part(q, 'd accord') || word(q, 'ok', 'okay', 'parfait', 'super', 'genial', 'bravo', 'nickel')) {
    return pick([
      `Parfait ! Autre chose ?`,
      `Content que ça vous aille. Une autre question ?`,
    ]);
  }

  if (word(q, 'blague', 'joke')) {
    return `Pourquoi le pneu est-il toujours de bonne humeur ? Parce qu'il ne se dégonfle jamais devant le travail !\n\nBon, revenons aux choses sérieuses : que voulez-vous savoir sur votre stock ?`;
  }

  return null;
}

function helpMessage() {
  return `**Voici ce que je sais faire :**\n\n- **Ventes** — "CA du mois", "ventes d'aujourd'hui", "comparaison avec le mois dernier"\n- **Stock** — "état du stock", "produits en rupture", "stock du Pilot Sport 4", "stock 225/45 R17"\n- **Produits** — "prix du Primacy 4", "marge du CrossClimate", "produits Michelin"\n- **Top / Flop** — "top 5 des pneus les plus vendus", "produits qui ne se vendent pas"\n- **Clients** — "meilleurs clients", "fiche du Garage Central"\n- **Fournisseurs** — "liste des fournisseurs", "contact de Michelin Maroc"\n- **Rentabilité** — "quelle est ma marge ?", "bénéfice de l'année"\n- **Prévisions** — "prévision du mois prochain"\n- **Réappro** — "que dois-je commander ?"\n- **Documents** — "facture FAC-2024-0012", "bon de commande BC-2024-0003"\n\nEt bien sûr, vous pouvez simplement me dire bonjour.`;
}

// ------------------------------------------------------------
// Réponses métier (interrogation de la base)
// ------------------------------------------------------------

function productSheet(p, ctx) {
  const margin = calcMargin(p.price_buy, p.price_sell);
  const category = ctx.categories.find((c) => c.id === p.category);
  const soldYear = sum(ctx.salesYear, (s) =>
    sum((s.lines || []).filter((l) => l.productId === p.id), (l) => l.quantity)
  );
  const revenueYear = sum(ctx.salesYear, (s) =>
    sum((s.lines || []).filter((l) => l.productId === p.id), (l) => l.total)
  );
  const state = p.stock === 0 ? 'RUPTURE' : p.stock <= p.threshold ? 'STOCK CRITIQUE' : 'DISPONIBLE';

  return `**${p.brand} ${p.name}** — ${formatDimension(p.width, p.height, p.diameter)}\n\n` +
    `- Statut : **${state}**\n` +
    `- Stock actuel : **${p.stock} unités** (seuil d'alerte : ${p.threshold})\n` +
    `- Prix de vente : **${formatCurrency(p.price_sell)}**\n` +
    `- Prix d'achat : ${formatCurrency(p.price_buy)}\n` +
    `- Marge unitaire : **${formatCurrency(p.price_sell - p.price_buy)}** (${margin}%)\n` +
    `- Valeur du stock : **${formatCurrency(p.stock * p.price_sell)}**\n` +
    `- Catégorie : ${category ? category.name : '—'}\n` +
    `- Vendu cette année : **${soldYear} unités** pour ${formatCurrency(revenueYear)}\n` +
    (p.description ? `\n*${p.description}*` : '');
}

function customerSheet(c, ctx) {
  const own = ctx.salesPaid.filter((s) => s.customerId === c.id);
  const total = sum(own, (s) => s.total);
  const last = ctx.sales.filter((s) => s.customerId === c.id)[0];
  const unpaid = ctx.salesPending.filter((s) => s.customerId === c.id);

  return `**${c.name}** (${c.type === 'professionnel' ? 'Professionnel' : 'Particulier'})\n\n` +
    `- Contact : ${c.contact || '—'}\n` +
    `- Téléphone : ${c.phone || '—'}\n` +
    `- Email : ${c.email || '—'}\n` +
    `- Ville : ${c.city || '—'}\n` +
    `- Client depuis : ${formatDate(c.createdAt)}\n` +
    `- Achats payés : **${own.length}** pour un total de **${formatCurrency(total)}**\n` +
    `- Panier moyen : ${own.length ? formatCurrency(Math.round(total / own.length)) : '—'}\n` +
    `- Dernière commande : ${last ? `${last.number} du ${formatDate(last.date)} (${formatCurrency(last.total)})` : 'aucune'}\n` +
    (unpaid.length ? `- **${unpaid.length} facture(s) en attente de paiement** (${formatCurrency(sum(unpaid, (s) => s.total))})\n` : '') +
    (c.notes ? `\n*${c.notes}*` : '');
}

function supplierSheet(s, ctx) {
  const own = ctx.purchases.filter((p) => p.supplierId === s.id);
  const total = sum(own, (p) => p.total);
  const last = own[0];

  return `**${s.name}**\n\n` +
    `- Contact : ${s.contact || '—'}\n` +
    `- Téléphone : ${s.phone || '—'}\n` +
    `- Email : ${s.email || '—'}\n` +
    `- Adresse : ${s.address || '—'}\n` +
    `- RIB : ${s.rib || '—'}\n` +
    `- Commandes passées : **${own.length}** pour **${formatCurrency(total)}**\n` +
    `- Dernière commande : ${last ? `${last.number} du ${formatDate(last.date)}` : 'aucune'}\n` +
    (s.notes ? `\n*${s.notes}*` : '');
}

function documentSheet(q, ctx) {
  const invoice = q.match(/fac[\s-]?(\d{4})[\s-]?(\d{1,4})/) || q.match(/facture\s*(?:n[o°]?\s*)?(\d{1,4})/);
  if (invoice) {
    const needle = invoice[2] ? `FAC-${invoice[1]}-${invoice[2].padStart(4, '0')}` : null;
    const sale = ctx.sales.find(
      (s) => (needle && s.number === needle) || normalize(s.number).endsWith(String(invoice[invoice.length - 1]).padStart(4, '0'))
    );
    if (!sale) return `Je n'ai trouvé aucune facture correspondant à cette référence. Vérifiez le numéro (format **FAC-2024-0001**).`;

    const customer = ctx.customers.find((c) => c.id === sale.customerId);
    const lines = (sale.lines || []).map((l) => {
      const p = ctx.productById(l.productId);
      return `  • ${p ? `${p.brand} ${p.name}` : l.productId} × ${l.quantity} = ${formatCurrency(l.total)}`;
    }).join('\n');

    return `**Facture ${sale.number}**\n\n` +
      `- Date : ${formatDate(sale.date)}\n` +
      `- Client : **${customer ? customer.name : '—'}**\n` +
      `- Statut : **${sale.status === 'paid' ? 'Payée' : sale.status === 'pending' ? 'En attente' : 'Annulée'}**\n` +
      `- Règlement : ${sale.paymentMethod || '—'}\n` +
      `- Lignes :\n${lines}\n` +
      `- Sous-total : ${formatCurrency(sale.subtotal)}\n` +
      `- TVA : ${formatCurrency(sale.tva)}\n` +
      `- **Total TTC : ${formatCurrency(sale.total)}**`;
  }

  const order = q.match(/bc[\s-]?(\d{4})[\s-]?(\d{1,4})/);
  if (order) {
    const needle = `BC-${order[1]}-${order[2].padStart(4, '0')}`;
    const purchase = ctx.purchases.find((p) => p.number === needle);
    if (!purchase) return `Aucun bon de commande **${needle}** dans la base.`;

    const supplier = ctx.suppliers.find((s) => s.id === purchase.supplierId);
    const lines = (purchase.lines || []).map((l) => {
      const p = ctx.productById(l.productId);
      return `  • ${p ? `${p.brand} ${p.name}` : l.productId} × ${l.quantity} = ${formatCurrency(l.total)}`;
    }).join('\n');

    return `**Bon de commande ${purchase.number}**\n\n` +
      `- Fournisseur : **${supplier ? supplier.name : '—'}**\n` +
      `- Date : ${formatDate(purchase.date)} (réception prévue : ${formatDate(purchase.expectedDate)})\n` +
      `- Statut : **${purchase.status === 'received' ? 'Reçue' : purchase.status === 'partial' ? 'Partielle' : 'En attente'}**\n` +
      `- Lignes :\n${lines}\n` +
      `- **Total : ${formatCurrency(purchase.total)}**`;
  }

  return null;
}

// ------------------------------------------------------------
// Point d'entrée : génération de la réponse
// ------------------------------------------------------------

export function generateAIResponse(query, store) {
  const q = normalize(query);
  if (!q) return helpMessage();

  const ctx = buildContext(store);

  // --- 1. Documents référencés explicitement (facture, bon de commande)
  const doc = documentSheet(q, ctx);
  if (doc) return doc;

  // --- 2. Conversation simple, uniquement sur les phrases courtes
  //     (pour ne pas détourner "bonjour, quel est le CA du mois ?")
  const isShort = q.split(' ').length <= 5;
  const asksData =
    word(q, 'ca', 'stock', 'prix', 'marge') ||
    part(q, 'vent', 'chiffre', 'client', 'produit', 'fournisseur', 'facture');
  // "ça va" contient "ca" : la politesse doit toujours primer
  const isCourtesy = part(q, 'ca va', 'ca roule', 'ca marche');
  if (isCourtesy || (isShort && !asksData)) {
    const chat = smallTalk(q, ctx);
    if (chat) return chat;
  }

  // --- 3. Produit précis (nom ou dimension)
  const matchedProducts = findProducts(q, ctx.products);
  if (matchedProducts.length === 1) {
    return productSheet(matchedProducts[0], ctx);
  }
  if (matchedProducts.length > 1) {
    const list = matchedProducts.slice(0, 6).map((p) =>
      `- **${p.brand} ${p.name}** ${formatDimension(p.width, p.height, p.diameter)} — stock **${p.stock}** — ${formatCurrency(p.price_sell)}`
    ).join('\n');
    return `J'ai trouvé **${matchedProducts.length} références** correspondantes :\n\n${list}\n\nPrécisez le modèle exact pour une fiche détaillée.`;
  }

  // --- 4. Fiche client / fournisseur
  if (part(q, 'client', 'acheteur') || part(q, 'fournisseur')) {
    const isSupplier = part(q, 'fournisseur');
    const matched = matchByName(q, isSupplier ? ctx.suppliers : ctx.customers);
    if (matched.length === 1) return isSupplier ? supplierSheet(matched[0], ctx) : customerSheet(matched[0], ctx);
    if (matched.length > 1) {
      return `Plusieurs fiches correspondent :\n\n${matched.slice(0, 6).map((e) => `- **${e.name}** (${e.city || '—'})`).join('\n')}\n\nPrécisez le nom complet.`;
    }
  } else {
    // Nom complet cité sans le mot "client"/"fournisseur"
    const exactCustomer = ctx.customers.find((c) => q.includes(normalize(c.name)));
    if (exactCustomer) return customerSheet(exactCustomer, ctx);
    const exactSupplier = ctx.suppliers.find((s) => q.includes(normalize(s.name)));
    if (exactSupplier) return supplierSheet(exactSupplier, ctx);
  }

  // --- 5. Marque
  const brand = findBrand(q, ctx.products);
  if (brand && !part(q, 'top', 'meilleur', 'rupture')) {
    const list = ctx.products.filter((p) => p.brand === brand);
    const stock = sum(list, (p) => p.stock);
    const value = sum(list, (p) => p.stock * p.price_sell);
    const soldYear = sum(ctx.salesYear, (s) =>
      sum((s.lines || []).filter((l) => list.some((p) => p.id === l.productId)), (l) => l.quantity)
    );
    return `**Marque ${brand}** — ${list.length} référence(s)\n\n` +
      list.map((p) =>
        `- ${p.name} ${formatDimension(p.width, p.height, p.diameter)} — stock **${p.stock}** — ${formatCurrency(p.price_sell)}`
      ).join('\n') +
      `\n\n- Stock total ${brand} : **${stock} pneus**\n- Valeur : **${formatCurrency(value)}**\n- Vendus cette année : **${soldYear} unités**`;
  }

  // --- 6. Ruptures / stock critique / alertes
  if (part(q, 'rupture', 'epuis') || (part(q, 'alerte') && !part(q, 'vent'))) {
    if (!ctx.outOfStock.length && !ctx.lowStock.length) {
      return `Aucune alerte de stock. Toutes vos **${ctx.products.length} références** sont au-dessus du seuil.`;
    }
    let out = '';
    if (ctx.outOfStock.length) {
      out += `**${ctx.outOfStock.length} produit(s) en RUPTURE :**\n\n` +
        ctx.outOfStock.map((p) => `- ${p.brand} ${p.name} (${formatDimension(p.width, p.height, p.diameter)})`).join('\n') + '\n\n';
    }
    if (ctx.lowStock.length) {
      out += `**${ctx.lowStock.length} produit(s) en STOCK CRITIQUE :**\n\n` +
        ctx.lowStock.map((p) => `- ${p.brand} ${p.name} — ${p.stock} restant(s) (seuil ${p.threshold})`).join('\n');
    }
    return out.trim();
  }

  // --- 7. Réapprovisionnement
  if (part(q, 'command', 'reappro', 'acheter', 'approvision')) {
    const toOrder = [...ctx.outOfStock, ...ctx.lowStock];
    if (!toOrder.length) return `Aucun réapprovisionnement nécessaire : tous les niveaux de stock sont sains.`;

    let budget = 0;
    const lines = toOrder.slice(0, 10).map((p) => {
      const soldYear = sum(ctx.salesYear, (s) =>
        sum((s.lines || []).filter((l) => l.productId === p.id), (l) => l.quantity)
      );
      const monthly = Math.ceil(soldYear / Math.max(1, ctx.now.getMonth() + 1));
      const qty = Math.max(10, monthly * 2);
      budget += qty * p.price_buy;
      return `- **${p.brand} ${p.name}** (stock ${p.stock}) → commander **${qty} unités** ≈ ${formatCurrency(qty * p.price_buy)}`;
    }).join('\n');

    return `**Plan de réapprovisionnement prioritaire :**\n\n${lines}\n\n- Budget d'achat estimé : **${formatCurrency(Math.round(budget))}**\n\n*Quantités calculées sur 2 mois de consommation moyenne, minimum 10 unités.*`;
  }

  // --- 8. Top / flop produits
  if (part(q, 'top', 'plus vendu', 'meilleur produit', 'meilleure vente', 'populaire', 'best')) {
    if (part(q, 'client')) {
      const tops = ctx.statsByCustomer(ctx.salesYear).slice(0, 5);
      if (!tops.length) return `Aucune vente payée cette année, impossible de classer les clients.`;
      return `**Top 5 clients (${ctx.now.getFullYear()}) :**\n\n` +
        tops.map((t, i) => `${i + 1}. **${t.customer.name}** — ${formatCurrency(t.total)} sur ${t.count} commande(s)`).join('\n');
    }
    const period = part(q, 'mois') ? 'month' : 'year';
    const stats = ctx.statsByProduct(period === 'month' ? ctx.salesMonth : ctx.salesYear);
    if (!stats.length) return `Aucune donnée de vente sur cette période.`;
    return `**Top 5 des pneus les plus vendus (${period === 'month' ? 'ce mois' : 'cette année'}) :**\n\n` +
      stats.slice(0, 5).map((s, i) =>
        `${i + 1}. **${s.product.brand} ${s.product.name}** ${formatDimension(s.product.width, s.product.height, s.product.diameter)} — **${s.qty} unités** — ${formatCurrency(s.revenue)}`
      ).join('\n');
  }

  if (part(q, 'moins vendu', 'flop', 'invendu', 'se vend pas', 'ne se vendent pas', 'dorman')) {
    const sold = new Set(ctx.statsByProduct(ctx.salesYear).map((s) => s.product.id));
    const dead = ctx.products.filter((p) => !sold.has(p.id));
    if (!dead.length) return `Bonne nouvelle : toutes vos références ont été vendues au moins une fois cette année.`;
    return `**${dead.length} référence(s) sans aucune vente cette année :**\n\n` +
      dead.map((p) => `- ${p.brand} ${p.name} — ${p.stock} en stock (${formatCurrency(p.stock * p.price_sell)} immobilisés)`).join('\n') +
      `\n\nTotal immobilisé : **${formatCurrency(sum(dead, (p) => p.stock * p.price_sell))}**`;
  }

  // --- 9. Meilleurs clients / liste clients
  if (part(q, 'client', 'acheteur')) {
    if (part(q, 'combien', 'nombre')) {
      const pro = ctx.customers.filter((c) => c.type === 'professionnel').length;
      return `Vous avez **${ctx.customers.length} clients** enregistrés : ${pro} professionnels et ${ctx.customers.length - pro} particuliers.`;
    }
    const tops = ctx.statsByCustomer(ctx.salesPaid).slice(0, 5);
    return `**Meilleurs clients (toutes périodes) :**\n\n` +
      tops.map((t, i) => `${i + 1}. **${t.customer.name}** — ${formatCurrency(t.total)} (${t.count} achats)`).join('\n') +
      `\n\nTotal fiches clients : **${ctx.customers.length}**`;
  }

  // --- 10. Fournisseurs
  if (part(q, 'fournisseur')) {
    return `**${ctx.suppliers.length} fournisseurs enregistrés :**\n\n` +
      ctx.suppliers.map((s, i) => {
        const own = ctx.purchases.filter((p) => p.supplierId === s.id);
        return `${i + 1}. **${s.name}** — ${s.city || '—'} — ${s.contact || '—'} — ${own.length} commande(s) / ${formatCurrency(sum(own, (p) => p.total))}`;
      }).join('\n');
  }

  // --- 11. Achats fournisseurs
  if (part(q, 'achat', 'bon de commande', 'livraison', 'reception')) {
    const pending = ctx.purchases.filter((p) => p.status !== 'received');
    return `**Achats fournisseurs :**\n\n` +
      `- Commandes enregistrées : **${ctx.purchases.length}**\n` +
      `- Montant total acheté : **${formatCurrency(sum(ctx.purchases, (p) => p.total))}**\n` +
      `- En attente de réception : **${pending.length}**\n\n` +
      (pending.length
        ? `**À réceptionner :**\n` + pending.slice(0, 6).map((p) => {
            const s = ctx.suppliers.find((x) => x.id === p.supplierId);
            return `- ${p.number} — ${s ? s.name : '—'} — ${formatCurrency(p.total)} — prévu le ${formatDate(p.expectedDate)}`;
          }).join('\n')
        : `Toutes les commandes ont été réceptionnées.`);
  }

  // --- 12. Rentabilité / marge
  if (part(q, 'marge', 'benefice', 'bénéfice', 'profit', 'rentab', 'gagne')) {
    const revenue = ctx.caYear;
    const cost = ctx.costOf(ctx.salesYear);
    const profit = revenue - cost;
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    const best = [...ctx.products].sort((a, b) => calcMargin(b.price_buy, b.price_sell) - calcMargin(a.price_buy, a.price_sell))[0];

    return `**Rentabilité ${ctx.now.getFullYear()} :**\n\n` +
      `- Chiffre d'affaires : **${formatCurrency(revenue)}**\n` +
      `- Coût des marchandises vendues : ${formatCurrency(Math.round(cost))}\n` +
      `- Bénéfice brut : **${formatCurrency(Math.round(profit))}**\n` +
      `- Taux de marge : **${margin}%**\n` +
      (best ? `- Référence la plus rentable : **${best.brand} ${best.name}** (${calcMargin(best.price_buy, best.price_sell)}%)\n` : '') +
      `\n${margin > 30 ? 'Excellente marge, continuez ainsi.' : margin > 20 ? 'Marge correcte, une hausse tarifaire ciblée reste possible.' : 'Marge faible : revoyez vos prix d\'achat ou votre politique tarifaire.'}`;
  }

  // --- 13. Prévisions
  if (part(q, 'prevision', 'predict', 'prochain', 'futur', 'tendance', 'projection')) {
    const monthsElapsed = ctx.now.getMonth() + 1;
    const avgMonthly = Math.round(ctx.caYear / monthsElapsed);
    const trend = ctx.caPrevMonth > 0 ? Math.round(((ctx.caMonth - ctx.caPrevMonth) / ctx.caPrevMonth) * 100) : null;
    const next = Math.round(avgMonthly * (trend !== null ? 1 + Math.max(-0.2, Math.min(0.2, trend / 100)) : 1.05));

    return `**Prévisions commerciales :**\n\n` +
      `- CA moyen mensuel : **${formatCurrency(avgMonthly)}**\n` +
      `- Projection annuelle : **${formatCurrency(avgMonthly * 12)}**\n` +
      `- Estimation du mois prochain : **${formatCurrency(next)}**\n` +
      (trend !== null ? `- Tendance mois en cours vs mois précédent : **${trend > 0 ? '+' : ''}${trend}%**\n` : '') +
      `\n*Basé sur ${monthsElapsed} mois d'historique réel (${ctx.salesYear.length} ventes payées).*`;
  }

  // --- 14. Chiffre d'affaires / ventes
  if (word(q, 'ca') || part(q, 'chiffre', 'revenu', 'vent', 'vendu', 'facture', 'encaiss')) {
    if (part(q, 'aujourd', 'ce jour', 'du jour')) {
      return `**CA d'aujourd'hui (${formatDate(ctx.today)}) :** ${formatCurrency(ctx.caToday)}\n\nSur **${ctx.salesToday.length} vente(s)** payée(s).`;
    }
    if (part(q, 'hier')) {
      return `**CA d'hier :** ${formatCurrency(ctx.caYesterday)} sur ${ctx.salesYesterday.length} vente(s).`;
    }
    if (part(q, 'semaine')) {
      return `**CA des 7 derniers jours :** ${formatCurrency(ctx.caWeek)}\n\nSur **${ctx.salesWeek.length} ventes** payées, soit ${formatCurrency(Math.round(ctx.caWeek / 7))} par jour en moyenne.`;
    }
    if (part(q, 'en attente', 'impay', 'pending', 'non pay')) {
      const total = sum(ctx.salesPending, (s) => s.total);
      if (!ctx.salesPending.length) return `Aucune facture en attente : tout est encaissé.`;
      return `**${ctx.salesPending.length} facture(s) en attente — ${formatCurrency(total)}**\n\n` +
        ctx.salesPending.slice(0, 8).map((s) => {
          const c = ctx.customers.find((x) => x.id === s.customerId);
          return `- ${s.number} — ${c ? c.name : '—'} — ${formatCurrency(s.total)} — ${formatDate(s.date)}`;
        }).join('\n');
    }
    if (part(q, 'derniere vente', 'dernieres vente', 'recent')) {
      return `**Dernières ventes enregistrées :**\n\n` +
        ctx.sales.slice(0, 6).map((s) => {
          const c = ctx.customers.find((x) => x.id === s.customerId);
          return `- ${s.number} — ${formatDate(s.date)} — ${c ? c.name : '—'} — **${formatCurrency(s.total)}** (${s.status === 'paid' ? 'payée' : 'en attente'})`;
        }).join('\n');
    }
    if (part(q, 'mois dernier', 'mois precedent')) {
      return `**CA du mois dernier :** ${formatCurrency(ctx.caPrevMonth)} sur ${ctx.salesPrevMonth.length} ventes.`;
    }
    if (part(q, 'mois')) {
      const trend = ctx.caPrevMonth > 0 ? Math.round(((ctx.caMonth - ctx.caPrevMonth) / ctx.caPrevMonth) * 100) : null;
      return `**CA du mois en cours :** ${formatCurrency(ctx.caMonth)}\n\n` +
        `- Ventes payées ce mois : **${ctx.salesMonth.length}**\n` +
        `- Panier moyen : ${ctx.salesMonth.length ? formatCurrency(Math.round(ctx.caMonth / ctx.salesMonth.length)) : '—'}\n` +
        (trend !== null ? `- Évolution vs mois dernier : **${trend > 0 ? '+' : ''}${trend}%** (${formatCurrency(ctx.caPrevMonth)})` : '');
    }
    if (part(q, 'annee', 'annuel', String(ctx.now.getFullYear()))) {
      return `**CA de l'année ${ctx.now.getFullYear()} :** ${formatCurrency(ctx.caYear)}\n\n` +
        `- Ventes payées : **${ctx.salesYear.length}**\n` +
        `- Panier moyen : ${ctx.salesYear.length ? formatCurrency(Math.round(ctx.caYear / ctx.salesYear.length)) : '—'}`;
    }

    return `**Synthèse des ventes :**\n\n` +
      `- Aujourd'hui : **${formatCurrency(ctx.caToday)}** (${ctx.salesToday.length} ventes)\n` +
      `- Ce mois : **${formatCurrency(ctx.caMonth)}** (${ctx.salesMonth.length} ventes)\n` +
      `- Cette année : **${formatCurrency(ctx.caYear)}** (${ctx.salesYear.length} ventes)\n` +
      `- Factures en attente : **${ctx.salesPending.length}** (${formatCurrency(sum(ctx.salesPending, (s) => s.total))})\n` +
      `- Total documents émis : ${ctx.sales.length}`;
  }

  // --- 15. Catégories
  const category = findCategory(q, ctx.categories);
  if (category || part(q, 'categorie', 'famille')) {
    const rows = (category ? [category] : ctx.categories).map((c) => {
      const list = ctx.products.filter((p) => p.category === c.id);
      return `- **${c.name}** : ${list.length} référence(s), **${sum(list, (p) => p.stock)} pneus**, valeur ${formatCurrency(sum(list, (p) => p.stock * p.price_sell))}`;
    }).join('\n');
    return `**Répartition par catégorie :**\n\n${rows}`;
  }

  // --- 16. Stock global / inventaire
  if (part(q, 'stock', 'inventaire', 'disponible', 'combien de pneu', 'quantite')) {
    return `**État global du stock :**\n\n` +
      `- Quantité totale : **${ctx.totalStock} pneus**\n` +
      `- Références actives : **${ctx.products.length}**\n` +
      `- Valeur au prix de vente : **${formatCurrency(ctx.stockValueSell)}**\n` +
      `- Valeur au prix d'achat : ${formatCurrency(ctx.stockValueBuy)}\n` +
      `- Plus-value potentielle : **${formatCurrency(ctx.stockValueSell - ctx.stockValueBuy)}**\n` +
      `- En rupture : **${ctx.outOfStock.length}** | Stock critique : **${ctx.lowStock.length}**`;
  }

  // --- 17. Comptages divers
  if (part(q, 'combien', 'nombre', 'total')) {
    return `**Vue d'ensemble de la base :**\n\n` +
      `- Produits : **${ctx.products.length}** (${ctx.totalStock} pneus en stock)\n` +
      `- Clients : **${ctx.customers.length}**\n` +
      `- Fournisseurs : **${ctx.suppliers.length}**\n` +
      `- Ventes : **${ctx.sales.length}**\n` +
      `- Achats : **${ctx.purchases.length}**\n` +
      `- Catégories : **${ctx.categories.length}**`;
  }

  // --- 18. Infos société
  if (part(q, 'societe', 'entreprise', 'adresse', 'contact', 'tva', 'parametre')) {
    const s = ctx.settings;
    return `**${s.companyName || 'Star Pneumatique'}**\n\n` +
      `- Adresse : ${s.companyAddress || '—'}\n` +
      `- Téléphone : ${s.companyPhone || '—'}\n` +
      `- Email : ${s.companyEmail || '—'}\n` +
      `- Devise : ${s.currency || 'MAD'}\n` +
      `- Taux de TVA : ${s.tvaRate ?? 20}%`;
  }

  // --- 19. Small talk en dernier recours (phrases longues polies)
  const chat = smallTalk(q, ctx);
  if (chat) return chat;

  // --- 20. Repli
  return `Je n'ai pas bien saisi votre demande.\n\n${helpMessage()}`;
}

// Suggestions proposées dans l'interface
export const SUGGESTIONS = [
  'Quel est le CA du mois ?',
  'Quels produits sont en rupture ?',
  'Top 5 des pneus les plus vendus',
  'Qui sont mes meilleurs clients ?',
  'Quelle est ma marge bénéficiaire ?',
  'Que dois-je commander en priorité ?',
  'État du stock global',
  'Prévisions du mois prochain',
];

export const QUICK_CHIPS = [
  'CA du mois',
  'Ruptures de stock',
  'Top ventes',
  'Que commander ?',
];

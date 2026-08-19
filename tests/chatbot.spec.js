import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@star-pneumatique.ma', password: 'admin' };

async function login(page) {
  await page.goto('/');
  await page.getByPlaceholder('exemple@star-pneumatique.ma').fill(ADMIN.email);
  await page.locator('input[type="password"]').first().fill(ADMIN.password);
  await page.getByRole('button', { name: /connexion|se connecter|acceder|accéder/i }).first().click();
  // Le tableau de bord est monté une fois authentifié
  await expect(page.locator('.sidebar')).toBeVisible();
}

// L'indicateur de saisie porte lui aussi .chatbot-bubble.assistant :
// on l'exclut pour ne compter que les vraies réponses.
const answers = (page) => page.locator('.chatbot-bubble.assistant:not(.chatbot-typing)');

// Envoie une question et renvoie le texte de la réponse de l'assistant
async function ask(page, question) {
  const bubbles = answers(page);
  const before = await bubbles.count();
  await page.locator('.chatbot-input').fill(question);
  // Le bouton est désactivé tant que l'état React n'a pas la saisie :
  // le clic attend donc naturellement que l'UI soit synchronisée.
  await page.locator('.chatbot-send').click();
  await expect(bubbles).toHaveCount(before + 1, { timeout: 15000 });
  return (await bubbles.nth(before).innerText()).trim();
}

test.describe('Chatbot flottant', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('la bulle est visible en bas à droite sur le tableau de bord', async ({ page }) => {
    const fab = page.locator('.chatbot-fab');
    await expect(fab).toBeVisible();

    // Réellement ancrée en bas à droite de la fenêtre
    const box = await fab.boundingBox();
    const viewport = page.viewportSize();
    expect(box.x + box.width).toBeGreaterThan(viewport.width - 100);
    expect(box.y + box.height).toBeGreaterThan(viewport.height - 100);

    await page.screenshot({ path: 'test-results/01-bulle-fermee.png' });
  });

  test('le badge affiche le nombre de produits sous seuil', async ({ page }) => {
    const badge = page.locator('.chatbot-fab-badge');
    await expect(badge).toBeVisible();
    // 5 produits sont sous leur seuil dans le jeu de données de démo
    await expect(badge).toHaveText(/^\d+$/);
  });

  test("ouverture du panneau et message d'accueil", async ({ page }) => {
    await page.locator('.chatbot-fab').click();
    const panel = page.locator('.chatbot-panel');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Assistant IA');
    await expect(panel).toContainText('Connecté à votre base de données');
    await expect(answers(page).first()).toContainText('Star Pneumatique');
    await page.screenshot({ path: 'test-results/02-panneau-ouvert.png' });
  });

  test('la touche Entrée envoie le message', async ({ page }) => {
    await page.locator('.chatbot-fab').click();
    await page.locator('.chatbot-input').fill('bonjour');
    await page.locator('.chatbot-input').press('Enter');
    await expect(answers(page)).toHaveCount(2, { timeout: 15000 });
    // Le champ est vidé après envoi
    await expect(page.locator('.chatbot-input')).toHaveValue('');
  });

  test('répond aux questions simples de conversation', async ({ page }) => {
    await page.locator('.chatbot-fab').click();

    expect(await ask(page, 'bonjour')).toMatch(/Bonjour|Salut/);
    expect(await ask(page, 'ça va ?')).toContain('Très bien');
    expect(await ask(page, 'qui es-tu ?')).toContain('assistant IA');
    expect(await ask(page, 'merci')).toMatch(/plaisir|je vous en prie/i);

    await page.screenshot({ path: 'test-results/03-conversation.png' });
  });

  test('donne des informations précises issues de la base de données', async ({ page }) => {
    await page.locator('.chatbot-fab').click();

    // Fiche produit par nom — chiffres réels du store
    const fiche = await ask(page, 'stock du Pilot Sport 4');
    expect(fiche).toContain('Michelin Pilot Sport 4');
    expect(fiche).toContain('225/45 R17');
    expect(fiche).toContain('45 unités');
    expect(fiche).toContain('2.500,00 MAD');

    // Recherche par dimension
    const parDimension = await ask(page, '235/55 R19');
    expect(parDimension).toContain('Scorpion Verde');

    // Rupture de stock : Pilot Road 4 est le seul à 0 dans la démo
    const ruptures = await ask(page, 'quels produits sont en rupture ?');
    expect(ruptures).toContain('RUPTURE');
    expect(ruptures).toContain('Pilot Road 4');

    // Fiche client
    const client = await ask(page, 'fiche client Garage Central');
    expect(client).toContain('Garage Central Casablanca');
    expect(client).toContain('0661 111 222');

    // Fournisseur
    const fournisseur = await ask(page, 'contact du fournisseur Michelin Maroc');
    expect(fournisseur).toContain('Youssef Benali');

    // Document précis
    const facture = await ask(page, 'facture FAC-2024-0003');
    expect(facture).toContain('FAC-2024-0003');
    expect(facture).toContain('Total TTC');

    await page.screenshot({ path: 'test-results/04-donnees-precises.png' });
  });

  test('les puces de raccourci déclenchent une réponse', async ({ page }) => {
    await page.locator('.chatbot-fab').click();
    const bubbles = answers(page);
    await page.getByRole('button', { name: 'Ruptures de stock' }).click();
    await expect(bubbles).toHaveCount(2, { timeout: 15000 });
    await expect(bubbles.nth(1)).toContainText('RUPTURE');
  });

  test('la conversation survit à la navigation entre les pages', async ({ page }) => {
    await page.locator('.chatbot-fab').click();
    await ask(page, 'CA du mois');

    await page.getByRole('link', { name: 'Produits' }).click();
    await expect(page.locator('.page-title')).toContainText('Produits');

    // Le panneau reste ouvert avec l'historique
    await expect(page.locator('.chatbot-panel')).toBeVisible();
    await expect(page.locator('.chatbot-bubble.user')).toContainText('CA du mois');
  });

  test('la bulle est masquée sur la page Assistant IA', async ({ page }) => {
    await page.getByRole('link', { name: 'Assistant IA' }).click();
    await expect(page.locator('.page-title')).toContainText('Assistant IA');
    await expect(page.locator('.chatbot-fab')).toHaveCount(0);

    // …et la page plein écran utilise bien le même moteur
    await page.locator('.ai-input').fill('stock du Pilot Sport 4');
    await page.locator('.ai-input').press('Enter');
    await expect(page.locator('.ai-messages')).not.toContainText('analyse vos données', { timeout: 15000 });
    await expect(page.locator('.ai-message.assistant').nth(1)).toContainText('45 unités');
    await page.screenshot({ path: 'test-results/05-page-assistant.png' });
  });

  test('aucune erreur console pendant une session complète', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.locator('.chatbot-fab').click();
    await ask(page, 'bonjour');
    await ask(page, 'état du stock');
    await ask(page, 'que dois-je commander ?');
    await page.locator('.chatbot-fab').click(); // fermeture

    expect(errors).toEqual([]);
  });
});

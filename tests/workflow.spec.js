import { test, expect } from '@playwright/test';

const api = 'http://127.0.0.1:3088/api/items';
const sample = { product: 'Node.js', vendor: 'OpenJS Foundation', version: '24.11.1', category: 'Runtime', environment: 'Staging', priority: 'Medium' };
const screenshot = (page, name) => page.screenshot({ path: `evidence/${name}.png`, fullPage: true });

test('watchlist CRUD and filters with browser evidence', async ({ page, request }) => {
  expect((await request.post(api, { data: sample })).status()).toBe(201);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Node.js' })).toBeVisible();
  await page.getByLabel('Product', { exact: true }).fill('React');
  await page.getByLabel('Vendor', { exact: true }).fill('Meta');
  await page.getByLabel('Installed version').fill('19.2.0');
  await page.getByRole('button', { name: 'Add software' }).click();
  await expect(page.getByText('React added.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'React', exact: true })).toBeVisible();
  await screenshot(page, '01-create-and-list');
  await page.reload();
  await page.getByLabel('Filter by category').selectOption('Framework');
  await expect(page).toHaveURL(/category=Framework/);
  await expect(page.getByText('1 matching record')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Node.js' })).toHaveCount(0);
  await screenshot(page, '02-category-filter');
  await page.getByRole('link', { name: 'React', exact: true }).click();
  await expect(page).toHaveURL(/\/items\/[a-f0-9-]+$/);
  await expect(page.getByRole('heading', { name: 'React', exact: true })).toBeVisible();
  await screenshot(page, '03-record-detail');
  await page.getByRole('link', { name: 'Back to watchlist' }).click();
  const row = page.getByRole('row', { name: /React/ });
  await row.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Installed version').fill('19.2.1');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('React updated.')).toBeVisible();
  await expect(row).toContainText('19.2.1');
  await screenshot(page, '04-update');
  await row.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Keep record' }).click();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Delete', exact: true }).click();
  await screenshot(page, '05-delete-confirmation');
  await page.getByRole('button', { name: 'Delete record' }).click();
  await expect(page.getByText('React deleted.')).toBeVisible();
  await expect(row).toHaveCount(0);
  await screenshot(page, '06-delete-result');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.getByRole('listitem').filter({ hasText: 'Node.js' }).getByRole('button', { name: 'Edit' })).toBeVisible();
  await screenshot(page, '07-mobile');
});

test('capture actual API requests and responses', async ({ page, request }) => {
  const blocks = [];
  async function call(method, path, expected, data) {
    const response = await request.fetch(api + path, { method, data });
    expect(response.status()).toBe(expected);
    const result = response.status() === 204 ? null : await response.json();
    blocks.push({ method, path, expected, result });
    return result;
  }
  const created = await call('POST', '', 201, { ...sample, product: 'Vite', category: 'Framework' });
  await call('GET', '?category=Framework&q=vite', 200);
  await call('GET', '/' + created.id, 200);
  await call('PUT', '/' + created.id, 200, { ...created, version: '7.3.8' });
  await call('DELETE', '/' + created.id, 204);
  await call('GET', '/' + created.id, 404);
  await page.setContent('<meta charset="utf-8"><style>body{background:#020617;color:#e2e8f0;font:16px system-ui;padding:28px} main{display:grid;grid-template-columns:1fr 1fr;gap:14px}section{background:#0f172a;padding:16px;border-radius:8px}h2{color:#5eead4;font:600 14px monospace;overflow-wrap:anywhere}pre{font-size:12px;white-space:pre-wrap}</style><h1>VulnWatch Lab 8 · REST API responses</h1><p>Requests sent by Playwright against the running Express server with an isolated SQLite database.</p><main></main>');
  await page.evaluate(entries => {
    for (const entry of entries) {
      const section = document.createElement('section');
      const heading = document.createElement('h2');
      heading.textContent = `${entry.method} /api/items${entry.path} → ${entry.expected}`;
      const body = document.createElement('pre');
      body.textContent = entry.result === null ? 'No content' : JSON.stringify(entry.result, null, 2);
      section.append(heading, body);
      document.querySelector('main').append(section);
    }
  }, blocks);
  await screenshot(page, '08-api-testing');
});

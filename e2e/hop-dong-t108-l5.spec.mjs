// T108 L5 (INDEX C20 f, C21): MS22 bước 3 — khối Căn cứ hợp đồng đọc từ gói thầu, Phụ lục 1 có Số lô + thuế GTGT theo dòng (mặc định 8%),
// Phụ lục 5 mẫu bảo lãnh không nhập; danh mục Mẫu hợp đồng thêm 11.0–11.2 chưa có tệp (Ngừng áp dụng), 7.3 / 7.4 / 7.5 / 7.7 / 8.x chờ xác nhận, mẫu 2 / 4 / 6 bản 18/11.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const HD = 'HĐ-2026-0052', HREF = '#/hop-dong/' + encodeURIComponent(HD);
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-1\d\d|ngoài BPMN|C2\d|T108|❓/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const act = (page, label) => page.locator('.task-acts [data-act]', { hasText: label }).click();
const ok = (page) => page.locator('.vmodal #ok').click();
async function openTask(page, who, n) {
  await as(page, who);
  const id = await page.evaluate(([w, k]) => Flow.caseTokens(w).find((t) => String(t.task) === String(k)).id, [who, n]);
  await goto(page, '#/task/' + id);
  await expect(page.locator('.pg-title, h1').first()).toHaveText(/Xem chi tiết hồ sơ|Xử lý hồ sơ/);
}

test('MS22 bước 3: Căn cứ hợp đồng từ gói thầu; Phụ lục 1 có Số lô, thuế GTGT theo dòng; Phụ lục 5 chỉ gửi kèm mẫu', async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'phd');
  await goto(page, HREF);
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  await page.locator('[data-hd-newcase]').click();
  await act(page, 'Hoàn thành tiếp nhận');
  await page.locator('[data-ef-chk="hdDuHoSo"]').check();
  await ok(page);
  await expect(page).toHaveURL(/#\/viec-cua-toi$/);
  await openTask(page, 'phd', 3);
  await act(page, 'Hoàn thành body và phụ lục giá');
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Căn cứ hợp đồng');
  await expect(m).toContainText('Căn cứ quyết định phê duyệt KQLCNT số');
  await expect(m).toContainText('Căn cứ biên bản thương thảo hợp đồng (lập ở bước thương thảo)');
  await expect(m).toContainText('Phụ lục 1 — Danh mục hàng hóa, dịch vụ và giá cả');
  await expect(m).toContainText('Số lô');
  await expect(m).toContainText('Thuế GTGT (8%)');
  await expect(m).toContainText('Phụ lục 5 — Các mẫu bảo lãnh');
  expect(await m.innerText()).not.toMatch(BA);
  // Số lô = đợt giao hàng chứa hạng mục (hồ sơ theo dõi): 2 hạng mục đầu ở đợt 1, 2 hạng mục sau ở đợt 2.
  const v = await page.evaluate(() => window.EForms.hd.vars(null));
  expect(v.items.map((r) => r.lo)).toEqual(['Lô 1', 'Lô 1', 'Lô 2', 'Lô 2']);
  expect(v.items.every((r) => r.vat === 8)).toBe(true);
  expect(page.errors).toEqual([]);
});

test('Danh mục Mẫu hợp đồng: 11.0–11.2 chưa có tệp, Ngừng áp dụng; 7.3 / 8.x chờ xác nhận; mẫu 2 / 4 / 6 bản 18/11', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  const rows = await page.evaluate(() => Catalog.rows('mau-hop-dong').map((r) => [r.code, r.active, r.description, r.file]));
  const by = Object.fromEntries(rows.map((r) => [r[0], r]));
  for (const c of ['11.0', '11.1', '11.2']) { expect(by[c][1]).toBe(false); expect(by[c][3]).toBe(''); expect(by[c][2]).toContain('Chưa có tệp mẫu'); }
  for (const c of ['7.3', '7.4', '7.5', '7.7', '8.0', '8.1', '8.2']) { expect(by[c][1]).toBe(true); expect(by[c][2]).toContain('Chờ VHT xác nhận'); }
  for (const c of ['2', '4', '6']) expect(by[c][2]).toContain('18/11/2026');
  expect(rows.map((r) => r[0]).indexOf('11.2') + 1).toBe(rows.map((r) => r[0]).indexOf('9'));
  expect(by['1.0'][3]).toContain('TT10_30_60');
});

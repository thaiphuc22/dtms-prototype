// Kho comment prototype 10/12 ChauNNM1 (cụm Thầu, không cần làm rõ): đơn vị VNĐ ở Danh sách / Thêm mới / Chi tiết KHLCNT (#610, #616–#622),
// thứ tự khối Hồ sơ nguồn (#611–#613), Hồ sơ nguồn là liên kết (#615), Đối tượng nguồn hiện tên (#623), card Tổ thẩm định (#624),
// ô ngày eForm là vht-calendar (#628), cột Hình thức / Phương thức LCNT sau Tên gói thầu (#631, #632).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|P-THAU|DX-THAU|GIẢ LẬP|PROTO-|undefined|NaN/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, key) => page.locator(`.dx-tabs [data-ttab="${key}"]`).click();
const heads = (page) => page.locator('main .vtable thead th').allInnerTexts();

test('#610: Danh sách KHLCNT — cột Tổng giá gói thầu theo VNĐ', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  const h = await heads(page);
  expect(h).toContain('Tổng giá các gói thầu (VNĐ)');
  expect(h.join('|')).not.toContain('tỷ đồng');
  const i = h.indexOf('Tổng giá các gói thầu (VNĐ)');
  const v = await page.locator('main .vtable tbody tr').first().locator('td').nth(i).innerText();
  expect(v).toMatch(/^\d{1,3}(\.\d{3})+$|^-$/);
  expect(page.errors).toEqual([]);
});

test('#611–#613: Thêm mới KHLCNT — Đấu thầu trước, Hồ sơ chủ trương, Giá trị còn lại (VNĐ) đứng đầu khối Hồ sơ nguồn', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await as(page, 'thau');
  await goto(page, '#/khlcnt/create');
  const labels = await card(page, 'Hồ sơ nguồn').locator('.vfield label').allInnerTexts();
  expect(labels.slice(0, 6)).toEqual(['Đấu thầu trước', 'Hồ sơ chủ trương đấu thầu trước đã phê duyệt', 'Giá trị kinh phí được phép phân bổ còn lại (VNĐ)',
    'Loại hồ sơ nguồn', 'Hồ sơ nguồn', 'Loại dự án nguồn']);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#615–#623: Chi tiết KHLCNT — giá trị VNĐ, Hồ sơ nguồn là liên kết cả mã và tên, Văn bản phê duyệt hiện tên đối tượng nguồn', async ({ page }) => {
  const KH = 'KHLCNT-2026-0011';
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  const main = page.locator('main');
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('Tổng giá các gói thầu (VNĐ)');
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('152.000.000.000');
  // #615: liên kết gồm cả mã và tên
  const link = main.locator('a.link-red[href^="#/dxms/"]', { hasText: 'ĐXMS-2026-0072' }).first();
  await expect(link).toContainText(' - ');
  expect(await main.innerText()).not.toContain('tỷ đồng');
  // #621
  await tab(page, 'can-cu');
  await expect(main.locator('tfoot')).toContainText('Tổng giá các gói thầu (VNĐ)');
  // #622, #623
  await tab(page, 'tai-lieu');
  const vb = card(page, 'Văn bản phê duyệt');
  await expect(vb.locator('thead')).toContainText('Giá trị được duyệt (VNĐ)');
  const src = vb.locator('tbody tr').first().locator('td').nth(1);
  await expect(src).toHaveAttribute('title', 'ĐXMS-2026-0072');
  await expect(src.locator('a')).not.toHaveText('ĐXMS-2026-0072');
  expect(await main.innerText()).not.toContain('tỷ đồng');
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#624: Chi tiết KHLCNT tab Thành phần tham gia — card Tổ thẩm định thay Phân công và trình ký', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0020'));
  await tab(page, 'thanh-phan');
  await expect(card(page, 'Tổ thẩm định')).toHaveCount(1);
  await expect(page.locator('main')).not.toContainText('Phân công và trình ký');
  expect(page.errors).toEqual([]);
});

test('#631, #632: Danh sách gói thầu — Hình thức LCNT, Phương thức LCNT ngay sau Tên gói thầu; dòng tổng đúng cột giá', async ({ page }) => {
  await fresh(page, '#/goi-thau');
  const h = await heads(page);
  const i = h.indexOf('Tên gói thầu');
  expect(h.slice(i, i + 3)).toEqual(['Tên gói thầu', 'Hình thức LCNT', 'Phương thức LCNT']);
  // Dòng tổng nằm dưới cột Giá gói thầu.
  const p = h.findIndex((x) => x.startsWith('Giá gói thầu'));
  const foot = page.locator('main .vtable tfoot tr').first();
  const spans = await foot.locator('td').evaluateAll((tds) => tds.map((td) => td.colSpan));
  expect(spans.slice(0, 2).reduce((a, b) => a + b, 0)).toBe(p);
  expect(page.errors).toEqual([]);
});

test('#628: eForm MS18 bước 13 — Ngày Phiếu nhận xét là ô chọn ngày (icon lịch)', async ({ page }) => {
  const KH = 'KHLCNT-2026-0016', CASE = 'HSKH-2026-0016';
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'binh');
  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  await page.locator(`[data-kh-sample="${KH}"]`).click();
  await expect(page).toHaveURL(new RegExp('#/task/' + CASE + ':k'));
  await page.locator('.task-acts [data-act]', { hasText: 'Kết quả thẩm định' }).click();
  await page.locator('.vmodal #ok').click();
  await expect(page).toHaveURL(/#\/viec-cua-toi$/);
  const id = await page.evaluate(() => (Flow.caseTokens('thau').find((t) => String(t.task) === '13') || {}).id);
  expect(id).toBeTruthy();
  await as(page, 'thau');
  await goto(page, '#/task/' + id);
  await page.locator('.task-acts [data-act]', { hasText: 'Ghi nhận ý kiến' }).click();
  const d = page.locator('.vmodal .vdate', { has: page.locator('[data-ef="khPnxNgay"]') });
  await expect(d).toHaveCount(1);
  await expect(d.locator('[data-vdate-pick]')).toBeVisible();
  await d.locator('[data-ef="khPnxNgay"]').fill('20102026');
  await expect(d.locator('[data-ef="khPnxNgay"]')).toHaveValue('20/10/2026');
  expect(page.errors).toEqual([]);
});

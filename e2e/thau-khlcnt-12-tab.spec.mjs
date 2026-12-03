// PROTO-THAU-KHLCNT (prototype Excel của BA, bản 03/12): Chi tiết KHLCNT 12 tab — thêm Căn cứ & Hạng mục, Tài liệu & Văn bản, Thành phần tham gia,
// Tiến trình; Thông tin chung có khối I (Mật / Không mật, Người soạn thảo); form Thêm mới có Người soạn thảo, Mật, Loại dự án nguồn, Đấu thầu trước.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|P-THAU|GIẢ LẬP|PROTO-|undefined|NaN/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard').filter({ has: page.locator('h3', { hasText: title }) });
const tab = (page, key) => page.locator(`.dx-tabs [data-ttab="${key}"]`).click();
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };

test('KHLCNT đã phê duyệt (Tổng Công ty): 4 tab mới có dữ liệu, không lộ mã nội bộ', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0009'));
  const tabs = page.locator('.dx-tabs .tab');
  await expect(tabs.nth(1)).toHaveText('Căn cứ & Hạng mục');
  await expect(tabs.nth(11)).toHaveText('Tiến trình');
  const i = card(page, 'I. Thông tin khởi tạo KHLCNT');
  await expect(i).toContainText('Người soạn thảo');
  await expect(i).toContainText('Không mật');

  await tab(page, 'can-cu');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('12869/QĐ-CNVTQĐ');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('ĐXMS-2026-0077');
  const src = card(page, 'Hồ sơ nguồn và điều kiện lập KHLCNT');
  await expect(src).toContainText('Đã phê duyệt');
  await expect(src).toContainText('tỷ đồng');
  const hm = card(page, 'Danh mục mua sắm và phân bổ hạng mục');
  expect(await hm.locator('tbody tr').count()).toBeGreaterThan(0);
  await expect(hm.locator('tfoot')).toContainText('Tổng giá các gói thầu');

  await tab(page, 'tai-lieu');
  await expect(card(page, 'Văn bản phê duyệt').locator('tbody tr')).toHaveCount(1);
  expect(await card(page, 'Danh mục tài liệu pháp lý liên quan').locator('tbody tr').count()).toBeGreaterThan(1);

  await tab(page, 'thanh-phan');
  const tp = card(page, 'Thành phần tham gia');
  await expect(tp).toContainText('Tổ thẩm định KHLCNT');
  await expect(tp).not.toContainText('Ban Đầu tư – Xây dựng Tập đoàn');
  await expect(card(page, 'Phân công và trình ký').locator('tbody tr')).toHaveCount(5);

  await tab(page, 'tien-trinh');
  const st = page.locator('main .steps-h .sh');
  await expect(st).toHaveCount(6);
  await expect(page.locator('main .steps-h .sh.done')).toHaveCount(6);
  await expect(card(page, 'Lịch sử xử lý').locator('tbody tr').first()).toBeVisible();
  await expect(card(page, 'Dữ liệu điều khiển chuyển bước')).toContainText('Thành công');

  await tab(page, 'goi');
  await expect(card(page, 'Danh mục mua sắm và phân bổ hạng mục')).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('KHLCNT cấp Tập đoàn: Tiến trình có bước 3b / 4b / 5, Thành phần có Ban ĐTXD, căn cứ theo mẫu Tập đoàn', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0016'));
  await tab(page, 'can-cu');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('1093/QĐ-CNVTQĐ');
  await tab(page, 'thanh-phan');
  await expect(card(page, 'Thành phần tham gia')).toContainText('Ban Đầu tư – Xây dựng Tập đoàn');
  await tab(page, 'tien-trinh');
  await expect(page.locator('main .steps-h .sh')).toHaveCount(7);
  await expect(page.locator('main .steps-h')).toContainText('3b');
  await expect(page.locator('main .steps-h')).toContainText('4b');
  await expect(page.locator('main .steps-h .sh.on')).toHaveCount(1);
  for (const k of ['info', 'can-cu', 'tai-lieu', 'thanh-phan', 'tham-dinh', 'tien-trinh']) {
    await tab(page, k);
    expect(await page.locator('main').innerText(), k).not.toMatch(BA);
  }
  expect(page.errors).toEqual([]);
});

test('Form Thêm mới KHLCNT: Người soạn thảo, Mật, Loại dự án nguồn, Đấu thầu trước bắt buộc hồ sơ chủ trương', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/create');
  const form = page.locator('main form[data-kh-form]');
  await expect(form).toContainText('Người soạn thảo');
  await expect(form).toContainText('Mật / Không mật');
  await expect(card(page, 'Hồ sơ nguồn và điều kiện lập KHLCNT')).toContainText('Loại dự án nguồn');
  await expect(page.locator('#kh-prebid-doc')).toBeDisabled();
  await pick(page, 'kh-prebid', 'CO');
  await expect(page.locator('#kh-prebid-doc')).toBeEnabled();
  expect(page.errors).toEqual([]);
});

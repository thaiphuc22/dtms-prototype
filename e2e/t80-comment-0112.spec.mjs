// Kho comment 01/12 (hienvd #293–#296): Thêm mới KHLCNT bỏ Giá trị được duyệt / Văn bản phê duyệt (chuyển sang Chi tiết), Người phụ trách tìm
// theo người dùng SSO; Thêm mới hợp đồng nguồn Tờ trình ĐXMS có bảng hàng hoá. #297, #298 (thỏa thuận khung, đơn hàng) ở b3-backlog.spec.mjs.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };
const card = (page, title) => page.locator('main .vcard').filter({ has: page.locator('h3', { hasText: title }) });

test('#293, #294, #295: form Thêm mới KHLCNT bỏ hai ô nguồn; Người phụ trách tìm theo họ tên / tên đăng nhập SSO; Chi tiết có khối Văn bản phê duyệt', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/create');
  const form = page.locator('main form[data-kh-form]');
  await expect(form).not.toContainText('Giá trị được duyệt');
  await expect(form).not.toContainText('Văn bản phê duyệt');
  await page.locator('[data-vsel="kh-owner"]').click();
  await page.locator('.vsel-panel .vsel-filter input').fill('hungnv12');
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveCount(1);
  await expect(page.locator('.vsel-panel [data-opt]')).toContainText('Nguyễn Văn Hùng (hungnv12)');
  await page.locator('.vsel-panel .vsel-filter input').fill('minhnv');
  await expect(page.locator('.vsel-panel [data-opt]').first()).toContainText('Nguyễn Văn Minh (minhnv) - Trung tâm Vô tuyến');
  await page.keyboard.press('Escape');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0009'));
  await expect(card(page, 'Kiểm soát giá trị')).not.toContainText('Văn bản phê duyệt');
  await page.locator('.dx-tabs [data-ttab="tai-lieu"]').click(); // PROTO-THAU-KHLCNT 03/12: khối ở tab Tài liệu & Văn bản
  const vb = card(page, 'Văn bản phê duyệt');
  await expect(vb.locator('tbody tr')).toHaveCount(1);
  await expect(vb.locator('thead')).toContainText('Ngày ban hành');
  expect(page.errors).toEqual([]);
});

test('#296: Thêm mới hợp đồng nguồn Tờ trình ĐXMS có bảng hàng hoá sao chép từ ĐXMS, lưu thành hạng mục hợp đồng', async ({ page }) => {
  await fresh(page, '#/hop-dong/create');
  await goto(page, '#/hop-dong/create');
  await pick(page, 'hd-srck', 'TTR');
  await expect(page.locator('main [data-hd-hmdel]')).toHaveCount(0); // 03/12 #389: bảng Hạng mục luôn hiện, trống tới khi Thêm mới
  await page.locator('[data-vsel="hd-dx"]').click();
  const opt = page.locator('.vsel-panel [data-opt]').first();
  const dx = await opt.getAttribute('data-opt');
  await opt.click();
  // 01/12 #318: dòng của tờ trình là Khoản mục chi phí; chọn dòng nào thì dòng đó vào bảng Hạng mục (ĐVT, Số lượng, Đơn giá, Thành tiền).
  await page.locator('[data-vsel="hd-km"]').click();
  expect(await page.locator('.vsel-panel [data-opt]').count()).toBeGreaterThan(0);
  await page.locator('.vsel-panel [data-opt="0"]').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click(); // 03/12 #389: Thêm mới vào Hạng mục hợp đồng
  const goods = page.locator('main .span3', { has: page.locator('h4', { hasText: 'Hạng mục hợp đồng' }) });
  await expect(goods.locator('thead')).toContainText('Giá trị HĐ phân bổ (VNĐ)'); // 02/12 #345–#348
  await expect(goods.locator('thead')).toContainText('Số tờ trình');
  await expect(goods.locator('tbody tr')).toHaveCount(1);
  expect(dx).toMatch(/^ĐXMS-/);
  expect(page.errors).toEqual([]);
});

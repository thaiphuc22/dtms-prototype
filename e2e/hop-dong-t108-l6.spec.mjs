// T108 L6: HĐ PO lấy lĩnh vực theo HĐ khung (người nhận thông báo giao hàng MS23 đúng với PO dịch vụ); P-81 — đơn hàng = HĐ PO, ĐH-… cũ chỉ xem.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test('HĐ PO lấy lĩnh vực theo HĐ khung: khung hàng hóa → PO hàng hóa; khung dịch vụ (mẫu 4) → PO dịch vụ', async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
  await fresh(page, '#/thoa-thuan-khung');
  expect(await page.evaluate(() => [HopDong.fieldOf('HĐ-2026-0060'), HopDong.fieldOf('HĐ-2026-0061')])).toEqual(['Hàng hóa', 'Hàng hóa']);
  // Khung dịch vụ phi tư vấn (mẫu 4) + một PO gắn khung, nạp như bản ghi tạo trên prototype.
  await page.evaluate(() => {
    const k = JSON.parse(JSON.stringify(HopDong.find('HĐ-2026-0060'))), p = JSON.parse(JSON.stringify(HopDong.find('HĐ-2026-0061')));
    Object.assign(k, { code: 'HĐ-2026-0960', mau: '4', goods: 'Dịch vụ', title: 'HĐ khung dịch vụ vận hành phòng đo' });
    Object.assign(p, { code: 'HĐ-2026-0961', fw: 'HĐ-2026-0960', mau: undefined, title: 'HĐ PO dịch vụ vận hành quý I' });
    localStorage.setItem('dtms-proto-hop-dong', JSON.stringify({ hd: [k, p], add: {} }));
  });
  await page.reload();
  expect(await page.evaluate(() => [HopDong.fieldOf('HĐ-2026-0960'), HopDong.fieldOf('HĐ-2026-0961')])).toEqual(['Phi tư vấn', 'Phi tư vấn']);
  expect(await page.evaluate(() => D.openPoints['P-81'].def)).toMatch(/^Người dùng 03\/12: đơn hàng = HĐ PO/);
  expect(page.errors).toEqual([]);
});

test('SCR-87 HĐ khung & HĐ PO: khung nhập từ hệ thống cũ là HĐ Khung — một màn Chi tiết hợp đồng, đơn hàng cũ là HĐ PO (#483), tên theo HĐ khung', async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
  await fresh(page, '#/thoa-thuan-khung');
  await expect(page.locator('.pg-title')).toHaveText('Danh sách HĐ khung');
  await expect(page.locator('.sidebar, nav').first()).toContainText('HĐ khung & HĐ PO');
  await expect(page.locator('main thead')).toContainText('Mã HĐ khung');
  await expect(page.locator('main thead')).toContainText('Giá trị PO đã ký (VNĐ)'); // #514 (10/12)
  // Khung cũ có trong Danh sách hợp đồng, Loại HĐ Khung; lĩnh vực dịch vụ → mẫu 4.
  expect(await page.evaluate(() => ['TTK-2026-0003', 'TTK-2026-0005'].map((c) => { const h = HopDong.find(c); return [h.kindK, h.legacy, h.mau, HopDong.fieldOf(c)]; })))
    .toEqual([['TTK', true, '2', 'Hàng hóa'], ['TTK', true, '4', 'Phi tư vấn']]);
  await page.locator('main tbody a.link', { hasText: 'TTK-2026-0005' }).click();
  await expect(page).toHaveURL(/#\/hop-dong\/TTK-2026-0005/);
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết hợp đồng');
  await page.locator('.dx-tabs [data-ttab="po"]').click();
  const po = page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Danh sách HĐ PO' }) });
  await expect(po.locator('tbody tr', { hasText: 'ĐH-2026-0005-01' })).toContainText('Đã hoàn thành') // 04/12 #501: 5 trạng thái;
  await expect(page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Đơn hàng nhập từ hệ thống cũ' }) })).toHaveCount(0);
  await expect(page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Đã gọi theo hạng mục khung' }) })).toContainText('350.000.000');
  await po.locator('a.link', { hasText: 'ĐH-2026-0005-01' }).click();
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết hợp đồng');
  await page.locator('.dx-tabs [data-ttab="fw"]').click();
  await expect(page.locator('main')).toContainText('TTK-2026-0005');
  expect(page.errors).toEqual([]);
});

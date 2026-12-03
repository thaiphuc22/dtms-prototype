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

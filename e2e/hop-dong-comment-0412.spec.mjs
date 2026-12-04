// Kho comment 03/12–04/12 Nhi (#421, #424, #473–#478, #480, #481, #483, #484) — người dùng duyệt 04/12.
// Chi tiết hợp đồng: Bảo lãnh theo hệ thống cũ, KCS theo lần bàn giao, Đợt bàn giao theo cột hệ thống cũ, Thêm mới đợt bàn giao, Tạo BB thanh lý;
// bỏ Phần còn phải bàn giao, Kiểm soát điều chỉnh, chú thích tab Tài liệu; Xuất Excel ở tab Hàng hóa.
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, k) => page.locator(`.dx-tabs [data-ttab="${k}"]`).click();
const HD = 'HĐ-2025-0187';

test.beforeEach(async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
});

test('#421, #424, #473–#478: Bảo lãnh một bảng; Tiến độ không còn KCS; Bàn giao theo cột hệ thống cũ; bỏ Kiểm soát điều chỉnh, chú thích Tài liệu; Xuất Excel hàng hoá', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'phd');
  const main = page.locator('main');
  // #421
  await tab(page, 'bd');
  await expect(card(page, 'Bảo đảm thực hiện hợp đồng')).toHaveCount(0);
  await expect(card(page, 'Bảo lãnh tạm ứng')).toHaveCount(0);
  const bl = card(page, 'Bảo lãnh');
  expect(await bl.locator('thead th').allInnerTexts()).toEqual(['STT', 'Nội dung', 'Tỷ lệ bảo lãnh (%)', 'Số tiền bảo lãnh (VNĐ)', 'Số văn bản', 'Ngày phát hành', 'Ngày hết hiệu lực', 'Ngân hàng']);
  await expect(bl.locator('tbody tr', { hasText: 'Bảo lãnh thực hiện hợp đồng' })).toContainText('4.560.000.000');
  await expect(bl.locator('tbody tr', { hasText: 'Bảo lãnh tạm ứng' })).toContainText('Deutsche Bank');
  // #424, #473
  await tab(page, 'td');
  await expect(main).toContainText('Tỷ lệ hoàn thành');
  await expect(main).not.toContainText('theo khối lượng mốc');
  await expect(card(page, 'Kết quả kiểm tra chất lượng (KCS)')).toHaveCount(0);
  // #478, #474, #473
  await tab(page, 'bg');
  const bg = page.locator('[data-hd-bg]');
  expect(await bg.locator('thead th').allInnerTexts()).toEqual(['STT', 'Đợt GH', 'Ngày GH theo TB', 'Người GH', 'Địa điểm GH', 'Ghi chú', 'BB phạt / PL điều chỉnh', 'Ngày GH thực tế', 'Số BBBG', 'File BBBG', 'Ngày upload BBBG', 'Tình trạng']);
  await expect(bg.locator('tbody tr', { hasText: 'Đợt 1' })).toContainText('Đã giao');
  await expect(bg.locator('tbody tr', { hasText: 'Đợt 2' })).toContainText('BBP-HĐ0187-01'); // biên bản phạt chậm giao đợt 2
  await expect(card(page, 'Phần còn phải bàn giao')).toHaveCount(0);
  await expect(card(page, 'Kết quả kiểm tra chất lượng (KCS)').locator('tbody tr', { hasText: 'Đợt 1' })).toContainText('Đạt');
  // #475, #476, #477
  await tab(page, 'vb');
  await expect(card(page, 'Kiểm soát điều chỉnh')).toHaveCount(0);
  await tab(page, 'doc');
  await expect(main).not.toContainText('Gồm tài liệu của hợp đồng');
  await tab(page, 'hm');
  await expect(main).not.toContainText('Tải mẫu Phụ lục 1');
  await page.locator('[data-hd-hhxls]').click();
  expect(await lastToast(page)).toContain('Xuất Excel danh sách hàng hoá thành công');
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#480: Thêm mới đợt bàn giao — hợp đồng chưa có MS23 ghi đợt theo thông báo (bắt buộc ngày, người, địa điểm); chỉ Phòng Hợp đồng', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'minh');
  await tab(page, 'bg');
  await expect(page.locator('[data-hd-bgnew]')).toHaveCount(0);
  await as(page, 'phd');
  await page.locator('[data-hd-bgnew]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Thêm mới đợt bàn giao');
  await m.locator('#bg-b').fill('');
  await m.locator('#bg-ok').click();
  await expect(m.locator('#bg-f-n')).toContainText('Bạn cần nhập Ngày GH theo TB.');
  await expect(m.locator('#bg-f-b')).toContainText('Bạn cần nhập Người GH.');
  await m.locator('#bg-n').fill('15/12/2026');
  await m.locator('#bg-b').fill('Nguyễn Hữu Đạt — đại diện nhà thầu');
  await m.locator('#bg-g').fill('Giao bộ hiệu chuẩn còn lại');
  await m.locator('#bg-ok').click();
  expect(await lastToast(page)).toContain('Thêm mới đợt bàn giao thành công');
  const r = page.locator('[data-hd-bg] tbody tr', { hasText: 'Đợt 3' });
  await expect(r).toContainText('15/12/2026');
  await expect(r).toContainText('Nguyễn Hữu Đạt');
  await expect(r).toContainText('Giao bộ hiệu chuẩn còn lại');
  await expect(r).toContainText('Chưa giao');
  // Lưu lại sau khi tải lại trang.
  await page.reload();
  await tab(page, 'bg');
  await expect(page.locator('[data-hd-bg] tbody tr', { hasText: 'Đợt 3' })).toContainText('15/12/2026');
  expect(page.errors).toEqual([]);
});

test('#481: Tạo BB thanh lý — hợp đồng yêu cầu thanh lý, đã giao đủ, chưa có hồ sơ thanh lý; hợp đồng sang Thanh lý', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await as(page, 'phd');
  const code = await page.evaluate(() => (HopDong.all().find((h) => h.kindK !== 'PO' && h.kindK !== 'TTK' && h.st === 'TH' && !h.liq && h.code !== 'HĐ-2026-0052'
    && HopDong.tlYc(h.code) && (h.dl || []).length && h.dl.every((d) => d[3])) || {}).code);
  expect(code).toBeTruthy();
  await go(page, '#/hop-dong/' + encodeURIComponent(code));
  await tab(page, 'tl');
  await page.locator('[data-hd-tlnew]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Điều kiện thanh lý');
  await m.locator('#tl-ok').click();
  expect(await lastToast(page)).toContain('Tạo biên bản thanh lý thành công');
  await expect(card(page, 'Hồ sơ thanh lý')).toContainText('HSTL-');
  await expect(page.locator('[data-hd-tlnew]')).toHaveCount(0);
  expect(await page.evaluate((c) => HopDong.find(c).st, code)).toBe('TL');
  // Hợp đồng không yêu cầu thanh lý (mẫu 10) không có nút.
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0187'));
  await tab(page, 'tl');
  await expect(page.locator('[data-hd-tlnew]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

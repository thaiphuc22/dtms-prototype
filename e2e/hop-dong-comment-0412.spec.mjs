// Kho comment 03/12–04/12 Nhi (#421, #424, #473–#478, #480, #481, #483, #484) — người dùng duyệt 04/12.
// #480 (Thêm mới đợt bàn giao), #481 (Tạo BB thanh lý) thay bằng #502, #509 (04/12) — test ở hop-dong-comment-0412b.spec.mjs.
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
  // 04/12 #502: thêm Mã hồ sơ, Trạng thái thay Tình trạng (Ngày GH theo TB → Ngày GH dự kiến).
  expect(await bg.locator('thead th').allInnerTexts()).toEqual(['STT', 'Đợt GH', 'Mã hồ sơ', 'Ngày GH dự kiến', 'Người GH', 'Địa điểm GH', 'Ghi chú', 'BB phạt / PL điều chỉnh', 'Ngày GH thực tế', 'Số BBBG', 'File BBBG', 'Ngày upload BBBG', 'Trạng thái']);
  await expect(bg.locator('tbody tr', { hasText: 'Đợt 1' })).toContainText('Đã bàn giao');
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


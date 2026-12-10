// Kho comment 04/12 Nhi #513–#522 (trả lời 10/12): SCR-87 tên cột, lọc Trạng thái; SCR-86 HĐ khung Thông tin chung, Hàng hóa phân trang,
// Tài liệu bỏ Xuất Excel; Thanh lý: Thông tin thanh lý (điều kiện theo hợp đồng — P-HD-17), Tạo yêu cầu thanh lý, Mã / Trạng thái hồ sơ.
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, k) => page.locator(`.dx-tabs [data-ttab="${k}"]`).click();
const KHUNG = '#/hop-dong/' + encodeURIComponent('HĐ-2026-0060');

test.beforeEach(async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
});

test('#513, #514, #515: Danh sách HĐ khung — Giá trị PO đã ký, Giá trị còn lại; lọc theo 5 trạng thái', async ({ page }) => {
  await fresh(page, '#/thoa-thuan-khung');
  const th = await page.locator('main thead th').allInnerTexts();
  expect(th).toContain('Giá trị PO đã ký (VNĐ)');
  expect(th).toContain('Giá trị còn lại (VNĐ)');
  expect(th.join('|')).not.toMatch(/Đã gọi|^Còn lại/);
  await page.locator('[data-adv-toggle], button', { hasText: 'Tìm kiếm nâng cao' }).first().click();
  const st = page.locator('main .vfield', { hasText: 'Trạng thái' }).first();
  await st.locator('[data-vsel]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['Dự thảo', 'Chờ ký', 'Đang thực hiện', 'Đã hoàn thành', 'Huỷ hợp đồng']);
  expect(page.errors).toEqual([]);
});

test('#516, #517, #518: HĐ khung — Thông tin chung như hợp đồng thường; Hàng hóa có phân trang; Tài liệu không có Xuất Excel', async ({ page }) => {
  await fresh(page, KHUNG);
  const info = card(page, 'Thông tin chung hợp đồng');
  for (const t of ['Mã hợp đồng', 'Số hợp đồng', 'Loại hợp đồng', 'Đối tác ký hợp đồng', 'Đơn vị sử dụng', 'Người thực hiện', 'Yêu cầu biên bản thanh lý']) await expect(info).toContainText(t);
  await tab(page, 'hm');
  await expect(card(page, 'Danh sách hàng hoá').locator('[data-pager^="hdp-hh-"]').first()).toBeVisible();
  await tab(page, 'doc');
  await expect(page.locator('[data-hd-docs] .vcard-h')).not.toContainText('Xuất Excel');
  expect(page.errors).toEqual([]);
});

test('#519: HĐ khung — Thông tin thanh lý, nút Tạo yêu cầu thanh lý chỉ bấm được khi mọi HĐ PO đã xong', async ({ page }) => {
  await fresh(page, KHUNG);
  await as(page, 'phd');
  await tab(page, 'tl');
  await expect(card(page, 'Thông tin thanh lý')).toContainText('Điều kiện thanh lý');
  await expect(page.locator('[data-hd-tlnew]')).toHaveText(/Tạo yêu cầu thanh lý/);
  await expect(page.locator('[data-hd-tlnew]')).toBeDisabled();
  await expect(page.locator('[data-hd-tl-note]')).toContainText('HĐ PO đang thực hiện');
  await expect(card(page, 'HĐ PO thuộc HĐ khung').locator('tbody tr').first()).toContainText('HĐ-2026-0061');
  expect(page.errors).toEqual([]);
});

test('#520, #521, #522: Thanh lý — Thông tin thanh lý theo hợp đồng; Hồ sơ thanh lý có Mã, Trạng thái hồ sơ, Bước hiện tại; không còn Tình trạng, bảng nghĩa vụ', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0021'));
  await tab(page, 'tl');
  const ti = card(page, 'Thông tin thanh lý');
  for (const t of ['Yêu cầu lập biên bản thanh lý', 'Thời hạn thanh lý', 'Điều kiện thanh lý']) await expect(ti).toContainText(t);
  await expect(page.locator('main')).not.toContainText('Nghĩa vụ');
  const hs = card(page, 'Hồ sơ thanh lý');
  await expect(hs).toContainText('HSTL-2026-0009');
  await expect(hs).toContainText('Trạng thái hồ sơ');
  await expect(hs).toContainText('Đang xử lý');
  await expect(hs).toContainText('Bước hiện tại');
  await expect(hs).not.toContainText('Tình trạng');
  await expect(hs).not.toContainText('Trạng thái dữ liệu');
  expect(page.errors).toEqual([]);
});

test('#519: Tạo yêu cầu thanh lý → hồ sơ MS23.04 có Mã hồ sơ, Trạng thái Đang xử lý', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0027'));
  await as(page, 'phd');
  await tab(page, 'tl');
  await page.locator('[data-hd-tlnew]').click();
  await expect(page.locator('.vmodal')).toContainText('Điều kiện thanh lý theo hợp đồng');
  await page.locator('.vmodal #tl-ok').click();
  expect(await lastToast(page)).toContain('Tạo yêu cầu thanh lý thành công');
  const hs = card(page, 'Hồ sơ thanh lý');
  await expect(hs).toContainText('HSTL-');
  await expect(hs).toContainText('Đang xử lý');
  expect(page.errors).toEqual([]);
});

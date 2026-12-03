// T108 L3 — MS23.01 theo trả lời BA 03/12 (INDEX C20 d): văn bản phát sinh / phụ lục chỉ lập khi hợp đồng đã ký;
// sửa dữ liệu nhập sai (không phải sửa đổi hợp đồng) bằng Sửa thông tin ở Chi tiết hợp đồng, ghi Lịch sử tác động.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-1\d\d|P-HD|ngoài BPMN|\[Q\d|\*\*\*\*/;
const href = (c) => '#/hop-dong/' + encodeURIComponent(c);
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const tab = (page, t) => page.locator(`.dx-tabs [data-ttab="${t}"]`).click();
const info = (page) => page.locator('.vcard', { hasText: 'Thông tin chung hợp đồng' });

test('Văn bản phát sinh chỉ lập khi hợp đồng đã ký: Soạn / Trình ký không có nút, có chú thích; đã ký có nút', async ({ page }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'phd');
  // HĐ-2026-0052 chưa có hồ sơ MS22 (Soạn Hợp đồng), HĐ-2026-0047 Trình ký
  for (const c of ['HĐ-2026-0052', 'HĐ-2026-0047']) {
    await goto(page, href(c));
    await tab(page, 'vb');
    await expect(page.locator('[data-hd-vb-wait]')).toHaveText('Văn bản phát sinh và phụ lục sửa đổi hợp đồng lập được sau khi hợp đồng đã ký.');
    await expect(page.locator('[data-hd-annex], [data-hd-newnt="MS23.01"]')).toHaveCount(0);
    await tab(page, 'info');
    await expect(page.locator('[data-hd-edit]')).toHaveCount(0);
  }
  // Hợp đồng đã ký (Đôn đốc giao hàng): có Thêm phụ lục, không có chú thích chờ ký
  await goto(page, href('HĐ-2026-0012'));
  await tab(page, 'vb');
  await expect(page.locator('[data-hd-annex]')).toBeVisible();
  await expect(page.locator('[data-hd-vb-wait]')).toHaveCount(0);
  expect(await page.locator('.main').innerText()).not.toMatch(BA);
  expect(errs).toEqual([]);
});

test('Sửa thông tin: chỉ trường không thuộc nội dung đã ký, bắt buộc lý do, ghi Lịch sử tác động; hợp đồng đã thanh lý / người khác không sửa', async ({ page }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'dvsd');
  await goto(page, href('HĐ-2026-0012'));
  await expect(info(page)).toBeVisible();
  await expect(page.locator('[data-hd-edit]')).toHaveCount(0);
  await as(page, 'phd');
  await page.locator('[data-hd-edit]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('chỉ thay đổi bằng phụ lục hợp đồng');
  // Không có trường giá trị, số / ngày ký, đối tác trong dialog
  await expect(m.locator('label', { hasText: /Giá trị|Số hợp đồng|Ngày ký|Đối tác/ })).toHaveCount(0);
  // Thiếu lý do
  await m.locator('#ed-ok').click();
  await expect(m.locator('#ed-f-why .msg')).toBeVisible();
  // Có lý do, chưa đổi gì
  await m.locator('#ed-why').fill('Nhập nhầm đầu mối KCS khi nhập hợp đồng từ dữ liệu cũ');
  await m.locator('#ed-ok').click();
  await expect(m.locator('#ed-none')).toBeVisible();
  // Đổi Đầu mối KCS, Ghi chú
  await m.locator('#ed-kcs').fill('Phòng Đảm bảo hàng hóa — Lê Thị Mai');
  await m.locator('#ed-note').fill('Đã đối chiếu bản hợp đồng giấy');
  await m.locator('#ed-ok').click();
  await expect(m).toHaveCount(0);
  await expect(info(page)).toContainText('Phòng Đảm bảo hàng hóa — Lê Thị Mai');
  await expect(info(page)).toContainText('Đã đối chiếu bản hợp đồng giấy');
  await page.locator('[data-hd-log]').click();
  await expect(page.locator('.vmodal')).toContainText('Sửa thông tin: Đầu mối KCS:');
  await expect(page.locator('.vmodal')).toContainText('→ Phòng Đảm bảo hàng hóa — Lê Thị Mai; Ghi chú: - → Đã đối chiếu bản hợp đồng giấy — lý do: Nhập nhầm đầu mối KCS');
  await page.keyboard.press('Escape');
  // Lưu bền qua tải lại
  await page.reload();
  await expect(info(page)).toContainText('Phòng Đảm bảo hàng hóa — Lê Thị Mai');
  // Hợp đồng đã thanh lý (Hoàn thành): dữ liệu khoá, không có Sửa thông tin
  await goto(page, href('HĐ-2025-0152'));
  await expect(info(page)).toBeVisible();
  await expect(page.locator('[data-hd-edit]')).toHaveCount(0);
  expect(await page.locator('.main').innerText()).not.toMatch(BA);
  expect(errs).toEqual([]);
});

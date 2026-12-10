// Kho comment 04/12 Nhi #496–#511 (người dùng 04/12 "làm như Nhi comment"; bàn giao, nghiệm thu, thanh toán chạy song song — thanh toán / tạm ứng
// được ngay sau ký; thanh lý chỉ khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-|UC-|task 0|Prototype|minh hoạ|GIẢ LẬP/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, k) => page.locator(`.dx-tabs [data-ttab="${k}"]`).click();
const opts = (page) => page.locator('.vsel-panel [data-opt]');
const HD = 'HĐ-2025-0187';
const GOODS = ['Hàng hóa sẵn có', 'Hàng hóa theo yêu cầu', 'Hàng hóa sẵn có và dịch vụ', 'Hàng hóa theo yêu cầu và dịch vụ', 'Hàng hóa phần mềm/license phần mềm',
  'Hàng hóa đơn giản, sẵn có', 'Hàng hóa đơn giản, sẵn có và dịch vụ', 'Hàng hóa đơn giản phần mềm/license phần mềm', 'Dịch vụ phi tư vấn', 'Dịch vụ phi tư vấn vận chuyển',
  'Dịch vụ phi tư vấn đào tạo', 'Dịch vụ tư vấn', 'Dịch vụ đơn giản', 'Dịch vụ đơn giản vận chuyển', 'Dịch vụ đơn giản đào tạo'];
const ST5 = ['Dự thảo', 'Chờ ký', 'Đang thực hiện', 'Đã hoàn thành', 'Huỷ hợp đồng'];

test.beforeEach(async ({ page }) => {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
});

test('#497, #500, #501: Danh sách hợp đồng — 5 trạng thái, lọc Loại hàng hóa 15 loại', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const main = page.locator('main');
  await expect(main.locator('tbody tr', { hasText: HD })).toContainText('Đang thực hiện');
  expect(await main.innerText()).not.toMatch(/Soạn Hợp đồng|Đôn đốc giao hàng/);
  await page.locator('main button', { hasText: /Tìm kiếm nâng cao/ }).first().click();
  await page.locator('[data-vsel="tf-hdl-st"]').click();
  await expect(opts(page)).toHaveText(ST5);
  await page.keyboard.press('Escape');
  await page.locator('[data-vsel="tf-hdl-hh"]').click();
  await expect(opts(page)).toHaveText(GOODS);
  expect(page.errors).toEqual([]);
});

test('#498–#500: Thêm mới hợp đồng — Phạm vi hợp đồng sau Loại HĐ, Điều kiện thanh toán trước Hình thức ký, Hàng hóa 15 loại', async ({ page }) => {
  await fresh(page, '#/hop-dong/create/GT-2026-0027');
  const labels = await page.locator('main .grid3 .vfield label').allInnerTexts();
  const at = (l) => labels.findIndex((x) => x.trim() === l);
  expect(at('Phạm vi hợp đồng')).toBe(at('Loại hợp đồng') + 1);
  expect(at('Điều kiện thanh toán')).toBeLessThan(at('Hình thức ký'));
  await page.locator('[data-vsel="hd-scope"]').click();
  await expect(opts(page)).toHaveText(['HĐ trong nước', 'HĐ quốc tế']);
  await page.keyboard.press('Escape');
  await page.locator('[data-vsel="hd-goods"]').click();
  await expect(opts(page)).toHaveText(GOODS);
  // Hàng hóa đơn giản chọn thẳng nhóm mẫu 7.x; HĐ quốc tế dùng mẫu 9 / 10.
  expect(await page.evaluate(() => HopDong.mauPick('HD', 'Hàng hóa đơn giản, sẵn có', '100').code)).toBe('7.2');
  expect(await page.evaluate(() => HopDong.mauPick('HD', 'Hàng hóa sẵn có', '10 / 30 / 60', null, 'HĐ quốc tế').code)).toBe('10');
  expect(page.errors).toEqual([]);
});

test('#496, #503, #504: Hàng hóa phân trang, không chú thích; tab Hàng hóa đã nhận riêng; KCS theo đợt có File kết quả KCS', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  const main = page.locator('main');
  await tab(page, 'hm');
  await expect(main).not.toContainText('Theo Phụ lục 1 của hợp đồng');
  await expect(card(page, 'Danh sách hàng hoá').locator('[data-pager]')).toBeVisible();
  await tab(page, 'bg');
  await expect(card(page, 'Hàng hóa đã nhận')).toHaveCount(0);
  const kcs = card(page, 'Kết quả kiểm tra chất lượng (KCS)');
  expect(await kcs.locator('thead th').allInnerTexts()).toEqual(['STT', 'Đợt GH', 'Số BBBG', 'Ngày kiểm tra', 'Kết quả', 'File kết quả KCS']);
  await expect(kcs.locator('tbody tr', { hasText: 'Đợt 1' })).toContainText('KCS-');
  await tab(page, 'nh');
  await expect(card(page, 'Hàng hóa đã nhận').locator('[data-pager]')).toBeVisible();
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#502, #506: Tạo yêu cầu bàn giao theo đợt dự kiến → Đang bàn giao, Mã hồ sơ; Tạo đợt nghiệm thu theo đợt bàn giao', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'minh');
  await tab(page, 'bg');
  await expect(page.locator('[data-hd-bgnew]')).toHaveCount(0);
  await as(page, 'phd');
  const bg = page.locator('[data-hd-bg]');
  await expect(bg.locator('tbody tr', { hasText: 'Đợt 2' })).toContainText('Quá hạn');
  // Đợt 2 chưa bàn giao → chưa đủ điều kiện nghiệm thu; Đợt 1 đã có nghiệm thu.
  await expect(page.locator('[data-hd-ntnew]')).toHaveCount(0);
  await page.locator('[data-hd-bgnew]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Tạo yêu cầu bàn giao');
  await m.locator('#bg-b').fill('');
  await m.locator('#bg-ok').click();
  await expect(m.locator('#bg-f-b')).toContainText('Bạn cần nhập Người giao hàng.');
  await m.locator('#bg-b').fill('Nguyễn Hữu Đạt — đại diện nhà thầu');
  await m.locator('#bg-ok').click();
  expect(await lastToast(page)).toContain('Tạo yêu cầu bàn giao thành công');
  const r2 = bg.locator('tbody tr', { hasText: 'Đợt 2' });
  await expect(r2).toContainText('Đang bàn giao');
  await expect(r2).toContainText('HSBG-');
  await expect(page.locator('[data-hd-bgnew]')).toHaveCount(0); // không còn đợt dự kiến
  // #506: đợt Đang bàn giao đủ điều kiện nghiệm thu.
  await page.locator('[data-hd-ntnew]').click();
  await expect(m).toContainText('Tạo đợt nghiệm thu');
  await m.locator('#nt-ok').click();
  expect(await lastToast(page)).toContain('Tạo đợt nghiệm thu thành công');
  await expect(page.locator('[data-hd-nt] tbody tr', { hasText: 'BG-02' })).toContainText('Đang nghiệm thu');
  await page.reload();
  await tab(page, 'bg');
  await expect(page.locator('[data-hd-bg] tbody tr', { hasText: 'Đợt 2' })).toContainText('Đang bàn giao');
  expect(page.errors).toEqual([]);
});

test('#505: Xuất nhập khẩu sửa được (Phòng Hợp đồng)', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'phd');
  await tab(page, 'bg');
  const x = page.locator('[data-hd-xnk-card]');
  await expect(x).not.toContainText('chờ BA');
  await x.locator('[data-hd-xnk]').click();
  await page.locator('.vmodal #xk-tk').fill('102500999001');
  await page.locator('.vmodal #xk-ok').click();
  await expect(x).toContainText('102500999001');
  expect(page.errors).toEqual([]);
});

test('#507: Tạo hồ sơ thanh toán theo đợt dự kiến — không chờ nghiệm thu', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'dvsd');
  await tab(page, 'pay');
  await page.locator('[data-hd-pay]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Tạo hồ sơ thanh toán');
  await m.locator('#pay-ok').click();
  expect(await lastToast(page)).toContain('Tạo hồ sơ thanh toán thành công');
  await expect(card(page, 'Hồ sơ thanh toán').locator('tbody tr', { hasText: 'Thanh toán đợt 2' })).toContainText('Đang lập');
  expect(page.errors).toEqual([]);
});

test('#508: Tạo văn bản phát sinh → hồ sơ MS23.01, cột Mã hồ sơ, Trạng thái', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'phd');
  await tab(page, 'vb');
  const vb = card(page, 'Văn bản phát sinh');
  expect((await vb.locator('thead th').allInnerTexts()).slice(0, 3)).toEqual(['STT', 'Mã hồ sơ', 'Loại văn bản']);
  await page.locator('[data-hd-annex]').click();
  const m = page.locator('.vmodal');
  await expect(m).toContainText('Tạo văn bản phát sinh');
  await m.locator('#ax-ok').click();
  await expect(m.locator('#ax-f1')).toContainText('Bạn cần nhập Nội dung / sự việc phát sinh.');
  await m.locator('#ax-c').fill('Gia hạn giao đợt 2 do chờ giấy phép xuất khẩu');
  await m.locator('#ax-ok').click();
  expect(await lastToast(page)).toContain('Tạo văn bản phát sinh thành công');
  const r = vb.locator('tbody tr', { hasText: 'Gia hạn giao đợt 2' });
  await expect(r).toContainText('HSVB-');
  await expect(r).toContainText('Đang xử lý');
  expect(page.errors).toEqual([]);
});

test('#509: Thanh lý — bảng điều kiện; chỉ tạo hồ sơ thanh lý khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await as(page, 'phd');
  await tab(page, 'tl');
  // #522 (10/12): không còn bảng nghĩa vụ cố định — dòng ghi điều kiện còn thiếu.
  await expect(page.locator('[data-hd-tl-note]')).toContainText('mọi đợt bàn giao');
  await expect(page.locator('[data-hd-tlnew]')).toBeDisabled();
  await go(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0027'));
  await tab(page, 'tl');
  await expect(page.locator('[data-hd-tlnew]')).toBeEnabled();
  await page.locator('[data-hd-tlnew]').click();
  await page.locator('.vmodal #tl-ok').click();
  expect(await lastToast(page)).toContain('Tạo yêu cầu thanh lý thành công');
  await expect(card(page, 'Hồ sơ thanh lý')).toContainText('HSTL-');
  await expect(page.locator('[data-hd-tlnew]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#510: Tài liệu — cột Quy trình, lọc theo Quy trình', async ({ page }) => {
  await fresh(page, '#/hop-dong/' + HD);
  await tab(page, 'doc');
  const d = page.locator('[data-hd-docs]');
  expect((await d.locator('thead th').allInnerTexts()).slice(0, 3)).toEqual(['STT', 'Quy trình', 'Loại tài liệu']);
  await page.locator('[data-vsel^="hd-df-src-"]').click();
  await page.locator('.vsel-panel [data-opt="MS23.02 · Bàn giao"]').click();
  const rows = await d.locator('tbody tr td:nth-child(2)').allInnerTexts();
  expect(rows.length).toBeGreaterThan(0);
  expect(new Set(rows.map((x) => x.trim()))).toEqual(new Set(['MS23.02 · Bàn giao']));
  expect(page.errors).toEqual([]);
});

test('#511: HĐ khung & HĐ PO — Trạng thái 5 trạng thái, cột Hiệu lực, lọc Trạng thái / Loại hàng hóa', async ({ page }) => {
  await fresh(page, '#/thoa-thuan-khung');
  const main = page.locator('main');
  expect((await main.locator('thead th').allInnerTexts()).slice(1, 3)).toEqual(['Trạng thái', 'Hiệu lực']);
  await page.locator('main button', { hasText: /Tìm kiếm nâng cao/ }).first().click();
  await page.locator('[data-vsel="tf-ttk-st"]').click();
  await expect(opts(page)).toHaveText(ST5);
  await page.keyboard.press('Escape');
  await page.locator('[data-vsel="tf-ttk-hh"]').click();
  await expect(opts(page)).toHaveText(GOODS);
  expect(page.errors).toEqual([]);
});

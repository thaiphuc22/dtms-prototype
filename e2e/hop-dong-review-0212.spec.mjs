// Kho comment review 02/12/2026 — Hợp đồng (Nhi #343–#386): Thêm mới hợp đồng (SCR-85), Chi tiết hợp đồng (SCR-86), nhãn Danh sách hợp đồng.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-HD|DX-1\d/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };
/* 03/12 #389: chọn hết khoản mục của gói / tờ trình đang chọn rồi bấm Thêm mới (đưa vào Hạng mục hợp đồng). */
const addAll = async (page) => { await page.locator('[data-vsel="hd-km"]').click(); const n = await page.locator('.vsel-panel [data-opt]').count();
  for (let i = 0; i < n; i++) await page.locator('.vsel-panel [data-opt]').nth(i).click();
  await page.keyboard.press('Escape'); await page.locator('[data-hd-kmadd]').click(); };
const label = (page, l) => page.locator('main form .vfield label', { hasText: new RegExp('^' + l + '$') });
/* Chỉ trong ca test: GT-2026-0026 (chưa có hợp đồng) cho trúng thầu cùng đối tác với GT-2026-0027 để gộp được hai gói. */
const sameWinner = (page) => page.evaluate(() => { const a = Thau.pkOf('GT-2026-0027'), g = Thau.pkOf('GT-2026-0026');
  if (!g.bidders.some((b) => b[0] === a.winner)) g.bidders.push([a.winner, Math.round(g.price * 0.95 * 1000) / 1000]); g.winner = a.winner; });

test('#343–#354, #363, #365–#367: Thêm mới hợp đồng — nhiều gói thầu, bảng Hạng mục theo gói / tờ trình, trường mới', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await sameWinner(page);
  await goto(page, '#/hop-dong/create/GT-2026-0026');
  const main = page.locator('main');
  // #366, #367: Loại hợp đồng (HĐ thường / HĐ Khung / HĐ PO), Hàng hóa, Hình thức ký ngay sau Nguồn hình thành.
  const labels = await main.locator('form section.vcard').first().locator('.vfield label').allInnerTexts();
  const L = labels.map((x) => x.replace(/\s*\*$/, '').trim());
  expect(L.slice(0, 7)).toEqual(['Nguồn hình thành', 'Loại hợp đồng', 'Phạm vi hợp đồng', 'Hàng hóa', 'Điều kiện thanh toán', 'Hình thức ký', 'Gói thầu']); // 04/12 #498, #499 // 04/12 #484: ẩn Mẫu hợp đồng áp dụng; // 03/12: Điều kiện thanh toán, mẫu tự chọn
  await page.locator('[data-vsel="hd-kind"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['HĐ thường', 'HĐ PO', 'HĐ Khung']);
  await page.keyboard.press('Escape');
  // #354: Số hợp đồng, Ngày ký, Lĩnh vực, Giá trị HĐ trước thuế, sau thuế, VAT, Giá trị tiết kiệm; #381: Đồng tiền ký.
  for (const l of ['Số hợp đồng', 'Ngày ký', 'Lĩnh vực', 'Giá trị HĐ trước thuế \\(VNĐ\\)', 'Giá trị HĐ sau thuế \\(VNĐ\\)', 'VAT', 'Giá trị tiết kiệm \\(VNĐ\\)', 'Đồng tiền ký', 'Hình thức hợp đồng']) await expect(label(page, l)).toHaveCount(1);
  // #352, #353, #363, #365: bỏ Hình thức LCNT, QĐ phê duyệt KQLCNT, File CTKT; không còn nhãn Tiền tệ.
  for (const l of ['Hình thức lựa chọn nhà thầu', 'Quyết định phê duyệt KQLCNT', 'File CTKT \\(yêu cầu kỹ thuật\\)', 'Tiền tệ']) await expect(label(page, l)).toHaveCount(0);
  // #343 + 03/12 #389: chọn từng gói — Khoản mục chi phí theo gói đang chọn; Thêm mới đưa vào Hạng mục hợp đồng; thêm gói GT-2026-0027 (cùng đối tác trúng thầu).
  const items = await page.evaluate(() => ['GT-2026-0026', 'GT-2026-0027'].flatMap((c) => Thau.pkOf(c).items.map((r) => r[0])));
  await addAll(page);
  await pick(page, 'hd-pkg', 'GT-2026-0027');
  await page.keyboard.press('Escape');
  await page.locator('[data-vsel="hd-km"]').click();
  expect((await page.locator('.vsel-panel [data-opt]').allInnerTexts()).map((x) => x.split(' — ')[0])).toEqual(await page.evaluate(() => Thau.pkOf('GT-2026-0027').items.map((r) => r[0])));
  await page.keyboard.press('Escape');
  await addAll(page);
  // #344–#351, 03/12 #390–#392: bảng Hạng mục hợp đồng — không còn phần trong ngoặc, bỏ cột Hàng hoá / dịch vụ / công việc, thêm Loại chi phí, Khoản mục chi phí; không có bảng Phân bổ nguồn vốn.
  const hm = main.locator('.span3', { has: page.locator('h4', { hasText: 'Hạng mục hợp đồng' }) });
  await expect(hm.locator('h4')).toHaveText('Hạng mục hợp đồng');
  await expect(hm.locator('thead th')).toHaveText(['STT', 'Thao tác', 'Số gói thầu', 'Tên gói thầu', 'Hình thức', 'Giá gói thầu (VNĐ)', 'Giá trúng thầu (VNĐ)', 'Người phụ trách', 'Số tờ trình', 'Tên tờ trình', 'Tên dự án / đề tài', 'Loại chi phí', 'Khoản mục chi phí', 'Giá trị thầu phân bổ (VNĐ)', 'Giá trị HĐ phân bổ (VNĐ)']); // 03/12 #482
  await expect(hm.locator('tbody tr')).toHaveCount(items.length);
  await expect(hm).toContainText('GT-2026-0027');
  await expect(hm).toContainText('GT-2026-0026');
  await expect(hm.locator('p.cap')).toHaveCount(0);
  await expect(main.locator('form section.vcard').first()).not.toContainText('Phân bổ nguồn vốn');
  // Giá trị sau thuế = tổng giá trúng thầu hai gói; trước thuế = sau thuế / 1,1; tiết kiệm = tổng giá gói − giá trị HĐ.
  const [win, price] = await page.evaluate(() => ['GT-2026-0026', 'GT-2026-0027'].map((c) => Thau.pkOf(c)).reduce((a, g) => [a[0] + g.bidders.find((b) => b[0] === g.winner)[1], a[1] + g.price], [0, 0]));
  const fmt = (t) => Math.round(t * 1e9).toLocaleString('vi-VN');
  await expect(page.locator('#hd-pre')).toHaveValue(fmt(win / 1.1));
  await expect(page.locator('#hd-save-v')).toHaveValue(fmt(Math.round((price - win) * 1000) / 1000));
  await pick(page, 'hd-vat', '8');
  await expect(page.locator('#hd-pre')).toHaveValue(fmt(win / 1.08));
  await page.locator('#hd-no').fill('045/2026/HĐMB-VHT');
  await pick(page, 'hd-signf', 'Ký điện tử');
  await pick(page, 'hd-field', 'Hàng hóa');
  await pick(page, 'hd-tt', '10 / 30 / 60');
  if (await page.locator('[data-vsel="hd-unit"] .ph').count()) { await page.locator('[data-vsel="hd-unit"]').click(); await page.locator('.vsel-panel [data-opt]').first().click(); }
  expect(await main.innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/H%C4%90-2026-|#\/hop-dong\/HĐ-2026-/);
  const h = await page.evaluate(() => HopDong.byPkg('GT-2026-0027'));
  expect(h.pkgs).toEqual(['GT-2026-0026', 'GT-2026-0027']);
  expect(h.vat).toBe(8);
  // Chi tiết: Thông tin chung theo màn Thêm mới; bảng Hạng mục hợp đồng có cả hai gói.
  const info = page.locator('.ginfo').first();
  await expect(info).toContainText('045/2026/HĐMB-VHT');
  await expect(info).toContainText('HĐ thường');
  await expect(info).toContainText('Ký điện tử');
  const card = page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Hạng mục hợp đồng' }) });
  await expect(card).toContainText('GT-2026-0027');
  await expect(card).toContainText('GT-2026-0026');
  expect(page.errors).toEqual([]);
});

test('#343: gói thầu khác đối tác trúng thầu không gộp được vào một hợp đồng', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/GT-2026-0026');
  await addAll(page);
  await pick(page, 'hd-pkg', 'GT-2026-0027');
  await page.keyboard.press('Escape');
  await pick(page, 'hd-km', '0');
  await page.keyboard.press('Escape');
  // 03/12 #389: kiểm ngay khi Thêm mới — gói khác đối tác trúng thầu không vào bảng Hạng mục.
  await page.locator('[data-hd-kmadd]').click();
  await expect(page.locator('main')).toContainText('khác đối tác trúng thầu với gói GT-2026-0026 đã thêm');
  await expect(page.locator('main [data-hd-hmdel]')).toHaveCount(await page.evaluate(() => Thau.pkOf('GT-2026-0026').items.length));
  expect(page.errors).toEqual([]);
});

test('#355–#386: Chi tiết hợp đồng — tab, Thông tin chung, Giá trị, Thời gian, Hạng mục, Lô hàng theo HĐ; nhãn Danh sách', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  // Danh sách: Phân loại → Loại hợp đồng; Loại hợp đồng (danh mục) → Hình thức hợp đồng.
  await expect(page.locator('main .vtable thead th', { hasText: 'Hình thức hợp đồng' })).toHaveCount(1);
  await goto(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0187'));
  const main = page.locator('main');
  // #355, #358, #359: bỏ tab Đối tác; Hạng mục → Hàng hóa; thêm Lô hàng theo HĐ.
  const tabs = await page.locator('.dx-tabs [data-ttab]').allInnerTexts();
  expect(tabs.slice(0, 4)).toEqual(['Thông tin chung', 'Hàng hóa', 'Lô hàng theo HĐ', 'Thương thảo & ký kết']);
  expect(tabs).not.toContain('Đối tác');
  const info = page.locator('.ginfo').first();
  // #368–#374, #377–#380: các trường bỏ.
  for (const t of ['Đối tượng nguồn', 'Bước hiện tại', 'Nguồn hình thành', 'KHLCNT', 'Hình thức lựa chọn nhà thầu', 'Mẫu hợp đồng', 'File CTKT', 'Mức nghiệm thu áp dụng', 'Phương thức thanh toán']) await expect(info).not.toContainText(t);
  await expect(info.locator('.k', { hasText: /^Khối$/ })).toHaveCount(0);
  await expect(info.locator('.k', { hasText: /^Gói thầu$/ })).toHaveCount(0);
  // #375: Đơn vị sử dụng "đơn vị - đơn vị cha"; #376: Người chuyển tiền ngay sau Người thực hiện; #385: Trạng thái, Tiến độ ở Thông tin chung.
  await expect(info).toContainText('Phòng Chất lượng - Khối cơ quan');
  const keys = (await info.locator('.k').allInnerTexts()).map((x) => x.trim());
  expect(keys.indexOf('Người chuyển tiền')).toBe(keys.indexOf('Người thực hiện') + 1);
  for (const t of ['Trạng thái', 'Tiến độ', 'Loại hợp đồng', 'Hàng hóa', 'Hình thức hợp đồng', 'Đối tác ký hợp đồng', 'Lĩnh vực']) expect(keys).toContain(t);
  await expect(main.locator('section.vcard h3', { hasText: /^Thời gian$/ })).toHaveCount(0);
  // #381–#383: Giá trị chỉ trước / sau thuế, Đồng tiền ký; bỏ quy đổi nguyên tệ, tỷ giá, giới hạn.
  const val = main.locator('section.vcard', { has: page.locator('h3', { hasText: 'Giá trị hợp đồng' }) });
  for (const t of ['Giá trị HĐ trước thuế', 'Giá trị HĐ sau thuế', 'Đồng tiền ký']) await expect(val).toContainText(t);
  for (const t of ['Giá trị theo nguyên tệ', 'Tỷ giá quy đổi', 'Giới hạn giá trị', 'Tiền tệ']) await expect(val).not.toContainText(t);
  // #386: bảng Hạng mục hợp đồng (gói thầu, tờ trình, đề tài / dự án) như màn Thêm mới.
  const hm = main.locator('section.vcard', { has: page.locator('h3', { hasText: 'Hạng mục hợp đồng' }) });
  await expect(hm.locator('thead')).toContainText('Số tờ trình');
  await expect(hm.locator('thead')).toContainText('Giá trị HĐ phân bổ (VNĐ)');
  // #358: Lô hàng theo HĐ — mỗi đợt giao hàng một lô.
  await page.locator('.dx-tabs [data-ttab="lo"]').click();
  const lo = main.locator('section.vcard', { has: page.locator('h3', { hasText: 'Lô hàng theo hợp đồng' }) });
  await expect(lo.locator('tbody tr')).toHaveCount(await page.evaluate(() => HopDong.find('HĐ-2025-0187').dl.length));
  // 03/12 #417: bỏ Đại diện ký hợp đồng ở tab Thương thảo & ký kết.
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  await expect(main).not.toContainText('Đại diện ký hợp đồng');
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

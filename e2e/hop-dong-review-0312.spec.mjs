// Kho comment review 03/12/2026 — Hợp đồng (Nhi #388–#419): Thêm mới hợp đồng (SCR-85), Chi tiết hợp đồng (SCR-86).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-HD|DX-1\d/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };
const card = (page, t) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: t }) });

test('#388–#392: Thêm mới hợp đồng — Hàng hóa dropdown, chọn từng gói thầu + Thêm mới, bảng Hạng mục hợp đồng', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/GT-2026-0027');
  const main = page.locator('main');
  // #388: Hàng hóa — dropdown một lựa chọn, 11 loại.
  await page.locator('[data-vsel="hd-goods"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['Hàng hóa sẵn có', 'Hàng hóa theo yêu cầu', 'Hàng hóa sẵn có và dịch vụ', 'Hàng hóa theo yêu cầu và dịch vụ', 'Hàng hóa phần mềm/license phần mềm',
    'Hàng hóa đơn giản, sẵn có', 'Hàng hóa đơn giản, sẵn có và dịch vụ', 'Hàng hóa đơn giản phần mềm/license phần mềm', 'Dịch vụ phi tư vấn', 'Dịch vụ phi tư vấn vận chuyển',
    'Dịch vụ phi tư vấn đào tạo', 'Dịch vụ tư vấn', 'Dịch vụ đơn giản', 'Dịch vụ đơn giản vận chuyển', 'Dịch vụ đơn giản đào tạo']); // 04/12 #500: 15 loại
  await page.locator('.vsel-panel [data-opt="Hàng hóa phần mềm/license phần mềm"]').click();
  // #389: Gói thầu một lựa chọn; Khoản mục chi phí theo gói đang chọn; nút Thêm mới cạnh Khoản mục chi phí.
  await expect(page.locator('[data-hd-kmadd]')).toBeDisabled();
  const items = await page.evaluate(() => Thau.pkOf('GT-2026-0027').items.map((r) => r[0]));
  await pick(page, 'hd-km', '0');
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click();
  // #390–#392: bảng Hạng mục hợp đồng — tiêu đề không còn phần trong ngoặc; bỏ Hàng hoá / dịch vụ / công việc; Loại chi phí, Khoản mục chi phí sau Tên dự án / đề tài.
  const hm = main.locator('.span3', { has: page.locator('h4', { hasText: 'Hạng mục hợp đồng' }) });
  await expect(hm.locator('h4')).toHaveText('Hạng mục hợp đồng');
  const heads = await hm.locator('thead th').allInnerTexts();
  expect(heads).not.toContain('Hàng hoá / dịch vụ / công việc');
  expect(heads.slice(heads.indexOf('Tên dự án / đề tài') + 1, heads.indexOf('Tên dự án / đề tài') + 3)).toEqual(['Loại chi phí', 'Khoản mục chi phí']);
  await expect(hm.locator('tbody tr')).toHaveCount(1);
  await expect(hm.locator('tbody tr').first()).toContainText(items[0]);
  // Dòng đã thêm không còn trong Khoản mục chi phí; thêm phần còn lại (gói có nhiều dòng).
  if (items.length > 1) {
    await page.locator('[data-vsel="hd-km"]').click();
    expect((await page.locator('.vsel-panel [data-opt]').allInnerTexts()).map((x) => x.split(' — ')[0])).toEqual(items.slice(1));
    const nOpt = await page.locator('.vsel-panel [data-opt]').count();
    for (let i = 0; i < nOpt; i++) await page.locator('.vsel-panel [data-opt]').nth(i).click();
    await page.keyboard.press('Escape');
    await page.locator('[data-hd-kmadd]').click();
  }
  await expect(hm.locator('tbody tr')).toHaveCount(items.length);
  await expect(page.locator('[data-vsel="hd-km"]')).toContainText('Đã thêm hết khoản mục của gói thầu');
  // Đủ dòng của gói thì giá trị sau thuế = giá trúng thầu; xoá một dòng thì giảm.
  const win = await page.evaluate(() => { const g = Thau.pkOf('GT-2026-0027'); return g.bidders.find((b) => b[0] === g.winner)[1]; });
  const fmt = (t) => Math.round(t * 1e9).toLocaleString('vi-VN');
  await expect(main.locator('label', { hasText: 'Giá trị HĐ sau thuế (VNĐ)' }).locator('xpath=ancestor::div[contains(@class,"vfield")]').locator('input')).toHaveValue(fmt(win));
  await hm.locator('[data-hd-hmdel="0"]').click();
  await expect(hm.locator('[data-hd-hmdel]')).toHaveCount(items.length - 1);
  await page.locator('[data-vsel="hd-km"]').click();
  await page.locator('.vsel-panel [data-opt="0"]').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click();
  if (await page.locator('[data-vsel="hd-unit"] .ph').count()) { await page.locator('[data-vsel="hd-unit"]').click(); await page.locator('.vsel-panel [data-opt]').first().click(); }
  await pick(page, 'hd-tt', '10 / 90'); // 03/12: Điều kiện thanh toán bắt buộc
  expect(await main.innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/H%C4%90-2026-|#\/hop-dong\/HĐ-2026-/);
  const h = await page.evaluate(() => HopDong.byPkg('GT-2026-0027'));
  expect(h.goods).toBe('Hàng hóa phần mềm/license phần mềm');
  expect(h.hm.length).toBe(items.length);
  await expect(page.locator('.ginfo').first()).toContainText('Hàng hóa phần mềm/license phần mềm');
  expect(page.errors).toEqual([]);
});

test('#396–#408, #416: Chi tiết hợp đồng — Giá trị, Hạng mục, Hàng hóa theo lô, Lô hàng theo HĐ', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const code = 'HĐ-2025-0187';
  await goto(page, '#/hop-dong/' + encodeURIComponent(code));
  const main = page.locator('main');
  // #396: bỏ Giá trị ban đầu; #398: bỏ Phân bổ nguồn vốn; #397: Hạng mục cùng cột màn Thêm mới (không có cột Thao tác).
  await expect(main).not.toContainText('Giá trị ban đầu');
  await expect(main).not.toContainText('Phân bổ nguồn vốn');
  const hm = card(page, 'Hạng mục hợp đồng');
  await expect(hm.locator('thead th')).toHaveText(['STT', 'Số gói thầu', 'Tên gói thầu', 'Hình thức', 'Giá gói thầu (VNĐ)', 'Giá trúng thầu (VNĐ)', 'Người phụ trách', 'Số tờ trình', 'Tên tờ trình',
    'Tên dự án / đề tài', 'Loại chi phí', 'Khoản mục chi phí', 'Giá trị thầu phân bổ (VNĐ)', 'Giá trị HĐ phân bổ (VNĐ)']); // 03/12 #482
  // #408, #416: tab Hàng hóa — Danh sách hàng hoá, cột theo hệ thống cũ, lọc Lô hàng / Mã & tên hàng hoá.
  await page.locator('.dx-tabs [data-ttab="hm"]').click();
  const hh = card(page, 'Danh sách hàng hoá');
  await expect(hh.locator('h3')).toHaveText('Danh sách hàng hoá');
  await expect(hh.locator('thead th')).toHaveText(['STT', 'ID hàng hoá', 'Mã tài sản', 'Số lô', 'Tên hàng hoá', 'Ký mã hiệu / PART NUMBER', 'Hãng sản xuất', 'Xuất xứ / NPP', 'Chủng loại', 'Mô tả',
    'Năm sản xuất', 'Bảo hành (tháng)', 'Đóng gói / Đơn vị tính', 'Số lượng', 'Đơn giá (chưa VAT) (VNĐ)', 'Thành tiền (VNĐ)']);
  await expect(hh.locator('tfoot')).toContainText('Khớp giá trị hợp đồng');
  const all = await hh.locator('tbody tr').count();
  await pick(page, 'hd-hf-lot-' + code.slice(3).replace('-', ''), 'BG-01');
  const n1 = await hh.locator('tbody tr').count();
  expect(n1).toBeGreaterThan(0);
  expect(n1).toBeLessThan(all);
  for (const t of await hh.locator('tbody tr td:nth-child(4)').allInnerTexts()) expect(t.trim()).toBe('BG-01');
  await hh.locator('[data-hd-hf-kw]').fill('phân tích phổ');
  await hh.locator('[data-hd-hf-kw]').press('Enter');
  await hh.locator('[data-hd-hf-kw]').blur();
  await expect(hh.locator('tbody tr')).toHaveCount(1);
  await expect(hh.locator('tbody tr')).toContainText('Máy phân tích phổ');
  // #402, #405, #407: Lô hàng theo HĐ — Số lô, bỏ Hàng hoá trong lô, thêm Giá trị phạt chưa / có VAT.
  await page.locator('.dx-tabs [data-ttab="lo"]').click();
  const lo = card(page, 'Lô hàng theo hợp đồng');
  const lh = await lo.locator('thead th').allInnerTexts();
  expect(lh[1]).toBe('Số lô');
  expect(lh).not.toContain('Hàng hoá trong lô');
  expect(lh).toContain('Giá trị phạt (chưa VAT) (VNĐ)');
  expect(lh).toContain('Giá trị phạt (có VAT) (VNĐ)');
  await expect(lo.locator('tbody tr', { hasText: 'BG-02' })).toContainText('859.000.000'); // phạt chậm giao đợt 2 (biên bản phạt), chưa VAT
  await expect(lo.locator('tbody tr', { hasText: 'BG-02' })).toContainText('944.900.000'); // × 1,1
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#417–#419: Thương thảo & ký kết — dự thảo đã gửi đối tác, bản ký cuối cùng; bỏ Đại diện ký, Hợp đồng đã ký', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const main = page.locator('main');
  // Hợp đồng có hồ sơ thương thảo, đã ký.
  await goto(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0047'));
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  await expect(card(page, 'Dự thảo hợp đồng đã gửi đối tác').locator('tbody tr')).toHaveCount(1);
  await expect(card(page, 'Dự thảo hợp đồng đã gửi đối tác')).toContainText('Du-thao-HĐ-2026-0047-v1.docx');
  for (const t of ['Đại diện ký hợp đồng', 'Các vòng thương thảo', 'Trình ký hợp đồng']) await expect(main).not.toContainText(t);
  // Hợp đồng nhập từ dữ liệu cũ: không có khối Hợp đồng đã ký; hai khối mới để trống.
  await goto(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0035'));
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  await expect(card(page, 'Hợp đồng đã ký')).toHaveCount(0);
  await expect(main).toContainText('Hợp đồng nhập từ dữ liệu cũ: không có dự thảo trên hệ thống.');
  await expect(main).toContainText('bản hợp đồng đã ký xem ở tab Tài liệu');
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

// Luồng Thêm mới hợp đồng theo bộ Hợp đồng 03/12/2026 (HD-NOTE, BM-HD-DS, BM-HD-2026-2) và kho comment Nhi #460, #482, #185, #306:
// gói thầu chia nhiều hợp đồng, Giá trị HĐ phân bổ sửa được; Điều kiện thanh toán + mẫu hợp đồng tự chọn; HĐ PO gắn HĐ khung; HĐ Khung sinh thỏa thuận khung; nhãn trạng thái.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 120_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-HD|DX-1\d|D-48/;
const PKG = 'GT-2026-0027';
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };
const fmt = (t) => Math.round(t * 1e9).toLocaleString('vi-VN');
const fieldIn = (page, label) => page.locator('main label', { hasText: label }).locator('xpath=ancestor::div[contains(@class,"vfield")]').first();
const hmBlock = (page) => page.locator('main .span3', { has: page.locator('h4', { hasText: 'Hạng mục hợp đồng' }) });
async function addLine(page, ix) {
  await pick(page, 'hd-km', ix);
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click();
}
async function common(page, goods, tt) {
  await pick(page, 'hd-goods', goods);
  await pick(page, 'hd-tt', tt);
  if (await page.locator('[data-vsel="hd-unit"] .ph').count()) { await page.locator('[data-vsel="hd-unit"]').click(); await page.locator('.vsel-panel [data-opt]').first().click(); }
}

test('#482: một gói thầu chia hai hợp đồng — Giá trị thầu phân bổ, Giá trị HĐ phân bổ sửa được, chặn vượt', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/' + PKG);
  const L = await page.evaluate((c) => { const g = Thau.pkOf(c), w = g.bidders.find((b) => b[0] === g.winner)[1], q = g.items.reduce((s, r) => s + r[2], 0);
    return g.items.map((r) => ({ name: r[0], full: w * r[2] / q })); }, PKG);
  await addLine(page, '0');
  const hm = hmBlock(page), heads = await hm.locator('thead th').allInnerTexts();
  expect(heads.slice(-2)).toEqual(['Giá trị thầu phân bổ (VNĐ)', 'Giá trị HĐ phân bổ (VNĐ)']);
  const row = hm.locator('tbody tr').first(), inp = row.locator('[data-hd-hmval="0"]');
  await expect(row.locator('td').nth(-2)).toHaveText(fmt(L[0].full));
  await expect(inp).toHaveValue(fmt(L[0].full));
  // Sửa Giá trị HĐ phân bổ = 40% dòng → giá trị hợp đồng theo.
  const part = L[0].full * 0.4;
  await inp.fill(fmt(part));
  await inp.blur();
  await expect(fieldIn(page, 'Giá trị HĐ sau thuế (VNĐ)').locator('input')).toHaveValue(fmt(part));
  // Điều kiện thanh toán bắt buộc.
  await page.locator('#hd-save').click();
  await expect(fieldIn(page, 'Điều kiện thanh toán')).toContainText('Bạn cần chọn Điều kiện thanh toán.');
  await common(page, 'Phần mềm/License phần mềm', '10 / 90');
  await expect(page.locator('#hd-mau')).toHaveValue(/^Mẫu 1\.8 — /);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  const h1 = await page.evaluate(() => HopDong.all().find((x) => x.hm && x.hm.length && x.ms22Wait));
  expect(h1.ttK).toBe('10 / 90');
  expect(h1.mau).toBe('1.8');
  expect(h1.hm[0].key).toBe(PKG + '#0');
  // Tab Thương thảo & ký kết: MS22 chờ khởi tạo (D-48 giữ nguyên).
  await page.locator('main nav button', { hasText: 'Thương thảo & ký kết' }).click();
  await expect(page.locator('main')).toContainText('Hồ sơ Thương thảo và ký hợp đồng (MS22) đang chờ khởi tạo.');
  expect(await page.locator('main').innerText()).not.toMatch(BA);

  // Hợp đồng thứ hai trên cùng gói: gói vẫn chọn được, dòng 1 còn 60%.
  await goto(page, '#/hop-dong/create');
  await page.locator('[data-vsel="hd-pkg"]').click();
  await expect(page.locator(`.vsel-panel [data-opt="${PKG}"]`)).toHaveCount(1);
  await page.locator(`.vsel-panel [data-opt="${PKG}"]`).click();
  await addLine(page, '0');
  const r2 = hmBlock(page).locator('tbody tr').first(), left = L[0].full - part;
  await expect(r2.locator('td').nth(-2)).toHaveText(fmt(left));
  await expect(r2.locator('[data-hd-hmval="0"]')).toHaveValue(fmt(left));
  // Vượt Giá trị thầu phân bổ → lỗi khi Lưu.
  await r2.locator('[data-hd-hmval="0"]').fill(fmt(left + 0.1));
  await r2.locator('[data-hd-hmval="0"]').blur();
  await common(page, 'Hàng hóa sẵn có', '100');
  // T109 B0c (D-169): từ gói thầu, mẫu theo HSMT gói — đổi Hàng hóa / Điều kiện thanh toán không đổi mẫu.
  await expect(page.locator('#hd-mau')).toHaveValue(/^Mẫu 1\.8 — .*\(theo HSMT gói GT-2026-0027\)$/);
  await page.locator('#hd-save').click();
  await expect(page.locator('[data-hd-hmerr]')).toContainText('Dòng 1: Giá trị HĐ phân bổ vượt Giá trị thầu phân bổ');
  await hmBlock(page).locator('[data-hd-hmval="0"]').fill(fmt(left));
  await hmBlock(page).locator('[data-hd-hmval="0"]').blur();
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  // Dòng 1 đã phân bổ hết: lần tạo thứ ba không còn dòng 1 trong Khoản mục chi phí.
  await goto(page, '#/hop-dong/create/' + PKG);
  await page.locator('[data-vsel="hd-km"]').click();
  const opts = (await page.locator('.vsel-panel [data-opt]').allInnerTexts()).map((x) => x.split(' — ')[0]);
  expect(opts).toEqual(L.slice(1).map((x) => x.name));
  expect(page.errors).toEqual([]);
});

test('HD-NOTE Q&A 1 + D-169: từ tờ trình mẫu tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán; từ gói thầu theo HSMT', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/' + PKG);
  const mau = page.locator('#hd-mau');
  await expect(mau).toHaveValue(/^Mẫu 1\.8 — .*\(theo HSMT gói GT-2026-0027\)$/);
  await pick(page, 'hd-goods', 'HH Theo yêu cầu');
  await pick(page, 'hd-tt', '100');
  await expect(mau).toHaveValue(/^Mẫu 1\.8 — .*\(theo HSMT gói GT-2026-0027\)$/);
  await pick(page, 'hd-srck', 'TTR');
  await expect(mau).toHaveAttribute('placeholder', 'Theo Loại hợp đồng, Hàng hóa, Điều kiện thanh toán');
  await pick(page, 'hd-goods', 'HH Theo yêu cầu');
  await pick(page, 'hd-tt', '10 / 30 / 60');
  await expect(mau).toHaveValue(/^Mẫu 1\.3 — .*\(10-30-60\)$/);
  await pick(page, 'hd-tt', '100');
  await expect(mau).toHaveValue(/^Mẫu 1\.5 — /);
  await pick(page, 'hd-goods', 'Dịch vụ đào tạo');
  await expect(mau).toHaveValue('Chưa có mẫu cho "Dịch vụ đào tạo" với điều kiện thanh toán 100 — soạn tay ở MS22');
  await pick(page, 'hd-tt', '10 / 90');
  await expect(mau).toHaveValue(/^Mẫu 3\.2 — /);
  await pick(page, 'hd-goods', 'Xây dựng');
  await expect(mau).toHaveValue('Chưa có mẫu hợp đồng cho "Xây dựng" — soạn tay ở MS22');
  // HĐ Khung: thỏa thuận khung theo nhóm hàng hóa / dịch vụ.
  await pick(page, 'hd-kind', 'TTK');
  await pick(page, 'hd-goods', 'Dịch vụ tư vấn');
  await expect(mau).toHaveValue(/^Mẫu 6 — /);
  await pick(page, 'hd-goods', 'Hàng hóa sẵn có');
  await pick(page, 'hd-tt', '10 / 30 / 60');
  await expect(mau).toHaveValue(/^Mẫu 2 — /);
  // HĐ PO: mẫu đơn hàng của thỏa thuận khung.
  await pick(page, 'hd-kind', 'PO');
  await expect(mau).toHaveValue('Mẫu đơn hàng — Phụ lục VI của thỏa thuận khung');
  expect(page.errors).toEqual([]);
});

test('#460: HĐ PO gắn khung nhập từ hệ thống cũ (HĐ Khung TTK-…) — hạng mục Toàn bộ phạm vi trừ đơn hàng cũ, chặn vượt; Lưu là vào thực hiện, thành HĐ PO của khung', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create');
  await pick(page, 'hd-kind', 'PO');
  // Không có Nguồn hình thành, Gói thầu.
  await expect(page.locator('[data-vsel="hd-srck"], [data-vsel="hd-pkg"]')).toHaveCount(0);
  await page.locator('[data-vsel="hd-fw"]').click();
  const fwOpts = await page.locator('.vsel-panel [data-opt]').evaluateAll((els) => els.map((e) => e.dataset.opt));
  expect(fwOpts).toContain('TTK-2026-0003');
  expect(fwOpts).toContain('HĐ-2026-0060'); // HĐ khung đã ký
  await page.locator('.vsel-panel [data-opt="TTK-2026-0003"]').click();
  const left = await page.evaluate(() => { const f = HopDong.fwAll().find((x) => x.code === 'TTK-2026-0003'); return f.value - HopDong.called(f); });
  await expect(page.locator('#hd-fw-left')).toHaveValue(fmt(left));
  await expect(fieldIn(page, 'Đối tác ký hợp đồng').locator('input')).not.toHaveValue('');
  await expect(page.locator('#hd-title')).toHaveValue(/^Đơn hàng /);
  // T108 sau L6: khung cũ là HĐ Khung — kế thừa hàng hóa / điều kiện thanh toán; một hạng mục Toàn bộ phạm vi, còn lại = khung − đơn hàng cũ.
  await expect(page.locator('[data-vsel="hd-goods"]')).toHaveClass(/(^| )dis( |$)/);
  await pick(page, 'hd-km', '0'); await page.keyboard.press('Escape'); await page.locator('[data-hd-kmadd]').click();
  await expect(hmBlock(page).locator('tbody tr').first().locator('td').nth(-2)).toHaveText(fmt(left));
  await hmBlock(page).locator('[data-hd-hmval="0"]').fill(fmt(left + 1)); await hmBlock(page).locator('[data-hd-hmval="0"]').blur();
  await page.locator('#hd-save').click();
  await expect(page.locator('[data-hd-hmerr]')).toContainText('vượt Giá trị khung còn lại');
  await hmBlock(page).locator('[data-hd-hmval="0"]').fill(fmt(1.25)); await hmBlock(page).locator('[data-hd-hmval="0"]').blur();
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  const h = await page.evaluate(() => HopDong.all().find((x) => x.kindK === 'PO'));
  expect(h.fw).toBe('TTK-2026-0003');
  expect(h.value).toBeCloseTo(1.25, 9);
  expect(h.st).toBe('TH'); // không chạy MS22: Lưu là vào thực hiện
  await expect(page.locator('.ginfo').first()).toContainText('Đôn đốc giao hàng');
  // Thỏa thuận khung: đơn hàng mới là hợp đồng HĐ PO (mở Chi tiết hợp đồng), Đã gọi tăng.
  await goto(page, '#/thoa-thuan-khung/TTK-2026-0003');
  await page.locator('.dx-tabs [data-ttab="po"]').click();
  const link = page.locator('main a.link', { hasText: h.code });
  await expect(link).toHaveCount(1);
  await expect(page.locator('main')).toContainText(fmt(left - 1.25));
  await link.click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  expect(await page.evaluate((c) => HopDong.all().filter((x) => x.code === c).length, h.code)).toBe(1);
  expect(page.errors).toEqual([]);
});

const tabs = (page) => page.locator('.dx-tabs [data-ttab]').evaluateAll((els) => els.map((e) => e.textContent.trim()));

test('03/12: HĐ Khung — là hợp đồng chạy Thương thảo & ký, Thanh lý; không có tab thực hiện; chưa ký thì chưa gọi PO được', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/' + PKG);
  await pick(page, 'hd-kind', 'TTK');
  await addLine(page, '0');
  const val = await page.evaluate(() => Number(document.querySelector('[data-hd-hmval="0"]').value.replace(/\./g, '')) / 1e9);
  await common(page, 'Hàng hóa sẵn có', '10 / 30 / 60');
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  const h = await page.evaluate(() => HopDong.all().find((x) => x.kindK === 'TTK' && x.ms22Wait));
  expect(h.mau).toBe('2');
  expect(h.value).toBeCloseTo(val, 6);
  expect(h.basis).toBe('KQLCNT ' + PKG);
  expect(h.st).toBe('TT');
  expect(await tabs(page)).toEqual(['Thông tin chung', 'Hàng hóa', 'Thương thảo & ký kết', 'Bảo đảm & bảo hành', 'Danh sách HĐ PO', 'Văn bản phát sinh', 'Thanh lý', 'Tài liệu']);
  await expect(page.locator('.ginfo').first()).toContainText('Chưa hiệu lực');
  await page.locator('.dx-tabs [data-ttab="tt"]').click();
  await expect(page.locator('main')).toContainText('Hồ sơ Thương thảo và ký hợp đồng (MS22) đang chờ khởi tạo.');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // SCR-87: khung là dòng của Danh sách thỏa thuận khung, mở Chi tiết hợp đồng; chưa ký thì không chọn được cho HĐ PO.
  await goto(page, '#/thoa-thuan-khung');
  await page.locator('main a.link', { hasText: h.code }).click();
  await expect(page).toHaveURL(new RegExp('#/hop-dong/' + encodeURIComponent(h.code)));
  await goto(page, '#/hop-dong/create');
  await pick(page, 'hd-kind', 'PO');
  await page.locator('[data-vsel="hd-fw"]').click();
  await expect(page.locator(`.vsel-panel [data-opt="${h.code}"]`)).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Khoản mục đã dùng cho HĐ khung không còn chọn được.
  await goto(page, '#/hop-dong/create/' + PKG);
  await page.locator('[data-vsel="hd-km"]').click();
  await expect(page.locator('.vsel-panel [data-opt="0"]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('03/12: HĐ PO kế thừa HĐ khung đã ký (HĐ-2026-0060) — hạng mục khung, Giá trị khung còn lại; khung phản ánh PO (đã gọi, Danh sách HĐ PO, điều kiện thanh lý)', async ({ page }) => {
  const FWC = 'HĐ-2026-0060';
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create');
  await pick(page, 'hd-kind', 'PO');
  await pick(page, 'hd-fw', FWC);
  // Kế thừa: hàng hóa, điều kiện thanh toán, đồng tiền, VAT theo khung — chỉ xem; đối tác, căn cứ, hình thức hợp đồng.
  for (const id of ['hd-goods', 'hd-tt', 'hd-cur', 'hd-vat']) await expect(page.locator(`[data-vsel="${id}"]`)).toHaveClass(/\bdis\b/);
  await expect(page.locator('[data-vsel="hd-goods"]')).toContainText('Vật tư linh kiện');
  await expect(page.locator('[data-vsel="hd-tt"]')).toContainText('10-90');
  await expect(fieldIn(page, 'Căn cứ').locator('input')).toHaveValue('KQLCNT GT-2026-0033 (0512/QĐ-VHT ngày 05/06/2026)');
  await expect(fieldIn(page, 'Hình thức hợp đồng').locator('input')).not.toHaveValue('');
  await expect(page.locator('#hd-val')).toHaveCount(0); // giá trị = tổng Giá trị HĐ phân bổ
  // Hạng mục HĐ khung: dòng 1 còn 2,5 − 0,9 (HĐ-2026-0061) = 1,6 tỷ.
  await pick(page, 'hd-km', '0'); await page.keyboard.press('Escape'); await page.locator('[data-hd-kmadd]').click();
  const hm = hmBlock(page);
  expect((await hm.locator('thead th').allInnerTexts()).slice(-3)).toEqual(['Hạng mục HĐ khung', 'Giá trị khung còn lại (VNĐ)', 'Giá trị HĐ phân bổ (VNĐ)']);
  await expect(hm.locator('tbody tr').first().locator('td').nth(-2)).toHaveText(fmt(1.6));
  await hm.locator('[data-hd-hmval="0"]').fill(fmt(1.7)); await hm.locator('[data-hd-hmval="0"]').blur();
  await page.locator('#hd-save').click();
  await expect(page.locator('[data-hd-hmerr]')).toContainText('vượt Giá trị khung còn lại');
  await hmBlock(page).locator('[data-hd-hmval="0"]').fill(fmt(1.0)); await hmBlock(page).locator('[data-hd-hmval="0"]').blur();
  await expect(page.locator('#hd-mau')).toHaveValue('Mẫu đơn hàng — Phụ lục VI của thỏa thuận khung');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  const h = await page.evaluate(() => HopDong.all().find((x) => x.kindK === 'PO'));
  expect([h.fw, h.st, h.ttK, h.goods, h.ncc]).toEqual([FWC, 'TH', '10 / 90', 'Vật tư linh kiện', 'NCC-000009']);
  expect(h.value).toBeCloseTo(1.0, 9);
  // PO: tab thực hiện, Theo HĐ khung thay Thương thảo & ký kết, không có Thanh lý.
  expect(await tabs(page)).toEqual(['Thông tin chung', 'Hàng hóa', 'Lô hàng theo HĐ', 'Theo HĐ khung', 'Tiến độ thực hiện', 'Bàn giao & nghiệm thu', 'Thanh toán', 'Văn bản phát sinh', 'Tài liệu']);
  await page.locator('.dx-tabs [data-ttab="fw"]').click();
  await expect(page.locator('main')).toContainText('060/2026/HĐK-VHT');
  await expect(page.locator('main')).toContainText('Bảo đảm thực hiện (theo HĐ khung)');
  await page.locator('.dx-tabs [data-ttab="td"]').click();
  await expect(page.locator('main')).toContainText('Hồ sơ Theo dõi thực hiện hợp đồng (MS23) đang chờ khởi tạo.');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Khung phản ánh: Danh sách HĐ PO có 2 PO, đã gọi 2,1 + 1,0; hạng mục 1 còn 0,6; thanh lý chờ 2 PO.
  await goto(page, '#/hop-dong/' + FWC);
  await page.locator('.dx-tabs [data-ttab="po"]').click();
  const main = page.locator('main');
  await expect(main.locator('section.vcard', { has: page.locator('h3', { hasText: 'Danh sách HĐ PO' }) }).locator('tbody tr')).toHaveCount(2);
  await expect(main).toContainText(fmt(3.1) + ' VNĐ');
  await expect(main.locator('section.vcard', { has: page.locator('h3', { hasText: 'Đã gọi theo hạng mục khung' }) }).locator('tbody tr').first()).toContainText(fmt(0.6));
  await page.locator('.dx-tabs [data-ttab="tl"]').click();
  await expect(main).toContainText('còn 2 HĐ PO đang thực hiện');
  expect(await main.innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#185, #306: Danh sách hợp đồng — 7 trạng thái hệ thống cũ, bản nháp Soạn Hợp đồng, bỏ lọc Gói thầu/Tờ trình', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const labels = await page.evaluate(() => Object.values(HopDong.HD_ST).map((x) => x[0]));
  expect(labels).toEqual(['Soạn Hợp đồng', 'Trình ký', 'Đôn đốc giao hàng', 'Nghiệm thu', 'Thanh lý', 'Hoàn thành', 'Hủy hợp đồng']);
  // Nghiệm thu: hợp đồng đang thực hiện đã có ngày thực tế mọi đợt bàn giao.
  const nt = await page.evaluate(() => HopDong.all().filter((h) => HopDong.stOf(h) === 'NT').map((h) => h.code));
  expect(nt.length).toBeGreaterThan(0);
  const body = page.locator('main');
  await expect(body.locator('tbody .badge, tbody [class*="badge"]').first()).toBeVisible();
  const txt = await body.innerText();
  expect(txt).not.toMatch(/Đang thương thảo|Đang thực hiện|Đã thanh lý|Chấm dứt/);
  await page.locator('main button', { hasText: /Tìm kiếm nâng cao/ }).first().click();
  await expect(page.locator('main label', { hasText: 'Gói thầu/Tờ trình' })).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

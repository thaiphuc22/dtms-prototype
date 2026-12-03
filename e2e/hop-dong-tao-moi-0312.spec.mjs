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
  await expect(page.locator('#hd-mau')).toHaveValue(/^Mẫu 1\.2 — /);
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

test('HD-NOTE Q&A 1: mẫu hợp đồng tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/' + PKG);
  const mau = page.locator('#hd-mau');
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

test('#460: HĐ PO chọn HĐ khung — chặn vượt giá trị còn lại; Lưu thành hợp đồng HĐ PO và đơn hàng của thỏa thuận khung', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create');
  await pick(page, 'hd-kind', 'PO');
  // Không có Nguồn hình thành, Gói thầu, Khoản mục chi phí.
  await expect(page.locator('[data-vsel="hd-srck"], [data-vsel="hd-pkg"], [data-vsel="hd-km"]')).toHaveCount(0);
  await page.locator('[data-vsel="hd-fw"]').click();
  const fwOpts = await page.locator('.vsel-panel [data-opt]').evaluateAll((els) => els.map((e) => e.dataset.opt));
  expect(fwOpts).toContain('TTK-2026-0003');
  await page.locator('.vsel-panel [data-opt="TTK-2026-0003"]').click();
  const left = await page.evaluate(() => { const f = HopDong.fwAll().find((x) => x.code === 'TTK-2026-0003'); return f.value - HopDong.called(f); });
  await expect(page.locator('#hd-fw-left')).toHaveValue(fmt(left));
  await expect(fieldIn(page, 'Đối tác ký hợp đồng').locator('input')).not.toHaveValue('');
  await expect(page.locator('#hd-title')).toHaveValue(/^Đơn hàng /);
  await common(page, 'Vật tư linh kiện', '10 / 90');
  await page.locator('#hd-val').fill(fmt(left + 1));
  await page.locator('#hd-save').click();
  await expect(fieldIn(page, 'Giá trị HĐ sau thuế (VNĐ)')).toContainText('vượt giá trị còn lại');
  await page.locator('#hd-val').fill(fmt(1.25));
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  const h = await page.evaluate(() => HopDong.all().find((x) => x.kindK === 'PO'));
  expect(h.fw).toBe('TTK-2026-0003');
  expect(h.value).toBeCloseTo(1.25, 9);
  // Thỏa thuận khung: đơn hàng mới là hợp đồng HĐ PO (mở Chi tiết hợp đồng), Đã gọi tăng.
  await goto(page, '#/thoa-thuan-khung/TTK-2026-0003');
  const link = page.locator('main a.link', { hasText: h.code });
  await expect(link).toHaveCount(1);
  await expect(page.locator('main')).toContainText(fmt(left - 1.25));
  await link.click();
  await expect(page).toHaveURL(/#\/hop-dong\/(H%C4%90|HĐ)-2026-/);
  // Danh sách: dòng HĐ PO lọc theo Loại hợp đồng HĐ PO, không trùng dòng đơn hàng.
  const rows = await page.evaluate((c) => HopDong.all().filter((x) => x.code === c).length, h.code);
  expect(rows).toBe(1);
  expect(page.errors).toEqual([]);
});

test('#460: HĐ Khung — Lưu sinh thỏa thuận khung (SCR-87), giá trị theo hạng mục, MS22 chờ khởi tạo', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create/' + PKG);
  await pick(page, 'hd-kind', 'TTK');
  await addLine(page, '0');
  const val = await page.evaluate(() => Number(document.querySelector('[data-hd-hmval="0"]').value.replace(/\./g, '')) / 1e9);
  await common(page, 'Hàng hóa sẵn có', '10 / 30 / 60');
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/thoa-thuan-khung\/TTK-2026-/);
  const f = await page.evaluate(() => HopDong.fwAll().find((x) => x.ms22Wait));
  expect(f.mau).toBe('2');
  expect(f.value).toBeCloseTo(val, 6);
  expect(f.basis).toBe('KQLCNT ' + PKG);
  await expect(page.locator('main')).toContainText(f.code);
  await expect(page.locator('main')).toContainText('Hồ sơ Thương thảo và ký hợp đồng (MS22) đang chờ khởi tạo.');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Khoản mục đã dùng cho thỏa thuận khung không còn chọn được.
  await goto(page, '#/hop-dong/create/' + PKG);
  await page.locator('[data-vsel="hd-km"]').click();
  await expect(page.locator('.vsel-panel [data-opt="0"]')).toHaveCount(0);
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

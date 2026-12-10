// Kho comment review 27/11/2026 — Thầu (hienvd #121, #122).
// #121: Thêm mới KHLCNT chọn nhiều ĐXMS đã phê duyệt; #122: tab Checklist của KHLCNT có thêm Checklist từng gói thầu (mốc theo hệ thống cũ).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-THAU|DX-2\d/;
const go = (page, h) => page.evaluate((x) => { location.hash = x; }, h);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });

test('#121: Thêm mới KHLCNT — Đối tượng nguồn chọn nhiều ĐXMS; giá trị được duyệt là tổng; Chi tiết liệt kê các nguồn', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await page.evaluate(() => Flow.setPersona('admin'));
  // Dữ liệu mẫu: mọi ĐXMS đã duyệt đều đã có KHLCNT — test giải phóng hai ĐXMS (bỏ nguồn của hai KHLCNT mẫu) để chọn nhiều nguồn.
  await page.evaluate(() => Thau.KH0.filter((k) => ['KHLCNT-2026-0018', 'KHLCNT-2026-0020'].includes(k.code)).forEach((k) => { k.src = ['DXMS', 'ĐXMS-2026-0990']; }));
  await go(page, '#/khlcnt/create');
  await page.locator('#kh-title').fill('KHLCNT mua sắm thiết bị đo năm 2027');
  await page.locator('[data-vsel="kh-src"]').click();
  const opts = page.locator('.vsel-panel .vsel-opt:not(.dis)');
  const free = await page.evaluate(() => Flow.dxmsAll().map((x) => x.code).filter((c) => Thau.srcInfo('DXMS', c) && Thau.srcInfo('DXMS', c).approved && !Thau.khAll().some((k) => (k.srcs || [k.src]).some((s) => s[1] === c))
    // Review 30/11 hienvd #265: ĐXMS đã có bản điều chỉnh được duyệt không chọn được.
    && !Flow.dxmsAll().some((y) => y.adjFrom === c && (Thau.srcInfo('DXMS', y.code) || {}).approved)));
  expect(free.length).toBeGreaterThan(1);
  for (const c of free.slice(0, 2)) await opts.filter({ hasText: c }).first().click();
  await page.keyboard.press('Escape');
  const want = await page.evaluate((cs) => cs.reduce((a, c) => a + Thau.srcInfo('DXMS', c).value, 0), free.slice(0, 2));
  // Kho comment 01/12 hienvd #293, #294: form không còn Giá trị được duyệt / Văn bản phê duyệt — kiểm ở Chi tiết sau khi Lưu.
  await expect(page.locator('#kh-approved')).toHaveCount(0);
  // Kho comment 10/12 #614: Đơn vị lập KHLCNT bắt buộc chọn từ cây đơn vị, không mặc định.
  await page.locator('[data-vsel="kh-unit"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  await page.locator('#kh-save').click();
  await expect(page).toHaveURL(/#\/khlcnt\/KHLCNT-/);
  const k = await page.evaluate(() => { const x = Thau.khAll()[0]; return { src: x.src, srcs: x.srcs }; });
  expect(k.srcs.map((s) => s[1])).toEqual(free.slice(0, 2));
  expect(k.src).toEqual(['DXMS', free[0]]);
  const gi = card(page, 'Thông tin chung KHLCNT');
  for (const c of free.slice(0, 2)) await expect(gi).toContainText(c);
  await page.locator('.dx-tabs [data-ttab="tai-lieu"]').click(); // PROTO-THAU-KHLCNT 03/12: khối ở tab Tài liệu & Văn bản
  const vb = card(page, 'Văn bản phê duyệt');
  await expect(vb.locator('tbody tr')).toHaveCount(2);
  // Kho comment 10/12 ChauNNM1 #623: cột Đối tượng nguồn hiện tên, mã nằm ở tooltip.
  for (const c of free.slice(0, 2)) await expect(vb.locator(`td[title="${c}"]`)).toHaveCount(1);
  await page.locator('.dx-tabs [data-ttab="info"]').click();
  // Kho comment 10/12 ChauNNM1 #617: Kiểm soát giá trị theo VNĐ.
  await expect(card(page, 'Kiểm soát giá trị')).toContainText(Math.round(want * 1e9).toLocaleString('vi-VN'));
  // Nguồn đã có KHLCNT thì không chọn lại được ở KHLCNT mới.
  await go(page, '#/khlcnt/create');
  await page.locator('#kh-title').fill('KHLCNT thử trùng nguồn');
  await page.locator('[data-vsel="kh-src"]').click();
  await page.locator('.vsel-panel .vsel-opt').filter({ hasText: free[0] }).first().click();
  await page.keyboard.press('Escape');
  await page.locator('#kh-save').click();
  await expect(page.locator('main')).toContainText(`Hồ sơ nguồn ${free[0]} đã có`);
  expect(page.errors).toEqual([]);
});

test('#122: tab Checklist KHLCNT — thêm Checklist từng gói thầu với các mốc HSMT, TBMT, đóng / mở thầu, thương thảo, KQLCNT, huỷ thầu', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await page.evaluate(() => Flow.setPersona('admin'));
  const code = await page.evaluate(() => Thau.khAll().find((k) => (k.pkgs || []).some((p) => { const g = Thau.pkOf(p); return g && g.form === 'DTRR'; })).code);
  await go(page, '#/khlcnt/' + encodeURIComponent(code));
  await page.locator('[data-ttab="checklist"]').click();
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu')).toBeVisible();
  const gs = await page.evaluate((c) => Thau.khOf(c).pkgs, code);
  // Review 30/11 hienvd #270: tab Checklist KHLCNT chỉ còn Checklist của KHLCNT; mốc của gói xem ở tab CheckList của Chi tiết gói thầu.
  expect(gs.length).toBeGreaterThan(0);
  await expect(page.locator('main section.vcard h3', { hasText: 'Checklist gói thầu' })).toHaveCount(0);
  const dt = await page.evaluate((c) => Thau.khOf(c).pkgs.find((p) => Thau.pkOf(p).form === 'DTRR'), code);
  await go(page, '#/goi-thau/' + encodeURIComponent(dt));
  await page.locator('[data-ttab="ck"]').click();
  const c = card(page, 'Mốc văn bản');
  for (const m of ['Mã KHLCNT trên SAP', 'Mã gói thầu trên SAP', 'TTr thành lập Tổ chuyên gia', 'TTr phê duyệt HSMT', 'HSMT (*)', 'QĐ phê duyệt HSMT', 'Đăng tải TBMT (lần đầu)',
    'Ngày phát hành HSMT', 'Thời điểm đóng thầu', 'Biên bản bàn giao HSDT', 'Biên bản mở thầu', 'Báo cáo đánh giá HSDT', 'Thư mời thương thảo hợp đồng', 'Biên bản thương thảo hợp đồng',
    'TTr thẩm định và xin phê duyệt KQLCNT', 'QĐ phê duyệt KQLCNT', 'Thông báo KQLCNT', 'Đăng tải KQLCNT']) await expect(c.locator('tbody')).toContainText(m);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

// Kho comment cụm KĐT xử lý 09/12 (người dùng chọn): #330 / #362 cột Thao tác, #361 Mã HS phê duyệt, #275 Hình thành gói thầu khoá ở hồ sơ phê duyệt,
// #291 / #580 "Chưa xác định", #364 tooltip Loại hồ sơ, #587 màn Thêm mới điều chỉnh hiện đủ đầu mục trước khi chọn hồ sơ.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh } from './helpers.mjs';

// Cột thứ 4 là Mã hồ sơ (STT, Thao tác, Trạng thái, Mã).
const row = (page, code) => page.locator('.vtable tbody tr', { has: page.locator(`td:nth-child(4) a.link:text-is("${code}")`) }).first();
const heads = (page) => page.locator('main .vtable thead th').allInnerTexts();

test('#330: cột Thao tác ở Danh sách hồ sơ chủ trương — Sửa / Xóa chỉ hồ sơ Bản nháp; Sửa mở việc lập, Xóa có xác nhận rồi bỏ khỏi danh sách', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt');
  expect((await heads(page)).slice(0, 3)).toEqual(['STT', 'Thao tác', 'Trạng thái']);
  const draft = row(page, 'HS-2026-0040');
  await expect(draft.locator('.vbadge')).toHaveText('Bản nháp');
  await expect(draft.locator('[data-hk-edit]')).toHaveCount(1);
  await expect(draft.locator('[data-hk-del]')).toHaveCount(1);
  // Hồ sơ đã gửi: không có nút.
  await expect(row(page, 'HS-2026-0023').locator('[data-hk-edit], [data-hk-del]')).toHaveCount(0);

  // Sửa: mở việc lập hồ sơ (bước 01), không mở Chi tiết hồ sơ.
  await draft.locator('[data-hk-edit]').click();
  await expect(page).toHaveURL(/#\/task\//);
  await page.evaluate(() => { location.hash = '#/ho-so-ct-kdt'; });

  // Xóa: Hủy giữ nguyên; Xóa bỏ khỏi danh sách (xóa mềm), không mở Chi tiết.
  await row(page, 'HS-2026-0040').locator('[data-hk-del]').click();
  await expect(page.locator('.vmodal')).toContainText('HS-2026-0040');
  await page.locator('.vmodal button', { hasText: 'Hủy' }).click();
  await expect(row(page, 'HS-2026-0040')).toHaveCount(1);
  await row(page, 'HS-2026-0040').locator('[data-hk-del]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(page).toHaveURL(/#\/ho-so-ct-kdt$/);
  await expect(row(page, 'HS-2026-0040')).toHaveCount(0);
  expect(await page.evaluate(() => Flow.kdtCases().some((c) => c.code === 'HS-2026-0040'))).toBe(false);
  expect(page.errors).toEqual([]);
});

test('#362, #361: Danh sách hồ sơ phê duyệt có cột Thao tác, cột / bộ lọc / ô tìm kiếm Mã HS phê duyệt; Xuất Excel không có cột Thao tác', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt');
  const hs = await heads(page);
  expect(hs.slice(0, 5)).toEqual(['STT', 'Thao tác', 'Trạng thái', 'Mã HS phê duyệt', 'Loại hồ sơ']);
  expect(hs).not.toContain('Mã phê duyệt KĐT');
  await expect(page.locator('#hk-kw')).toHaveAttribute('placeholder', /mã HS phê duyệt/);
  const dl = page.waitForEvent('download');
  await page.locator('[data-hk="export"]').click();
  const csv = readFileSync(await (await dl).path(), 'utf8');
  expect(csv.split(/\r?\n/)[0]).not.toContain('Thao tác');
  expect(csv.split(/\r?\n/)[0]).toContain('Mã HS phê duyệt');
  await page.locator('[data-hk="adv"]').click();
  await expect(page.locator('.adv label', { hasText: /^Mã HS phê duyệt$/ })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('#275: Thêm mới hồ sơ phê duyệt — Hình thành gói thầu chỉ xem (kế thừa hồ sơ chủ trương)', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt/create');
  await page.locator('[data-vsel="kc-parent"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  const cells = page.locator('[data-kc-cost] [data-kc-cpkg-cell]');
  await expect(cells).not.toHaveCount(0);
  await expect(cells.locator('[data-vsel]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#291, #364: Thêm mới hồ sơ chủ trương — Quy trình "Chưa xác định", Loại hồ sơ có tooltip', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/create');
  await expect(page.locator('#kc-proc')).toHaveValue('Chưa xác định');
  expect(await page.locator('main').innerText()).not.toMatch(/xác định sau bước 12/);
  const tip = page.locator('.vfield', { has: page.locator('label', { hasText: /^Loại hồ sơ$/ }) }).locator('.ftip');
  await expect(tip).toHaveCount(1);
  await expect(tip).toHaveAttribute('title', /Cố định theo danh sách đang mở/);
  expect(page.errors).toEqual([]);
});

test('#587: Thêm mới điều chỉnh — chưa chọn hồ sơ đã hiện đủ đầu mục (trống), chọn hồ sơ thì điền dữ liệu', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/dieu-chinh');
  const titles = () => page.locator('main .vcard h3').allInnerTexts();
  expect(await titles()).toEqual(['Thông tin điều chỉnh', 'Căn cứ và nội dung KĐT — Bóc tách hạng mục', 'Thông tin chung', 'Căn cứ pháp lý', 'Thành phần tham gia', 'Danh sách tài liệu']);
  await expect(page.locator('[data-kc-adj-skel] .lf-empty')).toHaveCount(5);
  await page.locator('[data-vsel="kc-adj-of"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  await expect(page.locator('[data-kc-adj-skel]')).toHaveCount(0);
  await expect(page.locator('[data-kc-chung]')).toHaveCount(1);
  expect(await titles()).toEqual(expect.arrayContaining(['Thông tin chung', 'Căn cứ pháp lý', 'Thành phần tham gia', 'Danh sách tài liệu']));
  expect(page.errors).toEqual([]);
});

// Người dùng 09/12 (Nhi #579, #588–#590): bỏ card Kết quả đã thực hiện; KĐT đã vào luồng Thầu / Hợp đồng → dòng nhắc khi chọn hồ sơ gốc, popup khi Gửi.
const pickAdj = async (page, code) => {
  await page.locator('[data-vsel="kc-adj-of"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: `${code} —` }).first().click();
};
test('#588, #589: điều chỉnh phê duyệt KĐT-2026-0012 — không card Kết quả, dòng nhắc; Gửi → popup cảnh báo liệt kê Thầu / HĐ, Hủy giữ màn, mã mở hồ sơ', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt/dieu-chinh');
  await pickAdj(page, 'HS-2026-0012-2');
  await expect(page.locator('main .vcard h3', { hasText: 'Kết quả đã thực hiện' })).toHaveCount(0);
  await expect(page.locator('[data-kc-adj-hint]')).toContainText('1 KHLCNT, 3 gói thầu');
  await page.fill('#kc-adj-reason', 'Lùi lịch giao buồng đo.');
  await page.click('#kc-save');
  const gate = page.locator('[data-kc-gate="warn"]');
  await expect(gate).toBeVisible();
  await expect(gate.locator('tbody tr')).toHaveCount(4);
  await expect(gate).toContainText('KHLCNT-2026-0013');
  await expect(page.locator('.vmodal [data-kc-gate-ok]')).toHaveText('Tiếp tục gửi');
  await page.locator('.vmodal button', { hasText: 'Hủy' }).click();
  await expect(page.locator('[data-kc-gate]')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/ho-so-pd-kdt\/dieu-chinh$/);
  await page.click('#kc-save');
  await page.locator('[data-kc-gate] a.link', { hasText: 'KHLCNT-2026-0013' }).click();
  await expect(page).toHaveURL(/#\/khlcnt\/KHLCNT-2026-0013/);
  await expect(page.locator('[data-kc-gate]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#590, T3: điều chỉnh chủ trương giảm Tổng mức vốn dưới giá trị đã cam kết → popup chặn, chỉ Đóng, không gửi', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/dieu-chinh');
  await pickAdj(page, 'HS-2026-0012');
  await expect(page.locator('[data-kc-adj-hint]')).toBeVisible();
  await page.fill('#kc-adj-reason', 'Thu hẹp phạm vi.');
  const vals = page.locator('[data-kc-cval]');
  for (let i = 0; i < await vals.count(); i += 1) await vals.nth(i).fill('1.000.000');
  const before = await page.evaluate(() => Flow.kdtCases().length);
  await page.click('#kc-save');
  const gate = page.locator('[data-kc-gate="block"]');
  await expect(gate).toBeVisible();
  await expect(gate.locator('[data-kc-gate-msg]')).toContainText('nhỏ hơn giá trị đã cam kết');
  await expect(page.locator('.vmodal [data-kc-gate-ok]')).toHaveCount(0);
  await page.locator('.vmodal button', { hasText: 'Đóng' }).click();
  await expect(page).toHaveURL(/#\/ho-so-ct-kdt\/dieu-chinh$/);
  expect(await page.evaluate(() => Flow.kdtCases().length)).toBe(before);
  expect(page.errors).toEqual([]);
});

test('#589: Lưu nháp hồ sơ điều chỉnh không hiện popup Thầu / Hợp đồng', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt/dieu-chinh');
  await pickAdj(page, 'HS-2026-0012-2');
  await page.fill('#kc-adj-reason', 'Lùi lịch giao buồng đo.');
  await page.click('#kc-draft');
  await expect(page).toHaveURL(/#\/task\//);
  await expect(page.locator('[data-kc-gate]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

// Kho comment 09/12 đợt 2 (người dùng "Đồng ý toàn bộ theo đề xuất"): Nhi #592–#596, huylx4 #279.
test('#592, #593, #595, #596, #279: hai danh sách không có cột Hồ sơ gốc; Trạng thái không còn Đã chuyển quy trình — hồ sơ chuyển quy trình là Dừng xử lý', async ({ page }) => {
  for (const list of ['#/ho-so-ct-kdt', '#/ho-so-pd-kdt']) {
    await fresh(page, list);
    expect(await heads(page)).not.toContain('Hồ sơ gốc');
    expect(await page.locator('main').innerText()).not.toContain('Đã chuyển quy trình');
    await page.locator('[data-hk="adv"]').click();
    await page.locator('[data-vsel="hkf-st"]').click();
    const opts = await page.locator('.vsel-panel .vsel-opt').allInnerTexts();
    expect(opts.map((t) => t.trim())).toEqual(expect.arrayContaining(['Bản nháp', 'Đang xử lý', 'Hoàn thành', 'Dừng xử lý']));
    expect(opts.join('|')).not.toContain('Đã chuyển quy trình');
    await page.keyboard.press('Escape');
  }
  await fresh(page, '#/ho-so-ct-kdt');
  expect(await page.evaluate(() => [...new Set(Flow.kdtCases().filter((c) => c.st === 'moved').map((c) => Kdt.CASE_ST[Kdt.caseStKey(c)][0]))])).toEqual(['Dừng xử lý']);
  expect(page.errors).toEqual([]);
});

test('#594: Tên khoản đầu tư bắt buộc, nhập khi Thêm mới hồ sơ chủ trương, KĐT mang tên đã nhập; điều chỉnh chỉ xem KĐT của hồ sơ gốc', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/create');
  await expect(page.locator('#kc-kdtname')).toBeEditable();
  await page.locator('#kc-name').fill('Hồ sơ chủ trương đầu tư phòng đo anten');
  await page.locator('#kc-draft').click();
  await expect(page.locator('.vfield.invalid .msg')).toHaveText(['Bạn cần nhập Tên khoản đầu tư.']);
  await page.locator('#kc-kdtname').fill('Đầu tư phòng đo anten trường gần');
  await page.locator('#kc-draft').click();
  await expect(page).toHaveURL(/#\/task\//);
  expect(await page.evaluate(() => Flow.kdtAll()[0].title)).toBe('Đầu tư phòng đo anten trường gần');
  await expect(page.locator('#kc-kdtname')).toHaveValue('Đầu tư phòng đo anten trường gần');

  await fresh(page, '#/ho-so-ct-kdt/dieu-chinh');
  await page.locator('[data-vsel="kc-adj-of"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  await expect(page.locator('#kc-kdtname')).toHaveCount(0);
  await expect(page.locator('#kc-kdtcode')).toBeDisabled();
  await expect(page.locator('#kc-kdtcode')).toHaveValue(/^KĐT-\d{4}-\d{4} - .+/);
  expect(page.errors).toEqual([]);
});

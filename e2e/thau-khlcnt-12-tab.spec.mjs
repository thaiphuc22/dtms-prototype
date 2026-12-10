// PROTO-THAU-KHLCNT (prototype Excel của BA, bản 03/12): Chi tiết KHLCNT 12 tab — thêm Căn cứ & Hạng mục, Tài liệu & Văn bản, Thành phần tham gia,
// Tiến trình; Thông tin chung có khối I (Mật / Không mật, Người soạn thảo); form Thêm mới có Người soạn thảo, Mật, Loại dự án nguồn, Đấu thầu trước.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|P-THAU|GIẢ LẬP|PROTO-|undefined|NaN/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard').filter({ has: page.locator('h3', { hasText: title }) });
const tab = (page, key) => page.locator(`.dx-tabs [data-ttab="${key}"]`).click();
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };

test('KHLCNT đã phê duyệt (Tổng Công ty): 4 tab mới có dữ liệu, không lộ mã nội bộ', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0009'));
  const tabs = page.locator('.dx-tabs .tab');
  await expect(tabs.nth(1)).toHaveText('Căn cứ & Hạng mục');
  await expect(tabs.nth(11)).toHaveText('Tiến trình');
  const i = card(page, 'Thông tin chung KHLCNT'); // Kho comment 03/12 #470: gộp một khối
  await expect(i).toContainText('Người soạn thảo');
  await expect(i).toContainText('Không mật');

  await tab(page, 'can-cu');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('12869/QĐ-CNVTQĐ');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('ĐXMS-2026-0077');
  const src = card(page, 'Hồ sơ nguồn và điều kiện lập KHLCNT');
  await expect(src).not.toContainText('Trạng thái phê duyệt hồ sơ nguồn'); // #591 (09/12): bỏ dòng
  await expect(src).toContainText('tỷ đồng');
  const hm = card(page, 'Danh mục mua sắm và phân bổ hạng mục');
  expect(await hm.locator('tbody tr').count()).toBeGreaterThan(0);
  await expect(hm.locator('tfoot')).toContainText('Tổng giá các gói thầu');

  await tab(page, 'tai-lieu');
  await expect(card(page, 'Văn bản phê duyệt').locator('tbody tr')).toHaveCount(1);
  expect(await card(page, 'Danh mục tài liệu pháp lý liên quan').locator('tbody tr').count()).toBeGreaterThan(1);

  await tab(page, 'thanh-phan');
  const tp = card(page, 'Thành phần tham gia');
  await expect(tp).toContainText('Tổ thẩm định KHLCNT');
  await expect(tp).not.toContainText('Ban Đầu tư – Xây dựng Tập đoàn');
  await expect(card(page, 'Phân công và trình ký').locator('tbody tr')).toHaveCount(5);

  await tab(page, 'tien-trinh');
  // Người dùng 03/12: cùng khuôn tab Tiến trình của Chi tiết ĐXMS — Quy trình (vht-steps) + cột phải Lịch sử xử lý (timeline).
  await expect(page.locator('main .dgrid .dmain .vsteps')).toBeVisible();
  await expect(page.locator('main .vsteps .vsteps-c.active')).toHaveCount(0);
  await expect(page.locator('main .vsteps .vsteps-c.upcoming')).toHaveCount(0);
  await expect(page.locator('main .drail ul.vtl li').first()).toBeVisible();
  await expect(page.locator('main .drail h3')).toHaveText('Lịch sử xử lý');
  await expect(page.locator('main .steps-h')).toHaveCount(0);
  await expect(card(page, 'Dữ liệu điều khiển chuyển bước')).toHaveCount(0);

  await tab(page, 'goi');
  await expect(card(page, 'Danh mục mua sắm và phân bổ hạng mục')).toHaveCount(0); // Kho comment 03/12 ChauNNM1 #436–#451: tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định; tab Gói thầu bỏ a)–e).
  await expect(card(page, 'a) Phần công việc đã thực hiện')).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('KHLCNT cấp Tập đoàn: Tiến trình theo bước Tập đoàn 12–15, Thành phần có Ban ĐTXD, căn cứ theo mẫu Tập đoàn', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0016'));
  await tab(page, 'can-cu');
  await expect(card(page, 'Nội dung căn cứ pháp lý')).toContainText('1093/QĐ-CNVTQĐ');
  await tab(page, 'thanh-phan');
  await expect(card(page, 'Thành phần tham gia')).toContainText('Ban Đầu tư – Xây dựng Tập đoàn');
  await tab(page, 'tien-trinh');
  while (await page.locator('main .dmain [data-steps]').count()) await page.locator('main .dmain [data-steps]').first().click(); // bung chip +N
  const vs = page.locator('main .dmain');
  await expect(vs).toContainText('Thẩm định KHLCNT');
  await expect(vs).toContainText('Ghi nhận ý kiến Ban ĐTXD');
  await expect(vs).not.toContainText('Kiểm tra KHLCNT');
  await expect(vs.locator('.vsteps-c.active')).toHaveCount(1);
  for (const k of ['info', 'can-cu', 'tai-lieu', 'thanh-phan', 'tham-dinh', 'tien-trinh']) {
    await tab(page, k);
    expect(await page.locator('main').innerText(), k).not.toMatch(BA);
  }
  expect(page.errors).toEqual([]);
});

test('Form Thêm mới KHLCNT: Người soạn thảo, Mật, Loại dự án nguồn, Đấu thầu trước bắt buộc hồ sơ chủ trương', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/create');
  const form = page.locator('main form[data-kh-form]');
  await expect(form).toContainText('Người soạn thảo');
  await expect(form).toContainText('Mật / Không mật');
  await expect(card(page, 'Hồ sơ nguồn và điều kiện lập KHLCNT')).toContainText('Loại dự án nguồn');
  await expect(page.locator('#kh-prebid-doc')).toBeDisabled();
  await pick(page, 'kh-prebid', 'CO');
  await expect(page.locator('#kh-prebid-doc')).toBeEnabled();
  expect(page.errors).toEqual([]);
});

// BA trả lời P-THAU-06 (03/12): hạng mục của gói quyết định ở MS18 bước 3 trên Việc của tôi — mặc định lấy hạng mục ĐXMS / KĐT nguồn, người lập bỏ bớt;
// xong bước 3 thì Danh mục mua sắm và phân bổ hạng mục (Chi tiết KHLCNT) và Phạm vi gói thầu (Chi tiết gói thầu) đọc kết quả này.
test('MS18 bước 3: hạng mục điền sẵn từ ĐXMS nguồn, bỏ bớt một hạng mục → Chi tiết KHLCNT và Phạm vi gói thầu theo kết quả', async ({ page }) => {
  const KH = 'KHLCNT-2026-0017', PKG = 'GT-2026-0034';
  await fresh(page, '#/viec-cua-toi');
  await page.evaluate(() => Flow.setPersona('thau'));
  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  await page.locator(`[data-kh-start="${KH}"]`).click();
  await page.locator('#kh-start-ok').click();
  await expect(page).toHaveURL(/#\/task\/HSKH-2026-0017:k/);
  await page.locator('.task-acts [data-act]', { hasText: 'Hoàn thành tạo gói' }).click();
  const body = page.locator('.vmodal .ef-body');
  // Kho comment 03/12 #454: bước 3 là danh sách khối gói thầu – hạng mục; mặc định mỗi hạng mục nguồn một khối, xoá khối = bỏ hạng mục.
  await expect(body).toContainText('Gói thầu và hạng mục');
  const n = await body.locator('[data-ef-del="khGoi"]').count();
  expect(n).toBeGreaterThan(1);
  const hmOf = (i) => body.locator(`[data-vsel="ef-khGoi::${i}::hm"]`).innerText().then((s) => s.split(' (')[0].trim());
  const drop = await hmOf(0), keep = await hmOf(1), names = { length: n };
  await body.locator('[data-ef-del="khGoi"][data-i="0"]').click();
  await expect(body.locator('[data-ef-del="khGoi"]')).toHaveCount(n - 1);
  await page.locator('.vmodal #ok').click();
  await expect(page).toHaveURL(/#\/viec-cua-toi$/);

  await goto(page, '#/khlcnt/' + encodeURIComponent(KH));
  await tab(page, 'can-cu');
  const hm = card(page, 'Danh mục mua sắm và phân bổ hạng mục');
  await expect(hm.locator('tbody tr')).toHaveCount(names.length - 1);
  await expect(hm).not.toContainText(drop);
  await expect(hm).toContainText(keep);
  await expect(hm.locator('tbody tr').first().locator('td').nth(7)).toHaveText('2.100.000.000'); // đơn giá dự kiến lấy từ hồ sơ nguồn (2,1 tỷ)

  await goto(page, '#/goi-thau/' + PKG);
  const pv = card(page, 'Phạm vi gói thầu');
  await expect(pv).toContainText(keep);
  await expect(pv).not.toContainText(drop);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Tiến trình KHLCNT chạy luồng MS18: Quy trình theo trạng thái việc, Lịch sử xử lý có việc đã xong và việc đang chờ', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0020'));
  await page.locator('[data-kh-sample="KHLCNT-2026-0020"]').click();
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0020'));
  await tab(page, 'tien-trinh');
  await expect(page.locator('main .dmain .vsteps .vsteps-c.active')).toHaveCount(1);
  await expect(page.locator('main .dmain .vsteps')).toContainText('Xác nhận công khai KHLCNT');
  const tl = page.locator('main .drail ul.vtl li');
  expect(await tl.count()).toBeGreaterThan(5);
  await expect(tl.last()).toContainText('Chưa xử lý');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Kho comment 03/12 (hienvd, ChauNNM1): một cột STT, giá trị gồm thuế = đơn giá + 10%, Tổng đúng cột, popup hạng mục theo gói, cuộn thanh tab, Mốc văn bản 2 cột ngày', async ({ page }) => {
  await fresh(page, '#/khlcnt');
  await goto(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0013'));
  // #431: lăn chuột trên thanh tab → cuộn ngang
  const nav = page.locator('main .dx-tabs');
  await nav.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => nav.evaluate((n) => n.scrollLeft)).toBeGreaterThan(0);
  // #427, #428, #429
  await tab(page, 'can-cu');
  await expect(card(page, 'Căn cứ pháp lý').locator('thead th', { hasText: /^STT$/ })).toHaveCount(1);
  const hm = card(page, 'Danh mục mua sắm và phân bổ hạng mục');
  const num = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));
  const rows = await hm.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((c) => c.innerText.trim())));
  const priced = rows.filter((r) => /\d/.test(r[7]));
  expect(priced.length).toBeGreaterThan(0);
  for (const r of priced) expect(Math.abs(num(r[9]) - num(r[7]) * 1.1)).toBeLessThan(2);
  const foot = await hm.locator('tfoot tr td').evaluateAll((tds) => tds.map((c) => c.colSpan));
  expect(foot.reduce((a, b) => a + b, 0)).toBe(10); // Tổng ở cột cuối (Giá trị phân bổ gồm thuế)
  // #430
  await tab(page, 'thanh-phan');
  for (const t of ['Thành phần tham gia', 'Phân công và trình ký']) await expect(card(page, t).locator('thead th', { hasText: /^STT$/ })).toHaveCount(1);
  // #436–#441: Gói thầu chỉ còn danh sách; bấm Số gói thầu → popup phân bổ hạng mục của gói
  await tab(page, 'goi');
  await expect(page.locator('main section.vcard h3')).toHaveText(['Danh sách gói thầu']);
  await page.locator('main [data-kh-hm]').first().click();
  const dlg = page.locator('.vmodal, [role="dialog"]').filter({ hasText: 'Danh mục mua sắm và phân bổ hạng mục' });
  await expect(dlg).toBeVisible();
  expect(await dlg.locator('tbody tr').count()).toBeGreaterThan(0);
  await dlg.locator('[data-close]').first().click();
  // #442–#451
  // #452 (03/12 chiều) đảo #442–#451: tab TTr KHLCNT đủ các khối
  await tab(page, 'to-trinh');
  for (const t of ['Danh sách thành viên tổ thẩm định', 'Hội đồng đầu tư và căn cứ', 'Giải trình nội dung KHLCNT', 'Chi tiết danh mục mua sắm thuộc gói thầu']) await expect(card(page, t)).toHaveCount(1);
  expect(page.errors).toEqual([]);
  // #434: Mốc văn bản của gói thầu
  await goto(page, '#/goi-thau/GT-2026-0021');
  const ck = page.locator('.dx-tabs [data-ttab="ck"]'); if (await ck.count()) await ck.click();
  const heads = await card(page, 'Mốc văn bản').locator('thead th').allInnerTexts();
  expect(heads).toEqual(expect.arrayContaining(['Ngày văn bản', 'Ngày soạn thảo']));
  expect(heads).not.toContain('Ngày');
  expect(page.errors).toEqual([]);
});

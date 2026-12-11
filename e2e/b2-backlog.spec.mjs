// T16 B2 — Backlog W1_T10 (docs/dtms/prototype-W1T10-backlog-chuan-bi.md §2i): KĐT (Danh sách hồ sơ KĐT SCR-75, YCBG KĐT SCR-76/77,
// tab Chi tiết KĐT SCR-56) và Quản lý thầu (KHLCNT SCR-78…80, gói thầu SCR-81/82, nhà thầu & rủi ro SCR-83).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-\d|UC-\d|task \d|Prototype|minh hoạ|giả lập/i;
const mainText = (page) => page.evaluate(() => {
  const m = document.querySelector('main').cloneNode(true);
  m.querySelectorAll('.info-i').forEach((x) => x.remove());
  return m.innerText;
});
const as = async (page, who, hash) => {
  await fresh(page, '#/viec-cua-toi');
  await page.evaluate((p) => Flow.setPersona(p), who);
  await page.goto(page.url().replace(/#.*$/, '') + hash);
  await expect(page.locator('main')).not.toBeEmpty();
};
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const KDT = (c) => '#/kdt/' + encodeURIComponent(c);

test('Menu: KĐT và Quản lý thầu mở màn thật; route cũ #/ph/… chuyển hướng', async ({ page }) => {
  // T45 §1.7: menu Hồ sơ khoản đầu tư tách hai mục — route cũ về Danh sách hồ sơ chủ trương KĐT.
  await as(page, 'minh', '#/ph/ho-so-kdt');
  await expect(page).toHaveURL(/#\/ho-so-ct-kdt$/);
  await expect(page.locator('.sb-nav .nav.active')).toHaveText('Chủ trương KĐT'); // T56 Q2
  // D-76: menu Thầu ẩn ở bản demo ĐXMS — bật cờ để kiểm mục menu.
  await page.evaluate(() => { D.show.menuThau = true; });
  for (const [h, t] of [['#/ph/ycbg-kdt', 'Danh sách yêu cầu báo giá'], ['#/ph/khlcnt', 'Danh sách kế hoạch lựa chọn nhà thầu'], ['#/ph/goi-thau', 'Danh sách gói thầu'], ['#/ph/ds-cam', 'Nhà thầu & kiểm soát rủi ro']]) {
    await go(page, h);
    await expect(page.locator('.pg-title')).toHaveText(t);
    expect(await mainText(page)).not.toMatch(BA);
  }
  // Review 30/11 ChauNNM1 #288, #289: bỏ khỏi menu Quản lý thầu, route vẫn mở.
  await expect(page.locator('.sb-nav .nav', { hasText: 'Nhà thầu & kiểm soát rủi ro' })).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Danh sách hồ sơ KĐT: mọi hồ sơ mở được; tìm kiếm nâng cao theo Nhóm KĐT', async ({ page }) => {
  await as(page, 'minh', '#/ho-so-kdt');
  const n = await page.locator('main .vtable tbody tr').count();
  expect(n).toBe(10);
  await expect(page.locator('main .pager, main [data-pager="hkdt"]').first()).toContainText('22'); // T58: thêm 6 hồ sơ chủ trương mẫu; T113: + HS-2026-0150 điều chỉnh chủ trương; B1b: + HS-2026-0040 Bản nháp
  await page.locator('#hk-kw').fill('HS-2026-0012');
  await page.locator('#hk-kw').press('Enter');
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await page.locator('main .vtable tbody tr', { hasText: 'HS-2026-0012' }).locator('a.link').first().click();
  await expect(page).toHaveURL(/#\/ho-so-kdt\/HS-2026-0012$/);
  await page.locator('.pg-head .vbtn.back').click();
  await expect(page).toHaveURL(/#\/ho-so-ct-kdt$/);
  const ms14 = async () => {
    await page.locator('[data-hk="adv"]').click();
    await page.locator('[data-vsel="hkf-group"]').click();
    await page.locator('.vsel-panel [data-opt="MS14"]').click();
    await page.keyboard.press('Escape');
    await page.locator('[data-hk-adv] button[type="submit"]').click();
  };
  await ms14();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await expect(page.locator('main .vtable tbody tr')).toContainText('HS-2026-0019');
  // T45: Danh sách hồ sơ phê duyệt KĐT — 5 hồ sơ mẫu (T58 thêm HS-2026-0039-2), hồ sơ MS14 là HS-2026-0026-2 (luồng khác chủ trương).
  await go(page, '#/ho-so-pd-kdt');
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(5);
  await ms14();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await expect(page.locator('main .vtable tbody tr')).toContainText('HS-2026-0026-2');
  // Review 27/11 Nhi #168: bỏ cột Luồng khác chủ trương (tag vẫn ở Chi tiết hồ sơ).
  expect(page.errors).toEqual([]);
});

test('YCBG gộp (12/11): menu cấp 1 Yêu cầu báo giá, lọc Loại đối tượng, #/ycbg-kdt chuyển hướng', async ({ page }) => {
  await as(page, 'minh', '#/ycbg-kdt');
  await expect(page).toHaveURL(/#\/ycbg$/);
  await expect(page.locator('.sb-nav .nav.active')).toHaveText('Yêu cầu báo giá');
  await expect(page.locator('main .vtable thead')).toContainText('Loại đối tượng');
  const rows = page.locator('main .vtable tbody tr');
  const total = await page.evaluate(() => Ycbg.allYcbg().length);
  expect(total).toBeGreaterThan(await page.evaluate(() => Ycbg.allYcbg('kdt').length));
  await page.locator('[data-y="adv"]').click();
  await page.locator('[data-vsel="yf-obj"]').click();
  await page.locator('.vsel-opt', { hasText: /^KĐT$/ }).first().click();
  await page.locator('[data-yadv] button[type="submit"]').click();
  const n = await rows.count();
  for (let i = 0; i < n; i++) await expect(rows.nth(i).locator('td').nth(4)).toHaveText('KĐT');
  expect(page.errors).toEqual([]);
});

test('YCBG KĐT: danh sách theo hồ sơ KĐT đã qua bước 8, chi tiết, xuất file', async ({ page }) => {
  await as(page, 'minh', '#/ycbg');
  const rows = page.locator('main .vtable tbody tr');
  await expect(rows.filter({ hasText: 'YCBG-KĐT-' }).first()).toBeVisible();
  const codes = await page.evaluate(() => Ycbg.allYcbg('kdt').map((y) => y.dxms));
  expect(codes).not.toContain('KĐT-2026-0033');
  expect(codes).toContain('KĐT-2026-0012');
  await page.locator('#y-kw').fill('KĐT-2026-0012');
  await page.locator('#y-kw').press('Enter');
  await page.locator('main .vtable tbody tr', { hasText: 'KĐT-2026-0012' }).locator('a.link').first().click();
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết yêu cầu báo giá');
  await expect(page.locator('.ginfo')).toContainText('Mã KĐT');
  await expect(page.locator('main .vcard', { hasText: 'So sánh báo giá' })).toHaveCount(0); // T47: ẩn ở mọi màn
  const dl = page.waitForEvent('download');
  await page.locator('.pg-head [data-y-export]').click();
  expect((await dl).suggestedFilename()).toMatch(/^YCBG-KĐT-2026-0012-01\.csv$/);
  await page.locator('.pg-head .vbtn.back').click();
  await expect(page).toHaveURL(/#\/ycbg$/);
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Chi tiết KĐT: 7 tab — căn cứ, tồn kho, YCBG, phân loại, tài liệu, thành phần; KĐT đã duyệt có KHLCNT', async ({ page }) => {
  await as(page, 'minh', KDT('KĐT-2026-0012'));
  const tabs = page.locator('.dx-tabs [data-dtab]');
  await expect(tabs).toHaveText(['Thông tin chung', 'Căn cứ & hạng mục', 'Rà soát tồn kho', 'Yêu cầu báo giá', 'Phân loại & định danh', 'Tài liệu & văn bản', 'Thành phần tham gia']); // [30/11 #241] bỏ tab Kết quả & triển khai
  await expect(page.locator('[data-kdt-profiles]')).toBeVisible();
  await tabs.filter({ hasText: 'Căn cứ & hạng mục' }).click();
  await expect(card(page, 'Căn cứ hình thành KĐT')).toContainText('2318/QĐ-VHT');
  await expect(card(page, 'Hạng mục đầu tư').locator('tbody tr')).not.toHaveCount(0);
  await tabs.filter({ hasText: 'Rà soát tồn kho' }).click();
  await expect(card(page, 'Kết quả rà soát tồn kho')).toContainText('Đã chốt sử dụng');
  await tabs.filter({ hasText: 'Yêu cầu báo giá' }).click();
  await expect(card(page, 'Danh sách yêu cầu báo giá')).toContainText('YCBG-KĐT-2026-0012-01');
  await tabs.filter({ hasText: 'Phân loại' }).click();
  await expect(card(page, '04 yếu tố định danh').locator('tbody tr')).toHaveCount(4); // người dùng 28/11: giữ Loại khoản đầu tư
  await expect(card(page, 'Kết quả phân loại')).toContainText('MS13 · KĐT đơn giản');
  await expect(card(page, 'Điều kiện áp dụng hồ sơ gộp')).toContainText('hai giai đoạn');
  await expect(card(page, 'Cấp có thẩm quyền phê duyệt')).toContainText('Tổng Giám đốc VHT');
  await expect(card(page, 'Cấp có thẩm quyền phê duyệt')).toContainText('UQ-GUQ §1.2.2');
  await tabs.filter({ hasText: 'Thành phần tham gia' }).click();
  await expect(card(page, 'CQCM tham gia thẩm định').locator('tbody tr')).toHaveCount(2);
  // [30/11 #241] bỏ tab Kết quả & triển khai (trước: Kết quả phê duyệt chủ trương / KĐT, Triển khai mua sắm).
  // 12/11: Văn bản đầu ra chuyển sang tab Tài liệu & văn bản (như Chi tiết ĐXMS).
  await tabs.filter({ hasText: 'Tài liệu & văn bản' }).click();
  await expect(card(page, 'Văn bản đầu ra').locator('tbody tr')).toHaveCount(3);
  await expect(card(page, 'Danh sách tài liệu')).toBeVisible();
  // Đã có KHLCNT → không còn nút Lập KHLCNT
  await expect(page.locator('.pg-head', { hasText: 'Lập KHLCNT' })).toHaveCount(0);
  expect(await mainText(page)).not.toMatch(BA);
  // KĐT chưa có hồ sơ: các tab báo trống ([30/11 #241] khối Chỉ đạo dừng nằm ở tab Kết quả & triển khai đã bỏ)
  await go(page, KDT('KĐT-2026-0033'));
  await page.locator('.dx-tabs [data-dtab="phan-loai"]').click();
  await expect(page.locator('main .empty-t')).toContainText('KĐT chưa có hồ sơ');
  expect(page.errors).toEqual([]);
});

test('KHLCNT: Lập KHLCNT từ KĐT đã duyệt → giá trị được duyệt chỉ xem → Lưu → chi tiết; nguồn chưa duyệt / trùng bị chặn; xoá dự thảo', async ({ page }) => {
  await as(page, 'minh', KDT('KĐT-2026-0015'));
  await page.locator('.pg-head [data-go^="khlcnt/create"]').click();
  await expect(page).toHaveURL(/#\/khlcnt\/create\/KDT\//);
  await expect(page.locator('[data-vsel="kh-kind"]')).toContainText('Khoản đầu tư');
  // Kho comment 01/12 hienvd #293: bỏ ô Giá trị được duyệt khỏi form (giá trị ở Chi tiết, khối Kiểm soát giá trị).
  await expect(page.locator('#kh-approved')).toHaveCount(0);
  await expect(page.locator('#kh-title')).toHaveValue(/^KHLCNT /);
  // Kho comment 10/12 #614: Đơn vị lập KHLCNT bắt buộc chọn từ cây đơn vị, không mặc định.
  await page.locator('[data-vsel="kh-unit"]').click();
  await page.locator('.vsel-panel .vsel-opt:not(.dis)').first().click();
  // Chỉ đối tượng đã phê duyệt
  await page.locator('[data-vsel="kh-src"]').click();
  const kopts = await page.locator('.vsel-panel [data-opt]').evaluateAll((els) => els.map((e) => e.dataset.opt));
  expect(kopts.sort()).toEqual(['KĐT-2026-0012', 'KĐT-2026-0015']);
  await page.locator('.vsel-panel [data-opt="KĐT-2026-0012"]').click();
  await page.locator('#kh-save').click();
  await expect(page.locator('.vfield.invalid .msg')).toContainText('Hồ sơ nguồn KĐT-2026-0012 đã có KHLCNT-2026-0013');
  // Review 27/11 #121: ô chọn nhiều nguồn — KĐT-2026-0015 (mở từ KĐT) đã chọn sẵn; bỏ chọn KĐT-2026-0012 vừa thêm.
  await page.locator('[data-vsel="kh-src"]').click();
  await page.locator('.vsel-panel [data-opt="KĐT-2026-0012"]').click();
  if (await page.locator('.vsel-panel').count()) await page.keyboard.press('Escape');
  await expect(page.locator('[data-vsel="kh-src"]')).toContainText('KĐT-2026-0015');
  await expect(page.locator('[data-vsel="kh-src"]')).not.toContainText('KĐT-2026-0012');
  await page.locator('#kh-save').click();
  expect(await lastToast(page)).toContain('Thêm mới kế hoạch lựa chọn nhà thầu thành công');
  await expect(page).toHaveURL(/#\/khlcnt\/KHLCNT-2026-0021$/);
  await expect(page.locator('.ginfo').first()).toContainText('Chưa khởi tạo'); // Review 30/11 hienvd #285
  // Kho comment 10/12 #626: gói & hạng mục lập ngay ở Thêm mới (bảng Gói thầu & Hạng mục điền sẵn từ hồ sơ nguồn) → Kiểm soát giá trị có Tổng giá các gói thầu.
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('Tổng giá các gói thầu (VNĐ)');
  await expect(card(page, 'Kiểm soát giá trị')).not.toContainText('Chưa lập phân bổ');
  // KĐT đã có KHLCNT → hết nút Lập KHLCNT; tab Kết quả & triển khai liệt kê KHLCNT mới
  await go(page, KDT('KĐT-2026-0015'));
  await expect(page.locator('.pg-head [data-go^="khlcnt/create"]')).toHaveCount(0);
  // Danh sách: cột Thao tác chỉ có nút ở KHLCNT Nháp (review 30/11 hienvd #284); dự thảo mới (Chưa khởi tạo) hiện trong danh sách, không có nút
  await go(page, '#/khlcnt');
  await expect(page.locator('main .vtable th', { hasText: 'Thao tác' })).toHaveCount(1);
  await expect(page.locator('main .vtable tbody tr[data-code="KHLCNT-2026-0021"] [data-kh-del]')).toHaveCount(0);
  await expect(page.locator('main .vtable tbody tr[data-code="KHLCNT-2026-0021"]')).toHaveCount(1);
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Chi tiết KHLCNT: phân bổ công việc khớp giá trị được duyệt; gói thầu; điều chỉnh tạo phiên bản mới', async ({ page }) => {
  await as(page, 'minh', '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0009'));
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('Khớp giá trị được duyệt');
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('236.400.000.000'); // Kho comment 10/12 ChauNNM1 #617–#620: đơn vị VNĐ. Kho comment 03/12 ChauNNM1 #436–#451: tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định; tab Gói thầu bỏ a)–e).
  await page.locator('.dx-tabs [data-ttab="to-trinh"]').click();
  await expect(card(page, 'e) Tổng hợp giá trị')).toHaveCount(0);
  await page.locator('.dx-tabs [data-ttab="goi"]').click();
  await expect(card(page, 'Danh sách gói thầu').locator('tbody tr')).toHaveCount(2);
  await expect(card(page, 'Cơ sở phân chia gói thầu')).toHaveCount(0); // Review 30/11 ChauNNM1 #254
  await page.locator('.dx-tabs [data-ttab="phien-ban"]').click();
  await expect(card(page, 'So sánh KHLCNT trước / sau điều chỉnh').locator('tbody tr')).toHaveCount(3);
  // T67 T3: Checklist (7 dòng như hệ thống cũ) và TĐ KHLCNT thay tab Kết quả KHLCNT.
  await page.locator('.dx-tabs [data-ttab="checklist"]').click();
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu').locator('tbody tr')).toHaveCount(7);
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu')).toContainText('KH202609-006-00');
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu')).toContainText('1000009790');
  await page.locator('.dx-tabs [data-ttab="tham-dinh"]').click();
  await expect(card(page, 'Báo cáo kiểm tra KHLCNT').locator('tbody tr')).toHaveCount(16);
  await page.locator('[data-kh-adj]').click();
  await page.locator('#adj-ok').click();
  await expect(page.locator('#adj-err')).toBeVisible();
  await page.locator('#adj-why').fill('Điều chỉnh tiến độ giao hàng gói dây chuyền');
  await page.locator('#adj-ok').click();
  expect(await lastToast(page)).toContain('Đã tạo phiên bản điều chỉnh KHLCNT');
  await page.locator('.dx-tabs [data-ttab="info"]').click();
  await expect(page.locator('.ginfo').first().locator('[title="Đang lập KHLCNT"]')).toHaveCount(1); // T67 T4: điều chỉnh chạy lại MS18 → KHL-02 (review 30/11: hiện Đang xử lý, chi tiết ở tooltip)
  await page.locator('.dx-tabs [data-ttab="phien-ban"]').click();
  await expect(card(page, 'Lịch sử phiên bản KHLCNT').locator('tbody tr').first()).toContainText('v3');
  // KHLCNT đang kiểm tra: kết quả kiểm tra có nội dung chưa đạt
  await go(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0016'));
  // KHLCNT-2026-0016 cấp Tập đoàn: Báo cáo thẩm định, Bảng số 2 (7 nội dung).
  await page.locator('.dx-tabs [data-ttab="tham-dinh"]').click();
  await expect(card(page, 'Báo cáo thẩm định KHLCNT').locator('tbody tr')).toHaveCount(7);
  await expect(card(page, 'Báo cáo thẩm định KHLCNT').locator('tbody tr', { hasText: 'Không tuân thủ hoặc không phù hợp' })).toHaveCount(1);
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Gói thầu: danh sách mở được mọi dòng; 11 hình thức; tab theo giai đoạn', async ({ page }) => {
  test.setTimeout(120000); // Review 30/11: bộ tab theo hình thức (tới 19 tab mỗi gói)
  await as(page, 'minh', '#/goi-thau');
  const forms = await page.evaluate(() => [...new Set(Thau.khAll().flatMap((k) => Thau.pkgsOf(k).map((g) => g.form)))].sort());
  expect(forms).toHaveLength(11);
  const codes = await page.evaluate(() => Thau.khAll().flatMap((k) => Thau.pkgsOf(k).map((g) => g.code)));
  for (const c of codes) {
    await go(page, '#/goi-thau/' + c);
    await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết gói thầu');
    // Review 30/11 (hienvd #227–#232): bộ tab theo hình thức LCNT — duyệt mọi tab đang có.
    for (const t of await page.locator('.dx-tabs [data-ttab]').evaluateAll((els) => els.map((e) => e.dataset.ttab))) {
      await page.locator(`.dx-tabs [data-ttab="${t}"]`).click();
      expect(await mainText(page)).not.toMatch(BA);
    }
  }
  // GT-2026-0021: xếp hạng, giá thấp bất thường, KQLCNT, kiến nghị đang tạm dừng ký HĐ → không có nút Tạo hợp đồng
  await go(page, '#/goi-thau/GT-2026-0021');
  await page.locator('.dx-tabs [data-ttab="dg"]').click();
  await expect(card(page, 'Kết quả đánh giá nhà thầu')).toContainText('Giá thấp bất thường');
  await expect(card(page, 'Kết quả lựa chọn nhà thầu')).toContainText('Iota Electronics');
  await expect(page.locator('.pg-head', { hasText: 'Tạo hợp đồng' })).toHaveCount(0);
  await go(page, '#/goi-thau/GT-2026-0027');
  await expect(page.locator('.pg-head [data-go="hop-dong/create/GT-2026-0027"]')).toHaveText('Tạo hợp đồng');
  // GT-2026-0024 đấu thầu hạn chế: danh sách ngắn ≥ 03
  await go(page, '#/goi-thau/GT-2026-0024');
  await page.locator('.dx-tabs [data-ttab="tp"]').click();
  await expect(card(page, 'Danh sách ngắn')).toContainText('đạt tối thiểu 03');
  // Tìm kiếm nâng cao theo trạng thái
  await go(page, '#/goi-thau');
  await page.locator('[data-tl="gtl:adv"]').click();
  await page.locator('[data-vsel="tf-gtl-st"]').click();
  await page.locator('.vsel-panel [data-opt="HUY"]').click(); // Review 30/11 ChauNNM1 #292: trạng thái rút gọn
  await page.keyboard.press('Escape');
  await page.locator('[data-tadv="gtl"] button[type="submit"]').click();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(2); // 17/11: + GT-2026-0044 huỷ do không có nhà thầu
  await expect(page.locator('main .vtable tbody tr', { hasText: 'GT-2026-0030' })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('Nhà thầu & kiểm soát rủi ro: 3 tab, nhà thầu bị cấm lấy từ danh mục NCC', async ({ page }) => {
  await as(page, 'minh', '#/nha-thau');
  await expect(card(page, 'Nhà thầu chiến lược').locator('tbody tr')).toHaveCount(4);
  await page.locator('[data-nttab="hang"]').click();
  await expect(card(page, 'Hãng sản xuất chiến lược').locator('tbody tr')).toHaveCount(3);
  await page.locator('[data-nttab="cam"]').click();
  await expect(card(page, 'Nhà thầu bị cấm / hạn chế')).toContainText('Cấm đến 31/12/2026');
  await expect(card(page, 'Lịch sử vi phạm và chế tài').locator('tbody tr')).toHaveCount(3);
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('T24 B3 — KHLCNT theo hệ thống cũ: cột (review 26/11), lọc Quy chế / Cấp phê duyệt / Tên đối tượng nguồn, bấm dòng mở chi tiết; form Quy chế áp dụng, Người phụ trách; Tổng bằng chữ; tab Tờ trình', async ({ page }) => {
  await as(page, 'minh', '#/khlcnt');
  // Review 30/11 hienvd #284, #286, #287, #281.
  await expect(page.locator('main .vtable th')).toHaveText(['STT', 'Thao tác', 'Trạng thái', 'Tên KHLCNT', 'Đơn vị / người xử lý', 'Bắt đầu bước', 'Hạn xử lý', 'Quy chế áp dụng', 'Cấp phê duyệt', 'Loại hồ sơ nguồn', 'Hồ sơ nguồn', 'Đơn vị lập KHLCNT',
    'Số lượng gói thầu', 'Tổng giá các gói thầu (VNĐ)']); // Kho comment 10/12 ChauNNM1 #610; đồng nhất nhãn kế thừa (BA 10/12)
  const row9 = page.locator('main .vtable tbody tr[data-code="KHLCNT-2026-0009"]');
  await expect(row9).not.toContainText('KHLCNT-2026-0009');
  await expect(row9).not.toContainText('0719/QĐ-VHT');
  await expect(row9.locator('a.link[title="ĐXMS-2026-0077"]')).toHaveCount(1);
  // Lọc: Theo luật chỉ còn KHLCNT-2026-0011; Tập đoàn chỉ còn 0016; Tên đối tượng nguồn
  await page.locator('[data-tl="khl:adv"]').click();
  await expect(page.locator('form[data-tadv="khl"]')).toContainText('Tên hồ sơ nguồn');
  await expect(page.locator('form[data-tadv="khl"]')).not.toContainText('Ngày QĐ KHLCNT');
  await page.locator('[data-vsel="tf-khl-qc"]').click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Theo luật' }).click();
  await page.locator('form[data-tadv="khl"] button[type="submit"]').click();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(2); // 17/11: + KHLCNT-2026-0002 (Theo luật, Tập đoàn)
  await expect(page.locator('main .vtable tbody tr[data-code="KHLCNT-2026-0011"]')).toHaveCount(1);
  await page.locator('[data-tl="khl:reset"]').click();
  const src9 = await page.evaluate(() => Thau.srcInfo('DXMS', 'ĐXMS-2026-0077').title);
  await page.locator('[data-tf="khl:src"]').fill(src9);
  await page.locator('form[data-tadv="khl"] button[type="submit"]').click();
  await expect(page.locator('main .vtable tbody tr')).toHaveCount(1);
  await expect(page.locator('main .vtable tbody tr')).toContainText(src9);
  // Bấm vào dòng mở Chi tiết KHLCNT (bỏ cột Mã KHLCNT)
  await page.locator('main .vtable tbody tr[data-code="KHLCNT-2026-0009"] td').nth(1).click();
  await expect(page).toHaveURL(/#\/khlcnt\/KHLCNT-2026-0009$/);
  // Form: Quy chế mặc định MSTX, Người phụ trách mặc định người tạo; bỏ hai ô cũ
  await go(page, '#/khlcnt/create');
  await expect(page.locator('[data-vsel="kh-qc"]')).toContainText('Mua sắm thường xuyên');
  await expect(page.locator('[data-vsel="kh-level"]')).toContainText('Tổng Công ty');
  await expect(page.locator('[data-vsel="kh-owner"]')).toContainText('Nguyễn Văn Minh');
  await expect(page.locator('[data-vsel="kh-regular"]')).toHaveCount(0);
  // Chi tiết: Số gói thầu, Tổng bằng chữ; tab Tờ trình
  await go(page, '#/khlcnt/' + encodeURIComponent('KHLCNT-2026-0009'));
  await page.locator('.dx-tabs [data-ttab="goi"]').click();
  await expect(card(page, 'Danh sách gói thầu')).toContainText('21-2026-VHT-K2');
  await expect(page.locator('[data-kh-words]')).toHaveText('Hai trăm mười ba tỷ, sáu trăm triệu đồng');
  await page.locator('.dx-tabs [data-ttab="to-trinh"]').click();
  await expect(card(page, 'Thành viên Tổ thẩm định').locator('tbody tr')).toHaveCount(5);
  for (const t of ['Giải trình nội dung KHLCNT', 'Văn bản kèm theo', 'Chi tiết danh mục mua sắm thuộc gói thầu']) await expect(card(page, t)).toHaveCount(1); // #452 đảo #442–#451 // Kho comment 03/12 ChauNNM1 #436–#451: tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định; tab Gói thầu bỏ a)–e).
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('T24 B3 — Gói thầu theo form hệ thống cũ: trường định danh, tiền tệ + tỷ giá, nguồn n-n có Giá trị phân bổ, qua mạng', async ({ page }) => {
  await as(page, 'minh', '#/goi-thau/GT-2026-0032');
  const g = card(page, 'Thông tin chung gói thầu');
  for (const x of ['Số gói thầu', 'Ký hợp đồng', 'Không mật', 'Hỗn hợp', 'Đơn vị giám sát', 'Bên mời thầu', 'TGĐ Tập đoàn']) await expect(g).toContainText(x);
  const n = card(page, 'Nguồn gói thầu');
  await expect(n.locator('tbody tr')).toHaveCount(2);
  await expect(n.locator('tfoot')).toContainText('190,00');
  await page.locator('.dx-tabs [data-ttab="info"]').click(); // Review 30/11: Phương án LCNT gộp vào Thông tin chung
  await expect(card(page, 'Phương án lựa chọn nhà thầu')).toContainText('Qua mạng Viettel');
  await go(page, '#/goi-thau/GT-2026-0035');
  await expect(card(page, 'Giá gói thầu')).toContainText('USD');
  await expect(card(page, 'Giá gói thầu')).toContainText('25.400');
  await go(page, '#/goi-thau/GT-2026-0024');
  await expect(card(page, 'Thông tin chung gói thầu')).toContainText('Mật');
  await page.locator('.dx-tabs [data-ttab="info"]').click(); // Review 30/11: Phương án LCNT gộp vào Thông tin chung
  await expect(card(page, 'Phương án lựa chọn nhà thầu')).toContainText('Qua mạng đấu thầu quốc gia');
  await expect(card(page, 'Phương án lựa chọn nhà thầu')).toContainText('Áp dụng danh sách ngắn');
  await go(page, '#/goi-thau/GT-2026-0034');
  await expect(card(page, 'Tiến độ')).toContainText('11/2026'); // Review 30/11 hienvd #273: mm/yyyy
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

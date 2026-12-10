// Review 30/11 (kho comment prototype): KHLCNT hienvd #235, #236, #253–#255, #258, #265, #269–#278, #281–#287; Gói thầu ChauNNM1 #249, #256, #288–#292,
// hienvd #227–#232, #238; Hợp đồng Nhi #251, #252.
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tabs = (page) => page.locator('.dx-tabs [data-ttab]');

test('KHLCNT: Lưu nháp → Nháp, Sửa / Xoá ở danh sách; ĐXMS đã điều chỉnh không chọn được; trạng thái rút gọn', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'minh');
  await goto(page, '#/khlcnt/create');
  await expect(page.locator('main')).toContainText('Đơn vị lập KHLCNT');
  // #265: ĐXMS-2026-0141 đã có bản điều chỉnh 0142 được phê duyệt → không chọn được.
  await page.locator('[data-vsel="kh-src"]').click();
  await expect(page.locator('.vsel-panel [data-opt="ĐXMS-2026-0141"]')).toHaveClass(/dis/);
  await page.keyboard.press('Escape');
  // #282: Lưu nháp chỉ cần Tên.
  await page.locator('#kh-title').fill('KHLCNT nháp thử nghiệm');
  await page.locator('[data-kh-draft]').click();
  expect(await lastToast(page)).toContain('Lưu nháp kế hoạch lựa chọn nhà thầu thành công');
  await expect(page).toHaveURL(/#\/khlcnt$/);
  const r = page.locator('main .vtable tbody tr', { hasText: 'KHLCNT nháp thử nghiệm' });
  await expect(r).toContainText('Nháp');
  // #284: Sửa / Xoá ở dòng Nháp.
  await r.locator('[aria-label="Sửa"]').click();
  await expect(page.locator('.pg-title')).toHaveText('Chỉnh sửa kế hoạch lựa chọn nhà thầu');
  await page.locator('#kh-title').fill('KHLCNT nháp đã sửa');
  await page.locator('[data-kh-draft]').click();
  await goto(page, '#/khlcnt');
  const r2 = page.locator('main .vtable tbody tr', { hasText: 'KHLCNT nháp đã sửa' });
  await r2.locator('[data-kh-del]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(r2).toHaveCount(0);
  // #285 / #286 / #287: bộ lọc trạng thái 5 giá trị, không còn cột Giai đoạn / Người phụ trách.
  await expect(page.locator('main .vtable th', { hasText: 'Giai đoạn' })).toHaveCount(0);
  await expect(page.locator('main .vtable th', { hasText: 'Người phụ trách' })).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Chi tiết KHLCNT: Cập nhật, tab Gói thầu theo cột mới, Checklist chỉ KHLCNT, Tờ trình, Cam kết, QĐ', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'minh');
  await goto(page, '#/khlcnt/KHLCNT-2026-0016');
  await expect(page.locator('.pg-head [data-go="khlcnt/edit/KHLCNT-2026-0016"]')).toHaveText('Cập nhật'); // #235
  await expect(card(page, 'Kiểm soát giá trị')).toContainText('Tổng giá các gói thầu'); // #269
  await page.locator('.dx-tabs [data-ttab="goi"]').click();
  await expect(card(page, 'Cơ sở phân chia gói thầu')).toHaveCount(0); // #254
  await expect(card(page, 'Danh sách gói thầu').locator('thead th')).toHaveText(['STT', 'Thao tác', 'Số gói thầu', 'Tên gói thầu', 'Giá gói thầu (VNĐ)', 'Phương thức LCNT', 'Hình thức LCNT',
    'Nguồn vốn', 'Thời gian bắt đầu LCNT', 'Thời gian LCNT', 'Thời gian thực hiện HĐ theo KHLCNT', 'Trạng thái']); // #253, #272
  await expect(card(page, 'Danh sách gói thầu')).toContainText('01/2027'); // #273 Quý I/2027 → 01/2027
  // #255: Chỉnh sửa gói thầu khi KHLCNT chưa phê duyệt.
  await card(page, 'Danh sách gói thầu').locator('[data-pk-edit="GT-2026-0033"]').click();
  await page.locator('#pe-start').fill('13/2027');
  await page.locator('#pe-ok').click();
  await expect(page.locator('#pe-err')).toContainText('mm/yyyy');
  await page.locator('#pe-start').fill('05/2027');
  await page.locator('#pe-ok').click();
  expect(await lastToast(page)).toContain('Cập nhật gói thầu thành công');
  await expect(card(page, 'Danh sách gói thầu')).toContainText('05/2027');
  await page.locator('.dx-tabs [data-ttab="checklist"]').click();
  await expect(card(page, 'Checklist gói thầu')).toHaveCount(0); // #270
  await page.locator('.dx-tabs [data-ttab="to-trinh"]').click();
  await expect(page.locator('main section.vcard h3').first()).toHaveText('Danh sách thành viên tổ thẩm định'); // #452 đảo #442–#451 // Kho comment 03/12 ChauNNM1 #436–#451: tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định; tab Gói thầu bỏ a)–e).
  // KHLCNT đã phê duyệt: không sửa gói; QĐ có bản đã ký + xuất file; Cam kết có minh chứng.
  await goto(page, '#/khlcnt/KHLCNT-2026-0014');
  await page.locator('.dx-tabs [data-ttab="goi"]').click();
  await expect(page.locator('[data-pk-edit]')).toHaveCount(0);
  await page.locator('.dx-tabs [data-ttab="thanh-phan"]').click(); // kho comment 10/12 #625: bỏ tab Cam kết TTĐ
  await expect(card(page, 'Tổ thẩm định').locator('thead th', { hasText: 'Minh chứng cam kết' })).toHaveCount(1); // #277
  await expect(card(page, 'Tổ thẩm định')).toContainText('Xuất Word'); // #236
  await page.locator('.dx-tabs [data-ttab="quyet-dinh"]').click();
  await expect(card(page, 'Quyết định phê duyệt KHLCNT')).toContainText('Xem quyết định đã ký'); // #278
  await expect(card(page, 'Quyết định phê duyệt KHLCNT')).toContainText('Xuất PDF');
  expect(page.errors).toEqual([]);
});

test('Gói thầu: menu, dòng tổng, Tên KHLCNT, trạng thái rút gọn; bộ tab theo hình thức LCNT', async ({ page }) => {
  await fresh(page, '#/goi-thau');
  await expect(page.locator('.sb-nav .nav', { hasText: 'Nhà thầu & kiểm soát rủi ro' })).toHaveCount(0); // #288
  await expect(page.locator('main .vtable tfoot')).toContainText('Tổng giá trị'); // #249
  await expect(page.locator('main .vtable th', { hasText: 'Tên KHLCNT' })).toHaveCount(1); // #256
  await expect(page.locator('main .vtable th', { hasText: 'Mã KHLCNT' })).toHaveCount(0);
  const lbl = (code) => goto(page, '#/goi-thau/' + code).then(() => tabs(page).allInnerTexts());
  expect(await lbl('GT-2026-0029')).toEqual(['Thông tin chung', 'CheckList', 'TTr TL TCG', 'A-HSMT', 'HĐ mẫu', 'TTr A-HSMT', 'BCTD A-HSMT', 'QĐ A-HSMT', 'BCĐG', 'Cam kết TCG', 'Xử lý tình huống',
    'Thư mời TT', 'BB Thương thảo', 'TTr TĐ KQLCNT', 'QĐ KQ', 'TB KQ', 'Trao HĐ', 'TT Ký HĐ', 'BM khác']); // #227
  expect(await lbl('GT-2026-0031')).toEqual(['Thông tin chung', 'Checklist', 'TTr DSNT', 'HĐ mẫu', 'Thư mời TT', 'BB TT', 'BCKQ TT', 'Xử lý tình huống', 'QĐ KQLCNT', 'TB KQ', 'Trao HĐ', 'TT Ký HĐ', 'BM khác']); // #229
  expect(await lbl('GT-2026-0022')).toEqual(['Thông tin chung', 'Checklist', 'TTr DSNT', 'QĐ DSNT', 'Thư mời TT', 'BBBG Thư mời TT', 'BB TT', 'BCKQ TT', 'Xử lý tình huống', 'QĐ KQLCNT', 'TB KQLCNT', 'TT Ký HĐ', 'BM khác']); // #231
  expect(await lbl('GT-2026-0048')).toContain('Thư mời thầu'); // #232
  await goto(page, '#/goi-thau/GT-2026-0021');
  await expect(page.locator('.ginfo').nth(1)).toContainText('Hình thức LCNT'); // #228, #290; đồng nhất nhãn (BA 10/12)
  await page.locator('.dx-tabs [data-ttab="tp"]').click();
  await expect(page.locator('main')).toContainText('Xuất Word'); // #238
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Gói thầu: trường từng tab theo tệp Convert (chỉ định thầu, rút gọn, rộng rãi)', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  const t = (k) => page.locator(`.dx-tabs [data-ttab="${k}"]`).click();
  await goto(page, '#/goi-thau/GT-2026-0043'); // chỉ định thầu rút gọn, đã có KQLCNT
  await t('tp');
  await expect(card(page, 'Tờ trình xin phê duyệt danh sách nhà thầu')).toContainText('Yêu cầu năng lực tài chính');
  await expect(page.locator('main')).toContainText('Kết quả đánh giá năng lực, kinh nghiệm');
  await t('dg');
  await expect(card(page, 'Báo cáo kết quả thương thảo và đề xuất KQLCNT')).toContainText('Đặc thù của hợp đồng');
  await t('bbtt');
  await expect(page.locator('main')).toContainText('Nội dung thương thảo');
  await t('ck');
  await expect(card(page, 'Mốc văn bản')).toContainText('TTr phê duyệt danh sách nhà thầu');
  await goto(page, '#/goi-thau/GT-2026-0022'); // chỉ định thầu
  await t('bbbg');
  await expect(page.locator('main')).toContainText('Đại diện bên giao');
  await goto(page, '#/goi-thau/GT-2026-0021'); // rộng rãi, đã có hợp đồng
  await expect(card(page, 'Thông tin hợp đồng')).toContainText('HĐ-2026-0052');
  await t('ttky');
  await expect(card(page, 'Thông tin chuyển giao để ký hợp đồng')).toContainText('Ngày hết hiệu lực HSDT');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Hợp đồng: Nguồn hình thành Gói thầu / Tờ trình ĐXMS', async ({ page }) => {
  await fresh(page, '#/hop-dong/create');
  await expect(page.locator('main')).toContainText('Gói thầu');
  await expect(page.locator('main')).not.toContainText('(đã có KQLCNT)');
  await page.locator('[data-vsel="hd-srck"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['Gói thầu', 'Tờ trình']); // #251, #252; 01/12 #317
  expect(page.errors).toEqual([]);
});

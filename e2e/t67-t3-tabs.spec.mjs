// T67 T3 (D-118, yêu cầu BA): Chi tiết KHLCNT giữ 8 tab như hệ thống cũ (HT-THAU-IMG 7210, HT-THAU-XLS 1.3.2.1–1.3.2.9);
// dữ liệu các tab được điền trong quá trình chạy MS18 — bước chưa tới thì tab ghi bước sẽ cập nhật.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|ngoài BPMN/;
const TABS = ['Thông tin chung', 'Căn cứ & Hạng mục', 'Tài liệu & Văn bản', 'Thành phần tham gia', 'Checklist', 'Gói thầu/ Công việc thuộc KHLCNT', 'TTr KHLCNT', 'TĐ KHLCNT', 'QĐ KHLCNT', 'Phiếu trình GQCV', 'Tiến trình'];
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const card = (page, title) => page.locator('main section.vcard', { has: page.locator('h3', { hasText: title }) });
const tab = (page, key) => page.locator(`.dx-tabs [data-ttab="${key}"]`).click();
async function openTask(page, who, n) {
  await as(page, who);
  const id = await page.evaluate(([w, k]) => (Flow.caseTokens(w).find((t) => String(t.task) === String(k)) || {}).id, [who, n]);
  expect(id, `việc bước ${n} của ${who}`).toBeTruthy();
  await goto(page, '#/task/' + id);
  await expect(page.locator('.task-acts [data-act]').first()).toBeVisible();
}
const act = (page, label) => page.locator('.task-acts [data-act]', { hasText: label }).click();
const ok = (page) => page.locator('.vmodal #ok').click();
const done = (page) => expect(page).toHaveURL(/#\/viec-cua-toi$/);
const detail = (page, code) => goto(page, '#/khlcnt/' + encodeURIComponent(code));

test('Tập đoàn: các tab điền dần theo bước — Checklist, TĐ, Cam kết, Phiếu trình, QĐ', async ({ page }) => {
  const KH = 'KHLCNT-2026-0016';
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'binh');
  await detail(page, KH);
  await expect(page.locator('.dx-tabs .tab')).toHaveText(TABS);
  await page.locator(`[data-kh-sample="${KH}"]`).click();
  await expect(page).toHaveURL(/#\/task\/HSKH-2026-0016:k/);
  // Đang ở bước 12: Tờ trình, Tổ thẩm định, cam kết đã có; thẩm định, Phiếu trình, QĐ chưa có.
  await detail(page, KH);
  await tab(page, 'checklist');
  const cl = card(page, 'Checklist kế hoạch lựa chọn nhà thầu');
  await expect(cl.locator('tbody tr').nth(0)).toContainText('/TTr-MS-ĐT');
  await expect(cl.locator('tbody tr').nth(1)).not.toContainText('/BC-TTĐ');
  await tab(page, 'to-trinh');
  await expect(card(page, 'Thành viên Tổ thẩm định').locator('tbody tr')).toHaveCount(3);
  await expect(card(page, 'Giải trình nội dung KHLCNT')).toHaveCount(1); // #452 đảo #442–#451 // Kho comment 03/12 ChauNNM1 #436–#451: tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định; tab Gói thầu bỏ a)–e).
  await tab(page, 'tham-dinh');
  await expect(page.locator('main')).toContainText('được cập nhật ở bước 12. Thẩm định KHLCNT');
  await tab(page, 'thanh-phan'); // kho comment 10/12 #625: bảng cam kết nằm ở card Tổ thẩm định, bỏ tab Cam kết TTĐ
  await expect(card(page, 'Tổ thẩm định').locator('tbody tr', { hasText: 'Đã cam kết' })).toHaveCount(3);
  await tab(page, 'phieu-trinh');
  await expect(page.locator('main')).toContainText('được cập nhật ở bước 13. Ghi nhận ý kiến Ban ĐTXD');
  await tab(page, 'quyet-dinh');
  await expect(page.locator('main')).toContainText('được cập nhật ở bước 15');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  // Bước 12 thẩm định → tab TĐ có Bảng số 2 và lần thẩm định.
  await openTask(page, 'binh', 12);
  await page.evaluate(() => Flow.setUi('khBaoLuu', 'Thành viên phụ trách tài chính bảo lưu ý kiến về cơ sở giá gói 02.'));
  await act(page, 'Kết quả thẩm định'); await ok(page); await done(page);
  await detail(page, KH);
  await tab(page, 'tham-dinh');
  await expect(card(page, 'Báo cáo thẩm định KHLCNT').locator('tbody tr')).toHaveCount(7);
  await expect(card(page, 'Các lần thẩm định').locator('tbody tr')).toHaveCount(1);
  // PROTO-THAU-KHLCNT 03/12: ý kiến theo BM02 Tập đoàn. Người dùng 03/12: tab Tiến trình cùng khuôn Chi tiết ĐXMS (Quy trình vht-steps + Lịch sử xử lý timeline).
  const yk = card(page, 'Nhận xét và kiến nghị');
  await expect(yk).toContainText('Kết quả tổng thể');
  await expect(yk).toContainText('bảo lưu ý kiến về cơ sở giá gói 02');
  await tab(page, 'tien-trinh');
  await expect(page.locator('main .dmain .vsteps-c.active')).toHaveCount(1);
  await expect(page.locator('main .dmain .vsteps-l.active')).toHaveText('Ghi nhận ý kiến Ban ĐTXD');
  expect(await page.locator('main .drail ul.vtl li').count()).toBeGreaterThan(3);
  await expect(card(page, 'Dữ liệu điều khiển chuyển bước')).toHaveCount(0);
  await tab(page, 'checklist');
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu').locator('tbody tr').nth(1)).toContainText('/BC-TTĐ');
  // Bước 13 ghi nhận Phiếu nhận xét → tab Phiếu trình và dòng Checklist "Nhận xét của Ban Đầu tư XD".
  await openTask(page, 'thau', 13);
  await page.evaluate(() => Flow.setUi('khPnxFile', true));
  await act(page, 'Ghi nhận ý kiến');
  await page.locator('[data-ef="khPnxSo"]').fill('512/PNX-ĐTXD');
  await page.locator('[data-ef="khPnxNgay"]').fill('20/10/2026');
  await ok(page); await done(page);
  await detail(page, KH);
  await tab(page, 'phieu-trinh');
  await expect(card(page, 'Phiếu nhận xét của Ban Đầu tư')  /* #453 */).toContainText('512/PNX-ĐTXD');
  await expect(card(page, 'Ý kiến Ban ĐTXD và giải trình của VHT').locator('tbody tr')).toHaveCount(2);
  await tab(page, 'checklist');
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu').locator('tbody tr').nth(4)).toContainText('512/PNX-ĐTXD');
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('VHT: Phiếu trình GQCV không áp dụng; tab Gói thầu có ngay khi khởi tạo (#626); sau ký có số QĐ ở tab QĐ', async ({ page }) => {
  const KH = 'KHLCNT-2026-0017';
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'thau');
  await detail(page, KH);
  await page.locator(`[data-kh-start="${KH}"]`).click();
  await page.locator('#kh-start-ok').click();
  await expect(page).toHaveURL(/#\/task\/HSKH-2026-0017:k/);
  await detail(page, KH);
  await tab(page, 'goi');
  await expect(card(page, 'Danh sách gói thầu').locator('tbody tr').first()).toBeVisible(); // kho comment 10/12 #626: bước 3 ghi nhận lúc khởi tạo
  await tab(page, 'phieu-trinh');
  await expect(page.locator('main')).toContainText('Không áp dụng với cấp phê duyệt Tổng Công ty');
  await tab(page, 'checklist');
  await expect(card(page, 'Checklist kế hoạch lựa chọn nhà thầu').locator('tbody tr', { hasText: 'Không áp dụng' })).toHaveCount(2);
  // Tua tới bước 21 (đã ký VOffice) bằng nhánh chính.
  await page.evaluate(() => { Flow.startKh('KHLCNT-2026-0017', { level: 'TCT', name: 'KHLCNT thuê hạ tầng', target: 21 }); });
  await detail(page, KH);
  await tab(page, 'quyet-dinh');
  await expect(card(page, 'Quyết định phê duyệt KHLCNT')).toContainText('/QĐ-VHT');
  await expect(card(page, 'Quyết định phê duyệt KHLCNT')).toContainText('VOffice');
  await expect(card(page, 'Lịch sử trình ký').locator('tbody tr')).toHaveCount(2);
  await tab(page, 'tham-dinh');
  await expect(card(page, 'Báo cáo kiểm tra KHLCNT').locator('tbody tr')).toHaveCount(16);
  expect(page.errors).toEqual([]);
});

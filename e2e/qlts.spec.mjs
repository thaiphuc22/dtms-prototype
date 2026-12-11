// @ts-check
// Phân hệ Quản lý tài sản (T102, BBLV QLTS 01/12/2026): mượn trả, lấy hàng trước, nợ hàng NXK, báo cáo công nợ.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|DTMS_CN|task 0|Prototype|minh hoạ|GIẢ LẬP/;
// Review 07/12: Nợ hàng theo phiếu NXK làm lại theo Blueprint (qlts/no-hang, #549), thêm Theo dõi hàng ký gửi kho (qlts/ky-gui, #553), bỏ Hàng hoá / Đơn vị tính (#546).
const ROUTES = ['qlts/muon-tra', 'qlts/lay-truoc', 'qlts/no-hang', 'qlts/ky-gui', 'qlts/hang-hoa', 'qlts/kho', 'qlts/ton-kho', 'qlts/bao-cao/muon-tra', 'qlts/bao-cao/muon-tra/tat-ca', 'qlts/bao-cao/lay-truoc', 'qlts/bao-cao/no-hang'];
const DETAIL_LISTS = ['qlts/muon-tra', 'qlts/lay-truoc', 'qlts/no-hang', 'qlts/ky-gui', 'qlts/kho'];
const ROW_LINK = 'main .vtable tbody tr a.link[data-go^="qlts/"]';

const go = (page, h) => page.evaluate((x) => { location.hash = '#/' + x; }, h);
const as = (page, id) => page.evaluate((p) => Flow.setPersona(p), id);
const pick = async (page, id, text) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: text }).first().click();
};
const line = (page, n, f) => page.locator(`[data-ql="${n}:${f}"]`);
const save = (page) => page.locator('form[data-qlts-form] button[type="submit"]').last().click(); // LT / KG: Lưu nháp · Xuất · Gửi duyệt — nút chính ở cuối
const info = (page) => page.locator('main .ginfo').first();
// T125 K2 (khách 10/12): mượn trả, lấy hàng trước, ký gửi phải tải bản đã ký trước khi Gửi duyệt — thêm tệp ở Hồ sơ đính kèm rồi bấm Gửi duyệt.
const sendSigned = async (page) => { await page.locator('[data-qlts-fadd]').click(); await save(page); };
const toastTxt = (page) => page.locator('.vtoast, .toast').last();
// Review 07/12 #551–#553: TTMS (Phạm Thị Lan) duyệt phiếu Chờ duyệt ngay trên màn chi tiết.
const approve = async (page) => {
  await as(page, 'lan');
  await page.locator('[data-qlts-ap^="DUYET:"]').click();
  await page.locator('.vmodal [data-qlts-apok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đã duyệt');
};

test('Vào phân hệ từ Danh sách Phân hệ; sidebar riêng; mọi danh sách, báo cáo và chi tiết hiện không lỗi, không chữ BA', async ({ page }) => {
  await fresh(page, '#/phan-he');
  await page.locator('[data-ss="project-goods"]').click();
  await expect(page).toHaveURL(/#\/qlts/);
  await expect(page.locator('.sb-head .t')).toHaveText('Quản lý tài sản');
  await as(page, 'thukho');
  for (const r of ROUTES) {
    await go(page, r);
    await expect(page.locator('main')).not.toBeEmpty();
    expect(await page.locator('main').innerText(), r).not.toMatch(BA);
  }
  for (const r of DETAIL_LISTS) {
    await go(page, r);
    const n = await page.locator(ROW_LINK).count();
    expect(n, r).toBeGreaterThan(0);
    for (let i = 0; i < n; i += 1) {
      await go(page, r);
      await page.locator(ROW_LINK).nth(i).click();
      await expect(page.locator('main .ginfo').first(), `${r} #${i}`).toBeVisible();
      expect(await page.locator('main').innerText()).not.toMatch(BA);
    }
  }
  expect(page.errors).toEqual([]);
});

test('Mượn trả: thiếu trường báo lỗi; lập phiếu → Thủ kho giao đủ → trả thực + xuất kho → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await page.locator('main [data-go="qlts/muon-tra/create"]').click();
  await save(page);
  // Review 03/12 #394: Mục đích mượn → Loại mượn
  await expect(page.locator('main')).toContainText('Bạn cần chọn Loại mượn.');
  await expect(page.locator('main')).toContainText('Có dòng hàng hoá thiếu thông tin bắt buộc');
  await pick(page, 'qf-purpose', 'Mượn');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await line(page, 0, 'name').fill('Máy phân tích phổ cầm tay');
  await line(page, 0, 'uom').fill('Cái');
  await line(page, 0, 'qty').fill('2');
  await pick(page, 'ql-0-kho', 'Kho thiết bị đo kiểm');
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'name').fill('Cáp RF 2m');
  await line(page, 1, 'uom').fill('Sợi');
  await line(page, 1, 'qty').fill('4');
  await pick(page, 'ql-1-kho', 'Kho thiết bị đo kiểm');
  // T125 K2 + review 10/12 #634, #635: form chỉ Lưu nháp · Gửi duyệt (xuất biên bản mượn ở màn chi tiết sau khi lưu); chưa tải biên bản mượn đã ký thì không gửi duyệt được
  for (const t of ['Lưu nháp', 'Gửi duyệt']) await expect(page.locator('form[data-qlts-form] button[type="submit"]', { hasText: t })).toHaveCount(1);
  await expect(page.locator('form[data-qlts-form] button[type="submit"]')).toHaveCount(2);
  await save(page);
  await expect(page).toHaveURL(/muon-tra\/create$/);
  await expect(toastTxt(page)).toContainText('biên bản mượn đã ký');
  await sendSigned(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  // Chưa duyệt thì Thủ kho chưa giao được
  await expect(info(page)).toContainText('Chờ duyệt');
  await as(page, 'thukho');
  await expect(page.locator('[data-qlts-giao]')).toHaveCount(0);
  await approve(page);
  // Review 02/12 #333, #332 (+ 10/12 #635 đổi tên): Xuất biên bản mượn ở hàng nút chính; Xuất Excel danh mục hàng hoá
  await expect(page.locator('main [data-qlts-exp]', { hasText: 'Xuất biên bản mượn' })).toBeVisible();
  await expect(page.locator('main .vcard [data-qlts-exp]', { hasText: 'Xuất Excel' })).toBeVisible();
  await as(page, 'thukho');
  // #357: lần giao đính kèm được tệp
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-att-pick]').click();
  await expect(page.locator('.vmodal')).toContainText('Bien-ban-giao-hang-MT-000017-1.pdf');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-bbx]').uncheck(); // không xuất biên bản lần này (#492: có tick mới mở biên bản)
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đang giao');
  await expect(info(page)).toContainText('2/2 dòng giao đủ');
  // Dòng 1 trả thực (thử vượt số còn nợ), dòng 2 xuất kho có mã phiếu
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  await page.locator('.vmodal [data-qlts-on="2"]').uncheck();
  await page.locator('.vmodal [data-qlts-q="1"]').fill('3');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('Không vượt 2');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('2');
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('1/2 dòng trả đủ');
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  // #425: Loại trả theo từng dòng — Lập phiếu xuất kèm mã phiếu
  await pick(page, 'qlts-rk-2', 'Lập phiếu xuất');
  await page.locator('.vmodal [data-qlts-rpxk="2"]').fill('PXK-2026-1301');
  await page.locator('.vmodal [data-qlts-att-pick]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Tự động đóng');
  await expect(page.locator('[data-qlts-cancel]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Lịch sử giao trả' }).click();
  await expect(page.locator('main')).toContainText('PXK-2026-1301');
  await expect(page.locator('main')).toContainText('Bien-ban-nhan-hang-MT-000017-1.pdf');
  expect(page.errors).toEqual([]);
});

test('T125 K1, K3 (khách 10/12): không có đóng thủ công ở mượn trả, lấy hàng trước, nợ NXK, ký gửi; Hủy phiếu khi phiếu ở tab Mở (bắt buộc lý do) → tab Đóng, Đã hủy', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000007');
  await as(page, 'thukho');
  await expect(page.locator('main .hd-alert.error')).toContainText('quá hạn trả');
  // Phiếu đã giao: không có Đóng phiếu, không có Hủy phiếu
  await page.locator('[data-qlts-more]').click();
  await expect(page.locator('main .more-pop')).not.toContainText('Đóng phiếu');
  await expect(page.locator('[data-qlts-cancel]')).toHaveCount(0);
  for (const [r, code] of await page.evaluate(() => [['lay-truoc', Qlts.db().lt.find((x) => !x.closed && x.appr.st === 'OK' && x.log.length).code],
    ['no-hang', Qlts.db().nh.find((x) => Qlts.nhStKey(x) !== 'DONG').code], ['ky-gui', Qlts.db().kg.find((x) => x.tx.length && Qlts.kgStKey(x) !== 'TRA').code]])) {
    await go(page, `qlts/${r}/${code}`);
    await page.locator('[data-qlts-more]').click();
    await expect(page.locator('main .more-pop'), code).not.toContainText(/Đóng phiếu|Đóng giao dịch/);
    await expect(page.locator('[data-qlts-cancel]'), code).toHaveCount(0);
  }
  // Hủy phiếu mượn Chờ duyệt (MT-000014): bắt buộc lý do → Đã hủy, tab Đóng, không sửa / gửi / duyệt được
  await go(page, 'qlts/muon-tra/MT-000014');
  await page.locator('[data-qlts-more]').click();
  await page.locator('[data-qlts-cancel="mt:MT-000014"]').click();
  await page.locator('.vmodal [data-qlts-cxok]').click();
  await expect(page.locator('.vmodal [data-qlts-cxe]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-cxn]').fill('Đơn vị không còn nhu cầu mượn');
  await page.locator('.vmodal [data-qlts-cxok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đã hủy');
  await expect(info(page)).toContainText('Đơn vị không còn nhu cầu mượn');
  await as(page, 'lan');
  await expect(page.locator('[data-qlts-ap], [data-qlts-send], [data-qlts-giao]')).toHaveCount(0);
  await go(page, 'qlts/muon-tra');
  await page.locator('[data-qlts-mttab="DONG"]').click();
  await expect(page.locator('main .vtable tbody tr', { hasText: 'MT-000014' })).toContainText('Hủy phiếu');
  // Lấy hàng trước Chờ duyệt cũng hủy được; phiếu đã hủy không vào công nợ lấy hàng trước
  const lt = await page.evaluate(() => Qlts.db().lt.find((x) => x.appr && x.appr.st === 'CHO').code);
  await as(page, 'thukho');
  await go(page, 'qlts/lay-truoc/' + lt);
  await page.locator('[data-qlts-more]').click();
  await page.locator(`[data-qlts-cancel="lt:${lt}"]`).click();
  await page.locator('.vmodal [data-qlts-cxn]').fill('Đã mua kịp, không cần lấy trước');
  await page.locator('.vmodal [data-qlts-cxok]').click();
  await expect(info(page)).toContainText('Đã hủy');
  expect(await page.evaluate((c) => Qlts.ltStKey(Qlts.db().lt.find((x) => x.code === c)), lt)).toBe('DONG');
  expect(page.errors).toEqual([]);
});

test('Lấy hàng trước (review 08/12): Đề tài / ĐXMS / Hợp đồng chọn hoặc nhập tay, Đối tác (#558–#562); Lưu nháp → Gửi duyệt (#563–#565); giao trước không trừ tồn, tiến độ tuần tự + số lượng nhập / xuất từng lần (#569, #570, P-QLTS-18) → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/create');
  // Review 02/12 #360: Đề tài / dự án → ĐXMS → Hợp đồng; #558, #560, #561: ô chọn hoặc nhập tay; #562: bỏ Nhận từ đơn hàng nào
  const order = await page.locator('form[data-qlts-form] [data-qf]').evaluateAll((els) => els.map((e) => e.getAttribute('data-qf')));
  expect(order.filter((x) => ['project', 'dxms', 'hd', 'partner'].includes(x))).toEqual(['project', 'dxms', 'hd', 'partner']);
  for (const f of ['project', 'dxms', 'hd', 'partner']) await expect(page.locator(`[data-qf="${f}"]`)).toHaveAttribute('list', /qlts-/);
  await expect(page.locator('[data-qf="order"], [data-qf="projectOther"], [data-vsel="qf-reason"]')).toHaveCount(0);
  await expect(page.locator('form[data-qlts-form]')).not.toContainText('Nhận từ đơn hàng');
  // #535–#537 + P-QLTS-18 + 10/12 #639: cột Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial, Mã Sloc, Đối tác giao, Ngày giao hàng dự kiến
  for (const t of ['Part number / Ký mã hiệu NSX', 'Hãng sản xuất và xuất xứ', 'Số serial', 'Kho nhập (Mã Sloc)', 'Đối tác giao', 'Ngày giao hàng dự kiến']) await expect(page.locator('form[data-qlts-form] .vtable thead').first()).toContainText(t);
  // #563: Huỷ · Lưu nháp · Xuất biên bản · Gửi duyệt
  for (const t of ['Lưu nháp', 'Xuất biên bản', 'Gửi duyệt']) await expect(page.locator('form[data-qlts-form] button[type="submit"]', { hasText: t })).toHaveCount(1);
  await pick(page, 'qf-unit', 'Trung tâm Vô tuyến');
  await page.locator('[data-qf="project"]').fill('CS-2026-11');
  await page.locator('[data-qf="partner"]').fill('Công ty CP Điện tử Hưng Phát');
  await page.locator('[data-qf="purpose"]').fill('Lắp đặt thử nghiệm trạm gNodeB tại phòng lab');
  await line(page, 0, 'mcode').fill('CCDC-HAN-014');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'name')).toHaveValue('Trạm hàn khò Quick 861DW'); // chọn mã hàng tự điền tên, đơn vị tính
  await line(page, 0, 'mfr').fill('MeanWell RSP-1000-48');
  await line(page, 0, 'qty').fill('3');
  await pick(page, 'ql-0-kho', 'Kho tổng VHT');
  await line(page, 0, 'eta').fill('35/12/2026');
  await page.locator('form[data-qlts-form] [data-qlts-mode="draft"]').click();
  await expect(page).toHaveURL(/create$/);
  await line(page, 0, 'eta').fill('20/12/2026');
  await page.locator('form[data-qlts-form] [data-qlts-mode="draft"]').click();
  await expect(page).toHaveURL(/#\/qlts\/lay-truoc\/LT-000011$/);
  await expect(info(page)).toContainText('Dự thảo');
  await expect(info(page)).toContainText('CS-2026-11');
  await expect(info(page)).toContainText('Công ty CP Điện tử Hưng Phát');
  const row = page.locator('main .vcard:has(h3:text-is("Danh mục hàng hoá")) .vtable tbody tr').first();
  for (const t of ['MeanWell RSP-1000-48', '20/12/2026', 'Công ty CP Điện tử Hưng Phát', '1100-HL01']) await expect(row).toContainText(t); // dòng trống Đối tác giao lấy theo Đối tác phiếu
  await expect(page.locator('main [data-qlts-exp]', { hasText: 'Xuất biên bản' })).toBeVisible();
  // T125 K2: chưa có biên bản đã ký thì Gửi duyệt bị chặn; tải bản ký (Thao tác khác → Tải hồ sơ lên) rồi gửi
  await page.locator('[data-qlts-send]').click();
  await expect(toastTxt(page)).toContainText('biên bản đề xuất lấy hàng trước đã ký');
  await expect(info(page)).toContainText('Dự thảo');
  await page.locator('[data-qlts-more]').click();
  await page.locator('[data-qlts-up="lt:LT-000011"]').click();
  await page.locator('.vmodal [data-qlts-up-pick]').click();
  await page.locator('.vmodal [data-qlts-up-ok]').click();
  await page.locator('[data-qlts-send]').click();
  await expect(info(page)).toContainText('Chờ duyệt');
  await as(page, 'thukho');
  await expect(page.locator('[data-qlts-prog]')).toHaveCount(0);
  await approve(page);
  await as(page, 'thukho');
  const st = () => page.evaluate(() => { const r = Qlts.stockRows().find((z) => z.kho === 'Kho tổng VHT — Hòa Lạc' && z.mcode === 'CCDC-HAN-014') || {};
    return [r.book || 0, r.ltIn || 0, r.ltOut || 0, r.atKho || 0]; });
  // Giao trước cho đơn vị (chưa nhập kho): không trừ tồn — theo dõi ở Giao trước chờ nhập kho (#577, P-QLTS-18); #571 Người nhận cuối; #568 biên bản theo lần giao
  await page.locator('[data-qlts-ltgx]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-rt="1"]').fill('Tổ lắp đặt trạm gNodeB');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  expect(await st()).toEqual([0, 3, 0, 0]);
  const gx = page.locator('main .vcard:has(h3:text-is("Lịch sử giao hàng"))');
  await expect(gx).toContainText('LT-000011-G01');
  await expect(gx).toContainText('Tổ lắp đặt trạm gNodeB');
  await gx.locator('[data-qlts-gxrecv]').first().click();
  await page.locator('.vmodal [data-qlts-fin]').fill('Phòng lab vô tuyến');
  await page.locator('.vmodal [data-qlts-finok]').click();
  await expect(gx).toContainText('Phòng lab vô tuyến');
  await page.getByText('Hồ sơ', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Bien-ban-giao-hang-LT-000011-G01.docx');
  // #569: tuần tự — KCS trước nhập kho bị chặn; nhập kho cần Mã ĐXMS
  await page.locator('[data-qlts-prog]').first().click();
  await page.locator('.vmodal [data-qlts-pgd="kcsAt"]').fill('01/12/2026');
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-pg-err]')).toContainText('chưa nhập kho');
  await page.locator('.vmodal [data-qlts-pgd="inAt"]').fill('30/11/2026');
  await page.locator('.vmodal [data-qlts-pnk="1"]').fill('2');
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-pg-err]')).toContainText('chưa có Mã ĐXMS');
  await page.locator('.vmodal [data-qlts-pg-dx]').fill('ĐXMS-2026-0119');
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đang xử lý');
  // #570: nhập kho 2 / 3 → tồn sổ sách 2, đã giao nên chờ xuất kho 2, chờ nhập kho còn 1; tồn thực tế không âm
  expect(await st()).toEqual([2, 1, 2, 0]);
  await page.getByText('Danh mục hàng hoá', { exact: true }).click();
  await expect(row).toContainText('Đã nhập kho');
  // Xuất kho vượt số đã nhập bị chặn
  await page.locator('[data-qlts-prog]').first().click();
  await page.locator('.vmodal [data-qlts-pgd="outAt"]').fill('02/12/2026');
  await page.locator('.vmodal [data-qlts-pxk="1"]').fill('3');
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-pg-err]')).toContainText('vượt số đã nhập kho chưa xuất (2)');
  await page.locator('.vmodal [data-qlts-pgd="inAt"]').fill('01/12/2026');
  await page.locator('.vmodal [data-qlts-pnk="1"]').fill('1');
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đóng');
  expect(await st()).toEqual([0, 0, 0, 0]);
  for (const d of ['30/11/2026', '01/12/2026', '02/12/2026']) await expect(row).toContainText(d);
  // Thẻ kho: nhập / xuất kho hàng lấy trước theo từng lần
  await go(page, 'qlts/ton-kho/' + encodeURIComponent('Kho tổng VHT — Hòa Lạc|CCDC-HAN-014'));
  const card = page.locator('main .vcard:has(h3:text-is("Phát sinh")) .vtable tbody');
  await expect(card.locator('tr', { hasText: 'Nhập kho hàng lấy trước' })).toHaveCount(2);
  await expect(card.locator('tr', { hasText: 'Xuất kho hàng lấy trước' })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('Lấy hàng trước: giao hàng không vượt SL yêu cầu (#544) → Bổ sung phụ lục (#545) rồi giao thêm; TTMS từ chối phải có lý do, người lập sửa và gửi lại', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/LT-000006');
  await as(page, 'thukho');
  const max = await page.evaluate(() => { const x = Qlts.db().lt.find((y) => y.code === 'LT-000006'); const l = Qlts.ltLines(x)[0]; return { id: l.id, left: l.left }; });
  await page.locator('[data-qlts-ltgx]').click();
  await pick(page, 'qlts-dlg-unit', 'Trung tâm Vô tuyến');
  await page.locator('.vmodal [data-qlts-on="2"]').uncheck();
  await page.locator(`.vmodal [data-qlts-q="${max.id}"]`).fill(String(max.left + 1));
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator(`.vmodal [data-qlts-qe="${max.id}"]`)).toContainText('Bổ sung phụ lục');
  await page.locator('.vmodal [data-close]').first().click();
  // Phụ lục bổ sung 1 → giao được thêm 1
  await page.locator('[data-qlts-annex]').click();
  await page.locator('.vmodal [data-qlts-an-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-an-err]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-an-r]').fill('Đơn vị cần thêm một bộ dự phòng');
  await page.locator(`.vmodal [data-qlts-an-q="${max.id}"]`).fill('1');
  await page.locator('.vmodal [data-qlts-an-pick]').click();
  await page.locator('.vmodal [data-qlts-an-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await page.getByText('Phụ lục', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Đơn vị cần thêm một bộ dự phòng');
  await page.locator('[data-qlts-ltgx]').click();
  await pick(page, 'qlts-dlg-unit', 'Trung tâm Vô tuyến');
  await page.locator('.vmodal [data-qlts-on="2"]').uncheck();
  await page.locator(`.vmodal [data-qlts-q="${max.id}"]`).fill(String(max.left + 1));
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('main .vcard:has(h3:text-is("Lịch sử giao hàng"))')).toContainText('Trung tâm Vô tuyến');
  // Từ chối: LT-000010 Chờ duyệt (Phan Thị Ngọc lập)
  await go(page, 'qlts/lay-truoc/LT-000010');
  await as(page, 'lan');
  await page.locator('[data-qlts-ap^="TC:"]').click();
  await page.locator('.vmodal [data-qlts-apok]').click();
  await expect(page.locator('.vmodal [data-qlts-ape]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-apn]').fill('Bổ sung đối tác giao và ngày giao dự kiến');
  await page.locator('.vmodal [data-qlts-apok]').click();
  await expect(info(page)).toContainText('Từ chối');
  await page.getByText('Lịch sử phê duyệt', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Bổ sung đối tác giao và ngày giao dự kiến');
  await as(page, 'ngoc');
  await go(page, 'qlts/lay-truoc/LT-000010/edit'); // D-183: không có Việc của tôi, người lập mở lại phiếu từ danh sách
  await expect(page).toHaveURL(/LT-000010\/edit$/);
  await expect(page.locator('form[data-qlts-form] button[type="submit"]').last()).toHaveText('Gửi duyệt'); // #563–#565
  await sendSigned(page); // T125 K2: gửi lại cũng cần biên bản đã ký
  await expect(info(page)).toContainText('Chờ duyệt');
  expect(page.errors).toEqual([]);
});

test('Nợ hàng theo phiếu NXK (Blueprint F03, #549; review 08/12 #572–#574, #581–#586): trùng phiếu bị chặn, dòng không nợ bị bỏ; chỉ giao bổ sung → Đóng; nợ xuất kho trừ tồn, chặn vượt tồn; biên bản theo lần giao', async ({ page }) => {
  await fresh(page, '#/qlts/no-hang');
  await as(page, 'thukho');
  await expect(page.locator('.sb-nav')).toContainText('Nợ hàng theo phiếu NXK');
  // #556: 3 tab Mở / Đang giao / Đóng, mở sẵn Mở; Xuất danh sách hàng hóa
  await expect(page.locator('[data-qlts-gtabs] .tab.on')).toContainText('Mở');
  await expect(page.locator('main [data-qlts-exp]', { hasText: 'Xuất danh sách hàng hóa' })).toBeVisible();
  await page.locator('main [data-go="qlts/no-hang/create"]').click();
  await save(page);
  for (const t of ['Bạn cần nhập Mã phiếu NXK.', 'Bạn cần chọn Loại nợ.', 'Bạn cần nhập Nội dung phiếu.']) await expect(page.locator('main')).toContainText(t);
  await expect(page.locator('form[data-qlts-form] .vtable thead').first()).toContainText('Số lượng theo phiếu'); // #572
  await page.locator('[data-qf="slip"]').fill('PXK-2026-1098');
  await pick(page, 'qf-kind', 'Nợ hàng xuất kho');
  await page.locator('[data-qf="content"]').fill('Xuất cáp RF cho Trung tâm Mạng lõi; kho thiếu, giao sau.');
  await line(page, 0, 'mcode').fill('PK-RF-0107');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'name')).toHaveValue('Cáp RF N-N 2 m');
  await line(page, 0, 'req').fill('20');
  await line(page, 0, 'given0').fill('12');
  await pick(page, 'ql-0-from', 'Kho tổng VHT — Hòa Lạc'); // T125 K7: nợ xuất kho — Đơn vị giao là kho
  await line(page, 0, 'to').fill('Trung tâm Mạng lõi');
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'name').fill('Đầu nối RF N-female');
  await line(page, 1, 'uom').fill('Cái');
  await line(page, 1, 'req').fill('5');
  await line(page, 1, 'given0').fill('5');
  await pick(page, 'ql-1-from', 'Kho tổng VHT — Hòa Lạc'); // T125 K7: nợ xuất kho — Đơn vị giao là kho
  await line(page, 1, 'to').fill('Trung tâm Mạng lõi');
  await save(page);
  await expect(page.locator('main')).toContainText('Phiếu PXK-2026-1098 đã có giao dịch nợ hàng');
  await page.locator('[data-qf="slip"]').fill('PXK-2026-1350');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/no-hang\/NH-000005$/);
  await expect(info(page)).toContainText('Mở');
  const rows = page.locator('main .vcard:has(h3:text-is("Danh mục hàng nợ")) .vtable tbody tr');
  await expect(rows).toHaveCount(1); // dòng giao đủ ban đầu không phát sinh nợ
  await expect(rows.first()).toContainText('8');
  const book = () => page.evaluate(() => (Qlts.stockRows().find((z) => z.kho === 'Kho tổng VHT — Hòa Lạc' && z.mcode === 'PK-RF-0107') || {}).book);
  const b0 = await book();
  // #574: chỉ có giao — không còn nhãn giao / trả
  await expect(page.locator('[data-qlts-nhgt]')).toHaveText('Cập nhật giao hàng');
  await page.locator('[data-qlts-nhgt]').click();
  await expect(page.locator('.vmodal')).not.toContainText('trả');
  await page.locator('.vmodal [data-qlts-pf="giver"]').fill('Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('9');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('8');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('3');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đang giao');
  expect(await book()).toBe(b0 - 3); // P-QLTS-18: lần giao từ kho trừ tồn (Xuất kho hàng nợ)
  // P-QLTS-18: nợ xuất kho không giao vượt tồn tại kho → tồn không âm
  await page.evaluate(() => { Qlts.db().ton0.find((t) => t.kho === 'Kho tổng VHT — Hòa Lạc' && t.mcode === 'PK-RF-0107').qty -= 27; });
  await page.locator('[data-qlts-nhgt]').click();
  await page.locator('.vmodal [data-qlts-pf="giver"]').fill('Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('5');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('Vượt tồn tại kho (còn 0)');
  await page.locator('.vmodal [data-close]').first().click();
  await page.evaluate(() => { Qlts.db().ton0.find((t) => t.kho === 'Kho tổng VHT — Hòa Lạc' && t.mcode === 'PK-RF-0107').qty += 27; });
  await page.locator('[data-qlts-nhgt]').click();
  await page.locator('.vmodal [data-qlts-pf="giver"]').fill('Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đóng');
  await expect(page.locator('[data-qlts-nhgt]')).toHaveCount(0);
  expect(await book()).toBe(b0 - 8);
  // #573: biên bản theo từng lần giao (tick ở hộp thoại hoặc nút ở lần giao)
  const hist = page.locator('main .vcard:has(h3:text-is("Lịch sử giao hàng"))');
  await expect(hist).toContainText('NH-000005-G02');
  await hist.locator('[data-qlts-nhbb="NH-000005:1"]').first().click();
  await page.getByText('Hồ sơ', { exact: true }).click();
  for (const t of ['Bien-ban-giao-hang-NH-000005-G01.docx', 'Bien-ban-giao-hang-NH-000005-G02.docx']) await expect(page.locator('main')).toContainText(t);
  await go(page, 'qlts/ton-kho/' + encodeURIComponent('Kho tổng VHT — Hòa Lạc|PK-RF-0107'));
  await expect(page.locator('main .vcard:has(h3:text-is("Phát sinh")) .vtable tbody tr', { hasText: 'Xuất kho hàng nợ' })).toHaveCount(2);
  // Đường dẫn cũ của PO chuyển về Nợ hàng NXK
  await go(page, 'qlts/po');
  await expect(page).toHaveURL(/#\/qlts\/no-hang$/);
  await go(page, 'qlts/bao-cao/po');
  await expect(page).toHaveURL(/#\/qlts\/bao-cao\/no-hang$/);
  expect(page.errors).toEqual([]);
});

test('Theo dõi hàng ký gửi kho (#553; review 08/12 #575, #576): Lưu nháp / Xuất tờ trình → tải bản ký → Gửi duyệt → TTMS duyệt → giao hàng → trả một phần → trả hết; không cộng tồn kho', async ({ page }) => {
  await fresh(page, '#/qlts/ky-gui');
  await as(page, 'minh');
  await expect(page.locator('.sb-nav [data-go="qlts/ky-gui"]')).toContainText('Theo dõi hàng ký gửi kho');
  await expect(page.locator('[data-qlts-sttabs] .tab.on')).toContainText('Đã duyệt'); // 10/12 #642: tab theo trạng thái như Mượn trả (thay 3 tab #557)
  await page.locator('main [data-go="qlts/ky-gui/create"]').click();
  await save(page);
  for (const t of ['Bạn cần chọn Kho ký gửi.', 'Bạn cần nhập Ký gửi đến ngày.', 'Bạn cần nhập Nội dung ký gửi.']) await expect(page.locator('main')).toContainText(t);
  await pick(page, 'qf-unit', 'Trung tâm Vô tuyến');
  await pick(page, 'qf-kho', 'Kho tổng VHT');
  await page.locator('[data-qf="from"]').fill('05/12/2026');
  await page.locator('[data-qf="to"]').fill('01/12/2026');
  await page.locator('[data-qf="content"]').fill('Gửi tạm thiết bị mẫu của đối tác chờ đo kiểm');
  await line(page, 0, 'name').fill('Bộ thu phát mẫu RRU-3200');
  // 10/12 #643: Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial nhập tay
  await line(page, 0, 'mfr').fill('RRU3200-B41');
  await line(page, 0, 'maker').fill('Huawei — Trung Quốc');
  await line(page, 0, 'serial').fill('2102313KXB10M5000123, 2102313KXB10M5000124');
  await line(page, 0, 'uom').fill('Bộ');
  await line(page, 0, 'qty').fill('4');
  await save(page);
  await expect(page.locator('main')).toContainText('Ký gửi đến ngày phải lớn hơn hoặc bằng Ký gửi từ ngày.');
  await page.locator('[data-qf="to"]').fill('31/01/2027');
  // #575: chưa tải tờ trình đã ký thì không gửi duyệt được
  await save(page);
  await expect(page).toHaveURL(/ky-gui\/create$/);
  await expect(page.locator('.vtoast, .toast').last()).toContainText('tờ trình ký gửi đã ký');
  await page.locator('form[data-qlts-form] [data-qlts-mode="exp"]').click();
  await expect(page).toHaveURL(/#\/qlts\/ky-gui\/KG-000007$/);
  await expect(info(page)).toContainText('Dự thảo');
  await page.locator('[data-qlts-send]').click();
  await expect(info(page)).toContainText('Dự thảo');
  await page.locator('[data-qlts-more]').click();
  await page.locator('main [data-go="qlts/ky-gui/KG-000007/edit"]').click();
  await page.locator('[data-qlts-fadd]').click();
  await expect(page.locator('form[data-qlts-form]')).toContainText('To-trinh-ky-gui-kho-da-ky-');
  await save(page);
  await expect(info(page)).toContainText('Chờ duyệt');
  await approve(page);
  const before = await page.evaluate(() => Qlts.stockRows().length);
  await as(page, 'thukho');
  // #576: gửi hàng → giao hàng
  await expect(page.locator('[data-qlts-kggui]')).toHaveText('Cập nhật giao hàng');
  await page.locator('[data-qlts-kggui]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đã giao hàng');
  await page.locator('[data-qlts-kgtra]').click();
  await page.locator('.vmodal [data-qlts-q="1"]').fill('5');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('4');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('1');
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Trả một phần');
  await page.locator('[data-qlts-kgtra]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Trả hết');
  await expect(page.locator('[data-qlts-kgtra], [data-qlts-kggui]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Danh mục hàng hoá' }).click();
  await expect(page.locator('main')).toContainText('2102313KXB10M5000124'); // #643 hiện ở Danh mục hàng hoá
  await page.getByText('Hồ sơ', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Bien-ban-ban-giao-tra-ky-gui-KG-000007-T02.docx'); // #644: biên bản theo lần trả
  // #644: biên bản bàn giao theo từng lần giao / trả ở tab Lịch sử giao / trả, không còn ở Thao tác khác
  await page.getByRole('tab', { name: 'Lịch sử giao / trả' }).click();
  for (const c of ['KG-000007-G01', 'KG-000007-T01', 'KG-000007-T02']) await expect(page.locator('main')).toContainText(c);
  await page.locator('[data-qlts-kgbb^="KG-000007:GUI:"]').first().click();
  await expect(toastTxt(page)).toContainText('Bien-ban-ban-giao-nhan-ky-gui-KG-000007-G01.docx');
  await page.locator('[data-qlts-more]').click();
  await expect(page.locator('.more [data-qlts-kgbb]')).toHaveCount(0);
  expect(await page.evaluate(() => Qlts.stockRows().length)).toBe(before);
  await go(page, 'qlts/ky-gui');
  await page.locator('[data-qlts-sttab="qkg:TRA"]').click();
  await expect(page.locator('main .vtable tbody')).toContainText('KG-000007');
  expect(page.errors).toEqual([]);
});

test('Review 10/12 #640, #642 (thay 08/12 #554, #557): danh sách Lấy hàng trước / Ký gửi chia tab theo trạng thái như Mượn trả + Xuất danh sách hàng hóa, cột Đối tác; #566 phiếu mượn Đóng chỉ TTMS / kho xem', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc');
  await as(page, 'thukho');
  const tabs = page.locator('[data-qlts-sttabs] .tab');
  await expect(tabs).toHaveText([/^Dự thảo \(\d+\)$/, /^Chờ duyệt \(\d+\)$/, /^Đã duyệt \(\d+\)$/, /^Đang xử lý \(\d+\)$/, /^Đóng \(\d+\)$/, /^Từ chối \(\d+\)$/]);
  await expect(page.locator('[data-qlts-sttabs] .tab.on')).toContainText('Đã duyệt');
  await as(page, 'lan');
  await expect(page.locator('[data-qlts-sttabs] .tab.on')).toContainText('Chờ duyệt'); // TTMS mở sẵn tab Chờ duyệt như Mượn trả
  await as(page, 'thukho');
  const head = page.locator('main .vtable thead');
  await expect(head).toContainText('Đối tác');
  await expect(head).not.toContainText('Đơn hàng');
  await page.locator('[data-qlts-sttab="qlt:DONG"]').click();
  await expect(head).toContainText('Hình thức đóng');
  const bs = await page.locator('main .vtable tbody tr .vbadge').allInnerTexts();
  expect(bs.length).toBeGreaterThan(0);
  for (const c of bs) expect(['Đóng', 'Tự động']).toContain(c);
  await page.locator('main [data-qlts-exp]', { hasText: 'Xuất danh sách hàng hóa' }).click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('Danh-sach-hang-hoa-lay-hang-truoc.xlsx');
  await go(page, 'qlts/ky-gui');
  await expect(page.locator('[data-qlts-sttabs] .tab')).toHaveText([/^Dự thảo/, /^Chờ duyệt/, /^Đã duyệt/, /^Đã giao hàng/, /^Trả một phần/, /^Trả hết/, /^Đã hủy/, /^Từ chối/]);
  await page.locator('[data-qlts-sttab="qkg:GUI"]').click();
  for (const c of await page.locator('main .vtable tbody tr .vbadge').allInnerTexts()) expect(['Đã giao hàng', 'Quá hạn']).toContain(c);
  // #566: phiếu mượn Đóng — thủ kho thấy, người lập thuộc đơn vị không thấy
  const closed = await page.evaluate(() => Qlts.db().mt.find((x) => x.closed && x.creator === 'minh').code);
  await go(page, 'qlts/muon-tra');
  await expect(page.locator('[data-qlts-mttab="DONG"]')).toHaveCount(1);
  await as(page, 'minh');
  await go(page, 'qlts/muon-tra');
  await expect(page.locator('[data-qlts-mttab="DONG"]')).toHaveCount(0);
  await go(page, 'qlts/muon-tra/' + closed);
  await expect(page.locator('main')).toContainText('không có quyền xem');
  expect(page.errors).toEqual([]);
});

test('Quản lý kho: thêm kho (trùng mã bị chặn), sửa tên, ngừng kho còn phiếu bị chặn, xoá kho chưa dùng', async ({ page }) => {
  await fresh(page, '#/qlts/kho');
  await as(page, 'khoch');
  await page.locator('main [data-go="qlts/kho/create"]').click();
  await page.locator('[data-qf="code"]').fill('KHO-HL-01');
  await page.locator('[data-qf="name"]').fill('Kho thành phẩm — Hòa Lạc');
  await pick(page, 'qf-type', 'Kho thành phẩm');
  await page.locator('[data-qf="addr"]').fill('Khu Công nghệ cao Hòa Lạc');
  await save(page);
  await expect(page.locator('main')).toContainText('Mã kho KHO-HL-01 đã tồn tại.');
  await page.locator('[data-qf="code"]').fill('KHO-HL-03');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/kho\/KHO-HL-03$/);
  await page.locator('main [data-go="qlts/kho/KHO-HL-03/edit"]').click();
  await page.locator('[data-qf="name"]').fill('Kho thành phẩm sản xuất — Hòa Lạc');
  await save(page);
  await expect(info(page)).toContainText('Kho thành phẩm sản xuất — Hòa Lạc');
  // Kho mới chọn được ở Mã Sloc của dòng hàng phiếu mượn (review 03/12 #410)
  await go(page, 'qlts/muon-tra/create');
  await page.locator('[data-vsel="ql-0-kho"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt', { hasText: 'Kho thành phẩm sản xuất' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  // Ngừng kho còn phiếu mượn chưa đóng bị chặn
  await go(page, 'qlts/kho/KHO-HL-02/edit');
  await pick(page, 'qf-active', 'Ngừng hoạt động');
  await save(page);
  await expect(page.locator('main')).toContainText('chưa ngừng hoạt động được');
  // Xoá: kho đã dùng báo không xoá được; kho mới xoá được
  await go(page, 'qlts/kho');
  await page.locator('main .vtable tbody tr', { hasText: 'KHO-HL-01' }).locator('[data-qlts-khodel]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được');
  const r = page.locator('main .vtable tbody tr', { hasText: 'KHO-HL-03' });
  await r.locator('[data-qlts-khodel]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(r).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('D-183: QLTS không có Việc của tôi — menu không có, route cũ về Mượn trả; TTMS mở sẵn tab Chờ duyệt', async ({ page }) => {
  await fresh(page, '#/qlts/viec-cua-toi');
  await expect(page).toHaveURL(/#\/qlts\/muon-tra$/);
  await expect(page.locator('.sb-nav')).not.toContainText('Việc của tôi');
  await as(page, 'lan');
  await expect(page.locator('[data-qlts-mttab="CHO"]')).toHaveClass(/on/);
  for (const c of ['MT-000014', 'MT-000015']) await expect(page.locator('main .vtable tbody')).toContainText(c);
  expect(page.errors).toEqual([]);
});

test('Công nợ: mặc định chỉ dòng còn nợ; bỏ tích hiện thêm dòng đã tất toán; tên menu không còn chữ Báo cáo', async ({ page }) => {
  for (const [r, key] of [['qlts/bao-cao/muon-tra/tat-ca', 'mt'], ['qlts/bao-cao/lay-truoc', 'lt'], ['qlts/bao-cao/no-hang', 'nh']]) {
    await fresh(page, '#/' + r);
    await as(page, 'thukho');
    // Đếm theo "Tổng số bản ghi" (bảng phân trang 10 dòng / trang)
    const total = async () => Number(((await page.locator('main').innerText()).match(/Tổng số bản ghi:\s*(\d+)/) || [])[1] || 0);
    const a = await total();
    expect(a, r).toBeGreaterThan(0);
    await page.locator(`[data-qlts-only="${key}"]`).uncheck();
    await expect.poll(total, { message: r }).toBeGreaterThan(a);
  }
  const nav = page.locator('.sb-nav');
  await expect(nav).toContainText('Công nợ');
  for (const t of ['Công nợ mượn trả', 'Công nợ lấy hàng trước', 'Công nợ theo phiếu NXK']) await expect(nav).toContainText(t);
  await expect(nav).not.toContainText('Báo cáo');
  expect(page.errors).toEqual([]);
});

test('SRS 58 + T125 K1: Công nợ không còn cột đóng thủ công (SL hỏng / mất, Hình thức đóng, SL không giao); lấy hàng trước chỉ phiếu đã duyệt', async ({ page }) => {
  await fresh(page, '#/qlts/bao-cao/muon-tra/tat-ca');
  await as(page, 'thukho');
  await page.locator('[data-qlts-only="mt"]').uncheck();
  const head = page.locator('main .vtable thead');
  for (const t of ['SL hỏng / mất', 'Hình thức đóng']) await expect(head).not.toContainText(t);
  const row = page.locator('main .vtable tbody tr').first();
  const hdrs = await head.locator('th').allInnerTexts(), cells = await row.locator('td').allInnerTexts();
  const col = (t) => Number(cells[hdrs.findIndex((h) => h.trim() === t)]);
  expect(col('SL trả vật lý') + col('SL lập phiếu xuất') + col('SL còn nợ')).toBe(col('SL đã giao'));
  await go(page, 'qlts/bao-cao/lay-truoc');
  await page.locator('[data-qlts-only="lt"]').uncheck();
  await expect(page.locator('main .vtable thead')).not.toContainText('Hình thức đóng');
  const notOk = await page.evaluate(() => Qlts.db().lt.filter((x) => x.appr && x.appr.st !== 'OK').map((x) => x.code));
  expect(notOk.length).toBeGreaterThan(0);
  const body = await page.locator('main').innerText();
  for (const c of notOk) expect(body).not.toContain(c);
  await go(page, 'qlts/bao-cao/no-hang');
  await expect(page.locator('main .vtable thead')).not.toContainText('SL không giao (đóng)');
  expect(page.errors).toEqual([]);
});

test('Review 07/12 #530–#532 Công nợ mượn trả: tab Tổng hợp theo đơn vị (mặc định) → bấm đơn vị xem chi tiết; tab chi tiết Trạng thái phiếu cột đầu, không có Kho', async ({ page }) => {
  await fresh(page, '#/qlts/bao-cao/muon-tra');
  await as(page, 'thukho');
  const head = page.locator('main .vtable thead');
  await expect(page.locator('[data-qlts-rmttabs] .tab.on')).toHaveText('Tổng hợp theo đơn vị');
  for (const t of ['Đơn vị', 'Phiếu còn nợ', 'Giá trị còn nợ (VNĐ)', 'Lần trả gần nhất', 'Nợ lâu nhất (ngày)', 'Phiếu quá hạn']) await expect(head).toContainText(t);
  const u = page.locator('main .vtable tbody tr', { hasText: 'Trung tâm Vô tuyến' });
  await u.locator('a.link').click();
  await expect(page).toHaveURL(/bao-cao\/muon-tra\/Trung/);
  await expect(page.locator('[data-qlts-rmttabs] .tab.on')).toHaveText('Chi tiết theo hàng hóa');
  await expect(page.locator('[data-qlts-rmtunit]')).toContainText('Trung tâm Vô tuyến');
  await expect(page.locator('main .vtable thead th').nth(1)).toHaveText('Trạng thái phiếu');
  await expect(page.locator('main .vtable thead th').filter({ hasText: /^Kho$/ })).toHaveCount(0);
  for (const t of ['Ngày giao', 'Ngày trả gần nhất', 'Số ngày nợ']) await expect(head).toContainText(t);
  for (const c of await page.locator('main .vtable tbody tr td:nth-child(5)').allInnerTexts()) expect(c).toBe('Trung tâm Vô tuyến');
  await page.locator('[data-qlts-rmttabs] .tab', { hasText: 'Chi tiết theo hàng hóa' }).click();
  await expect(page).toHaveURL(/muon-tra\/tat-ca$/);
  await page.locator('main [data-tl="qrmt:adv"]').click();
  await expect(page.locator('main .adv')).not.toContainText('Kho');
  // #525–#529: Công nợ theo phiếu NXK — chỉ ô tìm kiếm, không cột NCC / hợp đồng, có mã giao dịch, nội dung, ngày tạo, ngày cập nhật
  await go(page, 'qlts/bao-cao/no-hang');
  await expect(page.locator('main [data-tl="qrnh:adv"]')).toBeHidden();
  const h2 = page.locator('main .vtable thead');
  for (const t of ['Mã giao dịch', 'Mã phiếu NXK', 'Nội dung phiếu', 'Ngày tạo', 'Ngày cập nhật']) await expect(h2).toContainText(t);
  for (const t of ['Nhà cung cấp', 'Hợp đồng']) await expect(h2).not.toContainText(t);
  await page.locator('#qrnh-kw').fill('Đã giao một phần');
  await page.locator('#qrnh-kw').press('Enter');
  for (const c of await page.locator('main .vtable tbody tr td:nth-child(2)').allInnerTexts()) expect(c).toBe('Đã giao một phần');
  expect(page.errors).toEqual([]);
});

test('Review 07/12 menu: Nợ hàng theo phiếu NXK, Theo dõi hàng ký gửi kho; dữ liệu mẫu nhiều; tồn kho không âm, không còn cột Đang về theo PO', async ({ page }) => {
  await fresh(page, '#/qlts/no-hang');
  await as(page, 'thukho');
  const nav = page.locator('.sb-nav');
  await expect(nav).toContainText('Nợ hàng theo phiếu NXK');
  await expect(nav).toContainText('Theo dõi hàng ký gửi kho');
  await expect(page.locator('main .vtable thead')).toContainText('Mã phiếu NXK');
  const n = await page.evaluate(() => { const d = Qlts.db(); return { mt: d.mt.length, lt: d.lt.length, nh: d.nh.length, kg: d.kg.length, kho: d.kho.length, neg: Qlts.stockRows().filter((r) => r.book < 0 || r.atKho < 0).map((r) => r.kho + ' ' + r.mcode) }; });
  expect(n.mt).toBeGreaterThanOrEqual(15);
  expect(n.lt).toBeGreaterThanOrEqual(10);
  expect(n.nh).toBeGreaterThanOrEqual(4);
  expect(n.kg).toBeGreaterThanOrEqual(6);
  expect(n.neg).toEqual([]);
  await go(page, 'qlts/ton-kho');
  await expect(page.locator('main .vtable thead')).not.toContainText('Đang về theo PO');
  expect(page.errors).toEqual([]);
});

test('Review 03/12 + 07/12 danh sách mượn trả: 6 tab trạng thái (Thủ kho mặc định Đã duyệt, TTMS mặc định Chờ duyệt), Tổng số lượng / Tổng tiền thay Số dòng, bỏ Tiến độ giao / trả, dòng quá hạn tô đỏ (#393, #399–#403)', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await as(page, 'thukho');
  const tabs = page.locator('[data-qlts-mttab]');
  await expect(tabs).toHaveCount(6); // T125 K2: thêm Dự thảo
  expect(await tabs.allInnerTexts()).toEqual(['Dự thảo', 'Chờ duyệt', 'Đã duyệt', 'Đang giao', 'Đóng', 'Từ chối'].map((t) => expect.stringMatching(new RegExp(`^${t} \\(\\d+\\)$`))));
  await expect(page.locator('[data-qlts-mttab="OPEN"]')).toHaveClass(/on/);
  const head = page.locator('main .vtable thead');
  await expect(head).toContainText('Tổng số lượng');
  await expect(head).toContainText('Tổng tiền (VNĐ)');
  await expect(head).toContainText('Người nhận quản lý tài sản');
  await expect(head).toContainText('Loại mượn');
  for (const h of ['Số dòng hàng hoá', 'Tiến độ giao', 'Tiến độ trả', 'Mục đích']) await expect(head).not.toContainText(h);
  for (const b of await page.locator('main .vtable tbody td:nth-child(3) .badge, main .vtable tbody td:nth-child(3) span').allInnerTexts()) expect(b).not.toMatch(/Đang giao|Đóng|Chờ duyệt/);
  await page.locator('[data-qlts-mttab="GIAO"]').click();
  const over = page.locator('main .vtable tbody tr', { hasText: 'MT-000007' });
  await expect(over).toHaveCount(1);
  await expect(over.locator('.qlts-over-row')).toHaveCount(1);
  expect(await over.locator('td').nth(3).evaluate((td) => getComputedStyle(td).backgroundColor)).toBe('rgb(254, 243, 242)');
  // MT-000007: 3 dòng 2 + 6 + 20 = 28; tổng tiền = 2 × 1.450.000.000 + 6 × 2.400.000 + 20 × 950.000
  await expect(over).toContainText('28');
  await expect(over).toContainText('2.933.400.000');
  await fresh(page, '#/qlts/muon-tra');
  await as(page, 'lan');
  await expect(page.locator('[data-qlts-mttab="CHO"]')).toHaveClass(/on/);
  await expect(page.locator('main .vtable tbody')).toContainText('MT-000014');
  expect(page.errors).toEqual([]);
});

test('Review 03/12 thêm phiếu mượn: Người nhận, Loại mượn, Trích yếu; Mã Sloc + tồn tại kho + đơn giá + đề tài dự án theo dòng; tìm mã hàng tự điền (#394–#414)', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/create');
  const form = page.locator('form[data-qlts-form="mt"]');
  for (const t of ['Người nhận quản lý tài sản', 'Loại mượn', 'Trích yếu nội dung mượn', 'Mã Sloc', 'Tồn tại kho', 'Đơn giá (VNĐ)', 'Thành tiền (VNĐ)', 'Đề tài dự án']) await expect(form).toContainText(t);
  for (const t of ['Mục đích mượn', 'Đơn vị yêu cầu', 'Nguồn gốc hàng']) await expect(form).not.toContainText(t);
  await expect(page.locator('[data-vsel="qf-kho"], [data-vsel="qf-project"], [data-vsel="qf-unit"]')).toHaveCount(0);
  await pick(page, 'qf-receiver', 'Phan Thị Ngọc');
  await expect(form.locator('.vfield', { hasText: 'Đơn vị' }).first().locator('input')).toHaveValue('Trung tâm Vô tuyến');
  await pick(page, 'qf-purpose', 'Mượn KCS');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await page.locator('[data-qf="note"]').fill('Mượn máy phân tích phổ đo mẫu RRU');
  // #412: gõ mã hàng trong danh mục → điền tên, ĐVT, đơn giá; mã chỉ còn ở một kho → điền Mã Sloc; #414 tồn tại kho
  await expect(page.locator('datalist#qlts-items option[value="TB-DO-0207"]')).toHaveCount(1);
  await line(page, 0, 'mcode').fill('TB-DO-0207');
  await line(page, 0, 'mcode').press('Tab');
  await expect(line(page, 0, 'name')).toHaveValue('Máy phân tích phổ Keysight N9020B');
  await expect(page.locator('[data-qlc="0:price"]')).toHaveText('1.450.000.000'); // T125 K8: đơn giá theo danh mục, không sửa
  await expect(line(page, 0, 'price')).toHaveCount(0);
  await expect(page.locator('[data-vsel="ql-0-kho"]')).toContainText('Kho thiết bị đo kiểm');
  await expect(page.locator('[data-qlc="0:stock"]')).toHaveText('2');
  await line(page, 0, 'qty').fill('1');
  await expect(page.locator('[data-qlc="0:amt"]')).toHaveText('1.450.000.000');
  // #411: Đề tài dự án chọn nhiều
  await page.locator('[data-vsel="ql-0-proj"]').click();
  await page.locator('.vsel-panel .vsel-opt').nth(0).click();
  await page.locator('.vsel-panel .vsel-opt').nth(1).click();
  await page.keyboard.press('Escape');
  await sendSigned(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  await expect(info(page)).toContainText('Phan Thị Ngọc');
  await expect(info(page)).toContainText('Mượn KCS');
  await expect(info(page)).toContainText('1.450.000.000');
  await expect(info(page)).toContainText('Mượn máy phân tích phổ đo mẫu RRU');
  const row = page.locator('main .vtable tbody tr').first();
  await expect(row).toContainText('1100-HL02');
  expect(await row.locator('a.link[data-go^="de-tai/"]').count()).toBe(2);
  expect(page.errors).toEqual([]);
});

test('Review 03/12 + 04/12 giao / trả: người, vị trí, chất lượng, loại trả từng dòng; tick → Xác nhận → mở biên bản sửa được → Xuất (#420–#426, #491–#494); 10/12 #637 biên bản theo từng lần giao / trả', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000014');
  await approve(page);
  await as(page, 'thukho');
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-ppe="giver"]')).toBeVisible();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-xf="place"]').fill('Phòng lab tầng 6, Tòa nhà R&D');
  await page.locator('.vmodal [data-qlts-rt="1"]').fill('Mới 100%, đủ phụ kiện');
  await expect(page.locator('.vmodal [data-qlts-bbx]')).toBeChecked();
  await page.locator('.vmodal [data-qlts-ok]').click();
  // #492, #493: lưu giao rồi mở ngay biên bản bàn giao — sửa nội dung trước khi xuất
  const bb = page.locator('.vmodal:has([data-qlts-bbbox])');
  await expect(bb).toContainText('Biên bản bàn giao tài sản');
  await expect(bb.locator('[data-qbb="place"]')).toHaveValue('Phòng lab tầng 6, Tòa nhà R&D');
  await expect(bb.locator('[data-qbb="aName"]')).toHaveValue('Phùng Văn Đạt');
  await expect(bb.locator('[data-qbbr$=":cond"]').first()).toHaveValue('Mới 100%, đủ phụ kiện');
  await bb.locator('[data-qbb="no"]').fill('');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(bb.locator('[data-qbbe="no"]')).toContainText('Bạn cần nhập Số biên bản.');
  await bb.locator('[data-qbb="no"]').fill('BBBG-01/2026/QLTS');
  await bb.locator('[data-qbbr$=":note"]').first().fill('Kèm 2 đầu dò');
  await bb.locator('[data-qbb="concl"]').fill('Hai bên thống nhất bàn giao.');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('.vtoast, .toast').last()).toContainText('Bien-ban-ban-giao-MT-000014-G01.docx'); // #637: theo lần giao
  await expect(info(page)).toContainText('Đang giao');
  await page.getByText('Hồ sơ', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Bien-ban-ban-giao-MT-000014-G01.docx');
  // #637: Thao tác khác không còn xuất biên bản theo ngày; xuất lại ở lần giao trong tab Lịch sử giao trả, mở nội dung đã sửa lần trước
  await page.locator('[data-qlts-more]').click();
  await expect(page.locator('main [data-qlts-bb]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Lịch sử giao trả' }).click();
  const hist = page.locator('main .vcard:has(h3:text-is("Lịch sử giao trả"))');
  await expect(hist).toContainText('MT-000014-G01');
  await hist.locator('[data-qlts-bb^="GIAO:MT-000014:"]').first().click();
  await expect(bb).toContainText('MT-000014-G01');
  await expect(bb.locator('[data-qbb="no"]')).toHaveValue('BBBG-01/2026/QLTS');
  await expect(bb.locator('[data-qbbr$=":note"]').first()).toHaveValue('Kèm 2 đầu dò');
  await bb.locator('[data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(hist).toContainText('Phòng lab tầng 6, Tòa nhà R&D');
  await expect(hist).toContainText('Mới 100%, đủ phụ kiện');
  await expect(hist).toContainText('Phùng Văn Đạt');
  // Trả: Lập phiếu xuất thiếu mã phiếu bị chặn
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await pick(page, 'qlts-rk-2', 'Lập phiếu xuất');
  await page.locator('.vmodal [data-qlts-rt="1"]').fill('Trầy vỏ máy');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-rpe="2"]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-rpxk="2"]').fill('PXK-2026-1320');
  await page.locator('.vmodal [data-qlts-ok]').click();
  // #491, #494: biên bản trả hàng mở sau Xác nhận; Hủy thì không xuất, việc trả vẫn đã lưu
  await expect(bb).toContainText('Biên bản trả hàng');
  await expect(bb.locator('[data-qbbr$=":cond"]').first()).toHaveValue('Trầy vỏ máy');
  await bb.locator('[data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Tự động đóng');
  await expect(hist).toContainText('Trả hàng vật lý');
  await expect(hist).toContainText('Lập phiếu xuất');
  await expect(hist).toContainText('PXK-2026-1320');
  await expect(hist).toContainText('Trầy vỏ máy');
  // #637: biên bản trả hàng của lần trả (mọi dòng của lần đó), không chọn ngày
  await expect(hist).toContainText('MT-000014-T01');
  await hist.locator('[data-qlts-bb^="TRA:MT-000014:"]').first().click();
  await expect(bb).toContainText('Biên bản trả hàng');
  await expect(bb.locator('[data-vsel="qlts-bb-date"]')).toHaveCount(0);
  await expect(bb.locator('.vtable tbody tr')).toHaveCount(2);
  await expect(bb).toContainText('PXK-2026-1320');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('Bien-ban-tra-hang-MT-000014-T01.docx');
  expect(page.errors).toEqual([]);
});

test('Review 03/12 #415: Quản lý tồn kho có Đơn giá, Giá trị tồn và tổng giá trị tồn', async ({ page }) => {
  await fresh(page, '#/qlts/ton-kho');
  await as(page, 'thukho');
  await expect(page.locator('main .vtable thead')).toContainText('Đơn giá (VNĐ)');
  await expect(page.locator('main .vtable thead')).toContainText('Giá trị tồn (VNĐ)');
  await expect(page.locator('main [data-qlts-kpi]')).toContainText('Tổng giá trị tồn (VNĐ)');
  await page.locator('#qton-kw').fill('CCDC-HAN-014');
  await page.locator('#qton-kw').press('Enter');
  const row = page.locator('main .vtable tbody tr', { hasText: 'CCDC-HAN-014' });
  await expect(row).toContainText('6.800.000');
  await expect(row).toContainText('27.200.000');
  expect(page.errors).toEqual([]);
});

test('Review 04/12 #487–#489: danh sách phiếu mượn không còn cột Kho, Đề tài dự án (lọc nâng cao vẫn có); chi tiết không còn ô Kho', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await as(page, 'qlts');
  const ths = page.locator('main .vtable thead th');
  await expect(ths.filter({ hasText: /^Loại mượn$/ })).toHaveCount(1);
  await expect(ths.filter({ hasText: /^Kho$/ })).toHaveCount(0);
  await expect(ths.filter({ hasText: /^Đề tài dự án$/ })).toHaveCount(0);
  await page.locator('main [data-tl="qmt:adv"]').click();
  await expect(page.locator('main .adv')).toContainText('Kho');
  await expect(page.locator('main .adv')).toContainText('Đề tài dự án');
  const mt = await page.evaluate(() => Qlts.db().mt.find((x) => x.lines.some((l) => l.kho)).code);
  await go(page, 'qlts/muon-tra/' + mt);
  await expect(page.locator('main .ginfo').first()).toBeVisible();
  await expect(info(page).locator('.lbl, dt, .k', { hasText: /^Kho$/ })).toHaveCount(0);
  const khos = await page.evaluate((c) => [...new Set(Qlts.db().mt.find((x) => x.code === c).lines.map((l) => l.kho))], mt);
  for (const k of khos) await expect(info(page)).not.toContainText(k);
  await expect(page.locator('main .vcard:has(h3:text-is("Danh mục hàng hoá"))')).toContainText(khos[0]);
  expect(page.errors).toEqual([]);
});

test('Review 04/12 #485: số lượng yêu cầu vượt tồn tại kho bị chặn khi Lưu; Thủ kho giao cũng không vượt tồn', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/create');
  await pick(page, 'qf-purpose', 'Mượn');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  // TB-DO-0207 tại Kho thiết bị đo kiểm còn tồn tại kho (số lấy từ Quản lý tồn kho)
  const st = await page.evaluate(() => Qlts.stockRows().find((r) => r.mcode === 'TB-DO-0207' && r.kho === 'Kho thiết bị đo kiểm — Hòa Lạc').atKho);
  expect(st).toBeGreaterThan(0);
  await line(page, 0, 'mcode').fill('TB-DO-0207');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'name')).toHaveValue('Máy phân tích phổ Keysight N9020B');
  await pick(page, 'ql-0-kho', 'Kho thiết bị đo kiểm');
  await line(page, 0, 'qty').fill(String(st + 1));
  await save(page);
  await expect(page.locator('main')).toContainText('Số lượng yêu cầu không được vượt tồn tại kho');
  await expect(page.locator('[data-qlts-lm="0:qty"]')).toContainText(`còn ${st}`);
  await expect(line(page, 0, 'qty')).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/create$/);
  // Hai dòng cùng mã + Sloc: so tổng
  await line(page, 0, 'qty').fill(String(st));
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'mcode').fill('TB-DO-0207');
  await line(page, 1, 'mcode').dispatchEvent('change');
  await pick(page, 'ql-1-kho', 'Kho thiết bị đo kiểm');
  await line(page, 1, 'qty').fill('1');
  await save(page);
  await expect(page.locator('[data-qlts-lm="1:qty"]')).toContainText('Tổng yêu cầu');
  await page.locator('[data-qlts-rm="1"]').click();
  await sendSigned(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  // Q4 (D-172): tồn giảm sau khi lập phiếu (sửa số dư) → giao bị chặn
  const code = 'MT-000017';
  await page.evaluate(() => { const d = Qlts.db(); d.ton0.find((t) => t.mcode === 'TB-DO-0207' && t.kho === 'Kho thiết bị đo kiểm — Hòa Lạc').qty -= 1; });
  await go(page, 'qlts/muon-tra/' + code);
  await approve(page);
  await as(page, 'thukho');
  await page.locator('[data-qlts-giao]').click();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-q="1"]').fill(String(st));
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText(`Vượt tồn tại kho (còn ${st - 1})`);
  await page.locator('.vmodal [data-qlts-fill]').click();
  await expect(page.locator('.vmodal [data-qlts-q="1"]')).toHaveValue(String(st - 1));
  expect(page.errors).toEqual([]);
});

test('Danh mục dùng chung: Quản lý hàng hóa (giữ lại 08/12), kho, tồn kho — bỏ Đơn vị tính (#547); thêm / sửa / xoá hàng hóa, số dư tồn kho; hàng mới chọn được ở phiếu mượn', async ({ page }) => {
  await fresh(page, '#/qlts/hang-hoa');
  await as(page, 'thukho');
  const nav = page.locator('.sb-nav');
  await expect(nav).toContainText('Danh mục dùng chung');
  for (const p of ['qlts/hang-hoa', 'qlts/kho', 'qlts/ton-kho']) await expect(nav.locator(`[data-go="${p}"]`)).toHaveCount(1);
  await expect(nav.locator('[data-go="qlts/don-vi-tinh"]')).toHaveCount(0);
  // Hàng hoá: bắt buộc, trùng mã bị chặn, thêm mới; đã dùng thì không xoá được
  await page.locator('[data-qlts-hadd]').click();
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Bạn cần nhập Mã hàng.');
  await page.locator('.vmodal [data-qc="code"]').fill('TB-DO-0207');
  await page.locator('.vmodal [data-qc="name"]').fill('Cáp đồng trục RG-58');
  await pick(page, 'qcat-uom', 'Sợi');
  await pick(page, 'qcat-group', 'Vật tư linh kiện');
  await page.locator('.vmodal [data-qc="price"]').fill('1200000');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Mã hàng TB-DO-0207 đã tồn tại.');
  await page.locator('.vmodal [data-qc="code"]').fill('vt-cap-058');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  expect(await page.evaluate(() => Qlts.db().hang.find((h) => h.code === 'VT-CAP-058'))).toMatchObject({ uom: 'Sợi', group: 'Vật tư linh kiện', price: 1200000, active: true });
  await page.locator('#qhang-kw').fill('TB-DO-0207');
  await page.locator('#qhang-kw').press('Enter');
  await page.locator('[data-qlts-hdel="TB-DO-0207"]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được');
  await go(page, 'qlts/don-vi-tinh');
  await expect(page).toHaveURL(/#\/qlts\/ton-kho$/);
  // Phiếu mượn: mã hàng mới chọn được, tự điền đơn vị tính, đơn giá
  await go(page, 'qlts/muon-tra/create');
  await line(page, 0, 'mcode').fill('VT-CAP-058');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'uom')).toHaveValue('Sợi');
  await expect(page.locator('[data-qlc="0:price"]')).toHaveText('1.200.000');
  // Tồn kho: thêm số dư cho mã hàng chưa có ở kho, sửa số dư → tồn thực tế đổi; xoá số dư chưa phát sinh
  await go(page, 'qlts/ton-kho');
  const mcode = await page.evaluate(() => { const has = new Set(Qlts.stockRows().filter((r) => r.kho.startsWith('Kho vật tư linh kiện')).map((r) => r.mcode)); return Qlts.db().hang.find((h) => h.active && !has.has(h.code)).code; });
  await page.locator('[data-qlts-tadd]').click();
  await pick(page, 'qcat-kho', 'Kho vật tư linh kiện');
  await pick(page, 'qcat-mcode', mcode);
  await page.locator('.vmodal [data-qc="qty"]').fill('30');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  const key = 'Kho vật tư linh kiện — Láng Hòa Lạc|' + mcode;
  expect(await page.evaluate((k) => Qlts.stockRows().find((r) => `${r.kho}|${r.mcode}` === k).atKho, key)).toBe(30);
  await go(page, 'qlts/ton-kho/' + encodeURIComponent(key));
  await page.locator(`main [data-qlts-tedit]`).click();
  await page.locator('.vmodal [data-qc="qty"]').fill('25');
  await page.locator('.vmodal [data-qc="reason"]').fill('Kiểm kê lại cuối tháng');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('main .ginfo').first()).toContainText('25');
  await page.locator('main [data-qlts-tdel]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(page).toHaveURL(/#\/qlts\/ton-kho$/);
  // Số dư đã có phát sinh thì không xoá được
  await go(page, 'qlts/ton-kho/' + encodeURIComponent('Kho thiết bị đo kiểm — Hòa Lạc|TB-DO-0207'));
  await page.locator('main [data-qlts-tdel]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được số dư');
  expect(page.errors).toEqual([]);
});

test('T117 Q3 (09/12): phiếu chỉ có Hợp đồng liên quan nhập kho được không cần Mã ĐXMS; T125 K1 không còn đóng thủ công', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/LT-000006');
  await as(page, 'thukho');
  const x0 = await page.evaluate(() => { const x = Qlts.db().lt.find((y) => y.code === 'LT-000006'); return { hd: x.hd, dxms: x.dxms, l2: x.lines[1].dxms }; });
  expect(x0.hd).toBeTruthy(); expect(x0.dxms || x0.l2).toBeFalsy();
  // Q3: dòng 2 nhập kho 1 / 4 khi phiếu chỉ có Hợp đồng liên quan
  await page.locator('[data-qlts-prog]').first().click();
  await page.locator('.vmodal [data-qlts-pgd="inAt"]').fill('01/12/2026');
  await page.locator('.vmodal [data-qlts-pnk="2"]').fill('1');
  await page.locator('.vmodal [data-qlts-pon="1"]').uncheck();
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  // Giao dòng 2 cho đơn vị 3 cái (đã nhập 1) → còn 2 giao trước chưa nhập kho
  await page.locator('[data-qlts-ltgx]').click();
  const on1 = page.locator('.vmodal [data-qlts-on="1"]');
  if (await on1.count()) await on1.uncheck();
  await page.locator('.vmodal [data-qlts-q="2"]').fill('3');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  // T125 K1: không có đóng thủ công (thay T117 Q2) — phiếu chỉ đóng khi mọi dòng xuất kho
  await page.locator('[data-qlts-more]').click();
  await expect(page.locator('main .more-pop')).not.toContainText('Đóng phiếu');
  expect(page.errors).toEqual([]);
});

test('T119 Q5: sửa số dư bắt buộc lý do, chặn tồn âm và ngày chốt sai, lưu lịch sử điều chỉnh ở thẻ kho', async ({ page }) => {
  await fresh(page, '#/qlts/ton-kho');
  await as(page, 'thukho');
  const key = 'Kho thiết bị đo kiểm — Hòa Lạc|TB-DO-0207';
  const r = await page.evaluate((k) => { const x = Qlts.stockRows().find((z) => `${z.kho}|${z.mcode}` === k); return { open: x.open, need: x.open - Math.min(x.atKho, x.book) }; }, key);
  expect(r.need).toBeGreaterThan(0); // mã này đã có xuất / cho mượn → hạ số dư về 0 sẽ làm tồn âm
  await go(page, 'qlts/ton-kho/' + encodeURIComponent(key));
  await page.locator('main [data-qlts-tedit]').click();
  await page.locator('.vmodal [data-qc="qty"]').fill('0');
  await page.locator('.vmodal [data-qc="date"]').fill('31/12/2026');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Bạn cần nhập Lý do điều chỉnh.');
  await expect(page.locator('.vmodal')).toContainText('không được sau ngày hiện tại');
  await expect(page.locator('.vmodal')).toContainText('âm');
  await page.locator('.vmodal [data-qc="qty"]').fill(String(r.open + 2));
  await page.locator('.vmodal [data-qc="date"]').fill('01/09/2026');
  await page.locator('.vmodal [data-qc="reason"]').fill('Bổ sung hàng kiểm kê phát hiện thừa');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Lịch sử điều chỉnh số dư');
  await expect(page.locator('main .vtable').last()).toContainText('Bổ sung hàng kiểm kê phát hiện thừa');
  // Tồn âm: hạ số dư xuống 0 trong khi đã có xuất / cho mượn
  {
    await page.locator('main [data-qlts-tedit]').click();
    await page.locator('.vmodal [data-qc="qty"]').fill('0');
    await page.locator('.vmodal [data-qc="reason"]').fill('Thử');
    await page.locator('.vmodal [data-qcat-ok]').click();
    await expect(page.locator('.vmodal')).toContainText('âm');
  }
  expect(page.errors).toEqual([]);
});

test('T119 Q6: kho dùng ở phiếu lấy hàng trước / nợ hàng NXK không xoá, không ngừng được; Phiếu liên quan đủ 4 loại', async ({ page }) => {
  await fresh(page, '#/qlts/kho');
  await as(page, 'thukho');
  const lt = await page.evaluate(() => { const d = Qlts.db();
    d.kho.push({ code: 'KHO-T119', name: 'Kho thử T119', type: 'Kho tổng', unit: 'Phòng Quản lý tài sản', keeper: 'thukho', sap: 'S119', addr: 'Hòa Lạc', active: true, note: '', created: '2026-12-01 08:00' });
    const x = d.lt.find((y) => !y.closed && Qlts.ltStKey(y) !== 'TC'); x.lines[0].kho = 'Kho thử T119';
    const n = d.nh[0]; n.lines[0][n.kind === 'NHAP' ? 'to' : 'from'] = 'Kho thử T119';
    return { lt: x.code, nh: n.code }; });
  await go(page, 'qlts/kho/KHO-T119/edit');
  await pick(page, 'qf-active', 'Ngừng hoạt động');
  await save(page);
  await expect(page.locator('main')).toContainText('lấy hàng trước, nợ hàng NXK hoặc ký gửi chưa đóng');
  await go(page, 'qlts/kho');
  await page.locator('main .vtable tbody tr', { hasText: 'KHO-T119' }).locator('[data-qlts-khodel]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được');
  await go(page, 'qlts/kho/KHO-T119');
  await expect(page.locator('main')).toContainText('S119');
  await page.locator('[role="tab"]', { hasText: 'Phiếu liên quan' }).click();
  for (const t of [lt.lt, lt.nh, 'Phiếu lấy hàng trước', 'Nợ hàng theo phiếu NXK']) await expect(page.locator('main .vtable').last()).toContainText(t);
  expect(page.errors).toEqual([]);
});


test('T125 K4–K7 (khách 10/12): số serial theo dòng khi giao / trả; người giao gõ tay; nợ hàng nhập / xuất kho chọn kho đúng bên; Nhập Excel hàng hóa và số dư', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000012');
  await as(page, 'thukho');
  // K4: mượn trả — Số serial từng dòng ở lần giao, hiện ở Lịch sử giao trả
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-sn]').first().fill('SN-KS-24001, SN-KS-24002');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Biên bản bàn giao tài sản'); // tick xuất biên bản mặc định: biên bản có cột Số serial
  await expect(page.locator('.vmodal')).toContainText('SN-KS-24001');
  await page.locator('.vmodal [data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Lịch sử giao trả' }).click();
  await expect(page.locator('main .vcard:has(h3:text-is("Lịch sử giao trả"))')).toContainText('SN-KS-24001, SN-KS-24002');
  // K4 + K6: ký gửi — người giao là nhân viên đối tác (gõ tay), serial từng dòng
  await go(page, 'qlts/ky-gui/KG-000004');
  await page.locator('[data-qlts-kggui]').click();
  await expect(page.locator('.vmodal [data-qlts-pf="giver"]')).toHaveAttribute('list', 'qlts-dlg-pl-giver');
  await page.locator('.vmodal [data-qlts-pf="giver"]').fill('');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-ppe="giver"]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-pf="giver"]').fill('Trần Quốc Bảo (Công ty Việt Á)');
  await page.locator('.vmodal [data-qlts-sn]').first().fill('VA-0098');
  await page.locator('.vmodal [data-qlts-ok]').click();
  while (await page.locator('.vmodal').count()) await page.locator('.vmodal [data-close]').first().click();
  await page.getByRole('tab', { name: 'Lịch sử giao / trả' }).click();
  const kh = page.locator('main .vcard:has(h3:text-is("Lịch sử giao / trả"))');
  await expect(kh).toContainText('Trần Quốc Bảo (Công ty Việt Á)');
  await expect(kh).toContainText('VA-0098');
  // K7: nợ nhập kho — Đơn vị nhận là kho (ô chọn kho), Đơn vị giao gõ đơn vị / đối tác; đổi sang nợ xuất kho thì đổi bên
  await go(page, 'qlts/no-hang/create');
  await pick(page, 'qf-kind', 'Nợ hàng nhập kho');
  await expect(page.locator('form[data-qlts-form] .vtable thead').first()).toContainText('Đơn vị nhận (kho)');
  await expect(page.locator('[data-vsel="ql-0-to"]')).toHaveCount(1);
  await expect(line(page, 0, 'from')).toHaveCount(1);
  await pick(page, 'qf-kind', 'Nợ hàng xuất kho');
  await expect(page.locator('form[data-qlts-form] .vtable thead').first()).toContainText('Đơn vị giao (kho)');
  await expect(page.locator('[data-vsel="ql-0-from"]')).toHaveCount(1);
  await expect(line(page, 0, 'to')).toHaveCount(1);
  // K5: Nhập Excel danh mục hàng hóa — kiểm lỗi từng dòng, chỉ ghi dòng hợp lệ
  await go(page, 'qlts/hang-hoa');
  await page.locator('[data-qlts-himp]').click();
  await page.locator('.vmodal [data-imp-zone]').click();
  await page.locator('.vmodal #imp-go').click();
  const res = page.locator('.vmodal [data-sx-imp]');
  await expect(res).toContainText('1/4 dòng hợp lệ');
  for (const t of ['Mã hàng đã có trong danh mục.', 'Đơn giá phải là số không âm.', 'Thiếu Tên hàng.', 'Đơn vị tính không có trong danh mục.']) await expect(res).toContainText(t);
  await page.locator('.vmodal #imp-ok').click();
  await expect(page.locator('.toast').last()).toContainText('Nhập dữ liệu thành công (1 mã hàng)');
  expect(await page.evaluate(() => (Qlts.db().hang.find((h) => h.code === 'PK-ANT-0150') || {}).price)).toBe(3400000);
  // K5: Nhập Excel số dư tồn kho
  await go(page, 'qlts/ton-kho');
  await page.locator('[data-qlts-timp]').click();
  await page.locator('.vmodal [data-imp-zone]').click();
  await page.locator('.vmodal #imp-go').click();
  await expect(res).toContainText('1/4 dòng hợp lệ');
  for (const t of ['Mã hàng đã có số dư ở kho này', 'Mã Sloc không có trong danh mục kho.', 'Số dư phải là số không âm.', 'Ngày chốt số dư phải đúng định dạng DD/MM/YYYY.']) await expect(res).toContainText(t);
  await page.locator('.vmodal #imp-ok').click();
  expect(await page.evaluate(() => (Qlts.db().ton0.find((t) => t.kho === 'Kho vật tư linh kiện — Láng Hòa Lạc' && t.mcode === 'PK-RF-0107') || {}).qty)).toBe(120);
  expect(page.errors).toEqual([]);
});

test('Review 10/12 #633, #636, #638: hàng hóa có Part number / Hãng sản xuất và xuất xứ / Số serial; phiếu mượn điền sẵn khi chọn mã hàng; Bổ sung phụ lục phiếu mượn', async ({ page }) => {
  await fresh(page, '#/qlts/hang-hoa');
  await as(page, 'thukho');
  const head = page.locator('main .vtable thead');
  for (const t of ['Part number / Ký mã hiệu NSX', 'Hãng sản xuất và xuất xứ', 'Số serial']) await expect(head).toContainText(t);
  await page.locator('#qhang-kw').fill('Keysight N9020B');
  await page.locator('#qhang-kw').press('Enter');
  const row = page.locator('main .vtable tbody tr', { hasText: 'TB-DO-0207' });
  await expect(row).toContainText('N9020B-526');
  await expect(row).toContainText('Keysight Technologies — Malaysia');
  await page.locator('[data-qlts-hedit="TB-DO-0207"]').click();
  await page.locator('.vmodal [data-qc="serial"]').fill('MY59441207, MY59441208');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(row).toContainText('MY59441207, MY59441208');
  // #636: phiếu mượn — 3 cột mới, chọn mã hàng điền sẵn Part number, Hãng sản xuất và xuất xứ (Số serial nhập theo phiếu)
  await go(page, 'qlts/muon-tra/create');
  const fh = page.locator('form[data-qlts-form] .vtable thead').first();
  for (const t of ['Part number / Ký mã hiệu NSX', 'Hãng sản xuất và xuất xứ', 'Số serial']) await expect(fh).toContainText(t);
  await line(page, 0, 'mcode').fill('TB-DO-0207');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'mfr')).toHaveValue('N9020B-526');
  await expect(line(page, 0, 'maker')).toHaveValue('Keysight Technologies — Malaysia');
  await expect(line(page, 0, 'serial')).toHaveValue('');
  // #638: Bổ sung phụ lục ở phiếu mượn đã duyệt, chưa đóng
  const code = await page.evaluate(() => Qlts.db().mt.find((x) => x.appr && x.appr.st === 'OK' && !x.closed && !(x.annex || []).length).code);
  const cap = () => page.evaluate((c) => Qlts.mtLines(Qlts.db().mt.find((x) => x.code === c)).reduce((a, l) => a + l.cap, 0), code);
  const before = await cap();
  await go(page, 'qlts/muon-tra/' + code);
  await page.locator(`[data-qlts-annex="mt:${code}"]`).click();
  await page.locator('.vmodal [data-qlts-an-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-an-re]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-an-r]').fill('Đơn vị cần thêm thiết bị cho đợt đo kiểm thứ hai');
  await page.locator('.vmodal [data-qlts-an-q]').first().fill('2');
  await page.locator('.vmodal [data-qlts-an-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('main .vcard:has(h3:text-is("Phụ lục bổ sung"))')).toContainText('PL-01');
  expect(await cap()).toBe(before + 2);
  await page.getByRole('tab', { name: 'Danh mục hàng hoá' }).click();
  await expect(page.locator('main .vtable thead').last()).toContainText('SL phụ lục');
  await expect(page.locator('main .vtable tbody').last()).toContainText('+2');
  expect(page.errors).toEqual([]);
});
test('T127 (D-194): trường theo Tool Rà soát tồn kho — hàng hóa (Loại hạch toán, Mã hệ thống cũ, Mã tương đương), kho (Plant), dòng hàng phiếu mượn / lấy hàng trước / ký gửi', async ({ page }) => {
  await fresh(page, '#/qlts/hang-hoa');
  await as(page, 'thukho');
  const head = page.locator('main .vtable thead');
  for (const t of ['Loại hạch toán', 'Mã hệ thống cũ', 'Mã tương đương']) await expect(head).toContainText(t);
  // Tìm theo mã hệ thống cũ
  await page.locator('#qhang-kw').fill('RSTK-000207');
  await page.locator('#qhang-kw').press('Enter');
  const row = page.locator('main .vtable tbody tr', { hasText: 'TB-DO-0207' });
  await expect(row).toContainText('ZRD1 — Tài sản cố định');
  await page.locator('[data-qlts-hedit="TB-DO-0207"]').click();
  await pick(page, 'qcat-acct', 'ZRD2');
  await page.locator('.vmodal [data-qc="eq"]').fill('tb-do-0208, TB-DO-0207');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Mã tương đương không được trùng mã hàng.');
  await page.locator('.vmodal [data-qc="eq"]').fill('tb-do-0208, TB-DO-0209, tb-do-0208');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(row).toContainText('ZRD2 — Công cụ dụng cụ');
  await expect(row).toContainText('TB-DO-0208, TB-DO-0209');
  // Nhập Excel hàng hóa: Loại hạch toán ngoài danh mục báo lỗi; dòng hợp lệ ghi Loại hạch toán, Mã hệ thống cũ, Mã tương đương
  await page.locator('[data-qlts-himp]').click();
  await page.locator('.vmodal [data-imp-zone]').click();
  await page.locator('.vmodal #imp-go').click();
  await expect(page.locator('.vmodal [data-sx-imp]')).toContainText('Loại hạch toán không có trong danh mục.');
  await page.locator('.vmodal #imp-ok').click();
  expect(await page.evaluate(() => { const h = Qlts.db().hang.find((z) => z.code === 'PK-ANT-0150'); return [h.acct, h.legacy, h.eq]; })).toEqual(['ZRD1 — Tài sản cố định', 'RSTK-000150', 'PK-ANT-0151']);
  // Kho: Plant
  await go(page, 'qlts/kho/create');
  await page.locator('[data-qf="code"]').fill('KHO-HL-09');
  await page.locator('[data-qf="name"]').fill('Kho thử nghiệm Plant — Hòa Lạc');
  await pick(page, 'qf-type', 'Kho tổng');
  await page.locator('[data-qf="plant"]').fill('1100');
  await page.locator('[data-qf="sap"]').fill('1100-HL09');
  await page.locator('[data-qf="addr"]').fill('Khu Công nghệ cao Hòa Lạc');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/kho\/KHO-HL-09$/);
  await expect(info(page)).toContainText('Plant');
  await expect(info(page)).toContainText('1100');
  await go(page, 'qlts/kho');
  await expect(page.locator('main .vtable thead')).toContainText('Plant');
  // Phiếu mượn: dòng hàng có Batch, WBS, Vị trí cụ thể, Trạng thái hàng hóa; Nhập Excel kiểm Trạng thái hàng hóa
  await go(page, 'qlts/muon-tra/create');
  const fh = page.locator('form[data-qlts-form] .vtable thead').first();
  for (const t of ['Batch (số lô)', 'Mã WBS', 'Vị trí cụ thể', 'Trạng thái hàng hóa']) await expect(fh).toContainText(t);
  await expect(fh).not.toContainText('Số hợp đồng');
  await pick(page, 'ql-0-ast', 'Đã qua sử dụng');
  expect(await page.locator('[data-vsel="ql-0-ast"]').textContent()).toContain('Đã qua sử dụng');
  await page.locator('[data-qlts-imp]').click();
  await page.locator('.vmodal [data-imp-zone]').click();
  await page.locator('.vmodal #imp-go').click();
  await expect(page.locator('.vmodal [data-sx-imp]')).toContainText('Trạng thái hàng hóa không có trong danh mục.');
  await page.locator('.vmodal #imp-ok').click();
  const batches = await page.locator('form[data-qlts-form] [data-ql$=":batch"]').evaluateAll((els) => els.map((e) => e.value));
  expect(batches).toContain('LOT-2611-07');
  // Lấy hàng trước: chỉ Batch, WBS; ký gửi: thêm Số hợp đồng
  await go(page, 'qlts/lay-truoc/create');
  const lh = page.locator('form[data-qlts-form] .vtable thead').first();
  for (const t of ['Batch (số lô)', 'Mã WBS']) await expect(lh).toContainText(t);
  for (const t of ['Vị trí cụ thể', 'Trạng thái hàng hóa']) await expect(lh).not.toContainText(t);
  await go(page, 'qlts/ky-gui/create');
  const kh = page.locator('form[data-qlts-form] .vtable thead').first();
  for (const t of ['Batch (số lô)', 'Mã WBS', 'Số hợp đồng', 'Vị trí cụ thể', 'Trạng thái hàng hóa']) await expect(kh).toContainText(t);
  // Chi tiết phiếu ký gửi hiện giá trị trường mới
  const kg = await page.evaluate(() => { const x = Qlts.db().kg[0]; Object.assign(x.lines[0], { batch: 'LOT-2612-09', hd: 'HĐ 125/2026/VHT-RIT', loc: 'Khu B — dãy 4', ast: 'Mới' }); return x.code; });
  await go(page, 'qlts/ky-gui/' + kg);
  await page.getByRole('tab', { name: 'Danh mục hàng hoá' }).click();
  const kt = page.locator('main .vtable').filter({ hasText: 'SL ký gửi' }).first();
  for (const t of ['LOT-2612-09', 'HĐ 125/2026/VHT-RIT', 'Khu B — dãy 4', 'Mới']) await expect(kt).toContainText(t);
  expect(page.errors).toEqual([]);
});

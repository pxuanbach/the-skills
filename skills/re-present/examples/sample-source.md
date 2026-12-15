# Báo cáo hiệu năng API nền tảng Orbit Shop, tháng 11/2026

> Ví dụ minh họa cho skill re-present. Mọi số liệu là dữ liệu giả lập.

## 1. Phạm vi và nguồn dữ liệu

Báo cáo này tổng hợp hiệu năng của nền tảng Orbit Shop (dữ liệu giả lập dùng làm ví dụ) trong 30 ngày, từ 01/11/2026 đến 30/11/2026. Phạm vi gồm 42 endpoint thuộc 6 service: checkout, catalog, search, account, inventory và notify. Tổng lưu lượng trong kỳ là 1,84 tỷ request.

Dữ liệu được lấy từ hệ thống APM, log của API gateway và bảng chi phí hạ tầng hằng tháng. Các chỉ số độ trễ được tính ở phía gateway, nên đã bao gồm thời gian mạng nội bộ giữa gateway và service.

## 2. Phương pháp tính

Độ trễ p50 và p95 được tính theo từng endpoint trên toàn bộ request trong kỳ, không lấy trung bình của các giá trị theo ngày. Tỷ lệ lỗi là số response 5xx chia cho tổng request; các response 4xx không được tính là lỗi vì phần lớn do client gửi sai dữ liệu.

SLO hiện hành của nền tảng là: p95 toàn hệ thống dưới 350 ms và tỷ lệ lỗi dưới 0,5%. Hai ngưỡng này được dùng để đánh giá đạt hay không đạt trong các phần sau.

## 3. Độ trễ

p95 toàn hệ thống trong tháng 11 là 412 ms, tăng so với 287 ms của tháng 10, tức tăng 43,6%. Mức này vượt SLO 350 ms. p50 toàn hệ thống gần như không đổi, từ 74 ms lên 79 ms, cho thấy phần lớn request vẫn nhanh và vấn đề tập trung ở phần đuôi.

Diễn biến p95 theo tuần: tuần 44 là 291 ms, tuần 45 là 318 ms, tuần 46 là 356 ms, tuần 47 là 398 ms và tuần 48 là 412 ms. Độ trễ tăng đều qua từng tuần chứ không nhảy vọt tại một thời điểm.

Năm endpoint chậm nhất theo p95 là POST /payment/confirm (1840 ms), GET /search (1260 ms), POST /checkout (1120 ms), GET /search/facets (980 ms) và POST /stock/reserve (910 ms). Năm endpoint này chiếm 61% tổng thời gian chờ của người dùng trong kỳ, dù chỉ chiếm 12% số request.

Phân tích trace cho thấy POST /payment/confirm dành phần lớn thời gian chờ phản hồi từ cổng thanh toán bên ngoài. GET /search và GET /search/facets chậm hơn rõ rệt sau khi chỉ mục sản phẩm tăng từ 1,2 triệu lên 1,9 triệu mục trong tháng.

## 4. Tỷ lệ lỗi

Tỷ lệ lỗi toàn hệ thống là 0,82%, vượt SLO 0,5%. Tháng 10 con số này là 0,41%. Service checkout có tỷ lệ lỗi cao nhất với 2,4%, tiếp theo là inventory với 1,1%. Bốn service còn lại đều dưới 0,3%.

Phần lớn lỗi của checkout đến từ POST /payment/confirm (2,9%) và POST /checkout (2,1%). Mã lỗi phổ biến nhất là 504 Gateway Timeout, chiếm 68% số lỗi của checkout. Timeout hiện được đặt ở 2000 ms cho mọi lời gọi tới cổng thanh toán.

Ở inventory, lỗi chủ yếu đến từ POST /stock/reserve (1,7%) với mã 409 Conflict bị gateway chuyển thành 500 khi hai đơn hàng cùng giữ một SKU.

## 5. Sự cố trong kỳ

Ngày 06/11: service search mất kết nối tới cụm chỉ mục trong 47 phút. Trong thời gian này log của search không được ghi đầy đủ.

Ngày 14/11: cổng thanh toán bên ngoài suy giảm trong 2 giờ 10 phút, tỷ lệ lỗi của POST /payment/confirm lên tới 18% trong khung giờ này.

Ngày 27/11 (Black Friday): lưu lượng đạt đỉnh 3,1 lần mức trung bình ngày. Hệ thống không sập, nhưng p95 của checkout lên 2350 ms trong 3 giờ cao điểm.

## 6. Chi phí hạ tầng

Chi phí hạ tầng tháng 11 là 18.400 USD, tăng 12% so với tháng 10. Phần tăng chủ yếu đến từ cụm tìm kiếm (thêm 2 node) và băng thông trong đợt Black Friday. Chi phí theo service: search 6.300 USD, checkout 4.100 USD, catalog 3.200 USD, inventory 2.300 USD, account 1.500 USD và notify 1.000 USD.

## 7. Khuyến nghị

Thứ nhất, tách lời gọi cổng thanh toán khỏi luồng đồng bộ của POST /payment/confirm: trả kết quả tạm cho client và xác nhận qua webhook, kèm retry có giới hạn. Việc này dự kiến giảm đáng kể cả p95 lẫn lỗi 504 của checkout.

Thứ hai, đánh giá lại cấu hình chỉ mục tìm kiếm sau khi số mục tăng lên 1,9 triệu: xem xét phân mảnh lại, cache kết quả facet phổ biến và giới hạn số facet trả về mặc định.

Thứ ba, sửa ánh xạ lỗi ở gateway để 409 Conflict của POST /stock/reserve được trả đúng mã cho client thay vì 500, đồng thời thêm cơ chế khóa lạc quan khi giữ hàng.

Thứ tư, chạy kiểm thử tải trước các đợt khuyến mãi lớn với hệ số ít nhất 3,5 lần lưu lượng trung bình, dựa trên mức đỉnh 3,1 lần của Black Friday năm nay.

## 8. Hạn chế của báo cáo

Log của service search thiếu khoảng 47 phút trong sự cố ngày 06/11, nên số liệu của search trong ngày này có thể thấp hơn thực tế. Báo cáo không có dữ liệu độ trễ phía trình duyệt hoặc ứng dụng di động, nên chưa phản ánh trải nghiệm thực của người dùng cuối. Mức giảm dự kiến của các khuyến nghị là ước tính định tính, chưa được kiểm chứng bằng thử nghiệm.

## Phụ lục A. Số liệu theo endpoint

| Service | Endpoint | Request/ngày (nghìn) | p50 (ms) | p95 (ms) | Lỗi (%) |
|---|---|---|---|---|---|
| checkout | POST /cart/items | 545 | 18 | 64 | 0.13 |
| checkout | GET /cart | 1845 | 84 | 248 | 0.15 |
| checkout | POST /checkout | 1852 | 290 | 1120 | 2.1 |
| checkout | POST /payment/intent | 2000 | 67 | 214 | 0.29 |
| checkout | POST /payment/confirm | 621 | 380 | 1840 | 2.9 |
| checkout | GET /orders/{id} | 169 | 52 | 168 | 0.31 |
| checkout | POST /coupons/apply | 1978 | 80 | 228 | 0.42 |
| catalog | GET /products | 1692 | 29 | 85 | 0.42 |
| catalog | GET /products/{id} | 2220 | 76 | 230 | 0.41 |
| catalog | GET /categories | 837 | 52 | 137 | 0.38 |
| catalog | GET /products/{id}/reviews | 748 | 32 | 82 | 0.19 |
| catalog | GET /brands | 2147 | 102 | 305 | 0.33 |
| catalog | GET /collections/{slug} | 1261 | 23 | 58 | 0.25 |
| catalog | GET /products/{id}/related | 172 | 56 | 135 | 0.41 |
| search | GET /search | 917 | 210 | 1260 | 0.6 |
| search | GET /search/suggest | 1276 | 49 | 155 | 0.42 |
| search | GET /search/facets | 437 | 180 | 980 | 0.4 |
| search | POST /search/log | 1057 | 55 | 140 | 0.16 |
| search | GET /search/trending | 600 | 48 | 142 | 0.28 |
| search | GET /search/recent | 1564 | 100 | 283 | 0.39 |
| search | GET /search/spell | 1694 | 75 | 219 | 0.23 |
| account | POST /auth/login | 643 | 103 | 282 | 0.32 |
| account | POST /auth/refresh | 979 | 71 | 189 | 0.15 |
| account | GET /me | 2006 | 90 | 315 | 0.05 |
| account | PATCH /me | 227 | 25 | 69 | 0.07 |
| account | GET /me/addresses | 386 | 108 | 265 | 0.28 |
| account | POST /me/addresses | 2252 | 59 | 180 | 0.06 |
| account | POST /auth/logout | 2219 | 98 | 345 | 0.4 |
| inventory | GET /stock/{sku} | 636 | 87 | 221 | 0 |
| inventory | POST /stock/reserve | 222 | 150 | 910 | 1.7 |
| inventory | POST /stock/release | 1819 | 18 | 56 | 0.1 |
| inventory | GET /warehouses | 2157 | 62 | 198 | 0.11 |
| inventory | GET /stock/batch | 324 | 39 | 105 | 0.4 |
| inventory | POST /stock/sync | 1569 | 62 | 130 | 0.41 |
| inventory | GET /stock/alerts | 492 | 101 | 215 | 0.41 |
| notify | POST /notify/email | 679 | 105 | 315 | 0.31 |
| notify | POST /notify/push | 166 | 38 | 93 | 0.25 |
| notify | GET /notify/prefs | 1236 | 87 | 280 | 0.32 |
| notify | PATCH /notify/prefs | 354 | 21 | 48 | 0.41 |
| notify | POST /notify/sms | 2160 | 80 | 282 | 0.02 |
| notify | GET /notify/history | 1876 | 96 | 354 | 0.43 |
| notify | POST /notify/webhook | 2157 | 56 | 140 | 0.33 |

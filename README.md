# SeatLock

> **Một chiếc ghế không bao giờ được bán hai lần — kể cả khi nhiều người cùng bấm mua tại một thời điểm.**

SeatLock là dự án cá nhân full-stack mô phỏng luồng đặt vé sự kiện: **tìm sự kiện → chọn ghế → giữ ghế → thanh toán → quản lý booking**. Trọng tâm của dự án không phải CRUD mà là xử lý **tranh chấp đồng thời** và **tính idempotent của thanh toán** — hai chỗ rất dễ sinh lỗi trong hệ thống bán vé thực tế.

![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0B1F2A)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

> **Lưu ý:** Đây là portfolio/learning project. Thanh toán đang được mô phỏng, dự án chưa được triển khai cho production.

## Tóm tắt nhanh

| | |
|---|---|
| **Vai trò** | Dự án cá nhân — full-stack (backend, frontend, testing, Docker, CI) |
| **Bài toán** | Đặt ghế đồng thời, giữ ghế tạm thời, chống thanh toán trùng |
| **Giải pháp chính** | Redis seat hold + Lua, optimistic/pessimistic locking, scheduled expiry, `Idempotency-Key` |
| **Bằng chứng** | 108 test pass; test 30 luồng tranh 1 ghế: chiến lược an toàn cho đúng 1 thành công, 29 nhận `409`; chiến lược `NAIVE` tái hiện bug bán trùng |
| **Trạng thái** | Chạy local bằng Docker Compose, có UI, Swagger UI và GitHub Actions CI |

## Điểm nhấn kỹ thuật

- **Chống bán trùng ghế ở hai lớp:** Redis giữ ghế tạm thời bằng TTL và Lua script atomic; PostgreSQL là source of truth với transaction và locking. Redis lỗi thì vẫn fallback về database locking.
- **So sánh ba chiến lược locking:** `NAIVE` để tái hiện bug double booking, `OPTIMISTIC` dùng `@Version` (mặc định), `PESSIMISTIC` dùng `SELECT ... FOR UPDATE` theo thứ tự id để tránh deadlock.
- **Thanh toán idempotent:** bắt buộc `Idempotency-Key`, lưu request hash SHA-256, trả lại đúng response cũ khi retry, và có partial unique index ở database để chặn việc một booking bị thanh toán thành công hai lần.
- **Tự động giải phóng ghế hết hạn:** scheduled job chạy mỗi 30 giây, dùng `FOR UPDATE SKIP LOCKED` để nhiều instance không xử lý trùng.
- **Bảo mật và lỗi nhất quán:** JWT HS256, BCrypt, phân quyền `USER`/`ADMIN`, DTO cho mọi request/response, lỗi theo chuẩn RFC 9457 Problem Detail.
- **UI hoàn chỉnh:** React 19 + TypeScript + Tailwind CSS, có countdown giữ ghế, polling trạng thái ghế, xử lý `409` khi ghế vừa bị người khác giữ, responsive đến 390px.
- **Kiểm thử thực tế:** unit test bằng Mockito; integration test với PostgreSQL/Redis thật qua Testcontainers; concurrency test dùng `CountDownLatch`.

## Bài toán cốt lõi: làm sao để không bán trùng ghế?

Đặt ghế là một thao tác **check-then-act**: đọc ghế → kiểm tra còn trống → đánh dấu đã giữ. Nếu hai request chạy cùng lúc, cả hai có thể cùng vượt qua bước kiểm tra trước khi request kia kịp ghi dữ liệu.

SeatLock cài đặt song song ba chiến lược trong `SeatReserver` để có thể so sánh và chứng minh bằng test:

| Chiến lược | Cách hoạt động | Khi nhiều request tranh cùng một ghế |
|---|---|---|
| `NAIVE` (chỉ để demo) | Đọc, kiểm tra rồi bulk update bỏ qua version | **Bán trùng** |
| `OPTIMISTIC` (mặc định) | `@Version`; update có điều kiện `WHERE id = ? AND version = ?` | 1 request thắng, còn lại nhận `409` |
| `PESSIMISTIC` | `SELECT ... FOR UPDATE`, khóa các ghế theo thứ tự id | 1 request thắng, còn lại chờ rồi nhận `409` |

Kết quả thực tế từ `BookingConcurrencyIntegrationTest` — 30 luồng cùng được thả ra một lúc bằng `CountDownLatch`:

```text
NAIVE        10 booking cùng trỏ tới 1 ghế (double booking)
OPTIMISTIC    1 thành công, 29 nhận 409
PESSIMISTIC   1 thành công, 29 nhận 409
```

Ngoài ra còn có test cho các request nhiều ghế chồng lấn nhau (ví dụ `{1,2}`, `{2,3}`, ...) và test race condition qua HTTP: đúng một request nhận `201`, tất cả request còn lại nhận `409`.

**Trade-off:** optimistic locking không giữ khóa database và fail nhanh, phù hợp với transaction ngắn và mức tranh chấp vừa phải. Pessimistic locking tuần tự hóa các dòng "hot", tránh làm lại việc nhưng giữ row lock và connection trong lúc chờ. Có thể đổi chiến lược bằng biến môi trường `BOOKING_LOCKING_STRATEGY`.

## Kiến trúc

```mermaid
flowchart LR
    ui["React UI<br/>Vite + TypeScript"] -->|REST + JWT| api

    subgraph app["Spring Boot application"]
        api["Controllers<br/>DTO + validation"] --> svc["BookingService<br/>orchestrator"]
        svc --> writer["BookingWriter<br/>transaction"]
        writer --> repo["Repositories<br/>Spring Data JPA"]
        job["BookingExpiryJob<br/>@Scheduled"] --> expiry["BookingExpiryService<br/>FOR UPDATE SKIP LOCKED"]
        expiry --> repo
    end

    svc -->|"seat holds + TTL (Lua)"| redis[(Redis)]
    repo -->|"locking + constraints"| pg[(PostgreSQL<br/>Flyway migrations)]
```

Code theo kiến trúc phân lớp `controller → service → repository → entity`, tách thêm `dto`, `exception`, `config`, `security`. Entity không bao giờ được trả trực tiếp ra ngoài; mọi request/response đều dùng DTO record.

### Luồng đặt ghế

```mermaid
sequenceDiagram
    participant C as Client
    participant S as BookingService
    participant R as Redis
    participant W as BookingWriter (transaction)
    participant DB as PostgreSQL

    C->>S: POST /api/v1/bookings {eventId, seatIds}
    S->>R: giữ tất cả ghế bằng Lua (all-or-nothing, TTL 10 phút)
    alt Có ghế đã bị giữ
        R-->>S: từ chối
        S-->>C: 409 — chưa mở transaction database
    else Giữ được ghế (hoặc Redis không khả dụng)
        S->>W: tạo booking
        W->>DB: transaction + lock/version check ghế
        alt Database phát hiện conflict
            W-->>S: conflict
            S->>R: nhả các hold vừa giữ
            S-->>C: 409
        else Thành công
            W-->>S: booking PENDING
            S-->>C: 201
        end
    end
```

Một booking đi qua các trạng thái: `PENDING → CONFIRMED` khi thanh toán thành công, `CANCELLED` khi người dùng hủy, hoặc `EXPIRED` khi hết thời gian giữ ghế. Khi hủy/hết hạn, ghế được đưa về `AVAILABLE`.

### Redis seat hold

Trước khi chạm tới PostgreSQL, `SeatHoldService` giữ từng ghế bằng một key Redis có TTL và một token ngẫu nhiên. Một Lua script đảm bảo thao tác giữ nhiều ghế là **all-or-nothing**: hoặc giữ được tất cả, hoặc không giữ ghế nào. Nếu có ghế đã bị người khác giữ, request nhận `409` ngay mà không cần mở transaction database.

Điểm quan trọng: **Redis chỉ là lớp tối ưu, không phải source of truth**.

- Database step lỗi → hold trong Redis được nhả lại.
- Hủy booking → nhả hold nếu đúng token sở hữu.
- Redis không truy cập được → booking vẫn đúng nhờ database locking, nhưng mỗi request phải chờ timeout Redis 2 giây trước khi fallback.

### Giải phóng ghế hết hạn

Redis tự xóa key khi hết TTL, nhưng database vẫn cần được cập nhật. `BookingExpiryJob` chạy mỗi 30 giây, tìm các booking `PENDING` đã quá hạn và chuyển sang `EXPIRED`, đồng thời trả ghế về `AVAILABLE`. Job dùng `FOR UPDATE SKIP LOCKED` để bỏ qua các dòng đang được transaction khác xử lý thay vì phải chờ.

Trong khoảng từ lúc hold hết hạn đến lần chạy job tiếp theo (tối đa 30 giây), ghế vẫn đang là `HELD` trong database và request mới sẽ nhận `409`.

### Thanh toán idempotent

`POST /api/v1/bookings/{id}/pay` yêu cầu header `Idempotency-Key`. Mục tiêu: người dùng bấm đúp hoặc client tự retry sẽ không bị trừ tiền hai lần.

- Booking row được khóa bằng `SELECT ... FOR UPDATE`, nên các retry đồng thời cho cùng booking được xử lý lần lượt.
- Nếu key đã được dùng, hệ thống trả lại đúng status và body cũ kèm header `Idempotent-Replayed: true`.
- Dùng lại key cho request khác (booking khác hoặc phương thức thanh toán khác) → `422`, phát hiện qua SHA-256 request hash.
- Partial unique index `UNIQUE (booking_id) WHERE status = 'SUCCEEDED'` đảm bảo ở tầng database rằng một booking không thể được thanh toán thành công hai lần.

Payment đang được mô phỏng bởi `SimulatedPaymentGateway`: `pm_card_declined` và `pm_card_insufficient_funds` sẽ thất bại, các phương thức khác thành công. Payment thất bại giữ booking ở `PENDING` để người dùng thử lại với key mới cho đến khi hết hạn giữ ghế.

`PaymentConcurrencyIntegrationTest` gửi 10 request đồng thời với cùng key (chỉ tạo một payment, response giống nhau) và với các key khác nhau (đúng 1 thành công, 9 nhận `409`).

## Giao diện

### Ảnh chụp giao diện

| Trang chủ | Chọn ghế |
|:---:|:---:|
| ![Trang chủ SeatLock](docs/screenshots/01-home.png) | ![Chọn ghế](docs/screenshots/02-seat-selection.png) |
| **Thanh toán & giữ ghế** | **Vé của tôi sau khi thanh toán** |
| ![Thanh toán](docs/screenshots/03-checkout.png) | ![Vé của tôi](docs/screenshots/04-bookings.png) |

Ảnh chụp từ app chạy local với dữ liệu demo.

UI nằm trong `frontend/` và được build vào image Spring Boot khi chạy Docker Compose:

- **Trang chủ:** danh sách sự kiện, tìm kiếm và lọc.
- **Chi tiết sự kiện:** thông tin sự kiện, thống kê ghế còn trống.
- **Chọn ghế:** sơ đồ ghế theo khu vực/hàng, cập nhật trạng thái mỗi 5 giây, tối đa 10 ghế mỗi booking, xử lý conflict `409`.
- **Thanh toán:** countdown 10 phút, chọn phương thức thanh toán mô phỏng, xử lý thành công/thất bại và retry.
- **Booking của tôi:** xem danh sách, thanh toán hoặc hủy booking.
- **Xác thực:** modal đăng nhập/đăng ký, JWT lưu trong `localStorage`.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 17, Spring Boot 4 (Web MVC, Data JPA, Validation, Security) |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, React Router |
| Database | PostgreSQL 17, Flyway (`ddl-auto: validate`) |
| Cache / seat hold | Redis 7 |
| Security | JWT HS256, BCrypt, phân quyền `USER` / `ADMIN` |
| Testing | JUnit 5, Mockito, AssertJ, Spring Boot Test, Testcontainers |
| Hạ tầng | Docker multi-stage build, Docker Compose, GitHub Actions |
| Tài liệu API | springdoc-openapi, Swagger UI |

## Chạy thử local

**Yêu cầu:** Docker. Nếu muốn chạy backend/frontend ngoài container thì cần thêm Java 17 và Node 24+.

```bash
cp .env.example .env

# Tạo JWT_SECRET (tối thiểu 32 byte) rồi điền vào .env
openssl rand -base64 48

docker compose up -d --build
curl http://localhost:8080/actuator/health

# Tạo dữ liệu mẫu: venue, event, sơ đồ ghế
python3 scripts/seed_demo.py
```

Sau khi chạy:

- Web UI: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Health check: `http://localhost:8080/actuator/health`

Nếu cổng `6379` trên máy đang được dùng bởi Redis khác, đổi `REDIS_PORT` trong `.env` (ví dụ `6380`) trước khi chạy Compose.

### Chạy development không dùng container cho app

Backend:

```bash
cp .env.example .env
docker compose up -d postgres redis
./mvnw spring-boot:run
```

Frontend (terminal khác):

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173, /api được proxy sang :8080
```

## Kiểm thử

```bash
./mvnw test
```

Docker cần đang chạy để Testcontainers khởi tạo PostgreSQL và Redis thật.

- **Unit test:** business rule với Mockito, không dựng Spring context.
- **Integration test:** full context + MockMvc + PostgreSQL/Redis thật qua Testcontainers.
- **Concurrency test:** 30 luồng dùng `CountDownLatch` để tạo race condition và kiểm tra kết quả trực tiếp trong database.

Hiện có **108 test**, tất cả đều pass. GitHub Actions chạy `./mvnw -B verify` và build Docker image trên mỗi push vào `main` và mỗi pull request.

## API và tài liệu

Swagger UI: `http://localhost:8080/swagger-ui.html`

Các nhóm endpoint chính:

<details>
<summary>Xem danh sách endpoint</summary>

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/auth/register` | Tạo tài khoản `USER` |
| POST | `/api/v1/auth/login` | Lấy JWT access token |
| GET | `/api/v1/venues`, `/api/v1/venues/{id}` | Xem venue (public) |
| POST/PUT/DELETE | `/api/v1/venues`, `/api/v1/venues/{id}` | Quản lý venue (`ADMIN`) |
| GET | `/api/v1/events`, `/api/v1/events/{id}` | Xem event (public) |
| POST/PUT | `/api/v1/events`, `/api/v1/events/{id}` | Quản lý event (`ADMIN`) |
| PATCH | `/api/v1/events/{id}/status` | Đổi trạng thái event (`ADMIN`) |
| POST | `/api/v1/events/{id}/seats` | Tạo sơ đồ ghế cho event `DRAFT` (`ADMIN`) |
| GET | `/api/v1/events/{id}/seats` | Xem ghế của event (public) |
| POST | `/api/v1/bookings` | Giữ tối đa 10 ghế, tạo booking `PENDING` |
| GET | `/api/v1/bookings/me`, `/api/v1/bookings/{id}` | Xem booking của chính mình |
| POST | `/api/v1/bookings/{id}/pay` | Thanh toán mô phỏng, yêu cầu `Idempotency-Key` |
| POST | `/api/v1/bookings/{id}/cancel` | Hủy booking `PENDING` và nhả ghế |

</details>

Quyền truy cập: public với auth và các API đọc catalog; `ADMIN` cho thao tác ghi catalog; người dùng đã đăng nhập cho booking/payment. Thiếu token trả `401`, sai role trả `403`, truy cập booking của người khác trả `404` để tránh lộ dữ liệu.

Lỗi trả về theo chuẩn [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) Problem Detail. Lỗi validation liệt kê từng field không hợp lệ.

## Hạn chế và hướng phát triển

- Thanh toán chỉ là mô phỏng. Với payment provider thật, lời gọi ra bên ngoài nên tách khỏi database transaction (pending record + provider idempotency key hoặc webhook).
- Access token chưa có refresh token hoặc cơ chế thu hồi trước khi hết hạn.
- Khi Redis down, mỗi request phải chờ timeout 2 giây; có thể thêm circuit breaker để tránh độ trễ này.
- Chưa có rate limiting, metrics export hoặc structured logging.
- Chưa deploy public; dự án đang chạy local bằng Docker Compose.

## Điều tôi muốn nhà tuyển dụng thấy

Điểm chính của SeatLock không phải là số lượng endpoint, mà là cách xử lý các tình huống dễ sai trong hệ thống thật: **race condition, retry, timeout, rollback và đảm bảo dữ liệu nhất quán giữa Redis và PostgreSQL**. Các quyết định kỹ thuật đều được kiểm chứng bằng test có thể chạy lại, thay vì chỉ mô tả trên giấy.

## License

MIT — xem file [LICENSE](LICENSE).

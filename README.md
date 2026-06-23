# RiceMoto Backend

REST API backend cho ứng dụng quản lý chi phí xe máy **RiceMoto**.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | NestJS 11 + Fastify |
| Database | PostgreSQL 16 (Prisma ORM) |
| Cache / Queue | Redis 7 + BullMQ |
| Auth | Firebase Auth + JWT |
| Storage | Supabase Storage |
| Push Notification | Firebase Cloud Messaging (FCM) |
| Export | PDFKit, json2csv |
| Deploy | Docker + Nginx (VPS Hostinger) |

---

## Modules

```
src/modules/
├── auth/           # Firebase auth, JWT issue/refresh, guest → account migration
├── users/          # Profile, notification preferences, account deletion
├── vehicles/       # CRUD xe, cập nhật odometer
├── expenses/       # Chi phí (xăng, phụ tùng, sửa chữa, giấy tờ)
├── reminders/      # Nhắc bảo dưỡng theo km hoặc ngày
├── reports/        # Thống kê chi phí theo thời gian
├── scan/           # Scan hoá đơn bằng AI (rate-limited)
├── export/         # Xuất PDF / CSV (BullMQ async)
├── notifications/  # In-app notifications
└── sharing/        # Chia sẻ xe, invite thành viên (OWNER/EDITOR/VIEWER)
```

---

## Data Models

- **User** — Firebase UID, phone, email, plan (FREE/PREMIUM), FCM token
- **Vehicle** — tên, hãng, biển số, odometer hiện tại
- **VehicleMember** — phân quyền thành viên trên xe
- **Expense** — loại chi phí, số tiền, km, lít xăng, hiệu suất nhiên liệu
- **Reminder** — nhắc theo km hoặc ngày, trạng thái (ACTIVE/DUE_SOON/OVERDUE/COMPLETED)
- **Invitation** — mời thành viên qua phone/email, có token + expiry
- **Notification** — push + in-app
- **ScanUsage** — đếm lượt scan theo tháng (giới hạn FREE plan)

---

## Getting Started

### 1. Prerequisites

- Node.js 20+
- Docker + Docker Compose

### 2. Clone & cài dependencies

```bash
git clone https://github.com/asctechsoft/RiceMoto_Backend.git
cd RiceMoto_Backend
npm install
```

### 3. Cấu hình môi trường

```bash
cp .env.example .env
# Chỉnh sửa .env với credentials thực
```

Các biến bắt buộc:

| Biến | Mô tả |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Secret ≥ 32 ký tự |
| `FIREBASE_SERVICE_ACCOUNT` | JSON string service account Firebase |
| `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` | Supabase storage |
| `SCAN_API_GATEWAY_URL` + `SCAN_API_KEY` | AI scan gateway |

### 4. Khởi động DB + Redis

```bash
docker-compose up -d
```

### 5. Migrate database

```bash
npx prisma migrate dev
npx prisma db seed    # seed dữ liệu mẫu (tuỳ chọn)
```

### 6. Chạy dev server

```bash
npm run start:dev
```

API chạy tại `http://localhost:3000/v1`

---

## Scripts

```bash
npm run start:dev     # dev với hot-reload
npm run build         # build production
npm run start:prod    # chạy bản build
npm run test          # unit tests
npm run test:cov      # test + coverage
```

---

## Deploy (Docker)

```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

Nginx reverse proxy cấu hình tại `nginx/api.conf`.

---

## Project Structure

```
src/
├── common/
│   ├── decorators/   # @CurrentUser, @Public, @Roles
│   ├── filters/      # Global HTTP exception filter
│   ├── guards/       # JWT, Role, Premium guards
│   ├── interceptors/ # Response transform
│   └── utils/        # Pagination helper
├── config/           # Firebase, Redis, Supabase config
├── prisma/           # PrismaModule + PrismaService
└── modules/          # Feature modules (xem bên trên)
```

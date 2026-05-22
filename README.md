# Live Stream Portal

Xem và quản lý kênh stream HLS m3u8.

## Deploy lên Vercel

1. Push code lên GitHub
2. Vào [vercel.com](https://vercel.com) → Import project → Chọn repository
3. Deploy!

## File cần thiết

```
├── index.html    # Trang xem kênh
├── admin.html    # Trang quản trị
├── app.js        # Logic ứng dụng
├── style.css     # Giao diện
└── README.md
```

## Lưu ý

Dữ liệu kênh được lưu trong **localStorage** của trình duyệt.
- Mỗi người dùng có danh sách kênh riêng
- Xóa cache sẽ mất dữ liệu

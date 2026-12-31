# web – Frontend Next.js

Xem hướng dẫn chạy, biến môi trường và kiến trúc ở [README gốc](../README.md).

```bash
npm run dev        # http://localhost:3000 (cần backend ở be/ đang chạy)
npm run typecheck && npm run lint && npm test && npm run build
```

## Phát hành

```bash
npm run cf:deploy  # build và đưa lên Worker didaudi-web-dev; chạy sau khi đã phát hành be/
```

Địa chỉ chính là https://didaudi.pages.dev. Dự án Pages này (`wrangler.jsonc` ở gốc repo, `pages/_worker.js`) chỉ chuyển tiếp tới Worker trên, nên push `main` không cập nhật nội dung web.

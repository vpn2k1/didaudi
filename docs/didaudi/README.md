# ĐiĐâuĐi — Product spec & Cobalt/Mango design

## Bản hiện hành: v2 (đề xuất, 24/12/2026)

Web đã làm pha 1 (31/12/2026). Pha 2 và app mobile chưa làm.

- [Đặc tả v2](./SPEC-V2.md): phạm vi, màn hình, cách tính giờ về, dữ liệu, bộ test và bảng chuyển từ v1.
- [Plan dữ liệu](./PLAN-DATA.md): 34 tỉnh, thành, nguồn được phép dùng, cách lấy giá và các bước.
- [Thiết kế v2](./design/DiDauDi-v2.pen): 10 màn mobile (390px), 3 màn desktop (1440px), 1 bảng trạng thái. Chỉ có giao diện sáng.
- [Ảnh xem trước](./design/v2/preview/): xem được mà không cần Pencil.

Tài nguyên trong `design/v2/`: Mít thu nhỏ từ gói `DiDauDi-Full`; ảnh vẽ xuất từ `web/public/illustrations`; nền bản đồ chụp từ style OpenFreeMap Liberty, © OpenMapTiles © OpenStreetMap contributors.

Phần bên dưới mô tả **v1**, giữ lại để tham khảo.

> **Design proposal, not implemented in the existing app.** Added 22 Dec 2026.

## Contents
- [Product, UX, business logic, data, API, phases and QA spec](./PRODUCT-SPEC.md)
- [Editable Pencil design (168 frames)](./design/DiDauDi-Cobalt.pen)
- [Screen inventory](./design/SCREENS.md)
- [Asset and preview handling](./design/ASSETS.md)

### Design scope
42 desktop and 42 mobile layouts, with light and dark variants (**168 frames total**). Brand: cobalt `#204BD9`, mango `#FFAE51`, mascot Mít (flying squirrel, orange scarf). Travel photos are bitmap assets; controls use vector SVG.

### Important: asset packaging
The .pen uses **relative bitmap paths** (including `./Mit.png` and `./asset*.jpg`). These images are distributed in the **original `DiDauDi-Full.zip` file in the ChatGPT conversation**, not committed to this public GitHub repository because its travel photographs came from third-party sites and their redistribution rights have not been cleared. For a fully illustrated local preview, download that ZIP, extract it to one folder and open the included `DiDauDi.pen` and `index.html` from that folder. For implementation, replace those photographs with properly licensed images and preserve attribution.

The committed design file is the exact editable .pen document and is intended for review of geometry, layers, typography, component organization and layout. Without local assets it may display missing bitmap images.

### Compatibility
The design was parsed by a compatible OpenPencil reader. Official Pencil CLI visual rendering was **not** verified because it requires authentication. Preview images previously generated from HTML are not equivalent to official Pencil rendering.

### Existing repo
This repository currently uses Next.js 15, React 19, Express and JSON-backed demo places. The spec proposes a future Workers/D1 architecture; **do not migrate automatically**. Follow [repository guidance](../../AGENTS.md) and [architecture](../../docs/ARCHITECTURE.md). Existing `web/`, `be/` and other app code are untouched.

### Next implementation tasks
1. Audit the visual layouts and accessibility in Pencil.
2. Replace all third-party travel photos with rights-cleared assets.
3. Map each flow to current Next.js pages and Express API, documenting divergences from the proposed spec.
4. Implement in phases F0–F3, using fixture-driven route and budget tests.

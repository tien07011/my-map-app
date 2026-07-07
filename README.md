# Demo render track trên MapLibre

Demo này so sánh 2 cách vẽ số lượng lớn track lên MapLibre:

- `/maplibre-layer`: dùng `symbol` layer gốc của MapLibre với GeoJSON source.
- `/canvas-overlay`: dùng một canvas HTML nằm phủ trên map và tự vẽ icon track.

Cả 2 demo đang dùng chung Redux store `tracks`, nên dataset được tạo một lần và tái sử dụng khi chuyển qua lại giữa 2 màn hình. Cách này giúp so sánh rendering trên cùng một tập dữ liệu.

## Chạy project

```bash
npm install
npm run dev
```

Build và lint:

```bash
npm run build
npm run lint
```

## Cách đo RAM

Ứng dụng có `MemoryMonitor` hiển thị `performance.memory` ở góc trái:

- `Used`: JS heap đang dùng.
- `Total`: JS heap trình duyệt đã cấp phát.
- `Limit`: giới hạn JS heap.

`performance.memory` hoạt động tốt nhất trên Chrome/Chromium. Khi benchmark, nên mở DevTools và chạy garbage collection thủ công trước khi ghi nhận số liệu nếu muốn so sánh ổn định hơn.

## Tối ưu RAM chung cho cả 2 phương án

Track store không còn lưu mỗi track như một object đầy đủ trong Redux entity adapter. Store hiện tại dùng packed/columnar storage:

- `ids`, `names` lưu riêng thành mảng.
- `types` dùng `Uint8Array`, với aircraft/vessel được mã hóa bằng số.
- `lat`, `lng`, `heading`, `speed`, `altitude` dùng `Float32Array`.
- `updatedAt` dùng `Float64Array`.
- `idToIndex` giữ map `id -> index` để update nhanh.
- `version` là tín hiệu để React/render biết dữ liệu đã thay đổi.

Lợi ích:

- Giảm object overhead của hàng nghìn track.
- Giảm việc lặp lại key string như `lat`, `lng`, `heading`, `speed` trên từng object.
- Renderer đọc trực tiếp theo index, hạn chế tạo object trung gian mới mỗi lần tick.
- `selectTrackEntities` và `selectTracks` vẫn còn để tương thích, nhưng không nên dùng trong render path nóng vì chúng sẽ unpack lại object.

## Tối ưu SVG icon dùng chung

Hai demo dùng chung module `src/demos/shared/trackIcons.ts` để xử lý icon máy bay và tàu:

- SVG chỉ được load một lần thông qua cached promise.
- SVG được rasterize về bitmap canvas kích thước runtime `24x24`.
- MapLibre layer lấy `ImageData` từ bitmap đã rasterize để `map.addImage(...)`.
- Canvas overlay dùng cùng bitmap đó để tạo rotated icon cache.

Cách này tránh việc mỗi renderer tự load SVG riêng, đồng thời tránh đưa SVG gốc 800px vào runtime khi chỉ cần icon nhỏ trên map.

## Phương án 1: MapLibre layer

File liên quan:

- `src/demos/maplibre-layer/MapLibreLayerDemo.tsx`
- `src/demos/maplibre-layer/tracksToGeoJson.ts`
- `src/demos/maplibre-layer/maplibreTrackLayer.ts`
- `src/demos/shared/trackIcons.ts`

Cách hoạt động:

- Store giữ dữ liệu track dạng packed.
- Mỗi tick, `tracksToGeoJson(tracks)` tạo `FeatureCollection`.
- MapLibre nhận GeoJSON qua `source.setData(...)`.
- MapLibre tự xử lý symbol placement, rotation, icon atlas và render bằng WebGL.

Tối ưu RAM đã áp dụng:

- Không dùng `selectTrackEntities`, tránh tạo object map `{ id: track }` mỗi lần update.
- `tracksToGeoJson` đọc trực tiếp từ typed arrays trong packed store.
- `type` chỉ được convert từ numeric code sang `"aircraft"`/`"vessel"` ở bước tạo GeoJSON, vì MapLibre style expression cần string property.
- Icon được add vào MapLibre từ bitmap cache chung, không load SVG riêng trong layer.

Điểm cần chú ý:

- GeoJSON bắt buộc tạo object `Feature` cho mỗi track, nên với 10.000+ track vẫn có allocation mới mỗi tick.
- `source.setData(...)` có thể làm MapLibre parse/clone lại GeoJSON nội bộ, nên RAM và CPU tăng theo số feature.
- Phương án này phù hợp khi cần tận dụng MapLibre layer system: style expression, filter, visibility, ordering, interaction với layer.

Hướng tối ưu tiếp theo nếu dataset rất lớn:

- Chỉ gọi `setData` khi có thay đổi thực sự, hoặc giảm tần suất update.
- Chỉ đưa track trong viewport vào GeoJSON source nếu không cần MapLibre quản lý toàn bộ dataset.
- Chia source theo loại track hoặc theo viewport tile/grid nếu cần kiểm soát phạm vi update nhỏ hơn.
- Nếu cần animation liên tục với số lượng rất lớn, cân nhắc custom WebGL layer để tránh tạo GeoJSON object mới mỗi tick.

## Phương án 2: Canvas overlay

File liên quan:

- `src/demos/canvas-overlay/CanvasOverlayDemo.tsx`
- `src/demos/canvas-overlay/drawTracksOnCanvas.ts`
- `src/demos/shared/trackIcons.ts`

Cách hoạt động:

- Canvas nằm phủ lên trên MapLibre map.
- Mỗi tick, app clear canvas và vẽ icon track bằng Canvas 2D.
- Trước khi vẽ, renderer lọc track theo map bounds và screen bounds.
- Icon được cache sẵn theo 360 hướng xoay để tránh rotate canvas cho từng track mỗi frame.

Tối ưu RAM đã áp dụng:

- Renderer đọc trực tiếp packed store, không tạo object track khi draw.
- Bounds filter chạy trước `map.project(...)`, tránh tính tọa độ màn hình cho track nằm ngoài viewport.
- `loadCanvasTrackImages` dùng bitmap cache chung rồi tạo rotated icon cache một lần, sau đó tái sử dụng.
- Khi user đang kéo map, draw được throttle khoảng 32ms để giảm áp lực render.

Điểm cần chú ý:

- Canvas overlay không cần tạo GeoJSON object mỗi tick, nên ít allocation hơn MapLibre layer trong animation liên tục.
- Icon cache 360 hướng cho 2 loại track tốn một phần RAM cố định, nhưng đổi lại giảm CPU và allocation lúc vẽ.
- Canvas chỉ là bitmap, không có sẵn feature hit-test/layer interaction như MapLibre.

Hướng tối ưu tiếp theo nếu dataset rất lớn:

- Giảm `ROTATION_BUCKETS` từ 360 xuống 120 hoặc 72 nếu chấp nhận hướng xoay ít mịn hơn.
- Dùng spatial index/grid để chỉ lặp qua track trong viewport thay vì scan toàn bộ mảng.
- Chỉ vẽ label/detail khi zoom cao, không vẽ tất cả thông tin ở zoom thấp.
- Nếu số track vượt quá mức Canvas 2D chịu tốt, chuyển sang WebGL instanced rendering.

## Nên chọn phương án nào?

Chọn MapLibre layer khi:

- Cần style/filter/hide/show bằng MapLibre layer.
- Cần event theo feature hoặc muốn tận dụng pipeline WebGL của MapLibre.
- Tần suất update không quá cao, hoặc số track vừa phải.

Chọn Canvas overlay khi:

- Cần animation/update liên tục mỗi giây hoặc nhanh hơn.
- Muốn giảm allocation do GeoJSON object.
- Chỉ cần vẽ icon/shape lên map, không cần layer interaction phức tạp.

Với bài toán tối ưu RAM, packed store là tối ưu nên giữ cho cả 2 cách. Khác biệt lớn nằm ở render path: MapLibre layer tốn allocation GeoJSON mỗi tick, còn Canvas overlay có RAM ổn định hơn nhưng phải tự xử lý vẽ và interaction.

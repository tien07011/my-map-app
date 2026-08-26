# Demo render track trên MapLibre

Demo này so sánh 2 cách vẽ số lượng lớn track lên MapLibre:

- `/maplibre-layer`: dùng MapLibre custom WebGL layer với binary GPU buffers.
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

Track store không còn lưu mỗi track như một object đầy đủ trong Redux entity adapter. Store hiện tại dùng packed/columnar storage và dữ liệu giả được sinh trong Web Worker để không khóa UI:

- `ids` dùng `Uint32Array`; `name` được suy ra từ id/type khi thực sự cần thay vì giữ 1 triệu string.
- `types` dùng `Uint8Array`, với aircraft/vessel được mã hóa bằng số.
- `lat`, `lng` dùng `Float32Array`.
- `heading`, `speed`, `altitude` dùng `Uint16Array`; heading giữ độ chính xác 0,01 độ.
- `updatedAt` dùng `Uint32Array` theo Unix seconds, giảm một nửa RAM so với `Float64Array` milliseconds.
- Spatial grid CSR (`offsets` + `indices`) cho phép renderer chỉ đọc các cell giao với viewport.
- `version` là tín hiệu để React/render biết dữ liệu đã thay đổi.

Lợi ích:

- Giảm object overhead của hàng nghìn track.
- Giảm việc lặp lại key string như `lat`, `lng`, `heading`, `speed` trên từng object.
- Renderer đọc trực tiếp theo index, hạn chế tạo object trung gian mới mỗi lần tick.
- Khởi tạo 1.000.000 track không còn tạo mảng 1.000.000 object tạm trên main thread.
- `selectTrackEntities` và `selectTracks` vẫn còn để tương thích, nhưng không nên dùng trong render path nóng vì chúng sẽ unpack lại object.

## Tối ưu SVG icon dùng chung

Hai demo dùng chung module `src/demos/shared/trackIcons.ts` để xử lý icon máy bay và tàu:

- SVG chỉ được load một lần thông qua cached promise.
- SVG được rasterize về bitmap canvas kích thước runtime `24x24`.
- MapLibre custom layer ghép 2 bitmap thành một texture atlas WebGL `48x24`.
- Canvas overlay dùng cùng bitmap đó để tạo rotated icon cache.

Cách này tránh việc mỗi renderer tự load SVG riêng, đồng thời tránh đưa SVG gốc 800px vào runtime khi chỉ cần icon nhỏ trên map.

## Phương án 1: MapLibre layer

File liên quan:

- `src/demos/maplibre-layer/MapLibreLayerDemo.tsx`
- `src/demos/maplibre-layer/maplibreTrackLayer.ts`
- `src/demos/shared/trackIcons.ts`

Cách hoạt động:

- Store giữ dữ liệu track dạng packed.
- Custom layer upload trực tiếp `lng`, `lat`, `heading`, `type` vào 4 GPU buffers.
- Vertex shader chiếu tọa độ WGS84 sang Web Mercator; fragment shader xoay và đọc icon từ texture atlas.
- Toàn bộ track được vẽ bằng một lệnh `gl.drawArrays(gl.POINTS, ...)`, không sampling và không giới hạn số track.

Tối ưu RAM đã áp dụng:

- Không tạo một triệu object GeoJSON `Feature`.
- Không stringify, clone hoặc parse GeoJSON qua worker nội bộ của MapLibre.
- Khi số lượng không đổi, update dùng `bufferSubData` để tái sử dụng vùng nhớ GPU đã cấp phát.
- Với 1.000.000 track, buffer GPU chính chiếm khoảng 11 MB: 4 MB longitude, 4 MB latitude, 2 MB heading và 1 MB type.

Điểm cần chú ý:

- Cần trình duyệt hỗ trợ WebGL 2.
- Custom layer không có sẵn `queryRenderedFeatures`/event theo feature như symbol layer; hit-test phải tự triển khai bằng spatial grid.
- Khi nhiều track trùng pixel ở zoom thấp, GPU vẫn vẽ đầy đủ theo yêu cầu nên fill-rate/overdraw có thể là giới hạn tiếp theo.

Hướng tối ưu tiếp theo nếu dataset rất lớn:

- Chỉ upload các cột thực sự thay đổi nếu dữ liệu production cung cấp dirty flags.
- Batch delta updates thành các đoạn liên tục để dùng `bufferSubData` theo range.
- Nếu được phép thay đổi yêu cầu lossless, mới cân nhắc LOD/aggregation để giảm overdraw ở zoom thấp.

## Phương án 2: Canvas overlay

File liên quan:

- `src/demos/canvas-overlay/CanvasOverlayDemo.tsx`
- `src/demos/canvas-overlay/drawTracksOnCanvas.ts`
- `src/demos/shared/trackIcons.ts`

Cách hoạt động:

- Canvas nằm phủ lên trên MapLibre map.
- Mỗi tick, app clear canvas và vẽ icon track bằng Canvas 2D.
- Trước khi vẽ, renderer truy vấn spatial grid theo map bounds rồi lọc tiếp theo screen bounds.
- Icon được cache sẵn theo 72 hướng xoay để tránh rotate canvas cho từng track mỗi frame.
- Mọi track nằm trong viewport đều được vẽ; renderer không lấy mẫu, không giới hạn candidate và không bỏ icon bị chồng lấn.

Tối ưu RAM đã áp dụng:

- Renderer đọc trực tiếp packed store, không tạo object track khi draw.
- Bounds filter chạy trước `map.project(...)`, tránh tính tọa độ màn hình cho track nằm ngoài viewport.
- `loadCanvasTrackImages` dùng bitmap cache chung rồi tạo rotated icon cache một lần, sau đó tái sử dụng.
- Khi user đang kéo map, draw được throttle khoảng 32ms để giảm áp lực render.
- Demo luôn cập nhật toàn bộ dataset mỗi tick, kể cả khi có 1.000.000 track.

Điểm cần chú ý:

- Canvas overlay không tạo GeoJSON object mỗi tick nhưng vẫn tốn CPU cho từng icon nhìn thấy.
- Icon cache 72 hướng cho 2 loại track tốn một phần RAM cố định, nhưng đổi lại giảm CPU và allocation lúc vẽ.
- Canvas chỉ là bitmap, không có sẵn feature hit-test/layer interaction như MapLibre.

Hướng tối ưu tiếp theo nếu dataset rất lớn:

- Giảm thêm `ROTATION_BUCKETS` nếu chấp nhận hướng xoay ít mịn hơn.
- Điều chỉnh kích thước spatial grid theo mật độ và phạm vi dữ liệu thực tế.
- Chỉ vẽ label/detail khi zoom cao, không vẽ tất cả thông tin ở zoom thấp.
- Với mật độ lớn, ưu tiên custom WebGL layer vì Canvas 2D vẫn phát một `drawImage` cho từng track nhìn thấy.

## Nên chọn phương án nào?

Chọn MapLibre layer khi:

- Cần giữ và render đầy đủ hàng trăm nghìn đến một triệu track.
- Cần RAM ổn định và một draw call thay vì hàng nghìn lệnh Canvas 2D.
- Có thể tự triển khai hit-test/interaction thay vì dùng GeoJSON feature events.

Chọn Canvas overlay khi:

- Cần animation/update liên tục mỗi giây hoặc nhanh hơn.
- Chỉ cần vẽ icon/shape lên map, không cần layer interaction phức tạp.

Với yêu cầu luôn giữ đầy đủ dataset, packed store + custom WebGL layer là đường render chính tối ưu hơn. Canvas overlay vẫn hữu ích để đối chiếu nhưng sẽ chậm hơn khi viewport chứa quá nhiều track.

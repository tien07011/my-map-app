import type maplibregl from "maplibre-gl";

import {
  TRACK_TYPE_AIRCRAFT,
  type PackedTracksState,
} from "../../store/tracksSlice";
import {
  loadTrackIconBitmaps,
  TRACK_ICON_SIZE,
  type TrackIconBitmaps,
} from "../shared/trackIcons";

const ROTATION_BUCKETS = 360;

export interface CanvasTrackImages {
  aircraft: HTMLCanvasElement[];
  vessel: HTMLCanvasElement[];
}

export const loadCanvasTrackImages = async (): Promise<CanvasTrackImages> => {
  const icons = await loadTrackIconBitmaps();

  return {
    aircraft: createRotatedIconCache(icons.aircraft),
    vessel: createRotatedIconCache(icons.vessel),
  };
};

const createRotatedIconCache = (
  image: TrackIconBitmaps[keyof TrackIconBitmaps]
) => {
  return Array.from({ length: ROTATION_BUCKETS }, (_, heading) => {
    const canvas = document.createElement("canvas");
    const rotation = (heading * Math.PI) / 180;
    const size = Math.ceil(TRACK_ICON_SIZE * 1.5);
    const context = canvas.getContext("2d");

    canvas.width = size;
    canvas.height = size;

    if (!context) return canvas;

    context.translate(size / 2, size / 2);
    context.rotate(rotation);
    context.drawImage(
      image,
      -TRACK_ICON_SIZE / 2,
      -TRACK_ICON_SIZE / 2,
      TRACK_ICON_SIZE,
      TRACK_ICON_SIZE
    );

    return canvas;
  });
};

const resizeCanvas = (canvas: HTMLCanvasElement) => {
  const { height, width } = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const nextWidth = Math.floor(width * pixelRatio);
  const nextHeight = Math.floor(height * pixelRatio);

  if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
    canvas.width = nextWidth;
    canvas.height = nextHeight;
  }

  const context = canvas.getContext("2d");

  if (!context) return null;

  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  return context;
};

const drawTrack = (
  context: CanvasRenderingContext2D,
  images: CanvasTrackImages,
  point: { x: number; y: number },
  type: number,
  heading: number
) => {
  const iconCache = type === TRACK_TYPE_AIRCRAFT ? images.aircraft : images.vessel;
  const rotation = Math.round(heading) % ROTATION_BUCKETS;
  const image = iconCache[rotation < 0 ? rotation + ROTATION_BUCKETS : rotation];

  context.drawImage(image, point.x - image.width / 2, point.y - image.height / 2);
};

export const drawTracksOnCanvas = (
  map: maplibregl.Map,
  canvas: HTMLCanvasElement,
  images: CanvasTrackImages,
  tracks: PackedTracksState
) => {
  const mapCanvas = map.getCanvas();
  const mapCanvasRect = mapCanvas.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  const context = resizeCanvas(canvas);

  if (!context) return;

  const { height, width } = canvasRect;
  const offsetX = mapCanvasRect.left - canvasRect.left;
  const offsetY = mapCanvasRect.top - canvasRect.top;
  const bounds = map.getBounds();
  const west = bounds.getWest() - 1;
  const east = bounds.getEast() + 1;
  const south = bounds.getSouth() - 1;
  const north = bounds.getNorth() + 1;

  context.clearRect(0, 0, width, height);

  for (let index = 0; index < tracks.ids.length; index += 1) {
    const lng = tracks.lng[index];
    const lat = tracks.lat[index];
    if (
      lng < west ||
      lng > east ||
      lat < south ||
      lat > north
    ) {
      continue;
    }

    const point = map.project([lng, lat]);
    const canvasPoint = {
      x: point.x + offsetX,
      y: point.y + offsetY,
    };

    if (
      canvasPoint.x < -20 ||
      canvasPoint.y < -20 ||
      canvasPoint.x > width + 20 ||
      canvasPoint.y > height + 20
    ) {
      continue;
    }

    drawTrack(context, images, canvasPoint, tracks.types[index], tracks.heading[index]);
  }
};

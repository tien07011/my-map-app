import type { EntityId } from "@reduxjs/toolkit";
import type maplibregl from "maplibre-gl";

import aircraftIcon from "../../assets/air.svg?url";
import vesselIcon from "../../assets/vessel.svg?url";
import type { Track } from "../../models/track.model";

const ICON_SIZE = 24;
const ROTATION_BUCKETS = 360;

export interface CanvasTrackImages {
  aircraft: HTMLCanvasElement[];
  vessel: HTMLCanvasElement[];
}

const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
};

export const loadCanvasTrackImages = async (): Promise<CanvasTrackImages> => {
  const [aircraft, vessel] = await Promise.all([
    loadImage(aircraftIcon),
    loadImage(vesselIcon),
  ]);

  return {
    aircraft: createRotatedIconCache(aircraft),
    vessel: createRotatedIconCache(vessel),
  };
};

const createRotatedIconCache = (image: HTMLImageElement) => {
  return Array.from({ length: ROTATION_BUCKETS }, (_, heading) => {
    const canvas = document.createElement("canvas");
    const rotation = (heading * Math.PI) / 180;
    const size = Math.ceil(ICON_SIZE * 1.5);
    const context = canvas.getContext("2d");

    canvas.width = size;
    canvas.height = size;

    if (!context) return canvas;

    context.translate(size / 2, size / 2);
    context.rotate(rotation);
    context.drawImage(
      image,
      -ICON_SIZE / 2,
      -ICON_SIZE / 2,
      ICON_SIZE,
      ICON_SIZE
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
  track: Track
) => {
  const iconCache = track.type === "aircraft" ? images.aircraft : images.vessel;
  const heading = Math.round(track.heading) % ROTATION_BUCKETS;
  const image = iconCache[heading < 0 ? heading + ROTATION_BUCKETS : heading];

  context.drawImage(image, point.x - image.width / 2, point.y - image.height / 2);
};

export const drawTracksOnCanvas = (
  map: maplibregl.Map,
  canvas: HTMLCanvasElement,
  images: CanvasTrackImages,
  ids: EntityId[],
  entities: Record<EntityId, Track | undefined>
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

  for (const id of ids) {
    const track = entities[id];

    if (!track) continue;

    if (
      track.lng < west ||
      track.lng > east ||
      track.lat < south ||
      track.lat > north
    ) {
      continue;
    }

    const point = map.project([track.lng, track.lat]);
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

    drawTrack(context, images, canvasPoint, track);
  }
};

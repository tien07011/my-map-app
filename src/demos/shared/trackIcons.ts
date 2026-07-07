import aircraftIcon from "../../assets/air.svg?url";
import vesselIcon from "../../assets/vessel.svg?url";

export const TRACK_ICON_SIZE = 24;
export const TRACK_ICON_IMAGE_IDS = {
  aircraft: "aircraft",
  vessel: "vessel",
} as const;

export interface TrackIconBitmaps {
  aircraft: HTMLCanvasElement;
  vessel: HTMLCanvasElement;
}

let trackIconBitmapsPromise: Promise<TrackIconBitmaps> | null = null;

const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.decoding = "async";
    image.src = url;
  });
};

const rasterizeSvg = (image: HTMLImageElement) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = TRACK_ICON_SIZE;
  canvas.height = TRACK_ICON_SIZE;

  if (!context) return canvas;

  context.drawImage(image, 0, 0, TRACK_ICON_SIZE, TRACK_ICON_SIZE);

  return canvas;
};

export const loadTrackIconBitmaps = () => {
  trackIconBitmapsPromise ??= Promise.all([
    loadImage(aircraftIcon),
    loadImage(vesselIcon),
  ]).then(([aircraft, vessel]) => ({
    aircraft: rasterizeSvg(aircraft),
    vessel: rasterizeSvg(vessel),
  }));

  return trackIconBitmapsPromise;
};

export const getTrackIconImageData = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Cannot read track icon image data.");
  }

  return context.getImageData(0, 0, canvas.width, canvas.height);
};

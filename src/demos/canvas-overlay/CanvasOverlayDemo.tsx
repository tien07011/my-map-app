import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { Track } from "../../models/track.model";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { advanceFakeTracks, setTracks } from "../../store/tracksSlice";
import { createFakeTracks } from "../../utils/fakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import {
  drawTracksOnCanvas,
  loadCanvasTrackImages,
  type CanvasTrackImages,
} from "./drawTracksOnCanvas";

const TRACK_COUNT = 10000;

export default function CanvasOverlayDemo() {
  const dispatch = useAppDispatch();
  const tracks = useAppSelector((state) => state.tracks.items);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<CanvasTrackImages | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const tracksRef = useRef<Track[]>([]);

  useEffect(() => {
    tracksRef.current = tracks;

    const map = mapRef.current;
    const canvas = canvasRef.current;
    const images = imagesRef.current;

    if (!map || !canvas || !images || !map.loaded()) return;

    drawTracksOnCanvas(map, canvas, images, tracks);
  }, [tracks]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current);

    const draw = () => {
      if (!canvasRef.current || !imagesRef.current) return;

      drawTracksOnCanvas(
        map,
        canvasRef.current,
        imagesRef.current,
        tracksRef.current
      );
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      imagesRef.current = await loadCanvasTrackImages();

      if (tracksRef.current.length === 0) {
        dispatch(setTracks(createFakeTracks(TRACK_COUNT)));
      }

      draw();

      const timer = window.setInterval(() => {
        dispatch(advanceFakeTracks());
      }, 1000);

      map.once("remove", () => {
        window.clearInterval(timer);
      });
    });

    map.on("render", draw);
    map.on("resize", draw);
    window.addEventListener("resize", draw);

    return () => {
      window.removeEventListener("resize", draw);
      map.remove();
      mapRef.current = null;
    };
  }, [dispatch]);

  return (
    <div className="canvas-map">
      <div className="map" ref={containerRef}>
        <canvas aria-hidden="true" className="track-canvas" ref={canvasRef} />
      </div>
    </div>
  );
}

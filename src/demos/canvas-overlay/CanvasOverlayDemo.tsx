import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { Track } from "../../models/track.model";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  selectMapViewport,
  setMapViewport,
} from "../../store/mapViewportSlice";
import {
  advanceFakeTracks,
  selectTracks,
  setTracks,
} from "../../store/tracksSlice";
import { createFakeTracks } from "../../utils/fakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import { getMapViewport } from "../shared/mapViewport";
import {
  drawTracksOnCanvas,
  loadCanvasTrackImages,
  type CanvasTrackImages,
} from "./drawTracksOnCanvas";

const TRACK_COUNT = 10000;

export default function CanvasOverlayDemo() {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const tracks = useAppSelector(selectTracks);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<CanvasTrackImages | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const viewportRef = useRef(viewport);
  const tracksRef = useRef<Track[]>([]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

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

    const map = createBaseMap(containerRef.current, viewportRef.current);
    const syncViewport = () => {
      dispatch(setMapViewport(getMapViewport(map)));
    };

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
    map.on("moveend", syncViewport);
    map.on("pitchend", syncViewport);
    map.on("rotateend", syncViewport);
    window.addEventListener("resize", draw);

    return () => {
      syncViewport();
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

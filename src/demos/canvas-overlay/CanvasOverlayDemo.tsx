import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  selectMapViewport,
  setMapViewport,
} from "../../store/mapViewportSlice";
import {
  advanceFakeTracks,
  clearTracks,
  selectPackedTracks,
  selectTrackVersion,
  selectTrackTotal,
  setPackedTracks,
  type PackedTracksState,
} from "../../store/tracksSlice";
import { loadFakeTracks } from "../../utils/loadFakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import { TRACK_UPDATE_INTERVAL_MS } from "../shared/demoConfig";
import { getMapViewport } from "../shared/mapViewport";
import {
  drawTracksOnCanvas,
  loadCanvasTrackImages,
  type CanvasTrackImages,
} from "./drawTracksOnCanvas";

interface CanvasOverlayDemoProps {
  trackCount: number;
}

export default function CanvasOverlayDemo({ trackCount }: CanvasOverlayDemoProps) {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const tracks = useAppSelector(selectPackedTracks);
  const trackVersion = useAppSelector(selectTrackVersion);
  const trackTotal = useAppSelector(selectTrackTotal);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<CanvasTrackImages | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const tracksRef = useRef<PackedTracksState>(tracks);
  const trackTotalRef = useRef(trackTotal);
  const isInteractingRef = useRef(false);
  const lastDrawAtRef = useRef(0);
  const viewportRef = useRef(viewport);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    if (trackTotalRef.current === trackCount) return;

    dispatch(clearTracks());
    return loadFakeTracks(trackCount, (nextTracks) => {
      dispatch(setPackedTracks(nextTracks));
    });
  }, [dispatch, trackCount]);

  useEffect(() => {
    tracksRef.current = tracks;
    trackTotalRef.current = trackTotal;

    const map = mapRef.current;
    const canvas = canvasRef.current;
    const images = imagesRef.current;

    if (!map || !canvas || !images || !map.loaded()) return;

    drawTracksOnCanvas(map, canvas, images, tracks);
  }, [tracks, trackTotal, trackVersion]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current, viewportRef.current);
    const syncViewport = () => {
      dispatch(setMapViewport(getMapViewport(map)));
    };
    const beginInteraction = () => {
      isInteractingRef.current = true;
    };
    const endInteraction = () => {
      isInteractingRef.current = false;
      syncViewport();
      dispatch(advanceFakeTracks());
      draw();
    };

    const draw = () => {
      if (!canvasRef.current || !imagesRef.current) return;

      const now = performance.now();

      if (isInteractingRef.current && now - lastDrawAtRef.current < 32) {
        return;
      }

      lastDrawAtRef.current = now;

      drawTracksOnCanvas(
        map,
        canvasRef.current,
        imagesRef.current,
        tracksRef.current
      );
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.once("style.load", async () => {
      imagesRef.current = await loadCanvasTrackImages();

      draw();

      const timer = window.setInterval(() => {
        if (isInteractingRef.current) return;

        dispatch(advanceFakeTracks());
      }, TRACK_UPDATE_INTERVAL_MS);

      map.once("remove", () => {
        window.clearInterval(timer);
      });
    });

    map.on("render", draw);
    map.on("resize", draw);
    map.on("movestart", beginInteraction);
    map.on("moveend", endInteraction);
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

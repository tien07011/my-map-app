import { useEffect, useRef } from "react";
import type { EntityId } from "@reduxjs/toolkit";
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
  selectTrackEntities,
  selectTrackIds,
  selectTrackTotal,
  setTracks,
} from "../../store/tracksSlice";
import { createFakeTracks } from "../../utils/fakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import { TRACK_COUNT } from "../shared/demoConfig";
import { getMapViewport } from "../shared/mapViewport";
import {
  drawTracksOnCanvas,
  loadCanvasTrackImages,
  type CanvasTrackImages,
} from "./drawTracksOnCanvas";

export default function CanvasOverlayDemo() {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const trackIds = useAppSelector(selectTrackIds);
  const trackEntities = useAppSelector(selectTrackEntities);
  const trackTotal = useAppSelector(selectTrackTotal);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<CanvasTrackImages | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const trackEntitiesRef = useRef<Record<EntityId, Track | undefined>>({});
  const trackIdsRef = useRef<EntityId[]>([]);
  const trackTotalRef = useRef(0);
  const isInteractingRef = useRef(false);
  const lastDrawAtRef = useRef(0);
  const viewportRef = useRef(viewport);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    trackIdsRef.current = trackIds;
    trackEntitiesRef.current = trackEntities;
    trackTotalRef.current = trackTotal;

    const map = mapRef.current;
    const canvas = canvasRef.current;
    const images = imagesRef.current;

    if (!map || !canvas || !images || !map.loaded()) return;

    drawTracksOnCanvas(map, canvas, images, trackIds, trackEntities);
  }, [trackEntities, trackIds, trackTotal]);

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
        trackIdsRef.current,
        trackEntitiesRef.current
      );
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      imagesRef.current = await loadCanvasTrackImages();

      if (trackTotalRef.current === 0) {
        dispatch(setTracks(createFakeTracks(TRACK_COUNT)));
      }

      draw();

      const timer = window.setInterval(() => {
        if (isInteractingRef.current) return;

        dispatch(advanceFakeTracks());
      }, 1000);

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

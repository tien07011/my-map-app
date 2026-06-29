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
import { addTrackLayer, updateTrackSource } from "./maplibreTrackLayer";
import { tracksToGeoJson } from "./tracksToGeoJson";

export default function MapLibreLayerDemo() {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const trackIds = useAppSelector(selectTrackIds);
  const trackEntities = useAppSelector(selectTrackEntities);
  const trackTotal = useAppSelector(selectTrackTotal);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackEntitiesRef = useRef<Record<EntityId, Track | undefined>>({});
  const trackIdsRef = useRef<EntityId[]>([]);
  const trackTotalRef = useRef(0);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const viewportRef = useRef(viewport);
  const isInteractingRef = useRef(false);
  const isTrackLayerReadyRef = useRef(false);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    trackIdsRef.current = trackIds;
    trackEntitiesRef.current = trackEntities;
    trackTotalRef.current = trackTotal;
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
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      await addTrackLayer(map);
      isTrackLayerReadyRef.current = true;

      if (trackTotalRef.current === 0) {
        dispatch(setTracks(createFakeTracks(TRACK_COUNT)));
      }

      const timer = window.setInterval(() => {
        if (isInteractingRef.current) return;

        dispatch(advanceFakeTracks());
      }, 1000);

      map.once("remove", () => {
        window.clearInterval(timer);
      });
    });

    map.on("movestart", beginInteraction);
    map.on("moveend", endInteraction);
    map.on("pitchend", syncViewport);
    map.on("rotateend", syncViewport);

    return () => {
      syncViewport();
      map.remove();
      mapRef.current = null;
      isTrackLayerReadyRef.current = false;
    };
  }, [dispatch]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !isTrackLayerReadyRef.current || trackTotal === 0) return;

    updateTrackSource(map, tracksToGeoJson(trackIds, trackEntities));
  }, [trackEntities, trackIds, trackTotal]);

  return <div className="map" ref={containerRef} />;
}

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
import { addTrackLayer, updateTrackSource } from "./maplibreTrackLayer";
import { tracksToGeoJson } from "./tracksToGeoJson";

const TRACK_COUNT = 10000;

export default function MapLibreLayerDemo() {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const tracks = useAppSelector(selectTracks);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const viewportRef = useRef(viewport);
  const tracksRef = useRef<Track[]>([]);
  const isTrackLayerReadyRef = useRef(false);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current, viewportRef.current);
    const syncViewport = () => {
      dispatch(setMapViewport(getMapViewport(map)));
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      await addTrackLayer(map);
      isTrackLayerReadyRef.current = true;

      if (tracksRef.current.length === 0) {
        dispatch(setTracks(createFakeTracks(TRACK_COUNT)));
      }

      const timer = window.setInterval(() => {
        dispatch(advanceFakeTracks());
      }, 1000);

      map.once("remove", () => {
        window.clearInterval(timer);
      });
    });

    map.on("moveend", syncViewport);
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

    if (!map || !isTrackLayerReadyRef.current || tracks.length === 0) return;

    updateTrackSource(map, tracksToGeoJson(tracks));
  }, [tracks]);

  return <div className="map" ref={containerRef} />;
}

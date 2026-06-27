import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { Track } from "../../models/track.model";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { advanceFakeTracks, setTracks } from "../../store/tracksSlice";
import { createFakeTracks } from "../../utils/fakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import { addTrackLayer, updateTrackSource } from "./maplibreTrackLayer";
import { tracksToGeoJson } from "./tracksToGeoJson";

const TRACK_COUNT = 10000;

export default function MapLibreLayerDemo() {
  const dispatch = useAppDispatch();
  const tracks = useAppSelector((state) => state.tracks.items);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const tracksRef = useRef<Track[]>([]);
  const isTrackLayerReadyRef = useRef(false);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current);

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

    return () => {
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

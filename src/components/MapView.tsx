import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import {
  createFakeAircraftTracks,
} from "../utils/fakeAircraftTracks";
import { tracksToGeoJson } from "../map/tracksToGeoJson";
import { addTrackLayer, updateTrackSource } from "../map/trackLayers";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { advanceFakeTracks, setTracks } from "../store/tracksSlice";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export default function MapView() {
  const dispatch = useAppDispatch();
  const tracks = useAppSelector((state) => state.tracks.items);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const isTrackLayerReadyRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [105.8542, 21.0285],
      zoom: 5,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: [TILE_URL],
            tileSize: 256,
            minzoom: 0,
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: "osm",
            type: "raster",
            source: "osm",
          },
        ],
      },
    });

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      await addTrackLayer(map);
      isTrackLayerReadyRef.current = true;
      dispatch(setTracks(createFakeAircraftTracks(10000)));

      const timer = window.setInterval(() => {
        dispatch(advanceFakeTracks());
      }, 10000);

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

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
      }}
    />
  );
}

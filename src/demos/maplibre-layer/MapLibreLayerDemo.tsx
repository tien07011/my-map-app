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
  selectPackedTracks,
  selectTrackVersion,
  selectTrackTotal,
  setTracks,
} from "../../store/tracksSlice";
import { createFakeTracks } from "../../utils/fakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import {
  MAPLIBRE_MAX_RENDERED_TRACKS,
  TRACK_UPDATE_INTERVAL_MS,
} from "../shared/demoConfig";
import { getMapViewport } from "../shared/mapViewport";
import { addTrackLayer, updateTrackSource } from "./maplibreTrackLayer";
import { tracksToGeoJson } from "./tracksToGeoJson";

interface MapLibreLayerDemoProps {
  trackCount: number;
}

export default function MapLibreLayerDemo({ trackCount }: MapLibreLayerDemoProps) {
  const dispatch = useAppDispatch();
  const viewport = useAppSelector(selectMapViewport);
  const tracks = useAppSelector(selectPackedTracks);
  const trackVersion = useAppSelector(selectTrackVersion);
  const trackTotal = useAppSelector(selectTrackTotal);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackTotalRef = useRef(0);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const viewportRef = useRef(viewport);
  const tracksRef = useRef(tracks);
  const isInteractingRef = useRef(false);
  const isTrackLayerReadyRef = useRef(false);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    dispatch(setTracks(createFakeTracks(trackCount)));
  }, [dispatch, trackCount]);

  useEffect(() => {
    trackTotalRef.current = trackTotal;
    tracksRef.current = tracks;
  }, [tracks, trackTotal, trackVersion]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current, viewportRef.current);
    const syncViewport = () => {
      dispatch(setMapViewport(getMapViewport(map)));
    };
    const updateVisibleTracks = () => {
      if (!isTrackLayerReadyRef.current || trackTotalRef.current === 0) return;

      const bounds = map.getBounds();

      updateTrackSource(
        map,
        tracksToGeoJson(tracksRef.current, {
          bounds: {
            west: bounds.getWest() - 1,
            east: bounds.getEast() + 1,
            south: bounds.getSouth() - 1,
            north: bounds.getNorth() + 1,
          },
          maxFeatures: MAPLIBRE_MAX_RENDERED_TRACKS,
        })
      );
    };
    const beginInteraction = () => {
      isInteractingRef.current = true;
    };
    const endInteraction = () => {
      isInteractingRef.current = false;
      syncViewport();
      dispatch(advanceFakeTracks());
      updateVisibleTracks();
    };
    const syncViewportAndTracks = () => {
      syncViewport();
      updateVisibleTracks();
    };

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", async () => {
      await addTrackLayer(map);
      isTrackLayerReadyRef.current = true;

      updateVisibleTracks();

      const timer = window.setInterval(() => {
        if (isInteractingRef.current) return;

        dispatch(advanceFakeTracks());
        updateVisibleTracks();
      }, TRACK_UPDATE_INTERVAL_MS);

      map.once("remove", () => {
        window.clearInterval(timer);
      });
    });

    map.on("movestart", beginInteraction);
    map.on("moveend", endInteraction);
    map.on("pitchend", syncViewportAndTracks);
    map.on("rotateend", syncViewportAndTracks);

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

    const bounds = map.getBounds();

    updateTrackSource(
      map,
      tracksToGeoJson(tracks, {
        bounds: {
          west: bounds.getWest() - 1,
          east: bounds.getEast() + 1,
          south: bounds.getSouth() - 1,
          north: bounds.getNorth() + 1,
        },
        maxFeatures: MAPLIBRE_MAX_RENDERED_TRACKS,
      })
    );
  }, [tracks, trackTotal, trackVersion]);

  return <div className="map" ref={containerRef} />;
}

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
} from "../../store/tracksSlice";
import { loadFakeTracks } from "../../utils/loadFakeTracks";
import { createBaseMap } from "../shared/createBaseMap";
import { TRACK_UPDATE_INTERVAL_MS } from "../shared/demoConfig";
import { getMapViewport } from "../shared/mapViewport";
import { addTrackLayer, type TrackWebGLLayer } from "./maplibreTrackLayer";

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
  const trackTotalRef = useRef(trackTotal);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const viewportRef = useRef(viewport);
  const tracksRef = useRef(tracks);
  const isInteractingRef = useRef(false);
  const trackLayerRef = useRef<TrackWebGLLayer | null>(null);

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
    trackTotalRef.current = trackTotal;
    tracksRef.current = tracks;
  }, [tracks, trackTotal, trackVersion]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = createBaseMap(containerRef.current, viewportRef.current);
    const syncViewport = () => {
      dispatch(setMapViewport(getMapViewport(map)));
    };
    const updateAllTracks = () => {
      trackLayerRef.current?.setTracks(tracksRef.current);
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

    map.once("style.load", async () => {
      trackLayerRef.current = await addTrackLayer(map, tracksRef.current);

      updateAllTracks();

      const timer = window.setInterval(() => {
        if (isInteractingRef.current) return;

        dispatch(advanceFakeTracks());
      }, TRACK_UPDATE_INTERVAL_MS);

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
      trackLayerRef.current = null;
    };
  }, [dispatch]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !trackLayerRef.current) return;
    trackLayerRef.current.setTracks(tracks);
  }, [tracks, trackTotal, trackVersion]);

  return <div className="map" ref={containerRef} />;
}

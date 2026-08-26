import type { PackedTracksState } from "../store/tracksSlice";

export const loadFakeTracks = (
  count: number,
  onLoaded: (tracks: PackedTracksState) => void
) => {
  const worker = new Worker(new URL("./fakeTracks.worker.ts", import.meta.url), {
    type: "module",
  });

  worker.onmessage = (event: MessageEvent<PackedTracksState>) => {
    onLoaded(event.data);
    worker.terminate();
  };
  worker.postMessage(count);

  return () => worker.terminate();
};

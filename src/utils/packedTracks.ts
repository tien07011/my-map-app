import type { PackedTracksState } from "../store/tracksSlice";

export const TRACK_GRID_CELL_SIZE = 0.5;
export const TRACK_HEADING_SCALE = 100;
const GRID_COLUMNS = Math.ceil(360 / TRACK_GRID_CELL_SIZE);
const GRID_ROWS = Math.ceil(180 / TRACK_GRID_CELL_SIZE);
const GRID_CELL_COUNT = GRID_COLUMNS * GRID_ROWS;

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const getCell = (lng: number, lat: number) => {
  const column = Math.max(
    0,
    Math.min(GRID_COLUMNS - 1, Math.floor((lng + 180) / TRACK_GRID_CELL_SIZE))
  );
  const row = Math.max(
    0,
    Math.min(GRID_ROWS - 1, Math.floor((lat + 90) / TRACK_GRID_CELL_SIZE))
  );

  return row * GRID_COLUMNS + column;
};

export const buildTrackGrid = (lng: Float32Array, lat: Float32Array) => {
  const offsets = new Uint32Array(GRID_CELL_COUNT + 1);
  const indices = new Uint32Array(lng.length);

  for (let index = 0; index < lng.length; index += 1) {
    offsets[getCell(lng[index], lat[index]) + 1] += 1;
  }

  for (let cell = 1; cell < offsets.length; cell += 1) {
    offsets[cell] += offsets[cell - 1];
  }

  const cursors = offsets.slice(0, -1);
  for (let index = 0; index < lng.length; index += 1) {
    const cell = getCell(lng[index], lat[index]);
    indices[cursors[cell]++] = index;
  }

  return { offsets, indices };
};

export const createPackedFakeTracks = (count: number): PackedTracksState => {
  const ids = new Uint32Array(count);
  const types = new Uint8Array(count);
  const lat = new Float32Array(count);
  const lng = new Float32Array(count);
  const heading = new Uint16Array(count);
  const speed = new Uint16Array(count);
  const altitude = new Uint16Array(count);
  const updatedAt = new Uint32Array(count);
  const now = Math.floor(Date.now() / 1000);

  for (let index = 0; index < count; index += 1) {
    const isAircraft = Math.random() > 0.5;
    ids[index] = index + 1;
    types[index] = isAircraft ? 1 : 2;
    lat[index] = random(8, 23);
    lng[index] = random(102, 110);
    heading[index] = Math.round(random(0, 360) * TRACK_HEADING_SCALE);
    speed[index] = Math.round(isAircraft ? random(500, 900) : random(8, 35));
    altitude[index] = Math.round(isAircraft ? random(8000, 12000) : 0);
    updatedAt[index] = now;
  }

  const grid = buildTrackGrid(lng, lat);
  return { ids, types, lat, lng, heading, speed, altitude, updatedAt, grid, version: 0 };
};

export interface TrackQueryBounds {
  east: number;
  north: number;
  south: number;
  west: number;
}

export const forEachTrackInBounds = (
  tracks: PackedTracksState,
  bounds: TrackQueryBounds,
  visitor: (index: number) => boolean | void
) => {
  if (tracks.ids.length === 0 || tracks.grid.offsets.length === 0) return 0;

  const west = Math.max(-180, bounds.west);
  const east = Math.min(180, bounds.east);
  const south = Math.max(-90, bounds.south);
  const north = Math.min(90, bounds.north);
  if (west > east || south > north) return 0;

  const firstColumn = Math.max(0, Math.floor((west + 180) / TRACK_GRID_CELL_SIZE));
  const lastColumn = Math.min(
    GRID_COLUMNS - 1,
    Math.floor((east + 180) / TRACK_GRID_CELL_SIZE)
  );
  const firstRow = Math.max(0, Math.floor((south + 90) / TRACK_GRID_CELL_SIZE));
  const lastRow = Math.min(
    GRID_ROWS - 1,
    Math.floor((north + 90) / TRACK_GRID_CELL_SIZE)
  );
  let visited = 0;

  for (let row = firstRow; row <= lastRow; row += 1) {
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      const cell = row * GRID_COLUMNS + column;
      const start = tracks.grid.offsets[cell];
      const end = tracks.grid.offsets[cell + 1];

      for (let cursor = start; cursor < end; cursor += 1) {
        const index = tracks.grid.indices[cursor];
        const lng = tracks.lng[index];
        const lat = tracks.lat[index];
        if (lng < west || lng > east || lat < south || lat > north) continue;
        visited += 1;
        if (visitor(index) === false) return visited;
      }
    }
  }

  return visited;
};

export const getTrackName = (tracks: PackedTracksState, index: number) =>
  `${tracks.types[index] === 1 ? "VN" : "SHIP"}-${999 + tracks.ids[index]}`;

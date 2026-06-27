export interface Track {
  id: number;
  name: string;
  type: "aircraft" | "vessel";
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  altitude: number;
  updatedAt: number;
}

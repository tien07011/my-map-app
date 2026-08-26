import maplibregl, {
  type CustomLayerInterface,
  type CustomRenderMethodInput,
} from "maplibre-gl";

import type { PackedTracksState } from "../../store/tracksSlice";
import { TRACK_HEADING_SCALE } from "../../utils/packedTracks";
import {
  loadTrackIconBitmaps,
  TRACK_ICON_SIZE,
  type TrackIconBitmaps,
} from "../shared/trackIcons";

export const TRACK_LAYER_ID = "tracks-webgl-layer";

const VERTEX_SHADER = `#version 300 es
precision highp float;

uniform mat4 u_matrix;
uniform float u_point_size;
uniform float u_bearing;
uniform float u_heading_scale;
uniform float u_world_size;

in float a_lng;
in float a_lat;
in float a_heading;
in float a_type;

out float v_rotation;
flat out float v_type;

const float PI = 3.141592653589793;

void main() {
  float latitude = clamp(a_lat, -85.051129, 85.051129);
  float x = (a_lng + 180.0) / 360.0;
  float y = (180.0 - (180.0 / PI) * log(tan(PI / 4.0 + radians(latitude) / 2.0))) / 360.0;

  gl_Position = u_matrix * vec4(x * u_world_size, y * u_world_size, 0.0, 1.0);
  gl_PointSize = u_point_size;
  v_rotation = radians(a_heading / u_heading_scale - u_bearing);
  v_type = a_type;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

uniform sampler2D u_icons;

in float v_rotation;
flat in float v_type;
out vec4 fragColor;

void main() {
  vec2 point = gl_PointCoord - vec2(0.5);
  float sine = sin(v_rotation);
  float cosine = cos(v_rotation);
  vec2 rotated = mat2(cosine, -sine, sine, cosine) * point + vec2(0.5);

  if (rotated.x < 0.0 || rotated.x > 1.0 || rotated.y < 0.0 || rotated.y > 1.0) {
    discard;
  }

  float iconOffset = v_type < 1.5 ? 0.0 : 0.5;
  vec2 atlasUv = vec2(iconOffset + rotated.x * 0.5, rotated.y);
  fragColor = texture(u_icons, atlasUv);

  if (fragColor.a < 0.01) discard;
}`;

const createShader = (
  gl: WebGL2RenderingContext,
  type: number,
  source: string
) => {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Cannot create track WebGL shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Track shader compilation failed: ${message}`);
  }

  return shader;
};

const createProgram = (gl: WebGL2RenderingContext) => {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) throw new Error("Cannot create track WebGL program.");

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Track WebGL program link failed: ${message}`);
  }

  return program;
};

const createIconAtlas = (icons: TrackIconBitmaps) => {
  const atlas = document.createElement("canvas");
  const context = atlas.getContext("2d");
  atlas.width = TRACK_ICON_SIZE * 2;
  atlas.height = TRACK_ICON_SIZE;
  context?.drawImage(icons.aircraft, 0, 0);
  context?.drawImage(icons.vessel, TRACK_ICON_SIZE, 0);
  return atlas;
};

interface TrackBuffer {
  buffer: WebGLBuffer;
  byteLength: number;
}

interface TrackUniforms {
  bearing: WebGLUniformLocation | null;
  headingScale: WebGLUniformLocation | null;
  icons: WebGLUniformLocation | null;
  matrix: WebGLUniformLocation | null;
  pointSize: WebGLUniformLocation | null;
  worldSize: WebGLUniformLocation | null;
}

export class TrackWebGLLayer implements CustomLayerInterface {
  readonly id = TRACK_LAYER_ID;
  readonly type = "custom" as const;
  readonly renderingMode = "2d" as const;

  private gl: WebGL2RenderingContext | null = null;
  private map: maplibregl.Map | null = null;
  private program: WebGLProgram | null = null;
  private vertexArray: WebGLVertexArrayObject | null = null;
  private texture: WebGLTexture | null = null;
  private uniforms: TrackUniforms | null = null;
  private lngBuffer: TrackBuffer | null = null;
  private latBuffer: TrackBuffer | null = null;
  private headingBuffer: TrackBuffer | null = null;
  private typeBuffer: TrackBuffer | null = null;
  private trackCount = 0;
  private tracks: PackedTracksState;
  private readonly iconAtlas: HTMLCanvasElement;

  constructor(tracks: PackedTracksState, iconAtlas: HTMLCanvasElement) {
    this.tracks = tracks;
    this.iconAtlas = iconAtlas;
  }

  setTracks(tracks: PackedTracksState) {
    if (this.tracks === tracks) return;
    this.tracks = tracks;
    if (this.gl) this.uploadTracks(this.gl);
    this.map?.triggerRepaint();
  }

  onAdd(map: maplibregl.Map, context: WebGLRenderingContext | WebGL2RenderingContext) {
    if (!(context instanceof WebGL2RenderingContext)) {
      throw new Error("Rendering 1,000,000 tracks requires WebGL 2.");
    }

    const gl = context;
    this.gl = gl;
    this.map = map;
    this.program = createProgram(gl);
    this.uniforms = {
      bearing: gl.getUniformLocation(this.program, "u_bearing"),
      headingScale: gl.getUniformLocation(this.program, "u_heading_scale"),
      icons: gl.getUniformLocation(this.program, "u_icons"),
      matrix: gl.getUniformLocation(this.program, "u_matrix"),
      pointSize: gl.getUniformLocation(this.program, "u_point_size"),
      worldSize: gl.getUniformLocation(this.program, "u_world_size"),
    };
    this.vertexArray = gl.createVertexArray();
    this.texture = gl.createTexture();
    if (!this.vertexArray || !this.texture) {
      throw new Error("Cannot allocate track WebGL resources.");
    }

    gl.bindVertexArray(this.vertexArray);
    this.lngBuffer = this.createAttribute(gl, "a_lng", gl.FLOAT);
    this.latBuffer = this.createAttribute(gl, "a_lat", gl.FLOAT);
    this.headingBuffer = this.createAttribute(gl, "a_heading", gl.UNSIGNED_SHORT);
    this.typeBuffer = this.createAttribute(gl, "a_type", gl.UNSIGNED_BYTE);
    gl.bindVertexArray(null);

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.iconAtlas
    );
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    this.uploadTracks(gl);
  }

  render(glContext: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput) {
    if (!(glContext instanceof WebGL2RenderingContext) || !this.program || !this.vertexArray || !this.texture || !this.uniforms) return;
    const gl = glContext;

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vertexArray);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.uniforms.icons, 0);
    gl.uniformMatrix4fv(
      this.uniforms.matrix,
      false,
      options.modelViewProjectionMatrix as Float32Array
    );
    gl.uniform1f(
      this.uniforms.pointSize,
      TRACK_ICON_SIZE * (window.devicePixelRatio || 1)
    );
    gl.uniform1f(
      this.uniforms.bearing,
      this.map?.getBearing() ?? 0
    );
    gl.uniform1f(
      this.uniforms.headingScale,
      TRACK_HEADING_SCALE
    );
    gl.uniform1f(
      this.uniforms.worldSize,
      512 * 2 ** (this.map?.getZoom() ?? 0)
    );
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, this.trackCount);
    gl.bindVertexArray(null);
  }

  onRemove(_map: maplibregl.Map, context: WebGLRenderingContext | WebGL2RenderingContext) {
    if (!(context instanceof WebGL2RenderingContext)) return;
    const gl = context;
    for (const item of [this.lngBuffer, this.latBuffer, this.headingBuffer, this.typeBuffer]) {
      if (item) gl.deleteBuffer(item.buffer);
    }
    if (this.texture) gl.deleteTexture(this.texture);
    if (this.vertexArray) gl.deleteVertexArray(this.vertexArray);
    if (this.program) gl.deleteProgram(this.program);
    this.gl = null;
    this.map = null;
    this.uniforms = null;
  }

  private createAttribute(gl: WebGL2RenderingContext, name: string, type: number) {
    const buffer = gl.createBuffer();
    if (!buffer || !this.program) throw new Error(`Cannot create ${name} buffer.`);
    const location = gl.getAttribLocation(this.program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 1, type, false, 0, 0);
    return { buffer, byteLength: 0 };
  }

  private uploadBuffer(gl: WebGL2RenderingContext, target: TrackBuffer, data: ArrayBufferView) {
    gl.bindBuffer(gl.ARRAY_BUFFER, target.buffer);
    if (target.byteLength === data.byteLength) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    } else {
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      target.byteLength = data.byteLength;
    }
  }

  private uploadTracks(gl: WebGL2RenderingContext) {
    if (!this.lngBuffer || !this.latBuffer || !this.headingBuffer || !this.typeBuffer) return;
    this.uploadBuffer(gl, this.lngBuffer, this.tracks.lng);
    this.uploadBuffer(gl, this.latBuffer, this.tracks.lat);
    this.uploadBuffer(gl, this.headingBuffer, this.tracks.heading);
    this.uploadBuffer(gl, this.typeBuffer, this.tracks.types);
    this.trackCount = this.tracks.ids.length;
  }
}

export const addTrackLayer = async (
  map: maplibregl.Map,
  tracks: PackedTracksState
) => {
  const icons = await loadTrackIconBitmaps();
  const layer = new TrackWebGLLayer(tracks, createIconAtlas(icons));
  map.addLayer(layer);
  return layer;
};

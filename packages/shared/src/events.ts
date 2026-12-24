import type { Point, Stroke } from "./types";

/**
 * The contract between frontend and server.
 * Change only after both of us agree (open a PR).
 */

/** Client -> Server */
export interface ClientToServerEvents {
  "room:join": (payload: { roomId: string; userId: string }) => void;
  "stroke:start": (payload: { roomId: string; stroke: Stroke }) => void;
  "stroke:points": (payload: {
    roomId: string;
    strokeId: string;
    points: Point[];
  }) => void;
  "stroke:end": (payload: { roomId: string; strokeId: string }) => void;
  "canvas:clear": (payload: { roomId: string }) => void;
}

/** Server -> Client */
export interface ServerToClientEvents {
  /** Full current drawing, sent to a user right after joining. */
  "room:state": (payload: { strokes: Stroke[]; userCount: number }) => void;
  "stroke:start": (payload: { stroke: Stroke }) => void;
  "stroke:points": (payload: { strokeId: string; points: Point[] }) => void;
  "stroke:end": (payload: { strokeId: string }) => void;
  "canvas:clear": () => void;
  "room:users": (payload: { userCount: number }) => void;
}

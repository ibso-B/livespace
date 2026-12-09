import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type PointerEvent,
} from "react";
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type Point,
  type Stroke,
  type Tool,
} from "@livespace/shared";
import { drawSegment, drawStroke, redrawAll } from "../lib/drawing";

/** Methods the parent (Room page) can call, e.g. when socket events arrive. */
export type CanvasHandle = {
  loadState(strokes: Stroke[]): void;
  remoteStart(stroke: Stroke): void;
  remotePoints(strokeId: string, points: Point[]): void;
  remoteEnd(strokeId: string): void;
  clear(): void;
};

type Props = {
  tool: Tool;
  color: string;
  size: number;
  userId: string;
  /** Called for the LOCAL user's drawing, so the parent can send it to the server. */
  onStrokeStart?: (stroke: Stroke) => void;
  onStrokePoints?: (strokeId: string, points: Point[]) => void;
  onStrokeEnd?: (strokeId: string) => void;
};

const FLUSH_MS = 30; // send new points in small batches while drawing

const Canvas = forwardRef<CanvasHandle, Props>(function Canvas(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props; // always the latest props inside event handlers

  const strokesRef = useRef<Stroke[]>([]);
  const byIdRef = useRef<Map<string, Stroke>>(new Map());
  const currentRef = useRef<Stroke | null>(null);
  const pendingRef = useRef<Point[]>([]);
  const timerRef = useRef<number | null>(null);

  const getCtx = () => canvasRef.current!.getContext("2d")!;

  function toLogical(e: PointerEvent<HTMLCanvasElement>): Point {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * LOGICAL_WIDTH) / rect.width,
      y: ((e.clientY - rect.top) * LOGICAL_HEIGHT) / rect.height,
    };
  }

  function flush() {
    const cur = currentRef.current;
    if (!cur || pendingRef.current.length === 0) return;
    const points = pendingRef.current;
    pendingRef.current = [];
    propsRef.current.onStrokePoints?.(cur.id, points);
  }

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => stopTimer, []);

  useImperativeHandle(ref, () => ({
    loadState(strokes) {
      strokesRef.current = strokes.map((s) => ({ ...s, points: [...s.points] }));
      byIdRef.current = new Map(strokesRef.current.map((s) => [s.id, s]));
      redrawAll(getCtx(), strokesRef.current);
    },
    remoteStart(stroke) {
      if (byIdRef.current.has(stroke.id)) return; // ignore duplicates
      const copy = { ...stroke, points: [...stroke.points] };
      strokesRef.current.push(copy);
      byIdRef.current.set(copy.id, copy);
      drawStroke(getCtx(), copy);
    },
    remotePoints(strokeId, points) {
      const s = byIdRef.current.get(strokeId);
      if (!s) return;
      const ctx = getCtx();
      let prev: Point | null = s.points[s.points.length - 1] ?? null;
      for (const p of points) {
        drawSegment(ctx, s, prev, p);
        s.points.push(p);
        prev = p;
      }
    },
    remoteEnd() {
      /* nothing to do in Round 1 */
    },
    clear() {
      strokesRef.current = [];
      byIdRef.current = new Map();
      currentRef.current = null;
      pendingRef.current = [];
      stopTimer();
      redrawAll(getCtx(), []);
    },
  }));

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { tool, color, size, userId } = propsRef.current;
    const p = toLogical(e);
    const stroke: Stroke = {
      id: crypto.randomUUID(),
      userId,
      tool,
      color,
      size,
      points: [p],
    };
    strokesRef.current.push(stroke);
    byIdRef.current.set(stroke.id, stroke);
    currentRef.current = stroke;
    pendingRef.current = [];

    // Local drawing is instant: draw first, tell the server after.
    drawSegment(getCtx(), stroke, null, p);
    propsRef.current.onStrokeStart?.({ ...stroke, points: [p] });

    stopTimer();
    timerRef.current = window.setInterval(flush, FLUSH_MS);
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    const stroke = currentRef.current;
    if (!stroke) return;
    const p = toLogical(e);
    const prev = stroke.points[stroke.points.length - 1];
    drawSegment(getCtx(), stroke, prev, p);
    stroke.points.push(p);
    pendingRef.current.push(p);
  }

  function endStroke() {
    const stroke = currentRef.current;
    if (!stroke) return;
    flush();
    stopTimer();
    propsRef.current.onStrokeEnd?.(stroke.id);
    currentRef.current = null;
  }

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_WIDTH}
      height={LOGICAL_HEIGHT}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endStroke}
      onPointerCancel={endStroke}
    />
  );
});

export default Canvas;

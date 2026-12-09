import type { Point, Stroke } from "@livespace/shared";

function applyStyle(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = stroke.size;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  // The canvas is transparent (white comes from CSS), so the eraser really erases.
  ctx.globalCompositeOperation =
    stroke.tool === "eraser" ? "destination-out" : "source-over";
}

/** Draw one piece of a stroke: a dot if `from` is null/identical, else a line. */
export function drawSegment(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  from: Point | null,
  to: Point
) {
  applyStyle(ctx, stroke);
  if (!from || (from.x === to.x && from.y === to.y)) {
    ctx.beginPath();
    ctx.arc(to.x, to.y, stroke.size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  let prev: Point | null = null;
  for (const p of stroke.points) {
    drawSegment(ctx, stroke, prev, p);
    prev = p;
  }
}

export function redrawAll(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  for (const s of strokes) drawStroke(ctx, s);
}

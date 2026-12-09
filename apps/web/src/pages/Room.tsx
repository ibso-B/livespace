import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Point, Stroke, Tool } from "@livespace/shared";
import Canvas, { type CanvasHandle } from "../components/Canvas";
import Toolbar from "../components/Toolbar";
import { getUserId } from "../lib/user";

export default function Room() {
  const { roomId = "" } = useParams();
  const canvasRef = useRef<CanvasHandle>(null);
  const [userId] = useState(getUserId);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState("#1e1e1e");
  const [size, setSize] = useState(4);
  const [copied, setCopied] = useState(false);

  // ---- Round 1, step 1: local drawing only. ----
  // Step 2 will replace these with socket emits (see docs/overview.md, section 7).
  const handleStrokeStart = (_stroke: Stroke) => {};
  const handleStrokePoints = (_strokeId: string, _points: Point[]) => {};
  const handleStrokeEnd = (_strokeId: string) => {};

  const handleClear = () => {
    canvasRef.current?.clear();
    // TODO(socket): emit "canvas:clear"
  };

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked; ignore */
    }
  }

  return (
    <div className="room">
      <div className="topbar">
        <Link to="/" className="brand" style={{ color: "inherit", textDecoration: "none" }}>
          Livespace
        </Link>
        <div className="meta">
          <span>Room: {roomId}</span>
          <button onClick={copyLink}>{copied ? "Copied!" : "Copy link"}</button>
        </div>
      </div>
      <Toolbar
        tool={tool}
        color={color}
        size={size}
        onTool={setTool}
        onColor={setColor}
        onSize={setSize}
        onClear={handleClear}
      />
      <div className="stage">
        <div className="board">
          <Canvas
            ref={canvasRef}
            tool={tool}
            color={color}
            size={size}
            userId={userId}
            onStrokeStart={handleStrokeStart}
            onStrokePoints={handleStrokePoints}
            onStrokeEnd={handleStrokeEnd}
          />
        </div>
      </div>
    </div>
  );
}

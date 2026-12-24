import type { Tool } from "@livespace/shared";

type Props = {
  tool: Tool;
  color: string;
  size: number;
  onTool: (t: Tool) => void;
  onColor: (c: string) => void;
  onSize: (s: number) => void;
  onClear: () => void;
};

export default function Toolbar({
  tool,
  color,
  size,
  onTool,
  onColor,
  onSize,
  onClear,
}: Props) {
  return (
    <div className="toolbar">
      <button className={tool === "pen" ? "active" : ""} onClick={() => onTool("pen")}>
        Pen
      </button>
      <button
        className={tool === "eraser" ? "active" : ""}
        onClick={() => onTool("eraser")}
      >
        Eraser
      </button>
      <label>
        Color
        <input
          type="color"
          value={color}
          onChange={(e) => onColor(e.target.value)}
          disabled={tool === "eraser"}
        />
      </label>
      <label>
        Size
        <input
          type="range"
          min={1}
          max={40}
          value={size}
          onChange={(e) => onSize(Number(e.target.value))}
        />
        <span>{size}px</span>
      </label>
      <button onClick={onClear}>Clear</button>
    </div>
  );
}

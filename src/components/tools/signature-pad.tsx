"use client";

import { forwardRef, useImperativeHandle, useRef, type PointerEvent as ReactPointerEvent } from "react";

export type SignaturePadHandle = {
  clear: () => void;
};

type SignaturePadProps = {
  clearLabel: string;
  hint: string;
  onChange: (dataUrl: string | null) => void;
};

const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 220;

export const SignaturePad = forwardRef<SignaturePadHandle, SignaturePadProps>(function SignaturePad(
  { clearLabel, hint, onChange },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasStrokeRef = useRef(false);

  function getPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;

    if (!canvas) {
      return { x: 0, y: 0 };
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  function getContext() {
    const canvas = canvasRef.current;

    if (!canvas) {
      return null;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return null;
    }

    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 5;
    context.strokeStyle = "#17327b";

    return context;
  }

  function commitCanvas() {
    const canvas = canvasRef.current;

    if (!canvas || !hasStrokeRef.current) {
      onChange(null);
      return;
    }

    onChange(canvas.toDataURL("image/png"));
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    hasStrokeRef.current = false;
    onChange(null);
  }

  useImperativeHandle(ref, () => ({
    clear() {
      clearCanvas();
    }
  }));

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const context = getContext();

    if (!context) {
      return;
    }

    const point = getPoint(event);

    drawingRef.current = true;
    hasStrokeRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.01, point.y + 0.01);
    context.stroke();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) {
      return;
    }

    const context = getContext();

    if (!context) {
      return;
    }

    const point = getPoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  }

  function finishStroke() {
    if (!drawingRef.current) {
      return;
    }

    drawingRef.current = false;
    commitCanvas();
  }

  return (
    <div className="signature-pad">
      <canvas
        className="signature-pad__canvas"
        height={CANVAS_HEIGHT}
        onPointerDown={handlePointerDown}
        onPointerLeave={finishStroke}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        ref={canvasRef}
        width={CANVAS_WIDTH}
      />
      <div className="signature-pad__footer">
        <p className="micro-copy">{hint}</p>
        <button className="secondary-button" onClick={clearCanvas} type="button">
          {clearLabel}
        </button>
      </div>
    </div>
  );
});

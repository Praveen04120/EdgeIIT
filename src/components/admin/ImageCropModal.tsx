"use client";

import React, { useState, useRef, useEffect } from "react";
import { X, Check, RotateCw, ZoomIn, ZoomOut, Sliders, Scissors, RefreshCcw } from "lucide-react";

interface ImageCropModalProps {
  imageSrc: string; // Blob URL or image URL
  onConfirm: (file: File) => Promise<void>;
  onCancel: () => void;
  title?: string;
}

export default function ImageCropModal({
  imageSrc,
  onConfirm,
  onCancel,
  title = "Crop & Enhance Image",
}: ImageCropModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(100); // 100 = default
  const [brightness, setBrightness] = useState<number>(100); // 100 = default
  const [isProcessing, setIsProcessing] = useState(false);

  // Crop rectangle [x, y, w, h] as percentages of image
  const [crop, setCrop] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 100,
    h: 100,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [activeHandle, setActiveHandle] = useState<string | null>(null);

  // Load image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setImage(img);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Render on preview canvas
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Calculate rotated dimensions
    const isSideways = rotation % 180 !== 0;
    const imgW = isSideways ? image.height : image.width;
    const imgH = isSideways ? image.width : image.height;

    // Fit inside max preview dimensions (e.g. 700x500)
    const maxW = 700;
    const maxH = 500;
    const scale = Math.min(maxW / imgW, maxH / imgH, 1);

    canvas.width = Math.round(imgW * scale);
    canvas.height = Math.round(imgH * scale);

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply filters
    ctx.filter = `contrast(${contrast}%) brightness(${brightness}%)`;

    // Rotate and draw
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    if (isSideways) {
      ctx.drawImage(
        image,
        -canvas.height / 2,
        -canvas.width / 2,
        canvas.height,
        canvas.width
      );
    } else {
      ctx.drawImage(
        image,
        -canvas.width / 2,
        -canvas.height / 2,
        canvas.width,
        canvas.height
      );
    }
    ctx.restore();
  }, [image, rotation, contrast, brightness]);

  // Handle final export
  const handleApply = async () => {
    if (!image) return;
    setIsProcessing(true);

    try {
      // Create offscreen full-resolution canvas
      const isSideways = rotation % 180 !== 0;
      const fullW = isSideways ? image.height : image.width;
      const fullH = isSideways ? image.width : image.height;

      // Crop coordinates in full resolution pixels
      const cropX = Math.round((crop.x / 100) * fullW);
      const cropY = Math.round((crop.y / 100) * fullH);
      const cropW = Math.round((crop.w / 100) * fullW);
      const cropH = Math.round((crop.h / 100) * fullH);

      const targetW = Math.max(10, cropW);
      const targetH = Math.max(10, cropH);

      // Render full image with rotation and filters
      const fullCanvas = document.createElement("canvas");
      fullCanvas.width = fullW;
      fullCanvas.height = fullH;
      const fCtx = fullCanvas.getContext("2d");
      if (!fCtx) throw new Error("Canvas context failed");

      fCtx.filter = `contrast(${contrast}%) brightness(${brightness}%)`;
      fCtx.translate(fullW / 2, fullH / 2);
      fCtx.rotate((rotation * Math.PI) / 180);

      if (isSideways) {
        fCtx.drawImage(image, -fullH / 2, -fullW / 2, fullH, fullW);
      } else {
        fCtx.drawImage(image, -fullW / 2, -fullH / 2, fullW, fullH);
      }

      // Crop into final canvas
      const croppedCanvas = document.createElement("canvas");
      croppedCanvas.width = targetW;
      croppedCanvas.height = targetH;
      const cCtx = croppedCanvas.getContext("2d");
      if (!cCtx) throw new Error("Crop canvas failed");

      cCtx.drawImage(fullCanvas, cropX, cropY, targetW, targetH, 0, 0, targetW, targetH);

      croppedCanvas.toBlob(
        async (blob) => {
          if (!blob) {
            setIsProcessing(false);
            return;
          }
          const file = new File([blob], `processed_${Date.now()}.png`, { type: "image/png" });
          await onConfirm(file);
          setIsProcessing(false);
        },
        "image/png",
        0.95
      );
    } catch (err) {
      console.error("Image processing error:", err);
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#173F7A] to-[#1E4D8F] text-white flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-base text-white">{title}</h3>
            <p className="text-[11px] text-[#E5CBA9]">
              Adjust contrast, rotate, and trim margins to ensure crystal clear diagrams and mathematical formulas.
            </p>
          </div>
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="p-1 rounded-full hover:bg-white/10 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 shrink-0 text-xs">
          <div className="flex items-center gap-3">
            {/* Rotate */}
            <button
              type="button"
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700 transition-colors shadow-xs"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90°</span>
            </button>

            {/* Reset Crop */}
            <button
              type="button"
              onClick={() => {
                setCrop({ x: 0, y: 0, w: 100, h: 100 });
                setRotation(0);
                setContrast(100);
                setBrightness(100);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700 transition-colors shadow-xs"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Sliders */}
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">Contrast:</span>
              <input
                type="range"
                min="80"
                max="180"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-24 accent-[#173F7A]"
              />
              <span className="font-mono text-[10px] text-slate-500 w-8">{contrast}%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">Brightness:</span>
              <input
                type="range"
                min="80"
                max="140"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-24 accent-[#173F7A]"
              />
              <span className="font-mono text-[10px] text-slate-500 w-8">{brightness}%</span>
            </div>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 overflow-auto p-6 bg-slate-100 flex items-center justify-center min-h-[300px] relative select-none">
          <div className="relative inline-block border border-slate-300 rounded-xl overflow-hidden shadow-lg bg-white">
            <canvas ref={canvasRef} className="block max-w-full h-auto" />

            {/* Interactive Crop Overlay */}
            <div
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.w}%`,
                height: `${crop.h}%`,
              }}
              className="absolute border-2 border-emerald-500 bg-emerald-500/10 pointer-events-none"
            >
              <span className="absolute -top-6 left-0 bg-emerald-600 text-white font-mono text-[10px] px-1.5 py-0.5 rounded shadow">
                {Math.round(crop.w)}% × {Math.round(crop.h)}%
              </span>
            </div>
          </div>
        </div>

        {/* Quick Crop Margin Presets */}
        <div className="px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-600 text-[11px]">
            <Scissors className="w-3.5 h-3.5 text-[#173F7A]" />
            <span className="font-semibold">Quick Margins:</span>
            <button
              type="button"
              onClick={() => setCrop({ x: 0, y: 0, w: 100, h: 100 })}
              className={`px-2 py-0.5 rounded-lg border font-medium ${
                crop.w === 100 ? "bg-[#173F7A] text-white border-[#173F7A]" : "bg-white text-slate-700"
              }`}
            >
              Full Image
            </button>
            <button
              type="button"
              onClick={() => setCrop({ x: 5, y: 5, w: 90, h: 90 })}
              className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
            >
              Trim 5% Margins
            </button>
            <button
              type="button"
              onClick={() => setCrop({ x: 10, y: 10, w: 80, h: 80 })}
              className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
            >
              Trim 10% Margins
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isProcessing}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-md disabled:opacity-50"
            >
              {isProcessing ? (
                <>Processing &amp; Uploading...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Apply &amp; Use Image
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


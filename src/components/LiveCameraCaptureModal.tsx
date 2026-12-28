"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, RefreshCw, X } from "lucide-react";

interface LiveCameraCaptureModalProps {
  mode: "selfie" | "idCard";
  guideText?: {
    line1: string;
    line2: string;
    line3: string;
    line4: string;
  };
  onCapture: (file: File) => void;
  onClose: () => void;
}

export function LiveCameraCaptureModal({
  mode,
  guideText,
  onCapture,
  onClose,
}: LiveCameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">(
    mode === "selfie" ? "user" : "environment"
  );
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (targetFacing: "user" | "environment") => {
      stopStream();
      setReady(false);
      setError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "เบราว์เซอร์หรืออุปกรณ์นี้ไม่รองรับการเปิดกล้อง กรุณาเปิดหน้านี้ผ่านมือถือหรือ Chrome / Safari รุ่นใหม่"
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available webcam (e.g. desktop PC without rear camera)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        const videoInputs = devices.filter((d) => d.kind === "videoinput");
        setHasMultipleCameras(videoInputs.length > 1);
        setReady(true);
      } catch (err) {
        const msg = err instanceof Error ? err.name : "";
        if (msg === "NotAllowedError" || msg === "PermissionDeniedError") {
          setError(
            "ยังไม่ได้อนุญาตให้ใช้งานกล้อง กรุณากดอนุญาต (Allow) ที่ไอคอนกล้องบนแถบที่อยู่ของเบราว์เซอร์แล้วลองใหม่"
          );
        } else if (msg === "NotFoundError") {
          setError(
            "ไม่พบกล้องบนอุปกรณ์นี้ กรุณาเปิดหน้ายืนยันตัวตนจากมือถือที่มีกล้องเพื่อถ่ายภาพสดครับ"
          );
        } else {
          setError("ไม่สามารถเปิดกล้องได้ในขณะนี้ กรุณาปิดแอปอื่นที่ใช้งานกล้องอยู่แล้วลองใหม่");
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    void startCamera(facing);
    return () => {
      stopStream();
    };
  }, [facing, startCamera, stopStream]);

  function handleShutter() {
    const video = videoRef.current;
    if (!video || !ready || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // For selfie camera preview mirror, save un-mirrored so handwritten text reads normally!
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `kyc-${mode}-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopStream();
        onCapture(file);
      },
      "image/jpeg",
      0.9
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "selfie" ? "ถ่ายรูป Selfie สด" : "ถ่ายรูปบัตรประชาชนสด"}
    >
      <div className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#141413] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="text-[16px] font-bold">
              {mode === "selfie"
                ? "ถ่ายรูป Selfie ถือป้ายจากกล้องสด"
                : "ถ่ายรูปด้านหน้าบัตรประชาชนจากกล้องสด"}
            </h3>
            <p className="text-[12px] text-white/70">
              {mode === "selfie"
                ? "จัดใบหน้าและกระดาษให้อยู่ในกรอบ แสงสว่างชัดเจน"
                : "วางบัตรให้ตรงเห็นครบทั้ง 4 มุม ไม่ให้มีแสงสะท้อน"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="ปิดกล้อง"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Video Stage */}
        <div className="relative aspect-[4/3] w-full bg-black overflow-hidden">
          {error ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <AlertCircle className="h-10 w-10 text-amber-400" />
              <p className="text-[14.5px] leading-relaxed text-white/90 max-w-md">{error}</p>
              <button
                type="button"
                onClick={() => void startCamera(facing)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-[13.5px] font-semibold text-ink hover:bg-white/90 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                ลองเปิดกล้องอีกครั้ง
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`h-full w-full object-cover ${
                  facing === "user" ? "scale-x-[-1]" : ""
                }`}
              />

              {/* Framing Guide Overlay */}
              {mode === "selfie" ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
                  <div className="h-[46%] aspect-[3/4] rounded-full border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.32)]" />
                  <div className="w-[58%] max-w-[280px] rounded-lg border-2 border-cerulean/90 bg-black/30 px-3 py-1.5 text-center text-[11px] font-medium text-white/95 backdrop-blur-2xs">
                    {guideText ? (
                      <>
                        <div className="font-bold">{guideText.line1}</div>
                        <div className="truncate">{guideText.line2} · {guideText.line3}</div>
                      </>
                    ) : (
                      "ถือกระดาษให้อยู่ในกรอบนี้"
                    )}
                  </div>
                </div>
              ) : (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <div className="relative w-[86%] aspect-[1.586/1] rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                    <span className="absolute -left-0.5 -top-0.5 h-7 w-7 rounded-tl-2xl border-l-4 border-t-4 border-brand" />
                    <span className="absolute -right-0.5 -top-0.5 h-7 w-7 rounded-tr-2xl border-r-4 border-t-4 border-brand" />
                    <span className="absolute -left-0.5 -bottom-0.5 h-7 w-7 rounded-bl-2xl border-l-4 border-b-4 border-brand" />
                    <span className="absolute -right-0.5 -bottom-0.5 h-7 w-7 rounded-br-2xl border-r-4 border-b-4 border-brand" />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#1B1B19]">
          <div className="w-24">
            {hasMultipleCameras ? (
              <button
                type="button"
                onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-[12.5px] font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                สลับกล้อง
              </button>
            ) : null}
          </div>

          <button
            type="button"
            disabled={!ready || Boolean(error)}
            onClick={handleShutter}
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-brand px-8 text-[15px] font-bold text-white shadow-lg hover:bg-brand-dark transition cursor-pointer disabled:opacity-40"
          >
            <Camera className="h-5 w-5" />
            ถ่ายภาพ
          </button>

          <div className="w-24 text-right">
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="text-[13px] font-medium text-white/70 hover:text-white cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

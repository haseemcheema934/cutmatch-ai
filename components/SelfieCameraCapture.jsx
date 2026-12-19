'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Loader2, RefreshCw, X } from 'lucide-react';

const CAMERA_CONSTRAINTS = {
  video: {
    facingMode: 'user',
    width: { ideal: 1280 },
    height: { ideal: 720 },
  },
  audio: false,
};

function describeCameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission was denied. Allow camera access in your browser settings, or upload a photo instead.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No front-facing camera was found on this device. Please upload a photo instead.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Your camera is being used by another app. Close it and try again, or upload a photo instead.';
    default:
      return 'The camera could not be started. Please upload a photo instead.';
  }
}

function stopStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}

/**
 * Live front-camera selfie capture.
 * Calls onCapture({ dataUrl, width, height, originalWidth, originalHeight, approxKb })
 * with a mirrored JPEG data URI scaled to a max width of `maxWidth`.
 */
export default function SelfieCameraCapture({
  onCapture,
  onCancel,
  maxWidth = 1280,
  quality = 0.85,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [status, setStatus] = useState('starting'); // 'starting' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  const stopCamera = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus('starting');
    setErrorMessage('');

    async function startCamera() {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setStatus('error');
        setErrorMessage(
          'Camera access requires a secure (HTTPS) connection. Please upload a photo instead.'
        );
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage(
          'This browser does not support camera capture. Please upload a photo instead.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);

        // Component unmounted (or retried) while the permission prompt was open
        if (cancelled) {
          stopStream(stream);
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play?.().catch(() => {});
        }
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(describeCameraError(err));
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [attempt, stopCamera]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    const scale = sourceWidth > maxWidth ? maxWidth / sourceWidth : 1;
    const targetWidth = Math.round(sourceWidth * scale);
    const targetHeight = Math.round(sourceHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      stopCamera();
      setStatus('error');
      setErrorMessage('Canvas is unavailable in this browser. Please upload a photo instead.');
      return;
    }

    // Mirror horizontally so the capture matches the selfie preview
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);

    stopCamera();

    onCapture?.({
      dataUrl,
      width: targetWidth,
      height: targetHeight,
      originalWidth: sourceWidth,
      originalHeight: sourceHeight,
      approxKb,
    });
  };

  const handleCancel = () => {
    stopCamera();
    onCancel?.();
  };

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/[0.07] px-5 py-8 text-center"
      >
        <CameraOff className="h-9 w-9 text-amber-400" />
        <p className="mt-3 text-sm font-semibold text-amber-200">Camera Unavailable</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-amber-100/80">
          {errorMessage}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="btn-secondary px-4 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
          <button type="button" onClick={handleCancel} className="btn-primary px-4 py-2 text-xs">
            Upload a Photo Instead
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-cyan-400/30 bg-black">
      <div className="relative">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={() => setStatus('ready')}
          className="-scale-x-100 max-h-80 w-full bg-black object-contain"
        />

        {/* Face alignment guide */}
        {status === 'ready' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-[72%] aspect-[3/4] rounded-[50%] border-2 border-dashed border-emerald-400/60" />
          </div>
        )}

        {status === 'starting' && (
          <div className="absolute inset-0 flex min-h-[220px] flex-col items-center justify-center gap-2 bg-black/70 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
            <p className="text-xs text-slate-300">Waiting for camera permission...</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#10131A] px-3 py-2.5">
        <p className="text-[11px] text-slate-400">
          Face the camera straight on, in even light.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCapture}
            disabled={status !== 'ready'}
            className="btn-primary px-4 py-2 text-xs"
          >
            <Camera className="h-3.5 w-3.5" />
            Capture Selfie
          </button>
        </div>
      </div>
    </div>
  );
}

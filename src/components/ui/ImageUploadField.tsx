import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, RefreshCw, Trash2, X } from 'lucide-react';
import { uploadImageFile } from '../../lib/api';

interface ImageUploadFieldProps {
  label: string;
  helperText?: string;
  value: string;
  onChange: (url: string) => void;
  enableCamera?: boolean;
  onUploadFile?: (file: File) => Promise<string>;
  onUploadDataUrl?: (dataUrl: string) => Promise<string>;
}

export function ImageUploadField({
  label,
  helperText = 'PNG, JPG, or WebP up to 3 MB',
  value,
  onChange,
  enableCamera = false,
  onUploadFile,
  onUploadDataUrl,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [uploading, setUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [error, setError] = useState('');

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeCamera = useCallback(() => {
    stopCameraTracks();
    setCameraOpen(false);
  }, [stopCameraTracks]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  const uploadSelectedFile = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const uploader = onUploadFile ?? uploadImageFile;
      const url = await uploader(file);
      onChange(url);
      closeCamera();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;
    await uploadSelectedFile(file);
  };

  const handleStartCamera = async () => {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      captureInputRef.current?.click();
      return;
    }
    setCameraStarting(true);
    try {
      stopCameraTracks();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError('Camera access was denied or unavailable. Please allow camera permission or upload an image file.');
    } finally {
      setCameraStarting(false);
    }
  };

  const handleCaptureSnapshot = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError('Camera preview is still loading. Please wait a moment and try again.');
      return;
    }

    const maxWidth = 960;
    const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Unable to process camera snapshot.');
      return;
    }
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

    setError('');
    setUploading(true);
    try {
      let url = '';
      if (onUploadDataUrl) {
        url = await onUploadDataUrl(dataUrl);
      } else {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
        );
        if (!blob) throw new Error('Unable to create photo file.');
        const file = new File([blob], `captured-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const uploader = onUploadFile ?? uploadImageFile;
        url = await uploader(file);
      }
      onChange(url);
      closeCamera();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save captured photo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-ink-3">{label}</label>
      <div className="mt-1 rounded-md border border-dashed border-line-strong bg-surface-alt p-3">
        {cameraOpen ? (
          <div className="space-y-2.5">
            <div className="relative overflow-hidden rounded-lg border border-line-strong bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-52 w-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted">Position customer in frame and take snapshot.</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeCamera}
                  disabled={uploading}
                  className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleCaptureSnapshot()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#B2D235] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#C3E04B] disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {uploading ? 'Saving Photo...' : 'Take Snapshot'}
                </button>
              </div>
            </div>
          </div>
        ) : value ? (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={value}
                alt={label}
                referrerPolicy="no-referrer"
                className="h-14 w-20 shrink-0 rounded border border-line-strong bg-surface-elevated object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">Photo attached</p>
                <p className="truncate font-mono text-[11px] text-muted">{value}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {enableCamera && (
                <button
                  type="button"
                  onClick={() => void handleStartCamera()}
                  disabled={cameraStarting || uploading}
                  className="inline-flex items-center gap-1 rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retake
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  closeCamera();
                  onChange('');
                }}
                className="inline-flex items-center gap-1 rounded border border-bad-border/35 bg-bad-bg/60 px-2.5 py-1 text-xs font-medium text-bad-text hover:opacity-90"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted">{helperText}</div>
            <div className="flex flex-wrap items-center gap-2">
              {enableCamera && (
                <button
                  type="button"
                  disabled={uploading || cameraStarting}
                  onClick={() => void handleStartCamera()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#8BAE18]/50 bg-[#B2D235]/15 px-3 py-1.5 text-xs font-semibold text-[#8BAE18] hover:bg-[#B2D235]/25 disabled:opacity-60 whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {cameraStarting ? 'Opening Camera...' : 'Capture Photo'}
                </button>
              )}
              <button
                type="button"
                disabled={uploading || cameraStarting}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover disabled:opacity-60 whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5 text-accent" />
                {uploading ? 'Uploading...' : 'Upload Photo'}
              </button>
            </div>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        {enableCamera && (
          <input
            ref={captureInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            capture="user"
            onChange={handleFileChange}
            className="hidden"
          />
        )}
      </div>
      {error && <p className="mt-1 text-xs text-bad-text">{error}</p>}
    </div>
  );
}


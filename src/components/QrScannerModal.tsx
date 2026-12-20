import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, ScanLine } from "lucide-react";
import { Button, Modal } from "./ui";

export function QrScannerModal({
  open,
  onClose,
  onDetected,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (value: string) => void;
}) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const startCamera = async () => {
      setError("");
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is unavailable. Use HTTPS or localhost, then try again.");
        return;
      }

      try {
        const scanner = new Html5Qrcode("qr-scanner-reader");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1.333334 },
          (decodedText) => {
            if (!cancelled && decodedText.trim()) onDetected(decodedText.trim());
          },
          () => {
            // Decode failures are expected between frames; keep scanning silently.
          },
        );
      } catch (cameraError) {
        setError(cameraError instanceof DOMException && cameraError.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access or paste the QR token manually."
          : "Unable to open the camera. Please paste the QR token manually.");
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        void scanner.stop().catch(() => undefined).finally(() => {
          scanner.clear();
        });
      }
    };
  }, [onDetected, open]);

  return (
    <Modal open={open} onClose={onClose} title="Scan QR check-in" eyebrow="Point the camera at a ticket QR" size="md">
      <div className="qr-scanner">
        <div className="qr-scanner-frame">
          <div id="qr-scanner-reader" className="qr-scanner-reader" aria-label="QR code camera preview" />
          <div className="qr-scanner-corners" aria-hidden="true" />
          {!error && <span className="qr-scanner-hint"><ScanLine size={16} /> Align the QR code inside the frame</span>}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        {!error && <p className="muted"><Camera size={14} /> Camera is active. The QR value will be entered automatically when detected.</p>}
        <Button type="button" className="secondary" onClick={onClose}>Close scanner</Button>
      </div>
    </Modal>
  );
}

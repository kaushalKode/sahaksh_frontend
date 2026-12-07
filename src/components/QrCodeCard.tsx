import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Download, FileText, QrCode as QrIcon } from "lucide-react";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { Button, StatusBadge } from "./ui";
import { eventsApi } from "../services/api/events";
import type { Ticket, TicketQr } from "../types/api";
import { errorMessage, formatDateTime, idOf } from "../utils/format";

export function QrCodeImage({
  value,
  size = 180,
  alt = "QR Code",
}: {
  value: string;
  size?: number;
  alt?: string;
}) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl("");
      return;
    }
    QRCode.toDataURL(value, { width: size * 2, margin: 2, color: { dark: "#111214", light: "#ffffff" } })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [size, value]);

  if (!dataUrl) return null;
  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className="qr-image"
    />
  );
}

export type QrVariant = "organization" | "participant" | "visitor";

export interface QrPngBranding {
  variant?: QrVariant;
  brandText?: string;
  presentedBy?: string;
  organizationName?: string;
  gymCode?: string;
}

const qrVariantStyles: Record<QrVariant, { accent: string; label: string; codePrefix: string }> = {
  organization: { accent: "#c99a32", label: "ORGANIZATION INVITE", codePrefix: "GYM CODE" },
  participant: { accent: "#c51f27", label: "PARTICIPANT ENTRY PASS", codePrefix: "TICKET" },
  visitor: { accent: "#3b82f6", label: "VISITOR ENTRY PASS", codePrefix: "TICKET" },
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function buildQrPngDataUrl(value: string, branding?: QrPngBranding): Promise<string> {
  const qrUrl = await QRCode.toDataURL(value, {
    width: 512,
    margin: 2,
    color: { dark: "#111214", light: "#ffffff" },
  });

  if (!branding) return qrUrl;

  const [qrImg, logoImg] = await Promise.all([
    loadImage(qrUrl),
    loadImage(sahakshLogo).catch(() => null),
  ]);

  const variant = branding.variant ?? "organization";
  const theme = qrVariantStyles[variant];
  const width = 640;
  const height = 840;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrUrl;

  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, width, 12);

  if (logoImg) {
    ctx.drawImage(logoImg, width / 2 - 26, 26, 52, 42);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#f4efe4";
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.fillText(branding.brandText ?? "SAHAKSH LEAGUE", width / 2, 102);

  if (branding.presentedBy) {
    ctx.fillStyle = "#c99a32";
    ctx.font = "bold 13px monospace";
    ctx.fillText(branding.presentedBy, width / 2, 126);
  }

  ctx.fillStyle = theme.accent;
  ctx.font = "bold 14px monospace";
  ctx.fillText(theme.label, width / 2, 154);

  const qrSize = 400;
  const qrX = (width - qrSize) / 2;
  const qrY = 178;
  ctx.fillStyle = theme.accent;
  ctx.fillRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  if (branding.organizationName) {
    ctx.fillStyle = "#f4efe4";
    ctx.font = "bold 28px Arial, sans-serif";
    ctx.fillText(branding.organizationName, width / 2, 654, width - 64);
  }

  if (branding.gymCode) {
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 22px monospace";
    ctx.fillText(`${theme.codePrefix}: ${branding.gymCode}`, width / 2, 700, width - 64);
  }

  ctx.fillStyle = "#9e9688";
  ctx.font = "14px Arial, sans-serif";
  ctx.fillText("Sahaksh League · info@sahaksh.com", width / 2, 784);

  return canvas.toDataURL("image/png");
}

export async function downloadQrPng(value: string, filename: string, branding?: QrPngBranding) {
  const outName = filename.endsWith(".png") ? filename : `${filename}.png`;
  const dataUrl = await buildQrPngDataUrl(value, branding);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = outName;
  link.click();
}

export async function shareQrPng(
  value: string,
  filename: string,
  branding?: QrPngBranding,
): Promise<"shared" | "copied"> {
  const outName = filename.endsWith(".png") ? filename : `${filename}.png`;
  const dataUrl = await buildQrPngDataUrl(value, branding);

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], outName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${branding?.organizationName ?? "Sahaksh League"} QR Pass`,
          text: branding?.gymCode ? `Sahaksh League Pass (${branding.gymCode})` : "Sahaksh League QR Pass",
          files: [file],
        });
        return "shared";
      }
    } catch {
      // Fall back to clipboard copy below
    }
  }

  const fallbackText = `${branding?.organizationName ?? "Member"} · ${branding?.gymCode ?? value}`;
  await navigator.clipboard?.writeText(fallbackText);
  return "copied";
}

function eventVenueText(event?: Ticket["event"]) {
  if (!event) return "Venue TBA";
  if (typeof event.venue === "string") return event.venue || "Venue TBA";
  const parts = [
    event.venue?.name ?? event.venueName,
    event.venue?.address ?? event.venueAddress,
    event.venue?.city ?? event.venueCity,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Venue TBA";
}

export async function downloadTicketPdf(qr: TicketQr, fallbackTicket?: Ticket) {
  const ticketNo = qr.ticketNo ?? fallbackTicket?.ticketNo ?? qr.ticketId;
  const ticketType = (qr.ticketType ?? fallbackTicket?.ticketType ?? "VISITOR").toUpperCase();
  const holder = qr.holder ?? fallbackTicket?.holder;
  const event = qr.event ?? fallbackTicket?.event;
  const org = qr.organization ?? fallbackTicket?.organization;
  const competitions = qr.competitions ?? fallbackTicket?.competitions ?? [];

  const qrUrl = await QRCode.toDataURL(qr.qrToken, {
    width: 400,
    margin: 2,
    color: { dark: "#111214", light: "#ffffff" },
  });

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
  doc.setFillColor(18, 20, 24);
  doc.rect(0, 0, 148, 34, "F");
  if (ticketType === "PARTICIPANT") {
    doc.setFillColor(197, 31, 39);
  } else {
    doc.setFillColor(59, 130, 246);
  }
  doc.rect(0, 0, 148, 3, "F");
  try {
    const logoImg = await loadImage(sahakshLogo);
    doc.addImage(logoImg, "PNG", 118, 7, 18, 15);
  } catch {
    // Ignore logo load failure in PDF
  }
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text("SAHAKSH LEAGUE", 12, 13);
  doc.setFontSize(8.5);
  doc.setTextColor(251, 189, 69);
  doc.text("PRESENTED BY LAKHAN MACHINE TOOLS", 12, 19);
  doc.setFontSize(9.5);
  doc.setTextColor(255, 180, 120);
  doc.text(`${ticketType} ENTRY PASS · ${ticketNo}`, 12, 26);

  doc.addImage(qrUrl, "PNG", 94, 42, 42, 42);

  doc.setTextColor(20, 22, 26);
  doc.setFontSize(11);
  let y = 46;
  const line = (label: string, value: string, maxWidth = 76) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 12, y);
    doc.setFont("helvetica", "normal");
    const wrapped = doc.splitTextToSize(value || "—", maxWidth);
    doc.text(wrapped, 12, y + 5);
    y += 6 + wrapped.length * 4.8;
  };

  line("Holder Name", holder?.name ?? "Member");
  if (holder?.username) line("Username", `@${holder.username}`);
  line("Weight", holder?.weight !== undefined && holder?.weight !== null ? `${holder.weight} kg` : "Not specified");
  if (org?.name) line("Organization", org.name);
  line("Event", event?.name ?? "Sahaksh League Event");
  if (event?.startAt) line("Schedule", `${formatDateTime(event.startAt)} - ${formatDateTime(event.endAt)}`);
  line("Venue", eventVenueText(event), 124);

  if (ticketType === "PARTICIPANT") {
    const compNames = competitions.map((c) => c.name).filter(Boolean).join(", ");
    line("Competitions Participated", compNames || "Registered competition(s)", 124);
  }

  doc.setFontSize(8);
  doc.setTextColor(110, 115, 125);
  doc.text(`Status: ${qr.status ?? fallbackTicket?.status ?? "VALID"} | Token: ${qr.qrToken.slice(0, 18)}...`, 12, 192);
  doc.text("Presented by LAKHAN MACHINE TOOLS · Support: info@sahaksh.com", 12, 198);

  doc.save(`${ticketNo}.pdf`);
}

export function QrTicketPass({
  ticket,
  autoReveal = false,
}: {
  ticket: Ticket;
  autoReveal?: boolean;
}) {
  const tId = idOf(ticket);
  const [qr, setQr] = useState<TicketQr | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchQr = async () => {
    if (!tId) return;
    setError("");
    setLoading(true);
    try {
      const res = await eventsApi.getTicketQr(tId);
      setQr(res);
    } catch (err) {
      setError(errorMessage(err, "Unable to load ticket QR pass."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (autoReveal && tId && !qr) {
      void fetchQr();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoReveal, tId]);

  const holder = qr?.holder ?? ticket.holder;
  const event = qr?.event ?? ticket.event;
  const org = qr?.organization ?? ticket.organization;
  const competitions = qr?.competitions ?? ticket.competitions ?? [];
  const ticketType = (qr?.ticketType ?? ticket.ticketType ?? "VISITOR").toUpperCase();
  const ticketNo = qr?.ticketNo ?? ticket.ticketNo ?? tId;
  const status = qr?.status ?? ticket.status ?? "VALID";
  const variant: QrVariant = ticketType === "PARTICIPANT" ? "participant" : "visitor";

  return (
    <article className={`qr-ticket-card qr-variant-${variant}`}>
      <div className="qr-ticket-meta">
        <div className="row-actions">
          <StatusBadge tone={ticketType === "PARTICIPANT" ? "live" : "info"}>
            {ticketType} PASS
          </StatusBadge>
          <StatusBadge tone={status === "USED" ? "warning" : status === "REFUNDED" ? "neutral" : "success"}>
            {status}
          </StatusBadge>
        </div>
        <h3>{ticketNo}</h3>
        <p className="muted">{event?.name ?? "Sahaksh League Event"}</p>
        <dl className="qr-ticket-details">
          <div>
            <dt>Name</dt>
            <dd>{holder?.name ?? "Holder"}</dd>
          </div>
          {holder?.username && (
            <div>
              <dt>Username</dt>
              <dd>@{holder.username}</dd>
            </div>
          )}
          <div>
            <dt>Weight</dt>
            <dd>{holder?.weight !== undefined && holder?.weight !== null ? `${holder.weight} kg` : "—"}</dd>
          </div>
          {org?.name && (
            <div>
              <dt>Organization</dt>
              <dd>{org.name}</dd>
            </div>
          )}
          {event?.startAt && (
            <div>
              <dt>Time</dt>
              <dd>{formatDateTime(event.startAt)}</dd>
            </div>
          )}
          <div>
            <dt>Venue</dt>
            <dd>{eventVenueText(event)}</dd>
          </div>
          {ticketType === "PARTICIPANT" && (
            <div>
              <dt>Competitions</dt>
              <dd>{competitions.map((c) => c.name).filter(Boolean).join(", ") || "—"}</dd>
            </div>
          )}
        </dl>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          {!qr ? (
            <Button type="button" className="secondary" disabled={loading} onClick={fetchQr}>
              <QrIcon size={15} aria-hidden="true" /> {loading ? "Loading QR…" : "Reveal QR pass"}
            </Button>
          ) : (
            <>
              <Button type="button" onClick={() => downloadTicketPdf(qr, ticket)}>
                <FileText size={15} aria-hidden="true" /> Download PDF ticket
              </Button>
              <Button
                type="button"
                className="secondary"
                onClick={() =>
                  downloadQrPng(qr.qrToken, `${ticketNo}.png`, {
                    variant,
                    brandText: "SAHAKSH LEAGUE",
                    presentedBy: "PRESENTED BY LAKHAN MACHINE TOOLS",
                    organizationName: holder?.name ?? "Pass Holder",
                    gymCode: ticketNo,
                  })
                }
              >
                <Download size={15} aria-hidden="true" /> Download QR PNG
              </Button>
            </>
          )}
        </div>
      </div>

      {qr && (
        <div className={`invite-qr-card qr-variant-${variant}`}>
          <div className="invite-qr-brand">
            <img src={sahakshLogo} alt="" className="invite-qr-logo" aria-hidden="true" />
            <strong>
              SAHAKSH <b>LEAGUE</b>
            </strong>
            <span>{ticketType} PASS</span>
          </div>
          <div className="invite-qr-wrap">
            <QrCodeImage value={qr.qrToken} size={142} alt={`QR pass for ${ticketNo}`} />
          </div>
          <div className="invite-qr-org">
            <b>{holder?.name ?? "Pass Holder"}</b>
            <span>{ticketNo}</span>
          </div>
        </div>
      )}
    </article>
  );
}

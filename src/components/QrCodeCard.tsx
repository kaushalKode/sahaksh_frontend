import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Download, FileText, QrCode as QrIcon } from "lucide-react";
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

export async function downloadQrPng(value: string, filename: string) {
  const url = await QRCode.toDataURL(value, {
    width: 512,
    margin: 2,
    color: { dark: "#111214", light: "#ffffff" },
  });
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".png") ? filename : `${filename}.png`;
  link.click();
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

  return (
    <article className="qr-ticket-card">
      <div className="qr-ticket-meta">
        <div className="row-actions">
          <StatusBadge tone={ticketType === "PARTICIPANT" ? "live" : "neutral"}>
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
                onClick={() => downloadQrPng(qr.qrToken, `${ticketNo}.png`)}
              >
                <Download size={15} aria-hidden="true" /> Download QR PNG
              </Button>
            </>
          )}
        </div>
      </div>

      {qr && (
        <div className="qr-ticket-visual">
          <QrCodeImage value={qr.qrToken} size={150} alt={`QR pass for ${ticketNo}`} />
          <small className="muted">Scan at event check-in</small>
        </div>
      )}
    </article>
  );
}

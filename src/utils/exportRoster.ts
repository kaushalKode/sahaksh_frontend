import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { OrganizationRosterResponse } from "../types/api";
import { formatDateTime } from "./format";

function participantRows(roster: OrganizationRosterResponse) {
  return roster.participants.map((p) => ({
    Role: "Participant",
    "Registration No": p.registrationNo,
    Name: p.name,
    Username: p.username ? `@${p.username}` : "",
    Age: p.age ?? "",
    "Weight (kg)": p.weight ?? "",
    Email: p.email ?? "",
    Phone: p.phone ?? "",
    Event: p.event?.name ?? "",
    Competitions: p.competitions.map((c) => c.name).filter(Boolean).join(", "),
    "Registration Status": p.registrationStatus,
    "Payment Status": p.paymentStatus,
    "Order No": p.orderNo ?? "",
    "Ticket No": p.ticketNo ?? "",
    "Ticket Status": p.ticketStatus ?? "",
    "Registered At": p.registeredAt ? formatDateTime(p.registeredAt) : "",
  }));
}

function visitorRows(roster: OrganizationRosterResponse) {
  return roster.visitors.map((v) => ({
    Role: "Visitor",
    Name: v.name,
    Username: v.username ? `@${v.username}` : "",
    Age: v.age ?? "",
    "Weight (kg)": v.weight ?? "",
    Email: v.email ?? "",
    Phone: v.phone ?? "",
    Event: v.event?.name ?? "",
    "Membership Status": v.membershipStatus,
    "Payment Status": v.paymentStatus,
    "Order No": v.orderNo ?? "",
    "Ticket No": v.ticketNo ?? "",
    "Ticket Status": v.ticketStatus ?? "",
    "Joined At": v.joinedAt ? formatDateTime(v.joinedAt) : "",
  }));
}

export function exportRosterToExcel(roster: OrganizationRosterResponse) {
  const wb = XLSX.utils.book_new();
  const pRows = participantRows(roster);
  const vRows = visitorRows(roster);

  const summarySheet = XLSX.utils.json_to_sheet([
    {
      Organization: roster.organization.name,
      Slug: roster.organization.slug,
      "Total Participants": pRows.length,
      "Total Visitors": vRows.length,
      "Exported At": new Date().toLocaleString("en-IN"),
    },
  ]);
  const participantSheet = XLSX.utils.json_to_sheet(
    pRows.length
      ? pRows
      : [
          {
            Role: "Participant",
            "Registration No": "",
            Name: "No participants recorded",
            Username: "",
            Age: "",
            "Weight (kg)": "",
            Email: "",
            Phone: "",
            Event: "",
            Competitions: "",
            "Registration Status": "",
            "Payment Status": "",
            "Order No": "",
            "Ticket No": "",
            "Ticket Status": "",
            "Registered At": "",
          },
        ],
  );
  const visitorSheet = XLSX.utils.json_to_sheet(
    vRows.length
      ? vRows
      : [
          {
            Role: "Visitor",
            Name: "No visitors recorded",
            Username: "",
            Age: "",
            "Weight (kg)": "",
            Email: "",
            Phone: "",
            Event: "",
            "Membership Status": "",
            "Payment Status": "",
            "Order No": "",
            "Ticket No": "",
            "Ticket Status": "",
            "Joined At": "",
          },
        ],
  );

  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");
  XLSX.utils.book_append_sheet(wb, participantSheet, "Participants");
  XLSX.utils.book_append_sheet(wb, visitorSheet, "Visitors");

  const safeSlug = roster.organization.slug.replace(/[^a-z0-9-_]/gi, "-");
  XLSX.writeFile(wb, `${safeSlug}-roster.xlsx`);
}

export function exportRosterToPdf(roster: OrganizationRosterResponse) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const orgName = roster.organization.name;

  doc.setFontSize(16);
  doc.text(`${orgName} — Organization Roster`, 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(95, 100, 110);
  doc.text(
    `Generated: ${new Date().toLocaleString("en-IN")} | Participants: ${roster.participants.length} | Visitors: ${roster.visitors.length}`,
    14,
    22,
  );

  doc.setTextColor(20, 22, 26);
  doc.setFontSize(12);
  doc.text("Participants", 14, 31);

  autoTable(doc, {
    startY: 34,
    head: [[
      "Reg No",
      "Name",
      "Username",
      "Age",
      "Weight",
      "Contact",
      "Event",
      "Competitions",
      "Payment",
      "Ticket No",
    ]],
    body: roster.participants.length
      ? roster.participants.map((p) => [
          p.registrationNo,
          p.name,
          p.username ? `@${p.username}` : "—",
          p.age ?? "—",
          p.weight !== null && p.weight !== undefined ? `${p.weight} kg` : "—",
          p.email || p.phone || "—",
          p.event?.name ?? "—",
          p.competitions.map((c) => c.name).filter(Boolean).join(", ") || "—",
          p.paymentStatus,
          p.ticketNo ?? "—",
        ])
      : [["—", "No participants registered yet", "", "", "", "", "", "", "", ""]],
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [28, 32, 38] },
  });

  const lastY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 70;
  doc.setFontSize(12);
  doc.text("Visitors", 14, lastY + 10);

  autoTable(doc, {
    startY: lastY + 13,
    head: [[
      "Name",
      "Username",
      "Age",
      "Weight",
      "Contact",
      "Event",
      "Member Status",
      "Payment",
      "Ticket No",
      "Ticket Status",
    ]],
    body: roster.visitors.length
      ? roster.visitors.map((v) => [
          v.name,
          v.username ? `@${v.username}` : "—",
          v.age ?? "—",
          v.weight !== null && v.weight !== undefined ? `${v.weight} kg` : "—",
          v.email || v.phone || "—",
          v.event?.name ?? "—",
          v.membershipStatus,
          v.paymentStatus,
          v.ticketNo ?? "—",
          v.ticketStatus ?? "—",
        ])
      : [["No visitors registered yet", "", "", "", "", "", "", "", "", ""]],
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [28, 32, 38] },
  });

  const safeSlug = roster.organization.slug.replace(/[^a-z0-9-_]/gi, "-");
  doc.save(`${safeSlug}-roster.pdf`);
}

import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { toast } from "react-toastify";
import { BRAND } from "../../constants/containers";
import {
  manifestTableStyles,
  pdfDrawSectionHeader,
  pdfAddFooters,
} from "../containerBuilder";
import autoTable from "jspdf-autotable";
import {
  fmtMoney,
  resolveFileUrl,
  loadImageAsBase64,
  formatDate,
  itemLabel,
  fmtDMY,
  docPaidAed,
} from "./OrderModalView.helpers";
import dayjs from "dayjs";

export const makeHandleDownloadHbl =
  ({ hblFrameRef, hblDownloading, setHblDownloading, selectedOrder }) =>
  async () => {
    const doc = hblFrameRef.current?.contentDocument;
    if (!doc || hblDownloading) return;
    setHblDownloading(true);
    try {
      if (doc.fonts?.ready) await doc.fonts.ready;
      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });
      const PW = 210;
      const PH = 297;
      const nodes = Array.from(doc.body.children).filter(
        (el) => !/^(STYLE|SCRIPT)$/.test(el.tagName),
      );
      let first = true;
      for (const el of nodes) {
        const canvas = await html2canvas(el, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
        });
        const pagePx = Math.floor((canvas.width * PH) / PW);
        for (let y = 0; y < canvas.height; y += pagePx) {
          const sliceH = Math.min(pagePx, canvas.height - y);
          if (sliceH < 4) break;
          const part = document.createElement("canvas");
          part.width = canvas.width;
          part.height = sliceH;
          const ctx = part.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, part.width, part.height);
          ctx.drawImage(
            canvas,
            0,
            y,
            canvas.width,
            sliceH,
            0,
            0,
            canvas.width,
            sliceH,
          );
          if (!first) pdf.addPage();
          first = false;
          pdf.addImage(
            part.toDataURL("image/jpeg", 0.95),
            "JPEG",
            0,
            0,
            PW,
            (sliceH * PW) / canvas.width,
          );
        }
      }
      pdf.save(
        `HBL-${selectedOrder?.rgl_booking_number || selectedOrder?.id}.pdf`,
      );
    } catch (err) {
      console.error("HBL download failed:", err);
      toast.error("Failed to download HBL.");
    } finally {
      setHblDownloading(false);
    }
  };

export const makeGenerateOrderPDF =
  ({ getPlaceName, canViewFinanceTotals, billing }) =>
  async (order) => {
    if (!order) return;
    const doc = new jsPDF("p", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    const m = 14;
    const { teal, orange, lightGrey, borderGrey } = BRAND;
    const BOTTOM = ph - 20;
    let y = 0;

    const ensure = (needed = 20) => {
      if (y + needed > BOTTOM) {
        doc.addPage();
        y = 20;
      }
    };
    const val = (v) =>
      v === null || v === undefined || v === "" ? "N/A" : String(v);
    const zebra = (data) => {
      if (data.section === "body" && data.row.index % 2 === 1)
        data.cell.styles.fillColor = lightGrey;
    };
    const tableOpts = {
      ...manifestTableStyles,
      styles: {
        ...manifestTableStyles.styles,
        fontSize: 8,
        overflow: "linebreak",
      },
      margin: { left: m, right: m },
    };
    const subTitle = (text) => {
      ensure(20);
      doc
        .setFont("helvetica", "bold")
        .setFontSize(9)
        .setTextColor(...teal);
      doc.text(text, m, y);
      y += 4;
    };
    const table = (head, body, extra = {}) => {
      autoTable(doc, {
        startY: y,
        head: [head],
        body,
        ...tableOpts,
        didParseCell: zebra,
        ...extra,
      });
      y = doc.lastAutoTable.finalY + 6;
    };
    const empty = (text) => {
      ensure(10);
      doc
        .setFont("helvetica", "italic")
        .setFontSize(9)
        .setTextColor(120, 120, 120);
      doc.text(text, m, y + 2);
      y += 10;
    };
    const section = (title) => {
      ensure(30);
      y = pdfDrawSectionHeader(doc, title, y, m);
    };
    const kv = (title, pairs) => {
      section(title);
      const colW = (pw - m * 2 - 10) / 2;
      for (let i = 0; i < pairs.length; i += 2) {
        const row = pairs.slice(i, i + 2).map(([label, v], ci) => ({
          label,
          lines: doc.splitTextToSize(val(v), colW),
          x: m + ci * (colW + 10),
        }));
        const h = 4 + Math.max(...row.map((c) => c.lines.length)) * 4 + 3;
        ensure(h);
        row.forEach((c) => {
          doc
            .setFont("helvetica", "bold")
            .setFontSize(9)
            .setTextColor(...teal);
          doc.text(c.label, c.x, y);
          doc.setFont("helvetica", "normal").setTextColor(50, 50, 50);
          doc.text(c.lines, c.x, y + 4);
        });
        y += h;
      }
      y += 3;
    };
    const fileTable = (title, files) => {
      section(title);
      if (!files.length) return empty("No files uploaded");
      const urls = files.map(resolveFileUrl);
      table(
        ["#", "File", "Type", "Size", "Link"],
        files.map((f, i) => [
          i + 1,
          f.originalname || "File",
          f.mimetype || "N/A",
          `${((f.size || 0) / 1024).toFixed(1)} KB`,
          urls[i] ? "Open file" : "N/A",
        ]),
        {
          didParseCell(data) {
            zebra(data);
            if (
              data.section === "body" &&
              data.column.index === 4 &&
              urls[data.row.index]
            ) {
              data.cell.styles.textColor = teal;
              data.cell.styles.fontStyle = "bold";
            }
          },
          didDrawCell(data) {
            if (
              data.section === "body" &&
              data.column.index === 4 &&
              urls[data.row.index]
            ) {
              doc.link(
                data.cell.x,
                data.cell.y,
                data.cell.width,
                data.cell.height,
                {
                  url: urls[data.row.index],
                },
              );
            }
          },
        },
      );
    };

    const logo = await loadImageAsBase64("./logo-2.png");
    if (logo) doc.addImage(logo, "PNG", m, 5, 55, 12);

    doc
      .setFont("helvetica", "bold")
      .setFontSize(10)
      .setTextColor(...orange);
    doc.text(`Booking Ref: ${val(order.booking_ref)}`, pw - m, 8, {
      align: "right",
    });
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(60, 60, 60);
    [
      `Status: ${val(order.status)}`,
      `Generated: ${new Date().toLocaleString()}`,
    ].forEach((line, i) =>
      doc.text(line, pw - m, 13 + i * 4, { align: "right" }),
    );

    doc
      .setFont("helvetica", "bold")
      .setFontSize(13)
      .setTextColor(...teal);
    doc.text("ROYAL GULF SHIPPING & LOGISTICS LLC", m, 24);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(7.5)
      .setTextColor(120, 120, 120);
    doc.text("Dubai • London • Karachi • Shenzhen", m, 27.5);
    doc
      .setFont("helvetica", "bold")
      .setFontSize(14)
      .setTextColor(...teal);
    doc.text("ORDER DETAILS REPORT", m, 34);
    doc
      .setDrawColor(...teal)
      .setLineWidth(0.6)
      .line(m, 37, pw - m, 37);
    y = 44;

    const cards = [
      ["Order Form Number", order.rgl_booking_number],
      ["Tracking ID", order.tracking_id],
      ["Status", order.status],
      ["Transport Type", order.transport_type],
      [
        "Created At",
        order.created_at ? new Date(order.created_at).toLocaleString() : null,
      ],
      ["Total Assigned Qty", order.total_assigned_qty],
    ];
    const cw = (pw - m * 2 - 6) / 2;
    const ch = 16;
    cards.forEach((item, i) => {
      const col = i % 2,
        row = Math.floor(i / 2);
      const x = m + col * (cw + 6),
        cy = y + row * (ch + 6);
      doc.setDrawColor(...borderGrey).setFillColor(...lightGrey);
      doc.roundedRect(x, cy, cw, ch, 2, 2, "FD");
      doc.setFillColor(...teal).rect(x, cy, cw, 5, "F");
      doc
        .setFont("helvetica", "bold")
        .setFontSize(9)
        .setTextColor(255, 255, 255);
      doc.text(item[0], x + 2, cy + 4);
      doc.setFont("helvetica", "normal").setTextColor(50, 50, 50);
      doc.text(doc.splitTextToSize(val(item[1]), cw - 6)[0], x + 3, cy + 11);
    });
    y += Math.ceil(cards.length / 2) * (ch + 6) + 5;

    kv("ORDER INFORMATION", [
      ["Booking Ref", order.booking_ref],
      ["RGL Booking #", order.rgl_booking_number],
      ["Point of Origin", getPlaceName(order.point_of_origin)],
      ["Place of Loading", getPlaceName(order.place_of_loading)],
      ["Place of Delivery", getPlaceName(order.place_of_delivery)],
      ["Final Destination", getPlaceName(order.final_destination)],
      ["Shipping Line", order.shipping_line],
      ["Collection Scope", order.collection_scope],
    ]);

    kv("SENDER INFORMATION", [
      ["Sender Name", order.sender_name],
      ["Contact Number", order.sender_contact],
      ["Email", order.sender_email],
      ["Sender Ref", order.sender_ref],
      ["Address", order.sender_address],
      ["Remarks", order.sender_remarks],
    ]);

    const receivers = order.receivers || [];
    section("RECEIVERS");
    if (!receivers.length) empty("No receivers found");
    else {
      table(
        [
          "Receiver",
          "Tracking ID",
          "Status",
          "ETA",
          "Qty",
          "Weight",
          "Contact",
          "Address",
        ],
        receivers.map((r) => [
          r.receiver_name,
          r.tracking_id ||
            (r.shippingDetails || r.shippingdetails || [])[0]?.trackingId ||
            "N/A",
          r.status,
          r.eta ? formatDate(r.eta) : "N/A",
          r.etd ? formatDate(r.etd) : "N/A",
          r.total_number,
          r.total_weight,
          r.receiver_contact,
          r.receiver_address,
        ]),
      );

      for (const rec of receivers) {
        const items = rec.shippingDetails || rec.shippingdetails || [];
        if (!items.length) continue;
        subTitle(`Items for: ${val(rec.receiver_name)}`);
        table(
          [
            "Item Ref",
            "Category",
            "Subcategory",
            "Type",
            "Qty",
            "Weight",
            "Status",
            "ETA",
          ],
          items.map((s) => [
            s.itemRef,
            s.category,
            s.subcategory,
            s.type,
            s.totalNumber,
            s.weight,
            s.status,
            s.eta ? formatDate(s.eta) : "N/A",
          ]),
        );
        items.forEach((sd) => {
          if (!sd.containerDetails?.length) return;
          subTitle(`Container Assignments – ${sd.itemRef || itemLabel(sd)}`);
          table(
            [
              "Container #",
              "Consignment #",
              "Boxes",
              "Weight",
              "Status",
              "ETA",
              "Remaining",
            ],
            sd.containerDetails.map((cd) => [
              cd.container?.container_number || "N/A",
              cd.consignment_number || "N/A",
              cd.assign_total_box,
              cd.assign_weight,
              cd.item_status || cd.status,
              cd.eta ? formatDate(cd.eta) : "N/A",
              cd.remaining_items,
            ]),
          );
        });
      }
    }

    kv("TRANSPORT DETAILS", [
      ["Transport Type", order.transport_type],
      ["Third Party Transport", order.third_party_transport],
      ["Driver Name", order.driver_name],
      ["Driver Contact", order.driver_contact],
      ["Driver NIC", order.driver_nic],
      ["Pickup Location", order.driver_pickup_location],
      ["Truck Number", order.truck_number],
    ]);

    const dropRows = receivers.flatMap((r) =>
      (r.drop_off_details || []).map((d) => [
        r.receiver_name,
        d.drop_method,
        d.dropoff_name,
        d.drop_off_cnic,
        d.drop_off_mobile,
        d.plate_no,
        d.drop_date ? formatDate(d.drop_date) : "N/A",
      ]),
    );
    if (dropRows.length) {
      section("DROP-OFF DETAILS");
      table(
        [
          "Receiver",
          "Method",
          "Name",
          "CNIC / ID",
          "Mobile",
          "Plate No",
          "Drop Date",
        ],
        dropRows,
      );
    }

    section("COLLECTIONS");
    const colRows = receivers.flatMap((r) =>
      (r.collections || []).map((c) => [
        r.receiver_name,
        c.collectionMethod,
        c.collectionScope,
        c.clientReceiverId,
        c.clientReceiverMobile,
        c.plateNo,
        c.deliveryDate ? formatDate(c.deliveryDate) : "N/A",
        (c.items || [])
          .map((it) => `${it.itemRef} (${it.qtyDelivered})`)
          .join(", ") || "N/A",
      ]),
    );
    if (!colRows.length) empty("No collections recorded");
    else
      table(
        [
          "Receiver",
          "Method",
          "Scope",
          "ID / CNIC",
          "Phone",
          "Plate No",
          "Delivery Date",
          "Items Collected",
        ],
        colRows,
      );

    const gatepasses = [
      ...(order.gatepass || []),
      ...receivers.flatMap((r) =>
        (r.collections || []).flatMap((c) => c.gatepass || []),
      ),
    ];
    fileTable("ATTACHMENTS", order.attachments || []);
    fileTable("GATEPASS", gatepasses);

    const tracking = order.tracking || [];
    if (tracking.length) {
      section("STATUS HISTORY");
      table(
        [
          "Status",
          "Module",
          "Container #",
          "Consignment #",
          "Created",
          "Created By",
          "ETA",
          "ETD",
        ],
        tracking.map((t) => [
          t.status,
          t.module,
          t.container_number,
          t.consignment_number,
          fmtDMY(t.created_time),
          t.created_by_name || t.created_by,
          fmtDMY(t.eta),
        ]),
      );
    }

    if (canViewFinanceTotals && billing) {
      const billsList = (billing.vendorBills || []).filter(
        (d) => d.status !== "void",
      );
      const billsPaid = billsList.reduce((s, d) => s + docPaidAed(d), 0);
      kv("FINANCE SUMMARY (AED)", [
        ["Total Invoice", fmtMoney(billing.invoiceTotal, "AED")],
        ["Total Bills", fmtMoney(billing.vendorTotal, "AED")],
        ["Total Received", fmtMoney(billing.received, "AED")],
        ["Total Bills Paid", fmtMoney(billsPaid, "AED")],
        ["Net Profit", fmtMoney(billing.expectedProfit, "AED")],
      ]);
    }

    if (order.order_remarks) {
      const lines = doc.splitTextToSize(order.order_remarks, pw - m * 2 - 6);
      const h = 12 + lines.length * 4;
      ensure(h + 4);
      doc
        .setFillColor(...lightGrey)
        .roundedRect(m, y, pw - m * 2, h, 2, 2, "F");
      doc
        .setFont("helvetica", "bold")
        .setFontSize(10)
        .setTextColor(...teal);
      doc.text("Order Remarks", m + 3, y + 6);
      doc
        .setFont("helvetica", "normal")
        .setFontSize(9)
        .setTextColor(50, 50, 50);
      doc.text(lines, m + 3, y + 11);
      y += h + 4;
    }

    pdfAddFooters(doc, pw, m, `Booking Ref: ${order.booking_ref || "N/A"}`);
    doc.save(`Order_${order.booking_ref || "Unknown"}.pdf`);
  };

export const makeBuildHistoryGroups =
  ({ buildShipmentData, selectedOrder }) =>
  () => {
    const { items } = buildShipmentData();
    const rows = [...(selectedOrder?.tracking || [])].sort(
      (a, b) =>
        new Date(b.created_time) - new Date(a.created_time) ||
        (b.id || 0) - (a.id || 0),
    );

    const byReceiverRef = {};
    const byRef = {};
    items.forEach(({ rec, item }) => {
      const ref = item.itemRef || `id-${item.id}`;
      byReceiverRef[`${rec.id}|${ref}`] = { rec, item };
      if (!byRef[ref]) byRef[ref] = { rec, item };
    });

    const groups = {};
    (selectedOrder?.receivers || []).forEach((rec) => {
      groups[rec.id] = {
        key: rec.id,
        name: rec.receiver_name,
        items: (rec.shippingDetails || rec.shippingdetails || []).map(
          (item) => ({
            key: `${rec.id}-${item.id}`,
            ref: item.itemRef || `id-${item.id}`,
            label: itemLabel(item),
            containerDetails: item.containerDetails || [],
            rows: [],
          }),
        ),
      };
    });
    const orderLevel = { key: "order", name: "Order Level", rows: [] };

    rows.forEach((r) => {
      const hit =
        byReceiverRef[`${r.receiver_id}|${r.item_ref}`] || byRef[r.item_ref];
      const g = hit && groups[hit.rec.id];
      const bucket = g?.items.find(
        (i) => i.ref === (hit.item.itemRef || `id-${hit.item.id}`),
      );
      if (bucket) bucket.rows.push(r);
      else orderLevel.rows.push(r);
    });

    const mergeEvents = (list) => {
      const out = [];
      list.forEach((r) => {
        const minute = dayjs(r.created_time).format("YYYY-MM-DD HH:mm");
        const prev = out.find(
          (e) => e.status === r.status && e.minute === minute,
        );
        const target =
          prev ||
          (out.push({
            id: r.id,
            status: r.status,
            minute,
            created_time: r.created_time,
            module: r.module,
            by: r.created_by_name || "",
            eta: r.eta,
            containers: [],
            consignments: [],
          }),
          out[out.length - 1]);
        if (
          r.container_number &&
          !target.containers.includes(r.container_number)
        )
          target.containers.push(r.container_number);
        if (
          r.consignment_number &&
          !target.consignments.some((c) => c.no === r.consignment_number)
        )
          target.consignments.push({
            no: r.consignment_number,
            id: r.consignment_id,
          });
      });
      return out;
    };

    const buildShipments = (i) => {
      const cids = [];
      i.containerDetails.forEach((cd) => {
        const c = cd.container?.cid;
        if (c != null && !cids.includes(Number(c))) cids.push(Number(c));
      });
      i.rows.forEach((r) => {
        if (r.container_id != null && !cids.includes(Number(r.container_id)))
          cids.push(Number(r.container_id));
      });
      if (cids.length < 2) return null;
      return cids.map((cid, idx) => {
        const cd = i.containerDetails.find(
          (x) => Number(x.container?.cid) === cid,
        );
        const own = i.rows.filter((r) => Number(r.container_id) === cid);
        const first = own[0];
        const events = mergeEvents(
          i.rows.filter(
            (r) => r.container_id == null || Number(r.container_id) === cid,
          ),
        );
        return {
          key: `${i.key}-s${cid}`,
          index: idx + 1,
          container:
            cd?.container?.container_number || first?.container_number || null,
          consignment: {
            no: cd?.consignment_number || first?.consignment_number || null,
            id: cd?.consignment_id || first?.consignment_id || null,
          },
          events,
        };
      });
    };

    const list = Object.values(groups)
      .map((g) => {
        const its = g.items.map((i) => ({
          ...i,
          events: mergeEvents(i.rows),
          shipments: buildShipments(i),
        }));
        const all = its.flatMap((i) => i.events);
        return {
          ...g,
          items: its,
          eventCount: all.length,
          latest: all.sort(
            (a, b) => new Date(b.created_time) - new Date(a.created_time),
          )[0],
        };
      })
      .filter((g) => g.eventCount > 0);

    if (orderLevel.rows.length) {
      const events = mergeEvents(orderLevel.rows);
      list.unshift({
        key: "order",
        name: "Order Level",
        items: [{ key: "order-events", label: null, events }],
        eventCount: events.length,
        latest: events[0],
      });
    }
    return list;
  };

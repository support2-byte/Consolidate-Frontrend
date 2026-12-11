import { toast } from "react-toastify";
import logoPic from "../assets/logo-2.png";
import {
  MANIFEST_COLGROUP,
  manifestHead,
  MF_THEMES,
  renderGroupedManifestRows,
  buildGroupedManifestRows,
  mfStyles,
  mfFmt,
} from "../utils/consignments/ConsignmentShared.helpers";

export const makeGenerateConsignmentNotePDFWithCanvas =
  ({ includedOrders, options, showDoc }) =>
  async (data, allReceivers, selectedOrderObjects = includedOrders) => {
    if (!data.consignment_number) {
      toast.warning(
        "Please enter a consignment number to generate the manifest.",
      );
      return;
    }

    let total_assign_boxes_all = 0;

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        const shippingDetails = receiver.shippingdetails || [];

        shippingDetails.forEach((detail) => {
          const containerDetails = detail.containerDetails || [];

          containerDetails.forEach((container) => {
            total_assign_boxes_all += Number(container.assign_total_box) || 0;
          });
        });
      });
    });

    const uniqueCommoditiesMap = new Map();

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          const category = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodityKey = `${category}${subcategory ? ` - ${subcategory}` : ""}`;

          if (!uniqueCommoditiesMap.has(commodityKey)) {
            uniqueCommoditiesMap.set(commodityKey, {
              commodity: commodityKey,
              totalBoxes: 0,
              totalWeight: 0,
              orders: new Set(),
            });
          }

          const commodityData = uniqueCommoditiesMap.get(commodityKey);

          let assignBoxes = 0;
          detail.containerDetails?.forEach((container) => {
            assignBoxes += Number(container.assign_total_box) || 0;
          });
          commodityData.totalBoxes += assignBoxes;

          commodityData.totalWeight += detail.weight || 0;

          commodityData.orders.add(order.id);
        });
      });
    });

    const uniqueCommodities = Array.from(uniqueCommoditiesMap.values()).map(
      (item) => ({
        commodity: item.commodity,
        totalOrders: item.orders.size,
        totalPkgs: item.totalBoxes,
        totalWeight: item.totalWeight,
      }),
    );

    let manifestData = [];
    let serialNo = 1;
    const processedOrders = new Set();

    allReceivers.forEach((order) => {
      if (processedOrders.has(order.id)) return;
      processedOrders.add(order.id);
      const bookingNumber = order.booking_ref || "N/A";

      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          let containerNo = "";
          if (detail.containerDetails && detail.containerDetails.length > 0) {
            containerNo =
              detail.containerDetails[0]?.container?.container_number || "N/A";
          } else if (order.receiver_containers_json) {
            containerNo = order.receiver_containers_json;
          } else {
            containerNo = "N/A";
          }

          const marksNos = detail.itemRef || "N/A";

          let pkgs = 0;
          detail.containerDetails?.forEach((container) => {
            pkgs += Number(container.assign_total_box) || 0;
          });

          if (pkgs === 0) {
            pkgs = detail.totalNumber || 0;
          }

          const category = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodity = subcategory
            ? `${category} - ${subcategory}`
            : category;

          manifestData.push({
            sno: serialNo++,
            bookingNo: bookingNumber,
            containerNo: containerNo,
            sender: order.sender_name || "N/A",
            receiver: receiver.receiver_name || "N/A",
            marksNos: marksNos,
            pkgs: pkgs,
            weight: detail.weight || 0,
            commodity: commodity,
          });
        });
      });
    });

    manifestData.reduce(
      (total, item) => {
        total.totalPkgs += item.pkgs;
        total.totalWeight += item.weight;
        return total;
      },
      { totalPkgs: 0, totalWeight: 0 },
    );

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    const vesselName = getVesselName(data.vessel);

    const containerNo =
      data.containers && data.containers.length > 0
        ? data.containers[0].containerNo
        : "N/A";

    const containerSize =
      data.containers && data.containers.length > 0
        ? data.containers[0].size
        : "N/A";

    const containerType =
      data.containers && data.containers.length > 0
        ? data.containers[0].containerType
        : "N/A";

    await loadImageAsBase64(logoPic);

    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    tempElement.innerHTML = `<style>
        body {
            font-family: Arial, sans-serif;
            font-size: 13px;
            color: #000;
            line-height: 1.4;
            padding: 20px;
        }

        .container {
            max-width: 850px;
            margin: 0 auto;
            padding: 20px;
        }

        .header {
            text-align: center;
            margin-bottom: 20px;
        }

        .date-row {
            text-align: right;
            font-weight: bold;
            margin-bottom: 10px;
        }

        .title {
            font-weight: bold;
            text-decoration: underline;
            font-size: 16px;
        }

        
        .top-boxes {
            display: flex;
            gap: 20px;
            margin-bottom: 30px;
        }

        .box {
            flex: 1;
            border: 1px solid #000;
        }

        .box-label {
            padding: 2px 5px;
            border-bottom: 1px solid #000;
            min-height: 35px;
        }

        .box-content {
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .highlighted {
            font-weight: bold;
        }

        
        .details-grid {
            display: grid;
            grid-template-columns: 1.2fr 1.2fr 1fr;
            gap: 15px 10px;
            margin-bottom: 40px;
        }

        .underline {
            border-bottom: 1px solid #000;
            display: inline-block;
            min-width: 80px;
        }

        
        .summary-bar {
            display: flex;
            align-items: center;
            gap: 30px;
            margin-bottom: 30px;
        }

        .summary-box {
            border: 1px solid #000;
            padding: 10px 40px;
            font-weight: bold;
        }

        .summary-text {
            font-weight: bold;
        }

        
        .certification-box {
            border: 1px solid #000;
            padding: 15px;
            margin-bottom: 100px;
            width: 90%;
        }

        
        .footer {
            display: flex;
            justify-content: space-between;
        }

        .sign-block {
            width: 300px;
        }

        .sign-line {
            border-top: 1px solid #000;
            margin-bottom: 5px;
        }

        .text-right {
            text-align: left;
        }
        
        
        .container-info {
            display: flex;
            gap: 10px;
            align-items: center;
        }
        
    </style>
</head>

<body>
    <div class="container">
        <div class="header">
            <div class="date-row">DATED: ${new Date().toLocaleString()}</div>
            <div class="title">CONSIGNMENT NOTE: ${data.consignment_number}</div>
        </div>

        <div class="top-boxes">
            <div class="box">
                <div class="box-label">Custom CRN or Customs Machine number</div>
                <div class="box-content"></div>
            </div>
            <div class="box">
                <div class="box-label">
                    <div class="container-info">
                        <span>Container No:</span>
                    </div>
                </div>
                <div class="box-content highlighted">${containerNo} ${containerSize}${containerType}</div>
            </div>
            <div class="box">
                <div class="box-label">Seal No</div>
                <div class="box-content">${data.seal_no || "N/A"}</div>
            </div>
        </div>

        <div class="details-grid">
            <div><strong>VESSEL:</strong> ${vesselName}</div>
            <div><strong>Voyage:</strong> ${data.voyage || "N/A"}</div>
            <div><strong>SHIPPING LINE:</strong> ${data.shipping_line_name || "N/A"}</div>

            <div><strong>Dest:</strong> ${data.destinationName || "N/A"}</div>
            <div><strong>Shipper:</strong> ${data.shipperName || "N/A"}</div>
            <div><strong>BOOKING NO:</strong> ${
              allReceivers.length > 0
                ? allReceivers
                    .map((order) => order.booking_ref)
                    .filter(Boolean)
                    .join(", ")
                : "N/A"
            }</div>

            <div><strong>Comm:</strong> ${uniqueCommodities.length > 0 ? uniqueCommodities.map((c) => c.commodity).join(", ") : "N/A"}</div>
            <div><strong>Origin:</strong> ${data.originName || "N/A"}</div>
            <div>
                <strong>NET Wt:</strong> <span class="underline">${data.net_weight || "0"} KGS</span>
            </div>

            <div><strong>Status:</strong> ${data.status || "N/A"}</div>
            <div><strong class="underline">TRUCK NO</strong> ${
              allReceivers.length > 0
                ? allReceivers
                    .map((order) => order.plate_no)
                    .filter(Boolean)
                    .join(", ")
                : "N/A"
            }</div>
            <div><strong>TOTAL CTNS:</strong> <span class="underline">${Number(total_assign_boxes_all).toLocaleString()}</span></div>
        </div>

        <div class="summary-bar">
            <div class="summary-box">${containerNo} ${containerSize}${containerType}</div>
            <div class="summary-text">
                PKGS: ${Number(total_assign_boxes_all).toLocaleString()} &nbsp; NET WT: ${data.net_weight || "0"} KGS
            </div>
        </div>

        <div class="certification-box">
            I / We hereby certify that goods mentioned in the accompanied packing list have been placed inside the
            container and the container has been sealed by me / us the particulars are true.
        </div>

        <div class="footer">
            <div class="sign-block">
                <div class="sign-line"></div>
                PICT/KICT/QICT Representative<br>Gate Clerk / Dmg Inspector
            </div>
            <div class="sign-block text-right">
                <div class="sign-line"></div>
                Name and Signature of Agent<br>Shipper / Consolidator with stamp
            </div>
        </div>
    </div>`;
    await showDoc(tempElement.innerHTML, {
      title: `consignment-note-${data.consignment_number}`,
      heading: "Consignment Note",
      logType: "Consignment Note",
    });
  };

export const makeGenerateManifestPDFWithCanvas =
  ({ includedOrders, options, showDoc }) =>
  async (
    data,
    allReceivers,
    selectedOrderObjects = includedOrders,
    groupBySubcategory = false,
  ) => {
    if (!data.consignment_number) {
      toast.warn("Please enter a consignment number to generate the manifest.");
      return;
    }

    allReceivers.reduce((acc, order) => {
      acc[order.id] = order.receivers.reduce((recAcc, receiver) => {
        recAcc[receiver.id] = receiver.shippingdetails || [];
        return recAcc;
      }, {});
      return acc;
    }, {});

    let total_assign_boxes_all = 0;
    let total_assign_weight_all = 0;

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        const shippingDetails = receiver.shippingdetails || [];
        shippingDetails.forEach((detail) => {
          const containerDetails = detail.containerDetails || [];
          containerDetails.forEach((container) => {
            total_assign_boxes_all += Number(container.assign_total_box) || 0;
            total_assign_weight_all += Number(container.assign_weight) || 0;
          });
        });
      });
    });

    const logoBase64 = await loadImageAsBase64(logoPic);

    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    const commoditySummary = allReceivers.reduce((summary, order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          const commodity = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodityType = detail.type || "";

          const commodityKey = groupBySubcategory
            ? `${commodity}|${subcategory}`
            : commodity;
          const displayKey =
            groupBySubcategory && subcategory
              ? `${commodity} - ${subcategory}`
              : commodity;

          if (!summary[commodityKey]) {
            summary[commodityKey] = {
              commodity: displayKey,
              commodityType: commodityType,
              totalOrders: new Set(),
              totalPkgs: 0,
              totalWeight: 0,
            };
          }

          summary[commodityKey].totalOrders.add(order.id);

          let assignBoxesForThisDetail = 0;
          let assignWeightForThisDetail = 0;

          if (detail.containerDetails && detail.containerDetails.length > 0) {
            detail.containerDetails.forEach((container) => {
              assignBoxesForThisDetail +=
                Number(container.assign_total_box) || 0;
              assignWeightForThisDetail += Number(container.assign_weight) || 0;
            });
          }

          summary[commodityKey].totalPkgs += assignBoxesForThisDetail;
          summary[commodityKey].totalWeight += assignWeightForThisDetail;
        });
      });

      return summary;
    }, {});

    Object.values(commoditySummary).forEach((item) => {
      item.totalOrders = item.totalOrders.size;
    });

    const commodityArray = Object.values(commoditySummary).sort((a, b) =>
      a.commodity.localeCompare(b.commodity),
    );

    const grandTotal = commodityArray.reduce(
      (total, item) => {
        total.totalOrders += item.totalOrders;
        total.totalPkgs += item.totalPkgs;
        total.totalWeight += item.totalWeight;
        return total;
      },
      { totalOrders: 0, totalPkgs: 0, totalWeight: 0 },
    );

    const containerGroups = {};
    let serialNo = 1;

    const containersData = data.containers || [];

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          let containerNo = "";
          let containerSize = "N/A";
          let containerType = "N/A";

          if (detail.containerDetails && detail.containerDetails.length > 0) {
            containerNo =
              detail.containerDetails[0]?.container?.container_number ||
              order.receiver_containers_json ||
              order.container_number ||
              "N/A";

            containerSize =
              detail.containerDetails[0]?.container?.size ||
              detail.containerDetails[0]?.size ||
              "N/A";

            containerType =
              detail.containerDetails[0]?.container?.containerType ||
              detail.containerDetails[0]?.containerType ||
              "N/A";
          } else {
            containerNo =
              order.receiver_containers_json || order.container_number || "N/A";
          }

          if (containerNo !== "N/A" && containersData.length > 0) {
            const matchedContainer = containersData.find(
              (c) => c.containerNo === containerNo,
            );
            if (matchedContainer) {
              containerSize = matchedContainer.size || containerSize;
              containerType = matchedContainer.containerType || containerType;
            }
          }

          if (containerSize === "N/A") {
            containerSize = order.container_size || "N/A";
          }

          const trackingId = detail.itemRef || "N/A";
          let pkgs = 0;
          let assignWeight = 0;

          detail.containerDetails?.forEach((container) => {
            pkgs += Number(container.assign_total_box) || 0;
            assignWeight += Number(container.assign_weight) || 0;
          });

          if (pkgs === 0) {
            pkgs = detail.totalNumber || 0;
          }

          const commodity = detail.category || "Unknown";
          const subcategory = detail.subcategory
            ? ` - ${detail.subcategory}`
            : "";
          const fullCommodity = `${commodity}${subcategory}`;

          if (!containerGroups[containerNo]) {
            containerGroups[containerNo] = {
              containerNumber: containerNo,
              containerSize: containerSize,
              containerType: containerType,
              data: [],
            };
          }

          containerGroups[containerNo].data.push({
            sno: serialNo++,
            groupKey: `${order.id}-${receiver.id}`,
            orderNo: order.rgl_booking_number || "N/A",
            containerNo: containerNo,
            sender: order.sender_name || "N/A",
            receiver: receiver.receivername || "N/A",
            trackingId: trackingId,
            pkgs: pkgs,
            weight: assignWeight,
            commodity: fullCommodity,
            category: detail.category || "Unknown",
            subcategory: detail.subcategory || "",
            marksAndNumber: receiver.marksandnumber || "N/A",
          });
        });
      });
    });

    Object.keys(containerGroups).forEach((containerNo) => {
      const containerData = containerGroups[containerNo].data;
      const containerTotal = containerData.reduce(
        (total, item) => {
          total.totalPkgs += item.pkgs;
          total.totalWeight += item.weight;
          return total;
        },
        { totalPkgs: 0, totalWeight: 0 },
      );

      containerGroups[containerNo].containerTotal = containerTotal;
    });

    const manifestTotals = Object.values(containerGroups).reduce(
      (total, container) => {
        total.totalPkgs += container.containerTotal.totalPkgs;
        total.totalWeight += container.containerTotal.totalWeight;
        return total;
      },
      { totalPkgs: 0, totalWeight: 0 },
    );

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    const vesselName = getVesselName(data.vessel);

    tempElement.innerHTML = `
        <style>
          * { box-sizing: border-box; }
          body { 
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; 
            margin: 0; padding: 0; 
            color: #2c3e50; background: white; 
            line-height: 1.4; 
            font-size: 11px; 
          }
          .header { 
            padding: 4mm 4mm; 
            display: flex; 
            justify-content: space-between; 
            align-items: start; 
          }
          .header-logo { width: 185px; opacity: 0.95;   image-rendering: optimizeQuality;-webkit-image-rendering: optimizeQuality; } 
          .header-left { display: flex; gap: 0mm; flex-direction: column; line-height: 0;}
          .header-consignment { font-size: 14px; font-weight: bold; margin: 0; }
          .header-right { text-align: right; flex-shrink: 0; }
          .header h1 { margin: 0 0 2mm 0; font-size: 20px; font-weight: 600; }
          .header p { margin: 0.5mm 0; font-size: 10px; opacity: 0.9; }
          .summary-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(85mm, 1fr)); 
            gap: 4mm; 
            margin-bottom: 8mm; 
          }
          .card { 
            background: linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%); 
            border: 1px solid #e9ecef; 
            border-radius: 8px; 
            padding: 6mm; 
            display: flex; 
            flex-direction: column; 
            justify-content: space-between; 
            box-shadow: 0 2px 8px rgba(0,0,0,0.08); 
            transition: transform 0.2s ease; 
          }
          .card:hover { transform: translateY(-1px); }
          .card-header { 
            background: linear-gradient(135deg, #0d6c6a 0%, #1abc9c 100%); 
            color: white; 
            padding: 2mm 3mm; 
            border-radius: 6px 6px 0 0; 
            font-size: 10px; 
            font-weight: 600; 
            text-align: center; 
          }
          .card-value { 
            font-size: 12px; 
            color: #2c3e50; 
            font-weight: 500; 
            text-align: center; 
            margin-top: 1mm; 
          }
          .section { 
            margin-bottom: 4mm; 
            background: #fff; 
            border-radius: 8px; 
            box-shadow: 0 2px 10px rgba(0,0,0,0.06); 
            page-break-inside: avoid; 
          }
          .section-header { 
            padding: 1mm 3mm; 
            font-size: 15px; 
            margin: 0; 
          }
          .section-content { padding: 6mm; background: #f8f9fa; }
          .details-grid { 
            display: flex; 
            flex-Direction:colums;
            gap: 6mm; 
            font-size: 10px; 
          }
          .details-grid dt { 
            font-weight: 600; 
            color: #0d6c6a; 
            margin-bottom: 2mm; 
            font-size: 11px; 
          }
          .details-grid dd { 
            margin: 0 0 4mm 0; 
            color: #34495e; 
            padding: 2mm; 
            background: white; 
            border-left: 3px solid #1abc9c; 
            border-radius: 0 4px 4px 0; 
          }
          .remarks-box { 
            background: linear-gradient(145deg, #f8f9fa 0%, #e9ecef 100%); 
            border-radius: 8px; 
            padding: 6mm; 
            margin-bottom: 18mm; 
            font-style: italic; 
            color: #5a6c7d; 
            font-size: 10px; 
            border-left: 4px solid #f58220; 
            box-shadow: inset 0 2px 4px rgba(0,0,0,0.05); 
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            font-size: 9px; 
            border: 1px solid #909090;
          }
          th { 
            text-align: center; 
            font-weight: normal;
          }
          td { 
            padding: 2mm; 
            border-bottom: 1px solid #e9ecef; 
            vertical-align: top; 
            text-align: center;
            font-weight: 600;
          }
          tr:nth-child(even) td { background: #f8f9fa; }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: #e3f2fd; }
          .orders-title { 
            background: linear-gradient(135deg, #f58220 0%, #e67e22 100%); 
            color: white; 
            padding: 3mm 6mm; 
            font-size: 14px; 
            font-weight: 600; 
            margin-bottom: 2mm; 
            border-radius: 6px 6px 0 0; 
          }
          .receiver-detail { 
            margin-bottom: 8mm; 
            padding: 6mm; 
            background: white; 
            border-radius: 8px; 
            box-shadow: 0 2px 6px rgba(0,0,0,0.05); 
            border-left: 4px solid #1abc9c; 
          }
          .receiver-header { 
            background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); 
            color: white; 
            padding: 4mm; 
            border-radius: 6px 6px 0 0; 
            font-size: 13px; 
            font-weight: 600; 
            margin: -6mm -6mm 4mm -6mm; 
          }
          .shipping-item { 
            margin-bottom: 6mm; 
            padding: 4mm; 
            background: #f8f9fa; 
            border-radius: 6px; 
            border-left: 3px solid #f58220; 
          }
          .shipping-header { 
            font-size: 12px; 
            color: #e67e22; 
            margin-bottom: 3mm; 
            font-weight: 600; 
          }
          .container-subtable { 
            font-size: 8px; 
            margin-top: 3mm; 
          }
          .container-subtable th { 
            background: #3498db; 
            color: white; 
            padding: 2mm; 
          }
          .container-subtable td { 
            padding: 2mm; 
            border-bottom: 1px solid #bdc3c7; 
          }
          .footer { 
            margin-top: 12mm; 
            padding-top: 5mm; 
            border-top: 2px solid #0d6c6a; 
            color: #7f8c8d; 
            font-size: 10px; 
            text-align: center; 
            font-style: italic; 
          }
          .page-break { page-break-before: always; }
        </style>
        
      <div class="header">
          <div class="header-left">
            <img src="${logoBase64}" alt="Company Logo" class="header-logo" onerror="this.style.display='none';">
            <div>
                <h2>ROYAL GULF SHIPPING & LOGISTICS LLC</h2>
                <h5 style="color: gray;">Dubai • London • Karachi • Shenzhen</h5>
            </div>
            <h2>CONSOLIDATION MANIFEST - CONSIGNMENT LEVEL</h2>

          </div>
          <div class="header-right">
        <h1>Manifest Report</h1>
        <p class="header-consignment">Consignment ID: ${data.consignment_number || "N/A"}</p>
        <p>POL: ${data.originName || "N/A"}</p>
        <p>POD: ${data.destinationName || "N/A"}</p>
        <p>ETA: ${data.eta}</p>
        <p>Vessel / Voyage: ${vesselName}, ${data.voyage}</p>
        <p>Generated: ${new Date().toLocaleString()}</p>
      </div>
        </div>

        <div class="section">
    <div class="section">
            <h2 class="section-header">PARTIES</h2>
            <div style="display: flex; flex-direction: column; margin-left: 10px;">
                <div style="display: flex;gap: 50px;">
                    <h5>Shipper:</h5>
                    <h5>${data.shipperName}</h5>
                </div>
                <div style="display: flex;gap: 37px;">
                    <h5>Consignee:</h5>
                    <h5>${data.consigneeName}</h5>
                </div>
            </div>
        </div>

        <div class="section" >
        <h2 class="section-header">CONSIGNMENT SUMMARY</h2>
        <table>
            <thead>
                <tr style="border-bottom: 1px solid #909090;">
                    <th style="border: 1px solid #ddd;">TOTAL CONTAINERS</th>
                    <th style="border: 1px solid #ddd;">TOTAL ORDERS</th>
                    <th style="border: 1px solid #ddd;">TOTAL PACKAGES</th>
                    <th style="border: 1px solid #ddd;">TOTAL WEIGHT (KGS)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td style="border: 1px solid #ddd;">${data.containers?.length || 0}</td>
                    <td style="border: 1px solid #ddd;">${selectedOrderObjects?.length || allReceivers?.length || 0}</td>
                    <td style="border: 1px solid #ddd;">${Number(total_assign_boxes_all).toLocaleString()} Packages</td>
                    <td style="border: 1px solid #ddd;">${Number(total_assign_weight_all).toFixed(2)}</td>
                </tr>
            </tbody>
        </table>
    </div>

        ${
          data.containers && data.containers.length > 0
            ? `
        <div class="section">
            <h2 class="section-header">COMMODITY SUMMARY (ALL CONTAINERS)</h2>
            <small>System clubs all orders with the same commodity and shows combined packages & weight.</small>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr>
                        <th style="border: 1px solid #ddd;">COMMODITY</th>
                        <th style="border: 1px solid #ddd;">TOTAL ORDERS</th>
                        <th style="border: 1px solid #ddd;">TOTAL PKGS</th>
                        <th style="border: 1px solid #ddd;">TOTAL WEIGHT (KGS)</th>
                    </tr>
                </thead>
                <tbody>
                                    ${commodityArray
                                      .map(
                                        (item) => `
                    <tr>
                        <td style="text-align:left; border: 1px solid #ddd;font-weight: normal;">${item.commodity}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${item.totalOrders}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${item.totalPkgs.toLocaleString()}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${Number(item.totalWeight).toFixed(2)}</td>
                    `,
                                      )
                                      .join("")}

                                        <tr style="background-color: #f5f5f5; font-weight: bold;">
                        <td style="text-align: left; padding: 12px; border: 1px solid #ddd;">TOTAL (All Commodities)</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">${grandTotal.totalOrders}</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">${grandTotal.totalPkgs.toLocaleString()}</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">
                            ${grandTotal.totalWeight}</td>
                    </tr>
                </tbody>
            </table>
        </div>`
            : ""
        }

        <div class="section" style="page-break-before: always;">
            <h2 class="section-header">DETAILED MANIFEST - CONTAINER WISE</h2>
            
            ${Object.values(containerGroups)
              .map(
                (container, containerIndex) => `
                <div style="margin-bottom: 6mm;">
                    <div class="container-header">
                        <h2><span>Container: ${container.containerNumber}</span>
                        <span>Size: ${container.containerSize}${container.containerType}</span></h2>
                    </div>
                    <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px;">
                        ${MANIFEST_COLGROUP}
                        ${manifestHead(MF_THEMES.print)}
                        <tbody>
                            ${renderGroupedManifestRows(buildGroupedManifestRows(container.data), MF_THEMES.print)}
                            <tr>
                                <td colspan="6" style="${mfStyles(MF_THEMES.print).total}text-align:right;">Container Total:</td>
                                <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${container.containerTotal.totalPkgs.toLocaleString()}</td>
                                <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${mfFmt(container.containerTotal.totalWeight)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `,
              )
              .join("")}
            <table style="margin-top:4mm;width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px;">
                ${MANIFEST_COLGROUP}
                <tbody>
                    <tr>
                        <td colspan="6" style="${mfStyles(MF_THEMES.print).total}text-align:right;">GRAND TOTAL (All Containers):</td>
                        <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${manifestTotals.totalPkgs.toLocaleString()}</td>
                        <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${mfFmt(manifestTotals.totalWeight)}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p><strong>Generated:</strong> ${new Date().toLocaleString()} | <strong>Total Containers:</strong> ${Object.keys(containerGroups).length}</p>
            <p style="margin-top: 2mm; font-size: 9px; opacity: 0.7;">© ${new Date().getFullYear()} Royal Gulf Shipping Management System | This manifest is computer-generated and legally binding.</p>
        </div>
    </div>`;

    await showDoc(tempElement.innerHTML, {
      title: `manifest${groupBySubcategory ? "-subcategory" : ""}-${data.consignment_number}`,
      heading: groupBySubcategory ? "Manifest with Subcategory" : "Manifest",
      logType: groupBySubcategory ? "Manifest with Subcategory" : "Manifest",
    });
  };

export const makeGenerateContainersAndOrdersPDFWithCanvas =
  ({ includedOrders, options, showDoc }) =>
  async (data, allReceivers, selectedOrderObjects = includedOrders) => {
    if (!data.consignment_number) {
      toast.warn("Please enter a consignment number to generate the manifest.");
      return;
    }

    const containerOrdersMap = {};

    if (data.containers && data.containers.length > 0) {
      data.containers.forEach((container) => {
        containerOrdersMap[container.containerNo] = {
          container: container,
          orders: [],
        };
      });
    } else {
      containerOrdersMap["DEFAULT"] = {
        container: {
          containerNo: "DEFAULT",
          size: "N/A",
          type: "N/A",
          seal_no: "N/A",
        },
        orders: [],
      };
    }

    if (allReceivers && allReceivers.length > 0) {
      allReceivers.forEach((order) => {
        let assignedContainerNo = null;

        if (order.receivers && order.receivers.length > 0) {
          order.receivers.forEach((receiver) => {
            if (
              receiver.shippingdetails &&
              receiver.shippingdetails.length > 0
            ) {
              receiver.shippingdetails.forEach((shippingDetail) => {
                if (
                  shippingDetail.containerDetails &&
                  shippingDetail.containerDetails.length > 0
                ) {
                  const containerDetail = shippingDetail.containerDetails[0];
                  if (
                    containerDetail.container &&
                    containerDetail.container.container_number
                  ) {
                    assignedContainerNo =
                      containerDetail.container.container_number;
                  }
                }
              });
            }
          });
        }

        if (!assignedContainerNo && order.receiver_containers_json) {
          assignedContainerNo = order.receiver_containers_json;
        }

        if (
          !assignedContainerNo &&
          order.receivers &&
          order.receivers.length > 0
        ) {
          const receiver = order.receivers[0];
          if (receiver.containers && receiver.containers.length > 0) {
            assignedContainerNo = receiver.containers[0];
          }
        }

        if (assignedContainerNo && containerOrdersMap[assignedContainerNo]) {
          containerOrdersMap[assignedContainerNo].orders.push(order);
        } else {
          const firstKey = Object.keys(containerOrdersMap)[0];
          if (firstKey) {
            containerOrdersMap[firstKey].orders.push(order);
          }
        }
      });
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return "N/A";
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };

    const calculateContainerStats = (orders) => {
      if (!orders || orders.length === 0) {
        return {
          totalOrders: 0,
          totalPackages: 0,
          totalWeight: 0,
          grossWeight: 0,
        };
      }

      let totalOrders = 0;
      let totalPackages = 0;
      let totalWeight = 0;

      orders.forEach((order) => {
        totalOrders++;

        if (order.receivers && order.receivers.length > 0) {
          order.receivers.forEach((receiver) => {
            if (
              receiver.shippingdetails &&
              receiver.shippingdetails.length > 0
            ) {
              receiver.shippingdetails.forEach((item) => {
                let packagesForItem = 0;
                let weightForItem = 0;

                if (item.containerDetails && item.containerDetails.length > 0) {
                  item.containerDetails.forEach((containerDetail) => {
                    packagesForItem +=
                      Number(containerDetail.assign_total_box) || 0;
                    weightForItem += Number(containerDetail.assign_weight) || 0;
                  });
                } else {
                  packagesForItem = parseInt(item.totalNumber) || 0;
                  weightForItem = parseFloat(item.weight) || 0;
                }

                totalPackages += packagesForItem;
                totalWeight += weightForItem;
              });
            }
          });
        }
      });

      const totalAllContainersWeight = Object.keys(containerOrdersMap).reduce(
        (sum, key) => {
          const ordersInContainer = containerOrdersMap[key].orders;
          const containerWeight = ordersInContainer.reduce((wSum, order) => {
            let weight = 0;
            if (order.receivers && order.receivers.length > 0) {
              order.receivers.forEach((receiver) => {
                if (
                  receiver.shippingdetails &&
                  receiver.shippingdetails.length > 0
                ) {
                  receiver.shippingdetails.forEach((item) => {
                    if (
                      item.containerDetails &&
                      item.containerDetails.length > 0
                    ) {
                      item.containerDetails.forEach((containerDetail) => {
                        weight += Number(containerDetail.assign_weight) || 0;
                      });
                    } else {
                      weight += parseFloat(item.weight) || 0;
                    }
                  });
                }
              });
            }
            return wSum + weight;
          }, 0);
          return sum + containerWeight;
        },
        0,
      );

      const grossWeightRatio =
        totalAllContainersWeight > 0
          ? totalWeight / totalAllContainersWeight
          : 1;
      const grossWeight = data.gross_weight
        ? parseFloat(data.gross_weight) * grossWeightRatio
        : totalWeight;

      return {
        totalOrders: totalOrders,
        totalPackages: totalPackages,
        totalWeight: totalWeight,
        grossWeight: grossWeight,
      };
    };

    const calculateCommoditySummary = (orders) => {
      const commodityMap = {};

      if (orders && orders.length > 0) {
        orders.forEach((order) => {
          if (order.receivers && order.receivers.length > 0) {
            order.receivers.forEach((receiver) => {
              if (
                receiver.shippingdetails &&
                receiver.shippingdetails.length > 0
              ) {
                receiver.shippingdetails.forEach((item) => {
                  const commodity = item.category || "General";
                  const subcategory = item.subcategory || "";
                  const commodityType = item.type || "N/A";

                  const commodityKey = subcategory
                    ? `${commodity}|${subcategory}`
                    : commodity;
                  const displayName = subcategory
                    ? `${commodity} - ${subcategory} (${commodityType})`
                    : commodity;

                  if (!commodityMap[commodityKey]) {
                    commodityMap[commodityKey] = {
                      commodity: displayName,
                      totalOrders: new Set(),
                      totalPackages: 0,
                      totalWeight: 0,
                    };
                  }

                  commodityMap[commodityKey].totalOrders.add(order.id);

                  let packagesForItem = 0;
                  let weightForItem = 0;

                  if (
                    item.containerDetails &&
                    item.containerDetails.length > 0
                  ) {
                    item.containerDetails.forEach((containerDetail) => {
                      packagesForItem +=
                        Number(containerDetail.assign_total_box) || 0;
                      weightForItem +=
                        Number(containerDetail.assign_weight) || 0;
                    });
                  } else {
                    packagesForItem = parseInt(item.totalNumber) || 0;
                    weightForItem = parseFloat(item.weight) || 0;
                  }

                  commodityMap[commodityKey].totalPackages += packagesForItem;
                  commodityMap[commodityKey].totalWeight += weightForItem;
                });
              }
            });
          }
        });
      }

      return Object.values(commodityMap)
        .map((item) => ({
          commodity: item.commodity,
          totalOrders: item.totalOrders.size,
          totalPackages: item.totalPackages,
          totalWeight: item.totalWeight,
        }))
        .sort((a, b) =>
          a.commodity.localeCompare(b.commodity, undefined, {
            sensitivity: "base",
          }),
        );
    };

    const getDetailedManifestData = (orders) => {
      const detailedData = [];
      let serialNumber = 1;

      if (orders && orders.length > 0) {
        orders.forEach((order) => {
          if (order.receivers && order.receivers.length > 0) {
            order.receivers.forEach((receiver) => {
              if (
                receiver.shippingdetails &&
                receiver.shippingdetails.length > 0
              ) {
                receiver.shippingdetails.forEach((item) => {
                  let packages = 0;
                  let weight = 0;

                  if (
                    item.containerDetails &&
                    item.containerDetails.length > 0
                  ) {
                    item.containerDetails.forEach((containerDetail) => {
                      packages += Number(containerDetail.assign_total_box) || 0;
                      weight += Number(containerDetail.assign_weight) || 0;
                    });
                  } else {
                    packages = parseInt(item.totalNumber) || 0;
                    weight = parseFloat(item.weight) || 0;
                  }

                  const commodity = item.category || "N/A";
                  const subcategory = item.subcategory || "";
                  const fullCommodity = subcategory
                    ? `${commodity} - ${subcategory}`
                    : commodity;

                  detailedData.push({
                    sno: serialNumber++,
                    groupKey: `${order.id}-${receiver.id}`,
                    orderNumber: order.rgl_booking_number || `ORD-${order.id}`,
                    orderNo: order.rgl_booking_number || `ORD-${order.id}`,
                    sender: order.sender_name || "N/A",
                    receiver: receiver.receivername || "N/A",
                    marksNos: receiver.marksandnumber || "N/A",
                    marksAndNumber: receiver.marksandnumber || "N/A",
                    packages: packages,
                    pkgs: packages,
                    weight: weight,
                    commodity: fullCommodity,
                    category: commodity,
                    subcategory: subcategory,
                  });
                });
              }
            });
          }
        });
      }

      return detailedData;
    };

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    getVesselName(data.vessel);

    const logoBase64 = await loadImageAsBase64(logoPic);

    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    let allContainersHTML = "";
    let containerCounter = 0;

    Object.keys(containerOrdersMap).forEach((containerNo) => {
      const containerData = containerOrdersMap[containerNo];
      const orders = containerData.orders;

      const containerStats = calculateContainerStats(orders);
      const commoditySummary = calculateCommoditySummary(orders);
      const detailedData = getDetailedManifestData(orders);

      containerCounter++;

      const pageBreakClass = containerCounter > 1 ? "page-break" : "";

      allContainersHTML += `
        <div class="${pageBreakClass}" style="margin-top: ${containerCounter > 1 ? "30px" : "0"}">
                    <div class="container-title">
            CONTAINER ${containerCounter}: ${containerNo} | SIZE: ${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"}
          </div>
          
                    <div class="section-title">CONTAINER SUMMARY - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>
          ${
            orders.length > 0
              ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="border-right: #7e7e7e 1px solid;">ORDERS IN CONTAINER</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL PACKAGES</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL WEIGHT (KGS)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalOrders}</td>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalPackages}</td>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalWeight.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          `
              : `
          <div style="text-align: center; padding: 30px; background: #f9f9f9; border: 1px dashed #ccc; margin-bottom: 20px;">
            <h4 style="color: #666; font-style: italic;">NO ORDERS FOUND IN THIS CONTAINER</h4>
            <p style="color: #999;">This container has no orders assigned to it.</p>
          </div>
          `
          }
          
                    ${
                      orders.length > 0
                        ? `
          <div class="section-title">CONTAINER COMMODITY SUMMARY - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>

          <div class="note">Commodity-wise breakdown for this container</div>
          ${
            commoditySummary.length > 0
              ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="text-align:left; border-right: #7e7e7e 1px solid;">COMMODITY</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL ORDERS</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL PKGS</th>
                <th>TOTAL WEIGHT (KGS)</th>
              </tr>
            </thead>
            <tbody>
              ${commoditySummary
                .map(
                  (item) => `
              <tr>
                <td style="text-align:left;border-right: #7e7e7e 1px solid;">${item.commodity}</td>

                <td style="border-right: #7e7e7e 1px solid;">${item.totalOrders}</td>
                <td style="border-right: #7e7e7e 1px solid;">${item.totalPackages}</td>
                <td>${item.totalWeight.toFixed(2)}</td>
              </tr>
              `,
                )
                .join("")}
              <tr class="total-row">
                <td class="bold" style="text-align:left;border-right: #7e7e7e 1px solid;">TOTAL</td>
                <td class="bold" style="border-right: #7e7e7e 1px solid;">${commoditySummary.reduce((sum, item) => sum + item.totalOrders, 0)}</td>
                <td class="bold" style="border-right: #7e7e7e 1px solid;">${commoditySummary.reduce((sum, item) => sum + item.totalPackages, 0)}</td>
                <td class="bold">${commoditySummary.reduce((sum, item) => sum + item.totalWeight, 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          `
              : '<p style="text-align: center; color: #666; font-style: italic;">No commodity data available</p>'
          }
          `
                        : ""
                    }
          
          ${
            orders.length > 0
              ? `<div class="section-title">DETAILED MANIFEST - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>
          ${
            detailedData.length > 0
              ? `
          <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:10px;margin-bottom:25px;">
            ${MANIFEST_COLGROUP}
            ${manifestHead(MF_THEMES.container)}
            <tbody>
              ${renderGroupedManifestRows(buildGroupedManifestRows(detailedData), MF_THEMES.container)}
              <tr>
                <td colspan="6" style="${mfStyles(MF_THEMES.container).total}text-align:right;">TOTAL:</td>
                <td style="${mfStyles(MF_THEMES.container).total}text-align:right;">${detailedData.reduce((sum, item) => sum + item.packages, 0).toLocaleString()}</td>
                <td style="${mfStyles(MF_THEMES.container).total}text-align:right;">${mfFmt(detailedData.reduce((sum, item) => sum + item.weight, 0))}</td>
              </tr>
            </tbody>
          </table>
          `
              : '<p style="text-align: center; color: #666; font-style: italic;">No detailed manifest data available</p>'
          }
          `
              : ""
          }
        </div>
      `;
    });

    tempElement.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
      }

      body {
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        margin: 0;
        padding: 0;
        color: #2c3e50;
        background: white;
        line-height: 1.4;
        font-size: 11px;
      }

      .header {
        display: flex;
        justify-content: space-between;
        align-items: start;
        border-bottom: 2px solid #f58220;
        margin-bottom: 20px;
        padding-bottom: 15px;
      }

      .header-logo {
        width: 185px;
        opacity: 0.95;
      }

      .header-left {
        display: flex;
        flex-direction: column;
      }

      .header-consignment {
        font-size: 14px;
        font-weight: bold;
        margin: 0;
        color: #f58220;
      }

      .header-right {
        text-align: right;
        flex-shrink: 0;
      }

      .header h2 {
        margin: 0 0 2mm 0;
        font-size: 20px;
        font-weight: 600;
      }

      .header p {
        margin: 0.5mm 0;
        font-size: 10px;
        opacity: 0.9;
      }

      .section-title {
        font-size: 16px;
        font-weight: bold;
        color: #000000;
        margin: 25px 0 10px 0;
        padding-bottom: 5px;
        border-bottom: 2px solid #f58220;
        text-transform: uppercase;
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 25px;
        font-size: 11px;
        border: 1px solid #7e7e7e;
      }

      .data-table th {
        color: #000000;
        font-weight: bold;
        text-align: center;
        padding: 10px 8px;
        border-bottom: 1px solid #7e7e7e;
        text-transform: uppercase;
        background-color: #f8f9fa;
      }

      .data-table td {
        padding: 8px;
        text-align: center;
        border-right: 1px solid #e0e0e0;
      }

      .data-table tr {
        border-bottom: 1px solid #e0e0e0;
      }

      .data-table tr:hover {
        background-color: #f5f5f5;
      }

      .data-table .total-row {
        font-weight: bold;
        background-color: #e8f5e8;
      }

      .container-title {
        font-size: 15px;
        font-weight: bold;
        color: #000000;
        margin: 30px 0 15px 0;
        background: #f5f5f5;
        padding: 12px;
        border-left: 4px solid #f58220;
        border-radius: 4px;
      }

      .page-break {
        page-break-before: always;
        padding-top: 20px;
      }

      .note {
        font-size: 10px;
        color: #666666;
        font-style: italic;
        margin: 5px 0 15px 0;
      }

      .footer {
        margin-top: 40px;
        padding-top: 20px;
        text-align: center;
        color: #000000;
        font-size: 11px;
        border-top: 2px solid #f58220;
      }

      .footer-line {
        margin: 5px 0;
      }

      .shipper-info {
        display: flex;
        flex-direction: column;
        margin: 20px 0;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 6px;
      }

      .shipper-row {
        display: flex;
        margin: 5px 0;
      }

      .shipper-label {
        font-weight: bold;
        min-width: 120px;
      }
    </style>

    <div class="header">
      <div class="header-left">
        <img src="${logoBase64}" alt="Company Logo" class="header-logo" onerror="this.style.display='none';">
        <div>
          <h2 style="margin: 5px 0;">ROYAL GULF SHIPPING & LOGISTICS LLC</h2>
          <h5 style="color: gray; margin: 3px 0;">Dubai • London • Karachi • Shenzhen</h5>
        </div>
        <h2 style="color: #f58220; margin-top: 10px;">CONSOLIDATION MANIFEST - CONTAINER LEVEL</h2>
      </div>
      <div class="header-right">
        <p class="header-consignment">Consignment: ${data.consignment_number || "N/A"}</p>
        <p>Total Containers: ${data.containers ? data.containers.length : 0}</p>
        <p>POL: ${data.originName || "N/A"}</p>
        <p>POD: ${data.destinationName || "N/A"}</p>
        <p>ETD: ${formatDate(data.eta) || "N/A"}</p>
        <p>ETA: ${formatDate(data.eta) || "N/A"}</p>
        <p>Generated: ${new Date().toLocaleString()}</p>
      </div>
    </div>

    <div class="shipper-info">
      <div class="shipper-row">
        <div class="shipper-label">Shipper:</div>
        <div>${data.shipperName || "N/A"}</div>
      </div>
      <div class="shipper-row">
        <div class="shipper-label">Consignee:</div>
        <div>${data.consigneeName || "N/A"}</div>
      </div>
    </div>

        ${allContainersHTML || '<p style="text-align: center; color: red; font-weight: bold;">No container data available</p>'}

    <div class="footer">
      <div class="footer-line">Generated by Royal Gulf Shipping Management System</div>
      <div class="footer-line">Date: ${new Date().toLocaleDateString()} | Time: ${new Date().toLocaleTimeString()}</div>
    </div>
    `;

    await showDoc(tempElement.innerHTML, {
      title: `container-orders-${data.consignment_number}`,
      heading: "Container & Orders PDF",
      logType: "Container & Orders PDF",
    });
  };

const loadImageAsBase64 = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = url;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
  });

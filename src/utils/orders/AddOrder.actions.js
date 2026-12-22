import { api } from "../../libs/client";
import { toast } from "react-toastify";
import { emptyPartyIdState } from "./partyIds";
import {
  snakeToCamel,
  loadImageAsBase64,
  camelToSnake,
} from "./AddOrder.helpers";
import logoPic from "../../assets/logo-2.png";

export const makeFetchOrder =
  ({
    setIsLoading,
    initialReceiver,
    initialShippingDetail,
    setFormData,
    navigate,
  }) =>
  async (id) => {
    setIsLoading(true);
    try {
      const response = await api.get(`/api/orders/${id}`, {
        params: { includeContainer: true },
      });

      if (!response.data) throw new Error("Invalid response data");

      const orderData = response.data;

      const safeParseArray = (value, fallback = []) => {
        if (Array.isArray(value)) return value;
        if (!value) return fallback;
        if (typeof value === "string") {
          try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : fallback;
          } catch (e) {
            console.warn("Failed to parse JSON array:", e.message);
            return fallback;
          }
        }
        return fallback;
      };

      let attachments = safeParseArray(orderData.attachments);
      let gatepass = safeParseArray(orderData.gatepass);

      const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
      const toAbs = (u) =>
        /^(https?:|blob:|data:)/i.test(u)
          ? u
          : `${apiBase}/${String(u).replace(/^\/+/, "")}`;

      const normalizeFiles = (arr) =>
        arr
          .map((item) => {
            if (typeof item === "string") {
              return {
                url: toAbs(item),
                originalname: item.split("?")[0].split("/").pop(),
              };
            }
            const raw = item?.url || item?.secure_url || item?.path;
            return raw ? { ...item, url: toAbs(raw) } : null;
          })
          .filter(Boolean);

      attachments = normalizeFiles(attachments);
      gatepass = normalizeFiles(gatepass);

      const camelData = {};

      Object.keys(orderData).forEach((key) => {
        let value = orderData[key];

        if (["eta", "etd", "delivery_date", "drop_date"].includes(key)) {
          if (value) {
            const date = new Date(value);
            value = !isNaN(date.getTime())
              ? date.toISOString().split("T")[0]
              : "";
          } else {
            value = "";
          }
        }

        camelData[snakeToCamel(key)] = value ?? "";
      });

      camelData.senderType = orderData.sender_type || "sender";
      camelData.transportType = orderData.transport_type || "Drop Off";
      camelData.collectionScope = orderData.collection_scope || "Partial";
      camelData.collectionMethod = orderData.collection_method || "";
      camelData.deliveryDate = camelData.deliveryDate || "";
      camelData.plateNo = orderData.plate_no || "";

      camelData.placeOfLoading = orderData.place_of_loading?.toString() || "";
      camelData.placeOfDelivery = orderData.place_of_delivery?.toString() || "";
      camelData.pointOfOrigin = orderData.point_of_origin?.toString() || "";
      camelData.finalDestination =
        orderData.final_destination?.toString() || "";

      const ownerPrefix =
        camelData.senderType === "sender" ? "sender" : "receiver";
      const ownerFields = [
        "name",
        "contact",
        "address",
        "email",
        "ref",
        "remarks",
      ];

      ownerFields.forEach((field) => {
        const snakeKey = `${ownerPrefix}_${field}`;
        if (orderData[snakeKey] !== undefined) {
          const camelKey = `${ownerPrefix}${field.charAt(0).toUpperCase() + field.slice(1)}`;
          camelData[camelKey] = orderData[snakeKey] || "";
        }
      });

      camelData.selectedSenderOwner = orderData.selected_sender_owner || "";
      camelData[`${ownerPrefix}Cnic`] = orderData.sender_cnic || "";
      camelData[`${ownerPrefix}EmiratesId`] =
        orderData.sender_emirates_id || "";
      camelData[`${ownerPrefix}Passport`] =
        orderData.sender_passport_number || "";
      delete camelData.senderPassportNumber;
      if (ownerPrefix !== "sender") {
        delete camelData.senderCnic;
        delete camelData.senderEmiratesId;
      }

      const rawReceivers = orderData.receivers || [];
      const panel2Prefix =
        camelData.senderType === "sender" ? "receiver" : "sender";
      const panel2ListKey =
        camelData.senderType === "sender" ? "receivers" : "senders";

      const mappedReceivers = rawReceivers.map((rec, index) => {
        const camelRec = {
          ...initialReceiver,
          id: rec.id,
          shippingDetails: [],
          isNew: false,
        };

        Object.keys(rec).forEach((apiKey) => {
          const camelKey = snakeToCamel(apiKey);
          let val = rec[apiKey];

          if (["receiver_name", "sender_name"].includes(apiKey)) {
            camelRec[`${panel2Prefix}Name`] = val || "";
          } else if (["receiver_contact", "sender_contact"].includes(apiKey)) {
            camelRec[`${panel2Prefix}Contact`] = val || "";
          } else if (["receiver_address", "sender_address"].includes(apiKey)) {
            camelRec[`${panel2Prefix}Address`] = val || "";
          } else if (["receiver_email", "sender_email"].includes(apiKey)) {
            camelRec[`${panel2Prefix}Email`] = val || "";
          } else if (
            apiKey === "receiver_marks_and_number" ||
            apiKey === "marksAndNumber"
          ) {
            camelRec[`${panel2Prefix}MarksNumber`] = val || "";
          } else if (apiKey === "receiver_ref" || apiKey === "sender_ref") {
            camelRec[`${panel2Prefix}Ref`] = val || "";
          } else if (apiKey === "cnic") {
            camelRec[`${panel2Prefix}Cnic`] = val || "";
          } else if (apiKey === "emirates_id") {
            camelRec[`${panel2Prefix}EmiratesId`] = val || "";
          } else if (apiKey === "passport_number") {
            camelRec[`${panel2Prefix}Passport`] = val || "";
          } else {
            camelRec[camelKey] = val ?? "";
          }
        });

        const shippingDetailsRaw =
          rec.shippingDetails || rec.shippingdetails || [];
        camelRec.shippingDetails = shippingDetailsRaw.map((sd) => {
          const camelSd = { ...initialShippingDetail };

          Object.keys(sd).forEach((sdKey) => {
            camelSd[snakeToCamel(sdKey)] = sd[sdKey] ?? "";
            if (sdKey === "consignmentStatus") {
              camelSd.status = sd[sdKey] ?? "";
            }
          });

          camelSd.containerDetails = (
            sd.containerDetails ||
            sd.container_details ||
            []
          ).map((cd) => ({
            ...cd,
            totalNumber: cd.total_number ?? cd.totalNumber ?? "",
          }));

          return camelSd;
        });

        if (!camelRec.shippingDetails.length) {
          camelRec.shippingDetails = [{ ...initialShippingDetail }];
        }

        camelRec.dropOffDetails = Array.isArray(rec.drop_off_details)
          ? rec.drop_off_details.map((drop) => ({
              dropMethod: drop.drop_method || drop.dropMethod || "",
              dropoffName: drop.dropoff_name || drop.dropoffName || "",
              dropOffCnic: drop.drop_off_cnic || drop.dropOffCnic || "",
              dropOffMobile: drop.drop_off_mobile || drop.dropOffMobile || "",
              plateNo: drop.plate_no || drop.plateNo || "",
              dropDate: drop.drop_date
                ? new Date(drop.drop_date).toISOString().split("T")[0]
                : "",
            }))
          : [];

        return camelRec;
      });

      if (!mappedReceivers.length) {
        mappedReceivers.push({
          ...initialReceiver,
          shippingDetails: [{ ...initialShippingDetail }],
          isNew: true,
        });
      }

      camelData[panel2ListKey] = mappedReceivers;
      camelData.senders =
        camelData.senderType === "receiver" ? mappedReceivers : [];
      const dropOffDetailsObj = {};
      mappedReceivers.forEach((rec, index) => {
        if (rec.dropOffDetails && rec.dropOffDetails.length > 0) {
          dropOffDetailsObj[index] = rec.dropOffDetails;
        }
      });
      camelData.dropOffDetails = dropOffDetailsObj;

      if (Object.keys(dropOffDetailsObj).length > 0) {
        camelData.selectedReceiverForDropOff =
          Object.keys(dropOffDetailsObj)[0];
      }

      setFormData(camelData);
    } catch (err) {
      console.error("[fetchOrder] Error:", err);
      toast.error(
        err.response?.data?.error || err.message || "Failed to fetch order",
      );
      if (err.response?.status === 404) navigate("/orders");
    } finally {
      setIsLoading(false);
    }
  };

export const makeHandleChange =
  ({ setFormData, errors, setErrors }) =>
  (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "transportType" && value !== prev.transportType) {
        updated.dropMethod = "";
        updated.dropoffName = "";
        updated.dropOffCnic = "";
        updated.dropOffMobile = "";
        updated.plateNo = "";
        updated.dropDate = "";
        updated.collectionMethod = "";
        updated.clientReceiverName = "";
        updated.clientReceiverId = "";
        updated.clientReceiverMobile = "";
        updated.deliveryDate = "";
        updated.gatepass = [];
        updated.driverName = "";
        updated.driverContact = "";
        updated.driverNic = "";
        updated.driverPickupLocation = "";
        updated.truckNumber = "";
        updated.thirdPartyTransport = "";
        updated.dropOffDetails = {};
        updated.selectedReceiver = "";
      }
      if (name === "dropMethod" && value === "RGSL Pickup") {
        updated.dropoffName = "";
        updated.dropOffCnic = "";
        updated.dropOffMobile = "";
      }
      if (name === "collectionMethod" && value === "Delivered by RGSL") {
        updated.clientReceiverName = "";
        updated.clientReceiverId = "";
        updated.clientReceiverMobile = "";
      }
      if (name === "senderType" && value !== prev.senderType) {
        const oldPrefix = prev.senderType;
        const fields = [
          "Name",
          "Contact",
          "Address",
          "Email",
          "Ref",
          "Remarks",
          "Cnic",
          "EmiratesId",
          "Passport",
        ];
        fields.forEach((key) => {
          const oldKey = `${oldPrefix}${key}`;
          if (updated[oldKey]) updated[oldKey] = "";
        });
        Object.assign(updated, emptyPartyIdState(oldPrefix));
      }
      if (name === "selectedReceiver" && value !== prev.selectedReceiver) {
        if (
          prev.selectedReceiver !== "" &&
          updated.dropOffDetails[prev.selectedReceiver]
        ) {
          delete updated.dropOffDetails[prev.selectedReceiver];
        }
      }
      return updated;
    });
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

export const makeCreateReceiptHTML =
  ({ getPlaceName }) =>
  async (order) => {
    const logoBase64 = await loadImageAsBase64(logoPic);

    const formatDate = (dateString) => {
      if (!dateString) return "";
      try {
        const date = new Date(dateString);
        return (
          date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }) +
          " " +
          date.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
      } catch {
        return dateString || "";
      }
    };

    const currentDate = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    const currentTime = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const senderName = order.sender_name || "N/A";
    const senderContact = order.sender_contact || "N/A";
    const senderEmail = order.sender_email || "N/A";

    const receiver =
      order.receivers && order.receivers[0] ? order.receivers[0] : {};
    const receiverName = receiver.receiver_name || "N/A";
    const receiverContact = receiver.receiver_contact || "N/A";
    const receiverEmail = receiver.receiver_email || "N/A";

    const shippingDetails =
      receiver.shippingDetails || receiver.shippingdetails || [];

    let totalQty = 0;
    let totalWeight = 0;

    shippingDetails.forEach((item) => {
      totalQty += parseInt(item.totalNumber || 0);
      totalWeight += parseFloat(item.weight || 0);
    });

    if (shippingDetails.length === 0) {
      totalQty = parseInt(receiver.total_number || 0);
      totalWeight = parseFloat(receiver.total_weight || 0);
    }

    const containers = receiver.containers || [];
    const containerInfo = containers.length > 0 ? containers[0] : "N/A";

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body {
                font-family: Arial, sans-serif;
                color: #333;
                line-height: 1.3;
                margin: 0;
                padding: 20px;
                background-color: #f4f4f4;
                width: 210mm;
                min-height: 297mm;
            }

            .document-container {
                background: #fff;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
                border: 1px solid #ccc;
                box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
                min-height: 257mm;
            }

            
            .top-banner {
                background-color: #1a4731;
                color: white;
                text-align: center;
                padding: 10px;
                font-size: 32px;
                font-weight: bold;
                letter-spacing: 2px;
                margin-bottom: 20px;
            }

            
            .header-section {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
            }

            .logo-area {
                display: flex;
                align-items: center;
            }

            .logo-icon {
                width: 80px;
                margin-right: 15px;
            }

            .company-name img {
                width: 250px;
                height: auto;
            }

            .disclaimer-bubble {
                border: 2px solid #ff4d4d;
                border-radius: 50%;
                padding: 15px;
                width: 200px;
                text-align: center;
                color: #ff4d4d;
                font-size: 11px;
                font-weight: bold;
                min-height: 100px;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            
            .order-title {
                text-align: center;
                font-weight: bold;
                font-size: 18px;
                margin: 10px 0;
                text-transform: uppercase;
            }

            .dated-text {
                font-weight: bold;
                font-size: 13px;
                margin-bottom: 5px;
            }

            
            table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 15px;
            }

            th, td {
                border: 1px solid #777;
                padding: 8px;
                text-align: left;
                font-size: 12px;
                vertical-align: top;
            }

            .table-header {
                background-color: #f9f9f9;
                text-align: center;
                font-style: italic;
                font-weight: bold;
            }

            
            .small-red-text {
                color: #d35400;
                font-size: 10px;
                margin: 10px 0;
                line-height: 1.2;
            }

            .order-info-bar {
                display: flex;
                justify-content: space-between;
                margin: 15px 0;
                font-size: 13px;
                font-weight: bold;
            }

            .bold-declaration {
                font-size: 12px;
                font-weight: bold;
                font-style: italic;
                margin: 15px 0;
            }

            
            .terms-title {
                color: #ff4d4d;
                font-size: 14px;
                margin-top: 20px;
            }

            .terms-list {
                font-size: 10px;
                color: #2c3e50;
                padding-left: 0;
                list-style: none;
            }

            .terms-list li {
                margin-bottom: 3px;
            }

            .final-confirmation {
                text-align: center;
                font-weight: bold;
                margin-top: 30px;
                font-size: 14px;
            }

            
            .order-items-table {
                margin: 20px 0;
            }

            .order-items-table .table-header {
                background-color: #1a4731;
                color: white;
            }

            .total-row {
                background-color: #f2f2f2;
                font-weight: bold;
            }

            
            .signature-section {
                margin-top: 40px;
                display: flex;
                justify-content: space-between;
            }

            .signature-box {
                text-align: center;
                border-top: 1px solid #333;
                padding-top: 10px;
                width: 45%;
            }

            
            @media print {
                body {
                    background-color: white;
                    padding: 0;
                }
                
                .document-container {
                    box-shadow: none;
                    border: none;
                    padding: 10px;
                }
            }
        </style>
    </head>
    <body>
        <div class="document-container">
            <div class="top-banner">STORAGE & DISTRIBUTION</div>

            <div class="header-section">
                <div class="logo-area">
                    <div class="company-name">
                            <img src="${logoBase64 || ""}" alt="Company Logo">

                    </div>
                </div>
                <div class="disclaimer-bubble">
                    In case of any Lost or Damage for Non-Insured Cargo. US$ 15 PER PKG claim would be adjusted
                </div>
            </div>

            <div class="order-title">ORDER ACKNOWLEDGEMENT</div>
            <div class="dated-text">Dated: ${currentDate} ${currentTime}</div>

            <table>
                <tr>
                    <td class="table-header" style="width: 50%;">Sender</td>
                    <td class="table-header" style="width: 50%;">Receiver</td>
                </tr>
                <tr>
                    <td>
                        <strong>${senderName}</strong><br><br>
                        Contact Person: ${senderName}<br>
                        Passport No: <br>
                        CNIC: <br>
                        Tel: ${senderContact}<br>
                        E-Mail: ${senderEmail}
                    </td>
                    <td>
                        <strong>${receiverName}</strong><br><br>
                        Contact Person: ${receiverName}<br>
                        Passport No: <br>
                        Emirates ID: <br>
                        Tel: ${receiverContact}<br>
                        E-Mail: ${receiverEmail}
                    </td>
                </tr>
            </table>

            <div class="small-red-text">
                This paper serves as a legal responsibility of sender & receiver for the contents of the cargo being shipped
                through the company Royal Gulf Shipping & Logistics LLC. The Sender and Receiver will be responsible for any
                loss/ damage which results in case of any prohibited items attempted to be shipped through this order.
            </div>

            <div class="order-title">ACKNOWLEDGMENT AND ACCEPTANCE OF ORDER</div>

            <div class="order-info-bar">
                <div><u> Order Date:</u> <span>${formatDate(order.created_at)}</span></div>
                <div><u> Order Number:</u> <span>${order.booking_ref}</span></div>
                <div><u> Customer No:</u> <span>${order.rgl_booking_number}</span></div>
            </div>

            <p style="font-size: 12px;">We are in receipt of your Order as detailed below:</p>

            <table class="order-items-table">
                <tr class="table-header">
                    <td>QTY</td>
                    <td>DESCRIPTION</td>
                    <td>Order No</td>
                    <td>Form No</td>
                    <td>Port of Loading</td>
                    <td>Port of Destination</td>
                </tr>
                ${
                  shippingDetails.length > 0
                    ? shippingDetails
                        .map(
                          (item) => `
                <tr>
                    <td style="text-align: center;">${item.totalNumber || 0}</td>
                    <td>${item.category || "N/A"}</td>
                    <td style="text-align: center;">${order.booking_ref || "N/A"}</td>
                    <td>${order.rgl_booking_number || "N/A"}</td>
                    <td>${getPlaceName(order.place_of_loading) || "N/A"}</td>
                    <td>${getPlaceName(order.final_destination) || "N/A"}</td>
                </tr>
                `,
                        )
                        .join("")
                    : `
                <tr>
                    <td style="text-align: center;">${totalQty || 0}</td>
                    <td>General Items</td>
                    <td style="text-align: center;">${order.booking_ref || "N/A"}</td>
                    <td>${containerInfo}</td>
                    <td>${order.place_of_loading || "N/A"}</td>
                    <td>${order.final_destination || "N/A"}</td>
                </tr>
                `
                }
                <tr class="total-row">
                    <td style="text-align: center;">${totalQty}</td>
                    <td colspan="5">TOTAL PACKAGES: ${totalQty} | TOTAL WEIGHT: ${totalWeight} kg</td>
                </tr>
            </table>

            <div class="dated-text" style="text-decoration: underline;">Mode: ${order.transport_type || "Drop Off"}</div>

            <div class="bold-declaration">
                I, the sender, whose name and address are given on the item, certify that the particulars given in this
                declaration are correct and that this item does not contain any dangerous article or articles prohibited by
                legislation or by <u>postal or customs regulations.</u>
            </div>

            <div class="terms-title">Terms & Conditions</div>
            <ul class="terms-list">
                <li>*All the information provided on order acknowledgement is as per the information provided by the sender.</li>
                <li>*Customer (Sender/Receiver) acknowledges that the company will not be held liable for any loss or damage
                    caused by customs inspections, fair wear & tear & Natural Disaster.</li>
                <li>*All shipments will be inspected by Customs / ANF teams at terminals and there being if any extra cost
                    incurred will be borne by the sender Or receiver.</li>
                <li>*Transit time provided are tentative and could be change with / without prior notice upon vessels and
                    customs clearance.</li>
            </ul>

            <div class="signature-section">
                <div class="signature-box">
                    <strong>Sender's Signature</strong><br>
                    ${senderName}
                </div>
                <div class="signature-box">
                    <strong>Receiver's Signature</strong><br>
                    ${receiverName}
                </div>
            </div>

            <div class="final-confirmation">
                We confirm acceptance of said order, with terms as stated above.
            </div>

        </div>
    </body>
    </html>
    `;
  };

export const makeHandleSave =
  ({
    setIsLoading,
    formData,
    firstStatus,
    isEditMode,
    emailStatuses,
    isStatusEmailOn,
    orderId,
    fetchOrder,
    navigate,
  }) =>
  async () => {
    setIsLoading(true);

    const formDataToSend = new FormData();
    const dateFields = ["eta", "etd", "dropDate", "deliveryDate"];

    const coreFields = {
      booking_ref: formData.bookingRef,
      rgl_booking_number: formData.rglBookingNumber,
      place_of_loading: formData.placeOfLoading,
      point_of_origin: formData.pointOfOrigin,
      final_destination: formData.finalDestination,
      place_of_delivery: formData.placeOfDelivery,
      order_remarks: formData.orderRemarks,
      storage_rate: formData.storageRate ?? "",
      storage_free_days: formData.storageFreeDays ?? "",
      eta: formData.eta,
      etd: formData.etd,
      sender_type: formData.senderType,
      selected_sender_owner: formData.selectedSenderOwner || "",
      booking_confirmation_id: formData.importedBookingId || "",
    };

    Object.entries(coreFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (dateFields.includes(key) && value === "") {
          return;
        }
        formDataToSend.append(key, value);
      }
    });

    const ownerPrefix =
      formData.senderType === "sender" ? "sender" : "receiver";
    const ownerFields = [
      "Name",
      "Contact",
      "Address",
      "Email",
      "Ref",
      "Remarks",
    ];

    ownerFields.forEach((field) => {
      const value = formData[`${ownerPrefix}${field}`] || "";
      formDataToSend.append(`${ownerPrefix}_${field.toLowerCase()}`, value);
    });
    formDataToSend.append(
      `${ownerPrefix}_cnic`,
      formData[`${ownerPrefix}Cnic`] || "",
    );
    formDataToSend.append(
      `${ownerPrefix}_emirates_id`,
      formData[`${ownerPrefix}EmiratesId`] || "",
    );
    formDataToSend.append(
      `${ownerPrefix}_passport`,
      formData[`${ownerPrefix}Passport`] || "",
    );

    const panel2Items =
      formData.senderType === "receiver"
        ? formData.senders
        : formData.receivers;
    const panel2FieldPrefix =
      formData.senderType === "sender" ? "receiver" : "sender";
    const panel2ArrayKey = `${panel2FieldPrefix}s`;

    const panel2ToSend = panel2Items.map((item) => ({
      id: item.id || null,
      [`${panel2FieldPrefix}_name`]:
        formData.senderType === "sender"
          ? item.receiverName || ""
          : item.senderName || "",
      [`${panel2FieldPrefix}_contact`]:
        formData.senderType === "sender"
          ? item.receiverContact || ""
          : item.senderContact || "",
      [`${panel2FieldPrefix}_address`]:
        formData.senderType === "sender"
          ? item.receiverAddress || ""
          : item.senderAddress || "",
      [`${panel2FieldPrefix}_email`]:
        formData.senderType === "sender"
          ? item.receiverEmail || ""
          : item.senderEmail || "",
      [`${panel2FieldPrefix}_marks_and_number`]:
        item[`${panel2FieldPrefix}MarksNumber`] || "",
      [`${panel2FieldPrefix}_cnic`]: item[`${panel2FieldPrefix}Cnic`] || "",
      [`${panel2FieldPrefix}_emirates_id`]:
        item[`${panel2FieldPrefix}EmiratesId`] || "",
      [`${panel2FieldPrefix}_passport`]:
        item[`${panel2FieldPrefix}Passport`] || "",
      [`${panel2FieldPrefix}_ref`]:
        formData.senderType === "sender"
          ? item.receiverRef || ""
          : item.senderRef || "",
      eta: item.eta || "",
      etd: item.etd || "",
      shipping_line: item.shippingLine || "",
      full_partial: item.fullPartial || "Full",
      qty_delivered: item.qtyDelivered || "",
      status: item.status || firstStatus?.order_status,
      remarks: item.remarks || "",
      containers: Array.isArray(item.containers) ? item.containers.flat() : [],
      send_email_notification: item.sendEmailNotification !== false,
    }));

    formDataToSend.append(panel2ArrayKey, JSON.stringify(panel2ToSend));

    const orderItemsToSend = [];
    panel2Items.forEach((item, receiverIndex) => {
      (item.shippingDetails || []).forEach((sd, j) => {
        const snakeItem = {};

        Object.keys(sd).forEach((key) => {
          if (
            key !== "remainingItems" &&
            key !== "containerDetails" &&
            key !== "trackingId"
          ) {
            snakeItem[camelToSnake(key)] = sd[key] || "";
          }
        });

        snakeItem.container_details = (sd.containerDetails || []).map((cd) => {
          const snakeCd = {};
          Object.keys(cd).forEach((ck) => {
            snakeCd[camelToSnake(ck)] = cd[ck];
          });
          return snakeCd;
        });

        snakeItem.item_ref =
          sd.itemRef ||
          sd.item_ref ||
          `ORDER-ITEM-REF-${receiverIndex + 1}-${j + 1}-${Date.now()}`;
        snakeItem.existing_id = sd.id || null;
        snakeItem.receiver_index = receiverIndex;

        orderItemsToSend.push(snakeItem);
      });
    });

    formDataToSend.append("order_items", JSON.stringify(orderItemsToSend));

    const transportFields = {
      transport_type: formData.transportType || "Drop Off",
      collection_scope: formData.collection_scope || "Partial",
      collection_method: formData.collectionMethod || "",
      third_party_transport: formData.thirdPartyTransport || "",
      driver_name: formData.driverName || "",
      driver_contact: formData.driverContact || "",
      driver_nic: formData.driverNic || "",
      driver_pickup_location: formData.driverPickupLocation || "",
      truck_number: formData.truckNumber || "",
      client_receiver_name: formData.clientReceiverName || "",
      client_receiver_id: formData.clientReceiverId || "",
      client_receiver_mobile: formData.clientReceiverMobile || "",
      delivery_date: formData.deliveryDate || "",
      plate_no: formData.plateNo || "",
    };

    Object.entries(transportFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        if (dateFields.includes(key.replace("_", "")) && value === "") return;
        formDataToSend.append(key, value);
      }
    });

    const flattenedDropOffDetails = [];

    if (
      formData.dropOffDetails &&
      typeof formData.dropOffDetails === "object"
    ) {
      Object.keys(formData.dropOffDetails).forEach((receiverIndex) => {
        const entries = formData.dropOffDetails[receiverIndex];
        if (Array.isArray(entries) && entries.length > 0) {
          entries.forEach((detail) => {
            flattenedDropOffDetails.push({
              receiver_index: receiverIndex,
              drop_method: detail.dropMethod || null,
              dropoff_name: detail.dropoffName || null,
              drop_off_cnic: detail.dropOffCnic || null,
              drop_off_mobile: detail.dropOffMobile || null,
              plate_no: detail.plateNo || null,
              drop_date: detail.dropDate || null,
            });
          });
        }
      });
    }

    formDataToSend.append(
      "drop_off_details",
      JSON.stringify(flattenedDropOffDetails),
    );

    ["attachments", "gatepass"].forEach((key) => {
      const value = formData[key];
      if (Array.isArray(value) && value.length > 0) {
        const newFiles = value.filter((item) => item instanceof File);
        const existing = value.filter((item) => !(item instanceof File));

        newFiles.forEach((file) => {
          formDataToSend.append(key, file);
        });

        if (existing.length > 0) {
          formDataToSend.append(
            `${camelToSnake(key)}_existing`,
            JSON.stringify(existing),
          );
        }
      }
    });

    formDataToSend.append(
      "send_email_notification",
      formData.sendEmailNotification ? "true" : "false",
    );

    const hasEmailOverrides = emailStatuses.some(
      (s) => isStatusEmailOn(s) !== (s.send_email === true),
    );

    if (!isEditMode && hasEmailOverrides) {
      formDataToSend.append(
        "status_email_config",
        JSON.stringify(
          emailStatuses.map((s) => ({
            order_status: s.order_status,
            send_email: isStatusEmailOn(s),
          })),
        ),
      );
    }

    try {
      const endpoint = isEditMode ? `/api/orders/${orderId}` : "/api/orders";
      const method = isEditMode ? "put" : "post";

      const saveRes = await api[method](endpoint, formDataToSend, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const zohoFailed = saveRes?.data?.zohoIds?.failed || [];

      if (isEditMode) {
        await fetchOrder(orderId);
      } else {
        navigate("/orders");
      }

      toast.success(
        isEditMode
          ? "Order updated successfully"
          : "Order created successfully",
      );
      if (zohoFailed.length) {
        toast.warn(
          `Order saved, but CNIC / Emirates ID / Passport could not be updated in Zoho for: ${zohoFailed.join(", ")}`,
        );
      }
    } catch (err) {
      console.error("[handleSave] Error:", err.response?.data || err.message);

      toast.error(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          "Failed to save order",
      );
    } finally {
      setIsLoading(false);
    }
  };

export const makeHandleImportDetails =
  ({
    selectedImportId,
    importForms,
    setImportLoading,
    initialShippingDetail,
    findPlaceForItem,
    initialReceiver,
    setFormData,
    closeImportModal,
  }) =>
  async () => {
    if (!selectedImportId) return;
    const form = importForms.find((f) => f.id.toString() === selectedImportId);
    if (form?.imported_order_id) {
      toast.error("This form has already been imported");
      return;
    }
    const senders = form?.senders || [];
    const senderOk =
      senders.some((s) => s.booking_submitted_at) &&
      senders.some((s) => !!s.signature_url);
    if (!senderOk) {
      toast.error(
        "This form cannot be imported (the sender has not been approved yet)",
      );
      return;
    }
    setImportLoading(true);
    try {
      const { data } = await api.get(`/api/orders/booking/${selectedImportId}`);
      const orderData = data.orderData || data;
      const formSenders = orderData.senders || [];
      const formReceivers = orderData.receivers || [];
      const formItems = orderData.items || [];

      const mappedShippingDetails = formItems.length
        ? formItems.map((item) => ({
            ...initialShippingDetail,
            pickupLocation: "",
            deliveryAddress: "",
            category: item.category || "",
            subcategory: item.subcategory || "",
            type: item.type || "",
            totalNumber: item.qty != null ? item.qty.toString() : "",
            weight: item.weight != null ? item.weight.toString() : "",
          }))
        : [{ ...initialShippingDetail }];

      const firstItem = formItems[0] || {};
      const placeOfLoadingId = findPlaceForItem(
        firstItem.place_of_loading_id,
        firstItem.place_of_loading,
      );
      const finalDestinationId = findPlaceForItem(
        firstItem.place_of_destination_id,
        firstItem.place_of_destination,
      );

      const mappedReceivers = formReceivers.length
        ? formReceivers.map((r) => ({
            ...initialReceiver,
            receiverName: r.name || "",
            receiverContact: r.phone || "",
            receiverAddress: r.address || "",
            receiverEmail: r.email || "",
            shippingDetails: mappedShippingDetails.map((sd) => ({ ...sd })),
            isNew: true,
          }))
        : [
            {
              ...initialReceiver,
              shippingDetails: mappedShippingDetails.map((sd) => ({ ...sd })),
              isNew: true,
            },
          ];

      const firstSender = formSenders[0] || {};

      setFormData((prev) => ({
        ...prev,
        importedBookingId: form.id,
        senderType: "sender",
        senderName: firstSender.name || "",
        senderContact: firstSender.phone || "",
        senderAddress: firstSender.address || "",
        senderEmail: firstSender.email || "",
        pointOfOrigin: placeOfLoadingId || prev.pointOfOrigin,
        placeOfDelivery: finalDestinationId || prev.placeOfDelivery,
        placeOfLoading: placeOfLoadingId || prev.placeOfLoading,
        finalDestination: finalDestinationId || prev.finalDestination,
        orderRemarks:
          orderData.subject || orderData.message || prev.orderRemarks,
        receivers: mappedReceivers,
        senders: [],
      }));

      const skippedPlaceNote =
        firstItem.place_of_loading && !placeOfLoadingId
          ? ` "${firstItem.place_of_loading}" (loading)`
          : firstItem.place_of_destination && !finalDestinationId
            ? ` "${firstItem.place_of_destination}" (destination)`
            : "";

      if (skippedPlaceNote) {
        toast.warning(
          `Details imported. Could not match place${skippedPlaceNote} to an existing place — please select it manually.`,
        );
      } else {
        toast.success("Details imported.");
      }
      closeImportModal();
    } catch (err) {
      console.error(
        "[handleImportDetails] Error:",
        err.response?.data || err.message,
      );
      toast.error(err.response?.data?.error || "Failed to import details");
    } finally {
      setImportLoading(false);
    }
  };

export const OrderConfirmation = (
  orderData,
  company,
  getPlaceName,
  role = "receiver",
) => {
  const isSender = role === "sender";
  const hex = (v, fallback) =>
    /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || "").trim())
      ? String(v).trim()
      : fallback;
  const primary = hex(company?.primary_color, "#e67e22");
  const secondary = hex(company?.secondary_color, "#b8860b");
  const tint = (color, alpha) => {
    let h = color.replace("#", "");
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  };
  const lum = (color) => {
    let h = color.replace("#", "");
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    const n = parseInt(h, 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const darken = (color, amount) => {
    let h = color.replace("#", "");
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    const n = parseInt(h, 16);
    const f = (v) => Math.round(v * (1 - amount));
    return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
  };
  const primaryLight = lum(primary) > 0.35;
  const secondaryLight = lum(secondary) > 0.35;
  const primaryText = primaryLight ? "#1a1a1a" : primary;
  const secondaryText = secondaryLight ? darken(secondary, 0.5) : secondary;
  const headFill = primaryLight ? primary : tint(primary, 0.12);
  const headInk = primaryLight ? "#111111" : primary;
  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const currentDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const senderName = orderData.sender_name || "";
  const senderContact = orderData.sender_contact || "";
  const senderEmail = orderData.sender_email || "";
  const senderAddress = orderData.sender_address || "";

  const receiver =
    orderData.receivers && orderData.receivers[0] ? orderData.receivers[0] : {};
  const toName = isSender ? senderName : receiver.receiverName || "";
  const toContact = isSender ? senderContact : receiver.receiverContact || "";
  const toAddress = isSender ? senderAddress : receiver.receiverAddress || "";
  const toEmail = isSender ? senderEmail : receiver.receiverEmail || "";
  const toCompany = isSender ? "" : receiver.receiverCompany || "";
  const otherName = isSender ? receiver.receiverName || "" : senderName;
  const otherContact = isSender
    ? receiver.receiverContact || ""
    : senderContact;

  const mode = orderData.mode || "_________";
  const expectedOrderDate = "_________";

  const items = Array.isArray(orderData.items) ? orderData.items : [];

  const totalQty = items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0),
    0,
  );
  const totalWeight = items.reduce(
    (sum, item) => sum + (Number(item.weight) || 0),
    0,
  );

  const itemRows =
    items.length > 0
      ? items
          .map(
            (item) => `
            <tr style="text-align: center; border: 1px solid #aaa;">
                <td class="red-text">${item.qty || ""}</td>
                <td class="red-text" style="word-break: break-word;">${[item.category, item.subcategory].filter(Boolean).join(" - ")}</td>
                <td class="red-text">${item.type || ""}</td>
                <td class="red-text">${item.weight || ""}</td>
                <td class="red-text" style="word-break: break-word;">${item.portOfLoading || ""}</td>
                <td class="red-text" style="word-break: break-word;">${item.portOfDestination || ""}</td>
            </tr>
        `,
          )
          .join("")
      : `
            <tr style="height: 60px; text-align: center; border: 1px solid #aaa;">
                <td class="red-text">_________</td>
                <td class="red-text">_________</td>
                <td class="red-text">_________</td>
                <td class="red-text">_________</td>
                <td class="red-text">_________</td>
                <td class="red-text">_________</td>
            </tr>
        `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Confirmation</title>
        <style>
            html { overflow-x: hidden; }
            * { box-sizing: border-box; }
            body { 
                font-family: Arial, sans-serif; 
                font-size: 12px; 
                color: #333; 
                margin: 0;
                padding: 20px;
                background-color: #f4f4f4;
            }
            .container { 
                width: 800px; 
                max-width: 100%;
                box-sizing: border-box;
                margin: 0 auto; 
                border: 1px solid #ccc; 
                padding: 10px; 
                background-color: #fff;
                box-shadow: 0 0 10px rgba(0,0,0,0.1);
            }
            .header-table { 
                width: 100%; 
                border-collapse: collapse; 
                margin-bottom: 10px;
            }
            .logo-text { 
                color: ${primaryText}; 
                font-weight: bold; 
                font-size: 18px; 
            }
            .main-title { 
                font-size: 20px; 
                font-weight: bold; 
                color: ${primaryText};
            }
            .brand-bar {
                height: 4px;
                background: linear-gradient(90deg, ${primary} 0%, ${primary} 70%, ${secondary} 70%, ${secondary} 100%);
                margin-bottom: 10px;
            }
            .head-row {
                font-weight: bold;
                border: 1px solid #aaa;
                background: ${headFill};
                color: ${headInk};
            }
            .items-head {
                text-align: center;
                font-weight: bold;
                border: 1px solid #aaa;
                background: ${headFill};
                color: ${headInk};
            }
            table { 
                width: 100%; 
                border-collapse: collapse; 
                margin-bottom: 0px; 
            }
            th, td { 
                padding: 4px; 
                vertical-align: top; 
            }
            .red-text { 
                color: #000000; 
                font-weight: 500;
            }
            .golden-text {
                color: ${secondaryText};
                font-weight: 500;
            }
            .label-cell { 
                font-weight: bold; 
                background-color: #f9f9f9; 
                width: 15%; 
            }
            .section-header { 
                color: ${primaryText};
                border-bottom: 2px solid ${secondary};
                font-weight: bold; 
                text-align: center; 
                background-color: white; 
                padding: 5px; 
                font-size: 16px; 
                margin: 10px 0;
            }
            .disclaimer { 
                font-size: 11px; 
                padding: 5px; 
                margin: 10px 0;
            }
            .logo-img {
                max-width: 180px;
                max-height: 60px;
            }
            @media print {
                body { background-color: white; padding: 0; }
                .container { box-shadow: none; border: 1px solid #ccc; }
            }
        </style>
    </head>
    <body>

    <div class="container">
        <div class="brand-bar"></div>
        <table class="header-table" style="border:none;">
            <tr style="border:none;">
                <td style="border:none; width: 25%; vertical-align: middle;">
                    ${
                      company?.logo_url
                        ? `<img src="${esc(company.logo_url)}" alt="${esc(company?.company)} Logo" class="logo-img"><br>`
                        : `<span class="logo-text">${esc(company?.company)}</span><br>`
                    }
                </td>
                <td style="border:none; width: 50%; text-align: center; vertical-align: middle;">
                    <div class="main-title">ORDER CONFIRMATION</div>
                </td>
                <td style="border:none; width: 25%;"></td>
            </tr>
        </table>

        <table>
            <tr>
                <td class="label-cell" style="background-color: ${primaryLight ? tint(primary, 0.25) : tint(primary, 0.08)};">Dated</td>
                <td class="red-text" colspan="2">${currentDate}</td>
            </tr>
            <tr class="head-row">
                <td style="width: 50%;">FROM</td>
                <td colspan="2">TO</td>
            </tr>
            <tr>
                <td class="red-text" style="white-space: pre-line; border: 1px solid #aaa;">
                    ${company?.company || ""}<br>
                    Address: ${(company?.address || "").replace(/, /g, ",<br>")}<br>
                    Tel: ${company?.phone || ""}<br>
                    E-Mail: ${company?.email || ""}
                </td>
                <td class="red-text" colspan="2" style="white-space: pre-line; border: 1px solid #aaa;">
                    ${toName}<br>
                    ${toCompany ? `Company: ${toCompany}<br>` : ""}
                    Address: ${toAddress.replace(/, /g, ",<br>")}<br>
                    Contact Person: ${toName}<br>
                    Passport No: _________<br>
                    Emirates ID #: _________<br>
                    Trade License: _________<br>
                    Tel: ${toContact || "_________"}<br>
                    E-Mail: ${toEmail}
                </td>
            </tr>
        </table>

        <div class="disclaimer golden-text">
            This paper serves as an legal responsibility of sender & receiver for the contents of the cargo being shipped through the company ${company?.company || ""}. The Sender and Receiver will be only responsible for any loss / damages which results in case of any prohibited items attempted to be shipped through this order.
        </div>

        <div class="section-header">ACKNOWLEDGMENT AND ACCEPTANCE OF ORDER</div>

        <table>
            <tr class="items-head">
                <td style="width: 8%;">QTY</td>
                <td style="width: 20%;">CATEGORY / SUBCATEGORY</td>
                <td style="width: 10%;">TYPE</td>
                <td style="width: 10%;">WEIGHT (KG)</td>
                <td style="width: 26%;">Port of Loading</td>
                <td style="width: 26%;">Port of Destination</td>
            </tr>
            ${itemRows}
            <tr>
                <td colspan="4" rowspan="2"><b>Mode:</b> <span class="red-text">${mode}</span></td>
                <td style="text-align: right;"><b>TOTAL QTY:</b></td>
                <td class="red-text" style="text-align: center;">${totalQty}</td>
            </tr>
            <tr>
                <td style="text-align: right;"><b>TOTAL WEIGHT (KG):</b></td>
                <td class="red-text" style="text-align: center;">${totalWeight}</td>
            </tr>
            <tr>
                <td colspan="4">
                    <b>EXPECTED SHIPMENT DATE:</b> <span class="red-text">${expectedOrderDate}</span><br>
                </td>
                <td colspan="2"></td>
            </tr>
        </table>

        <table>
            <tr class="red-text">
                <td style="border: 1px solid #aaa;">
                    Either of the Party from<br>sender or receiver paying the Invoice<br>
                    <span style="color: black;">Attn: ${(isSender ? toName : otherName) || "_________"}</span><br>
                    Tel: ${(isSender ? toContact : otherContact) || "_________"}
                </td>
                <td style="border: 1px solid #aaa;">
                    Individual or company suppose to be the<br>recipient of the consignment<br>
                    <span style="color: black;">Attn: ${(isSender ? otherName : toName) || "_________"}</span><br>
                    Tel: ${(isSender ? otherContact : toContact) || "_________"}
                </td>
            </tr>
        </table>

        <div style="text-align: center; font-weight: bold; padding: 5px; margin: 10px 0;">
            We confirm acceptance of said order, with terms as stated above.
        </div>

        <table style="margin-top: 20px;">
  <tr>
    <td style="width: 50%; vertical-align: bottom;">
      <div style="border-bottom: 1px solid #000; height: 30px;"></div>
      <b>Signature</b>
    </td>
    <td style="width: 50%; text-align: center; vertical-align: bottom;">
      <span>Time & Date Stamp: ${currentDate} ${new Date().toLocaleTimeString()}</span>
    </td>
  </tr>
  <tr>
    <td style="vertical-align: top; padding-top: 8px;">
      <div style="border-bottom: 1px solid #000; height: 24px;"></div>
      <b>Name</b>
    </td>
    <td></td>
  </tr>
</table>
    </div>

    </body>
    </html>
    `;
};

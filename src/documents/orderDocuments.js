export const PartyShipperUndertakingForANF = (orderData) => {
  const containers = extractContainers(orderData);
  let allPagesHTML = "";

  containers.forEach((container, containerIndex) => {
    const containerData = getContainerData(orderData, container);

    containerData.orders.forEach((order, orderIndex) => {
      const singleOrderData = {
        ...containerData,
        orders: [order],
      };

      const totalOrders = containerData.orders.length;
      const globalPageNumber = containerIndex * totalOrders + orderIndex + 1;
      const totalPages = containers.reduce((acc, curr) => {
        const currData = getContainerData(orderData, curr);
        return acc + currData.orders.length;
      }, 0);

      allPagesHTML += generateContainerPage(
        singleOrderData,
        globalPageNumber,
        totalPages,
      );
    });
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3rd Party Shipper Undertaking for ANF</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Times New Roman', Arial, sans-serif;
            background-color: #f5f5f5;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 0;
            margin: 0;
            width: 100%;
        }
            .stamp-paper
            {
                height: 385px;
            }
        
        .page {
            width: 210mm;
            min-height: auto;
            background-color: white;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
            padding: 15mm 15mm 15mm 15mm;
            position: relative;
            margin: 0 auto 20px auto;
            box-sizing: border-box;
        }
        
        .page:not(:last-child) {
            page-break-after: always;
        }
        
        @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #000;
            margin: 10px 0;
        }
        
        th, td {
            border: 1px solid #000;
            padding: 8px;
            text-align: center;
            font-family: Arial, sans-serif;
            font-size: 14px;
        }
        
        th {
            font-weight: bold;
            background-color: #f2f2f2;
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 250px;
            height: 20px;
            display: inline-block;
            margin-left: 10px;
        }
        
        .date-section {
            font-family: Arial, sans-serif;
            font-size: 15px;
            color: #000000;
            line-height: 1.4;
            margin-top: 0;
            margin-bottom: 15px;
            text-align: left;
        }

        .address-block {
            margin-top: 0;
            margin-bottom: 15px;
        }

        .address-line {
            font-family: Arial, sans-serif;
            font-size: 15px;
            line-height: 1.6;
        }

        .title {
            text-align: center;
            font-weight: bold;
            font-family: Arial, sans-serif;
            font-size: 18px;
            margin: 15px 0;
            letter-spacing: 1px;
        }

        .subject-line {
            font-family: Arial, sans-serif;
            font-size: 15px;
            margin: 10px 0;
        }

        .exporter-info {
            margin: 10px 0;
            font-family: Arial, sans-serif;
            font-size: 15px;
        }

        .cnic-info {
            margin: 10px 0;
            display: flex;
            font-family: Arial, sans-serif;
            font-size: 15px;
        }

        .cnic-label {
            width: 70px;
            font-weight: bold;
        }

        .content-margin {
            font-family: Arial, sans-serif;
            font-size: 12px;
        }

        .point {
            margin: 15px 0;
            line-height: 1.5;
        }

        .signature-section {
            margin-top: 20px;
            margin-bottom: 0;
        }

        .signature-item {
            margin-bottom: 5px;
            font-family: Arial, sans-serif;
            font-size: 15px;
            display: flex;
            align-items: center;
        }

        .signature-label {
            width: 70px;
        }

        .signature-colon {
            width: 20px;
        }

        .page-content {
            display: flex;
            flex-direction: column;
            height: auto;
        }

        .order-indicator {
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
            text-align: right;
        }
    </style>
</head>
<body>
    ${allPagesHTML}
</body>
</html>
`;
};

export const PartyShipperIndemnityForEachOrderFormat = (orderData, company) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Cargo Aviation Systems (Pvt) Ltd",
  );

  const senderName = safeOrder.sender_name || "";
  const senderEmiratesID = safeOrder.sender_emirates_id || "________";
  const senderPassport = safeOrder.sender_passport_number || "________";
  const senderPhone = safeOrder.sender_contact || "________";
  const senderAddress = safeOrder.sender_address || "Address in Karachi";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  const calculateTotalPackages = () => {
    if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
      return safeOrder.total_packages || 0;
    }
    let total = 0;
    safeOrder.receivers.forEach((receiver) => {
      (receiver.shippingdetails || []).forEach((detail) => {
        total += parseInt(detail.totalNumber) || 0;
      });
    });
    return total;
  };

  const getGoodsDescription = () => {
    if (safeOrder.goods_description) return safeOrder.goods_description;
    const categories = new Set();
    (safeOrder.receivers || []).forEach((r) => {
      (r.shippingdetails || []).forEach((d) => {
        const label = [d.category, d.subcategory]
          .filter(Boolean)
          .join(" ")
          .trim();
        if (label) categories.add(label);
      });
    });
    return categories.size ? Array.from(categories).join(", ") : "";
  };

  const totalPackages = calculateTotalPackages();
  const goodsDescription = getGoodsDescription();
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3rd Party Shipper Indemnity for each order format</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 ;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 40px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">CNIC # : ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No : ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Shipper</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Address,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi - Pakistan.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "_________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
    <td style="padding: 2px 0; vertical-align: top;">Signature</td>
    <td style="padding: 2px 0; vertical-align: top;">
        ${
          safeOrder.sender_signature_url
            ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
            : ": __________"
        }
    </td>
</tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 10px; line-height: 1.6;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
};

export const DubaiLetterOfIndemnityForCustoms = (orderData, company) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Royal Gulf Shipping & Logistics LLC",
  );

  const senderName = safeOrder.sender_name || "";
  const trade_license = safeOrder.sender_trade_license || "________";
  const senderPassport = safeOrder.sender_kyc_approved
    ? safeOrder.sender_passport_number || "________"
    : "__________";
  const senderEmiratesID = safeOrder.sender_kyc_approved
    ? safeOrder.sender_emirates_id || "________"
    : "__________";
  const senderPhone = safeOrder.sender_contact || "________";
  const senderAddress = safeOrder.sender_address || "Address in Karachi";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  const calculateTotalPackages = () => {
    if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
      return safeOrder.total_packages || 0;
    }

    let total = 0;
    safeOrder.receivers.forEach((receiver) => {
      if (receiver.shippingdetails && Array.isArray(receiver.shippingdetails)) {
        receiver.shippingdetails.forEach((detail) => {
          total += parseInt(detail.totalNumber) || 0;
        });
      }
    });
    return total;
  };

  const getGoodsDescription = () => {
    if (safeOrder.goods_description) return safeOrder.goods_description;
    const categories = new Set();
    (safeOrder.receivers || []).forEach((r) => {
      (r.shippingdetails || []).forEach((d) => {
        const label = [d.category, d.subcategory]
          .filter(Boolean)
          .join(" ")
          .trim();
        if (label) categories.add(label);
      });
    });
    return categories.size ? Array.from(categories).join(", ") : "";
  };

  const totalPackages = calculateTotalPackages();
  const goodsDescription = getGoodsDescription();
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dubai Letter of Idemnity for Customs</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>            
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 10px; line-height: 1.6;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
};

export const KarachiGovtCustomsStampPaperUndertakingFormat = (
  orderData,
  company,
) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Cargo Aviation Systems (Pvt) Ltd",
  );

  const senderName = safeOrder.sender_name || "";
  const senderEmiratesID = safeOrder.sender_emirates_id || "_____-_______-_";
  const senderPassport = safeOrder.sender_passport_number || "________";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  const totalPackages = sumPackages(safeOrder);
  const goodsDescription = describeGoods(safeOrder);
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Karachi Govt. Customs Stamp paper undertaking format</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
.stamp-paper
            {
                height: 385px;
            }
        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div class="stamp-paper"></div>
        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 15px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 0px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that "<span style="color: #000000;">${getSafeValue(senderCompany)}</span> & their agents" ${companyName}, are only a Warehousing & Distribution agents on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
            </div>
            <div style="font-family: Arial; font-size: 13.2px; color: #000000; text-align: justify;">
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 30px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>
    </div>
</body>
</html>
    `;
};

export const KarachiUndertakingForCustomsEachSenderShouldGive = (
  orderData,
  company,
) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Cargo Aviation Systems (Pvt) Ltd",
  );

  const senderName = safeOrder.sender_name || "";
  const senderEmiratesID = safeOrder.sender_emirates_id || "_____-_______-_";
  const senderPassport = safeOrder.sender_passport_number || "________";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  const totalPackages = sumPackages(safeOrder);
  const goodsDescription = describeGoods(safeOrder);
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Karachi, Undertaking for Customs, Each sender should give</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
.stamp-paper
            {
                height: 385px;
            }
        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div class="stamp-paper"></div>
        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 20px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Port Qasim / Karachi,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">The Deputy Collector of Customs Exports,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">West Wharf / East Wharf / KICT / PICT / PORT QASIM,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi,</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that "<span style="color: #000000;">${getSafeValue(senderCompany)}</span> & their agents" ${companyName}, are only a Warehousing & Distribution agents on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "__TEXTILE_____________")}</span>
            </div>
            <div style="font-family: Arial; font-size: 13.2px; color: #000000; text-align: justify;">
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 30px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>
    </div>
</body>
</html>
    `;
};

export const ReceiverUndertakingForDubaiCustoms = (orderData, company) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Royal Gulf Shipping & Logistics LLC",
  );

  const senderName = safeOrder.sender_name || "";
  const trade_license = safeOrder.sender_trade_license || "________";
  const senderPassport = safeOrder.sender_kyc_approved
    ? safeOrder.sender_passport_number || "________"
    : "__________";
  const senderEmiratesID = safeOrder.sender_kyc_approved
    ? safeOrder.sender_emirates_id || "________"
    : "__________";
  const senderPhone = safeOrder.sender_contact || "________";
  const senderAddress = safeOrder.sender_address || "Address in Karachi";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  getReceiverKyc(safeOrder);

  const totalPackages = sumPackages(safeOrder);
  const goodsDescription = describeGoods(safeOrder);
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receiver Undertaking for Dubai Customs</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Consignee</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Address, </div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Dubai UAE.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> IMPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50PX;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
};

export const ReceiverUndertakingDubaiANF = (orderData, company) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Royal Gulf Shipping & Logistics LLC",
  );

  const senderName = safeOrder.sender_name || "";
  const trade_license = safeOrder.sender_trade_license || "________";
  const senderPassport = safeOrder.sender_kyc_approved
    ? safeOrder.sender_passport_number || "________"
    : "__________";
  const senderEmiratesID = safeOrder.sender_kyc_approved
    ? safeOrder.sender_emirates_id || "________"
    : "__________";
  const senderPhone = safeOrder.sender_contact || "________";
  const senderAddress = safeOrder.sender_address || "Address in Karachi";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  getReceiverKyc(safeOrder);

  const totalPackages = sumPackages(safeOrder);
  const goodsDescription = describeGoods(safeOrder);
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receiver Undertaking Dubai ANF</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates. </div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">IMPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
};

export const SenderUndertakingForThirdPartyShipper = (orderData, company) => {
  const safeOrder = orderData || {};
  const companyName = resolveCompanyName(
    company,
    "Cargo Aviation Systems (Pvt) Ltd",
  );

  const senderName = safeOrder.sender_name || "";
  const trade_license = safeOrder.sender_trade_license || "________";
  const senderPassport = safeOrder.sender_passport_number || "________";
  const senderEmiratesID = safeOrder.sender_emirates_id || "________";
  const senderPhone = safeOrder.sender_contact || "________";
  const senderAddress = safeOrder.sender_address || "Address in Karachi";
  const senderCompany =
    safeOrder.sender_company ||
    safeOrder.sender_name ||
    "Company Name / Individual Name";

  const totalPackages = sumPackages(safeOrder);
  const goodsDescription = describeGoods(safeOrder);
  const currentDate = formatDocDate();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sender Undertaking for 3rd Party Shipper</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Shipper</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Address, </div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi - Pakistan.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
};

const getSafeValue = (value, defaultValue = "_________________") => {
  return value && value !== "" && value !== null && value !== undefined
    ? value
    : defaultValue;
};

const formatDocDate = () =>
  new Date()
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");

const sumPackages = (order) => {
  if (!order.receivers || !Array.isArray(order.receivers)) {
    return order.total_packages || "123";
  }

  let total = 0;
  order.receivers.forEach((receiver) => {
    if (receiver.shippingdetails && Array.isArray(receiver.shippingdetails)) {
      receiver.shippingdetails.forEach((detail) => {
        total += parseInt(detail.totalNumber) || 0;
      });
    }
  });
  return total || "123";
};

const describeGoods = (order) => {
  if (order.goods_description) return order.goods_description;

  if (order.receivers && order.receivers[0]?.shippingdetails?.[0]) {
    const detail = order.receivers[0].shippingdetails[0];
    return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
  }

  return "TEXTILE";
};

const getReceiverAddress = (orderData) => {
  const list = [
    ...new Set(
      (orderData.receivers || []).map((r) => r.receiverAddress).filter(Boolean),
    ),
  ];
  return list.length ? list.join("; ") : "___________";
};

const getReceiverKyc = (orderData) => {
  if (orderData.receivers && orderData.receivers.length > 0) {
    return orderData.receivers[0];
  }
  return {};
};

function extractContainers(orderData) {
  const containers = [];
  (orderData.receivers || []).forEach((receiver) => {
    (receiver.shippingdetails || []).forEach((detail) => {
      (detail.containerAssignments || []).forEach((a) => {
        if (a.container_number && !containers.includes(a.container_number)) {
          containers.push(a.container_number);
        }
      });
    });
    if (containers.length === 0 && receiver.containers?.length) {
      receiver.containers.forEach((c) => {
        if (!containers.includes(c)) containers.push(c);
      });
    }
  });
  if (containers.length === 0) {
    containers.push(orderData.associated_container || "_________");
  }
  return containers;
}

function getContainerData(orderData, containerNumber) {
  const containerData = {
    ...orderData,
    container_number: containerNumber,
    orders: [],
  };
  (orderData.receivers || []).forEach((receiver) => {
    (receiver.shippingdetails || []).forEach((detail) => {
      const assignmentsForThisContainer = (
        detail.containerAssignments || []
      ).filter((a) => a.container_number === containerNumber);
      if (assignmentsForThisContainer.length > 0) {
        assignmentsForThisContainer.forEach((a) => {
          containerData.orders.push({
            orderRef: orderData.rgl_booking_number || "_________",
            itemName: detail.itemName || "",
            quantity: a.assigned_qty || 0,
            weight: a.assigned_weight_kg || 0,
          });
        });
      }
    });
  });
  if (containerData.orders.length === 0) {
    const firstDetail = orderData.receivers?.[0]?.shippingdetails?.[0];
    containerData.orders.push({
      orderRef: orderData.rgl_booking_number || "_________",
      itemName: firstDetail?.itemName || "",
      quantity: firstDetail?.totalNumber || 0,
      weight: firstDetail?.weight || 0,
    });
  }
  return containerData;
}

function generateOrderRows(containerData) {
  if (!containerData.orders || containerData.orders.length === 0) {
    return `<tr><td>_________</td><td>_________</td><td>_________</td><td>_________</td></tr>`;
  }
  return containerData.orders
    .map(
      (order) => `
        <tr>
            <td>${order.orderRef || "_________"}</td>
            <td>${order.itemName || "_________"}</td>
            <td>${order.quantity || "_________"}</td>
            <td>${order.weight || "_________"}</td>
        </tr>
    `,
    )
    .join("");
}

function getContainerCategory(containerData) {
  const blank = "_________________";
  if (!containerData.receivers || containerData.receivers.length === 0) {
    return containerData.category || blank;
  }
  for (const receiver of containerData.receivers) {
    for (const detail of receiver.shippingdetails || []) {
      for (const a of detail.containerAssignments || []) {
        if (a.container_number === containerData.container_number) {
          return detail.itemName || blank;
        }
      }
    }
  }
  return containerData.category || blank;
}

function generateContainerPage(containerData, pageNumber, totalPages) {
  return `
    <div class="page">
        <div class="page-content">
            <div class="stamp-paper"></div>
            <div class="date-section">
                Dated: ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-")}
            </div>

            <div class="address-block">
                <div class="address-line">To,</div>
                <div class="address-line">Anti Narcotics Force,</div>
                <div class="address-line">Port Qasim / Karachi,</div>
                <div class="address-line">The Deputy Collector of Customs Exports,</div>
                <div class="address-line">West Wharf / East Wharf / KICT / PICT / PORT QASIM,</div>
                <div class="address-line">Karachi,</div>
            </div>

            <div class="title">Letter of Indemnity, Undertaking</div>

            <div class="subject-line">
                <span style="font-weight: bold;">SUBJECT:</span> 
                Container No <span style="color: #000000;">${containerData.container_number} , </span>
                Vide GD No : <span style="color: #000000;">${containerData.gd_number || "_________"} </span>
                ${containerData.system_number ? `Order Form # <span style="color: #000000;">${containerData.system_number}` : ""}</span>
            </div>
            
            <div class="exporter-info">
                <span style="font-weight: bold;">EXPORTER:</span> 
                <span style="color: #000000;">${containerData.sender_name || "_________________________"}</span>
            </div>

            <div class="cnic-info">
                <span class="cnic-label">CNIC</span>
                <span>: <span style="color: #000000;">${containerData.sender_emirates_id || "_____-_______-_"}</span></span>
            </div>

            <div class="content-margin">
                WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS, BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
            </div>

            <div class="content-margin point">
                1. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY 
                <span style="color: #000000; font-weight: bold; text-decoration: underline; letter-spacing: 2px;">
                ${getContainerCategory(containerData) || "_____________________"}
                </span>AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC. AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>

            <div class="content-margin point">
                2. WE FURTHER LIKE TO BRING IN YOUR KNOWLEDGE THE SAID CONSIGNMENT CONTAINERS THE BELOW ORDERS FOR EXPORT (CONTAINER ${containerData.container_number}).
            </div>

            <div class="content-margin">
                <table>
                    <thead>
                        <tr><th>Order No</th><th>Item Name</th><th>Qty / Pkgs</th><th>Weight (kg)</th></tr>
                    </thead>
                    <tbody>
                        ${generateOrderRows(containerData)}
                    </tbody>
                </table>
            </div>

            <div class="content-margin point">
                3. IT IS THEREFORE, REQUESTED TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
            </div>

            <div class="signature-section">
                <div class="signature-item">
                    <span class="signature-label">Signature</span>
                    <span class="signature-colon">:</span>
                    ${
                      containerData.sender_signature_url
                        ? `<img style="width:150px;height:auto;filter:grayscale(100%) contrast(100%);mix-blend-mode:multiply;" src="${containerData.sender_signature_url}" />`
                        : ""
                    }
                </div>
                <div class="signature-item">
                    <span class="signature-label">Name</span>
                    <span class="signature-colon">:</span>
                    <span class="signature-line">${containerData.sender_name || ""}</span>
                </div>
            </div>
        </div>
    </div>
  `;
}

const resolveCompanyName = (company, fallback) =>
  company?.company?.trim() || fallback;

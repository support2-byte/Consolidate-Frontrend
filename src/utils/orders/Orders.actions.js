import { api } from "../../libs/client";
import XLSX from "xlsx-js-style";
import { normHeader, baseOfOrderNo, formatAddress } from "./Orders.helpers";

export const makeFetchOrders =
  ({
    setIsLoading,
    setError,
    page,
    rowsPerPage,
    filters,
    lastQueryRef,
    setHasActiveFilter,
    selectAllFilteredRef,
    setSelectAllFiltered,
    setSelectedOrders,
    setOrders,
    setTotal,
    setSnackbar,
  }) =>
  async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = {
        status: "",
        search: "",
        page: page + 1,
        limit: rowsPerPage,
        includeContainer: true,
      };

      if (filters.status?.trim()) {
        params.status = filters.status.trim();
      }

      if (filters.partial) {
        params.partial = "true";
      }

      if (filters.noTracking) {
        params.noTracking = "true";
      }

      if (filters.multipleContainers) {
        params.multipleContainers = "true";
      }

      if (filters.search?.trim()) {
        params.search = filters.search.trim();
      }

      const response = await api.get("/api/orders", { params });

      const nextQuery = {
        status: params.status || "",
        search: params.search || "",
        partial: !!params.partial,
        noTracking: !!params.noTracking,
        multipleContainers: !!params.multipleContainers,
      };
      const filtersChanged =
        JSON.stringify(nextQuery) !== JSON.stringify(lastQueryRef.current);
      lastQueryRef.current = nextQuery;
      setHasActiveFilter(
        !!(
          nextQuery.status ||
          nextQuery.search ||
          nextQuery.partial ||
          nextQuery.noTracking ||
          nextQuery.multipleContainers
        ),
      );

      const ordersData =
        response.data.data || response.data.orders || response.data || [];
      if (filtersChanged) {
        selectAllFilteredRef.current = false;
        setSelectAllFiltered(false);
        setSelectedOrders([]);
      } else if (selectAllFilteredRef.current) {
        setSelectedOrders(ordersData.map((o) => o.id));
      }
      const totalCount =
        response.data.pagination.total ||
        response.data.pagination.count ||
        response.data.pagination.totalCount ||
        0;
      setOrders(ordersData);
      setTotal(totalCount);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to fetch orders");
      setSnackbar({
        open: true,
        message:
          err.response?.data?.error || err.message || "Failed to fetch orders",
        severity: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

export const makeHandleSyncFile =
  ({ setSyncFileName, setSyncRows, setSyncResult, setSyncParseError }) =>
  async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSyncFileName(file.name);
    setSyncRows([]);
    setSyncResult(null);
    setSyncParseError("");
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheetName =
        wb.SheetNames.find((n) => n.trim().toLowerCase() === "orders") ||
        wb.SheetNames[0];
      const grid = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
        header: 1,
        raw: false,
        defval: "",
      });

      let headerIdx = -1;
      let refCol = -1;
      let orderCol = -1;
      for (let i = 0; i < Math.min(grid.length, 15); i++) {
        const cells = grid[i].map(normHeader);
        const r = cells.findIndex((c) => c === "refid");
        const o = cells.findIndex((c) => c === "order#" || c === "order");
        if (r !== -1 && o !== -1) {
          headerIdx = i;
          refCol = r;
          orderCol = o;
          break;
        }
      }
      if (headerIdx === -1) {
        setSyncParseError(
          `Could not find "Ref ID" and "Order #" columns in sheet "${sheetName}".`,
        );
        return;
      }

      const seen = new Set();
      const rows = [];
      grid.slice(headerIdx + 1).forEach((row) => {
        const refId = String(row[refCol] ?? "")
          .trim()
          .toUpperCase();
        const orderNo = String(row[orderCol] ?? "")
          .trim()
          .toUpperCase();
        if (!refId || !orderNo) return;
        const k = `${refId}|${orderNo}`;
        if (seen.has(k)) return;
        seen.add(k);
        rows.push({ refId, orderNo });
      });
      if (!rows.length) {
        setSyncParseError("No rows with both Ref ID and Order # were found.");
        return;
      }
      setSyncRows(rows);
    } catch (err) {
      console.error("Sync file parse failed:", err);
      setSyncParseError("Could not read the file. Use .xlsx or .csv.");
    }
  };

export const makeRunTrackingSync =
  ({ syncRows, setSyncRunning, setSyncResult, fetchOrders, setSnackbar }) =>
  async () => {
    if (!syncRows.length) return;
    setSyncRunning(true);
    setSyncResult(null);
    try {
      const byBase = new Map();
      syncRows.forEach((r) => {
        const b = baseOfOrderNo(r.orderNo);
        if (!byBase.has(b)) byBase.set(b, []);
        byBase.get(b).push(r);
      });
      const chunks = [];
      let cur = [];
      byBase.forEach((rows) => {
        if (cur.length + rows.length > 1000 && cur.length) {
          chunks.push(cur);
          cur = [];
        }
        cur.push(...rows);
      });
      if (cur.length) chunks.push(cur);

      const total = {
        updated: 0,
        unchanged: 0,
        mapInserted: 0,
        mapUpdated: 0,
        unmatched: [],
        conflicts: [],
      };
      for (const rows of chunks) {
        const { data } = await api.post("/api/orders/tracking-sync", { rows });
        total.updated += data.updated || 0;
        total.unchanged += data.unchanged || 0;
        total.mapInserted += data.mapInserted || 0;
        total.mapUpdated += data.mapUpdated || 0;
        total.unmatched.push(...(data.unmatched || []));
        total.conflicts.push(...(data.conflicts || []));
      }
      setSyncResult(total);
      fetchOrders();
    } catch (err) {
      console.error("Tracking sync failed:", err);
      setSnackbar({
        open: true,
        message:
          err.response?.data?.details ||
          err.response?.data?.message ||
          "Tracking ID sync failed",
        severity: "error",
      });
    } finally {
      setSyncRunning(false);
    }
  };

export const makeHandleDocuments =
  ({
    setHubTab,
    setSignPreselect,
    setTempOrderId,
    setDocumentsLoading,
    setOpenDocumentsModal,
    setActiveDocKey,
    setSelectedCompanyId,
    setActiveOrderData,
    setHblCustomText,
    setSnackbar,
  }) =>
  async (orderId) => {
    setHubTab(0);
    setSignPreselect([]);
    setTempOrderId(orderId);
    setDocumentsLoading(true);
    setOpenDocumentsModal(true);
    setActiveDocKey(null);
    setSelectedCompanyId("");
    setActiveOrderData(null);
    setHblCustomText("");

    try {
      const { data } = await api.get(`/api/orders/pdf-data/${orderId}`);
      const normalizedData = {
        ...data,
        sender_name: data.sender?.name || data.sender_name || "",
        sender_contact: data.sender?.contact || data.sender_contact || "",
        sender_address: formatAddress(
          data.sender?.address || data.sender_address || "",
        ),
        receivers: data.receivers?.map((r) => ({
          ...r,
          receiverAddress: formatAddress(r.receiverAddress),
        })),
        sender_email: data.sender?.email || data.sender_email || "",
        sender_ref: data.sender?.ref || data.sender_ref || "",
        sender_cnic: data.sender?.cnic || data.sender_cnic || "",
        sender_passport_number:
          data.sender?.passportNumber || data.sender_passport_number || "",
        sender_trade_license:
          data.sender?.tradeLicense || data.sender_trade_license || "",
        sender_emirates_id:
          data.sender?.emiratesId || data.sender_emirates_id || "",
        sender_kyc_approved:
          data.sender?.kycApproved ?? data.sender_kyc_approved ?? false,
        sender_kyc_name: data.sender?.name || data.sender_name || "",
        sender_signature_url:
          data.sender?.signatureUrl || data.sender_signature_url || "",
      };

      const mblList = (
        await Promise.all(
          (data.mbl_consignment_ids || []).map((cid) =>
            api
              .get(`/api/orders/consignment-mbl/${cid}`)
              .then((r) => r.data)
              .catch((e) => {
                console.error("MBL fetch failed", cid, e);
                return null;
              }),
          ),
        )
      ).filter(Boolean);
      setActiveOrderData({ ...normalizedData, mblList });
    } catch (err) {
      console.error("Error fetching order data for preview:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || "Failed to load order data",
        severity: "error",
      });
    } finally {
      setDocumentsLoading(false);
    }
  };

export const makeHandleAssign =
  ({
    setSnackbar,
    fetchContainers,
    fetchOrders,
    setSelectedOrders,
    setSelectedContainer,
  }) =>
  async (assignments) => {
    if (!assignments || Object.keys(assignments).length === 0) {
      setSnackbar({
        open: true,
        message: "No valid assignments provided.",
        severity: "warning",
      });
      return;
    }

    let hasValid = false;
    Object.values(assignments).forEach((orderAssign) => {
      Object.values(orderAssign).forEach((recAssign) => {
        Object.values(recAssign).forEach((detail) => {
          const qty = parseInt(detail.qty, 10);
          const assignedWeight = parseFloat(
            detail.totalAssignedWeight ?? detail.weight ?? 0,
          );

          if (
            qty > 0 &&
            assignedWeight > 0 &&
            Array.isArray(detail.containers) &&
            detail.containers.length > 0 &&
            detail.orderItemId
          ) {
            hasValid = true;
          }
        });
      });
    });

    if (!hasValid) {
      setSnackbar({
        open: true,
        message:
          "Please assign qty > 0, weight > 0, containers, and orderItemId to at least one detail.",
        severity: "warning",
      });
      return;
    }

    const cleanAssignments = {};
    Object.entries(assignments).forEach(([orderIdStr, orderAssign]) => {
      const cleanOrder = {};
      Object.entries(orderAssign).forEach(([recIdStr, recAssign]) => {
        const cleanRec = {};
        Object.entries(recAssign).forEach(([idxStr, detail]) => {
          if (!detail.orderItemId) {
            console.warn(`Skipping detail ${idxStr}: missing orderItemId`);
            return;
          }

          const containers = (detail.containers || [])
            .map((cid) => parseInt(cid, 10))
            .filter((cid) => !isNaN(cid));

          const qty = parseInt(detail.qty, 10);
          const weightKg = parseFloat(
            detail.totalAssignedWeight ?? detail.weight ?? 0,
          );

          if (qty > 0 && weightKg > 0 && containers.length > 0) {
            cleanRec[idxStr] = {
              orderItemId: parseInt(detail.orderItemId),
              qty,
              totalAssignedWeight: weightKg,
              containers,
              loadingDate: detail.loadingDate || null,
            };
          }
        });

        if (Object.keys(cleanRec).length > 0) {
          cleanOrder[recIdStr] = cleanRec;
        }
      });

      if (Object.keys(cleanOrder).length > 0) {
        cleanAssignments[orderIdStr] = cleanOrder;
      }
    });

    if (Object.keys(cleanAssignments).length === 0) {
      setSnackbar({
        open: true,
        message: "No valid assignments after cleaning.",
        severity: "warning",
      });
      return;
    }

    try {
      const res = await api.post("/api/orders/assign-container", {
        assignments: cleanAssignments,
      });

      const { success, message, tracking } = res.data;

      if (success) {
        setSnackbar({
          open: true,
          message:
            message ||
            `Assigned successfully (${tracking?.length || 0} receivers)`,
          severity: "success",
        });

        fetchContainers();
        fetchOrders();

        setSelectedOrders([]);
        setSelectedContainer("");
      } else {
        throw new Error(message || "Assignment failed");
      }
    } catch (err) {
      console.error("Assignment error:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.details ||
        err.message ||
        "Failed to assign containers";
      setSnackbar({ open: true, message: msg, severity: "error" });
    }
  };

export const makeExportOrders =
  ({
    setExportMenuAnchor,
    total,
    setSnackbar,
    setExporting,
    lastQueryRef,
    selectedOrders,
    getPlaceName,
  }) =>
  async (mode = "filtered") => {
    setExportMenuAnchor(null);
    if (total === 0) {
      setSnackbar({
        open: true,
        message: "No orders to export",
        severity: "warning",
      });
      return;
    }
    setExporting(true);
    try {
      const payload =
        mode === "all" ? { filters: {} } : { filters: lastQueryRef.current };
      if (mode === "selected") payload.ids = [...selectedOrders];

      const { data } = await api.post("/api/orders/export", payload);

      if (!data?.total) {
        setSnackbar({
          open: true,
          message: "No orders found to export",
          severity: "warning",
        });
        return;
      }

      const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("en-GB") : "");
      const ordersRows = (data.orders || []).map((r) => ({
        ...r,
        "Created At": fmtDateTime(r["Created At"]),
        "Place of Loading": getPlaceName(r["Place of Loading"]),
        "Place of Delivery": getPlaceName(r["Place of Delivery"]),
        "Final Destination": getPlaceName(r["Final Destination"]),
      }));
      const itemsRows = data.items || [];
      const assignmentRows = (data.assignments || []).map((r) => ({
        ...r,
        "Assigned At": fmtDateTime(r["Assigned At"]),
      }));

      const TITLE = "Royal Gulf Shipping and Logistics (Consolidate)";
      const titleStyle = {
        font: { bold: true, sz: 16, color: { rgb: "0D6C6A" } },
        alignment: { horizontal: "left", vertical: "center" },
      };
      const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { patternType: "solid", fgColor: { rgb: "1F2937" } },
        alignment: { horizontal: "center", vertical: "center", wrapText: true },
      };

      const wb = XLSX.utils.book_new();
      const addSheet = (name, rows) => {
        const headers = rows.length ? Object.keys(rows[0]) : ["No data"];
        const ws = XLSX.utils.aoa_to_sheet([[TITLE], [], headers]);
        if (rows.length) {
          XLSX.utils.sheet_add_json(ws, rows, {
            origin: "A4",
            header: headers,
            skipHeader: true,
          });
        }

        const lastCol = headers.length - 1;
        ws["A1"].s = titleStyle;
        if (lastCol > 0) {
          ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } }];
        }
        headers.forEach((_, c) => {
          ws[XLSX.utils.encode_cell({ r: 2, c })].s = headerStyle;
        });

        ws["!cols"] = headers.map((h) => ({
          wch: Math.min(
            45,
            Math.max(
              h.length + 2,
              12,
              ...rows.slice(0, 200).map((r) => String(r[h] ?? "").length + 2),
            ),
          ),
        }));
        ws["!rows"] = [{ hpt: 30 }, {}, { hpt: 24 }];
        ws["!autofilter"] = {
          ref: XLSX.utils.encode_range({
            s: { r: 2, c: 0 },
            e: { r: 2 + rows.length, c: lastCol },
          }),
        };

        XLSX.utils.book_append_sheet(wb, ws, name);
      };

      addSheet("Orders", ordersRows);
      addSheet("Order Items", itemsRows);
      addSheet("Container Assignments", assignmentRows);

      XLSX.writeFile(
        wb,
        `orders-${new Date().toISOString().split("T")[0]}.xlsx`,
      );

      setSnackbar({
        open: true,
        message: `Successfully exported ${data.total} orders`,
        severity: "success",
      });
    } catch (err) {
      console.error("Error exporting orders:", err);
      setSnackbar({
        open: true,
        message:
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Failed to export orders",
        severity: "error",
      });
    } finally {
      setExporting(false);
    }
  };

export const makeHandleDirectAssign =
  ({
    directSelectedContainers,
    selectedOrders,
    setSnackbar,
    setAssigning,
    orders,
    fetchContainers,
    fetchOrders,
    setOpenDirectAssign,
    setDirectSelectedContainers,
  }) =>
  async () => {
    if (!directSelectedContainers || !selectedOrders.length) {
      setSnackbar({
        open: true,
        message: "Please select a container and at least one order.",
        severity: "warning",
      });
      return;
    }

    setAssigning(true);

    try {
      const status = (directSelectedContainers.current_status || "").trim();

      if (status !== "Available" && status !== "Assigned to Job") {
        throw new Error(
          `Container ${directSelectedContainers.container_number} cannot be assigned. Current status: ${status}`,
        );
      }

      const targets = [];

      for (const orderId of selectedOrders) {
        const order = orders.find((o) => o.id === orderId);

        if (!order?.receivers?.length) continue;

        for (const receiver of order.receivers) {
          if (!receiver?.id) continue;

          const details =
            receiver.shippingdetails || receiver.shippingDetails || [];

          details.forEach((detail, idx) => {
            targets.push({
              orderId: String(orderId),
              receiverId: String(receiver.id),
              detailIndex: String(idx),
              remainingQty: parseInt(detail.totalNumber || 0, 10),
            });
          });
        }
      }

      if (!targets.length) {
        throw new Error(
          "No receivers with remaining quantity found in selected orders",
        );
      }

      const containerId =
        directSelectedContainers.cid ||
        directSelectedContainers.container_number;

      if (!containerId) {
        throw new Error("Selected container is invalid");
      }

      const assignmentList = targets.map((target) => ({
        orderId: target.orderId,
        receiverId: target.receiverId,
        detailIndex: target.detailIndex,
        containerId: String(containerId),
        qty: target.remainingQty,
      }));

      const payload = {
        assignments: assignmentList,
        requestedOrderIds: selectedOrders.map(String),
        totalContainers: 1,
      };

      const response = await api.post(
        "/api/orders/assign-containers-batch",
        payload,
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Server rejected assignment");
      }

      const { skipped = [] } = response.data;

      setSnackbar({
        open: true,
        message: `Container ${directSelectedContainers.container_number} assigned successfully.`,
        severity: "success",
      });

      if (skipped.length > 0) {
        setSnackbar({
          open: true,
          message: `${skipped.length} assignment(s) skipped.`,
          severity: "warning",
        });
      }

      await fetchContainers();
      await fetchOrders();
    } catch (err) {
      console.error("Direct assignment error:", err);

      let msg = err.message || "Failed to assign container";

      if (err.response?.data) {
        const { error, details, message, skipped } = err.response.data;

        msg = details || message || error || msg;

        if (skipped?.length) {
          msg += ` (${skipped.length} skipped)`;
        }
      }

      setSnackbar({
        open: true,
        message: msg,
        severity: "error",
      });
    } finally {
      setAssigning(false);
      setOpenDirectAssign(false);
      setDirectSelectedContainers(null);
    }
  };

export const makeHandleOpenDirectAssign =
  ({
    setLoadingContainers,
    setAssignmentError,
    setSnackbar,
    setTempOrderId,
    loadContainers,
    orders,
    selectedOrders,
    places,
    setContainers,
    setOpenDirectAssign,
  }) =>
  async (tempData) => {
    setLoadingContainers(true);
    setAssignmentError(null);

    let orderIdRaw;

    if (Array.isArray(tempData) && tempData.length > 0) {
      orderIdRaw = tempData[0];
    } else if (
      typeof tempData === "number" ||
      (typeof tempData === "string" && !isNaN(Number(tempData)))
    ) {
      orderIdRaw = tempData;
    } else if (tempData && typeof tempData === "object") {
      orderIdRaw =
        tempData?.orderId ||
        tempData?.id ||
        tempData?.order_id ||
        tempData?.OrderId ||
        tempData?.orderID;
    }

    const orderId = Number(orderIdRaw);

    if (!orderIdRaw || isNaN(orderId) || orderId <= 0) {
      console.error("No valid orderId could be extracted from tempData:", {
        rawInput: tempData,
        extractedRaw: orderIdRaw,
        converted: orderId,
      });

      setSnackbar({
        open: true,
        message: "Cannot open assignment dialog — no valid order selected",
        severity: "error",
      });
      setLoadingContainers(false);
      return;
    }

    setTempOrderId(orderId);

    try {
      const allContainers = await loadContainers(false);

      const selectedOrderObjects = orders.filter((o) =>
        selectedOrders.includes(o.id),
      );

      const placeIds = [
        ...new Set(
          selectedOrderObjects.map((o) => o.place_of_loading).filter(Boolean),
        ),
      ];

      const placeNames = places
        .filter((p) => placeIds.includes(p.id))
        .map((p) => p.name);

      const availableContainers = allContainers.filter((c) => {
        const status =
          c.current_status === "Available" ||
          c.current_status === "Assigned to Job";

        const location = placeNames.includes(c.location);

        return status && location;
      });

      setContainers(availableContainers);
    } catch (err) {
      console.error("Error fetching containers:", err);
      setAssignmentError("Failed to fetch containers.");
      setSnackbar({
        open: true,
        message: "Failed to fetch containers",
        severity: "error",
      });
    } finally {
      setLoadingContainers(false);
      setOpenDirectAssign(true);
    }
  };

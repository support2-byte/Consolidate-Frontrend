import React, { useEffect, useMemo } from "react";

export const useEditPrefillLookup = ({
  mode,
  effectiveConsignmentId,
  options,
  values,
  setValues,
  lookupMissingIds,
  setEta,
}) => {
  useEffect(() => {
    if (
      mode === "edit" &&
      effectiveConsignmentId &&
      options.originOptions?.length > 0 &&
      options.destinationOptions?.length > 0
    ) {
      if (values.origin && !values.originName) {
        const found = options.originOptions.find(
          (opt) => opt.value === values.origin.toString(),
        );
        if (found) {
          setValues((prev) => ({ ...prev, originName: found.label }));
        }
      }
      if (values.destination && !values.destinationName) {
        const found = options.destinationOptions.find(
          (opt) => opt.value === values.destination.toString(),
        );
        if (found) {
          setValues((prev) => ({ ...prev, destinationName: found.label }));
        }
      }

      if (
        options.third_parties?.length > 0 &&
        options.banks?.length > 0 &&
        (values.shipperName ||
          values.consigneeName ||
          values.bankName ||
          values.originName ||
          values.destinationName)
      ) {
        lookupMissingIds();
      }
    }
    setEta(values.eta);
  }, [
    mode,
    effectiveConsignmentId,
    options.third_parties,
    options.banks,
    options.originOptions,
    options.destinationOptions,
    values.origin,
    values.destination,
    values.shipperName,
    values.consigneeName,
    values.bankName,
    values.originName,
    values.destinationName,
  ]);
};

export const useCalculatedTotals = ({ includedOrders, orders }) =>
  useMemo(() => {
    let totalAssignedWeight = 0;

    const ordersToSum = includedOrders.length > 0 ? includedOrders : orders;

    ordersToSum.forEach((order) => {
      (order.receivers || []).forEach((receiver) => {
        (receiver.shippingdetails || []).forEach((detail) => {
          (detail.containerDetails || []).forEach((cd) => {
            totalAssignedWeight += parseFloat(cd.assign_weight || 0);
          });
        });
      });
    });

    const assignedWt = parseFloat(totalAssignedWeight.toFixed(3));

    return {
      totalAssignedWeight: assignedWt,
      netWeight: assignedWt,
      grossWeight: parseFloat((assignedWt * 1.15).toFixed(3)),
    };
  }, [includedOrders, orders]);

export const useSyncMissingOptions = ({
  options,
  values,
  setOptions,
  mode,
  effectiveConsignmentId,
}) => {
  useEffect(() => {
    const syncMissingOptions = () => {
      let updatedOptions = { ...options };
      let hasUpdate = false;
      const appendIfMissing = (optKey, value) => {
        if (
          value &&
          !updatedOptions[optKey]?.find((opt) => opt.value === value)
        ) {
          const newOpt = { value, label: value };
          updatedOptions[optKey] = [...(updatedOptions[optKey] || []), newOpt];
          hasUpdate = true;
        }
      };
      appendIfMissing("vesselOptions", values.vessel);
      appendIfMissing("paymentTypeOptions", values.paymentType);
      if (hasUpdate) {
        setOptions(updatedOptions);
      }
    };
    if (
      mode === "edit" &&
      effectiveConsignmentId &&
      (values.vessel || values.paymentType || values.status) &&
      options.vesselOptions?.length > 0
    ) {
      syncMissingOptions();
    }
  }, [
    mode,
    effectiveConsignmentId,
    values.vessel,
    values.paymentType,
    values.status,
    options.vesselOptions?.length,
  ]);
};

export const useFlatShipments = ({ orders, getPlaceName }) =>
  React.useMemo(() => {
    const seen = new Set();
    return orders
      .flatMap((order) =>
        (order.receivers || []).flatMap((receiver) =>
          (receiver.shippingdetails || []).flatMap((detail) =>
            (detail.containerDetails || []).map((containerDetail) => ({
              orderId: order.id,
              receiverId: receiver.id,
              shippingDetailId: detail.id,
              containerCid: containerDetail.container?.cid,
              bookingRef: order.booking_ref || "-",
              formNo: order.rgl_booking_number || "-",
              pol: String(getPlaceName?.(order.place_of_loading) ?? "-"),
              pod: String(getPlaceName?.(order.place_of_delivery) ?? "-"),
              sender: String(order.sender_name ?? "-"),
              receiverName: String(receiver.receivername ?? "-"),
              category: detail.category || "Unknown",
              subcategory: detail.subcategory || "",
              type: detail.type || "Package",
              totalItems: Number(
                detail.totalNumber || detail.total_number || 0,
              ),
              weight: Number(detail.weight || 0),
              itemRef: detail.itemRef || "",
              remainingItems: Number(detail.remainingItems || 0),
              receiverStatus: detail.status,
              itemEta: detail.eta || "",
              containerNumber:
                containerDetail.container?.container_number?.trim() || "-",
              containerStatus: containerDetail.status || "-",
              assignWeight: containerDetail.assign_weight || "-",
              assignBoxes: containerDetail.assign_total_box || "-",
            })),
          ),
        ),
      )
      .filter((s) => {
        const key = `${s.shippingDetailId}-${s.containerCid}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [orders]);

export const useOrderRows = ({ filteredShipments }) =>
  useMemo(() => {
    const map = new Map();
    filteredShipments.forEach((s) => {
      if (!map.has(s.orderId)) {
        map.set(s.orderId, {
          orderId: s.orderId,
          bookingRef: s.bookingRef,
          formNo: s.formNo,
          pol: s.pol,
          pod: s.pod,
          sender: s.sender,
          receivers: new Set(),
          items: new Set(),
          containers: new Set(),
          statuses: new Set(),
          statusEtas: new Map(),
          weight: 0,
          boxes: 0,
          shipments: [],
        });
      }
      const g = map.get(s.orderId);
      g.receivers.add(s.receiverName);
      g.items.add(s.shippingDetailId);
      g.containers.add(s.containerNumber);
      g.statuses.add(s.receiverStatus);
      const prevEta = g.statusEtas.get(s.receiverStatus);
      if (s.itemEta && (!prevEta || s.itemEta < prevEta))
        g.statusEtas.set(s.receiverStatus, s.itemEta);
      g.weight += Number(s.assignWeight) || 0;
      g.boxes += Number(s.assignBoxes) || 0;
      g.shipments.push(s);
    });
    return [...map.values()];
  }, [filteredShipments]);

export const useHblOrderOptions = ({ orders }) =>
  useMemo(
    () =>
      orders.map((o) => {
        const receivers = [
          ...new Set(
            (o.receivers || [])
              .map((r) => r.receivername || r.receiver_name)
              .filter(Boolean),
          ),
        ].join(", ");
        const parties = [o.sender_name, receivers].filter(Boolean).join("-");
        return {
          value: o.id,
          label: `${o.rgl_booking_number || `ORD-${o.id}`}${parties ? ` (${parties})` : ""}`,
        };
      }),
    [orders],
  );

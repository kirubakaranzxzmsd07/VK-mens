import type { OrderStatus } from "@/types/database";

export interface TrackingTimelineStep {
  key: string;
  label: string;
  completed: boolean;
  active: boolean;
}

export function buildOrderTimeline(
  status: OrderStatus | string,
  shipmentStatus?: string | null
): TrackingTimelineStep[] {
  const orderedStages: Array<{ key: string; label: string }> = [
    { key: "pending_payment", label: "Order Placed" },
    { key: "confirmed", label: "Confirmed" },
    { key: "processing", label: "Packed at Atelier" },
    { key: "shipped", label: "Shipped" },
    { key: "out_for_delivery", label: "Out for Delivery" },
    { key: "delivered", label: "Delivered" },
  ];

  if (status === "cancelled" || status === "refunded") {
    return [
      { key: "pending_payment", label: "Order Placed", completed: true, active: false },
      {
        key: status,
        label: status === "refunded" ? "Refunded" : "Cancelled",
        completed: true,
        active: true,
      },
    ];
  }

  let effectiveKey = status;
  if (
    status === "shipped" &&
    shipmentStatus &&
    shipmentStatus.toLowerCase().includes("out")
  ) {
    effectiveKey = "out_for_delivery";
  }

  const activeIdx = Math.max(
    0,
    orderedStages.findIndex((s) => s.key === effectiveKey)
  );

  return orderedStages.map((stage, idx) => ({
    key: stage.key,
    label: stage.label,
    completed: idx <= activeIdx,
    active: idx === activeIdx,
  }));
}

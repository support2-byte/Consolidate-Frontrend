import { api } from "../../libs/client";

export const SYNC_BATCH_SIZE = 5;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const syncOne = async (id) => {
  try {
    await api.post(`/api/zoho-invoice/consignment/${id}/billing/sync`);
    return { id, ok: true };
  } catch (err) {
    return {
      id,
      ok: false,
      status: err.response?.status,
      message: err.response?.data?.message || "Sync failed",
    };
  }
};

export const runBatchSync = async ({
  items,
  batchSize = SYNC_BATCH_SIZE,
  onBatchStart,
  onResult,
  shouldStop,
}) => {
  const totalBatches = Math.ceil(items.length / batchSize);
  for (let b = 0; b < totalBatches; b += 1) {
    if (shouldStop()) return { stopped: true };
    const batch = items.slice(b * batchSize, (b + 1) * batchSize);
    onBatchStart(b + 1, totalBatches, batch);

    let results = await Promise.all(batch.map((i) => syncOne(i.id)));
    const limited = results.filter((r) => !r.ok && r.status === 429);
    if (limited.length) {
      await wait(5000);
      const retried = await Promise.all(limited.map((r) => syncOne(r.id)));
      results = results.map((r) => retried.find((x) => x.id === r.id) || r);
    }
    results.forEach(onResult);

    if (b < totalBatches - 1) await wait(400);
  }
  return { stopped: false };
};

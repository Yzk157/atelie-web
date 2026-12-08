import { http } from "./http";
import { isDemo } from "./mode";
import { latency } from "./mock/db";
import type { MigrationImportResponse, MigrationPreview, MigrationPreviewResponse, V3Snapshot } from "./types";

function fakePreview(snapshot: V3Snapshot): MigrationPreview {
  const root = (snapshot.data && typeof snapshot.data === "object" ? snapshot.data : snapshot) as Record<string, unknown>;
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(root)) if (Array.isArray(v)) counts[k] = v.length;
  return { counts, invalid: 0, duplicates: 0, orphans: 0 };
}

export const migrationsApi = {
  /** POST /api/migrations/v3/preview — só analisa, não grava nada. */
  async preview(snapshot: V3Snapshot): Promise<MigrationPreviewResponse> {
    if (isDemo()) {
      await latency(1200, 1800);
      return { preview: fakePreview(snapshot), noDataDeletion: true };
    }
    return http("/api/migrations/v3/preview", { method: "POST", body: snapshot });
  },
  /** POST /api/migrations/v3/import — grava os dados; os dados atuais são preservados. */
  async import(snapshot: V3Snapshot): Promise<MigrationImportResponse> {
    if (isDemo()) {
      await latency(1800, 2600);
      const preview = fakePreview(snapshot);
      return { preview, imported: preview.counts, localDataPreserved: true };
    }
    return http("/api/migrations/v3/import", { method: "POST", body: snapshot });
  },
};

import { describe, expect, it } from "vitest";
import { backendComprovantes } from "./comprovante-storage";

describe("armazenamento de comprovantes (Bloco 8)", () => {
  it("usa Vercel Blob quando a store está conectada (OIDC ou token)", () => {
    expect(backendComprovantes({ BLOB_STORE_ID: "store_123" })).toBe(
      "vercel-blob",
    );
    expect(
      backendComprovantes({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_x" }),
    ).toBe("vercel-blob");
  });

  it("sem Blob, usa pasta local restrita (desenvolvimento)", () => {
    expect(backendComprovantes({})).toBe("pasta-local");
    expect(backendComprovantes({ COMPROVANTES_DIR: "/dados" })).toBe(
      "pasta-local",
    );
  });
});

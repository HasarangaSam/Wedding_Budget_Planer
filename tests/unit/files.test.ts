import { describe, expect, it } from "vitest";
import { checkUpload, guessKind, MAX_BYTES, ownsPublicId } from "@/lib/files";

const w = "6b2b57018c9d0f5f3170c8e7";

describe("checkUpload", () => {
  it("accepts photos and PDFs up to 10 MB", () => {
    expect(checkUpload({ contentType: "image/jpeg", size: 300_000 })).toBeNull();
    expect(checkUpload({ contentType: "image/heic", size: 2_000_000 })).toBeNull();
    expect(checkUpload({ contentType: "application/pdf", size: MAX_BYTES })).toBeNull();
  });
  it("refuses other types, empty and huge files", () => {
    expect(checkUpload({ contentType: "image/svg+xml", size: 100 })).toMatch(/photo/);
    expect(checkUpload({ contentType: "text/html", size: 100 })).toMatch(/photo/);
    expect(checkUpload({ contentType: "image/png", size: 0 })).toMatch(/empty/);
    expect(checkUpload({ contentType: "image/png", size: MAX_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe("ownsPublicId", () => {
  it("only accepts this wedding's folder with a server-made id", () => {
    expect(ownsPublicId(w, `mangalamate/w/${w}/a/0b6a3d0e-8a1e-4bfe-9a59-4d1c1f0c2b7a`)).toBe(true);
    expect(ownsPublicId(w, `mangalamate/w/6b2b57018c9d0f5f3170c8e8/a/0b6a3d0e-8a1e-4bfe-9a59-4d1c1f0c2b7a`)).toBe(false);
    expect(ownsPublicId(w, `mangalamate/w/${w}/a/../../other`)).toBe(false);
    expect(ownsPublicId(w, `mangalamate/w/${w}/a/x`)).toBe(false);
  });
});

describe("guessKind", () => {
  it("guesses from the name", () => {
    expect(guessKind("Screenshot_2026-12-20.png", "image/png")).toBe("bank-transfer");
    expect(guessKind("IMG_2041.jpg", "image/jpeg")).toBe("receipt");
    expect(guessKind("contract.pdf", "application/pdf")).toBe("contract");
  });
});

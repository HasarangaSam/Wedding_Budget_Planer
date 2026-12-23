import { describe, expect, it } from "vitest";
import { canEdit, hasRole, isOwner } from "@/lib/roles";
import { safeNext } from "@/lib/safe-next";

describe("roles", () => {
  it("ranks owner > editor > viewer", () => {
    expect(hasRole("owner", "editor")).toBe(true);
    expect(hasRole("editor", "editor")).toBe(true);
    expect(hasRole("viewer", "editor")).toBe(false);
    expect(hasRole("editor", "owner")).toBe(false);
  });
  it("only editors and owners can edit", () => {
    expect(canEdit("viewer")).toBe(false);
    expect(canEdit("editor")).toBe(true);
    expect(isOwner("editor")).toBe(false);
  });
});

describe("safeNext", () => {
  it.each([
    [undefined, "/home"],
    ["/w/abc/budget", "/w/abc/budget"],
    ["https://evil.example", "/home"],
    ["//evil.example", "/home"],
    ["/\\evil.example", "/home"],
    ["/sign-in", "/home"],
    ["/register", "/home"],
    ["/reset-password?token=x", "/home"],
    ["/api/auth/x", "/home"],
  ])("%s → %s", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

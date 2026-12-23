import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  fieldErrors,
  registerSchema,
  resetSchema,
  signInSchema,
} from "@/lib/validation/auth";

describe("registerSchema", () => {
  it("accepts a good form and tidies names and email", () => {
    const r = registerSchema.parse({
      firstName: "  Nimali ",
      lastName: "Perera",
      email: " Nimali@Example.COM ",
      password: "kandy2027!",
    });
    expect(r).toEqual({ firstName: "Nimali", lastName: "Perera", email: "nimali@example.com", password: "kandy2027!" });
  });

  it("gives one friendly message per missing field", () => {
    const r = registerSchema.safeParse({ firstName: " ", lastName: "", email: "nope", password: "short" });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(fieldErrors(r.error)).toEqual({
      firstName: "Please add your first name.",
      lastName: "Please add your last name.",
      email: "That email doesn't look right. Please check it.",
      password: "Use at least 8 characters.",
    });
  });

  it("rejects very long names", () => {
    expect(registerSchema.safeParse({ firstName: "a".repeat(41), lastName: "b", email: "a@b.co", password: "12345678" }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("needs a password but not a long one", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("resetSchema", () => {
  it("needs both passwords to match", () => {
    const r = resetSchema.safeParse({ password: "newpass123", confirm: "newpass124" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).confirm).toBe("The two passwords don't match.");
    expect(resetSchema.safeParse({ password: "newpass123", confirm: "newpass123" }).success).toBe(true);
  });
});

describe("authErrorMessage", () => {
  it("maps known codes and rate limits", () => {
    expect(authErrorMessage("INVALID_EMAIL_OR_PASSWORD")).toMatch(/don't match/);
    expect(authErrorMessage("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")).toMatch(/already an account/);
    expect(authErrorMessage(undefined, 429)).toMatch(/Too many tries/);
    expect(authErrorMessage("SOMETHING_NEW")).toMatch(/Something went wrong/);
  });
});

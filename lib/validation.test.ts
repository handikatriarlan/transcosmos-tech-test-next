import { describe, expect, it } from "vitest";
import { validateLogin, validateRegister, validateTaskForm } from "./validation";

describe("validateLogin", () => {
  it("requires a valid email and a password", () => {
    expect(validateLogin({ email: "", password: "" })).toEqual({
      email: "Email is required.",
      password: "Password is required.",
    });
    expect(validateLogin({ email: "not-an-email", password: "secret" })).toEqual({
      email: "Enter a valid email address.",
    });
  });

  it("accepts a valid email and password", () => {
    expect(validateLogin({ email: "member@example.com", password: "password123" })).toEqual({});
  });
});

describe("validateRegister", () => {
  it("reports each invalid field", () => {
    const errors = validateRegister({
      name: "   ",
      email: "bad",
      password: "short",
      confirmPassword: "other",
    });
    expect(errors).toEqual({
      name: "Name is required.",
      email: "Enter a valid email address.",
      password: "Use at least 8 characters.",
      confirmPassword: "Passwords do not match.",
    });
  });

  it("requires matching passwords", () => {
    const errors = validateRegister({
      name: "Riley Member",
      email: "riley@example.com",
      password: "password123",
      confirmPassword: "",
    });
    expect(errors).toEqual({ confirmPassword: "Confirm your password." });
  });

  it("accepts a valid registration", () => {
    expect(
      validateRegister({
        name: "Riley Member",
        email: "riley@example.com",
        password: "password123",
        confirmPassword: "password123",
      }),
    ).toEqual({});
  });
});

describe("validateTaskForm", () => {
  it("requires a title and validates limits and date format", () => {
    expect(validateTaskForm({ title: "  ", description: "", dueDate: "" })).toEqual({
      title: "Title is required.",
    });
    expect(
      validateTaskForm({
        title: "x".repeat(201),
        description: "y".repeat(5001),
        dueDate: "12/20/2026",
      }),
    ).toEqual({
      title: "Title must be at most 200 characters.",
      description: "Description must be at most 5000 characters.",
      dueDate: "Enter a valid due date.",
    });
  });

  it("accepts a valid task form", () => {
    expect(
      validateTaskForm({ title: "Ship release", description: "Notes", dueDate: "2026-12-20" }),
    ).toEqual({});
  });
});

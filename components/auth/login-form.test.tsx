import { Activity } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/lib/api";
import { LoginForm } from "./login-form";

const replace = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/tracker", () => ({ trackEvent: vi.fn() }));

describe("LoginForm", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
  });

  it("shows validation errors and focuses the first invalid field", async () => {
    const postSpy = vi.spyOn(api, "post");
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(postSpy).not.toHaveBeenCalled();
    postSpy.mockRestore();
  });

  it("shows an API error for invalid credentials and clears it on edit", async () => {
    const postSpy = vi
      .spyOn(api, "post")
      .mockRejectedValueOnce(new ApiError(401, ["Invalid email or password"]));
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "member@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpassword");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Password"), "x");
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    postSpy.mockRestore();
  });

  it("redirects to tasks after a successful sign in", async () => {
    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      id: "u1",
      name: "Member",
      email: "member@example.com",
      role: "MEMBER",
    });
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "member@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/tasks"));
    expect(postSpy).toHaveBeenCalledWith("/auth/login", {
      email: "member@example.com",
      password: "password123",
    });
    postSpy.mockRestore();
  });

  it("resets inputs, errors, and submitting state when hidden and restored by Activity", async () => {
    const postSpy = vi
      .spyOn(api, "post")
      .mockRejectedValueOnce(new ApiError(401, ["Invalid email or password"]));
    const user = userEvent.setup();
    const { rerender } = render(
      <Activity mode="visible">
        <LoginForm />
      </Activity>,
    );

    await user.type(screen.getByLabelText("Email"), "member@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpassword");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");

    rerender(
      <Activity mode="hidden">
        <LoginForm />
      </Activity>,
    );
    rerender(
      <Activity mode="visible">
        <LoginForm />
      </Activity>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText("Email")).toHaveValue("");
      expect(screen.getByLabelText("Password")).toHaveValue("");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    });
    postSpy.mockRestore();
  });
});

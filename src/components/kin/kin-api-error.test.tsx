import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KinApiErrorNotice } from "./kin-api-error";
import { kinApiErrorMessage, type KinApiOperation } from "./kin-api-error-message";

describe("KIN API route-level error feedback", () => {
  it.each([
    ["load", "Could not load your saved Origins and Stories."],
    ["save-origin", "Could not save this origin."],
    ["remove-origin", "Could not remove this origin."],
    ["save-story", "Could not save this story."],
    ["remove-story", "Could not remove this story."],
  ] satisfies [KinApiOperation, string][])(
    "adds understandable context for %s failures",
    (operation, prefix) => {
      expect(kinApiErrorMessage(operation, new Error("Storage unavailable"))).toBe(
        `${prefix} Storage unavailable`,
      );
    },
  );

  it("adds a retry instruction when no error detail is available", () => {
    expect(kinApiErrorMessage("load", undefined)).toBe(
      "Could not load your saved Origins and Stories. Please try again.",
    );
  });

  it("renders one route-level alert and no alert when the message is empty", () => {
    const { rerender } = render(<KinApiErrorNotice message="Could not save this origin." />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "There was a problemCould not save this origin.",
    );

    rerender(<KinApiErrorNotice message="" />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

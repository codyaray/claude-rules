// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasCommandModifier, isNativeKeyTarget, isOverlayOpen, isTypingTarget } from "../src/keyboard";
import { KEYBOARD_MEDIA_QUERY, useHasKeyboard } from "../src/useHasKeyboard";

afterEach(() => cleanup());

describe("keyboard guards", () => {
  it("treats text fields as typing and checkboxes and buttons as not", () => {
    const text = document.createElement("input");
    const box = document.createElement("input");
    box.type = "checkbox";
    expect(isTypingTarget(text)).toBe(true);
    expect(isTypingTarget(box)).toBe(false);
    expect(isTypingTarget(document.createElement("textarea"))).toBe(true);
    expect(isTypingTarget(document.createElement("select"))).toBe(true);
    expect(isTypingTarget(document.createElement("button"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  it("leaves Enter and Space to elements that answer them", () => {
    const link = document.createElement("a");
    link.href = "/example";
    expect(isNativeKeyTarget(link)).toBe(true);
    expect(isNativeKeyTarget(document.createElement("button"))).toBe(true);
    expect(isNativeKeyTarget(document.createElement("div"))).toBe(false);
    expect(isNativeKeyTarget(null)).toBe(false);
  });

  it("sees an open dialog or combobox", () => {
    const root = document.createElement("div");
    expect(isOverlayOpen(root)).toBe(false);
    root.innerHTML = '<div role="combobox" aria-expanded="false"></div>';
    expect(isOverlayOpen(root)).toBe(false);
    root.innerHTML = '<div role="combobox" aria-expanded="true"></div>';
    expect(isOverlayOpen(root)).toBe(true);
    root.innerHTML = '<div aria-modal="true"></div>';
    expect(isOverlayOpen(root)).toBe(true);
  });

  it("knows a command modifier from a single key", () => {
    const none = { ctrlKey: false, metaKey: false, altKey: false };
    expect(hasCommandModifier(none)).toBe(false);
    expect(hasCommandModifier({ ...none, metaKey: true })).toBe(true);
  });
});

describe("useHasKeyboard", () => {
  function Probe() {
    return <span>{useHasKeyboard() ? "keyboard" : "none"}</span>;
  }

  it("follows the media query in the browser and says no on the server", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query === KEYBOARD_MEDIA_QUERY, addEventListener() {}, removeEventListener() {} })) as never;
    render(<Probe />);
    expect(screen.getByText("keyboard")).toBeDefined();
    expect(renderToString(<Probe />)).toContain("none");
  });
});

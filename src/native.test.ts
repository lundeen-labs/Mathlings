import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hide = vi.fn<() => Promise<void>>();
vi.mock("@capacitor/status-bar", () => ({ StatusBar: { hide: () => hide() } }));

import { isNativeApp } from "./native";
import { startNativeShell } from "./nativeShell";

type WithCapacitor = Window & { Capacitor?: { isNativePlatform: () => boolean } };

describe("isNativeApp", () => {
  afterEach(() => {
    delete (window as WithCapacitor).Capacitor;
  });

  it("is false in a plain browser, where no Capacitor bridge exists", () => {
    expect(isNativeApp()).toBe(false);
  });

  it("follows the Capacitor bridge inside the app shell", () => {
    (window as WithCapacitor).Capacitor = { isNativePlatform: () => false };
    expect(isNativeApp()).toBe(false);
    (window as WithCapacitor).Capacitor = { isNativePlatform: () => true };
    expect(isNativeApp()).toBe(true);
  });
});

describe("startNativeShell", () => {
  beforeEach(() => {
    hide.mockReset();
    hide.mockResolvedValue(undefined);
  });

  it("hides the status bar", async () => {
    await startNativeShell();
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it("still lets the game start when the status bar cannot be hidden", async () => {
    hide.mockRejectedValue(new Error("no status bar"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(startNativeShell()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });
});

// The name recorder with a fake microphone: record -> stop -> keep hands the recorded bytes to the
// parent and closes the microphone; a refused microphone shows the device-voice sentence.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NameRecorder, { MIC_DENIED_TEXT, MIC_MISSING_TEXT } from "./NameRecorder";

const BYTES = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]); // what the fake microphone records

/** A fake MediaRecorder: start does nothing, stop delivers the bytes and fires onstop. */
class FakeRecorder {
  static isTypeSupported = (t: string) => t === "audio/webm;codecs=opus"; // records Opus in WebM only
  state: "inactive" | "recording" = "inactive"; // not recording yet
  mimeType: string; // the type it records
  ondataavailable: ((e: { data: Blob }) => void) | null = null; // piece handler
  onstop: (() => void) | null = null; // stop handler
  /** Make a recorder. Inputs: the stream and options with the media type. */
  constructor(_stream: unknown, options?: { mimeType?: string }) {
    this.mimeType = options?.mimeType ?? "audio/webm"; // the chosen type
  }
  start() {
    this.state = "recording"; // recording now
  }
  stop() {
    this.state = "inactive"; // finished
    this.ondataavailable?.({ data: new Blob([BYTES], { type: this.mimeType }) }); // the recorded piece
    this.onstop?.(); // and the stop event
  }
}

const track = { stop: vi.fn() }; // the microphone track, to see it closed

beforeEach(() => {
  track.stop.mockClear(); // fresh count
  vi.stubGlobal("MediaRecorder", FakeRecorder); // the fake recorder
  vi.stubGlobal("AudioContext", undefined); // no Web Audio: the recorder's own length is kept
});

afterEach(() => {
  vi.unstubAllGlobals(); // real globals back
  Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true }); // no microphone left behind
});

/** Install a fake microphone. Input: what getUserMedia does. Returns its spy. */
function mic(getUserMedia: () => Promise<unknown>) {
  const spy = vi.fn(getUserMedia); // watch the request
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: spy }, configurable: true }); // the device's media access
  return spy; // for assertions
}

describe("NameRecorder", () => {
  it("records, stops and keeps: the parent receives the recorded bytes", async () => {
    const request = mic(() => Promise.resolve({ getTracks: () => [track] })); // the microphone is allowed
    const onChange = vi.fn(); // the parent's callback
    render(<NameRecorder value={null} onChange={onChange} />); // the control, nothing kept yet
    fireEvent.click(screen.getByTestId("name-record")); // press Record
    expect(request).toHaveBeenCalledWith({ audio: true, video: false }); // microphone only, never the camera
    fireEvent.click(await screen.findByTestId("name-stop")); // press Stop
    fireEvent.click(await screen.findByTestId("name-keep")); // press Keep
    expect(onChange).toHaveBeenCalledTimes(1); // handed over once
    const row = onChange.mock.calls[0][0]; // the kept row
    expect(row.mime).toBe("audio/webm;codecs=opus"); // the type it was recorded in
    expect(Array.from(new Uint8Array(row.bytes))).toEqual(Array.from(BYTES)); // the bytes, unchanged
    expect(row.durationMs).toBeGreaterThanOrEqual(0); // a measured length
    expect(track.stop).toHaveBeenCalled(); // the microphone was closed
  });

  it("deletes a kept recording", () => {
    const onChange = vi.fn(); // the parent's callback
    render(<NameRecorder value={{ bytes: new ArrayBuffer(4), mime: "audio/webm", durationMs: 500, recordedAt: 0 }} onChange={onChange} />); // a recording is kept
    fireEvent.click(screen.getByTestId("name-delete")); // press Delete
    expect(onChange).toHaveBeenCalledWith(null); // the parent deletes it
  });

  it("says the device voice will be used when the microphone is refused", async () => {
    mic(() => Promise.reject(new DOMException("denied", "NotAllowedError"))); // the grown-up says no
    const onChange = vi.fn(); // the parent's callback
    render(<NameRecorder value={null} onChange={onChange} />); // the control
    fireEvent.click(screen.getByTestId("name-record")); // press Record
    await waitFor(() => expect(screen.getByTestId("name-recorder-status")).toHaveTextContent(MIC_DENIED_TEXT)); // the plain sentence
    expect(onChange).not.toHaveBeenCalled(); // nothing changed
  });

  it("says the device cannot record when there is no microphone access at all", () => {
    render(<NameRecorder value={null} onChange={vi.fn()} />); // the control, with no mediaDevices
    fireEvent.click(screen.getByTestId("name-record")); // press Record
    expect(screen.getByTestId("name-recorder-status")).toHaveTextContent(MIC_MISSING_TEXT); // the plain sentence
  });
});

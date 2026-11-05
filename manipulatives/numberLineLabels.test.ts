import { describe, it, expect } from "vitest"; // test runner API
import { stopCaption, LABEL_EVERY_STOP_UP_TO } from "./NumberLine"; // the caption rule and the label threshold under test

describe("number-line stop labels", () => { // stop captions on the number line
  it("labels every stop on a short line, as before", () => { // a short line labels every stop
    for (let n = 0; n <= 10; n++) expect(stopCaption(n, 10, 0)).toBe(String(n)); // 0..10: all eleven labels
    expect(LABEL_EVERY_STOP_UP_TO).toBe(11); // the classic line keeps every label
  });

  it("labels only even stops on a 0..20 line, plus the start", () => { // a 0..20 line labels even stops and the start
    expect(stopCaption(14, 20, 11)).toBe("14"); // an even stop
    expect(stopCaption(13, 20, 11)).toBe(""); // an odd stop: a tick only
    expect(stopCaption(11, 20, 11)).toBe("11"); // the start is always labelled
  });

  it("keeps every decade labelled on the vine of tens (11 stops)", () => { // the vine of tens labels every decade
    for (let k = 0; k <= 10; k++) expect(stopCaption(k * 10, 10, 0)).toBe(String(k * 10)); // 0, 10 ... 100
  });
});

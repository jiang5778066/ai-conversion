import { describe, expect, it } from "vitest";

import {
  buildMicrosoftWordAppleScriptArgs,
  chooseWordToPdfStrategy
} from "../src/features/processing/word-to-pdf-fidelity";

describe("word-to-pdf high fidelity strategy", () => {
  it("prefers Microsoft Word on macOS when available", () => {
    expect(
      chooseWordToPdfStrategy({
        platform: "darwin",
        microsoftWordAvailable: true,
        sofficePath: "/usr/local/bin/soffice"
      })
    ).toEqual({
      kind: "microsoft-word"
    });
  });

  it("falls back to soffice when Microsoft Word is unavailable", () => {
    expect(
      chooseWordToPdfStrategy({
        platform: "linux",
        microsoftWordAvailable: false,
        sofficePath: "/usr/local/bin/soffice"
      })
    ).toEqual({
      kind: "soffice",
      sofficePath: "/usr/local/bin/soffice"
    });
  });

  it("returns null when no high fidelity renderer is available", () => {
    expect(
      chooseWordToPdfStrategy({
        platform: "linux",
        microsoftWordAvailable: false,
        sofficePath: null
      })
    ).toBeNull();
  });

  it("builds AppleScript args that pass the source and output paths separately", () => {
    expect(
      buildMicrosoftWordAppleScriptArgs("/tmp/source document.docx", "/tmp/output document.pdf")
    ).toEqual([
      "-e",
      "set inputPath to POSIX file \"/tmp/source document.docx\" as alias",
      "-e",
      "set outputPath to \"/tmp/output document.pdf\"",
      "-e",
      "tell application \"Microsoft Word\"",
      "-e",
      "open inputPath",
      "-e",
      "delay 1",
      "-e",
      "save as active document file name outputPath file format format PDF",
      "-e",
      "close active document saving no",
      "-e",
      "end tell"
    ]);
  });
});

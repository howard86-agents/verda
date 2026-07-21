import { describe, expect, test } from "bun:test";
import { parseBodyJson } from "./article-body";

describe("parseBodyJson", () => {
  test("returns an empty doc for empty input", () => {
    expect(parseBodyJson("")).toEqual({ content: [], type: "doc" });
  });

  test("parses a valid Tiptap doc", () => {
    const doc = {
      content: [
        {
          content: [{ text: "Hello", type: "text" }],
          type: "paragraph",
        },
      ],
      type: "doc",
    };
    expect(parseBodyJson(JSON.stringify(doc))).toEqual(doc);
  });

  test("falls back to an empty doc when input is malformed", () => {
    expect(parseBodyJson("{not valid json")).toEqual({
      content: [],
      type: "doc",
    });
  });
});

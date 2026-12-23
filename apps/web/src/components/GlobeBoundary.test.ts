import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GlobeBoundary from "./GlobeBoundary";

describe("GlobeBoundary", () => {
  it("renders the globe when nothing failed", () => {
    const boundary = new GlobeBoundary({ children: "globe" });
    expect(boundary.render()).toBe("globe");
  });

  it("explains the missing globe instead of rendering it after an error", () => {
    const boundary = new GlobeBoundary({ children: "globe" });
    boundary.state = GlobeBoundary.getDerivedStateFromError();
    const html = renderToStaticMarkup(boundary.render() as ReactElement);
    expect(html).toContain("It needs WebGL");
    expect(html).not.toContain(">globe<");
  });
});

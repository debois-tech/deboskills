import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Markdown } from "./Markdown";

const html = (source: string) => renderToStaticMarkup(createElement(Markdown, { source }));

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co"));
afterEach(() => vi.unstubAllEnvs());

describe("Markdown sanitisation", () => {
  it("drops javascript:, data: and vbscript: links", () => {
    for (const u of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "data:text/html,x", "vbscript:x", "&#106;avascript:alert(1)"]) {
      expect(html(`[x](<${u}>)`).toLowerCase()).not.toMatch(/href="\s*(javascript|data|vbscript)/);
    }
  });
  it("never emits raw HTML", () => {
    const out = html(`<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n<a href="javascript:alert(1)" onclick="x()">hi</a>\n\n<div style="x">y</div>`);
    expect(out).not.toMatch(/<script|onerror|onclick|<div style|javascript:/i);
  });
  it("only allows relative images and images on the Supabase storage host (what the CSP img-src allows)", () => {
    expect(html("![a](javascript:alert(1))")).not.toContain("javascript:");
    expect(html("![a](http://abc.supabase.co/a.png)")).not.toContain("http://");
    expect(html("![a](data:image/svg+xml;base64,AAAA)")).not.toContain("data:");
    expect(html("![a](//evil.test/a.png)")).not.toContain("evil.test");
    expect(html("![a](https://x.test/a.png)")).not.toContain("x.test");
    expect(html("![a](https://abc.supabase.co.evil.test/a.png)")).not.toContain("evil.test");
    expect(html("![a](https://abc.supabase.co/storage/v1/object/public/media/a.png)")).toContain('src="https://abc.supabase.co/storage/v1/object/public/media/a.png"');
    expect(html("![a](/img/a.png)")).toContain('src="/img/a.png"');
  });
  it("shows the alt text for a dropped external image, and no <img>", () => {
    const out = html("![diagram](https://x.test/a.png)");
    expect(out).not.toContain("<img");
    expect(out).toContain("diagram");
  });
  it("drops every remote image when no Supabase host is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(html("![a](https://abc.supabase.co/a.png)")).not.toContain("<img");
  });
  it("hardens links", () => {
    const ext = html("[a](https://x.test)");
    expect(ext).toContain('target="_blank"');
    expect(ext).toContain('rel="noopener noreferrer nofollow"');
    expect(html("[a](mailto:a@b.test)")).toContain('href="mailto:a@b.test"');
    expect(html("[a](/learn/x)")).not.toContain("target=");
  });
});

describe("Markdown rendering", () => {
  it("renders the basics", () => {
    const out = html("# Title\n\n**b** *i* `c`\n\n- one\n- two\n\n1. a\n2. b\n\n> quote\n\n---\n\n```js\nlet x = 1;\n```");
    for (const tag of ["<h1", "<strong>b</strong>", "<em>i</em>", "<code>c</code>", "<ul", "<ol", "<blockquote", "<hr", "<pre"]) expect(out).toContain(tag);
  });
  it("renders GFM tables, strikethrough and task lists", () => {
    const out = html("| a | b |\n|---|---|\n| 1 | 2 |\n\n~~x~~\n\n- [x] done\n- [ ] todo");
    expect(out).toContain("<table");
    expect(out).toContain("<del>x</del>");
    expect(out).toContain('type="checkbox"');
  });
  it("follows CommonMark line breaks: soft newline is a space, two trailing spaces or a backslash is a <br>", () => {
    expect(html("one\ntwo")).not.toContain("<br");
    expect(html("one\ntwo")).toContain("one\ntwo");
    expect(html("one  \ntwo")).toContain("<br");
    expect(html("one\\\ntwo")).toContain("<br");
    expect(html("one\n\ntwo").match(/<p>/g)).toHaveLength(2);
    expect(html("a")).not.toContain("pre-line");
  });
  it("keeps footnote ids and aria labels on their links", () => {
    const out = html("Claim[^1].\n\n[^1]: The note.");
    expect(out).toContain('id="user-content-fnref-1"');
    expect(out).toContain('aria-describedby="footnote-label"');
    expect(out).toContain('href="#user-content-fn-1"');
    expect(out).not.toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });
});

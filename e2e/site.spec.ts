import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The enforced contract (see docs/THEME.md section 13). Run against a production server with sample data:
 *   npm run build && SAMPLE_DATA=1 npm start -- -p 3100   (then)   npx playwright test
 */
const ROUTES = ["/", "/programs", "/programs/sample-ai-ml", "/programs/sample-multi-cloud", "/certifications", "/internships", "/events", "/stories", "/projects", "/mentors", "/about", "/apply", "/contact", "/faqs", "/privacy-policy", "/terms", "/no-such-page", "/login", "/signup"];

for (const route of ROUTES) {
  test(`a11y + no horizontal scroll at 320px: ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator("h1").count()).toBe(1);
  });
}

const tone = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll((els) => els.map((el) => {
    const [r, g, b] = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)!.map(Number);
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return { l, white: l > 0.9, black: l < 0.12 };
  }));

test("home section rhythm: black hero, alternating black/white, last section white", async ({ page }) => {
  await page.goto("/");
  const t = await tone(page, "main > .hero, main > section");
  expect(t.length).toBeGreaterThanOrEqual(5);
  for (const x of t) expect(x.white || x.black, `grey section (luminance ${x.l})`).toBe(true);
  expect(t[0].black).toBe(true);
  for (let i = 1; i < t.length; i++) expect(t[i].white, `section ${i} must flip from section ${i - 1}`).toBe(!t[i - 1].white);
  expect(t[t.length - 1].white).toBe(true);
});

test("inner pages end white so the footer shares the surface", async ({ page }) => {
  for (const route of ["/programs", "/programs/sample-ai-ml", "/stories", "/projects", "/mentors", "/about", "/apply", "/contact", "/faqs", "/privacy-policy"]) {
    await page.goto(route);
    const t = await tone(page, "main > .hero, main > section");
    for (const x of t) expect(x.white || x.black, `${route}: grey section`).toBe(true);
    expect(t[t.length - 1].white, `${route}: last section is white`).toBe(true);
  }
});

for (const zoom of [0.8, 0.9, 1.1, 1.25]) {
  test(`pixel edges sit flush at device scale ${zoom}`, async ({ browser }) => {
    const ctx = await browser.newContext({ deviceScaleFactor: zoom, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto("/");
    const gaps = await page.evaluate(() => [...document.querySelectorAll("svg[data-edge]")].map((svg) => {
      const host = svg.parentElement!, r = host.getBoundingClientRect();
      const above = host.previousElementSibling?.getBoundingClientRect(), below = host.nextElementSibling?.getBoundingClientRect();
      return { up: above ? r.top - above.bottom : 0, down: below ? below.top - r.bottom : 0 };
    }));
    expect(gaps.length).toBeGreaterThanOrEqual(4);
    for (const g of gaps) { expect(g.up).toBeLessThanOrEqual(0.5); expect(g.down).toBeLessThanOrEqual(0.5); }
    await ctx.close();
  });
}

test("navigation: six labels on one line, apply CTA, glass pill under 80px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link")).toHaveText(["Home", "Programs", "Events", "Certifications", "Mentors", "About"]);
  const tops = await nav.getByRole("link").evaluateAll((a) => a.map((x) => Math.round(x.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  const pill = await page.locator(".glass-pill").boundingBox();
  expect(pill!.height).toBeLessThan(80);
  await expect(page.locator(".glass-pill").getByRole("link", { name: "Apply now" })).toBeVisible();
});

test("mobile menu opens, Escape closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const btn = page.getByRole("button", { name: "Open menu" });
  await btn.click();
  await expect(page.getByRole("navigation", { name: "Mobile primary" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile primary" })).toBeHidden();
});

test("hero at 1366x768: headline and primary CTA above the fold, nothing hidden", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const h1 = await page.locator("h1").boundingBox();
  const cta = await page.getByRole("link", { name: "Explore programs" }).first().boundingBox();
  expect(h1!.y + h1!.height).toBeLessThan(708);
  expect(cta!.y + cta!.height).toBeLessThan(708);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1")!).opacity)).toBe("1");
});

test("reduced motion: reveals are visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("heading", { name: "Common questions." }).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => [...document.querySelectorAll(".reveal")].every((e) => getComputedStyle(e).opacity === "1"))).toBe(true);
});

test("no content is hidden without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Build Skills That Go Beyond the Classroom." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ready to start?" })).toBeVisible();
  await ctx.close();
});

test("program page: snapshot, sample label, curriculum, buy bar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/programs/sample-ai-ml");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sample: AI and ML");
  await expect(page.getByText("Sample", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("12 weeks")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Curriculum" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Talk to us" })).toBeVisible();
  expect(await page.locator("details").count()).toBeGreaterThanOrEqual(3);
});

test("unknown program is a real 404 inside the site shell", async ({ page }) => {
  const res = await page.goto("/programs/does-not-exist");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("not here");
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
});

test("apply form: validates, keeps what was typed, and never claims success when nothing was saved", async ({ page }) => {
  await page.goto("/apply?program=sample-ai-ml");
  await expect(page.getByLabel("Program you are interested in")).toHaveValue("sample-ai-ml");
  await page.getByRole("button", { name: "Send application" }).click();
  await expect(page.getByRole("alert").first()).toContainText("Please fix");
  await page.getByLabel("Full name *").fill("Asha Patil");
  await page.getByLabel("Phone number *").fill("98765 43210");
  await page.getByLabel("Email address *").fill("asha@example.com");
  await page.getByLabel(/I agree that DeboSkills may contact me/).check();
  await page.getByRole("button", { name: "Send application" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "not sent" })).toBeVisible();
  await expect(page.getByLabel("Full name *")).toHaveValue("Asha Patil");
  await expect(page.getByText("Thanks. Your application was sent.")).toHaveCount(0);
});

test("institution intent asks for the organisation", async ({ page }) => {
  await page.goto("/apply?intent=institution");
  await expect(page.getByLabel("Institution or company *")).toBeVisible();
});

test.describe("lead endpoint", () => {
  const body = { intent: "enquiry", name: "A B", email: "a@b.co", phone: "9876543210", consent: true };
  test("refuses cross-origin posts", async ({ request }) => {
    const res = await request.post("/api/leads", { data: body, headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" } });
    expect(res.status()).toBe(403);
  });
  test("rejects invalid input with field errors, and garbage JSON", async ({ request }) => {
    const bad = await request.post("/api/leads", { data: { ...body, email: "nope", consent: false } });
    expect(bad.status()).toBe(400);
    expect(Object.keys((await bad.json()).errors)).toEqual(expect.arrayContaining(["email", "consent"]));
    expect((await request.post("/api/leads", { data: "{not json", headers: { "content-type": "application/json" } })).status()).toBe(400);
  });
  test("honeypot answers ok without saving anything", async ({ request }) => {
    const res = await request.post("/api/leads", { data: { ...body, website: "http://spam.example" } });
    expect((await res.json()).ok).toBe(true);
  });
  test("says so honestly when no database is connected", async ({ request }) => {
    const res = await request.post("/api/leads", { data: body });
    expect(res.status()).toBe(503);
    expect((await res.json()).code).toBe("not_configured");
  });
});

test("admin is private: noindex, disallowed, not in the sitemap, and shows no data when signed out", async ({ request, page }) => {
  const login = await request.get("/admin/login");
  expect(login.headers()["x-robots-tag"]).toContain("noindex");
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/admin/);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/admin");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /not connected|sign in/i })).toBeVisible();
  await expect(page.getByText("Total enquiries")).toHaveCount(0);
});

test("security headers are present", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
});

test("sitemap lists programs and the legal pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const p of ["/programs/sample-ai-ml", "/privacy-policy", "/terms", "/apply"]) expect(xml).toContain(p);
});

test("the old /privacy address permanently redirects to /privacy-policy", async ({ request }) => {
  const res = await request.get("/privacy", { maxRedirects: 0 });
  expect([301, 308]).toContain(res.status());
  expect(res.headers().location).toContain("/privacy-policy");
});

test("programs filters apply from the URL and say how many match", async ({ page }) => {
  await page.goto("/programs?category=ai-ml");
  await expect(page.locator("#main").getByRole("link", { name: "Sample: AI and ML" })).toBeVisible();
  await expect(page.locator("#main").getByRole("link", { name: "Sample: Multi-Cloud Engineering" })).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(/1 program match/);
  await page.goto("/programs?level=beginner");
  await expect(page.getByRole("status")).toHaveText(/1 program match/);
  await expect(page.locator("#main").getByRole("link", { name: "Sample: Multi-Cloud Engineering" })).toBeVisible();
  await expect(page.locator("#main").getByRole("link", { name: "Sample: AI and ML" })).toHaveCount(0);
  await page.goto("/programs?category=no-such-category");
  await expect(page.getByRole("heading", { name: "No program matches those filters." })).toBeVisible();
});

test("program page shows the price in rupees, the open batch and no certifications section when none are linked", async ({ page }) => {
  await page.goto("/programs/sample-ai-ml");
  await expect(page.getByText("₹900").first()).toBeVisible();
  await expect(page.getByText("Registration is open. Apply now")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Certifications and credentials." })).toHaveCount(0);
});

test("program pages no longer offer a cart, and paid programs fall back to Talk to us", async ({ page }) => {
  for (const slug of ["sample-ai-ml", "sample-multi-cloud"]) {
    await page.goto(`/programs/${slug}`);
    await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Go to cart" })).toHaveCount(0);
    await expect(page.getByRole("banner").getByRole("link", { name: /^Cart/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Talk to us" })).toBeVisible();
  }
});

test("Talk to us opens the lead popup, Escape closes it, and it validates", async ({ page }) => {
  await page.goto("/programs/sample-ai-ml");
  const dialog = page.getByRole("dialog", { name: "Talk to us" });
  // Before hydration the link just navigates to the contact page, so retry the click until the dialog shows.
  await expect(async () => {
    if (!page.url().includes("/programs/")) await page.goBack();
    await page.getByRole("link", { name: "Talk to us" }).click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await dialog.getByRole("button", { name: "Send details" }).click();
  await expect(dialog.getByText("Enter your name.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the old cart and checkout addresses are gone", async ({ request }) => {
  for (const route of ["/cart", "/checkout", "/checkout/success"]) expect((await request.get(route)).status()).toBe(404);
});

test("signup is three steps and needs interests before it can be finished", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Asha Patil");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("a long password");
  await page.getByLabel("Re-enter password").fill("a different password");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("The two passwords do not match.")).toBeVisible();
  await page.getByLabel("Re-enter password").fill("a long password");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
  await expect(page.getByRole("link", { name: "Privacy notice" })).toHaveAttribute("href", "/privacy-policy");
  const finish = page.getByRole("button", { name: "Finish" });
  await expect(finish).toBeDisabled();
  const tags = page.locator(`label:has(input[name="interest_ids"])`);
  for (let i = 0; i < Math.min(3, await tags.count()); i++) await tags.nth(i).click();
  await expect(finish).toBeEnabled();
});

test("student pages send a signed-out visitor to the login page", async ({ page }) => {
  for (const route of ["/learn/sample-ai-ml", "/account/courses", "/account/events", "/account/certifications", "/account/purchases", "/account/profile", "/account/tickets/DT-0000000000"]) {
    await page.goto(route);
    // with Supabase configured the proxy also remembers where to come back to
    await expect(page, route).toHaveURL(/\/login(\?next=%2F.+)?$/);
  }
});

test("the reminder endpoint is closed without its secret", async ({ request }) => {
  expect((await request.get("/api/cron/reminders")).status()).toBe(401);
});

test("certifications page is an honest empty state with the issuer wording on detail pages", async ({ page }) => {
  await page.goto("/certifications");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Certifications.");
  await expect(page.getByRole("heading", { name: "No certifications are published yet." })).toBeVisible();
  expect((await page.request.get("/certifications/not-a-real-one")).status()).toBe(404);
});

test("apply as a learner asks for education and offers the program's open batches", async ({ page }) => {
  await page.goto("/apply?program=sample-ai-ml");
  await expect(page.getByLabel("Education")).toBeVisible();
  await expect(page.getByLabel("Preferred batch")).toBeVisible();
  await expect(page.getByLabel("Preferred batch").locator("option")).toContainText(["No preference", "SAMPLE-01"]);
  await page.getByLabel("Ask about a program").check();
  await expect(page.getByLabel("Education")).toHaveCount(0);
  await expect(page.getByLabel("Preferred batch")).toHaveCount(0);
});

for (const [route, event] of [["/api/applications", "applications"], ["/api/internship-applications", "internship applications"], ["/api/event-registrations", "event registrations"]] as const) {
  test.describe(`${event} endpoint`, () => {
    const body = { intent: "learner", name: "Asha Patil", email: "asha@example.com", phone: "98765 43210", college: "C", resume: "uploads/11111111-1111-4111-8111-111111111111.pdf", consent: true, internship: "x", event: "x", program: "x" };
    test("refuses cross-origin posts", async ({ request }) => {
      expect((await request.post(route, { data: body, headers: { origin: "https://evil.example" } })).status()).toBe(403);
    });
    test("rejects invalid input and garbage JSON", async ({ request }) => {
      expect((await request.post(route, { data: { ...body, email: "nope", consent: false } })).status()).toBe(400);
      expect((await request.post(route, { data: "{not json", headers: { "content-type": "application/json" } })).status()).toBe(400);
    });
    test("honeypot answers ok without saving anything", async ({ request }) => {
      expect((await (await request.post(route, { data: { ...body, website: "http://spam.example" } })).json()).ok).toBe(true);
    });
    test("says so honestly when no database is connected", async ({ request }) => {
      const res = await request.post(route, { data: body });
      expect(res.status()).toBe(503);
      expect((await res.json()).code).toBe("not_configured");
    });
  });
}

test("the resume upload link is same-origin only and honest when storage is not connected", async ({ request }) => {
  expect((await request.post("/api/internship-resume", { headers: { origin: "https://evil.example" } })).status()).toBe(403);
  const res = await request.post("/api/internship-resume");
  expect(res.status()).toBe(503);
  expect((await res.json()).code).toBe("not_configured");
});

test("internships and events show honest empty states and unknown ones are real 404s", async ({ page, request }) => {
  await page.goto("/internships");
  await expect(page.getByRole("heading", { name: "No internships are published yet." })).toBeVisible();
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "No events are published yet." })).toBeVisible();
  expect((await request.get("/internships/not-a-real-one")).status()).toBe(404);
  expect((await request.get("/events/not-a-real-one")).status()).toBe(404);
});

test("stories, projects and mentors show honest empty states", async ({ page }) => {
  for (const [route, title] of [["/stories", "No stories are published yet."], ["/projects", "No projects are published yet."], ["/mentors", "No mentors are published yet."]] as const) {
    await page.goto(route);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
});

test("every Stage 4 admin screen sends a signed-out visitor to the login page", async ({ page }) => {
  for (const route of ["/admin/homepage", "/admin/homepage/preview", "/admin/homepage/hero", "/admin/settings", "/admin/navigation", "/admin/integrations", "/admin/pages", "/admin/pages/about", "/admin/seo", "/admin/forms", "/admin/activity-logs", "/account"]) {
    await page.goto(route);
    await expect(page, route).toHaveURL(/\/login$/);
  }
});

test("with empty tables the header, footer and hero fall back to the typed content", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const hero = page.locator("main .hero");
  await expect(hero.getByRole("link", { name: "Explore programs" })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Sign up free" })).toBeVisible();
  const header = page.getByRole("banner");
  for (const label of ["Home", "Programs", "Events", "Certifications", "Mentors", "About"]) await expect(header.getByRole("link", { name: label, exact: true }).first()).toBeVisible();
  await expect(header.getByRole("link", { name: "Apply now" }).first()).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Privacy" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Terms" })).toBeVisible();
});

test("privacy and terms keep their draft notice until the team ticks reviewed", async ({ page }) => {
  for (const route of ["/privacy-policy", "/terms"]) {
    await page.goto(route);
    await expect(page.locator("main").getByRole("note")).toContainText("Draft");
  }
});

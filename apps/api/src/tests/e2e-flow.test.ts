import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { buildApp } from "../app.js";
import type { FastifyInstance } from "fastify";

describe("E2E Complete User & Admin Flow Tests", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("Full Flow: Resolve Reel -> Request Token -> Stream Download -> Verify Headers", async () => {
    // 1. Resolve Reel URL
    const resolveRes = await app.inject({
      method: "POST",
      url: "/api/v1/media/resolve",
      payload: {
        url: "https://www.instagram.com/reel/C_SampleReel123/",
      },
    });

    expect(resolveRes.statusCode).toBe(200);
    const resolveBody = JSON.parse(resolveRes.body);
    expect(resolveBody.success).toBe(true);
    expect(resolveBody.data.id).toBeDefined();
    expect(resolveBody.data.accessToken).toBeDefined();
    expect(resolveBody.data.items.length).toBe(1);

    const mediaId = resolveBody.data.id;
    const accessToken = resolveBody.data.accessToken;
    const itemId = resolveBody.data.items[0].id;

    // 2. Request Download Token
    const tokenRes = await app.inject({
      method: "POST",
      url: "/api/v1/downloads",
      payload: {
        mediaId,
        itemId,
        accessToken,
      },
    });

    expect(tokenRes.statusCode).toBe(200);
    const tokenBody = JSON.parse(tokenRes.body);
    expect(tokenBody.success).toBe(true);
    expect(tokenBody.data.downloadUrl).toContain("/api/v1/downloads/");

    const downloadUrl = tokenBody.data.downloadUrl;

    // 3. Stream File via Token
    const streamRes = await app.inject({
      method: "GET",
      url: downloadUrl,
    });

    expect(streamRes.statusCode).toBe(200);
    expect(streamRes.headers["content-type"]).toBe("video/mp4");
    expect(streamRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(streamRes.headers["content-disposition"]).toContain("attachment; filename=");
    expect(streamRes.rawPayload.length).toBeGreaterThan(0);
  });

  it("Carousel Flow: Resolve Carousel -> Create ZIP Job -> Stream ZIP Archive", async () => {
    // 1. Resolve Carousel URL
    const resolveRes = await app.inject({
      method: "POST",
      url: "/api/v1/media/resolve",
      payload: {
        url: "https://www.instagram.com/p/carousel_example_post/",
      },
    });

    expect(resolveRes.statusCode).toBe(200);
    const resolveBody = JSON.parse(resolveRes.body);
    expect(resolveBody.data.sourceType).toBe("carousel");
    expect(resolveBody.data.items.length).toBe(3);

    const mediaId = resolveBody.data.id;
    const accessToken = resolveBody.data.accessToken;

    // 2. Request ZIP archive creation
    const archiveRes = await app.inject({
      method: "POST",
      url: "/api/v1/downloads/archive",
      payload: {
        mediaId,
        accessToken,
      },
    });

    expect(archiveRes.statusCode).toBe(200);
    const archiveBody = JSON.parse(archiveRes.body);
    expect(archiveBody.data.jobId).toBeDefined();

    // 3. Stream ZIP archive
    const zipStreamRes = await app.inject({
      method: "GET",
      url: archiveBody.data.archiveUrl,
    });

    expect(zipStreamRes.statusCode).toBe(200);
    expect(zipStreamRes.headers["content-type"]).toBe("application/zip");
    expect(zipStreamRes.headers["content-disposition"]).toContain(".zip");
  });

  it("Content Report Flow: Submit DMCA Takedown Notice", async () => {
    const reportRes = await app.inject({
      method: "POST",
      url: "/api/v1/reports",
      payload: {
        url: "https://www.instagram.com/reel/C_CopyrightViolationPost/",
        category: "copyright",
        email: "owner@copyright-holder.org",
        description: "This video belongs to my production studio and is being used without permission.",
      },
    });

    expect(reportRes.statusCode).toBe(200);
    const reportBody = JSON.parse(reportRes.body);
    expect(reportBody.success).toBe(true);
    expect(reportBody.data.reportId).toBeDefined();
  });

  it("Admin Flow: Login -> Get Analytics -> View Reports -> Update Settings", async () => {
    // 1. Login with valid credentials
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      payload: {
        email: "admin@instasave.app",
        password: "AdminPassword123!",
      },
    });

    expect(loginRes.statusCode).toBe(200);
    const cookies = loginRes.cookies;
    expect(cookies.length).toBeGreaterThan(0);
    const sessionCookie = cookies.find((c) => c.name === "admin_session");
    expect(sessionCookie).toBeDefined();

    const cookieHeader = `admin_session=${sessionCookie?.value}`;

    // 2. Access Analytics with session
    const analyticsRes = await app.inject({
      method: "GET",
      url: "/api/v1/admin/analytics",
      headers: { cookie: cookieHeader },
    });
    expect(analyticsRes.statusCode).toBe(200);
    const analyticsBody = JSON.parse(analyticsRes.body);
    expect(analyticsBody.data.totalResolves).toBeGreaterThan(0);

    // 3. View Content Reports
    const reportsRes = await app.inject({
      method: "GET",
      url: "/api/v1/admin/reports",
      headers: { cookie: cookieHeader },
    });
    expect(reportsRes.statusCode).toBe(200);
    const reportsBody = JSON.parse(reportsRes.body);
    expect(reportsBody.data.length).toBeGreaterThan(0);

    // 4. Update Settings
    const updateSettingsRes = await app.inject({
      method: "PUT",
      url: "/api/v1/admin/settings",
      headers: { cookie: cookieHeader },
      payload: {
        adsEnabled: true,
        rateLimitMaxRequests: 25,
      },
    });
    expect(updateSettingsRes.statusCode).toBe(200);

    // 5. Verify Settings Updated
    const settingsRes = await app.inject({
      method: "GET",
      url: "/api/v1/admin/settings",
      headers: { cookie: cookieHeader },
    });
    const settingsBody = JSON.parse(settingsRes.body);
    expect(settingsBody.data.adsEnabled).toBe(true);
    expect(settingsBody.data.rateLimitMaxRequests).toBe(25);
  });
});

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { buildApp } from "../app.js";
import type { FastifyInstance } from "fastify";

describe("API Media Resolve Integration Tests", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should return health status ok", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/health",
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.status).toBe("ok");
  });

  it("should successfully resolve a valid Instagram Reel URL", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/media/resolve",
      payload: {
        url: "https://www.instagram.com/reel/C89abcdef12/",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.data.id).toBeDefined();
    expect(body.data.items.length).toBeGreaterThan(0);
    expect(body.data.items[0].type).toBe("video");
    expect(body.data.accessToken).toBeDefined();
  });

  it("should reject an invalid non-Instagram URL with 400", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/media/resolve",
      payload: {
        url: "https://youtube.com/watch?v=123",
      },
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("INVALID_URL");
  });
});

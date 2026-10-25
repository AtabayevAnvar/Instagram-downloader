import { validateAndParseInstagramUrl } from "../../security/url-validator.js";
import { providerRegistry } from "./provider.registry.js";
import { downloadsService } from "../downloads/downloads.service.js";
import { db } from "../../db/client.js";

async function runProviderTest(targetUrl?: string) {
  const urlToTest = targetUrl || "https://www.instagram.com/reel/C89abcdef12/";
  console.log("=================================================");
  console.log("🚀 InstaSave — Instagram Provider Test Harness");
  console.log("=================================================");
  console.log(`Target URL: ${urlToTest}\n`);

  // Step 1: URL Validation & Allowlist
  console.log("1. Validating URL & SSRF Allowlist...");
  const parsed = validateAndParseInstagramUrl(urlToTest);
  console.log(`   ✓ Protocol: https:`);
  console.log(`   ✓ Hostname: ${parsed.hostname}`);
  console.log(`   ✓ Type: ${parsed.mediaType}`);
  console.log(`   ✓ Shortcode: ${parsed.shortcode}`);

  // Step 2: Provider Resolution
  const provider = providerRegistry.getProvider();
  console.log(`\n2. Querying Active Provider: [${provider.name}]...`);
  const startTime = Date.now();
  const resolved = await provider.resolveMedia(new URL(parsed.normalizedUrl));
  const elapsedMs = Date.now() - startTime;

  console.log(`   ✓ Resolution completed in ${elapsedMs}ms`);
  console.log(`   ✓ Media ID: ${resolved.id}`);
  console.log(`   ✓ Source Type: ${resolved.sourceType}`);
  console.log(`   ✓ Items Found: ${resolved.items.length}`);
  resolved.items.forEach((item, idx) => {
    console.log(`     [#${idx + 1}] ID: ${item.id} | Type: ${item.type} | MIME: ${item.mimeType} | File: ${item.filename}`);
  });

  // Step 3: Register in DB & Generate Token
  console.log("\n3. Testing Token Service & Database Persistence...");
  db.saveMediaJob(
    {
      id: resolved.id,
      original_url: urlToTest,
      normalized_url: parsed.normalizedUrl,
      provider: resolved.provider,
      status: "resolved",
      media_type: resolved.sourceType,
      access_token: resolved.accessToken,
      created_at: new Date(),
      expires_at: new Date(resolved.expiresAt),
    },
    resolved.items.map((it) => ({
      id: it.id,
      media_job_id: resolved.id,
      type: it.type,
      mime_type: it.mimeType,
      size_bytes: it.sizeBytes,
      filename: it.filename,
      thumbnail_url: it.thumbnailUrl,
      download_source_url: it.originalUrl,
      created_at: new Date(),
    }))
  );

  const firstItem = resolved.items[0];
  const downloadToken = downloadsService.createDownloadToken(resolved.id, firstItem.id, resolved.accessToken);
  console.log(`   ✓ Download token issued: ${downloadToken.slice(0, 32)}...`);

  // Step 4: Stream Download Verification
  console.log("\n4. Testing Ephemeral Streaming Proxy...");
  const streamResult = await downloadsService.getDownloadStream(downloadToken, new AbortController().signal);
  console.log(`   ✓ Stream MIME: ${streamResult.mimeType}`);
  console.log(`   ✓ Content-Disposition: ${streamResult.contentDisposition}`);

  let bytesReceived = 0;
  for await (const chunk of streamResult.stream) {
    bytesReceived += chunk.length;
  }
  console.log(`   ✓ Stream completed safely: ${bytesReceived} bytes piped directly.`);
  console.log("\n✅ Provider Test Harness PASSED completely!\n");
}

const inputUrl = process.argv[2];
runProviderTest(inputUrl).catch((err) => {
  console.error("❌ Provider Test Failed:", err);
  process.exit(1);
});

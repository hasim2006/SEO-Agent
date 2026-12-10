import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPrivateIpAddress, normalizeUrl } from "../src/lib/seo-tools.server";

describe("SEO-Agent SSRF Protections", () => {
  it("blocks private, loopback, link-local, and IPv6-mapped internal IP ranges", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.1",
      "169.254.169.254",
      "172.16.5.4",
      "192.168.1.10",
      "0.0.0.0",
      "::1",
      "fc00::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
    ]) {
      assert.equal(isPrivateIpAddress(ip), true, `Expected ${ip} to be classified private`);
    }
    assert.equal(isPrivateIpAddress("93.184.216.34"), false);
  });

  it("rejects non-http protocols and local/internal URLs", () => {
    assert.throws(() => normalizeUrl("file:///etc/passwd"));
    assert.throws(() => normalizeUrl("http://localhost:8080/admin"));
    assert.throws(() => normalizeUrl("http://169.254.169.254/latest/meta-data/"));
    assert.throws(() => normalizeUrl("http://[::1]/"));
    assert.throws(() => normalizeUrl("http://metadata.internal/"));
    assert.equal(normalizeUrl("example.com"), "https://example.com/");
  });
});

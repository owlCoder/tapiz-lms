import { test } from "node:test";
import assert from "node:assert/strict";
import { truncateIp, describeDevice } from "../src/shared/loginContext";

// ── truncateIp ─────────────────────────────────────────────────────────────

test("truncateIp: keeps the /24 network of an IPv4 address", () => {
  assert.equal(truncateIp("192.168.1.42"), "192.168.1.0");
});

test("truncateIp: takes the client from an x-forwarded-for chain", () => {
  // The leftmost entry is the original client; the rest are proxies.
  assert.equal(truncateIp("203.0.113.9, 70.41.3.18, 150.172.238.178"), "203.0.113.0");
});

test("truncateIp: strips a port", () => {
  assert.equal(truncateIp("203.0.113.9:51234"), "203.0.113.0");
});

test("truncateIp: keeps the /48 prefix of an IPv6 address", () => {
  assert.equal(truncateIp("2001:0db8:85a3:0000:0000:8a2e:0370:7334"), "2001:0db8:85a3::");
});

test("truncateIp: unwraps a bracketed IPv6 address with a port", () => {
  assert.equal(truncateIp("[2001:db8:85a3::8a2e]:443"), "2001:db8:85a3::");
});

test("truncateIp: returns null for absent or unparseable input", () => {
  for (const input of [null, undefined, "", "   ", "not-an-ip", "999.1.1"]) {
    assert.equal(truncateIp(input), null, `expected null for ${JSON.stringify(input)}`);
  }
});

test("truncateIp: never returns the full address", () => {
  // The whole point of the function: the last octet must not survive.
  const out = truncateIp("198.51.100.77");
  assert.equal(out, "198.51.100.0");
  assert.ok(!out!.endsWith("77"));
});

// ── describeDevice ─────────────────────────────────────────────────────────

test("describeDevice: identifies browser and platform", () => {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
  assert.equal(describeDevice(ua), "Chrome na Windows");
});

test("describeDevice: prefers Edge over the Chrome token it also sends", () => {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0";
  assert.equal(describeDevice(ua), "Edge na Windows");
});

test("describeDevice: prefers Firefox on Android over the platform alone", () => {
  const ua = "Mozilla/5.0 (Android 14; Mobile; rv:127.0) Gecko/127.0 Firefox/127.0";
  assert.equal(describeDevice(ua), "Firefox na Android");
});

test("describeDevice: recognises Safari on iOS", () => {
  const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
  assert.equal(describeDevice(ua), "Safari na iOS");
});

test("describeDevice: recognises the Tapiz Android app ahead of its WebView", () => {
  assert.equal(describeDevice("TapizLMS/3.1.0 (Android 14)"), "Tapiz aplikacija");
});

test("describeDevice: omits the version so an auto-update is not a new device", () => {
  const v1 = describeDevice("Mozilla/5.0 (Windows NT 10.0) Chrome/126.0.0.0 Safari/537.36");
  const v2 = describeDevice("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0 Safari/537.36");
  assert.equal(v1, v2);
});

test("describeDevice: returns null when nothing is recognisable", () => {
  assert.equal(describeDevice(null), null);
  assert.equal(describeDevice(""), null);
  assert.equal(describeDevice("curl/8.4.0"), null);
});

test("describeDevice: never returns the raw user agent", () => {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36";
  const out = describeDevice(ua)!;
  assert.ok(out.length < 40);
  assert.ok(!out.includes("AppleWebKit"));
});

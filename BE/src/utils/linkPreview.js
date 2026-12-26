"use strict";

const dns = require("dns/promises");
const net = require("net");
const logger = require("./logger");

/**
 * Fetch a URL's HTML and pull out lightweight metadata. Guarded against SSRF:
 * https/http only, no private / loopback / link-local addresses, 6s timeout,
 * 2 MB cap, redirects followed but each hop re-checked.
 */
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 6000;

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  const lower = ip.toLowerCase();
  return (
    lower === "::1" ||
    lower === "::" ||
    lower.startsWith("fe80:") ||
    lower.startsWith("fc") ||
    lower.startsWith("fd")
  );
}

async function assertPublicHost(hostname) {
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error("blocked: private address");
    return;
  }
  if (hostname === "localhost") throw new Error("blocked: localhost");
  const records = await dns.lookup(hostname, { all: true });
  for (const r of records) {
    if (isPrivateIp(r.address)) throw new Error("blocked: resolves to a private address");
  }
}

function decode(text = "") {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function meta(html, ...names) {
  for (const name of names) {
    const rx = new RegExp(
      `<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`,
      "i"
    );
    const alt = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["']`,
      "i"
    );
    const m = html.match(rx) || html.match(alt);
    if (m) return decode(m[1]);
  }
  return "";
}

async function fetchLinkPreview(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http(s) URLs are supported");
  }
  await assertPublicHost(url.hostname);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "PersonalOS-LinkPreview/1.0", Accept: "text/html,*/*" },
    });
    const finalUrl = new URL(res.url);
    await assertPublicHost(finalUrl.hostname);

    const type = res.headers.get("content-type") || "";
    if (!type.includes("html") && !type.includes("text")) {
      return { url: res.url, title: url.hostname, siteName: url.hostname };
    }

    const reader = res.body?.getReader();
    let received = 0;
    const chunks = [];
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        chunks.push(value);
        if (received > MAX_BYTES) {
          controller.abort();
          break;
        }
      }
    }
    const html = Buffer.concat(chunks).toString("utf8");

    const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const bodyText = decode(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
    ).slice(0, 600);

    const iconHref = html.match(
      /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i
    )?.[1];
    let favicon = `${finalUrl.origin}/favicon.ico`;
    if (iconHref && !iconHref.startsWith("data:")) {
      try {
        favicon = new URL(iconHref, finalUrl).href;
      } catch {
        /* keep default */
      }
    }
    const ogImage = meta(html, "og:image");

    return {
      url: res.url,
      title: meta(html, "og:title") || decode(titleTag?.[1] || "") || finalUrl.hostname,
      description: meta(html, "og:description", "description", "twitter:description"),
      siteName: meta(html, "og:site_name") || finalUrl.hostname,
      favicon,
      image: ogImage,
      text: bodyText,
    };
  } catch (err) {
    logger.warn({ err: err.message, url: rawUrl }, "link preview failed");
    throw err.name === "AbortError" ? new Error("Link preview timed out") : err;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { fetchLinkPreview };

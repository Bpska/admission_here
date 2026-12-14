import dns from "node:dns/promises";
import net from "node:net";

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const norm = ip.toLowerCase();
  if (norm === "::" || norm === "::1") return true;
  if (norm.startsWith("fc") || norm.startsWith("fd")) return true;
  if (norm.startsWith("fe80:")) return true;
  if (norm.startsWith("::ffff:")) {
    return isPrivateIpv4(norm.slice(7));
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIpv4(ip);
  if (family === 6) return isPrivateIpv6(ip);
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are permitted.");
  }
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Local or internal hostnames are blocked.");
  }
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error("Private or loopback IP addresses are blocked.");
    }
    return url;
  }
  const records = await dns.lookup(host, { all: true }).catch(() => []);
  if (!records.length) {
    throw new Error("Could not resolve source domain name.");
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error("Resolved destination points to a private network address.");
    }
  }
  return url;
}

export async function safeFetchPublicUrl(
  rawUrl: string,
  options: { timeoutMs?: number; maxBytes?: number } = {},
): Promise<{
  ok: boolean;
  status: number;
  finalUrl: string;
  contentType: string;
  bodyText: string;
}> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const maxBytes = options.maxBytes ?? 512 * 1024;
  let current = await assertSafePublicUrl(rawUrl);

  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(current.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": "AdmissionHereEditorialVerifier/1.0 (+https://admissionshub.in)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) break;
      current = await assertSafePublicUrl(new URL(location, current).toString());
      continue;
    }

    const contentType = res.headers.get("content-type") || "";
    const reader = res.body?.getReader();
    let bodyText = "";
    if (reader && (contentType.includes("text/") || contentType.includes("html") || contentType.includes("json"))) {
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > maxBytes) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
      const merged = new Uint8Array(received > maxBytes ? maxBytes : received);
      let offset = 0;
      for (const chunk of chunks) {
        const take = Math.min(chunk.byteLength, merged.byteLength - offset);
        if (take <= 0) break;
        merged.set(chunk.subarray(0, take), offset);
        offset += take;
      }
      bodyText = new TextDecoder("utf-8", { fatal: false }).decode(merged);
    } else if (reader) {
      await reader.cancel();
    }

    return {
      ok: res.ok,
      status: res.status,
      finalUrl: current.toString(),
      contentType,
      bodyText,
    };
  }

  throw new Error("Too many redirects while checking URL.");
}

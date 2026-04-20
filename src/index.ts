/**
 * x402kapy SDK — KAPY & USDC payment configs for the x402 protocol on Base.
 *
 * Provides token constants, route config helpers, and scheme setup
 * so you can wrap any Next.js API route with x402 payments in 3 lines.
 */

// ─── Token Constants ───────────────────────────────────────────────

/** KAPY token on Base mainnet */
export const KAPY = {
  address: "0xb09220649657DC919d643060DcA998511B4cb1CA" as const,
  network: "eip155:8453" as const,
  decimals: 18,
  symbol: "KAPY",
  name: "Token Kapy",
  eip712: {
    name: "Token Kapy",
    version: "1",
  },
  /** KAPY uses Permit2 (standard ERC-20, no native EIP-3009) */
  transferMethod: "permit2" as const,
} as const;

/** USDC on Base mainnet */
export const USDC = {
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const,
  network: "eip155:8453" as const,
  decimals: 6,
  symbol: "USDC",
  name: "USD Coin",
  eip712: {
    name: "USD Coin",
    version: "2",
  },
  /** USDC supports native EIP-3009 transferWithAuthorization */
  transferMethod: "eip3009" as const,
} as const;

/** Network identifiers */
export const BASE_MAINNET = "eip155:8453" as const;
export const BASE_SEPOLIA = "eip155:84532" as const;

/** Default payTo address (Moikapy) */
export const DEFAULT_PAY_TO =
  "0xc406fFf2Ce8b5dce517d03cd3531960eb2F6110d" as const;

// ─── Price Parsing ──────────────────────────────────────────────────

/**
 * Convert a human-readable price string to on-chain atomic units.
 *
 * @param price  - Human price like "1", "0.5", "10"
 * @param token  - Token config with decimals
 * @returns Atomic string for on-chain (e.g. "1000000000000000000")
 *
 * @example
 * ```ts
 * toAtomic("1", KAPY)    // "1000000000000000000"
 * toAtomic("0.5", USDC)  // "500000"
 * ```
 */
export function toAtomic(price: string, token: { decimals: number }): string {
  const [intPart = "", fracPart = ""] = price.split(".");
  const frac = fracPart.padEnd(token.decimals, "0").slice(0, token.decimals);
  const result = `${intPart}${frac}`.replace(/^0+/, "") || "0";
  return result;
}

/**
 * Convert on-chain atomic units back to human-readable string.
 *
 * @param atomic - Atomic string from chain
 * @param token  - Token config with decimals
 * @returns Human-readable price string
 *
 * @example
 * ```ts
 * fromAtomic("1000000000000000000", KAPY)  // "1"
 * fromAtomic("500000", USDC)               // "0.5"
 * ```
 */
export function fromAtomic(atomic: string, token: { decimals: number }): string {
  const padded = atomic.padStart(token.decimals + 1, "0");
  const intPart = padded.slice(0, -token.decimals) || "0";
  const fracPart = padded.slice(-token.decimals).replace(/0+$/, "");
  return fracPart ? `${intPart}.${fracPart}` : intPart;
}

// ─── Route Config Helpers ──────────────────────────────────────────

/** Token selector — which tokens your endpoint accepts */
export type TokenChoice = "kapy" | "usdc" | "both";

export interface KapyRouteOptions {
  /** Human-readable price (e.g. "1" = 1 token). Applied to each selected token. */
  price: string;
  /** Address receiving payment. Defaults to DEFAULT_PAY_TO. */
  payTo?: `0x${string}`;
  /** Which tokens to accept. Defaults to "both". */
  tokens?: TokenChoice;
  /** Network. Defaults to BASE_MAINNET. */
  network?: string;
  /** Description of what the buyer gets. */
  description?: string;
  /** MIME type of the response. Defaults to "application/json". */
  mimeType?: string;
  /** Payment timeout in seconds. Defaults to 60. */
  timeoutSeconds?: number;
}

/**
 * Payment option matching @x402/core's PaymentOption shape.
 * Uses AssetAmount for price so the token address is explicit.
 */
export interface KapyPaymentOption {
  scheme: string;
  payTo: string;
  price: {
    asset: string;
    amount: string;
  };
  network: string;
  maxTimeoutSeconds?: number;
  extra?: Record<string, unknown>;
}

/**
 * Route config matching @x402/next's RouteConfig shape.
 */
export interface KapyRouteConfig {
  accepts: KapyPaymentOption[];
  description?: string;
  mimeType?: string;
}

/**
 * Build x402 RouteConfig for KAPY and/or USDC on Base.
 *
 * This is the core helper — it produces a config you can pass directly
 * to @x402/next's `withX402()`, so you don't have to memorize
 * token addresses, decimals, or EIP-712 metadata.
 *
 * @param opts - Route configuration options
 * @returns RouteConfig for x402 payment protection
 *
 * @example
 * ```ts
 * import { kapyRoute } from "x402kapy";
 * import { withX402 } from "@x402/next";
 *
 * export const GET = withX402(handler, kapyRoute({
 *   price: "1",         // 1 KAPY or 1 USDC
 *   tokens: "both",
 * }), server);
 * ```
 */
export function kapyRoute(opts: KapyRouteOptions): KapyRouteConfig {
  const {
    price,
    payTo = DEFAULT_PAY_TO,
    tokens = "both",
    network = BASE_MAINNET,
    description,
    mimeType = "application/json",
    timeoutSeconds = 60,
  } = opts;

  const accepts: KapyPaymentOption[] = [];

  if (tokens === "kapy" || tokens === "both") {
    accepts.push({
      scheme: "exact",
      payTo,
      price: {
        asset: KAPY.address,
        amount: toAtomic(price, KAPY),
      },
      network,
      maxTimeoutSeconds: timeoutSeconds,
      extra: {
        name: KAPY.eip712.name,
        version: KAPY.eip712.version,
      },
    });
  }

  if (tokens === "usdc" || tokens === "both") {
    accepts.push({
      scheme: "exact",
      payTo,
      price: {
        asset: USDC.address,
        amount: toAtomic(price, USDC),
      },
      network,
      maxTimeoutSeconds: timeoutSeconds,
      extra: {
        name: USDC.eip712.name,
        version: USDC.eip712.version,
      },
    });
  }

  return {
    accepts,
    description,
    mimeType,
  };
}

// ─── Bazaar Discovery Format ───────────────────────────────────────

interface BazaarAcceptsEntry {
  scheme: string;
  maxAmountRequired: string;
  maxTimeoutSeconds: number;
  asset: `0x${string}`;
  network: string;
  payTo: `0x${string}`;
  description: string;
  mimeType: string;
  extra: {
    name: string;
    version: string;
  };
}

/**
 * Build x402 Bazaar-compatible accepts array for KAPY and/or USDC on Base.
 *
 * This outputs the discovery/Bazaar format with `maxAmountRequired` and `asset`
 * fields. Use `kapyRoute()` for @x402/next's withX402, and this for discovery endpoints.
 *
 * @param opts - Route configuration options
 * @returns Array of Bazaar-format accepts entries
 */
export function kapyAccepts(opts: KapyRouteOptions): BazaarAcceptsEntry[] {
  const {
    price,
    payTo = DEFAULT_PAY_TO,
    tokens = "both",
    network = BASE_MAINNET,
    description = "",
    mimeType = "application/json",
    timeoutSeconds = 60,
  } = opts;

  const result: BazaarAcceptsEntry[] = [];

  if (tokens === "kapy" || tokens === "both") {
    result.push({
      scheme: "exact",
      maxAmountRequired: toAtomic(price, KAPY),
      maxTimeoutSeconds: timeoutSeconds,
      asset: KAPY.address,
      network,
      payTo,
      description,
      mimeType,
      extra: {
        name: KAPY.eip712.name,
        version: KAPY.eip712.version,
      },
    });
  }

  if (tokens === "usdc" || tokens === "both") {
    result.push({
      scheme: "exact",
      maxAmountRequired: toAtomic(price, USDC),
      maxTimeoutSeconds: timeoutSeconds,
      asset: USDC.address,
      network,
      payTo,
      description,
      mimeType,
      extra: {
        name: USDC.eip712.name,
        version: USDC.eip712.version,
      },
    });
  }

  return result;
}

// ─── Scheme Setup (requires @x402/evm peer dep) ────────────────────

import type { ExactEvmScheme } from "@x402/evm";

type EvmSchemeLike = InstanceType<typeof ExactEvmScheme>;

/**
 * Create the scheme registrations needed for x402 on Base.
 *
 * Pass your ExactEvmScheme instance — this returns the network
 * registration so you can spread it into x402ResourceServer.register().
 *
 * @example
 * ```ts
 * import { kapySchemes } from "x402kapy";
 * import { x402ResourceServer, FacilitatorClient } from "@x402/core";
 * import { ExactEvmScheme } from "@x402/evm";
 *
 * const facilitator = new FacilitatorClient({ url: "https://facilitator.x402.org" });
 * const server = new x402ResourceServer(facilitator)
 *   .register(...kapySchemes(new ExactEvmScheme()));
 * ```
 */
export function kapySchemes(evmScheme: EvmSchemeLike): {
  network: string;
  server: EvmSchemeLike;
}[] {
  return [
    { network: BASE_MAINNET, server: evmScheme },
  ];
}

// ─── Categories ─────────────────────────────────────────────────────

/** Service categories available on x402kapy */
export const CATEGORIES = [
  "api",
  "ai",
  "data",
  "storage",
  "compute",
  "mcp",
  "infrastructure",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

// ─── Discover Client ───────────────────────────────────────────────

export interface DiscoverItem {
  resource: string;
  type: string;
  x402Version: number;
  lastUpdated: string;
  metadata: {
    id: number;
    name: string;
    category: string | null;
    author: string | null;
    homepage: string | null;
    tags: string[] | null;
  };
  accepts: BazaarAcceptsEntry[];
}

export interface DiscoverResponse {
  items: DiscoverItem[];
}

/**
 * Fetch the x402kapy Bazaar-compatible discovery endpoint.
 *
 * @param baseUrl - x402kapy instance URL. Defaults to https://x402kapy.moikapy.workers.dev
 * @returns Discovered service listings
 *
 * @example
 * ```ts
 * import { discover } from "x402kapy";
 *
 * const { items } = await discover();
 * for (const service of items) {
 *   console.log(service.metadata.name, service.resource);
 * }
 * ```
 */
export async function discover(
  baseUrl = "https://x402kapy.moikapy.workers.dev"
): Promise<DiscoverResponse> {
  const res = await fetch(`${baseUrl}/api/x402/discover`);
  if (!res.ok) {
    throw new Error(`x402kapy discover failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<DiscoverResponse>;
}
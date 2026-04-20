import { describe, it, expect } from "vitest";
import {
  KAPY,
  USDC,
  BASE_MAINNET,
  BASE_SEPOLIA,
  DEFAULT_PAY_TO,
  toAtomic,
  fromAtomic,
  kapyRoute,
  kapyAccepts,
  CATEGORIES,
} from "./index";

describe("token constants", () => {
  it("KAPY has correct address and decimals", () => {
    expect(KAPY.address).toBe("0xb09220649657DC919d643060DcA998511B4cb1CA");
    expect(KAPY.decimals).toBe(18);
    expect(KAPY.symbol).toBe("KAPY");
    expect(KAPY.transferMethod).toBe("permit2");
  });

  it("USDC has correct address and decimals", () => {
    expect(USDC.address).toBe("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
    expect(USDC.decimals).toBe(6);
    expect(USDC.symbol).toBe("USDC");
    expect(USDC.transferMethod).toBe("eip3009");
  });

  it("network constants are correct", () => {
    expect(BASE_MAINNET).toBe("eip155:8453");
    expect(BASE_SEPOLIA).toBe("eip155:84532");
  });
});

describe("toAtomic", () => {
  it("converts whole numbers", () => {
    expect(toAtomic("1", KAPY)).toBe("1000000000000000000");
    expect(toAtomic("1", USDC)).toBe("1000000");
  });

  it("converts fractional numbers", () => {
    expect(toAtomic("0.5", KAPY)).toBe("500000000000000000");
    expect(toAtomic("0.5", USDC)).toBe("500000");
    expect(toAtomic("0.01", USDC)).toBe("10000");
  });

  it("handles zero", () => {
    expect(toAtomic("0", KAPY)).toBe("0");
  });

  it("handles small fractions", () => {
    expect(toAtomic("0.000001", KAPY)).toBe("1000000000000");
  });
});

describe("fromAtomic", () => {
  it("converts back to whole numbers", () => {
    expect(fromAtomic("1000000000000000000", KAPY)).toBe("1");
    expect(fromAtomic("1000000", USDC)).toBe("1");
  });

  it("converts back to fractions", () => {
    expect(fromAtomic("500000000000000000", KAPY)).toBe("0.5");
    expect(fromAtomic("500000", USDC)).toBe("0.5");
  });

  it("round-trips with toAtomic", () => {
    expect(fromAtomic(toAtomic("1", KAPY), KAPY)).toBe("1");
    expect(fromAtomic(toAtomic("0.5", USDC), USDC)).toBe("0.5");
    expect(fromAtomic(toAtomic("10", KAPY), KAPY)).toBe("10");
  });
});

describe("kapyRoute", () => {
  it("returns both tokens by default", () => {
    const result = kapyRoute({ price: "1" });
    expect(result.accepts).toHaveLength(2);
    expect(result.accepts[0].price.asset).toBe(KAPY.address);
    expect(result.accepts[1].price.asset).toBe(USDC.address);
  });

  it("returns only KAPY when tokens=kapy", () => {
    const result = kapyRoute({ price: "1", tokens: "kapy" });
    expect(result.accepts).toHaveLength(1);
    expect(result.accepts[0].price.asset).toBe(KAPY.address);
    expect(result.accepts[0].price.amount).toBe("1000000000000000000");
  });

  it("returns only USDC when tokens=usdc", () => {
    const result = kapyRoute({ price: "1", tokens: "usdc" });
    expect(result.accepts).toHaveLength(1);
    expect(result.accepts[0].price.asset).toBe(USDC.address);
    expect(result.accepts[0].price.amount).toBe("1000000");
  });

  it("uses default payTo when not specified", () => {
    const result = kapyRoute({ price: "1" });
    expect(result.accepts[0].payTo).toBe(DEFAULT_PAY_TO);
    expect(result.accepts[1].payTo).toBe(DEFAULT_PAY_TO);
  });

  it("uses custom payTo when specified", () => {
    const customPayTo = "0x1234567890123456789012345678901234567890" as `0x${string}`;
    const result = kapyRoute({ price: "1", payTo: customPayTo });
    expect(result.accepts[0].payTo).toBe(customPayTo);
  });

  it("includes EIP-712 metadata in extra", () => {
    const result = kapyRoute({ price: "1" });
    expect(result.accepts[0].extra!.name).toBe(KAPY.eip712.name);
    expect(result.accepts[1].extra!.name).toBe(USDC.eip712.name);
  });

  it("respects custom description and mimeType", () => {
    const result = kapyRoute({
      price: "5",
      description: "Premium API access",
      mimeType: "text/plain",
    });
    expect(result.description).toBe("Premium API access");
    expect(result.mimeType).toBe("text/plain");
  });

  it("uses custom timeout", () => {
    const result = kapyRoute({ price: "1", timeoutSeconds: 120 });
    expect(result.accepts[0].maxTimeoutSeconds).toBe(120);
  });

  it("uses AssetAmount price format", () => {
    const result = kapyRoute({ price: "1", tokens: "kapy" });
    const opt = result.accepts[0];
    expect(opt.price).toEqual({
      asset: KAPY.address,
      amount: "1000000000000000000",
    });
  });
});

describe("kapyAccepts", () => {
  it("returns Bazaar-format accepts with maxAmountRequired", () => {
    const result = kapyAccepts({ price: "1", tokens: "kapy" });
    expect(result).toHaveLength(1);
    expect(result[0].maxAmountRequired).toBe("1000000000000000000");
    expect(result[0].asset).toBe(KAPY.address);
  });

  it("returns both tokens by default", () => {
    const result = kapyAccepts({ price: "1" });
    expect(result).toHaveLength(2);
  });
});

describe("CATEGORIES", () => {
  it("contains expected categories", () => {
    expect(CATEGORIES).toContain("ai");
    expect(CATEGORIES).toContain("api");
    expect(CATEGORIES).toContain("mcp");
  });
});
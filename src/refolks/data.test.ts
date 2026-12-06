import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "./data";

describe("product feedback catalogue", () => {
  it("uses the PDF prices and keeps the unpriced gift keychain Coming soon", () => {
    const prices = Object.fromEntries(
      products.map((product) => [product.id, product.price]),
    );
    expect(prices).toEqual({
      "the-herald": 3_290_000,
      "the-curator": 3_490_000,
      "the-vanguard": 3_590_000,
      "the-navigator": 3_390_000,
      "the-resilient": 3_490_000,
      "the-weaver": 3_090_000,
      "the-sower": 2_890_000,
      "the-trailblazer": 1_090_000,
      "the-guardian": 1_290_000,
      "the-pathfinder": 890_000,
      "the-envoy": 790_000,
      "the-storyteller": null,
    });

    const secondaryProducts = products.slice(5);
    expect(secondaryProducts).toHaveLength(7);
    const unpricedProducts = secondaryProducts.filter(
      (product) => product.price === null,
    );
    expect(unpricedProducts.map((product) => product.id)).toEqual([
      "the-storyteller",
    ]);
    expect(secondaryProducts.every((product) => product.stock === 0)).toBe(
      true,
    );
  });

  it("points every product gallery at a supplied image file", () => {
    expect(products).toHaveLength(12);
    const galleryCounts = Object.fromEntries(
      products.slice(0, 5).map((product) => [product.id, product.images.length]),
    );
    expect(galleryCounts).toEqual({
      "the-herald": 2,
      "the-curator": 5,
      "the-vanguard": 6,
      "the-navigator": 4,
      "the-resilient": 6,
    });

    for (const product of products) {
      expect(product.images.length, product.id).toBeGreaterThan(0);
      for (const image of product.images) {
        expect(existsSync(resolve(process.cwd(), "public", image.slice(1)))).toBe(
          true,
        );
      }
    }
  });
});

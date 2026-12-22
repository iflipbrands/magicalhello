/**
 * Magical Hello branding for hosted Stripe Checkout.
 * The logo is uploaded to Stripe because Checkout needs a file or a public image URL.
 * Product pictures use Stripe file links so they still show while the site is local.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type Stripe from "stripe";
import type { SantaLook } from "@/lib/types";

const cachePath = path.join(process.cwd(), "data", "stripe-branding.json");

type BrandCache = {
  logoFileId?: string;
  classicImageUrl?: string;
  blackImageUrl?: string;
};

const assets = {
  logo: { file: "public/images/checkout-logo.png", name: "checkout-logo.png", type: "image/png", purpose: "business_logo" as const },
  classic: { file: "public/images/santa.jpg", name: "santa.jpg", type: "image/jpeg", purpose: "business_logo" as const },
  black: { file: "public/images/santa-black-v7.jpg", name: "santa-black.jpg", type: "image/jpeg", purpose: "business_logo" as const },
};

let pending: Promise<BrandCache> | null = null;

async function readCache(): Promise<BrandCache> {
  try {
    return JSON.parse(await readFile(cachePath, "utf8")) as BrandCache;
  } catch {
    return {};
  }
}

async function writeCache(cache: BrandCache) {
  await mkdir(path.dirname(cachePath), { recursive: true });
  await writeFile(cachePath, JSON.stringify(cache, null, 2));
}

async function uploadAsset(stripe: Stripe, asset: (typeof assets)[keyof typeof assets]) {
  const bytes = await readFile(path.join(process.cwd(), asset.file));
  return stripe.files.create({
    purpose: asset.purpose,
    file: { data: bytes, name: asset.name, type: asset.type },
  });
}

async function publicFileUrl(stripe: Stripe, asset: (typeof assets)[keyof typeof assets]) {
  const uploaded = await uploadAsset(stripe, asset);
  const link = await stripe.fileLinks.create({ file: uploaded.id });
  if (!link.url) throw new Error("Stripe did not return a public image link.");
  return link.url;
}

async function loadBrandAssets(stripe: Stripe): Promise<BrandCache> {
  const cache = await readCache();
  const next: BrandCache = {
    logoFileId: cache.logoFileId,
    classicImageUrl: cache.classicImageUrl,
    blackImageUrl: cache.blackImageUrl,
  };
  if (!next.logoFileId) next.logoFileId = (await uploadAsset(stripe, assets.logo)).id;
  if (!next.classicImageUrl) next.classicImageUrl = await publicFileUrl(stripe, assets.classic);
  if (!next.blackImageUrl) next.blackImageUrl = await publicFileUrl(stripe, assets.black);
  if (
    next.logoFileId !== cache.logoFileId ||
    next.classicImageUrl !== cache.classicImageUrl ||
    next.blackImageUrl !== cache.blackImageUrl
  ) {
    await writeCache(next);
  }
  return next;
}

export async function stripeCheckoutBrand(stripe: Stripe, santa: SantaLook) {
  pending ??= loadBrandAssets(stripe).finally(() => {
    pending = null;
  });
  const cache = await pending.catch(() => null);
  const image = santa === "black" ? cache?.blackImageUrl : cache?.classicImageUrl;
  return {
    logoFileId: cache?.logoFileId ?? null,
    imageUrl: image ?? null,
  };
}

export const checkoutBranding = {
  display_name: "Magical Hello",
  background_color: "#fbf6ee",
  button_color: "#9e1b2e",
  border_style: "pill" as const,
  font_family: "nunito" as const,
};

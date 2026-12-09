// Subscriptions through the App Store and Google Play (via RevenueCat).
import { Platform } from "react-native";
import Purchases, { type CustomerInfo, type PurchasesPackage } from "react-native-purchases";
import { REVENUECAT } from "./config";
import { tt } from "../i18n";

export type Plan = { id: string; title: string; price: string; period: string; trial?: string; pkg: PurchasesPackage };

const key = Platform.OS === "ios" ? REVENUECAT.ios : REVENUECAT.android;
export const PURCHASES_READY = !!key;
let configured = false;

function ensure() {
  if (!PURCHASES_READY || configured) return PURCHASES_READY;
  Purchases.configure({ apiKey: key });
  configured = true;
  return true;
}

const isPro = (c: CustomerInfo) => !!c.entitlements.active[REVENUECAT.entitlement];

export async function proStatus(): Promise<boolean> {
  if (!ensure()) return false;
  try {
    return isPro(await Purchases.getCustomerInfo());
  } catch {
    return false;
  }
}

export function onProChange(cb: (pro: boolean) => void): () => void {
  if (!ensure()) return () => {};
  const l = (c: CustomerInfo) => cb(isPro(c));
  Purchases.addCustomerInfoUpdateListener(l);
  return () => Purchases.removeCustomerInfoUpdateListener(l);
}

const PERIOD: Record<string, string> = { MONTHLY: tt("شهريا"), ANNUAL: tt("سنويا"), WEEKLY: tt("أسبوعيا") };

export async function plans(): Promise<Plan[]> {
  if (!ensure()) return [];
  const o = await Purchases.getOfferings();
  return (o.current?.availablePackages ?? []).map((p) => ({
    id: p.identifier,
    title: p.packageType === "ANNUAL" ? tt("سنوي") : p.packageType === "MONTHLY" ? tt("شهري") : p.product.title,
    price: p.product.priceString,
    period: PERIOD[p.packageType] ?? "",
    trial: p.product.introPrice?.price === 0 ? tt("{0} أيام مجانا", p.product.introPrice.periodNumberOfUnits) : undefined,
    pkg: p,
  }));
}

export async function buy(plan: Plan): Promise<boolean> {
  if (!ensure()) return false;
  try {
    const r = await Purchases.purchasePackage(plan.pkg);
    return isPro(r.customerInfo);
  } catch {
    return false; // cancelled or failed
  }
}

export async function restore(): Promise<boolean> {
  if (!ensure()) return false;
  try {
    return isPro(await Purchases.restorePurchases());
  } catch {
    return false;
  }
}

/** Ties the subscription to the optional account, so it follows the angler across phones. */
export async function identify(userId: string | null): Promise<void> {
  if (!ensure()) return;
  try {
    if (userId) await Purchases.logIn(userId);
    else await Purchases.logOut();
  } catch {
    /* stays anonymous */
  }
}

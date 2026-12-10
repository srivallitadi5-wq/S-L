import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  CATALOG_PRODUCTS,
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  PROMO_RULES,
  STANDARD_SHIPPING_FEE,
  TAX_RATE,
  type CheckoutItemInput,
  type OrderRecord,
  type OrderStatus,
  type OwnerProfile,
  type PublicStorefrontInfo,
  type ShippingAddressInput,
} from './src/data/catalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store-db.json');

// Session signing key: read from env or fall back to an in-memory random 32-byte key
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface CredentialHash {
  salt: string;
  hash: string;
}

interface StoreDatabase {
  ownerProfile: OwnerProfile;
  ownerCredentialHash: CredentialHash | null;
  orders: OrderRecord[];
}

const DEFAULT_OWNER_EMAIL = 'srivallitadi5@gmail.com';

function createDefaultDb(): StoreDatabase {
  return {
    ownerProfile: {
      ownerName: '',
      businessName: 'Sorel & Loom Atelier',
      ownerEmail: DEFAULT_OWNER_EMAIL,
      supportPhone: '',
      studioAddress: '',
      upiId: '',
      taxId: '',
      publicContactEnabled: true,
      updatedAt: new Date().toISOString(),
    },
    ownerCredentialHash: null,
    orders: [],
  };
}

function loadStoreDb(): StoreDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = createDefaultDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    const defaults = createDefaultDb();
    return {
      ownerProfile: {
        ...defaults.ownerProfile,
        ...(parsed.ownerProfile || {}),
        ownerEmail: parsed.ownerProfile?.ownerEmail || DEFAULT_OWNER_EMAIL,
      },
      ownerCredentialHash: parsed.ownerCredentialHash ?? null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch (err) {
    console.error('Failed to load store database, using fresh state:', err);
    return createDefaultDb();
  }
}

function saveStoreDb(db: StoreDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

let storeDb = loadStoreDb();

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function luhnCheck(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function isValidExpiry(expiry: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || year > currentYear + 15) return false;
  if (year === currentYear && month < currentMonth) return false;
  return true;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function hashPasscode(passcode: string): CredentialHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyScryptPasscode(passcode: string, stored: CredentialHash): boolean {
  const derived = crypto.scryptSync(passcode, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function getConfiguredEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function issueOwnerToken(ownerEmail: string): string {
  const payloadObj = {
    role: 'owner',
    email: ownerEmail,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyOwnerToken(token)) {
    res.status(401).json({ error: 'Owner session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

function buildPublicStorefrontInfo(profile: OwnerProfile): PublicStorefrontInfo {
  const show = profile.publicContactEnabled;
  return {
    ownerName: show ? profile.ownerName : '',
    businessName: profile.businessName || 'Sorel & Loom Atelier',
    ownerEmail: show ? profile.ownerEmail : '',
    supportPhone: show ? profile.supportPhone : '',
    studioAddress: show ? profile.studioAddress : '',
    upiId: profile.upiId,
    upiConfigured: Boolean(profile.upiId),
    taxId: show ? profile.taxId : '',
    publicContactEnabled: profile.publicContactEnabled,
  };
}

function validateShipping(
  raw: unknown,
): { ok: true; data: ShippingAddressInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Shipping details are required.' };
  }
  const input = raw as Record<string, unknown>;
  const fullName = sanitizeText(input.fullName, 80);
  const email = sanitizeText(input.email, 120).toLowerCase();
  const phone = sanitizeText(input.phone, 30);
  const addressLine1 = sanitizeText(input.addressLine1, 140);
  const addressLine2 = sanitizeText(input.addressLine2, 100);
  const city = sanitizeText(input.city, 80);
  const state = sanitizeText(input.state, 60);
  const postalCode = sanitizeText(input.postalCode, 20);
  const country = sanitizeText(input.country, 60);

  if (fullName.length < 2) return { ok: false, error: 'Please enter the recipient full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address for order confirmation.' };
  }
  if (!/^[+\d()\s-]{7,25}$/.test(phone)) {
    return { ok: false, error: 'Please enter a valid contact phone number.' };
  }
  if (addressLine1.length < 5) {
    return { ok: false, error: 'Please enter a complete street address.' };
  }
  if (city.length < 2) return { ok: false, error: 'Please enter your city.' };
  if (state.length < 2) return { ok: false, error: 'Please enter your state or region.' };
  if (!/^[a-zA-Z0-9\s-]{3,14}$/.test(postalCode)) {
    return { ok: false, error: 'Please enter a valid postal or ZIP code.' };
  }
  if (country.length < 2) return { ok: false, error: 'Please select a destination country.' };

  return {
    ok: true,
    data: {
      fullName,
      email,
      phone,
      addressLine1,
      addressLine2: addressLine2 || undefined,
      city,
      state,
      postalCode,
      country,
    },
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ products: CATALOG_PRODUCTS, promos: PROMO_RULES });
  });

  app.get('/api/store-info', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ storeInfo: buildPublicStorefrontInfo(storeDb.ownerProfile) });
  });

  // Owner authentication status (never reveals secrets)
  app.get('/api/owner/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const envPasscode = getConfiguredEnvPasscode();
    const envConfigured = envPasscode.length > 0;
    const needsClaim = !envConfigured && storeDb.ownerCredentialHash === null;
    res.json({
      needsClaim,
      envConfigured,
      ownerEmail: storeDb.ownerProfile.ownerEmail,
      businessName: storeDb.ownerProfile.businessName,
    });
  });

  // One-time first-run owner claim when ADMIN_PASSCODE is unset
  app.post('/api/owner/claim', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (getConfiguredEnvPasscode().length > 0) {
      res.status(409).json({
        error: 'Owner passcode is managed by environment secrets. Use Sign In instead.',
      });
      return;
    }
    if (storeDb.ownerCredentialHash !== null) {
      res.status(409).json({
        error: 'Store ownership has already been claimed. Please sign in with your passcode.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const passcode = sanitizeText(body?.passcode, 128);
    const ownerName = sanitizeText(body?.ownerName, 80);
    const upiId = sanitizeText(body?.upiId, 96);

    if (passcode.length < 8) {
      res.status(400).json({ error: 'Please choose an owner passcode of at least 8 characters.' });
      return;
    }
    if (upiId && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId)) {
      res.status(400).json({
        error: 'Please enter a valid UPI ID format (e.g. yourname@okicici) or leave it blank for now.',
      });
      return;
    }

    storeDb.ownerCredentialHash = hashPasscode(passcode);
    if (ownerName.length >= 2) {
      storeDb.ownerProfile.ownerName = ownerName;
    }
    if (upiId) {
      storeDb.ownerProfile.upiId = upiId;
    }
    storeDb.ownerProfile.updatedAt = new Date().toISOString();
    saveStoreDb(storeDb);

    const token = issueOwnerToken(storeDb.ownerProfile.ownerEmail);
    res.status(201).json({
      token,
      ownerProfile: storeDb.ownerProfile,
      storeInfo: buildPublicStorefrontInfo(storeDb.ownerProfile),
    });
  });

  app.post('/api/owner/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body as Record<string, unknown> | undefined;
    const passcode = sanitizeText(body?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Please enter your owner passcode.' });
      return;
    }

    const envPasscode = getConfiguredEnvPasscode();
    let valid = false;

    if (envPasscode.length > 0) {
      valid = verifyEnvPasscode(passcode, envPasscode);
    } else if (storeDb.ownerCredentialHash) {
      valid = verifyScryptPasscode(passcode, storeDb.ownerCredentialHash);
    } else {
      res.status(400).json({ error: 'Store ownership has not been claimed yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect owner passcode.' });
      return;
    }

    const token = issueOwnerToken(storeDb.ownerProfile.ownerEmail);
    res.json({ token });
  });

  // Protected Owner Overview (Purchase records + Ownership profile + Revenue totals)
  app.get('/api/owner/overview', requireOwnerAuth, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orders = storeDb.orders;
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = roundCurrency(activeOrders.reduce((sum, o) => sum + o.total, 0));
    const unitsSold = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    );
    const byMethod = {
      card: roundCurrency(
        activeOrders
          .filter((o) => o.paymentMethod === 'card')
          .reduce((sum, o) => sum + o.total, 0),
      ),
      upi: roundCurrency(
        activeOrders
          .filter((o) => o.paymentMethod === 'upi')
          .reduce((sum, o) => sum + o.total, 0),
      ),
      cod: roundCurrency(
        activeOrders
          .filter((o) => o.paymentMethod === 'cod')
          .reduce((sum, o) => sum + o.total, 0),
      ),
    };

    res.json({
      ownerProfile: storeDb.ownerProfile,
      orders,
      metrics: {
        totalRevenue,
        orderCount: orders.length,
        activeOrderCount: activeOrders.length,
        unitsSold,
        byMethod,
      },
    });
  });

  app.put('/api/owner/profile', requireOwnerAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid profile update payload.' });
      return;
    }

    const ownerName = sanitizeText(body.ownerName, 80);
    const businessName = sanitizeText(body.businessName, 100);
    const ownerEmail = sanitizeText(body.ownerEmail, 120).toLowerCase();
    const supportPhone = sanitizeText(body.supportPhone, 30);
    const studioAddress = sanitizeText(body.studioAddress, 200);
    const upiId = sanitizeText(body.upiId, 96);
    const taxId = sanitizeText(body.taxId, 40);
    const publicContactEnabled = Boolean(body.publicContactEnabled);

    if (businessName.length < 2) {
      res.status(400).json({ error: 'Business name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      res.status(400).json({ error: 'Please provide a valid owner email address.' });
      return;
    }
    if (supportPhone && !/^[+\d()\s-]{7,25}$/.test(supportPhone)) {
      res.status(400).json({ error: 'Please provide a valid support phone number.' });
      return;
    }
    if (upiId && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId)) {
      res.status(400).json({
        error: 'UPI ID must follow a valid VPA handle format (e.g. storename@okhdfcbank).',
      });
      return;
    }

    storeDb.ownerProfile = {
      ownerName,
      businessName,
      ownerEmail,
      supportPhone,
      studioAddress,
      upiId,
      taxId,
      publicContactEnabled,
      updatedAt: new Date().toISOString(),
    };
    saveStoreDb(storeDb);

    res.json({
      ownerProfile: storeDb.ownerProfile,
      storeInfo: buildPublicStorefrontInfo(storeDb.ownerProfile),
    });
  });

  app.patch('/api/owner/orders/:orderNumber/status', requireOwnerAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orderNumber = sanitizeText(req.params.orderNumber, 32).toUpperCase();
    const allowedStatuses: OrderStatus[] = [
      'Confirmed — Preparing Shipment',
      'Dispatched — In Transit',
      'Delivered',
      'Cancelled',
    ];
    const nextStatus = sanitizeText(req.body?.status, 64) as OrderStatus;
    if (!allowedStatuses.includes(nextStatus)) {
      res.status(400).json({ error: 'Unsupported order status value.' });
      return;
    }
    const order = storeDb.orders.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    order.status = nextStatus;
    saveStoreDb(storeDb);
    res.json({ order });
  });

  app.get('/api/orders/:orderNumber', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orderNumber = sanitizeText(req.params.orderNumber, 32).toUpperCase();
    if (!/^SL-2026-[A-Z0-9]{6}$/.test(orderNumber)) {
      res.status(400).json({ error: 'Invalid order reference format.' });
      return;
    }
    const order = storeDb.orders.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order reference not found.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/checkout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Malformed checkout request.' });
      return;
    }

    const rawItems = body.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Your shopping bag is empty or exceeds single-order limits.' });
      return;
    }

    const catalogMap = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
    const verifiedItems: OrderRecord['items'] = [];
    let subtotal = 0;

    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') {
        res.status(400).json({ error: 'Invalid item entry in bag.' });
        return;
      }
      const item = rawItem as Partial<CheckoutItemInput>;
      const productId = sanitizeText(item.productId, 40);
      const variant = sanitizeText(item.variant, 60);
      const quantity = Number(item.quantity);

      const product = catalogMap.get(productId);
      if (!product) {
        res.status(400).json({ error: `Product "${productId}" is no longer available.` });
        return;
      }
      if (!product.variants.includes(variant)) {
        res.status(400).json({ error: `Selected option "${variant}" is unavailable for ${product.name}.` });
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        res.status(400).json({ error: `Quantity for ${product.name} must be between 1 and 10.` });
        return;
      }

      const lineTotal = roundCurrency(product.price * quantity);
      subtotal = roundCurrency(subtotal + lineTotal);
      verifiedItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        category: product.category,
        variant,
        quantity,
        unitPrice: product.price,
        lineTotal,
        imageUrl: product.imageUrl,
        atelierPlate: product.atelierPlate,
      });
    }

    const shippingValidation = validateShipping(body.shippingAddress);
    if (!shippingValidation.ok) {
      res.status(400).json({ error: shippingValidation.error });
      return;
    }

    const deliveryMethod = body.deliveryMethod === 'express' ? 'express' : 'standard';
    const paymentMethod =
      body.paymentMethod === 'cod'
        ? 'cod'
        : body.paymentMethod === 'upi'
          ? 'upi'
          : 'card';

    const requestedPromo = sanitizeText(body.promoCode, 24).toUpperCase();
    let appliedPromoCode: string | undefined;
    let discount = 0;
    if (requestedPromo) {
      const rule = PROMO_RULES.find((r) => r.code === requestedPromo);
      if (!rule) {
        res.status(400).json({ error: `Promo code "${requestedPromo}" is not recognized.` });
        return;
      }
      if (subtotal < rule.minSubtotal) {
        res.status(400).json({
          error: `Promo code ${rule.code} requires a minimum subtotal of $${rule.minSubtotal}.`,
        });
        return;
      }
      appliedPromoCode = rule.code;
      discount = roundCurrency(subtotal * rule.discountRate);
    }

    const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discount));
    const shippingFee =
      deliveryMethod === 'express'
        ? EXPRESS_SHIPPING_FEE
        : discountedSubtotal >= FREE_SHIPPING_THRESHOLD
          ? 0
          : STANDARD_SHIPPING_FEE;

    const tax = roundCurrency(discountedSubtotal * TAX_RATE);
    const total = roundCurrency(discountedSubtotal + shippingFee + tax);

    let paymentSummary = '';
    let paymentNote = '';

    if (paymentMethod === 'cod') {
      if (total > 1500) {
        res.status(400).json({
          error: 'Cash on Delivery is limited to orders up to $1,500. Please pay by card or UPI.',
        });
        return;
      }
      paymentSummary = 'Cash on Delivery (Verified Courier)';
      paymentNote = `Collect $${total.toFixed(2)} upon courier delivery.`;
    } else if (paymentMethod === 'upi') {
      const merchantUpi = storeDb.ownerProfile.upiId;
      if (!merchantUpi) {
        res.status(400).json({
          error: 'Store UPI ID is not configured yet. Please add a UPI ID in the Owner Portal or choose Card / COD.',
        });
        return;
      }
      const payment = body.paymentDetails as Record<string, unknown> | undefined;
      const utr = sanitizeText(payment?.utr, 32).toUpperCase();
      if (!/^[A-Z0-9]{8,24}$/.test(utr)) {
        res.status(400).json({
          error: 'Please enter a valid 8–24 character UPI Transaction Reference / UTR number after paying via your UPI app.',
        });
        return;
      }
      paymentSummary = `UPI (${merchantUpi}) · UTR ${utr}`;
      paymentNote = `Pending owner UTR verification (${utr}) in merchant UPI app.`;
    } else {
      const payment = body.paymentDetails as Record<string, unknown> | undefined;
      if (!payment || typeof payment !== 'object') {
        res.status(400).json({ error: 'Payment card details are required.' });
        return;
      }
      const cardholder = sanitizeText(payment.cardholder, 80);
      const rawCardNumber = sanitizeText(payment.cardNumber, 32).replace(/[\s-]/g, '');
      const expiry = sanitizeText(payment.expiry, 10);
      const cvc = sanitizeText(payment.cvc, 6);

      if (cardholder.length < 2) {
        res.status(400).json({ error: 'Please enter the cardholder name.' });
        return;
      }
      if (!luhnCheck(rawCardNumber)) {
        res.status(400).json({ error: 'Please enter a valid payment card number.' });
        return;
      }
      if (!isValidExpiry(expiry)) {
        res.status(400).json({ error: 'Card expiration date must be a valid future MM/YY.' });
        return;
      }
      if (!/^\d{3,4}$/.test(cvc)) {
        res.status(400).json({ error: 'Please enter a valid 3 or 4 digit security code.' });
        return;
      }

      const brand = detectCardBrand(rawCardNumber);
      const last4 = rawCardNumber.slice(-4);
      paymentSummary = `${brand} ending in ${last4}`;
      paymentNote = 'Order recorded (connect a live gateway such as Stripe or Razorpay to settle funds to your bank).';
    }

    const token = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderNumber = `SL-2026-${token}`;
    const order: OrderRecord = {
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'Confirmed — Preparing Shipment',
      deliveryMethod,
      paymentMethod,
      paymentSummary,
      paymentNote,
      promoCode: appliedPromoCode,
      subtotal,
      discount,
      shippingFee,
      tax,
      total,
      shippingAddress: shippingValidation.data,
      items: verifiedItems,
    };

    storeDb.orders.unshift(order);
    if (storeDb.orders.length > 500) {
      storeDb.orders = storeDb.orders.slice(0, 500);
    }
    saveStoreDb(storeDb);

    res.status(201).json({ order });
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sorel & Loom storefront running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import { Router } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import requireAdmin, { requireCsrf } from "../middleware/requireAdmin.js";

const router = Router();
const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many checkout attempts. Please wait a little and try again." },
});
const reservationLifetime = 30 * 60 * 1000;

function getPayuConfig() {
  return {
    key: process.env.PAYU_KEY?.trim() || "",
    salt: process.env.PAYU_SALT?.trim() || "",
    action: process.env.PAYU_ENV === "production"
      ? "https://secure.payu.in/_payment"
      : "https://test.payu.in/_payment",
  };
}

function sha512(value) {
  return createHash("sha512").update(value).digest("hex");
}

function safeHashEqual(actual, expected) {
  const hash = String(actual || "");
  if (!/^[a-f\d]{128}$/i.test(hash)) return false;
  const actualBytes = Buffer.from(hash.toLowerCase(), "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function text(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function payuResponseHash(body, key, salt) {
  const fields = [
    salt,
    body.status || "",
    "",
    "",
    "",
    "",
    "",
    body.udf5 || "",
    body.udf4 || "",
    body.udf3 || "",
    body.udf2 || "",
    body.udf1 || "",
    body.email || "",
    body.firstname || "",
    body.productinfo || "",
    body.amount || "",
    body.txnid || "",
    key,
  ];
  return sha512(fields.join("|"));
}

async function restoreOrderStock(order) {
  await Promise.all(order.items.map(({ product, quantity }) =>
    Product.updateOne({ _id: product }, { $inc: { stock: quantity } }),
  ));
}

async function releaseExpiredReservations() {
  const expiredOrders = await Order.find({
    paymentStatus: "pending",
    createdAt: { $lt: new Date(Date.now() - reservationLifetime) },
  }).limit(100);
  for (const order of expiredOrders) {
    const expired = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "pending" },
      { $set: { paymentStatus: "failed", orderStatus: "cancelled" } },
      { new: true },
    );
    if (expired) await restoreOrderStock(expired);
  }
}

const reservationCleanup = setInterval(() => {
  releaseExpiredReservations().catch((error) => {
    console.error("Could not release expired checkout stock reservations:", error.message);
  });
}, 5 * 60 * 1000);
reservationCleanup.unref();

router.post("/", checkoutLimiter, async (req, res, next) => {
  const payu = getPayuConfig();
  const body = req.body || {};
  const customer = {
    name: text(body.name, 120),
    email: text(body.email, 254).toLowerCase(),
    phone: text(body.phone, 20),
    address: text(body.address, 300),
    city: text(body.city, 100),
    state: text(body.state, 100),
    postalCode: text(body.postalCode, 12),
  };
  if (
    !customer.name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
    !/^[+\d][\d\s()-]{7,19}$/.test(customer.phone) ||
    !customer.address ||
    !customer.city ||
    !customer.state ||
    !/^[a-zA-Z0-9 -]{4,12}$/.test(customer.postalCode)
  ) {
    return res.status(400).json({ message: "Enter a valid name, email, phone number, and complete delivery address." });
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    return res.status(400).json({ message: "Your cart is empty or contains too many products." });
  }
  if (!payu.key || !payu.salt) {
    return res.status(503).json({ message: "Online payment is not configured. Please contact the store." });
  }

  const quantities = new Map();
  for (const item of body.items) {
    const id = typeof item?.productId === "string" ? item.productId : "";
    const quantity = Number(item?.quantity);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ message: "One or more cart items are invalid." });
    }
    quantities.set(id, (quantities.get(id) || 0) + quantity);
  }
  if ([...quantities.values()].some((quantity) => quantity > 10)) {
    return res.status(400).json({ message: "You can order up to 10 of each product." });
  }

  const ids = [...quantities.keys()];
  let reserved = [];
  let createdOrder;
  try {
    const products = await Product.find({ _id: { $in: ids }, active: true });
    if (products.length !== ids.length) {
      return res.status(400).json({ message: "A product in your cart is no longer available. Refresh your cart and try again." });
    }
    const byId = new Map(products.map((product) => [product.id, product]));
    const items = ids.map((id) => {
      const product = byId.get(id);
      return {
        product: product._id,
        name: product.name,
        imageUrl: product.imageUrl,
        quantity: quantities.get(id),
        unitPriceInPaise: product.priceInPaise,
      };
    });
    const totalInPaise = items.reduce((sum, item) => sum + item.unitPriceInPaise * item.quantity, 0);
    if (totalInPaise > 1000000000) {
      return res.status(400).json({ message: "The cart total is above the maximum order value." });
    }

    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, active: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
      if (!updated) {
        await restoreOrderStock({ items: reserved });
        reserved = [];
        return res.status(409).json({ message: `${item.name} does not have enough stock. Please update your cart.` });
      }
      reserved.push(item);
    }

    createdOrder = await Order.create({ customer, items, totalInPaise });
    const txnid = createdOrder.id;
    const amount = (totalInPaise / 100).toFixed(2);
    const productinfo = "Khushboo Collection order";
    const hash = sha512(
      [
        payu.key,
        txnid,
        amount,
        productinfo,
        customer.name,
        customer.email,
        ...Array(10).fill(""),
        payu.salt,
      ].join("|"),
    );
    const origin = (process.env.CLIENT_ORIGIN || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
    return res.json({
      action: payu.action,
      fields: {
        key: payu.key,
        txnid,
        amount,
        productinfo,
        firstname: customer.name,
        email: customer.email,
        phone: customer.phone,
        surl: `${origin}/api/orders/payu/return`,
        furl: `${origin}/api/orders/payu/return`,
        hash,
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "",
        udf5: "",
      },
    });
  } catch (error) {
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id });
    if (reserved.length) await restoreOrderStock({ items: reserved });
    return next(error);
  }
});

router.post("/payu/return", async (req, res, next) => {
  try {
    const payu = getPayuConfig();
    const body = req.body || {};
    const orderId = text(body.txnid, 32);
    if (
      !payu.key ||
      !payu.salt ||
      !mongoose.isValidObjectId(orderId) ||
      body.key !== payu.key ||
      !safeHashEqual(body.hash, payuResponseHash(body, payu.key, payu.salt))
    ) {
      return res.status(400).send("Payment response could not be verified.");
    }
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).send("Order not found.");
    const expectedAmount = (order.totalInPaise / 100).toFixed(2);
    if (Number(body.amount).toFixed(2) !== expectedAmount) {
      return res.status(400).send("Payment amount did not match the order.");
    }
    const paid = body.status === "success";
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "pending" },
      {
        $set: {
          paymentStatus: paid ? "paid" : "failed",
          ...(paid ? {} : { orderStatus: "cancelled" }),
          paymentId: text(body.mihpayid, 100),
        },
      },
      { new: true },
    );
    if (updated && !paid) await restoreOrderStock(updated);
    const status = paid ? "success" : "failed";
    return res.redirect(303, `/?payment=${status}&ref=${encodeURIComponent(order.id)}#collections`);
  } catch (error) {
    return next(error);
  }
});

router.get("/status/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Order not found." });
    const order = await Order.findById(req.params.id).select("paymentStatus orderStatus");
    if (!order) return res.status(404).json({ message: "Order not found." });
    return res.json({ paymentStatus: order.paymentStatus, orderStatus: order.orderStatus });
  } catch (error) {
    return next(error);
  }
});

router.get("/admin", requireAdmin, async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/status", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const allowed = new Set(["processing", "shipped", "delivered", "cancelled"]);
    const status = typeof req.body?.status === "string" ? req.body.status : "";
    if (!allowed.has(status)) return res.status(400).json({ message: "Choose a valid order status." });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.paymentStatus !== "paid") {
      return res.status(409).json({ message: "Only paid orders can move through fulfillment." });
    }
    order.orderStatus = status;
    await order.save();
    return res.json(order);
  } catch (error) {
    return next(error);
  }
});

export default router;

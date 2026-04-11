import express from "express";
import auth from "../middleware/auth.js";
import { requireRole } from "../middleware/auth.js";
import {
  getMyPayments,
  getPropertyPayments,
  createCheckoutSession,
  stripeWebhook,
} from "../controllers/paymentController.js";

const router = express.Router();

router.post(
  "/create-checkout-session",
  auth,
  requireRole("tenant"),
  createCheckoutSession
);

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

router.get("/my", auth, requireRole("tenant"), getMyPayments);
router.get("/property", auth, requireRole("owner"), getPropertyPayments);

export default router;
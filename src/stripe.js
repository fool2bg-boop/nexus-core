import { loadStripe } from "@stripe/stripe-js";

export const stripePromise = loadStripe(
  "pk_test_51TYZ7lQWt9LFvO5EdqLIRSTBDzmIzJrEDsPzSpV3Rk56D2OL5Zi2htjGSU6CiSWuOReulry1TV7FGoTZBD3VStUI00DyKvtjq5"
);
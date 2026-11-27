
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { validateCheckout } from "../utils/validate";

const emptyForm = {
  name: "",
  phone: "",
  address: "",
  pincode: "",
};

const API_URL = "http://localhost:8080/api/v1";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

async function readResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getErrorMessage(data, fallback) {
  return typeof data === "string"
    ? data
    : data?.message || fallback;
}

export default function Checkout() {
  const { cart, grandTotal, clearCart } = useCart();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");

  if (cart.length === 0) {
    return (
      <main className="container empty-page">
        <h2>Nothing to checkout</h2>
        <p>Your cart is empty right now.</p>
        <Link to="/" className="btn-primary">
          Browse products
        </Link>
      </main>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const buildPayload = () => ({
    customer: form.name.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    pincode: form.pincode.trim(),
    items: cart.map((item) => ({
      productId: item.id,
      quantity: item.qty,
    })),
  });

  const handleCodPayment = async (payload) => {
    const response = await fetch(`${API_URL}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const savedOrder = await readResponse(response);

    if (!response.ok) {
      throw new Error(
        getErrorMessage(savedOrder, "Unable to place order")
      );
    }

    clearCart();

    navigate("/success", {
      state: { order: savedOrder },
    });
  };

  const handleRazorpayPayment = async (payload) => {
    // Load Razorpay checkout SDK.
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      throw new Error(
        "Unable to load Razorpay checkout. Please check your internet connection."
      );
    }

    // Create local pending order and Razorpay order.
    const createResponse = await fetch(
      `${API_URL}/payments/create-order`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    const paymentOrder = await readResponse(createResponse);

    if (!createResponse.ok) {
      throw new Error(
        getErrorMessage(
          paymentOrder,
          "Unable to initialize online payment"
        )
      );
    }

    const {
      keyId,
      razorpayOrderId,
      localOrderId,
      amount,
      currency,
    } = paymentOrder;

    if (
      !keyId ||
      !razorpayOrderId ||
      !localOrderId ||
      !amount ||
      !currency
    ) {
      throw new Error("Invalid payment details received from server.");
    }

    const options = {
      key: keyId,
      amount,
      currency,
      name: "QuickKart",
      description: "QuickKart order payment",
      order_id: razorpayOrderId,

      prefill: {
        name: form.name.trim(),
        contact: form.phone.trim(),
      },

      theme: {
        color: "#2563eb",
      },

      handler: async (paymentResponse) => {
        try {
          // Verify payment on our backend.
          const verifyResponse = await fetch(
            `${API_URL}/payments/verify`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                localOrderId,
                razorpayOrderId:
                  paymentResponse.razorpay_order_id,
                razorpayPaymentId:
                  paymentResponse.razorpay_payment_id,
                razorpaySignature:
                  paymentResponse.razorpay_signature,
              }),
            }
          );

          const verifiedOrder = await readResponse(verifyResponse);

          if (!verifyResponse.ok) {
            throw new Error(
              getErrorMessage(
                verifiedOrder,
                "Payment verification failed"
              )
            );
          }

          // Clear cart only after backend confirms payment.
          clearCart();

          navigate("/success", {
            state: { order: verifiedOrder },
          });
        } catch (error) {
          setApiError(
            error.message ||
              "Payment verification failed. Please contact support before retrying."
          );
        } finally {
          setSubmitting(false);
        }
      },

      modal: {
        ondismiss: () => {
          setApiError(
            "Payment window closed. Your order is still awaiting payment. Please check its status before trying again."
          );
          setSubmitting(false);
        },
      },
    };

    const razorpay = new window.Razorpay(options);

    razorpay.on("payment.failed", (response) => {
      setApiError(
        response.error?.description ||
          "Payment could not be completed. Please check your order status before retrying."
      );

      setSubmitting(false);
    });

    razorpay.open();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const found = validateCheckout(form);
    setErrors(found);
    setApiError("");

    if (Object.keys(found).length > 0) return;

    if (!token) {
      setApiError("Please login before placing your order.");
      return;
    }

    const payload = buildPayload();

    try {
      setSubmitting(true);

      if (paymentMethod === "COD") {
        await handleCodPayment(payload);
      } else {
        await handleRazorpayPayment(payload);
      }
    } catch (error) {
      setApiError(
        error.message || "Something went wrong. Please try again."
      );

      setSubmitting(false);
    }
  };

  return (
    <main className="container narrow">
      <h2>Delivery details</h2>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Full name"
          name="name"
          value={form.name}
          error={errors.name}
          onChange={handleChange}
        />

        <Field
          label="Mobile number"
          name="phone"
          value={form.phone}
          error={errors.phone}
          onChange={handleChange}
          inputMode="numeric"
          maxLength={10}
        />

        <Field
          label="Address"
          name="address"
          value={form.address}
          error={errors.address}
          onChange={handleChange}
          multiline
        />

        <Field
          label="Pincode"
          name="pincode"
          value={form.pincode}
          error={errors.pincode}
          onChange={handleChange}
          inputMode="numeric"
          maxLength={6}
        />

        <section className="payment-method">
          <h3>Choose payment method</h3>

          <label className="payment-option">
            <input
              type="radio"
              name="paymentMethod"
              value="COD"
              checked={paymentMethod === "COD"}
              onChange={(e) => setPaymentMethod(e.target.value)}
              disabled={submitting}
            />
            <span>
              <strong>Cash on Delivery</strong>
              <small>Pay when your order arrives</small>
            </span>
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="paymentMethod"
              value="RAZORPAY"
              checked={paymentMethod === "RAZORPAY"}
              onChange={(e) => setPaymentMethod(e.target.value)}
              disabled={submitting}
            />
            <span>
              <strong>Pay Online</strong>
              <small>UPI, Cards, Net Banking and more</small>
            </span>
          </label>
        </section>

        <p className="pay-note">
          Total amount: ₹{Number(grandTotal).toFixed(2)}
        </p>

        {apiError && (
          <p className="error" role="alert">
            {apiError}
          </p>
        )}

        <button
          type="submit"
          className="btn-primary wide"
          disabled={submitting}
        >
          {submitting
            ? "Please wait..."
            : paymentMethod === "COD"
              ? "Place COD Order"
              : "Proceed to Payment"}
        </button>
      </form>
    </main>
  );
}

function Field({ label, name, error, multiline, ...rest }) {
  const id = `field-${name}`;
  const Tag = multiline ? "textarea" : "input";

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

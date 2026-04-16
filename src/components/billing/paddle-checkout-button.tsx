"use client";

import { useState } from "react";
import Script from "next/script";

declare global {
  interface Window {
    Paddle?: {
      Checkout: {
        open: (options: {
          customData?: Record<string, unknown>;
          customer?: {
            email?: string | null;
          };
          items: Array<{
            priceId: string;
            quantity: number;
          }>;
          settings?: {
            displayMode?: "overlay";
            successUrl?: string;
          };
        }) => void;
      };
      Environment?: {
        set: (environment: "sandbox") => void;
      };
      Initialize: (options: {
        token: string;
      }) => void;
    };
  }
}

type PaddleCheckoutButtonProps = {
  className: string;
  errorMessage: string;
  label: string;
  locale: string;
  priceId: string | null;
  statusMessage: string;
  userEmail: string;
  userId: string;
};

const paddleCdnUrl = "https://cdn.paddle.com/paddle/v2/paddle.js";

function readClientEnvironment(): "sandbox" | "production" {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox";
}

export function PaddleCheckoutButton({
  className,
  errorMessage,
  label,
  locale,
  priceId,
  statusMessage,
  userEmail,
  userId
}: PaddleCheckoutButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim() ?? "";
  const environment = readClientEnvironment();

  const initializePaddle = () => {
    if (!window.Paddle || !token) {
      setIsReady(false);
      return;
    }

    if (environment === "sandbox") {
      window.Paddle.Environment?.set("sandbox");
    }

    window.Paddle.Initialize({ token });
    setIsReady(true);
  };

  const handleCheckout = () => {
    if (!isReady) {
      initializePaddle();
    }

    if (!priceId || !token || !window.Paddle) {
      setError(errorMessage);
      return;
    }

    setError(null);

    try {
      window.Paddle.Checkout.open({
        items: [
          {
            priceId,
            quantity: 1
          }
        ],
        customer: {
          email: userEmail
        },
        customData: {
          locale,
          plan: "pro",
          user_id: userId
        },
        settings: {
          displayMode: "overlay",
          successUrl: `${window.location.origin}/${locale}/account/billing?billingMessage=checkout_success`
        }
      });
    } catch (checkoutError) {
      console.error(checkoutError);
      setError(errorMessage);
    }
  };

  return (
    <>
      <Script onLoad={initializePaddle} src={paddleCdnUrl} strategy="afterInteractive" />
      <button className={className} disabled={!isReady || !priceId || !token} onClick={handleCheckout} type="button">
        {label}
      </button>
      <p className="subtle-copy">{statusMessage}</p>
      {error ? <p className="error-copy">{error}</p> : null}
    </>
  );
}

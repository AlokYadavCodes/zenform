"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { useResendOtp, useVerifyOtp } from "~/hooks/api";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (otp: string) => void;
  disabled: boolean;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, char: string) => {
    if (!/^\d*$/.test(char)) return;

    const newValue = value.split("");
    newValue[index] = char;
    const otp = newValue.join("");
    onChange(otp.slice(0, OTP_LENGTH));

    if (char && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent) => {
    if (event.key === "Backspace" && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(pasted);
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div className="flex justify-center gap-2.5">
      {Array.from({ length: OTP_LENGTH }).map((_, index) => (
        <input
          key={index}
          ref={(element) => { inputRefs.current[index] = element; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[index] || ""}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={index === 0 ? handlePaste : undefined}
          disabled={disabled}
          autoFocus={index === 0}
          className="
            w-11 h-13 text-center text-xl font-semibold
            rounded-lg border border-input bg-transparent
            shadow-xs transition-all outline-none
            focus:border-[#0078d4] focus:ring-[3px] focus:ring-[#0078d4]/20
            disabled:opacity-50 disabled:cursor-not-allowed
          "
          id={`otp-input-${index}`}
        />
      ))}
    </div>
  );
}

function useResendTimer() {
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isActive) return;
    if (countdown <= 0) {
      setIsActive(false);
      return;
    }

    const timer = setTimeout(() => setCountdown((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, isActive]);

  const restart = useCallback(() => {
    setCountdown(RESEND_COOLDOWN);
    setIsActive(true);
  }, []);

  return { countdown, canResend: !isActive, restart };
}

export function VerifyEmailForm({ email }: { email: string }) {
  const router = useRouter();
  const [otp, setOtp] = useState("");

  const {
    verifyOtp,
    isPending: isVerifying,
    error: verifyError,
    reset: resetVerify,
  } = useVerifyOtp();

  const {
    resendOtp,
    isPending: isResending,
    error: resendError,
    reset: resetResend,
  } = useResendOtp();

  const { countdown, canResend, restart: restartTimer } = useResendTimer();

  const onOtpSubmit = () => {
    if (otp.length !== OTP_LENGTH) return;
    resetVerify();
    resetResend();
    verifyOtp({ email, otp }, {
      onSuccess: () => {
        router.replace("/dashboard");
      },
    });
  };

  const onResend = () => {
    if (!canResend || isResending) return;
    resetResend();
    resetVerify();
    resendOtp({ email }, {
      onSuccess: () => {
        setOtp("");
        restartTimer();
        resetVerify();
      },
    });
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0078d4]/10">
          <svg
            className="h-6 w-6 text-[#0078d4]"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Check your email
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">{email}</span>
        </p>
      </div>

      {(verifyError || resendError) && (
        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-4">
          {verifyError || resendError}
        </div>
      )}

      <div className="mb-6">
        <OtpInput
          value={otp}
          onChange={setOtp}
          disabled={isVerifying}
        />
      </div>

      <Button
        type="button"
        className="w-full h-10 bg-[#0078d4] hover:bg-[#1a8ad4] text-white font-medium cursor-pointer"
        disabled={isVerifying || otp.length !== OTP_LENGTH}
        onClick={onOtpSubmit}
        id="verify-otp-button"
      >
        {isVerifying ? "Verifying..." : "Verify & Create Account"}
      </Button>

      <div className="mt-5 space-y-2 text-center text-sm">
        <div className="text-muted-foreground">
          {canResend ? (
            <button
              onClick={onResend}
              disabled={isResending}
              className="text-[#0078d4] hover:text-[#1a8ad4] font-medium transition-colors cursor-pointer disabled:opacity-50"
              id="resend-otp-button"
            >
              {isResending ? "Sending..." : "Resend code"}
            </button>
          ) : (
            <span>
              Resend code in{" "}
              <span className="font-medium text-foreground tabular-nums">
                {countdown}s
              </span>
            </span>
          )}
        </div>
        <Link
          href="/signup"
          className="inline-block text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-xs"
          id="back-to-signup-link"
        >
          ← Back to signup
        </Link>
      </div>
    </div>
  );
}

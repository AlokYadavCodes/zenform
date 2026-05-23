"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { initiateSignupInput } from "@repo/trpc/server/routes/auth/model";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { GoogleAuthButton } from "~/components/auth/google-auth-button";
import { AuthDivider } from "~/components/auth/auth-divider";
import { useInitiateSignup, useVerifyOtp, useResendOtp } from "~/hooks/api";

type SignupFormData = z.infer<typeof initiateSignupInput>;

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

// OTP Input Component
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
    if (!/^\d*$/.test(char)) return; // only digits

    const newValue = value.split("");
    newValue[index] = char;
    const otp = newValue.join("");
    onChange(otp.slice(0, OTP_LENGTH));

    // Auto-focus next input
    if (char && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(pasted);
    // Focus the input after the last pasted character
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div className="flex justify-center gap-2.5">
      {Array.from({ length: OTP_LENGTH }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputRefs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          autoFocus={i === 0}
          className="
            w-11 h-13 text-center text-xl font-semibold
            rounded-lg border border-input bg-transparent
            shadow-xs transition-all outline-none
            focus:border-[#0078d4] focus:ring-[3px] focus:ring-[#0078d4]/20
            disabled:opacity-50 disabled:cursor-not-allowed
          "
          id={`otp-input-${i}`}
        />
      ))}
    </div>
  );
}

// Resend Countdown Timer
function useResendTimer() {
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isActive) return;
    if (countdown <= 0) {
      setIsActive(false);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, isActive]);

  const restart = useCallback(() => {
    setCountdown(RESEND_COOLDOWN);
    setIsActive(true);
  }, []);

  return { countdown, canResend: !isActive, restart };
}

// Main Signup Page
export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "otp">("form");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  // Hooks
  const {
    initiateSignup,
    isPending: isInitiating,
    error: initiateError,
    isSuccess: initiateSuccess,
    data: initiateData,
    reset: resetInitiate,
  } = useInitiateSignup();

  const {
    verifyOtp,
    isPending: isVerifying,
    error: verifyError,
    isSuccess: verifySuccess,
    reset: resetVerify,
  } = useVerifyOtp();

  const {
    resendOtp,
    isPending: isResending,
    error: resendError,
    reset: resetResend,
  } = useResendOtp();

  const { countdown, canResend, restart: restartTimer } = useResendTimer();

  // Form setup
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(initiateSignupInput),
  });

  // Transition to OTP step on successful initiation
  useEffect(() => {
    if (initiateSuccess && initiateData?.email) {
      setEmail(initiateData.email);
      setStep("otp");
    }
  }, [initiateSuccess, initiateData]);

  // Redirect on successful verification
  useEffect(() => {
    if (verifySuccess) router.push("/dashboard");
  }, [verifySuccess, router]);

  // Handlers

  const onSignupSubmit: SubmitHandler<SignupFormData> = (data) => {
    resetInitiate();
    initiateSignup(data);
  };

  const onOtpSubmit = () => {
    if (otp.length !== OTP_LENGTH) return;
    resetVerify();
    resetResend();
    verifyOtp({ email, otp });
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

  const goBackToForm = () => {
    setStep("form");
    setOtp("");
    resetInitiate();
    resetVerify();
    resetResend();
  };

  // ── Render ──

  if (step === "otp") {
    return (
      <div>
        {/* Header */}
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

        {/* Error banner */}
        {(verifyError || resendError) && (
          <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-4">
            {verifyError || resendError}
          </div>
        )}

        {/* OTP Input */}
        <div className="mb-6">
          <OtpInput
            value={otp}
            onChange={setOtp}
            disabled={isVerifying}
          />
        </div>

        {/* Verify Button */}
        <Button
          type="button"
          className="w-full h-10 bg-[#0078d4] hover:bg-[#1a8ad4] text-white font-medium cursor-pointer"
          disabled={isVerifying || otp.length !== OTP_LENGTH}
          onClick={onOtpSubmit}
          id="verify-otp-button"
        >
          {isVerifying ? "Verifying..." : "Verify & Create Account"}
        </Button>

        {/* Resend / Back */}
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
          <div>
            <button
              onClick={goBackToForm}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-xs"
              id="back-to-form-button"
            >
              ← Back to signup
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Step: Form ──
  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Get started with Zenform for free
        </p>
      </div>

      {/* Google Auth */}
      <GoogleAuthButton />

      {/* Divider */}
      <AuthDivider />

      {/* Server error banner */}
      {initiateError && (
        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-4">
          {initiateError}
        </div>
      )}

      {/* Signup Form */}
      <form onSubmit={handleSubmit(onSignupSubmit)} className="space-y-4">
        {/* Name row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="signup-firstName" className="text-xs text-muted-foreground">
              First name
            </Label>
            <Input
              id="signup-firstName"
              placeholder="John"
              autoComplete="given-name"
              {...register("firstName")}
              aria-invalid={!!errors.firstName}
            />
            {errors.firstName && (
              <p className="text-xs text-destructive">{errors.firstName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-lastName" className="text-xs text-muted-foreground">
              Last name
            </Label>
            <Input
              id="signup-lastName"
              placeholder="Doe"
              autoComplete="family-name"
              {...register("lastName")}
              aria-invalid={!!errors.lastName}
            />
            {errors.lastName && (
              <p className="text-xs text-destructive">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="signup-email" className="text-xs text-muted-foreground">
            Email
          </Label>
          <Input
            id="signup-email"
            type="email"
            placeholder="john@example.com"
            autoComplete="email"
            {...register("email")}
            aria-invalid={!!errors.email}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-2">
          <Label htmlFor="signup-password" className="text-xs text-muted-foreground">
            Password
          </Label>
          <Input
            id="signup-password"
            type="password"
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            {...register("password")}
            aria-invalid={!!errors.password}
          />
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full h-10 bg-[#0078d4] hover:bg-[#1a8ad4] text-white font-medium cursor-pointer"
          disabled={isInitiating}
          id="signup-submit-button"
        >
          {isInitiating ? "Sending code..." : "Continue"}
        </Button>
      </form>

      {/* Login link */}
      <p className="text-center text-sm text-muted-foreground mt-6">
        Already have an account?{" "}
        <Link
          href="/auth/login"
          className="text-[#0078d4] hover:text-[#1a8ad4] font-medium transition-colors"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

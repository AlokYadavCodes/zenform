"use client";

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
import { useInitiateSignup } from "~/hooks/api";

type SignupFormData = z.infer<typeof initiateSignupInput>;

export default function SignupPage() {
  const router = useRouter();
  const {
    initiateSignup,
    isPending,
    error: serverError,
    reset,
  } = useInitiateSignup();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(initiateSignupInput),
  });

  const onSubmit: SubmitHandler<SignupFormData> = (data) => {
    reset();
    initiateSignup(data, {
      onSuccess: ({ email }) => {
        router.replace(`/verify-email?email=${encodeURIComponent(email)}`);
      },
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Get started with Zenform for free
        </p>
      </div>

      <GoogleAuthButton />
      <AuthDivider />

      {serverError && (
        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-4">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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

        <Button
          type="submit"
          className="w-full h-10 bg-[#0078d4] hover:bg-[#1a8ad4] text-white font-medium cursor-pointer"
          disabled={isPending}
          id="signup-submit-button"
        >
          {isPending ? "Sending code..." : "Continue"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-[#0078d4] hover:text-[#1a8ad4] font-medium transition-colors"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

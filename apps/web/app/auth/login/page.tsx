"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signInInput } from "@repo/trpc/server/routes/auth/model";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { GoogleAuthButton } from "~/components/auth/google-auth-button";
import { AuthDivider } from "~/components/auth/auth-divider";
import { useLogin } from "~/hooks/api";

type LoginFormData = z.infer<typeof signInInput>;

export default function LoginPage() {
  const router = useRouter();
  const { login, isPending, error: serverError, isSuccess, reset } = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(signInInput),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (isSuccess) router.push("/dashboard");
  }, [isSuccess, router]);

  const onSubmit: SubmitHandler<LoginFormData> = (data) => {
    reset();
    login(data);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Log in to your Zenform account
        </p>
      </div>

      {/* Google Auth */}
      <GoogleAuthButton />

      {/* Divider */}
      <AuthDivider />

      {/* Server error banner */}
      {serverError && (
        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-4">
          {serverError}
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="login-email" className="text-xs text-muted-foreground">
            Email
          </Label>
          <Input
            id="login-email"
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
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" className="text-xs text-muted-foreground">
              Password
            </Label>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-[#0078d4] transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>
          <Input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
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
          disabled={isPending}
        >
          {isPending ? "Logging in..." : "Log In"}
        </Button>
      </form>

      {/* Signup link */}
      <p className="text-center text-sm text-muted-foreground mt-6">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/signup"
          className="text-[#0078d4] hover:text-[#1a8ad4] font-medium transition-colors"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}

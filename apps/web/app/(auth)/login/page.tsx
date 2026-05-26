import { getSafeRedirectPath } from "~/lib/redirect";
import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const authError = error === "google" ? "We couldn't sign you in with Google. Please try again." : null;

  return <LoginForm nextPath={getSafeRedirectPath(next)} authError={authError} />;
}

import { redirect } from "next/navigation";
import { VerifyEmailForm } from "./verify-email-form";

type VerifyEmailPageProps = {
  searchParams: Promise<{
    email?: string | string[];
  }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  if (!email) {
    redirect("/signup");
  }

  return <VerifyEmailForm email={email} />;
}

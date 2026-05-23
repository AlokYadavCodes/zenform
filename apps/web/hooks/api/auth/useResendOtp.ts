import { trpc } from "~/trpc/client";

export function useResendOtp() {
    const mutation = trpc.auth.resendOtp.useMutation();

    return {
        resendOtp: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        reset: mutation.reset,
    };
}

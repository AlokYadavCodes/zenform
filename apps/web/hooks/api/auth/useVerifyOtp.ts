import { trpc } from "~/trpc/client";

export function useVerifyOtp() {
    const mutation = trpc.auth.verifyOtp.useMutation();

    return {
        verifyOtp: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        data: mutation.data,
        reset: mutation.reset,
    };
}

import { trpc } from "~/trpc/client";

export function useInitiateSignup() {
    const mutation = trpc.auth.initiateSignup.useMutation();

    return {
        initiateSignup: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        data: mutation.data,
        reset: mutation.reset,
    };
}

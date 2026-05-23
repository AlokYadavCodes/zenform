import { trpc } from "~/trpc/client";

export function useLogin() {
    const mutation = trpc.auth.signInWithEmailAndPassword.useMutation();

    return {
        login: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        reset: mutation.reset,
    };
}

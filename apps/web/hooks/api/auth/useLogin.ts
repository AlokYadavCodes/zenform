import { trpc } from "~/trpc/client";

export function useLogin() {
    const utils = trpc.useUtils();
    
    const mutation = trpc.auth.signInWithEmailAndPassword.useMutation({
        onSuccess: async () => {
            await utils.auth.getLoggedInUserInfo.invalidate();
        }
    });

    return {
        login: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        reset: mutation.reset,
    };
}

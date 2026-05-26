import { trpc } from "~/trpc/client";

export function useLogout() {
    const utils = trpc.useUtils();

    const mutation = trpc.auth.logout.useMutation({
        onSuccess: async () => {
            await utils.auth.getLoggedInUserInfo.invalidate();
        },
    });

    return {
        logout: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        reset: mutation.reset,
    };
}

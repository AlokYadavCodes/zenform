import { trpc } from "~/trpc/client";

export function useVerifyOtp() {
    const utils = trpc.useUtils();
    const mutation = trpc.auth.verifyOtp.useMutation({
        onSuccess: async () => {
            await utils.auth.getLoggedInUserInfo.invalidate();
        }
    });

    return {
        verifyOtp: mutation.mutate,
        isPending: mutation.isPending,
        error: mutation.error?.message ?? null,
        isSuccess: mutation.isSuccess,
        data: mutation.data,
        reset: mutation.reset,
    };
}

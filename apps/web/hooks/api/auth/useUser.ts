import { trpc } from "~/trpc/client"

export const useUser = () => {
    const { data: user, isFetching, isFetched, status, error, isLoading} = trpc.auth.getLoggedInUserInfo.useQuery(undefined, {
        retry: false,
    });
    return {
        user,
        isAuthenticated: Boolean(user),
        isFetching,
        isFetched,
        status,
        error,
        isLoading,
    }
}

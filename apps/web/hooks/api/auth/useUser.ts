import { trpc } from "~/trpc/client"

export const useUser = () => {
    const { data: user, isFetching, isFetched, status, error, isLoading} = trpc.auth.getLoggedInUserInfo.useQuery();
    return {
        user,
        isFetching,
        isFetched,
        status,
        error,
        isLoading,
    }
}
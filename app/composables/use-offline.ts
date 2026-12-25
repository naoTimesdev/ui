/** Set when the session could not be checked, because the server cannot be reached */
export const useOffline = () => useState("offline", () => false);

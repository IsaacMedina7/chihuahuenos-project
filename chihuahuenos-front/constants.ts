export const API_URL =
    typeof window === "undefined"
        ? process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
        : process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const TOKEN_NAME = "auth_for_chihuahuenos";
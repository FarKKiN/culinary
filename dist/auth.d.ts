export interface AuthUser {
    id: number;
    name: string;
    email: string;
}
export declare function registerUser(name: string, email: string, password: string): Promise<AuthUser>;
export declare function loginUser(email: string, password: string): Promise<AuthUser>;
export declare function getCurrentUser(): Promise<AuthUser | null>;
export declare function logoutUser(): Promise<void>;
export declare function initAuth(onAuthenticated: () => void): void;
//# sourceMappingURL=auth.d.ts.map
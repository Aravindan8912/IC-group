export class AuthUser {
    userId!: number;
    userName!: string;
    accountUser!: jwtAccountUser;
    impersonaterUserId!: number;
    impersonaterRoleId!: number;
    authToken!: string;
    refreshToken!: string;
    name!: string;
    changePassword = false;
}

export type jwtAccountUser = {
    accountId: number;
    parentAccountId: number;
    userId: number;
    roleId: number;
    accountTypeId: number;
};

export class ChangePassword {
    currentPassword!: string;
    newPassword!: string;
}

export class LoginDto {
    userName!: string;
    password!: string;
}

export class ForgotPasswordDto {
    email!: string;
}

export class ResetPasswordDto {
    resetToken!: string;
    newPassword!: string;
}

export class RefreshTokenDto {
    refreshToken!: string;
}

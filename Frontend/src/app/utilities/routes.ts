export const AuthRoutes: { [key: string]: string } = {
        login: '/auth',
        forgotPassword: '/auth/forgot-password',
        noAccess: '/auth/no-access',
        noSchoolSelected: '/auth/no-school-selected',
        subscriptionExpired: '/auth/subscription-expired',
    },
    ICGroupRoutes: { [key: string]: string } = {
        default: '/ic-group',
        profile: '/ic-group/profile',
    },
    ClientRoutes: { [key: string]: string } = {
        default: '/client-portal',
        profile: '/client-portal/:clientId/profile',
    },
    DistrictRoutes: { [key: string]: string } = {
        default: '/school-portal',
        profile: '/school-portal/:clientId/profile',
    },
    SchoolRoutes: { [key: string]: string } = {
        default: '/school-portal',
        profile: '/school-portal/:clientId/profile',
    };

// Public API of the auth module: other code imports from here, never from internal files.
export { authRoutes } from './auth.routes';
export type { PublicUser, UserRole, LoginResult } from './auth.types';
export { USER_ROLES } from './auth.types';

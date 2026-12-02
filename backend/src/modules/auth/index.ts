import { MongoUserRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { createAuthRouter } from './auth.routes';

// Manual wiring for the auth module (Step 164).
const userRepository = new MongoUserRepository();
const authService = new AuthService(userRepository);
const authController = new AuthController(authService);

// Public API of the auth module: other code imports from here, never from internal files.
export const authRoutes = createAuthRouter(authController);
export type { PublicUser, UserRole, LoginResult } from './auth.types';
export { USER_ROLES } from './auth.types';

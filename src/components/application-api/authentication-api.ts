import { z } from "zod";
import { DomainError } from "@/architecture/errors/domain-error";
import type { UserServices } from "@/architecture/ports/component-ports";
import type { AuthenticationRequests } from "./ports";
import { toPublicUserDto } from "./dto";

// Boundary shape only. Account/password rules and normalization belong to UserManager.
const registrationBody = z
  .object({
    email: z.string(),
    username: z.string(),
    displayName: z.string(),
    password: z.string(),
  })
  .strict();
const loginBody = z
  .object({ email: z.string(), password: z.string() })
  .strict();

export function createAuthenticationApi(
  userOperations: UserServices,
): AuthenticationRequests {
  return {
    async register(input) {
      const parsed = registrationBody.safeParse(input);
      if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
      return toPublicUserDto(await userOperations.register(parsed.data));
    },
    async authenticate(input) {
      const parsed = loginBody.safeParse(input);
      if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
      return userOperations.authenticate(parsed.data);
    },
    logout: (context) => userOperations.logout(context.sessionToken),
    requireIdentity: (context) =>
      userOperations.validateSession(context.sessionToken),
    async searchUsers(context, query) {
      const actor = await userOperations.validateSession(context.sessionToken);
      return (await userOperations.searchUsers(actor, query)).map(
        toPublicUserDto,
      );
    },
  };
}

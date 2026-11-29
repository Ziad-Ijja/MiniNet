import type {
  AuthenticatedActor,
  PublicUser,
} from "@/architecture/contracts/domain";
import type {
  Credentials,
  RegisterInput,
  UserSecurity,
} from "@/architecture/contracts/internal";
import { DomainError } from "@/architecture/errors/domain-error";
import type { UserServices } from "@/architecture/ports/component-ports";
import type { UserStorage } from "@/architecture/ports/storage.port";
import { credentialsSchema, registrationSchema } from "./schemas";

function publicUser(user: PublicUser): PublicUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}

export class UserManager implements UserServices {
  constructor(
    private readonly storage: UserStorage,
    private readonly security: UserSecurity,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const parsed = registrationSchema.safeParse(input);
    if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
    const { email, username, displayName, password } = parsed.data;
    const [emailOwner, usernameOwner] = await Promise.all([
      this.storage.users.findByEmail(email),
      this.storage.users.findByUsername(username),
    ]);
    if (emailOwner || usernameOwner) throw new DomainError("CONFLICT");
    const passwordHash = await this.security.passwords.hash(password);
    return publicUser(
      await this.storage.users.create({
        email,
        username,
        displayName,
        passwordHash,
      }),
    );
  }

  async authenticate(input: Credentials) {
    const parsed = credentialsSchema.safeParse(input);
    if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
    const account = await this.storage.users.findByEmail(parsed.data.email);
    // Unknown accounts still perform password verification; neither failure path
    // discloses whether the account exists.
    const verified = await this.security.passwords.verify(
      account?.passwordHash ?? this.security.passwords.dummyHash,
      parsed.data.password,
    );
    if (!account || !verified) throw new DomainError("AUTHENTICATION_ERROR");
    const rawToken = this.security.tokens.create();
    const expiresAt = new Date(
      this.security.now().getTime() + this.security.sessionLifetimeMs,
    );
    await this.storage.sessions.create({
      userId: account.id,
      tokenHash: this.security.tokens.hash(rawToken),
      expiresAt,
    });
    return { user: publicUser(account), rawToken, expiresAt };
  }

  async validateSession(rawToken: string | null): Promise<AuthenticatedActor> {
    if (!rawToken || !/^[A-Za-z0-9_-]{43}$/.test(rawToken))
      throw new DomainError("AUTHENTICATION_ERROR");
    const resolved = await this.storage.sessions.findByTokenHash(
      this.security.tokens.hash(rawToken),
    );
    if (
      !resolved ||
      !Number.isFinite(resolved.session.expiresAt.getTime()) ||
      resolved.session.expiresAt.getTime() <= this.security.now().getTime()
    ) {
      throw new DomainError("AUTHENTICATION_ERROR");
    }
    return { user: publicUser(resolved.user) };
  }

  async logout(rawToken: string | null) {
    if (rawToken && /^[A-Za-z0-9_-]{43}$/.test(rawToken)) {
      await this.storage.sessions.revoke(this.security.tokens.hash(rawToken));
    }
  }

  async searchUsers(actor: AuthenticatedActor, query: string) {
    const term = query.trim();
    if (term.length > 80) throw new DomainError("VALIDATION_ERROR");
    if (!term) return [];
    return (await this.storage.users.searchPublic(term, actor.user.id, 20)).map(
      publicUser,
    );
  }
}

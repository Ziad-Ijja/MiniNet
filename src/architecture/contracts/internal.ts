// Server-side contracts only. These records must never reach client modules/DTOs.
import type { PublicUser, UserId } from "./domain";

export interface AccountRecord extends PublicUser {
  readonly email: string;
  readonly passwordHash: string;
}

export interface SessionRecord {
  readonly id: string;
  readonly userId: UserId;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}

export interface ResolvedSession {
  readonly session: SessionRecord;
  readonly user: PublicUser;
}

// Internal return value from authentication to the cookie adapter. Only `user`
// is serialized in JSON; rawToken is put in an HTTP-only cookie, never a DTO.
export interface SessionGrant {
  readonly user: PublicUser;
  readonly rawToken: string;
  readonly expiresAt: Date;
}

export type { RegisterInput, Credentials } from "./auth-input";

// Technical helpers internal to UserManager's realization, supplied by its factory.
// They are not additional application components or C&C communication ports.
export interface UserSecurity {
  readonly passwords: {
    readonly dummyHash: string;
    hash(password: string): Promise<string>;
    verify(hash: string, password: string): Promise<boolean>;
  };
  readonly tokens: {
    create(): string;
    hash(token: string): string;
  };
  now(): Date;
  readonly sessionLifetimeMs: number;
}

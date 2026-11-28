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

export interface RegisterInput {
  readonly email: string;
  readonly username: string;
  readonly displayName: string;
  readonly password: string;
}

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

// Public request shapes contain user-entered values, never stored hashes or tokens.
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

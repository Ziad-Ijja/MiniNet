import { z } from "zod";
import type {
  AuthenticatedActor,
  PublicUser,
} from "@/architecture/contracts/domain";
import { DomainError } from "@/architecture/errors/domain-error";
import type {
  FriendServices,
  FriendLookup,
} from "@/architecture/ports/component-ports";
import type { FriendStorage } from "@/architecture/ports/storage.port";

const identifier = z
  .string()
  .uuid()
  .transform((value) => value.toLowerCase());

export class FriendManager implements FriendServices, FriendLookup {
  constructor(private readonly storage: FriendStorage) {}

  private pair(actor: AuthenticatedActor, friendId: string) {
    const parsed = identifier.safeParse(friendId);
    if (!parsed.success || parsed.data === actor.user.id.toLowerCase())
      throw new DomainError("VALIDATION_ERROR");
    return parsed.data;
  }

  async addFriend(actor: AuthenticatedActor, friendId: string) {
    const target = this.pair(actor, friendId);
    if (!(await this.storage.users.findById(target)))
      throw new DomainError("NOT_FOUND");
    await this.storage.friendships.createCanonicalPair(actor.user.id, target);
  }

  async removeFriend(actor: AuthenticatedActor, friendId: string) {
    const target = this.pair(actor, friendId);
    // Idempotent removal is scoped to the validated caller's pair.
    await this.storage.friendships.removePair(actor.user.id, target);
  }

  getFriendIds(userId: string) {
    return this.storage.friendships.listFriendIds(userId);
  }

  async getFriends(actor: AuthenticatedActor): Promise<readonly PublicUser[]> {
    const ids = await this.getFriendIds(actor.user.id);
    const users = await Promise.all(
      ids.map((id) => this.storage.users.findById(id)),
    );
    return users
      .filter((user) => user !== null)
      .map((user) => ({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        createdAt: user.createdAt,
      }))
      .sort(
        (a, b) =>
          a.username.localeCompare(b.username) || a.id.localeCompare(b.id),
      );
  }
}

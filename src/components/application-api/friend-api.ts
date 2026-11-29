import { z } from "zod";
import { DomainError } from "@/architecture/errors/domain-error";
import type {
  FriendServices,
  UserServices,
} from "@/architecture/ports/component-ports";
import { createAuthenticationApi } from "./authentication-api";
import { toPublicUserDto } from "./dto";
import type { FriendRequests, RequestContext } from "./ports";

const targetBody = z.object({ friendId: z.string() }).strict();

export function createFriendApi(
  userOperations: UserServices,
  friendOperations: FriendServices,
): FriendRequests {
  const authentication = createAuthenticationApi(userOperations);
  async function mutate(
    context: RequestContext,
    input: unknown,
    operation: "addFriend" | "removeFriend",
  ) {
    const actor = await authentication.requireIdentity(context);
    const parsed = targetBody.safeParse(input);
    if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
    await friendOperations[operation](actor, parsed.data.friendId);
  }
  return {
    ...authentication,
    addFriend: (context, input) => mutate(context, input, "addFriend"),
    removeFriend: (context, input) => mutate(context, input, "removeFriend"),
    async getFriends(context) {
      const actor = await authentication.requireIdentity(context);
      return (await friendOperations.getFriends(actor)).map(toPublicUserDto);
    },
  };
}

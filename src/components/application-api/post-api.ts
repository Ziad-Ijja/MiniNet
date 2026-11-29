import { z } from "zod";
import { DomainError } from "@/architecture/errors/domain-error";
import type { PostContent } from "@/architecture/contracts/domain";
import type {
  FriendServices,
  PostServices,
  UserServices,
} from "@/architecture/ports/component-ports";
import { createFriendApi } from "./friend-api";
import { toPageDto, toPostDto } from "./dto";
import { normalizePageRequest } from "./pagination";
import type { PostRequests } from "./ports";

// Transport shape only; content/URL rules belong to PostManager.
const body = z
  .object({
    kind: z.enum(["TEXT", "IMAGE", "LINK"]),
    text: z.string().nullable(),
    url: z.string().nullable(),
  })
  .strict();

export function createPostApi(
  users: UserServices,
  friends: FriendServices,
  posts: PostServices,
): PostRequests {
  const existing = createFriendApi(users, friends);
  return {
    ...existing,
    async createPost(context, input) {
      const actor = await existing.requireIdentity(context);
      const parsed = body.safeParse(input);
      if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
      return toPostDto(
        await posts.createPost(actor, parsed.data as PostContent),
      );
    },
    async getFeed(context, page) {
      const actor = await existing.requireIdentity(context);
      return toPageDto(
        await posts.getFeed(actor, normalizePageRequest(page)),
        toPostDto,
      );
    },
  };
}

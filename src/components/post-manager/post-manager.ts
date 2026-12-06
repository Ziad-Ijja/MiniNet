import { z } from "zod";
import type {
  AuthenticatedActor,
  PageQuery,
  PostContent,
} from "@/architecture/contracts/domain";
import { DomainError } from "@/architecture/errors/domain-error";
import type {
  FriendLookup,
  PostServices,
} from "@/architecture/ports/component-ports";
import type { PostStorage } from "@/architecture/ports/storage.port";

const caption = z.string().trim().max(500).nullable();
const reference = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        /^(https?):\/\//i.test(value) &&
        !/[\s\u0000-\u001f\u007f]/u.test(value) &&
        ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  });
const content = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("TEXT"),
      text: z.string().trim().min(1).max(500),
      url: z.null(),
    })
    .strict(),
  z
    .object({ kind: z.literal("IMAGE"), text: caption, url: reference })
    .strict(),
  z.object({ kind: z.literal("LINK"), text: caption, url: reference }).strict(),
]);
const pagination = z
  .object({
    cursor: z.string().min(1).max(2048).nullable(),
    limit: z.number().int().min(1).max(50),
  })
  .strict();

export class PostManager implements PostServices {
  constructor(
    private readonly storage: PostStorage,
    private readonly friendLookup: FriendLookup,
  ) {}

  async createPost(actor: AuthenticatedActor, input: PostContent) {
    const parsed = content.safeParse(input);
    if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
    const value = parsed.data;
    return this.storage.posts.create(actor.user.id, {
      ...value,
      text: value.kind === "TEXT" ? value.text : value.text || null,
    } as PostContent);
  }

  async getFeed(actor: AuthenticatedActor, page: PageQuery) {
    if (!pagination.safeParse(page).success)
      throw new DomainError("VALIDATION_ERROR");
    // Every request re-resolves friendship membership, including later pages.
    const ids = await this.friendLookup.getFriendIds(actor.user.id);
    // The feed shows current friends' posts plus the actor's own posts, never
    // unrelated users' posts (not a global feed).
    const authors = [...new Set([...ids, actor.user.id])];
    // Storage validates cursor scope even for an empty friend set.
    return this.storage.posts.listByAuthorIds(authors, page);
  }
}

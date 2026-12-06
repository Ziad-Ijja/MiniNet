import { z } from "zod";
import type {
  AuthenticatedActor,
  PageQuery,
} from "@/architecture/contracts/domain";
import { DomainError } from "@/architecture/errors/domain-error";
import type { MessageServices } from "@/architecture/ports/component-ports";
import type { MessageStorage } from "@/architecture/ports/storage.port";

const identifier = z
  .string()
  .uuid()
  .transform((value) => value.toLowerCase());
const messageInput = z
  .object({ content: z.string().trim().min(1).max(2000) })
  .strict();
const pageInput = z
  .object({
    cursor: z.string().min(1).max(2048).nullable(),
    limit: z.number().int().min(1).max(50),
  })
  .strict();

export class MessageService implements MessageServices {
  constructor(private readonly storage: MessageStorage) {}

  private recipient(actor: AuthenticatedActor, value: string) {
    const parsed = identifier.safeParse(value);
    if (!parsed.success || parsed.data === actor.user.id.toLowerCase())
      throw new DomainError("VALIDATION_ERROR");
    return parsed.data;
  }

  async sendMessage(
    actor: AuthenticatedActor,
    recipientId: string,
    input: { content: string },
  ) {
    const recipient = this.recipient(actor, recipientId);
    const parsed = messageInput.safeParse(input);
    if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
    if (!(await this.storage.users.findById(recipient)))
      throw new DomainError("NOT_FOUND");
    // The only write target is the validated actor/recipient pair. A caller cannot
    // select another conversation or sender. Storage atomically resolves the pair.
    return (
      await this.storage.conversations.createWithFirstMessage({
        senderId: actor.user.id,
        recipientId: recipient,
        content: parsed.data.content,
      })
    ).message;
  }

  async getConversation(actor: AuthenticatedActor, otherUserId: string) {
    const recipient = this.recipient(actor, otherUserId);
    if (!(await this.storage.users.findById(recipient)))
      throw new DomainError("NOT_FOUND");
    return this.storage.conversations.findByPair(actor.user.id, recipient);
  }

  async getMessages(
    actor: AuthenticatedActor,
    conversationId: string,
    page: PageQuery,
  ) {
    const parsed = identifier.safeParse(conversationId);
    if (!parsed.success || !pageInput.safeParse(page).success)
      throw new DomainError("VALIDATION_ERROR");
    const conversation = await this.storage.conversations.findById(parsed.data);
    // Missing and private conversations share one result to avoid existence leaks.
    if (
      !conversation ||
      ![conversation.participantLowId, conversation.participantHighId].includes(
        actor.user.id,
      )
    )
      throw new DomainError("AUTHORIZATION_ERROR");
    return this.storage.messages.listByConversation(conversation.id, page);
  }

  async listConversations(actor: AuthenticatedActor, page: PageQuery) {
    if (!pageInput.safeParse(page).success)
      throw new DomainError("VALIDATION_ERROR");
    // Scope is always the validated actor: a caller cannot list another user's inbox.
    return this.storage.conversations.listForParticipant(actor.user.id, page);
  }
}

import { z } from "zod";
import type { ApplicationDependencies } from "@/architecture/ports/component-ports";
import { DomainError } from "@/architecture/errors/domain-error";
import { createPostApi } from "./post-api";
import {
  toConversationDto,
  toConversationSummaryDto,
  toMessageDto,
  toPageDto,
} from "./dto";
import { normalizePageRequest } from "./pagination";
import type { HttpRequests } from "./ports";

const input = z.object({ content: z.string() }).strict();

export function createApplicationApi(
  dependencies: ApplicationDependencies,
): HttpRequests {
  const existing = createPostApi(
    dependencies.userOperations,
    dependencies.friendOperations,
    dependencies.postOperations,
  );
  const messages = dependencies.messageOperations;
  return {
    ...existing,
    async sendMessage(context, recipientId, body) {
      const actor = await existing.requireIdentity(context);
      const parsed = input.safeParse(body);
      if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
      return toMessageDto(
        await messages.sendMessage(actor, recipientId, parsed.data),
      );
    },
    async getConversation(context, otherUserId) {
      const actor = await existing.requireIdentity(context);
      const conversation = await messages.getConversation(actor, otherUserId);
      return conversation ? toConversationDto(conversation) : null;
    },
    async getMessages(context, conversationId, page) {
      const actor = await existing.requireIdentity(context);
      return toPageDto(
        await messages.getMessages(
          actor,
          conversationId,
          normalizePageRequest(page),
        ),
        toMessageDto,
      );
    },
    async listConversations(context, page) {
      const actor = await existing.requireIdentity(context);
      return toPageDto(
        await messages.listConversations(actor, normalizePageRequest(page)),
        toConversationSummaryDto,
      );
    },
  };
}

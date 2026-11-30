import { notifyPartner } from '../../notifications/partnerNotifications';

export type ChatMessage = {
  id: string;
  from: 'partner' | 'support';
  text: string;
  at: string;
};

const threads = new Map<string, ChatMessage[]>();
const titles = new Map<string, string>();

function receive(ticketId: string, message: ChatMessage) {
  const thread = threads.get(ticketId) ?? [];
  thread.push(message);
  threads.set(ticketId, thread);
  const notice = {
    id: message.id,
    ticketId,
    title: titles.get(ticketId) ?? ticketId,
    text: message.text,
  };
  queueMicrotask(() => notifyPartner(notice));
}

export function messagesFor(ticketId: string, title: string) {
  titles.set(ticketId, title);
  const existing = threads.get(ticketId);
  if (existing) {
    return existing;
  }
  threads.set(ticketId, []);
  receive(ticketId, {
    id: `${ticketId}-welcome`,
    from: 'support',
    text: `This chat stays on ${ticketId}, ${title}. Send an update and we will keep the thread with this ticket.`,
    at: 'Just now',
  });
  return threads.get(ticketId) ?? [];
}

export function sendMessage(ticketId: string, text: string) {
  const thread = threads.get(ticketId) ?? [];
  thread.push({
    id: `${ticketId}-${Date.now()}`,
    from: 'partner',
    text,
    at: 'Just now',
  });
  threads.set(ticketId, thread);
  receive(ticketId, {
    id: `${ticketId}-reply-${Date.now()}`,
    from: 'support',
    text: `Received. We will continue with Test1 on ${ticketId}.`,
    at: 'Just now',
  });
  return [...(threads.get(ticketId) ?? [])];
}

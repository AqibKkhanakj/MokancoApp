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
  return [];
}

export function showFcmToken(ticketId: string, text: string) {
  const id = `${ticketId}-fcm`;
  const thread = (threads.get(ticketId) ?? []).filter(message => message.id !== id);
  thread.unshift({
    id,
    from: 'support',
    text,
    at: 'Just now',
  });
  threads.set(ticketId, thread);
  return [...thread];
}

export function sendMessage(ticketId: string, text: string, reply: string) {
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
    text: reply,
    at: 'Just now',
  });
  return [...(threads.get(ticketId) ?? [])];
}

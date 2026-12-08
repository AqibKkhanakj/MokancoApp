export type ChatMessage = {
  id: string;
  from: 'partner' | 'support';
  text: string;
  at: string;
};

const threads = new Map<string, ChatMessage[]>();

function isTokenNote(text: string) {
  return text.includes('FCM Token') || text.startsWith('Requesting notification permission');
}

export function messagesFor(ticketId: string, _title: string) {
  const existing = (threads.get(ticketId) ?? []).filter(message => !isTokenNote(message.text));
  threads.set(ticketId, existing);
  return [...existing];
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
  return [...thread];
}

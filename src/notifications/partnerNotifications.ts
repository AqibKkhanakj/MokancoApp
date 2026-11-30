export type PartnerNotification = {
  id: string;
  ticketId: string;
  title: string;
  text: string;
  read: boolean;
};

let items: PartnerNotification[] = [
  {
    id: 'default-chat',
    ticketId: 'TK-1019',
    title: 'Drive access request',
    text: 'New message on your ticket.',
    read: false,
  },
];
const listeners = new Set<() => void>();

function publish(next: PartnerNotification[]) {
  items = next;
  listeners.forEach(listener => listener());
}

export function subscribeNotifications(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getNotifications() {
  return items;
}

export function notifyPartner(notice: Omit<PartnerNotification, 'read'>) {
  publish([{ ...notice, read: false }, ...items]);
}

export function markNotificationRead(id: string) {
  publish(items.map(item => (item.id === id ? { ...item, read: true } : item)));
}

export function markNotificationsRead() {
  if (items.every(item => item.read)) {
    return;
  }
  publish(items.map(item => ({ ...item, read: true })));
}

import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../api/config';

let socket: Socket | null = null;
let activeToken = '';

export function getTicketSocket(token: string) {
  const nextToken = token.trim();
  if (!nextToken) {
    return null;
  }
  if (socket && activeToken === nextToken) {
    return socket;
  }
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = io(SOCKET_URL, {
    path: '/socket.io',
    auth: { token: nextToken },
    transports: ['websocket', 'polling'],
    reconnection: true,
  });
  activeToken = nextToken;
  return socket;
}

export function joinTicketRoom(token: string, ticketId: string) {
  const current = getTicketSocket(token);
  if (!current || !ticketId) {
    return () => undefined;
  }
  const join = () => {
    current.emit('join_ticket', { ticketId });
  };
  if (current.connected) {
    join();
  } else {
    current.once('connect', join);
  }
  return () => {
    current.off('connect', join);
    current.emit('leave_ticket', { ticketId });
  };
}

import { io } from 'socket.io-client';

const rawSocketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const SOCKET_URL = rawSocketUrl.trim().replace(/\/+$/, '');

export const createAdminSocket = (token) => {
  if (!token) return null;
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
};

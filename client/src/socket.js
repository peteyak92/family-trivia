import { io } from 'socket.io-client';

// In dev, Vite proxies /socket.io to localhost:3001.
// In production, the Express server serves both the app and Socket.io on the same origin.
const serverUrl = import.meta.env.PROD
  ? window.location.origin
  : 'http://localhost:3001';

const socket = io(serverUrl, { autoConnect: false });

export default socket;

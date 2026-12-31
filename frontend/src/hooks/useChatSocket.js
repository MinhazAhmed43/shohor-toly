import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { getAccessToken } from '../api/apiClient';
import * as api from '../services/chatService';

const URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

// One socket while the chat page is open
export default function useChatSocket(userId) {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;
    const s = io(URL, { auth: (done) => done({ token: getAccessToken() }) });
    let timer;
    // The server refused or closed us (usually an expired token):
    // any API call refreshes the token, then connect again
    const retry = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try { await api.conversations(1); } catch { /* try connecting anyway */ }
        s.connect();
      }, 2000);
    };
    s.on('connect_error', () => { if (!s.active) retry(); });
    s.on('disconnect', (reason) => { if (reason === 'io server disconnect') retry(); });
    setSocket(s);
    return () => {
      clearTimeout(timer);
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
    };
  }, [userId]);

  return socket;
}
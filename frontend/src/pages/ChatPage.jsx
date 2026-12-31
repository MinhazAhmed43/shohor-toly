import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import ChatWindow from '../components/chat/ChatWindow';
import { input, link, fail } from '../components/community/shared';
import useChatSocket from '../hooks/useChatSocket';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/chatService';

export default function ChatPage() {
  const { conversationId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const socket = useChatSocket(user?.id || user?._id);
  const [list, setList] = useState({ items: [], page: 1, pages: 1, loading: true, error: '' });
  const [search, setSearch] = useState('');
  const [found, setFound] = useState([]);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.conversations(page);
      setList((s) => ({
        items: page > 1 ? [...s.items.filter((a) => !res.data.some((b) => b._id === a._id)), ...res.data] : res.data,
        page, pages: res.pagination.pages, loading: false, error: ''
      }));
    } catch (e) {
      setList((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);
  const refresh = useCallback(() => load(1), [load]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('conversation:updated', refresh);
    socket.on('connect', refresh);
    return () => { socket.off('conversation:updated', refresh); socket.off('connect', refresh); };
  }, [socket, refresh]);

  // Search people to start a private chat (waits until typing stops)
  useEffect(() => {
    if (search.trim().length < 2) { setFound([]); return undefined; }
    let active = true;
    const timer = setTimeout(() => {
      api.searchUsers(search.trim()).then((r) => active && setFound(r.data)).catch(fail);
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  const start = async (userId) => {
    try {
      const { data } = await api.startPrivate(userId);
      setSearch('');
      navigate(`/chat/${data._id}`, { state: { info: data } });
      refresh();
    } catch (e) { fail(e); }
  };

  const info = list.items.find((c) => c._id === conversationId)
    || (conversationId && state?.info?._id === conversationId ? state.info : null);

  return (
    <div>
      <PageHeader title="Messages" breadcrumb="Messages"
        action={user?.role === 'admin' && <Link to="/chat/moderation" className={link}>Chat reports</Link>} />
      <div className="max-w-5xl mx-auto px-4 py-4 pb-20 grid md:grid-cols-[18rem_1fr] gap-4">
        <aside className={`space-y-2 ${conversationId ? 'hidden md:block' : ''}`}>
          <input aria-label="Search people" className={input} placeholder="Search neighbors to message"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          {found.map((p) => (
            <button key={p._id} className="block w-full text-left text-sm bg-blue-50 rounded-lg px-3 py-2"
              onClick={() => start(p._id)}>{p.name}</button>
          ))}
          {list.loading && [1, 2, 3].map((n) => <div key={n} className="h-14 rounded-xl bg-slate-100 animate-pulse" />)}
          {list.error && <p className="text-sm text-red-600">{list.error}</p>}
          {!list.loading && !list.error && !list.items.length && (
            <p className="text-sm text-slate-500">No conversations yet. Join a neighborhood to start.</p>
          )}
          {list.items.map((c) => (
            <Link key={c._id} to={`/chat/${c._id}`}
              className={`flex gap-2 items-center border rounded-xl px-3 py-2 ${c._id === conversationId ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'}`}>
              {c.other?.profileImage
                ? <img src={c.other.profileImage} alt="" className="w-9 h-9 rounded-full object-cover" />
                : <span className="w-9 h-9 shrink-0 rounded-full bg-slate-200 flex items-center justify-center">{c.neighborhood ? '👥' : c.other?.name?.[0]}</span>}
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold truncate">{c.neighborhood?.name || c.other?.name}</span>
                <span className="block text-xs text-slate-500 truncate">{c.lastMessage?.text || 'No messages yet'}</span>
              </span>
              {c.unread > 0 && c._id !== conversationId && (
                <span className="text-xs bg-blue-600 text-white rounded-full px-2">{c.unread > 99 ? '99+' : c.unread}</span>
              )}
            </Link>
          ))}
          {list.page < list.pages && <button className={link} onClick={() => load(list.page + 1)}>Load more</button>}
        </aside>
        {conversationId
          ? <ChatWindow key={conversationId} id={conversationId} info={info} socket={socket} user={user} onRead={refresh} />
          : <p className="hidden md:block text-center text-slate-500 py-20">Choose a conversation.</p>}
      </div>
    </div>
  );
}
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { startPrivate } from '../../services/chatService';

export default function ContactSellerButton({ item }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const name = item.type === 'service' ? 'Contact Provider' : 'Contact Seller';

  if (!isAuthenticated) return <Link to="/login" className="text-sm font-semibold text-blue-700">Log in to contact</Link>;
  if (!item.canContact) {
    return <p className="text-xs text-slate-500">You can message only when you share an approved neighborhood with this person and the listing is active.</p>;
  }
  const start = async () => {
    setBusy(true);
    try {
      const { data } = await startPrivate(item.owner._id);
      navigate(`/chat/${data._id}`, { state: { info: data } });
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };
  return <Button disabled={busy} onClick={start}>{name}</Button>;
}
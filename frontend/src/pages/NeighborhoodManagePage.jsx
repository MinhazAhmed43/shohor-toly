import { useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import MembershipPanel from '../components/neighborhood/MembershipPanel';
import ModerationPanel from '../components/community/ModerationPanel';
import ChatModerationPanel from '../components/chat/ChatModerationPanel';
import AdminStatsPanel from '../components/neighborhood/AdminStatsPanel';
import MarketplaceModeration from '../components/marketplace/MarketplaceModeration';
import { useAuth } from '../context/AuthContext';

export default function NeighborhoodManagePage() {
  const { id } = useParams();
  const { user } = useAuth();
  return (
    <div>
      <PageHeader title="Manage Neighborhood" subtitle="Review resident requests." breadcrumb="Local Admin" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <AdminStatsPanel neighborhoodId={id} />
        <MembershipPanel neighborhoodId={id} isMainAdmin={user?.role === 'admin'} />
        <ModerationPanel neighborhoodId={id} />
        <ChatModerationPanel neighborhoodId={id} />
        <MarketplaceModeration neighborhoodId={id} />
      </div>
    </div>
  );
}
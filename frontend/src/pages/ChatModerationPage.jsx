import PageHeader from '../components/common/PageHeader';
import ChatModerationPanel from '../components/chat/ChatModerationPanel';

export default function ChatModerationPage() {
  return (
    <div>
      <PageHeader title="Chat moderation" breadcrumb="Admin" />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <ChatModerationPanel />
      </div>
    </div>
  );
}
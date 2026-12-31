# Phase 15 Testing Checklist

Accounts: resident A and B (same neighborhood), pending user P, non-member N,
local admin L, local admin of another neighborhood L2, main admin M.
Tick a box only after you have run it yourself.

- [ ] 1. A opens the group chat; only one group exists per neighborhood
- [ ] 2. Approved member can send, edit and delete own message, react
- [ ] 3. P and N cannot open the group chat (also try the API in Postman)
- [ ] 4. A user in two neighborhoods sees two separate group chats
- [ ] 5. B receives A's message without refresh; online status changes
- [ ] 6. Messages are still there after refresh
- [ ] 7. Starting a private chat twice gives the same conversation
- [ ] 8. L, L2, M and N get 404 on A-B private messages
- [ ] 9. After B blocks A, neither can send; unblock restores it
- [ ] 10. A reports B's message; a second report returns 409
- [ ] 11. L sees only own neighborhood group reports; L2 gets 403; L sees no private report
- [ ] 12. M sees private and group reports; hide, restore, warn, dismiss work; history shows them
- [ ] 13. Unread counts clear on opening; one notification per conversation; "Open chat" works
- [ ] 14. Stop and start the backend: chat reconnects and missed messages appear; still works after 15+ minutes
- [ ] 15. With more than 30 messages, "Load older messages" works without duplicates
- [ ] 16. Without a token the API returns 401; A cannot edit B's message; suspended A stops receiving messages
- [ ] 17. Chat list and chat window work on a phone-size screen
- [ ] 18. Phase 13 (join, verify, local admin) and Phase 14 (posts, comments, polls, events, notices, reports) still work
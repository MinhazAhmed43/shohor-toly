# Testing checklist (বাংলা)

লাগবে: Main Admin, একটা Local Admin, দুইজন resident, দুইটা neighborhood (A ও B)।

- [ ] ১. **Member count:** A-তে একজনকে approve করো, সংখ্যা ১ বাড়বে। suspend করো, ১ কমবে।
- [ ] ২. **একাধিক membership:** একই user A ও B-তে join করুক। দুই জায়গায় আলাদা করে ১ বার গোনা হবে।
- [ ] ৩. **Directory permission:** logout বা pending user member list দেখতে পারবে না। approved member পারবে।
- [ ] ৪. **Privacy:** কেউ directory থেকে নিজেকে লুকালে তালিকায় থাকবে না। phone, email, address দেখা যাবে না।
- [ ] ৫. **Map:** neighborhood-এর জায়গা ঠিক স্থানে দেখাবে।
- [ ] ৬. **Marker filter:** category বদলালে শুধু সেই ধরনের marker থাকবে।
- [ ] ৭. **Activity:** নতুন post, help request দেখাবে। members-only জিনিস logout অবস্থায় দেখাবে না।
- [ ] ৮. **Notice approval:** resident suggest করলে approve-এর আগে official দেখাবে না।
- [ ] ৯. **Expiry ও archive:** মেয়াদ শেষ notice মূল তালিকা থেকে সরে archive-এ যাবে।
- [ ] ১০. **Public statistics:** সংখ্যাগুলো আসল data-র সাথে মেলাও।
- [ ] ১১. **Admin statistics:** pending, chart, help ও lost-found status, activity ঠিক আছে কিনা।
- [ ] ১২. **Main Admin:** platform statistics আর সব neighborhood দেখতে পারবে।
- [ ] ১৩. **Local Admin:** A-র admin B-র admin-stats খুললে 403 পাবে।
- [ ] ১৪. **Security:** A-র admin B-র map-এ জায়গা add বা delete করতে গেলে 403। A-র URL-এ B-র placeId দিয়ে delete করলে 404।
- [ ] ১৫. **Regression:** join, verification, feed, help, lost & found, polls, events, notices, group ও private chat, business directory, transport একবার করে চালাও।
- [ ] ১৬. **Build:** `frontend` ফোল্ডারে `npm run build` চালাও, কোনো error থাকবে না।
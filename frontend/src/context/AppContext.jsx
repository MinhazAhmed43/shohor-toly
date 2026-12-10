import { createContext, useContext, useState } from 'react';
import toast from 'react-hot-toast';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [selectedArea, setSelectedArea] = useState('All Narayanganj');
  const [savedBusinesses, setSavedBusinesses] = useState(['biz-1']);
  const [savedOffers, setSavedOffers] = useState(['off-1']);
  const [savedRoutes, setSavedRoutes] = useState(['tr-1']);
  const [savedEvents, setSavedEvents] = useState(['ev-1']);
  const [demoUser, setDemoUser] = useState({
    name: 'Monayem Islam',
    email: 'monayem@shohortoly.demo',
    role: 'user' // 'user' | 'merchant' | 'admin'
  });

  const toggleSaveItem = (type, id, label = 'Item') => {
    const map = {
      business: [savedBusinesses, setSavedBusinesses],
      offer: [savedOffers, setSavedOffers],
      route: [savedRoutes, setSavedRoutes],
      event: [savedEvents, setSavedEvents]
    };
    const [list, setter] = map[type];
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
      toast.success(`Removed ${label} from saved list`);
    } else {
      setter([...list, id]);
      toast.success(`Saved ${label} to your dashboard!`);
    }
  };

  return (
    <AppContext.Provider
      value={{
        selectedArea,
        setSelectedArea,
        savedBusinesses,
        savedOffers,
        savedRoutes,
        savedEvents,
        toggleSaveItem,
        demoUser,
        setDemoUser
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
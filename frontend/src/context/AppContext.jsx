import { createContext, useState, useCallback, useEffect } from 'react';
import { getPeriods } from '../api/periods';
import { useAuth } from '../hooks/useAuth';

export const AppContext = createContext(null);

let notifId = 0;

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [periods, setPeriods] = useState([]);
  const [activePeriod, setActivePeriod] = useState(null);
  const [periodsLoading, setPeriodsLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const refreshPeriods = useCallback(async (preferredId = null) => {
    if (!user) {
      setPeriods([]);
      setActivePeriod(null);
      return [];
    }

    setPeriodsLoading(true);
    try {
      const { data } = await getPeriods();
      const list = data.data || [];
      setPeriods(list);
      setActivePeriod((prev) => {
        const targetId = preferredId ?? prev?.id;
        if (targetId) {
          const matched = list.find((p) => p.id === targetId);
          if (matched) return matched;
        }
        return list[0] || null;
      });
      return list;
    } catch {
      return [];
    } finally {
      setPeriodsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshPeriods();
    } else {
      setPeriods([]);
      setActivePeriod(null);
    }
  }, [user, refreshPeriods]);

  const addNotification = useCallback(
    (message, type = 'success', duration = 4000) => {
      const id = ++notifId;
      setNotifications((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          setNotifications((prev) => prev.filter((n) => n.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        periods,
        periodsLoading,
        refreshPeriods,
        activePeriod,
        setActivePeriod,
        notifications,
        addNotification,
        removeNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

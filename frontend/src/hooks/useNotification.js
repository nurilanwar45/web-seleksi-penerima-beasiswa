import { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export function useNotification() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error(
      'useNotification harus digunakan di dalam AppProvider'
    );
  }
  return {
    notifications: context.notifications,
    addNotification: context.addNotification,
    removeNotification: context.removeNotification,
  };
}

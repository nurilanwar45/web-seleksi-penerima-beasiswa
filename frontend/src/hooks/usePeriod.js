import { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export function usePeriod() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('usePeriod harus digunakan di dalam AppProvider');
  }
  return {
    periods: context.periods,
    periodsLoading: context.periodsLoading,
    refreshPeriods: context.refreshPeriods,
    activePeriod: context.activePeriod,
    setActivePeriod: context.setActivePeriod,
  };
}

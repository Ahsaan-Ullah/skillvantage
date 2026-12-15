import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';

const SUCCESS = {
  accepted: 'Swap accepted. Generating your 4-week plan…',
  rejected: 'Request declined.',
  completed: 'Swap completed. Congratulations!',
};

/** Accept / reject / complete an exchange and (re)generate its AI plan — shared by the dashboard and the navbar bell. */
export function useExchangeActions() {
  const { user } = useAuth();
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);
  const [planningId, setPlanningId] = useState(null);

  async function plan(ex) {
    setPlanningId(ex.id);
    try {
      const res = await api.aiPlan(ex.id, user.id);
      if (res.fallback) toast.info(res.fallback);
      else toast.success('Your AI swap plan is ready.');
    } catch (err) {
      toast.error(err);
    } finally {
      setPlanningId(null);
    }
  }

  async function act(ex, status) {
    setBusyId(ex.id);
    try {
      await api.setExchangeStatus(ex.id, status, user.id);
      toast.success(SUCCESS[status]);
    } catch (err) {
      toast.error(err);
      return false;
    } finally {
      setBusyId(null);
    }
    // Accepting kicks off the AI swap plan.
    if (status === 'accepted') plan(ex);
    return true;
  }

  return { act, plan, busyId, planningId };
}

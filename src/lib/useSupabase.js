import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './supabase';
import { useAuth } from './AuthContext';

/* Monotonic counter — ensures every realtime channel name is globally unique,
   even when React 19 strict mode double-invokes effects. */
let channelCounter = 0;

/* Generic hook factory */
function useSupabaseQuery(table, select = '*', deps = []) {
  const { user } = useAuth();
  const [data,    setData]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchData = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      const { data: rows, error: err } = await supabase
        .from(table)
        .select(select)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (err) setError(err.message);
      else setData(rows || []);
    } catch (e) {
      setError(e?.message || 'Query failed');
    }
    setLoading(false);
  }, [user, table, select, ...deps]);  // eslint-disable-line

  // Keep a ref so the realtime callback always calls the latest version
  // without needing fetch in its dependency array.
  const fetchRef = useRef(fetchData);
  useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);

  // Initial data load
  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime subscription — only depends on user and table, NOT fetchData.
  // Uses fetchRef so it always calls the current fetch without re-subscribing.
  useEffect(() => {
    if (!user) return undefined;
    channelCounter += 1;
    const myCounter = channelCounter;
    let channel;
    try {
      channel = supabase
        .channel(`live-${table}-${user.id}-${myCounter}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table, filter: `user_id=eq.${user.id}` },
          () => fetchRef.current()
        )
        .subscribe();
    } catch (e) {
      console.warn(`[useSupabaseQuery] realtime subscribe failed for ${table}:`, e?.message);
    }
    return () => {
      if (channel) {
        try { supabase.removeChannel(channel); } catch (_) { /* ignore cleanup errors */ }
      }
    };
  }, [user?.id, table]);  // eslint-disable-line react-hooks/exhaustive-deps

  return { data, loading, error, refetch: fetchData };
}

/* ── Accounts ── */
export function useAccounts() {
  return useSupabaseQuery('accounts', '*');
}

/* ── Transactions ── */
export function useTransactions(accountId = null) {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      let q = supabase.from('transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      if (accountId) q = q.eq('account_id', accountId);
      const { data: rows, error: err } = await q;
      if (err) setError(err.message);
      else setData(rows || []);
    } catch (e) { setError(e?.message || 'Query failed'); }
    setLoading(false);
  }, [user, accountId]);

  const fetchRef = useRef(fetchData);
  useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!user) return undefined;
    channelCounter += 1;
    const myC = channelCounter;
    let channel;
    try {
      channel = supabase
        .channel(`live-transactions-${user.id}-${myC}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${user.id}` }, () => fetchRef.current())
        .subscribe();
    } catch (e) { console.warn('[useTransactions] realtime error:', e?.message); }
    return () => { if (channel) try { supabase.removeChannel(channel); } catch (_) {} };
  }, [user?.id]); // eslint-disable-line

  return { data, loading, error, refetch: fetchData };
}

/* ── Bills ── */
export function useBills() {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data: rows, error: err } = await supabase.from('bills').select('*').eq('user_id', user.id).order('due_date');
      if (err) setError(err.message);
      else setData(rows || []);
    } catch (e) { setError(e?.message || 'Query failed'); }
    setLoading(false);
  }, [user]);

  const fetchRef = useRef(fetchData);
  useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!user) return undefined;
    channelCounter += 1;
    const myC = channelCounter;
    let channel;
    try {
      channel = supabase
        .channel(`live-bills-${user.id}-${myC}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bills', filter: `user_id=eq.${user.id}` }, () => fetchRef.current())
        .subscribe();
    } catch (e) { console.warn('[useBills] realtime error:', e?.message); }
    return () => { if (channel) try { supabase.removeChannel(channel); } catch (_) {} };
  }, [user?.id]); // eslint-disable-line

  const addBill = async (bill) => {
    const { error: err } = await supabase.from('bills').insert({ ...bill, user_id: user.id });
    if (!err) fetchData();
    return { error: err };
  };

  const payBill = async (id) => {
    const { error: err } = await supabase.from('bills').update({ status: 'Paid' }).eq('id', id).eq('user_id', user.id);
    if (!err) fetchData();
    return { error: err };
  };

  return { data, loading, error, refetch: fetchData, addBill, payBill };
}

/* ── Standing Orders ── */
export function useStandingOrders() {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data: rows } = await supabase.from('standing_orders').select('*').eq('user_id', user.id).order('created_at');
      setData(rows || []);
    } catch (_) {}
    setLoading(false);
  }, [user]);

  const fetchRef = useRef(fetchData);
  useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!user) return undefined;
    channelCounter += 1;
    const myC = channelCounter;
    let channel;
    try {
      channel = supabase
        .channel(`live-standing-orders-${user.id}-${myC}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'standing_orders', filter: `user_id=eq.${user.id}` }, () => fetchRef.current())
        .subscribe();
    } catch (e) { console.warn('[useStandingOrders] realtime error:', e?.message); }
    return () => { if (channel) try { supabase.removeChannel(channel); } catch (_) {} };
  }, [user?.id]); // eslint-disable-line

  const addOrder = async (order) => {
    const { error } = await supabase.from('standing_orders').insert({ ...order, user_id: user.id });
    if (!error) fetchData();
    return { error };
  };

  const cancelOrder = async (id) => {
    const { error } = await supabase.from('standing_orders').update({ status: 'Cancelled' }).eq('id', id).eq('user_id', user.id);
    if (!error) fetchData();
    return { error };
  };

  return { data, loading, refetch: fetchData, addOrder, cancelOrder };
}

/* ── Cards ── */
export function useCards() {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data: rows } = await supabase.from('cards').select('*').eq('user_id', user.id);
      setData(rows || []);
    } catch (_) {}
    setLoading(false);
  }, [user]);

  const fetchRef = useRef(fetchData);
  useEffect(() => { fetchRef.current = fetchData; }, [fetchData]);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!user) return undefined;
    channelCounter += 1;
    const myC = channelCounter;
    let channel;
    try {
      channel = supabase
        .channel(`live-cards-${user.id}-${myC}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'cards', filter: `user_id=eq.${user.id}` }, () => fetchRef.current())
        .subscribe();
    } catch (e) { console.warn('[useCards] realtime error:', e?.message); }
    return () => { if (channel) try { supabase.removeChannel(channel); } catch (_) {} };
  }, [user?.id]); // eslint-disable-line

  const updateCard = async (id, updates) => {
    const { error } = await supabase.from('cards').update(updates).eq('id', id).eq('user_id', user.id);
    if (!error) fetchData();
    return { error };
  };

  const createCard = async (newCard) => {
    const { error } = await supabase.from('cards').insert({ ...newCard, user_id: user.id });
    if (!error) fetchData();
    return { error };
  };

  return { data, loading, refetch: fetchData, updateCard, createCard };
}

/* ── Payments (send a payment → insert transaction + debit account) ── */
export function useSendPayment() {
  const { user } = useAuth();

  const sendPayment = async ({ fromAccountId, payee, accountNumber, sortCode, amount, reference, paymentDate }) => {
    const numAmt = parseFloat(amount);

    // Debit the source account
    const { data: acc } = await supabase.from('accounts').select('balance').eq('id', fromAccountId).single();
    if (!acc) return { error: { message: 'Account not found' } };
    if (acc.balance < numAmt) return { error: { message: 'Insufficient funds' } };

    const { error: balErr } = await supabase
      .from('accounts')
      .update({ balance: (Number(acc.balance) || 0) - numAmt })
      .eq('id', fromAccountId);
    if (balErr) return { error: balErr };

    // Record transaction
    const { error: txErr } = await supabase.from('transactions').insert({
      user_id: user.id,
      account_id: fromAccountId,
      name: payee || 'Payment',
      reference: reference || null,
      amount: -numAmt,
      type: 'Sent',
      created_at: paymentDate || new Date().toISOString(),
    });

    return { error: txErr };
  };

  return { sendPayment };
}

/* ── Transfer between own accounts ── */
export function useTransfer() {
  const { user } = useAuth();

  const transfer = async ({ fromId, toId, amount, reference }) => {
    const numAmt = parseFloat(amount);

    const [{ data: from }, { data: to }] = await Promise.all([
      supabase.from('accounts').select('balance').eq('id', fromId).single(),
      supabase.from('accounts').select('balance').eq('id', toId).single(),
    ]);

    if (!from || !to) return { error: { message: 'Account not found' } };
    if (from.balance < numAmt) return { error: { message: 'Insufficient funds' } };

    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from('accounts').update({ balance: (Number(from.balance) || 0) - numAmt }).eq('id', fromId),
      supabase.from('accounts').update({ balance: (Number(to.balance) || 0) + numAmt }).eq('id', toId),
    ]);
    if (e1 || e2) return { error: e1 || e2 };

    await supabase.from('transactions').insert([
      { user_id: user.id, account_id: fromId, name: 'Transfer to account', reference: reference || null, amount: -numAmt, type: 'Sent' },
      { user_id: user.id, account_id: toId,   name: 'Transfer from account', reference: reference || null, amount: +numAmt, type: 'Received' },
    ]);

    return { error: null };
  };

  return { transfer };
}

/* ── Profile update ── */
export function useUpdateProfile() {
  const { user } = useAuth();

  const updateProfile = async (updates) => {
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    return { error };
  };

  return { updateProfile };
}

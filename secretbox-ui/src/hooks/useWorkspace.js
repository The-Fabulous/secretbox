import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, authConfig } from '../api';
import { CATEGORIES, categorize } from '../categories';
import { usernameFromToken } from '../utils/session';
import { compareItems, menuToJson } from '../utils/menu';
import { guestMenus, guestShops, guestAnalytics } from '../guest';
import { loadPublic, flattenMenu } from '../published';
import { compareMenus } from '../utils/compareMenus';
import { authErrorMessage } from '../utils/errors';
import { supabase, accountRedirectUrl, publicSignup } from '../supabase';

export default function useWorkspace() {
  const [isGuest, setIsGuest] = useState(() => sessionStorage.getItem('secretbox-guest') === 'true');
  const [token, setToken] = useState(() => isGuest || supabase ? '' : localStorage.getItem('token') || '');
  const [authBusy, setAuthBusy] = useState(false);
  const [authProvider, setAuthProvider] = useState(supabase ? 'email' : 'team');
  const [account, setAccount] = useState(null);
  const [staffScopes,setStaffScopes]=useState([]);
  useEffect(()=>{let active=true;setStaffScopes([]);if(account&&supabase)supabase.from('sb_staff').select('scope').then(({data,error})=>{if(active&&!error)setStaffScopes((data||[]).map(row=>row.scope));});return()=>{active=false};},[account?.id]);
  const [recovering, setRecovering] = useState(() => sessionStorage.getItem('secretbox-recovery') === 'true');
  const [accountReady, setAccountReady] = useState(!supabase);
  const [accountSigningOut, setAccountSigningOut] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const readOnly = isGuest || Boolean(account);
  const authRequest = useRef(null);
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [liveShops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(() => isGuest ? guestShops[0] || '' : '');
  const [liveMenu, setMenu] = useState({ items: [], updated_at: '' });
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuError, setMenuError] = useState('');
  const [activeView, setActiveView] = useState('catalog');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState({ key: '', dir: 'asc' });
  const [manualText, setManualText] = useState('');
  const [savingMenu, setSavingMenu] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [liveAnalytics, setAnalytics] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState('');
  const [publishedMenus,setPublishedMenus]=useState(null);
  useEffect(()=>{let active=true;loadPublic().then(p=>{if(!p||!active)return;const next={...guestMenus};for(const n of p.networks){if(!next[n.name])next[n.name]={items:[],updated_at:''};const row=p.menus.find(m=>m.network_id===n.id);if(row)next[n.name]={items:flattenMenu(row.document),updated_at:row.updated_at};}setPublishedMenus(next);}).catch(()=>{});return()=>{active=false};},[]);
  const currentMenus=publishedMenus||guestMenus;
  const shops = readOnly ? Object.keys(currentMenus).sort() : liveShops;
  const menu = readOnly ? currentMenus[selectedShop] || { items: [], updated_at: '' } : liveMenu;
  const publishedAnalytics=useMemo(()=>publishedMenus?compareMenus(publishedMenus):guestAnalytics,[publishedMenus]);
  const analytics = readOnly ? publishedAnalytics : liveAnalytics;

  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') {
        setAccountReady(true);
        if (!session && sessionStorage.getItem('secretbox-recovery') === 'true') {
          sessionStorage.removeItem('secretbox-recovery');
          setRecovering(false);
          setAuthMessage('This reset link has expired. Request a new one.');
        }
      }
      if (event === 'PASSWORD_RECOVERY' && session) {
        sessionStorage.setItem('secretbox-recovery', 'true');
        sessionStorage.removeItem('secretbox-guest');
        setIsGuest(false);
        setAuthProvider('email');
        setPassword('');
        setAuthMessage('');
        setRecovering(true);
      }
      if (event === 'SIGNED_OUT' && sessionStorage.getItem('secretbox-recovery') === 'true') {
        sessionStorage.removeItem('secretbox-recovery');
        setRecovering(false);
      }
      // Passive refreshes in another tab must not switch this guest workspace.
      if (sessionStorage.getItem('secretbox-guest') === 'true') return;
      const user = session?.user?.id && session.user.email_confirmed_at ? session.user : null;
      setAccount(user ? { id: user.id, email: user.email } : null);
      if (user) {
        localStorage.removeItem('token');
        setToken('');
        setSelectedShop(current => guestShops.includes(current) ? current : guestShops[0] || '');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const logout = useCallback(() => {
    authRequest.current?.abort();
    authRequest.current = null;
    setAuthBusy(false);
    sessionStorage.removeItem('secretbox-guest');
    setIsGuest(false);
    localStorage.removeItem('token');
    setToken('');
    setShops([]);
    setSelectedShop('');
    setMenu({ items: [], updated_at: '' });
    setMenuLoading(false);
    setAnalytics([]);
    setAnalyticsLoading(false);
    setChatMessages([]);
    setCategory('all');
    setSort({ key: '', dir: 'asc' });
    setActiveView('catalog');
    setUsername('');
    setPassword('');
    setAuthMessage('');
    setMenuError('');
    setAnalyticsError('');
    setChatError('');
    setChatInput('');
    setSearch('');
    setUpdateMessage('');
    setManualText('');
  }, []);

  async function signOutAccount() {
    if (!account) { logout(); return; }
    if (accountSigningOut) return;
    setAccountSigningOut(true);
    setAccountNotice('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setAccount(null);
      logout();
      setAuthProvider('email');
      setAuthMode('login');
    } catch {
      setAccountNotice('Could not sign out. Please try again.');
    } finally { setAccountSigningOut(false); }
  }

  function changeAuthProvider() {
    setAuthProvider(current => current === 'email' ? 'team' : 'email');
    setAuthMode('login');
    setUsername('');
    setPassword('');
    setAuthMessage('');
  }

  function continueAsGuest() {
    logout();
    sessionStorage.setItem('secretbox-guest', 'true');
    setIsGuest(true);
    setSelectedShop(guestShops[0] || '');
  }

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    api.get('/coffee-shops', authConfig(token))
      .then(({ data }) => {
        if (!current) return;
        const availableShops = data.shops || [];
        setShops(availableShops);
        setSelectedShop((selected) => (
          availableShops.includes(selected) ? selected : (availableShops[0] || '')
        ));
      })
      .catch((error) => {
        if (!current) return;
        if (error.response?.status === 401) logout();
        else setMenuError('Could not load cafes. Please try again later or sign out and continue as guest.');
        setMenuLoading(false);
      });
    return () => { current = false; };
  }, [token, logout]);

  useEffect(() => {
    if (!token || !selectedShop) return undefined;
    let current = true;
    api.get(`/menu/${encodeURIComponent(selectedShop)}`, authConfig(token))
      .then(({ data }) => {
        if (!current) return;
        const nextMenu = { items: data.items || [], updated_at: data.updated_at || '' };
        setMenu(nextMenu);
        setManualText(menuToJson(nextMenu.items));
      })
      .catch((error) => {
        if (!current) return;
        if (error.response?.status === 401) logout();
        else setMenuError('This cafe menu could not be loaded. Please try again.');
      })
      .finally(() => {
        if (current) setMenuLoading(false);
      });
    return () => { current = false; };
  }, [token, selectedShop, logout]);

  useEffect(() => {
    if (!token || activeView !== 'analytics') return undefined;
    let current = true;
    api.get('/analytics/compare', authConfig(token))
      .then(({ data }) => {
        if (current) setAnalytics(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (!current) return;
        if (error.response?.status === 401) logout();
        else setAnalyticsError('Price comparison is unavailable right now.');
      })
      .finally(() => {
        if (current) setAnalyticsLoading(false);
      });
    return () => { current = false; };
  }, [token, activeView, logout]);

  useEffect(() => {
    if (!token || activeView !== 'chat') return undefined;
    let current = true;
    const fetchMessages = () => {
      api.get('/chat', authConfig(token))
        .then(({ data }) => {
          if (current) setChatMessages(data.messages || []);
        })
        .catch((error) => {
          if (!current) return;
          if (error.response?.status === 401) logout();
          else setChatError('The team chat could not be reached.');
        });
    };
    fetchMessages();
    const timer = window.setInterval(fetchMessages, 5000);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [token, activeView, logout]);

  // Каждому напитку добавляем категорию, определённую по названию (см. categories.js).
  const categorizedItems = useMemo(
    () => (menu.items || []).map((item) => ({ ...item, category: categorize(item.name) })),
    [menu.items],
  );

  // Сколько напитков в каждой категории — показываем только те, что есть в меню этой кофейни.
  const categoryCounts = useMemo(() => {
    const counts = {};
    categorizedItems.forEach((item) => { counts[item.category] = (counts[item.category] || 0) + 1; });
    return counts;
  }, [categorizedItems]);

  const availableCategories = CATEGORIES.filter((entry) => categoryCounts[entry.id]);
  // Если выбранной категории нет в меню новой кофейни, показываем «All».
  const activeCategory = category === 'all' || categoryCounts[category] ? category : 'all';

  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const filtered = categorizedItems.filter((item) => (
      (activeCategory === 'all' || item.category === activeCategory)
      && item.name.toLocaleLowerCase().includes(query)
    ));
    if (!sort.key) return filtered;
    const factor = sort.dir === 'desc' ? -1 : 1;
    return [...filtered].sort((a, b) => {
      const result = compareItems(a, b, sort.key);
      const sizeMissing = sort.key === 'size' && (!a.size_ml || !b.size_ml);
      return sizeMissing ? result : result * factor;
    });
  }, [categorizedItems, activeCategory, search, sort]);

  function toggleSort(key) {
    // Клик по заголовку: по возрастанию → по убыванию → исходный порядок меню.
    setSort((current) => {
      if (current.key !== key) return { key, dir: 'asc' };
      if (current.dir === 'asc') return { key, dir: 'desc' };
      return { key: '', dir: 'asc' };
    });
  }

  function sortState(key) {
    if (sort.key !== key) return 'none';
    return sort.dir === 'asc' ? 'ascending' : 'descending';
  }

  const displayName = isGuest ? 'Guest' : account?.email || usernameFromToken(token);

  async function submitAuth(event) {
    event.preventDefault();
    if (authBusy) return;
    const mode = recovering ? 'reset' : authMode;
    const confirmation = new FormData(event.currentTarget).get('passwordConfirmation');
    if ((mode === 'register' && authProvider === 'email' || mode === 'reset') && confirmation !== password) {
      setAuthMessage('The passwords do not match.');
      return;
    }
    const controller = new AbortController();
    authRequest.current = controller;
    setAuthBusy(true);
    setAuthMessage('');
    const endpoint = authMode === 'login' ? '/login' : '/register';
    try {
      if (authProvider === 'email' && supabase) {
        if (mode === 'reset') {
          if (!account) { setAuthMessage('This reset link has expired. Request a new one.'); return; }
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
          if (signOutError) {
            setAuthMessage('Password changed. Sign out and sign in again when you are ready.');
            return;
          }
          logout();
          setRecovering(false);
          setAuthMode('login');
          setAuthMessage('Password updated. Sign in with your new password.');
          return;
        }
        if (mode === 'forgot') {
          const { error } = await supabase.auth.resetPasswordForEmail(username.trim(), { redirectTo: accountRedirectUrl() });
          if (error) throw error;
          if (controller.signal.aborted) return;
          setAuthMessage('If that email has an account, we sent a reset link. Open it in this browser.');
          return;
        }
        if (mode === 'register' && !publicSignup) return;
        const credentials = { email: username.trim(), password };
        const response = authMode === 'register'
          ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: accountRedirectUrl() } })
          : await supabase.auth.signInWithPassword(credentials);
        if (response.error) throw response.error;
        if (controller.signal.aborted) return;
        setPassword('');
        if (authMode === 'register' && !response.data.session) {
          setAuthMode('login');
          setAuthMessage('Check your email to confirm your account, then sign in.');
        }
        return;
      }
      const { data } = await api.post(endpoint, { username, password }, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (authMode === 'register') {
        setAuthMode('login');
        setPassword('');
        setAuthMessage(data.detail || 'Account created. Please sign in.');
        return;
      }
      if (typeof data.token !== 'string' || !data.token) {
        throw new Error('Invalid login response');
      }
      sessionStorage.removeItem('secretbox-guest');
      setIsGuest(false);
      localStorage.setItem('token', data.token);
      setMenuLoading(true);
      setMenuError('');
      setToken(data.token);
      setPassword('');
    } catch (error) {
      if (!controller.signal.aborted) setAuthMessage(authErrorMessage(error));
    } finally {
      if (authRequest.current === controller) {
        authRequest.current = null;
        setAuthBusy(false);
      }
    }
  }

  async function refreshMenu() {
    const { data } = await api.get(`/menu/${encodeURIComponent(selectedShop)}`, authConfig(token));
    const nextMenu = { items: data.items || [], updated_at: data.updated_at || '' };
    setMenu(nextMenu);
    setManualText(menuToJson(nextMenu.items));
  }

  async function saveMenu(contents) {
    if (isGuest || !token || !selectedShop) return;
    setSavingMenu(true);
    setUpdateMessage('');
    setMenuError('');
    try {
      await api.put(
        `/api/menus/${encodeURIComponent(selectedShop)}`,
        contents,
        { headers: { ...authConfig(token).headers, 'Content-Type': 'text/plain; charset=utf-8' } },
      );
      await refreshMenu();
      setUpdateMessage('Menu updated successfully.');
    } catch (error) {
      const detail = error.response?.data?.detail;
      setMenuError(typeof detail === 'string' ? detail : 'Update failed. Please try again.');
    } finally {
      setSavingMenu(false);
    }
  }

  async function importFile(event) {
    if (isGuest || !token) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const contents = await file.text();
    setManualText(contents);
    await saveMenu(contents);
    event.target.value = '';
  }

  async function sendChat(event) {
    event.preventDefault();
    if (isGuest || !token) return;
    const text = chatInput.trim();
    if (!text) return;
    setChatError('');
    try {
      await api.post('/chat', { text }, authConfig(token));
      setChatInput('');
      const { data } = await api.get('/chat', authConfig(token));
      setChatMessages(data.messages || []);
    } catch (error) {
      if (error.response?.status === 401) logout();
      else setChatError('Message could not be sent. Please try again.');
    }
  }

  const analyticsColumns = analytics.length
    ? ['Напиток', 'Объём', ...new Set(analytics.flatMap((row) => Object.keys(row))
      .filter((column) => !['Напиток', 'Объём', 'Разброс'].includes(column))), 'Разброс']
    : [];

  return {
    token, isGuest: readOnly, isVisitorGuest: isGuest, isCustomer: Boolean(account), staffScopes, accountReady, recovering,
    cancelRecovery: signOutAccount,
    accountSigningOut, accountNotice, emailAuthEnabled: Boolean(supabase), publicSignup, authProvider, changeAuthProvider,
    continueAsGuest, authBusy, displayName, logout: signOutAccount, authMode, username,
    password, authMessage, setUsername, setPassword, setAuthMode,
    setAuthMessage, submitAuth, shops, selectedShop, setMenuLoading,
    setMenuError, setSelectedShop, setSearch, setCategory, setUpdateMessage,
    visibleItems, menu, search, menuError, updateMessage,
    menuLoading: !readOnly && menuLoading, availableCategories, activeCategory, categoryCounts, sortState,
    toggleSort, sort, manualText, setManualText, savingMenu,
    importFile, saveMenu, analytics, analyticsError, analyticsLoading: !readOnly && analyticsLoading,
    analyticsColumns, chatError, chatMessages, sendChat, chatInput,
    setChatInput, activeView, setActiveView, setAnalyticsLoading, setAnalyticsError,
  };
}

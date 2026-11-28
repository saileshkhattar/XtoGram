import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { apiFetch, apiGet } from '../utils/api';
import type { UserTemplate, UserTemplateSnapshot } from '../components/tweet/templates/userTemplates';

export async function setDefaultTemplate(key: string, kind: import('../components/tweet/scene/types').TweetType) {
  await apiFetch('/api/user-templates/default', { method: 'PUT', body: JSON.stringify({ key, kind }) });
}

export function useUserTemplates() {
  const { isGuest } = useAuth();
  const [templates, setTemplates] = useState<UserTemplate[]>([]);
  const [loading, setLoading] = useState(!isGuest);

  const refresh = useCallback(async () => {
    if (isGuest) { setTemplates([]); setLoading(false); return; }
    setLoading(true);
    try { setTemplates(await apiGet('/api/user-templates')); } finally { setLoading(false); }
  }, [isGuest]);

  useFocusEffect(useCallback(() => { refresh().catch(() => setLoading(false)); }, [refresh]));

  const save = useCallback(async (name: string, snapshot: UserTemplateSnapshot) => {
    const created = await apiFetch('/api/user-templates', { method: 'POST', body: JSON.stringify({ name, snapshot }) });
    setTemplates((current) => [created, ...current]);
    return created as UserTemplate;
  }, []);

  const remove = useCallback(async (id: string) => {
    const confirmed = await new Promise<boolean>(resolve => Alert.alert('Delete template?', 'This removes the saved design from your library.', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }));
    if (!confirmed) return false;
    await apiFetch(`/api/user-templates/${id}`, { method: 'DELETE' });
    setTemplates((current) => current.filter((template) => template._id !== id));
    return true;
  }, []);

  const update = useCallback(async (id: string, snapshot: UserTemplateSnapshot) => {
    const updated = await apiFetch(`/api/user-templates/${id}`, { method: 'PUT', body: JSON.stringify({ snapshot }) });
    setTemplates((current) => current.map((template) => template._id === id ? updated : template));
    return updated as UserTemplate;
  }, []);

  return { templates, loading, refresh, save, update, remove };
}

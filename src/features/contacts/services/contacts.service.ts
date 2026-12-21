import { api } from '@/lib/api';

export interface Contact {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  avatarUrl: string | null;
  notes: string | null;
  metadata: Record<string, any>;
  blockedAt: string | null;
  channels: { id: string; channelId: string; externalId: string; channel: { id: string; type: string; name: string } }[];
  tags: { tag: { id: string; name: string; color: string } }[];
  conversations?: any[];
  _count?: { conversations: number };
  createdAt: string;
}

export interface BlockedContact {
  id: string;
  name: string | null;
  phone: string | null;
  avatarUrl: string | null;
  blockedAt: string;
  blockedByName: string | null;
  blockedReason: string | null;
  /** false = bloqueado só no BullQ; o WhatsApp ainda aceita mensagens. */
  blockedOnProvider: boolean;
}

export const contactsService = {
  async listBlocked(): Promise<BlockedContact[]> {
    const { data } = await api.get('/contacts/blocked');
    return data.data;
  },

  async blockInfo(id: string): Promise<{ blockedAt: string | null; isClient: boolean }> {
    const { data } = await api.get(`/contacts/${id}/block`);
    return data.data;
  },

  async block(
    id: string,
    payload: { reason?: string; confirmClient?: boolean } = {},
  ): Promise<{ blockedOnProvider: boolean }> {
    // O bloqueio passa pelo WhatsApp, que pode demorar mais que os 15s padrão.
    const { data } = await api.post(`/contacts/${id}/block`, payload, { timeout: 45000 });
    return data.data;
  },

  async unblock(id: string): Promise<void> {
    await api.delete(`/contacts/${id}/block`, { timeout: 45000 });
  },

  async list(params?: Record<string, string>): Promise<{
    contacts: Contact[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { data } = await api.get('/contacts', { params });
    return data.data;
  },

  async getById(id: string): Promise<Contact> {
    const { data } = await api.get(`/contacts/${id}`);
    return data.data;
  },

  async update(id: string, payload: Partial<Contact>): Promise<Contact> {
    const { data } = await api.patch(`/contacts/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/contacts/${id}`);
  },
};

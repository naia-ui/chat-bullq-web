'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  contactsService,
  type BlockedContact,
} from '@/features/contacts/services/contacts.service';
import { useOrgId } from '@/hooks/use-org-query-key';

export default function BlockedContactsPage() {
  const orgId = useOrgId();
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const { data: contacts = [], isLoading, error } = useQuery({
    queryKey: ['blocked-contacts', orgId],
    queryFn: () => contactsService.listBlocked(),
    retry: false,
  });

  const run = async (contact: BlockedContact, action: () => Promise<void>) => {
    setPendingId(contact.id);
    try {
      await action();
      queryClient.invalidateQueries({ queryKey: ['blocked-contacts'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Não foi possível concluir');
    } finally {
      setPendingId(null);
    }
  };

  const unblock = (contact: BlockedContact) =>
    run(contact, async () => {
      await contactsService.unblock(contact.id);
      toast.success('Contato desbloqueado');
    });

  const retry = (contact: BlockedContact) =>
    run(contact, async () => {
      const { blockedOnProvider } = await contactsService.block(contact.id);
      if (blockedOnProvider) toast.success('Bloqueado também no WhatsApp');
      else toast.warning('O WhatsApp ainda não confirmou o bloqueio');
    });

  const forbidden = (error as any)?.response?.status === 403;

  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Contatos bloqueados
      </h2>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Não conseguem escrever para o escritório nem acionam a IA. Para bloquear,
        clique com o botão direito na conversa ou use o botão em Contatos.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
          </div>
        ) : error ? (
          <p className="px-4 py-12 text-center text-sm text-zinc-500">
            {forbidden
              ? 'Só administradores podem ver e alterar os bloqueios.'
              : 'Erro ao carregar os contatos bloqueados.'}
          </p>
        ) : contacts.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Ban className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-700" />
            <p className="mt-3 text-sm text-zinc-500">Nenhum contato bloqueado</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {contacts.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {c.name || 'Sem nome'}
                    {c.phone && (
                      <span className="ml-2 font-normal text-zinc-500">{c.phone}</span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {new Date(c.blockedAt).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                    {c.blockedByName && ` por ${c.blockedByName}`}
                    {c.blockedReason && ` · ${c.blockedReason}`}
                  </p>
                  {!c.blockedOnProvider && (
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                      Bloqueado só no BullQ.{' '}
                      <button
                        type="button"
                        onClick={() => retry(c)}
                        disabled={pendingId === c.id}
                        className="underline disabled:opacity-50"
                      >
                        Tentar no WhatsApp
                      </button>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => unblock(c)}
                  disabled={pendingId === c.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {pendingId === c.id && <Loader2 className="h-3 w-3 animate-spin" />}
                  Desbloquear
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

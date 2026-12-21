'use client';

import { useEffect, useState } from 'react';
import { X, Loader2, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { contactsService } from '@/features/contacts/services/contacts.service';

interface Props {
  contact: { id: string; name: string | null; phone: string | null };
  open: boolean;
  onClose: () => void;
}

export function BlockContactDialog({ contact, open, onClose }: Props) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [confirmClient, setConfirmClient] = useState(false);
  const [blocking, setBlocking] = useState(false);

  const contactId = contact.id;
  const name = contact.name || contact.phone || 'este contato';

  const { data: info, isLoading, isError } = useQuery({
    queryKey: ['contact-block-info', contactId],
    queryFn: () => contactsService.blockInfo(contactId),
    enabled: open,
    staleTime: 0,
  });

  useEffect(() => {
    if (!open) return;
    setReason('');
    setConfirmClient(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !blocking) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, blocking]);

  if (!open) return null;

  const isClient = info?.isClient === true;
  const alreadyBlocked = !!info?.blockedAt;
  const canBlock = !!info && !alreadyBlocked && (!isClient || confirmClient);

  const handleBlock = async () => {
    if (!canBlock) return;
    setBlocking(true);
    try {
      const { blockedOnProvider } = await contactsService.block(contactId, {
        reason: reason.trim() || undefined,
        confirmClient: isClient ? confirmClient : undefined,
      });
      if (blockedOnProvider) {
        toast.success('Contato bloqueado');
      } else {
        toast.warning(
          'Bloqueado no BullQ, mas o WhatsApp não confirmou. Tente de novo em Configurações › Bloqueados.',
        );
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['blocked-contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao bloquear contato');
    } finally {
      setBlocking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={() => !blocking && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="block-contact-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
          <h2
            id="block-contact-title"
            className="flex items-center gap-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
          >
            <Ban className="h-4 w-4" />
            Bloquear contato
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={blocking}
            aria-label="Fechar"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-4">
          <p className="text-[13px] text-zinc-700 dark:text-zinc-300">
            <strong>{name}</strong> não poderá mais escrever para o escritório, e
            ninguém poderá responder por aqui. Se houver conversa, ela vai para os
            arquivados com todo o histórico. Dá para desbloquear em Configurações › Bloqueados.
          </p>

          {isLoading && (
            <p className="flex items-center gap-2 text-[12px] text-zinc-500">
              <Loader2 className="h-3 w-3 animate-spin" /> Verificando o contato…
            </p>
          )}
          {isError && (
            <p className="text-[12px] text-red-600 dark:text-red-400">
              Não foi possível verificar o contato. Feche e tente de novo.
            </p>
          )}
          {alreadyBlocked && (
            <p className="text-[12px] text-zinc-500">Este contato já está bloqueado.</p>
          )}
          {isClient && !alreadyBlocked && (
            <label className="flex cursor-pointer items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-[13px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <input
                type="checkbox"
                checked={confirmClient}
                onChange={(e) => setConfirmClient(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>Atenção: este contato é cliente do escritório.</strong>{' '}
                Quero bloquear mesmo assim.
              </span>
            </label>
          )}

          <div>
            <label
              htmlFor="block-reason"
              className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300"
            >
              Motivo (opcional)
            </label>
            <input
              id="block-reason"
              type="text"
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              disabled={blocking}
              placeholder="Ex.: propaganda"
              className="mt-1.5 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-base outline-none transition-colors placeholder:text-zinc-400 focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 lg:text-sm"
              autoFocus
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50/50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <button
            type="button"
            onClick={onClose}
            disabled={blocking}
            className="rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleBlock}
            disabled={blocking || !canBlock}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {blocking && <Loader2 className="h-3 w-3 animate-spin" />}
            Bloquear
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

/**
 * Thin wrapper around @base-ui/react Dialog, exposing a shadcn-compatible API:
 *   Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle,
 *   DialogDescription, DialogFooter, DialogClose
 */

import * as BaseDialog from '@base-ui/react/dialog';

// Re-export primitives under shadcn-compatible names
export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

export function DialogContent({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
      <BaseDialog.Popup
        className={[
          'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2',
          'w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl',
          'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
          'transition-all duration-200',
          className,
        ].join(' ')}
      >
        {children}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function DialogHeader({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5 p-6 pb-4">{children}</div>;
}

export function DialogTitle({ children }: { children: React.ReactNode }) {
  return (
    <BaseDialog.Title className="text-base font-semibold text-slate-900">
      {children}
    </BaseDialog.Title>
  );
}

export function DialogDescription({ children }: { children: React.ReactNode }) {
  return (
    <BaseDialog.Description className="text-sm text-slate-500">
      {children}
    </BaseDialog.Description>
  );
}

export function DialogFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4">
      {children}
    </div>
  );
}

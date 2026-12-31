"use client";
import { AlertDialog } from "radix-ui";
import { TriangleAlert } from "lucide-react";
import { Button } from "./ui/button";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

export function SuccessNotice({ text }: { text: string }) {
  useEffect(() => {
    toast.success(text, { id: "account-notice" });
  }, [text]);
  return null;
}

export function useConfirmAction(cancelLabel = "Hủy") {
  const [question, setQuestion] = useState<{
    text: string;
    action: string;
  } | null>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(
    () => () => {
      pending.current?.(false);
      pending.current = null;
    },
    [],
  );
  function confirmAction(text: string, action = "Xác nhận") {
    if (pending.current) return Promise.resolve(false);
    trigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    return new Promise<boolean>((resolve) => {
      pending.current = resolve;
      setQuestion({ text, action });
    });
  }
  function finish(accepted: boolean) {
    const resolve = pending.current;
    pending.current = null;
    setQuestion(null);
    resolve?.(accepted);
  }
  const confirmDialog = question && (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open) finish(false);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[80] bg-overlay/45" />
        <AlertDialog.Content
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            trigger.current?.focus();
          }}
          className="fixed top-1/2 left-1/2 z-[81] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-xl bg-background p-6 font-store text-foreground shadow-xl"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <TriangleAlert className="size-5" />
            </span>
            <AlertDialog.Title className="text-lg font-semibold">
              {question.action === "Xác nhận"
                ? "Xác nhận thao tác"
                : "Xác nhận " + question.action.toLowerCase()}
            </AlertDialog.Title>
          </div>
          <AlertDialog.Description className="mt-4 text-sm leading-6 wrap-anywhere whitespace-pre-line text-foreground/80">
            {question.text}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="outline" size="form">
                {cancelLabel}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button type="button" size="form" onClick={() => finish(true)}>
                {question.action}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
  return { confirmAction, confirmDialog };
}

export function showInvalidField(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const input = e.target as HTMLInputElement;
  if (
    input !==
    e.currentTarget.querySelector(
      "input:invalid,select:invalid,textarea:invalid",
    )
  )
    return;
  input.focus();
  const label =
    input.getAttribute("aria-label") ||
    input.labels?.[0]?.firstChild?.textContent?.replace("*", "").trim();
  const reason = input.validity.valueMissing
    ? "Vui lòng điền thông tin bắt buộc."
    : "Vui lòng kiểm tra định dạng và giá trị.";
  toast.error(label || reason, {
    description: label ? reason : undefined,
    id: "invalid-field",
  });
}

"use client";

import { useMutation } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { RESEND_SCHEDULE, type Assistantship } from "../graphql";
import type { AssistantshipEmailRecipient } from "../schema-types";

export type ResendTarget = {
  item: Assistantship;
  recipient: AssistantshipEmailRecipient;
};

export default function AssistantshipResendDialog({
  item, recipient, onClose,
}: ResendTarget & { onClose: () => void }) {
  const t = useTranslations("AssistantshipsPage");
  const [resend, { loading }] = useMutation(RESEND_SCHEDULE);
  const name = recipient === "STUDENT" ? item.assistantName : item.teacherName;

  async function send() {
    if (loading) return;
    const operation = resend({ variables: { id: item.id, recipient } }).then(({ data }) => {
      if (!data?.resendAssistantshipSchedule) throw new Error("SEND_FAILED");
    });
    toast.promise(operation, {
      loading: t("resend.sending"),
      success: t(`resend.sent.${recipient}`),
      error: () => t("resend.failed"),
    });
    await operation.then(onClose, onClose);
  }

  return (
    <Modal
      isOpen
      size="sm"
      title={t(`resend.action.${recipient}`)}
      closeLabel={t("form.close")}
      onClose={onClose}
      closeOnBackdropClick={!loading}
      closeOnEscape={!loading}
      showCloseButton={!loading}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="tertiary" disabled={loading} onClick={onClose}>{t("form.cancel")}</Button>
          <Button loading={loading} onClick={() => void send()}>
            {t(loading ? "resend.sending" : "resend.confirm")}
          </Button>
        </div>
      }
    >
      <p className="font-semibold">{item.courseName} · {item.semesterName}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {t(`resend.description.${recipient}`, { name: name ?? "" })}
      </p>
    </Modal>
  );
}

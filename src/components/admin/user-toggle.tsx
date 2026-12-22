"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setUserActiveAction } from "@/actions/admin";

export function UserActiveToggle({ userId, isActive }: { userId: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const toggle = () => {
    start(async () => {
      const res = await setUserActiveAction(userId, !isActive);
      if (res.ok) {
        toast.success(isActive ? "Account deactivated." : "Account activated.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <Button
      size="sm"
      variant={isActive ? "outline" : "primary"}
      className="rounded-full"
      loading={pending}
      onClick={toggle}
    >
      {isActive ? "Deactivate" : "Activate"}
    </Button>
  );
}

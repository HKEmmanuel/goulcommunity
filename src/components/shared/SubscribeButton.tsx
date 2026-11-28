"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface SubscribeButtonProps {
  pageType: "INSTITUTION" | "CLUB";
  pageId: string;
  initialSubscribed: boolean;
  size?: "sm" | "default" | "lg";
}

export default function SubscribeButton({
  pageType,
  pageId,
  initialSubscribed,
  size = "default",
}: SubscribeButtonProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [isSubscribed, setIsSubscribed] = useState(initialSubscribed);
  const [isPending, startTransition] = useTransition();

  if (!session) {
    return (
      <Button
        variant="default"
        size={size}
        onClick={() => router.push("/auth/connexion")}
        className="gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold"
      >
        <Bell size={15} />
        S&apos;abonner
      </Button>
    );
  }

  const handleToggle = () => {
    startTransition(async () => {
      try {
        if (isSubscribed) {
          const res = await fetch(
            `/api/subscriptions?pageType=${pageType}&pageId=${pageId}`,
            { method: "DELETE" }
          );
          if (!res.ok) throw new Error("Erreur lors du désabonnement");
          setIsSubscribed(false);
          toast.success("Désabonnement effectué");
        } else {
          const res = await fetch("/api/subscriptions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pageType, pageId }),
          });
          if (!res.ok) throw new Error("Erreur lors de l'abonnement");
          setIsSubscribed(true);
          toast.success("Abonnement activé ! Vous recevrez les actualités.");
        }
        router.refresh();
      } catch (err: any) {
        toast.error(err.message || "Une erreur est survenue");
      }
    });
  };

  if (isSubscribed) {
    return (
      <Button
        variant="outline"
        size={size}
        onClick={handleToggle}
        disabled={isPending}
        className="gap-2 group border-emerald-300 text-emerald-700 bg-emerald-50/60 hover:border-red-300 hover:text-red-700 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors"
      >
        {isPending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <>
            <Check size={15} className="group-hover:hidden" />
            <BellOff size={15} className="hidden group-hover:block" />
          </>
        )}
        <span className="group-hover:hidden">Abonné</span>
        <span className="hidden group-hover:block">Se désabonner</span>
      </Button>
    );
  }

  return (
    <Button
      variant="default"
      size={size}
      onClick={handleToggle}
      disabled={isPending}
      className="gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs"
    >
      {isPending ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <Bell size={15} />
      )}
      S&apos;abonner
    </Button>
  );
}

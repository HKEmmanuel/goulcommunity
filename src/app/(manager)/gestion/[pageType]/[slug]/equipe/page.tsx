"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Users, UserPlus, Trash2, Shield, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ROLE_LABELS, INSTITUTION_ROLES_HIERARCHY, CLUB_ROLES_HIERARCHY } from "@/lib/utils";
import { toast } from "sonner";

export default function ManagerEquipePage() {
  const params = useParams();
  const pageType = (params.pageType as string).toUpperCase() as "INSTITUTION" | "CLUB";
  const slug = params.slug as string;

  const [team, setTeam] = useState<any[]>([]);
  const [pageId, setPageId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [roleKey, setRoleKey] = useState(
    pageType === "INSTITUTION" ? "INSTITUTION_MANAGER" : "CLUB_MANAGER"
  );
  const [submitting, setSubmitting] = useState(false);

  const fetchTeam = async () => {
    try {
      // First resolve page id
      const pageRes = await fetch(
        pageType === "INSTITUTION"
          ? `/api/admin/institutions?slug=${slug}`
          : `/api/admin/institutions?clubSlug=${slug}`
      );
      // Or fetch via roles route directly if we get pageId
      // Let's get the team
      const res = await fetch(`/api/pages/${pageType.toLowerCase()}/${slug}/roles`);
      const data = await res.json();
      setTeam(data.team || []);
    } catch {
      // toast error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, [slug]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/pages/${pageType.toLowerCase()}/${slug}/roles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, roleKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(data.message || "Collaborateur ajouté avec succès");
      setInviteEmail("");
      fetchTeam();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'attribution du rôle");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      const res = await fetch(
        `/api/pages/${pageType.toLowerCase()}/${slug}/roles?userId=${userId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Erreur");
      toast.success("Rôle révoqué");
      fetchTeam();
    } catch {
      toast.error("Impossible de révoquer ce rôle");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Users size={24} className="text-[#202A8D]" />
          Gestion de l&apos;équipe et des accès
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Attribuez des rôles avec permissions spécifiques pour déléguer la gestion de cette page.
        </p>
      </div>

      <div className="p-4 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl flex items-start gap-3">
        <AlertCircle size={18} className="text-[#1D4ED8] shrink-0 mt-0.5" />
        <div className="text-xs text-[#202A8D] leading-relaxed">
          <strong>Règle de gouvernance GOULCOMMUNITY :</strong> Seul le responsable officiel ou un gestionnaire disposant expressément de la permission « Gérer les accès » peut ajouter un collaborateur. Les gestionnaires de club ne peuvent en aucun cas modifier l&apos;établissement de rattachement.
        </div>
      </div>

      {/* Invite Member */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <UserPlus size={18} className="text-[#F97316]" />
            Inviter un gestionnaire
          </CardTitle>
          <CardDescription>
            L&apos;utilisateur doit déjà posséder un compte actif sur GOULCOMMUNITY.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Email du collaborateur (ex: kofi@demo.tg)"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>
            <div className="w-full sm:w-80">
              <Select
                options={
                  pageType === "INSTITUTION"
                    ? INSTITUTION_ROLES_HIERARCHY.map((r) => ({
                        value: r.key,
                        label: r.label,
                      }))
                    : CLUB_ROLES_HIERARCHY.map((r) => ({
                        value: r.key,
                        label: r.label,
                      }))
                }
                value={roleKey}
                onChange={(e) => setRoleKey(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" loading={submitting} className="shrink-0">
              Attribuer l&apos;accès
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Team list */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-[#E2E8F0]">
          Collaborateurs actuels ({team.length})
        </h2>

        {team.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center italic">
            Aucun gestionnaire assigné en dehors des administrateurs généraux.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {team.map((member) => (
              <div key={member.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#202A8D] text-white flex items-center justify-center font-bold text-sm">
                    {member.user.firstName.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {member.user.firstName} {member.user.lastName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{member.user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-[#EFF6FF] text-[#202A8D]">
                    {ROLE_LABELS[member.role.key] || member.role.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemove(member.user.id)}
                    className="text-[#EF4444] hover:bg-[#FEF2F2]"
                    title="Révoquer l'accès"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

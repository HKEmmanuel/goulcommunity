import { requireSuperAdmin } from "@/lib/session";
import { adminApi } from "@/lib/api/endpoints";
import {
  Users,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  FileText,
  Activity,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: "Administration Centrale | GOULCOMMUNITY",
};

export default async function AdminPage() {
  await requireSuperAdmin();

  // Platform statistics and audit trail come from the API, which enforces the
  // SUPER_ADMIN restriction server-side.
  const { stats, auditLogs } = await adminApi.stats();

  const userCount = stats.users;
  const instCount = stats.institutions;
  const clubCount = stats.clubs;
  const postCount = stats.posts;
  const pendingVerif = stats.pendingVerifications;

  // `meta` is a JSON object in PostgreSQL; render it as text.
  const recentLogs = auditLogs.slice(0, 8).map((log) => ({
    ...log,
    meta: log.meta ? JSON.stringify(log.meta) : null,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck size={26} className="text-[#202A8D]" />
          Back-Office Général — GOULCOMMUNITY
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Supervision nationale (Togo), modération des contenus et gestion des vérifications officielles.
        </p>
      </div>

      {pendingVerif > 0 && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-[#EF4444]" size={20} />
            <div>
              <p className="text-sm font-bold text-[#991B1B]">
                {pendingVerif} établissement(s) en attente de vérification
              </p>
              <p className="text-xs text-[#B91C1C]">
                Des dossiers de certification nécessitent votre validation administrative.
              </p>
            </div>
          </div>
          <Link
            href="/admin/etablissements"
            className="text-xs font-bold px-3 py-1.5 bg-[#EF4444] text-white rounded-lg hover:bg-red-700"
          >
            Examiner
          </Link>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Utilisateurs</span>
            <Users size={18} className="text-[#202A8D]" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{userCount}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Établissements</span>
            <GraduationCap size={18} className="text-[#F97316]" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{instCount}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Clubs</span>
            <Sparkles size={18} className="text-[#22C55E]" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{clubCount}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Publications</span>
            <FileText size={18} className="text-[#3B82F6]" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{postCount}</p>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-[#E2E8F0] flex items-center gap-2">
          <Activity size={18} className="text-[#202A8D]" />
          Journal d&apos;audit des opérations sensibles
        </h2>

        {recentLogs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center italic">
            Aucun journal d&apos;activité récent.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{log.action}</span>
                  <span className="text-slate-500 dark:text-slate-400 ml-2">
                    par {log.actor ? `${log.actor.firstName} ${log.actor.lastName}` : "Système"}
                  </span>
                  {log.meta && (
                    <span className="text-[0.65rem] text-[#94A3B8] ml-2 font-mono">
                      {log.meta}
                    </span>
                  )}
                </div>
                <span className="text-[#94A3B8]">{formatDate(new Date(log.createdAt!), "dd/MM/yyyy HH:mm")}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

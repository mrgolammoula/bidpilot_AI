import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState, PageHeader, formatLabel } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';

export function AuditPage() {
  const { state } = useAppData();
  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const entityTypes = useMemo(
    () => Array.from(new Set(state.auditEvents.map((e) => e.entityType))).sort(),
    [state.auditEvents],
  );

  const filtered = useMemo(() => {
    return state.auditEvents.filter((e) => {
      if (entityFilter !== 'ALL' && e.entityType !== entityFilter) return false;
      const q = query.trim().toLowerCase();
      if (
        q &&
        !e.description.toLowerCase().includes(q) &&
        !e.action.toLowerCase().includes(q) &&
        !e.actor.toLowerCase().includes(q) &&
        !e.entityId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entityFilter, query, state.auditEvents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit History"
        description="Chronological log of actual mutations performed in this browser-local BidPilot AI workspace."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action, actor, description, or entity ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Entity Types</option>
          {entityTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching audit events"
          description="Try clearing search filters or perform actions in the workspace to generate events."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                    {new Date(evt.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">{evt.actor}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-navy-900 whitespace-nowrap">{formatLabel(evt.action)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {evt.entityType} · {evt.entityId}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{evt.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

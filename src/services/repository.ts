import { createSeedState } from '../data/seedData';
import type { BidPilotState } from '../types/domain';

export const STORAGE_KEY = 'bidpilot_ai_state_v1';

export function generateId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const REQUIRED_ARRAY_KEYS: Array<keyof BidPilotState> = [
  'organizations',
  'opportunities',
  'sourceDocuments',
  'requirements',
  'evaluationCriteria',
  'evidence',
  'eligibilityAssessments',
  'complianceRecords',
  'proposals',
  'proposalSections',
  'proposalVersions',
  'tasks',
  'evaluations',
  'amendmentAnalyses',
  'auditEvents',
];

export function validateStateSchema(input: unknown): { ok: true; state: BidPilotState } | { ok: false; error: string } {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'Imported JSON must be a single object.' };
  }
  if (typeof input.schemaVersion !== 'number' || input.schemaVersion !== 1) {
    return { ok: false, error: 'Unsupported or missing schemaVersion. Expected schemaVersion: 1.' };
  }
  for (const key of REQUIRED_ARRAY_KEYS) {
    if (!Array.isArray(input[key])) {
      return { ok: false, error: `Missing or invalid array field: "${key}".` };
    }
  }
  if ((input.organizations as unknown[]).length === 0) {
    return { ok: false, error: 'State must contain at least one organization.' };
  }
  const orgIds = new Set<string>();
  for (const org of input.organizations as unknown[]) {
    if (!isPlainObject(org) || typeof org.id !== 'string' || typeof org.name !== 'string') {
      return { ok: false, error: 'Every organization record must have string id and name fields.' };
    }
    orgIds.add(org.id);
  }
  const oppIds = new Set<string>();
  for (const opp of input.opportunities as unknown[]) {
    if (
      !isPlainObject(opp) ||
      typeof opp.id !== 'string' ||
      typeof opp.title !== 'string' ||
      typeof opp.organizationId !== 'string'
    ) {
      return { ok: false, error: 'Every opportunity record must have string id, title, and organizationId.' };
    }
    if (!orgIds.has(opp.organizationId)) {
      return { ok: false, error: `Opportunity "${opp.title}" references unknown organizationId "${opp.organizationId}".` };
    }
    oppIds.add(opp.id);
  }
  const evIds = new Set<string>();
  for (const ev of input.evidence as unknown[]) {
    if (!isPlainObject(ev) || typeof ev.id !== 'string' || typeof ev.title !== 'string' || typeof ev.organizationId !== 'string') {
      return { ok: false, error: 'Every evidence record must have string id, title, and organizationId.' };
    }
    if (!orgIds.has(ev.organizationId)) {
      return { ok: false, error: `Evidence "${ev.title}" references unknown organizationId "${ev.organizationId}".` };
    }
    evIds.add(ev.id);
  }
  const reqIds = new Set<string>();
  for (const req of input.requirements as unknown[]) {
    if (!isPlainObject(req) || typeof req.id !== 'string' || typeof req.opportunityId !== 'string') {
      return { ok: false, error: 'Every requirement must have string id and opportunityId.' };
    }
    if (!oppIds.has(req.opportunityId)) {
      return { ok: false, error: `Requirement "${req.id}" references missing opportunityId "${req.opportunityId}".` };
    }
    reqIds.add(req.id);
  }
  for (const comp of input.complianceRecords as unknown[]) {
    if (!isPlainObject(comp) || typeof comp.requirementId !== 'string' || !reqIds.has(comp.requirementId)) {
      return { ok: false, error: 'A compliance record references a missing requirementId.' };
    }
    if (Array.isArray(comp.evidenceIds)) {
      for (const id of comp.evidenceIds) {
        if (typeof id !== 'string' || !evIds.has(id)) {
          return { ok: false, error: `Compliance record references unknown evidenceId "${String(id)}".` };
        }
      }
    }
  }
  const propIds = new Set<string>();
  for (const prop of input.proposals as unknown[]) {
    if (!isPlainObject(prop) || typeof prop.id !== 'string' || typeof prop.opportunityId !== 'string' || !oppIds.has(prop.opportunityId)) {
      return { ok: false, error: 'A proposal references a missing opportunityId.' };
    }
    propIds.add(prop.id);
  }
  for (const sec of input.proposalSections as unknown[]) {
    if (!isPlainObject(sec) || typeof sec.proposalId !== 'string' || !propIds.has(sec.proposalId)) {
      return { ok: false, error: 'A proposal section references a missing proposalId.' };
    }
  }
  for (const task of input.tasks as unknown[]) {
    if (!isPlainObject(task) || typeof task.opportunityId !== 'string' || !oppIds.has(task.opportunityId)) {
      return { ok: false, error: 'A task references a missing opportunityId.' };
    }
  }
  return { ok: true, state: input as unknown as BidPilotState };
}

export function loadState(): { state: BidPilotState; warning: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveState(seed);
      return { state: seed, warning: null };
    }
    const parsed = JSON.parse(raw);
    const validated = validateStateSchema(parsed);
    if (!validated.ok) {
      return {
        state: createSeedState(),
        warning: `Stored browser data could not be validated (${validated.error}). Loaded fresh demonstration data in memory.`,
      };
    }
    return { state: validated.state, warning: null };
  } catch (err) {
    return {
      state: createSeedState(),
      warning: `Browser localStorage is unavailable (${err instanceof Error ? err.message : 'unknown error'}). Changes may not persist after refresh.`,
    };
  }
}

export function saveState(state: BidPilotState): { ok: true } | { ok: false; error: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to write to browser localStorage (quota exceeded or blocked).',
    };
  }
}

export function exportStateAsJson(state: BidPilotState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bidpilot-ai-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

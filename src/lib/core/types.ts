/**
 * Runtime JSON shapes (§11). Mirrors Go's runtime package field for
 * field; adapters parse JSON into these and validate with
 * {@link isRuntimeView} before rendering.
 */
export type PropertyKind =
  | 'string'
  | 'integer'
  | 'number'
  | 'boolean'
  | 'enum'
  | 'translation'
  | 'expression'
  | 'dataset'
  | 'field'
  | 'action';

export interface PropertyValue {
  kind: PropertyKind;
  value?: string | number | boolean;
  key?: string;
  source?: string;
  name?: string;
  path?: string;
}

export interface Binding {
  ref: string;
  mode: 'oneWay' | 'twoWay';
}

export interface ViewEvent {
  action: string;
}

export interface RuntimeNode {
  type: string;
  properties: Record<string, PropertyValue>;
  bindings: Record<string, Binding>;
  events: Record<string, ViewEvent>;
  children: RuntimeNode[];
}

export interface RuntimeView {
  schemaVersion: string;
  id: string;
  type: string;
  root: RuntimeNode;
}

/** Structural guard for JSON fetched at runtime. Rejects wrong shapes
 * early with a legible reason instead of crashing mid-render. */
export function isRuntimeView(v: unknown): v is RuntimeView {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  if (o['schemaVersion'] !== '1') return false;
  if (typeof o['id'] !== 'string' || typeof o['type'] !== 'string') return false;
  return isRuntimeNode(o['root']);
}

function isRuntimeNode(v: unknown): v is RuntimeNode {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o['type'] === 'string' &&
    isRecord(o['properties']) &&
    isRecord(o['bindings']) &&
    isRecord(o['events']) &&
    Array.isArray(o['children'])
  );
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

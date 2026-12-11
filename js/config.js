/**
 * FixMyWard Configuration (Aligns with Build Plan Section 4, 7.4, 14)
 */

export const CATEGORIES = {
  roads: { label: 'Roads', sla: 168, office: 'AEE Roads Sub-division', color: '#f59e0b', icon: '🛣️' },
  lighting: { label: 'Lighting', sla: 72, office: 'AEE Electrical', color: '#eab308', icon: '💡' },
  waste: { label: 'Waste', sla: 48, office: 'Health Inspector', color: '#10b981', icon: '🗑️' },
  drainage: { label: 'Drainage', sla: 48, office: 'AEE Drainage', color: '#3b82f6', icon: '🚰' },
  water: { label: 'Water', sla: 24, office: 'AEE Water Supply', color: '#06b6d4', icon: '💧' },
  parks: { label: 'Parks', sla: 168, office: 'Horticulture Officer', color: '#8b5cf6', icon: '🌳' }
};

export const WARDS = Array.from({ length: 10 }, (_, i) => `Ward ${i + 1}`);

export const CREWS = ['Crew A', 'Crew B', 'Crew C'];

export const CENTER = [16.4291, 74.5861];

export const SLA_HOURS = {
  roads: 168,
  lighting: 72,
  waste: 48,
  drainage: 48,
  water: 24,
  parks: 168
};

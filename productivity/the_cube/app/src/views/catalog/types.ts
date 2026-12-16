export type Confidence = 'verified' | 'review' | 'low';
export type CatalogType = 'entity' | 'metric' | 'relationship';

interface CatalogBase {
  id: string;
  type: CatalogType;
  name: string;
  confidence: Confidence;
  sources: string[];
  desc: string;
}

export interface CatalogEntity extends CatalogBase {
  type: 'entity';
}

export interface CatalogMetric extends CatalogBase {
  type: 'metric';
  relatedEntity: string;
}

export interface CatalogRelationship extends CatalogBase {
  type: 'relationship';
  nodeA: string;
  nodeB: string;
  joinKey: string;
}

export type CatalogItem = CatalogEntity | CatalogMetric | CatalogRelationship;

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  verified: 'Verified',
  review: 'Needs review',
  low: 'Low confidence',
};

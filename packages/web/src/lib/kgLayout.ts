import type { KGEntity, KGRelationship } from '@jarvis/shared';
import type { Node, Edge } from '@xyflow/react';

let elkInstance: any = null;

async function getELK() {
  if (!elkInstance) {
    const ELK = (await import('elkjs/lib/elk.bundled')).default;
    elkInstance = new ELK();
  }
  return elkInstance;
}

const BASE_SIZE = 60;
const MAX_SIZE = 120;

type FlowNode = Node<Record<string, unknown>>;

export async function computeKGLayout(
  entities: KGEntity[],
  relationships: KGRelationship[],
): Promise<{ nodes: FlowNode[]; edges: Edge[] }> {
  if (entities.length === 0) return { nodes: [], edges: [] };

  const maxMentions = Math.max(...entities.map((e) => e.mention_count), 1);

  const elkGraph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'force',
      'elk.force.iterations': '300',
      'elk.spacing.nodeNode': '80',
      'elk.padding': '[top=50,left=50,bottom=50,right=50]',
    },
    children: entities.map((entity) => {
      const scale = Math.min(entity.mention_count / maxMentions, 1);
      const size = BASE_SIZE + scale * (MAX_SIZE - BASE_SIZE);
      return {
        id: entity.id,
        width: size,
        height: size,
      };
    }),
    edges: relationships.map((rel) => ({
      id: rel.id,
      sources: [rel.source_entity_id],
      targets: [rel.target_entity_id],
    })),
  };

  const elk = await getELK();
  const layout = await elk.layout(elkGraph);

  const flowNodes: FlowNode[] = (layout.children || []).map((elkNode: any) => {
    const entity = entities.find((e) => e.id === elkNode.id)!;
    return {
      id: elkNode.id,
      type: 'kgNode',
      position: { x: elkNode.x || 0, y: elkNode.y || 0 },
      data: { ...entity } as Record<string, unknown>,
      style: { width: elkNode.width, height: elkNode.height },
    };
  });

  const edgeColors: Record<string, string> = {
    uses: '#8b5cf6',
    works_at: '#3b82f6',
    built_with: '#10b981',
    related_to: '#6366f1',
  };

  const flowEdges: Edge[] = relationships.map((rel) => ({
    id: rel.id,
    source: rel.source_entity_id,
    target: rel.target_entity_id,
    label: rel.label || rel.relationship_type,
    type: 'smoothstep',
    animated: rel.strength > 0.5,
    style: {
      stroke: edgeColors[rel.relationship_type] || '#6366f1',
      strokeWidth: 1 + rel.strength * 2,
      opacity: 0.4 + rel.strength * 0.6,
    },
    labelStyle: { fill: '#a1a1aa', fontSize: 11 },
  }));

  return { nodes: flowNodes, edges: flowEdges };
}

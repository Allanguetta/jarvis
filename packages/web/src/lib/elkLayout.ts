import type { CanvasNodeData, CanvasEdgeData } from '@jarvis/shared';
import type { Node, Edge } from '@xyflow/react';

let elkInstance: any = null;

async function getELK() {
  if (!elkInstance) {
    const ELK = (await import('elkjs/lib/elk.bundled')).default;
    elkInstance = new ELK();
  }
  return elkInstance;
}

const NODE_WIDTH = 280;
const NODE_HEIGHT = 160;

type FlowNode = Node<Record<string, unknown>>;

export async function computeLayout(
  nodes: CanvasNodeData[],
  edges: CanvasEdgeData[],
): Promise<{ nodes: FlowNode[]; edges: Edge[] }> {
  const elkGraph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'DOWN',
      'elk.spacing.nodeNode': '60',
      'elk.layered.spacing.nodeNodeBetweenLayers': '80',
      'elk.padding': '[top=40,left=40,bottom=40,right=40]',
    },
    children: nodes.map((node) => ({
      id: node.id,
      width: node.width || NODE_WIDTH,
      height: node.height || NODE_HEIGHT,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  };

  const elk = await getELK();
  const layout = await elk.layout(elkGraph);

  const flowNodes: FlowNode[] = (layout.children || []).map((elkNode: any) => {
    const originalNode = nodes.find((n) => n.id === elkNode.id)!;
    return {
      id: elkNode.id,
      type: 'canvasNode',
      position: { x: elkNode.x || 0, y: elkNode.y || 0 },
      data: { ...originalNode } as Record<string, unknown>,
      style: { width: elkNode.width, height: elkNode.height },
    };
  });

  const flowEdges: Edge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label || undefined,
    type: 'smoothstep',
    animated: true,
    style: { stroke: '#8b5cf6', strokeWidth: 2 },
    labelStyle: { fill: '#a1a1aa', fontSize: 12 },
  }));

  return { nodes: flowNodes, edges: flowEdges };
}

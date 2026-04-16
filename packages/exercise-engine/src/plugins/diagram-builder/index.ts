import { DiagramBuilderExerciseSchema } from '../../schemas/plugins/diagram-builder.schema.js';
import type { DiagramBuilderConfig, DiagramBuilderAnswer } from '../../schemas/plugins/diagram-builder.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { DiagramBuilderRenderer } from './DiagramBuilder.js';
import { gradeDiagramBuilder } from './grader.js';

export const DiagramBuilderPlugin: ExercisePlugin<DiagramBuilderConfig, DiagramBuilderAnswer> = {
  type: 'diagram-builder',
  displayName: 'Diagram Builder',
  description: 'Draw flowcharts, state machines, and ER diagrams by connecting nodes on a canvas.',
  schema: DiagramBuilderExerciseSchema as never,
  Renderer: DiagramBuilderRenderer,
  grader: gradeDiagramBuilder,
  samples: [
    {
      id: 'f6g7h8i9-0000-0000-0000-000000000001',
      type: 'diagram-builder',
      title: 'User Login Flowchart',
      instructions: 'Build a flowchart for user login. Connect the nodes to represent the correct flow.',
      config: {
        diagramType: 'flowchart',
        prompt: 'Create a login flowchart: Start → Enter Credentials → Validate → if valid: go to Dashboard, else: Show Error → Loop back.',
        availableNodes: [
          { id: 'start', label: 'Start', type: 'start' },
          { id: 'enter', label: 'Enter Credentials', type: 'process' },
          { id: 'validate', label: 'Validate?', type: 'decision' },
          { id: 'dashboard', label: 'Dashboard', type: 'end' },
          { id: 'error', label: 'Show Error', type: 'process' },
        ],
        requiredConnections: [
          { source: 'start', target: 'enter' },
          { source: 'enter', target: 'validate' },
          { source: 'validate', target: 'dashboard', label: 'valid' },
          { source: 'validate', target: 'error', label: 'invalid' },
          { source: 'error', target: 'enter' },
        ],
      },
      hints: [
        { level: 0, text: 'Start with the "Start" node and think about the sequential steps.' },
        { level: 1, text: 'After validation, there should be two paths: one for success, one for failure.' },
        { level: 2, text: 'The error path should loop back to "Enter Credentials" so the user can retry.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 2, estimatedMinutes: 5, topics: ['flowcharts', 'authentication', 'cs'], prerequisites: [] },
    },
    {
      id: 'f6g7h8i9-0000-0000-0000-000000000002',
      type: 'diagram-builder',
      title: 'TCP Connection State Machine',
      instructions: 'Build a simplified TCP state machine showing the three-way handshake.',
      config: {
        diagramType: 'state-machine',
        prompt: 'Model the TCP connection setup: CLOSED → SYN_SENT → ESTABLISHED.',
        availableNodes: [
          { id: 'closed', label: 'CLOSED', type: 'state' },
          { id: 'syn_sent', label: 'SYN_SENT', type: 'state' },
          { id: 'syn_recv', label: 'SYN_RECV', type: 'state' },
          { id: 'established', label: 'ESTABLISHED', type: 'state' },
        ],
        requiredConnections: [
          { source: 'closed', target: 'syn_sent', label: 'SYN' },
          { source: 'syn_sent', target: 'established', label: 'SYN-ACK+ACK' },
          { source: 'closed', target: 'syn_recv', label: 'SYN' },
          { source: 'syn_recv', target: 'established', label: 'ACK' },
        ],
      },
      hints: [
        { level: 0, text: 'Both the client and server go through distinct states during connection setup.' },
        { level: 1, text: 'The client sends SYN (CLOSED→SYN_SENT). The server receives SYN (CLOSED→SYN_RECV).' },
        { level: 2, text: 'Client path: CLOSED→SYN_SENT→ESTABLISHED. Server: CLOSED→SYN_RECV→ESTABLISHED.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 4, estimatedMinutes: 6, topics: ['networking', 'tcp', 'state-machines'], prerequisites: ['networking-basics'] },
    },
    {
      id: 'f6g7h8i9-0000-0000-0000-000000000003',
      type: 'diagram-builder',
      title: 'Library Database ER Diagram',
      instructions: 'Create an Entity-Relationship diagram for a simple library system.',
      config: {
        diagramType: 'er',
        prompt: 'Model: Books, Members, and Loans. A Member borrows many Books through Loans.',
        availableNodes: [
          { id: 'book', label: 'Book', type: 'entity' },
          { id: 'member', label: 'Member', type: 'entity' },
          { id: 'loan', label: 'Loan', type: 'entity' },
        ],
        requiredConnections: [
          { source: 'member', target: 'loan', label: 'makes' },
          { source: 'loan', target: 'book', label: 'for' },
        ],
      },
      hints: [
        { level: 0, text: 'An ER diagram shows entities (tables) and the relationships between them.' },
        { level: 1, text: 'A Loan is a relationship entity that connects a Member to a Book.' },
        { level: 2, text: 'Member → Loan (makes) → Book (for). The Loan table has foreign keys for both.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 5, topics: ['databases', 'er-diagrams', 'data-modeling'], prerequisites: [] },
    },
  ],
};

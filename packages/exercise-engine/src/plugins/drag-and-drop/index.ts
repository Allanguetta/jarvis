import { DragAndDropExerciseSchema } from '../../schemas/plugins/drag-and-drop.schema.js';
import type { DragAndDropConfig, DragAndDropAnswer } from '../../schemas/plugins/drag-and-drop.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { DragAndDropRenderer } from './DragAndDrop.js';
import { gradeDragAndDrop } from './grader.js';

export const DragAndDropPlugin: ExercisePlugin<DragAndDropConfig, DragAndDropAnswer> = {
  type: 'drag-and-drop',
  displayName: 'Drag & Drop',
  description: 'Match items, sequence steps, or categorize concepts by dragging them into zones.',
  schema: DragAndDropExerciseSchema as never,
  Renderer: DragAndDropRenderer,
  grader: gradeDragAndDrop,
  samples: [
    {
      id: 'b2c3d4e5-0000-0000-0000-000000000001',
      type: 'drag-and-drop',
      title: 'Classify Vertebrate Groups',
      instructions: 'Drag each animal into the correct vertebrate class.',
      config: {
        mode: 'categorize',
        items: [
          { id: 'salmon', label: 'Salmon' },
          { id: 'frog', label: 'Frog' },
          { id: 'eagle', label: 'Eagle' },
          { id: 'cobra', label: 'Cobra' },
          { id: 'dolphin', label: 'Dolphin' },
          { id: 'salamander', label: 'Salamander' },
        ],
        zones: [
          { id: 'fish', label: 'Fish' },
          { id: 'amphibian', label: 'Amphibian' },
          { id: 'reptile', label: 'Reptile' },
          { id: 'bird', label: 'Bird' },
          { id: 'mammal', label: 'Mammal' },
        ],
        correctMapping: {
          fish: ['salmon'],
          amphibian: ['frog', 'salamander'],
          reptile: ['cobra'],
          bird: ['eagle'],
          mammal: ['dolphin'],
        },
      },
      hints: [
        { level: 0, text: 'Think about whether each animal breathes with gills, lungs, or both.' },
        { level: 1, text: 'Amphibians are unique — they can live in water AND on land and have moist skin.' },
        { level: 2, text: 'Dolphins are warm-blooded, breathe air, and nurse their young — that makes them mammals.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 1, estimatedMinutes: 3, topics: ['biology', 'vertebrates', 'classification'], prerequisites: [] },
    },
    {
      id: 'b2c3d4e5-0000-0000-0000-000000000002',
      type: 'drag-and-drop',
      title: 'SQL Query Clause Order',
      instructions: 'Arrange the SQL clauses in the correct execution order.',
      config: {
        mode: 'sequence',
        items: [
          { id: 'from', label: 'FROM' },
          { id: 'where', label: 'WHERE' },
          { id: 'groupby', label: 'GROUP BY' },
          { id: 'having', label: 'HAVING' },
          { id: 'select', label: 'SELECT' },
          { id: 'orderby', label: 'ORDER BY' },
        ],
        zones: [
          { id: 'pos1', label: '1st', capacity: 1 },
          { id: 'pos2', label: '2nd', capacity: 1 },
          { id: 'pos3', label: '3rd', capacity: 1 },
          { id: 'pos4', label: '4th', capacity: 1 },
          { id: 'pos5', label: '5th', capacity: 1 },
          { id: 'pos6', label: '6th', capacity: 1 },
        ],
        correctMapping: {
          pos1: ['from'],
          pos2: ['where'],
          pos3: ['groupby'],
          pos4: ['having'],
          pos5: ['select'],
          pos6: ['orderby'],
        },
      },
      hints: [
        { level: 0, text: 'SQL clauses execute in a specific order that may differ from how you write them.' },
        { level: 1, text: 'FROM runs first to identify the table, WHERE filters rows before aggregation.' },
        { level: 2, text: 'Order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 4, topics: ['sql', 'databases'], prerequisites: ['basic-sql'] },
    },
    {
      id: 'b2c3d4e5-0000-0000-0000-000000000003',
      type: 'drag-and-drop',
      title: 'Match Historical Events to Centuries',
      instructions: 'Drag each event to its correct century.',
      config: {
        mode: 'match',
        items: [
          { id: 'magna-carta', label: 'Magna Carta signed' },
          { id: 'printing-press', label: 'Printing press invented' },
          { id: 'us-independence', label: 'US Independence' },
          { id: 'french-rev', label: 'French Revolution' },
        ],
        zones: [
          { id: 'c13', label: '13th Century' },
          { id: 'c15', label: '15th Century' },
          { id: 'c18a', label: '18th Century (early)' },
          { id: 'c18b', label: '18th Century (late)' },
        ],
        correctMapping: {
          c13: ['magna-carta'],
          c15: ['printing-press'],
          c18a: ['us-independence'],
          c18b: ['french-rev'],
        },
      },
      hints: [
        { level: 0, text: 'The 13th century = 1200s, 15th = 1400s, 18th = 1700s.' },
        { level: 1, text: 'Gutenberg invented the printing press around 1450.' },
        { level: 2, text: 'Magna Carta: 1215. Printing press: ~1450. US Independence: 1776. French Revolution: 1789.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 3, topics: ['history'], prerequisites: [] },
    },
  ],
};

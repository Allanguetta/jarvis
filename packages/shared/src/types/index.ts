// ==================== JARVIS Types ====================

export type MemoryType = 'episodic' | 'semantic' | 'procedural' | 'profile';

export interface Session {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources: SearchResult[] | null;
  created_at: string;
}

export interface SessionWithMessages extends Session {
  messages: Message[];
}

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  memory_type: MemoryType;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SearchResult {
  source: 'web' | 'memory' | 'document';
  title: string;
  content: string;
  url?: string;
  score?: number;
}

export interface ChatStreamEvent {
  type: 'delta' | 'sources' | 'session' | 'title' | 'canvas' | 'knowledge' | 'done' | 'error';
  data: string | SearchResult[] | { id: string } | { error: string } | CanvasData;
}

// ==================== Knowledge Graph Types ====================

export type KGEntityType = 'person' | 'technology' | 'concept' | 'place' | 'organization' | 'project' | 'event' | 'other';

export interface KGEntity {
  id: string;
  user_id: string;
  name: string;
  entity_type: KGEntityType;
  description: string;
  properties: Record<string, unknown>;
  mention_count: number;
  first_seen_at: string;
  last_seen_at: string;
}

export interface KGRelationship {
  id: string;
  source_entity_id: string;
  target_entity_id: string;
  relationship_type: string;
  label: string;
  strength: number;
  properties: Record<string, unknown>;
}

export interface KGSubgraph {
  entities: KGEntity[];
  relationships: KGRelationship[];
}

export interface KGExtractionResult {
  entities: Array<{ name: string; entity_type: KGEntityType; description: string }>;
  relationships: Array<{ source: string; target: string; type: string; label: string }>;
}

// ==================== StudyForge Content Block Types ====================

export type ContentBlockType = 'text' | 'key_term' | 'comparison' | 'callout' | 'diagram' | 'terminal' | 'knowledge_graph' | 'illustration' | 'mermaid' | 'algorithm_stepper' | 'concept_slider' | 'neural_network' | 'code_sandbox' | 'data_explorer' | 'math_visualizer' | 'quiz_widget';

export interface TextBlock {
  type: 'text';
  label?: string;
  markdown: string;
}

export interface KeyTermBlock {
  type: 'key_term';
  term: string;
  definition: string;
  example?: string;
}

export interface ComparisonBlock {
  type: 'comparison';
  title: string;
  items: Array<{ label: string; points: string[] }>;
}

export interface CalloutBlock {
  type: 'callout';
  variant: 'info' | 'warning' | 'tip' | 'example';
  title?: string;
  body: string;
}

export interface DiagramBlock {
  type: 'diagram';
  nodes: Array<{ id: string; label: string; description?: string; type: string }>;
  edges: Array<{ source: string; target: string; label: string }>;
}

export interface TerminalBlock {
  type: 'terminal';
  language: string;
  code: string;
  output?: string;
}

export type KGNodeType = 'concept' | 'process' | 'example' | 'input' | 'output' | 'component' | 'category';
export type KGLayout = 'hierarchy' | 'flow' | 'radial' | 'cluster';

export interface KnowledgeGraphBlock {
  type: 'knowledge_graph';
  title: string;
  layout: KGLayout;
  nodes: Array<{
    id: string;
    label: string;
    type: KGNodeType;
    description?: string;
    group?: string;
  }>;
  edges: Array<{
    source: string;
    target: string;
    label: string;
  }>;
}

export interface IllustrationBlock {
  type: 'illustration';
  caption: string;
  svg: string; // inline SVG markup, viewBox-based, no fixed width/height attrs
  alt?: string;
}

export interface MermaidBlock {
  type: 'mermaid';
  title?: string;
  code: string; // raw mermaid syntax (graph TD, sequenceDiagram, classDiagram, etc.)
}

// ==================== StudyForge Interactive Widget Block Types ====================

export interface AlgorithmStepperBlock {
  type: 'algorithm_stepper';
  algorithm: 'bubble_sort' | 'selection_sort' | 'insertion_sort' | 'binary_search' | 'merge_sort';
  initialArray?: number[];
  searchTarget?: number;
  title?: string;
}

export interface ConceptSliderBlock {
  type: 'concept_slider';
  concept: 'gradient_descent' | 'normal_distribution' | 'polynomial_fitting';
  title?: string;
}

export interface NeuralNetworkBlock {
  type: 'neural_network';
  layers?: number[];
  dataset?: 'xor' | 'circle' | 'spiral';
  title?: string;
}

export interface CodeSandboxBlock {
  type: 'code_sandbox';
  language: 'javascript' | 'python';
  starterCode: string;
  title?: string;
  description?: string;
}

export interface DataExplorerBlock {
  type: 'data_explorer';
  dataset: 'iris' | 'housing' | 'titanic';
  title?: string;
}

export interface MathVisualizerBlock {
  type: 'math_visualizer';
  equation: 'linear' | 'quadratic' | 'normal' | 'sigmoid';
  title?: string;
}

export interface QuizWidgetBlock {
  type: 'quiz_widget';
  questions: Array<{
    type: 'multiple_choice' | 'matching' | 'fill_blank' | 'ordering';
    question: string;
    options?: string[];
    pairs?: Array<{ left: string; right: string }>;
    answer?: string | string[];
    explanation?: string;
  }>;
  title?: string;
}

export type LessonPhaseTag = 'hook' | 'core' | 'retrieval' | 'connection';

export type ContentBlock = (TextBlock | KeyTermBlock | ComparisonBlock | CalloutBlock | DiagramBlock | TerminalBlock | KnowledgeGraphBlock | IllustrationBlock | MermaidBlock | AlgorithmStepperBlock | ConceptSliderBlock | NeuralNetworkBlock | CodeSandboxBlock | DataExplorerBlock | MathVisualizerBlock | QuizWidgetBlock) & {
  /** Optional lesson phase tag for structured micro-lessons */
  phase?: LessonPhaseTag;
};

export interface LessonContent {
  content_blocks: ContentBlock[];
  quiz_questions: Array<{
    type: 'multiple_choice' | 'true_false';
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }>;
}

// ==================== Canvas Types ====================

export type CanvasNodeType = 'idea' | 'research' | 'code' | 'memory' | 'web_result' | 'warning';

export interface CanvasNodeData {
  id: string;
  nodeType: CanvasNodeType;
  label: string;
  content: string;
  width?: number;
  height?: number;
  data?: Record<string, unknown>;
}

export interface CanvasEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  edgeType?: string;
}

export interface CanvasData {
  id: string;
  title: string;
  description?: string;
  nodes: CanvasNodeData[];
  edges: CanvasEdgeData[];
}

// ==================== Core (kept) ====================

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'down';
  version: string;
  uptime: number;
  services: {
    database: boolean;
    redis: boolean;
  };
}

export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'error';

export interface Document {
  id: string;
  user_id: string;
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  chunk_count: number;
  status: DocumentStatus;
  error_message: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  user_id: string;
  chunk_index: number;
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
  similarity?: number;
}

// ==================== Study Buddy Types ====================

export interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  xp: number;
  level: number;
  streak_days: number;
  longest_streak: number;
  last_study_date: string | null;
  daily_goal_minutes: number;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export type CourseSourceType = 'document' | 'topic' | 'url' | 'youtube';
export type CourseStatus = 'generating' | 'active' | 'completed' | 'archived';

export interface Course {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  source_type: CourseSourceType;
  source_refs: string[];
  status: CourseStatus;
  deadline: string | null;
  daily_minutes: number;
  total_concepts: number;
  completed_concepts: number;
  metadata: Record<string, unknown>;
  is_public: boolean;
  share_code: string | null;
  experience_level: string;
  learning_goal: string | null;
  cover_color: string;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}

export type TopicStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface Topic {
  id: string;
  course_id: string;
  user_id: string;
  title: string;
  description: string | null;
  order_index: number;
  status: TopicStatus;
  total_concepts: number;
  completed_concepts: number;
  created_at: string;
  updated_at: string;
}

export interface CourseWithTopics extends Course {
  topics: Topic[];
}

export interface Concept {
  id: string;
  topic_id: string;
  course_id: string;
  user_id: string;
  title: string;
  explanation: string;
  key_points: string[];
  order_index: number;
  difficulty: number;
  source_chunks: string[];
  created_at: string;
  updated_at: string;
}

export type QuestionType = 'multiple_choice' | 'fill_blank' | 'true_false' | 'matching';

export interface Question {
  id: string;
  concept_id: string;
  topic_id: string;
  course_id: string;
  user_id: string;
  question_type: QuestionType;
  question_text: string;
  options: string[];
  correct_answer: string;
  explanation: string | null;
  difficulty: number;
  created_at: string;
}

// ==================== Retrieval Practice ====================

export interface RetrievalPrompt {
  id: string;
  heading: string;
  description: string;
  concept_ids: string[];
}

export interface RetrievalPromptSet {
  id: string;
  topic_id: string;
  course_id: string;
  prompts: RetrievalPrompt[];
  created_at: string;
}

export interface RetrievalEvaluation {
  prompt_id: string;
  coverage_pct: number;
  recalled_concepts: string[];
  missed_concepts: string[];
  accuracy_issues: string[];
  feedback: string;
}

export interface RetrievalSession {
  id: string;
  user_id: string;
  topic_id: string;
  course_id: string;
  prompt_set_id: string;
  responses: Array<{ prompt_id: string; text: string }>;
  evaluations: RetrievalEvaluation[];
  total_coverage: number;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_practice_date: string;
  completed_at: string | null;
  created_at: string;
  // Joined fields
  topic_title?: string;
  course_title?: string;
}

export type StudySessionType = 'lesson' | 'quiz' | 'flashcard' | 'retrieval' | 'review' | 'chat';

export interface StudySession {
  id: string;
  user_id: string;
  course_id: string;
  session_type: StudySessionType;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  xp_earned: number;
  questions_answered: number;
  questions_correct: number;
  concepts_covered: string[];
  metadata: Record<string, unknown>;
}

export interface ConceptMastery {
  id: string;
  user_id: string;
  concept_id: string;
  course_id: string;
  mastery_level: number;
  times_studied: number;
  times_correct: number;
  times_incorrect: number;
  struggling: boolean;
  last_studied_at: string | null;
  created_at: string;
  updated_at: string;
}

export type DailyPlanStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface DailyPlan {
  id: string;
  user_id: string;
  plan_date: string;
  target_minutes: number;
  actual_minutes: number;
  target_concepts: string[];
  completed_concepts: string[];
  review_concepts: string[];
  status: DailyPlanStatus;
  created_at: string;
  updated_at: string;
}

export interface DailyPlanWithDetails extends DailyPlan {
  concepts: Array<Concept & { mastery?: ConceptMastery; topic_title: string }>;
}

export interface XPEvent {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  source_type: string;
  source_id: string | null;
  created_at: string;
}

// ==================== Magic Notes ====================

export interface MagicNoteDefinition {
  term: string;
  definition: string;
}

export interface MagicNoteFormula {
  name: string;
  formula: string;
  description?: string;
}

export interface MagicNoteConnection {
  concept_id: string;
  concept_title: string;
  relationship: string;
}

export interface MagicNote {
  id: string;
  user_id: string;
  concept_id: string;
  course_id: string;
  title: string;
  summary: string;
  key_points: string[];
  definitions: MagicNoteDefinition[];
  formulas: MagicNoteFormula[];
  connections: MagicNoteConnection[];
  cheat_sheet: string;
  annotations: string | null;
  review_flagged: boolean;
  flashcards_generated: boolean;
  generated_at: string;
  updated_at: string;
  // Joined fields
  concept_title?: string;
  course_title?: string;
  topic_title?: string;
}

// ==================== Request/Response Types ====================

export interface QuizRound {
  questions: Question[];
  topicId: string;
  topicTitle: string;
}

export interface AnswerResult {
  correct: boolean;
  correctAnswer: string;
  explanation: string | null;
  xpEarned: number;
  masteryDelta: number;
}

export interface SessionSummary {
  sessionId: string;
  duration: number;
  questionsAnswered: number;
  questionsCorrect: number;
  accuracy: number;
  xpEarned: number;
  conceptsLearned: string[];
  masteryUpdates: Array<{ conceptId: string; oldMastery: number; newMastery: number }>;
}

export type StreamEventType = 'start' | 'delta' | 'sources' | 'done' | 'error';

export interface StreamEvent {
  type: StreamEventType;
  data: string | { error: string };
  sessionId?: string;
}

export interface StudyChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ conceptTitle: string; chunkPreview: string }>;
  audioUrl?: string;
}

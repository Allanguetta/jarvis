import { SimulationExerciseSchema } from '../../schemas/plugins/simulation.schema.js';
import type { SimulationConfig, SimulationAnswer } from '../../schemas/plugins/simulation.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { SimulationRenderer } from './Simulation.js';
import { gradeSimulation } from './grader.js';

export const SimulationPlugin: ExercisePlugin<SimulationConfig, SimulationAnswer> = {
  type: 'simulation',
  displayName: 'Simulation',
  description: 'Set parameters, run a simulation, observe results, and answer reflection questions.',
  schema: SimulationExerciseSchema as never,
  Renderer: SimulationRenderer,
  grader: gradeSimulation,
  samples: [
    {
      id: 'j0k1l2m3-0000-0000-0000-000000000001',
      type: 'simulation',
      title: 'Predator-Prey Dynamics (Lotka-Volterra)',
      instructions: 'Adjust the birth and predation rates, run the simulation, and observe how predator and prey populations interact.',
      config: {
        simulationType: 'ecology',
        description: 'Simulate the Lotka-Volterra predator-prey model. Teal line = prey, coral line = predator.',
        parameters: [
          { id: 'birthRate', label: 'Prey Birth Rate', type: 'number', defaultValue: 0.1, min: 0.01, max: 0.5, step: 0.01 },
          { id: 'predationRate', label: 'Predation Rate', type: 'number', defaultValue: 0.02, min: 0.001, max: 0.1, step: 0.001 },
          { id: 'predatorDeath', label: 'Predator Death Rate', type: 'number', defaultValue: 0.3, min: 0.1, max: 0.8, step: 0.05 },
          { id: 'conversionRate', label: 'Energy Conversion', type: 'number', defaultValue: 0.01, min: 0.001, max: 0.05, step: 0.001 },
        ],
        stepLimit: 200,
        targetDescription: 'Observe oscillating population cycles',
        targetCondition: { oscillating: true },
        reflectionQuestions: [
          {
            id: 'r1',
            question: 'What pattern do you observe in the prey and predator populations over time?',
            expectedAnswer: 'Oscillating cycles where prey peaks before predator peaks, then both decline and recover',
          },
          {
            id: 'r2',
            question: 'What happens to the predator population if the prey birth rate is very low?',
            expectedAnswer: 'Predator population declines and may go extinct as prey decreases',
          },
        ],
      },
      hints: [
        { level: 0, text: 'Try running with default parameters first to observe the baseline behavior.' },
        { level: 1, text: 'Look for the classic oscillation: prey increases → predators increase → prey decreases → predators decrease → cycle repeats.' },
        { level: 2, text: 'With default parameters, you should see 5-10 oscillation cycles. The teal (prey) line leads the coral (predator) line.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 10, topics: ['ecology', 'differential-equations', 'simulation'], prerequisites: ['basic-calculus'] },
    },
    {
      id: 'j0k1l2m3-0000-0000-0000-000000000002',
      type: 'simulation',
      title: 'Projectile Motion',
      instructions: 'Set the launch angle and initial velocity, run the simulation, and observe the trajectory.',
      config: {
        simulationType: 'physics',
        description: 'Simulate a projectile launched from the ground. Observe how angle and velocity affect range and height.',
        parameters: [
          { id: 'angle', label: 'Launch Angle (°)', type: 'number', defaultValue: 45, min: 5, max: 85, step: 5 },
          { id: 'initialVelocity', label: 'Initial Velocity (m/s)', type: 'number', defaultValue: 20, min: 5, max: 50, step: 5 },
        ],
        stepLimit: 150,
        targetDescription: 'Achieve maximum horizontal range',
        targetCondition: { maxRange: true },
        reflectionQuestions: [
          {
            id: 'r1',
            question: 'At what angle did the projectile travel the farthest horizontal distance? Why?',
            expectedAnswer: '45 degrees gives maximum range because it balances horizontal and vertical velocity components equally',
          },
          {
            id: 'r2',
            question: 'What happens to the maximum height when you double the initial velocity?',
            expectedAnswer: 'Maximum height quadruples because height depends on velocity squared',
          },
        ],
      },
      hints: [
        { level: 0, text: 'Try different angles and observe which achieves the greatest horizontal distance.' },
        { level: 1, text: 'The angle of maximum range for a flat surface is 45°. This is because sin(2θ) is maximized at θ=45°.' },
        { level: 2, text: 'Range = (v² × sin(2θ)) / g. At 45°, sin(90°)=1, which maximizes the range formula.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 2, estimatedMinutes: 8, topics: ['physics', 'kinematics', 'projectile-motion'], prerequisites: ['trigonometry'] },
    },
    {
      id: 'j0k1l2m3-0000-0000-0000-000000000003',
      type: 'simulation',
      title: 'Population Growth Models',
      instructions: 'Compare exponential and logistic population growth by adjusting the growth rate and carrying capacity.',
      config: {
        simulationType: 'ecology',
        description: 'Observe how populations grow under different conditions. High birth rate with low predation mimics exponential growth.',
        parameters: [
          { id: 'birthRate', label: 'Birth Rate (r)', type: 'number', defaultValue: 0.2, min: 0.05, max: 0.5, step: 0.05 },
          { id: 'predationRate', label: 'Resource Competition', type: 'number', defaultValue: 0.001, min: 0, max: 0.02, step: 0.001 },
          { id: 'predatorDeath', label: 'Natural Death Rate', type: 'number', defaultValue: 0.05, min: 0.01, max: 0.3, step: 0.01 },
          { id: 'conversionRate', label: 'Conversion Rate', type: 'number', defaultValue: 0.001, min: 0, max: 0.01, step: 0.001 },
        ],
        stepLimit: 300,
        targetDescription: 'Observe S-curve (logistic) growth',
        targetCondition: { logisticGrowth: true },
        reflectionQuestions: [
          {
            id: 'r1',
            question: 'Describe the shape of the prey population growth curve when resource competition is high vs low.',
            expectedAnswer: 'With high competition the curve is S-shaped (logistic), plateauing at carrying capacity. With low competition it grows exponentially.',
          },
          {
            id: 'r2',
            question: 'What real-world factors limit population growth in nature?',
            expectedAnswer: 'Food availability, disease, predation, space, water, and other resources limit population growth in nature.',
          },
        ],
      },
      hints: [
        { level: 0, text: 'Set predation to 0 and resource competition to 0 to see exponential growth.' },
        { level: 1, text: 'Increase resource competition to see the population level off at a carrying capacity (S-shaped curve).' },
        { level: 2, text: 'Logistic growth = exponential growth limited by carrying capacity: dN/dt = rN(1 - N/K).' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 10, topics: ['ecology', 'population-dynamics', 'biology'], prerequisites: [] },
    },
  ],
};

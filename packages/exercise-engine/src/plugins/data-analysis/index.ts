import { DataAnalysisExerciseSchema } from '../../schemas/plugins/data-analysis.schema.js';
import type { DataAnalysisConfig, DataAnalysisAnswer } from '../../schemas/plugins/data-analysis.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { DataAnalysisRenderer } from './DataAnalysis.js';
import { gradeDataAnalysis } from './grader.js';

export const DataAnalysisPlugin: ExercisePlugin<DataAnalysisConfig, DataAnalysisAnswer> = {
  type: 'data-analysis',
  displayName: 'Data Analysis',
  description: 'Explore a dataset, answer insight questions, and create visualizations.',
  schema: DataAnalysisExerciseSchema as never,
  Renderer: DataAnalysisRenderer,
  grader: gradeDataAnalysis,
  samples: [
    {
      id: 'i9j0k1l2-0000-0000-0000-000000000001',
      type: 'data-analysis',
      title: 'Student Grade Distribution',
      instructions: 'Analyze the student grade data and answer the questions.',
      config: {
        dataset: {
          name: 'CS101 Final Grades',
          description: 'Grade distribution for 30 students in CS101',
          columns: [
            { name: 'student_id', type: 'number' },
            { name: 'score', type: 'number', description: 'Final exam score (0-100)' },
            { name: 'grade', type: 'string' },
            { name: 'section', type: 'string' },
          ],
          format: 'csv',
          data: `student_id,score,grade,section
1,92,A,AM
2,85,B,AM
3,78,C,PM
4,95,A,AM
5,62,D,PM
6,88,B,PM
7,71,C,AM
8,90,A,PM
9,55,F,AM
10,83,B,PM
11,97,A,AM
12,74,C,PM
13,68,D,AM
14,91,A,PM
15,79,C,AM`,
        },
        questions: [
          {
            id: 'q1',
            question: 'What is the approximate average score? Is it above or below 80?',
            expectedInsight: 'Average around 80, roughly half above and half below 80',
            requiredKeywords: ['average', '80'],
          },
          {
            id: 'q2',
            question: 'Which section (AM or PM) appears to perform better based on the data?',
            expectedInsight: 'AM section has slightly higher scores on average',
            requiredKeywords: ['AM', 'PM', 'section'],
          },
        ],
        availableChartTypes: ['bar', 'histogram', 'scatter'],
      },
      hints: [
        { level: 0, text: 'Calculate the sum of all scores and divide by the number of students.' },
        { level: 1, text: 'To compare sections, separate AM and PM rows and calculate each average.' },
        { level: 2, text: 'Average ≈ 80. AM section: look at IDs 1,2,4,7,9,11,13,15. PM: 3,5,6,8,10,12,14.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 8, topics: ['statistics', 'data-analysis'], prerequisites: [] },
    },
    {
      id: 'i9j0k1l2-0000-0000-0000-000000000002',
      type: 'data-analysis',
      title: 'E-Commerce Sales Patterns',
      instructions: 'Analyze quarterly sales data to identify trends.',
      config: {
        dataset: {
          name: 'Quarterly Sales 2023',
          description: 'Revenue by product category across 4 quarters',
          columns: [
            { name: 'quarter', type: 'string' },
            { name: 'category', type: 'string' },
            { name: 'revenue', type: 'number', description: 'Revenue in USD' },
            { name: 'units_sold', type: 'number' },
          ],
          format: 'csv',
          data: `quarter,category,revenue,units_sold
Q1,Electronics,45000,120
Q1,Clothing,22000,380
Q1,Books,8000,520
Q2,Electronics,52000,145
Q2,Clothing,31000,550
Q2,Books,9500,610
Q3,Electronics,48000,135
Q3,Clothing,41000,720
Q3,Books,7200,460
Q4,Electronics,71000,195
Q4,Clothing,58000,1020
Q4,Books,12000,780`,
        },
        questions: [
          {
            id: 'q1',
            question: 'Which category generates the most revenue overall? By how much does it lead?',
            expectedInsight: 'Electronics leads with the highest total revenue, significantly ahead of Clothing',
            requiredKeywords: ['electronics', 'revenue'],
          },
          {
            id: 'q2',
            question: 'Describe the Q4 trend compared to other quarters. What might explain this?',
            expectedInsight: 'Q4 shows the highest revenue across all categories, likely due to holiday shopping',
            requiredKeywords: ['Q4', 'holiday', 'increase'],
          },
        ],
        availableChartTypes: ['bar', 'line', 'scatter'],
      },
      hints: [
        { level: 0, text: 'Sum the revenue column for each category across all quarters.' },
        { level: 1, text: 'Electronics: 45K+52K+48K+71K = 216K. Compare to Clothing total.' },
        { level: 2, text: 'Electronics total ≈ $216K, Clothing ≈ $152K. Q4 spike = holiday season effect.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 8, topics: ['data-analysis', 'business', 'trends'], prerequisites: [] },
    },
    {
      id: 'i9j0k1l2-0000-0000-0000-000000000003',
      type: 'data-analysis',
      title: 'Climate Temperature Trends',
      instructions: 'Analyze the temperature data and identify climate patterns.',
      config: {
        dataset: {
          name: 'Global Temperature Anomalies',
          description: 'Average temperature anomaly (°C) relative to 1951-1980 baseline',
          columns: [
            { name: 'year', type: 'number' },
            { name: 'anomaly', type: 'number', description: 'Temperature anomaly in °C' },
            { name: 'smooth', type: 'number', description: '5-year smoothed anomaly' },
          ],
          format: 'csv',
          data: `year,anomaly,smooth
1970,-0.01,-0.02
1975,0.01,-0.01
1980,0.27,0.15
1985,0.12,0.18
1990,0.45,0.33
1995,0.39,0.40
2000,0.42,0.48
2005,0.68,0.58
2010,0.72,0.65
2015,0.90,0.82
2020,1.02,0.97
2023,1.17,1.10`,
        },
        questions: [
          {
            id: 'q1',
            question: 'Describe the overall trend in temperature anomaly from 1970 to 2023.',
            expectedInsight: 'Clear upward trend, anomaly increased from near zero to over 1°C — warming trend',
            requiredKeywords: ['increase', 'warming', 'trend'],
          },
          {
            id: 'q2',
            question: 'By approximately how many °C has the anomaly increased from 1970 to 2023?',
            expectedInsight: 'Anomaly increased by approximately 1.1-1.2°C over the period',
            requiredKeywords: ['1', '°C'],
          },
        ],
        availableChartTypes: ['line', 'scatter'],
      },
      hints: [
        { level: 0, text: 'Look at the anomaly values in 1970 vs 2023 to calculate the change.' },
        { level: 1, text: 'The 1970 anomaly is roughly 0°C. The 2023 anomaly is over 1°C.' },
        { level: 2, text: 'Change ≈ 1.17 - (-0.01) ≈ 1.18°C. The smooth column confirms a clear upward trend.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 1, estimatedMinutes: 6, topics: ['climate', 'data-analysis', 'trends'], prerequisites: [] },
    },
  ],
};

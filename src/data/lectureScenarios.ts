import type { LectureScenario } from '../types';

export const LECTURE_SCENARIOS: LectureScenario[] = [
  {
    id: 'databases',
    title: 'Database Architecture: Relational vs Non-Relational',
    subject: 'Computer Science',
    description: 'Demonstrates taxonomy breakdown into Relational & Non-relational, followed by sub-categories and database examples.',
    durationApprox: '35s',
    defaultLayout: 'tree',
    sentences: [
      {
        text: 'Today we are exploring Database Architecture.',
        pauseAfterMs: 1200,
        explanation: 'Establishes root topic node',
      },
      {
        text: 'There are 2 main types of database, relational and non-relational.',
        pauseAfterMs: 1500,
        explanation: 'Extracts primary taxonomy branches',
      },
      {
        text: 'Relational databases use structured tables and SQL schemas.',
        pauseAfterMs: 1300,
        explanation: 'Attaches properties to relational databases',
      },
      {
        text: 'Under relational databases, we have PostgreSQL and MySQL.',
        pauseAfterMs: 1400,
        explanation: 'Adds child database engine nodes',
      },
      {
        text: 'While non-relational databases store unstructured JSON documents and support key-value pairs.',
        pauseAfterMs: 1500,
        explanation: 'Attaches properties to non-relational branch',
      },
      {
        text: 'Under non-relational databases, examples include MongoDB and Redis.',
        pauseAfterMs: 1200,
        explanation: 'Adds NoSQL database examples',
      },
    ],
  },
  {
    id: 'ml-pipeline',
    title: 'Machine Learning Engineering Pipeline',
    subject: 'Data Science & AI',
    description: 'Demonstrates multi-stage sequential workflow and pipeline layout with directional flow arrows.',
    durationApprox: '30s',
    defaultLayout: 'flowchart',
    sentences: [
      {
        text: 'Let us walk through the end-to-end Machine Learning Pipeline.',
        pauseAfterMs: 1200,
      },
      {
        text: 'First we ingest raw training datasets, then we clean and preprocess data.',
        pauseAfterMs: 1400,
        explanation: 'Creates Steps 1 and 2',
      },
      {
        text: 'Next we train our deep neural network model, and after that we validate hyperparameter tuning.',
        pauseAfterMs: 1400,
        explanation: 'Creates Steps 3 and 4',
      },
      {
        text: 'Finally we deploy the inference endpoint to production with live monitoring.',
        pauseAfterMs: 1200,
        explanation: 'Completes pipeline step sequence',
      },
    ],
  },
  {
    id: 'monolith-vs-microservices',
    title: 'Monolithic Architecture vs Microservices',
    subject: 'System Design',
    description: 'Demonstrates side-by-side comparison matrix with contrasting feature nodes and tradeoffs.',
    defaultLayout: 'comparison',
    durationApprox: '32s',
    sentences: [
      {
        text: 'The difference between Monolith and Microservices is architectural decomposition.',
        pauseAfterMs: 1300,
      },
      {
        text: 'Monolith uses a single unified deployment, while Microservices features independently deployable services.',
        pauseAfterMs: 1500,
      },
      {
        text: 'Monolith provides simpler debugging, while Microservices supports isolated horizontal scaling.',
        pauseAfterMs: 1400,
      },
    ],
  },
  {
    id: 'climate-cause-effect',
    title: 'Climate Impact & Renewable Energy Transition',
    subject: 'Environmental Science',
    description: 'Demonstrates cause-and-effect chains with impact nodes and consequence links.',
    durationApprox: '28s',
    defaultLayout: 'tree',
    sentences: [
      {
        text: 'Excessive fossil fuel combustion causes greenhouse gas accumulation.',
        pauseAfterMs: 1300,
        explanation: 'Triggers cause-effect link',
      },
      {
        text: 'Greenhouse gas accumulation leads to ocean acidification, which results in coral bleaching.',
        pauseAfterMs: 1500,
        explanation: 'Chains multi-tier consequences',
      },
      {
        text: 'Categories of clean energy include solar power, wind turbines, and hydroelectric energy.',
        pauseAfterMs: 1400,
        explanation: 'Adds renewable taxonomy',
      },
    ],
  },
  {
    id: 'web-request-lifecycle',
    title: 'Full-Stack Web Request Lifecycle',
    subject: 'Web Engineering',
    description: 'Sequential walkthrough of DNS, TCP handshake, backend routing, and client rendering.',
    durationApprox: '28s',
    defaultLayout: 'flowchart',
    sentences: [
      {
        text: 'First the browser resolves the domain via DNS lookup, then it establishes a secure TLS connection.',
        pauseAfterMs: 1400,
      },
      {
        text: 'Next the API Gateway routes the request to our backend server, and finally the client browser renders the DOM tree.',
        pauseAfterMs: 1400,
      },
    ],
  },
];

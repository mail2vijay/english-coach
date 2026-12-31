'use strict';
// Course list for the Tech Tutor. The AI writes each lesson when it is first opened.

// review: which kind of work "Check my answer" expects for this course.
const course = (id, icon, title, topics, review = 'System design') => ({ id, icon, title, topics, review });

const COURSES = [
  course('java', '☕', 'Java', [
    'JVM, JDK and your first program', 'Variables, types and operators', 'Classes and objects', 'Inheritance and interfaces',
    'Exceptions', 'Collections', 'Generics', 'Lambdas and streams', 'Optional and records', 'Threads and synchronisation',
    'Concurrency utilities and virtual threads', 'Memory and garbage collection', 'JDBC', 'Testing with JUnit and Mockito',
    'Maven and Gradle', 'Design patterns in Java',
  ], 'Java code'),
  course('springboot', '🍃', 'Spring Boot', [
    'Dependency injection', 'Starters and auto-configuration', 'REST controllers', 'Validation and error handling',
    'Configuration and profiles', 'Spring Data JPA', 'Transactions', 'Security with OAuth2 and JWT', 'Testing Spring Boot apps',
    'Actuator and observability', 'Caching', 'Kafka messaging', 'Calling services with timeouts and retries',
    'Microservices with Spring Cloud', 'Performance tuning',
  ], 'Java code'),
  course('linux', '🐧', 'Linux', [
    'What is Linux and the shell', 'Files and directories', 'Permissions and ownership', 'Users and groups',
    'Searching and text processing', 'Pipes and redirection', 'Processes and signals', 'Services with systemd',
    'Installing packages', 'Disks and storage', 'Networking commands', 'SSH and remote work', 'Shell scripting',
    'Scheduling with cron', 'Logs and troubleshooting',
  ], 'Shell script'),
  course('firmware', '🔌', 'Firmware and embedded', [
    'What is firmware', 'Microcontrollers and memory', 'C for embedded systems', 'Registers and bit operations',
    'GPIO', 'Interrupts', 'Timers and PWM', 'ADC and DAC', 'UART, SPI and I2C', 'Real-time operating systems',
    'Bootloaders', 'Over-the-air updates', 'Debugging with JTAG', 'Low-power design', 'Firmware security',
  ], 'C or C++ code'),
  course('cpp', '⚙️', 'C and C++', [
    'First C program and compiling', 'Data types and control flow', 'Functions', 'Arrays and strings', 'Pointers',
    'Dynamic memory', 'Structures and files', 'C++ classes', 'Templates and the STL', 'RAII and smart pointers',
    'Concurrency in C++', 'Build tools and debugging',
  ], 'C or C++ code'),
  course('web', '🌍', 'Web and JavaScript', [
    'HTML and CSS', 'JavaScript basics', 'Functions and objects', 'The DOM and events', 'Promises and async',
    'TypeScript', 'React components and state', 'Node.js', 'Building REST APIs', 'Web security', 'Web performance',
  ], 'JavaScript code'),
  course('sql', '🗄️', 'SQL and databases', [
    'SELECT and filtering', 'Joins', 'Grouping and aggregates', 'Subqueries and common table expressions', 'Window functions',
    'Inserting and updating data', 'Normalisation', 'Indexes', 'Reading query plans', 'Transactions and locks',
    'PL/SQL basics', 'NoSQL databases',
  ], 'SQL query'),
  course('cloud', '☁️', 'Cloud and DevOps', [
    'Cloud basics', 'Azure core services', 'AWS core services', 'Virtual machines and serverless', 'Docker',
    'Kubernetes', 'Infrastructure as code with Terraform', 'Pipelines with Jenkins and GitHub Actions',
    'Secrets and identity', 'Monitoring and alerts', 'Cloud cost control',
  ]),
  course('dsa', '🧮', 'Data structures and algorithms', [
    'Big O notation', 'Arrays and strings', 'Linked lists', 'Stacks and queues', 'Hash tables', 'Recursion',
    'Sorting', 'Binary search', 'Trees', 'Heaps', 'Graphs', 'Dynamic programming',
  ], 'Java code'),
  course('ai', '🤖', 'AI and agents', [
    'Machine learning basics', 'How large language models work', 'Prompt engineering', 'Embeddings and vector search',
    'Retrieval augmented generation', 'Tool calling and agents', 'Multi-agent systems', 'Evaluating AI answers',
    'AI security and responsible use',
  ], 'System design'),
  course('design', '🧱', 'System design', [
    'What is system design', 'Functional and non-functional requirements', 'Capacity estimation',
    'Vertical and horizontal scaling', 'Load balancing', 'Caching', 'Content delivery networks',
    'SQL and NoSQL databases', 'Database indexing', 'Replication and sharding', 'CAP theorem and consistency',
    'REST, gRPC and GraphQL APIs', 'Message queues and publish-subscribe', 'Rate limiting',
    'Search systems', 'File and object storage', 'WebSockets and real-time updates',
  ]),
  course('architecture', '🏛️', 'System architecture', [
    'What a software architect does', 'Quality attributes and trade-offs', 'Layered architecture',
    'Hexagonal and clean architecture', 'Modular monolith', 'Microservices', 'Event-driven architecture',
    'Domain-driven design', 'CQRS and event sourcing', 'Serverless architecture', 'API gateway and service mesh',
    'C4 diagrams', 'Architecture decision records', 'Design patterns every architect should know',
  ]),
  course('solution', '🧭', 'Solution architecture', [
    'Role of a solution architect', 'Gathering requirements from business', 'Writing a solution design document',
    'Build or buy decisions', 'Choosing cloud services', 'Azure, AWS and Google Cloud compared',
    'Cost estimation and optimisation', 'Security and compliance in design', 'System integration patterns',
    'Legacy modernisation and migration', 'High availability and disaster recovery',
    'Presenting a design to stakeholders',
  ]),
  course('python', '🐍', 'Learn Python', [
    'Install Python and run your first program', 'Variables and data types', 'Strings', 'If conditions',
    'Loops', 'Functions', 'Lists and tuples', 'Dictionaries and sets', 'Comprehensions',
    'Reading and writing files', 'Errors and exceptions', 'Classes and objects', 'Modules, pip and virtual environments',
    'Type hints', 'Testing with pytest', 'Decorators', 'Generators', 'Async programming',
    'Calling web APIs', 'Building an API with FastAPI', 'Working with databases', 'Python clean code practices',
  ], 'Python code'),
  course('network', '🌐', 'Networking', [
    'OSI and TCP/IP models', 'IP addresses and subnets', 'DNS', 'TCP and UDP', 'HTTP and HTTPS',
    'TLS and certificates', 'Routers and switches', 'Firewalls and VPN', 'Proxies and load balancers',
    'Designing an office network', 'Cloud virtual networks', 'Network troubleshooting',
  ]),
  course('mobile', '📱', 'Mobile apps', [
    'Native, cross-platform or web app', 'Mobile app architecture (MVVM)', 'State management',
    'Offline support and sync', 'Login and secure storage', 'Push notifications', 'API design for mobile',
    'App performance and battery', 'Testing mobile apps', 'Releasing to app stores',
  ]),
  course('distributed', '🕸️', 'Distributed systems', [
    'Why distributed systems are hard', 'Timeouts, retries and backoff', 'Idempotency',
    'Consistency models', 'Consensus and Raft', 'Leader election', 'Distributed transactions',
    'Saga and outbox patterns', 'Partitioning and consistent hashing', 'Clocks and event ordering',
    'Circuit breaker and bulkhead', 'Delivery guarantees in messaging',
  ]),
  course('practices', '✅', 'Best practices', [
    'SOLID principles', 'Clean code', 'Code review', 'Git workflow', 'Testing strategy',
    'CI/CD pipelines', 'Docker and Kubernetes', 'Logging, metrics and tracing', 'SLOs and error budgets',
    'OWASP top security risks', 'Authentication and authorisation', 'Performance tuning', 'Incident handling',
  ]),
];

const SYSTEMS = [
  ['🛒', 'E-commerce website'], ['💬', 'Chat app like WhatsApp'], ['🔗', 'URL shortener'],
  ['🧾', 'Billing and payments system'], ['🍔', 'Food delivery app'], ['🎬', 'Video streaming service'],
  ['🚕', 'Ride sharing app'], ['🎟️', 'Ticket booking system'], ['📰', 'Social media feed'],
  ['🔔', 'Notification service'], ['🏦', 'Mobile banking app'], ['🌐', 'Office network for 500 people'],
];

// A method that works for any system. It needs no AI.
const DESIGN_STEPS = [
  ['Clarify the requirements', 'Who are the users? What must the system do? What is out of scope?'],
  ['Set quality goals', 'How fast, how available, how secure? What data must never be lost?'],
  ['Estimate the size', 'Users, requests per second, data per day, growth for two or three years.'],
  ['Define the APIs', 'What does each client call? What goes in and what comes out?'],
  ['Model the data', 'Main entities, relations, how they are read and written, which database fits.'],
  ['Draw the high-level design', 'Clients, gateway, services, databases, cache, queues and outside systems.'],
  ['Deep dive on the hard parts', 'Pick the two riskiest parts and design them in detail.'],
  ['Plan for failure', 'Single points of failure, timeouts, retries, backups and recovery.'],
  ['Secure and observe', 'Login, permissions, encryption, logs, metrics and alerts.'],
  ['Explain the trade-offs', 'What did you choose, what did you give up, and why?'],
];

const REVIEW_TYPES = [
  'Java code', 'Python code', 'JavaScript code', 'C or C++ code', 'Shell script', 'SQL query', 'Other code',
  'System design', 'Architecture document', 'API design',
];

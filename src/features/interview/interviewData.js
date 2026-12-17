import { daysFromNow } from '@/lib/utils';

export const INTERVIEW_MODES = [
  {
    id: 'technical',
    label: 'Technical',
    shortDesc: 'Core concepts, internals & debugging',
    description: 'Deep-dive technical questions tailored to your chosen engineering domain and experience tier.',
    focus: ['Concept accuracy', 'Trade-off analysis', 'Real-world examples'],
  },
  {
    id: 'hr',
    label: 'HR & Behavioral',
    shortDesc: 'STAR stories, teamwork & culture fit',
    description: 'Behavioral prompts evaluating communication clarity, ownership, conflict resolution, and growth mindset.',
    focus: ['STAR structure', 'Clarity & tone', 'Ownership & impact'],
  },
  {
    id: 'mixed',
    label: 'Mixed',
    shortDesc: 'Balanced technical + behavioral round',
    description: 'Simulates a real-world screening round alternating between domain technical questions and HR scenarios.',
    focus: ['Technical depth', 'Structured storytelling', 'Adaptability'],
  },
];

export const INTERVIEW_DOMAINS = [
  {
    id: 'Python',
    label: 'Python',
    tagline: 'Async, decorators, GIL, memory & idioms',
    popular: true,
  },
  {
    id: 'Java',
    label: 'Java',
    tagline: 'JVM, collections, concurrency & Spring',
    popular: true,
  },
  {
    id: 'AI/ML',
    label: 'AI/ML',
    tagline: 'Transformers, RAG, bias-variance & training',
    popular: true,
  },
  {
    id: 'Web Development',
    label: 'Web Development',
    tagline: 'React, browser internals, APIs & security',
    popular: true,
  },
  {
    id: 'DSA',
    label: 'DSA',
    tagline: 'Arrays, trees, graphs, DP & complexity',
    popular: true,
  },
  {
    id: 'System Design',
    label: 'System Design',
    tagline: 'Caching, queues, sharding & scalability',
    popular: false,
  },
  {
    id: 'SQL & Databases',
    label: 'SQL & Databases',
    tagline: 'Indexes, ACID, joins & query tuning',
    popular: false,
  },
];

export const DIFFICULTY_LEVELS = [
  {
    id: 'beginner',
    label: 'Beginner',
    badge: 'Foundational',
    description: 'Core definitions, standard patterns, and clear foundational reasoning.',
    tone: 'success',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    badge: 'Practical',
    description: 'Trade-offs, production debugging, performance, and scenario-based decisions.',
    tone: 'warning',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    badge: 'Senior / Deep Dive',
    description: 'Low-level internals, distributed edge cases, and architectural leadership.',
    tone: 'danger',
  },
];

export const QUESTION_BANK = [
  // ===================== PYTHON =====================
  {
    id: 'py_b1',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'What is the difference between a list and a tuple in Python, and when would you choose one over the other?',
    hint: 'Discuss mutability, memory overhead, hashability (dictionary keys), and semantic intent.',
    expectedKeywords: ['mutable', 'immutable', 'hashable', 'dictionary', 'memory', 'performance', 'key'],
    keyPoints: [
      'Lists are mutable (can append, remove, modify); tuples are immutable once created.',
      'Tuples have slightly lower memory overhead and faster iteration.',
      'Tuples containing immutable elements are hashable and can serve as dict keys or set elements.',
      'Use lists for homogeneous collections that change; tuples for fixed records or return values.',
    ],
    sampleAnswer:
      'In Python, the core difference is mutability: lists are mutable sequences whose size and elements can change in place, whereas tuples are immutable after creation. Because tuples are fixed, Python can allocate a single memory block for them, making them slightly more memory-efficient and faster to iterate. Additionally, a tuple of immutable items is hashable, so it can be used as a dictionary key or stored inside a set, which a list cannot. In practice, I use lists for homogeneous collections that grow or get filtered—like a list of active user IDs—and tuples for fixed heterogeneous records such as coordinates or multiple return values from a function.',
  },
  {
    id: 'py_b2',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Why is using a mutable default argument like `def add_item(item, items=[])` considered a bug in Python, and how do you fix it?',
    hint: 'Explain when Python evaluates default parameter expressions.',
    expectedKeywords: ['definition', 'once', 'shared', 'none', 'mutable', 'function', 'state'],
    keyPoints: [
      'Default argument values are evaluated once at function definition time, not on each call.',
      'Mutating the default list persists changes across subsequent calls.',
      'Fix by defaulting to `None` and creating a fresh list inside the function body.',
    ],
    sampleAnswer:
      'Python evaluates default parameter expressions only once when the `def` statement is executed, not each time the function is called. If the default is a mutable object like `[]` or `{}`, every call that omits that argument shares and mutates the exact same object in memory, causing unexpected state leaks between calls. The standard fix is to use `None` as the sentinel default (`def add_item(item, items=None):`) and initialize `if items is None: items = []` inside the function body so each invocation gets a clean list.',
  },
  {
    id: 'py_b3',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Explain how Python’s `with` statement (context managers) works and why it is preferred for handling files or database connections.',
    hint: 'Mention `__enter__`, `__exit__`, exception safety, and resource cleanup.',
    expectedKeywords: ['enter', 'exit', 'resource', 'exception', 'cleanup', 'close', 'protocol'],
    keyPoints: [
      'Context managers implement `__enter__` and `__exit__` (or use `@contextmanager`).',
      'Guarantees resource cleanup (closing files/connections) even if an exception occurs.',
      'Prevents resource leaks and replaces verbose try/finally boilerplate.',
    ],
    sampleAnswer:
      'The `with` statement automates setup and teardown using the context manager protocol (`__enter__` and `__exit__`). When entering the `with` block, `__enter__` acquires the resource and binds it to the `as` variable. Crucially, when leaving the block—whether normally or due to an exception—Python guarantees `__exit__` runs to close the file or release the database lock. This eliminates resource leaks and avoids repetitive `try...finally` blocks.',
  },
  {
    id: 'py_i1',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'How do Python generators differ from list comprehensions, and when do generators provide a significant advantage?',
    hint: 'Cover lazy evaluation, `yield`, memory footprint O(1) vs O(n), and single-pass iteration.',
    expectedKeywords: ['lazy', 'yield', 'memory', 'iterator', 'stream', 'large', 'single'],
    keyPoints: [
      'List comprehensions materialize all elements in memory at once; generators produce items lazily on demand.',
      'Generators use `yield` or `(x for x in ...)` and hold O(1) state between items.',
      'Ideal for large files, streaming logs, or infinite sequences, though they are single-pass.',
    ],
    sampleAnswer:
      'A list comprehension eagerly evaluates and stores the entire resulting list in memory, whereas a generator uses lazy evaluation (`yield` or generator expressions) to compute one item at a time on `next()`. That keeps memory usage constant—O(1)—even when processing multi-gigabyte log files or database cursors. The trade-off is that generators are single-pass iterators without random indexing, so I choose generators for streaming pipelines and large datasets, and lists when I need `len()`, slicing, or multiple passes.',
  },
  {
    id: 'py_i2',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Explain Python decorators and walk through a practical use case you would implement with one.',
    hint: 'Explain higher-order functions, `@wraps`, and an example like caching, auth, or timing.',
    expectedKeywords: ['function', 'wrapper', 'wraps', 'higher-order', 'closure', 'logging', 'cache', 'auth'],
    keyPoints: [
      'A decorator takes a callable and returns a wrapped callable without altering source code.',
      'Use `functools.wraps` to preserve the original function’s `__name__` and docstring.',
      'Common examples: timing/metrics, retry with backoff, caching, or route authorization.',
    ],
    sampleAnswer:
      'A decorator is a higher-order function that takes a function, wraps it with extra behavior inside a closure, and returns the wrapper. Using `@decorator` is syntactic sugar for `fn = decorator(fn)`. In production, I always apply `@functools.wraps(fn)` on the inner wrapper so metadata like `__name__` and docstrings stay intact for debugging and docs. A practical example is a retry decorator for flaky external HTTP calls that catches transient timeouts and retries with exponential backoff, keeping business logic clean and DRY.',
  },
  {
    id: 'py_a1',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'What is the Global Interpreter Lock (GIL) in CPython, and how do you architect Python services for CPU-bound vs I/O-bound concurrency?',
    hint: 'Compare `threading`, `asyncio`, `multiprocessing`, and C-extensions.',
    expectedKeywords: ['cpython', 'thread', 'cpu', 'io', 'multiprocessing', 'asyncio', 'mutex', 'process'],
    keyPoints: [
      'The GIL is a mutex in CPython allowing only one thread to execute Python bytecode at a time.',
      'I/O-bound tasks benefit from `asyncio` or `threading` because the GIL is released during I/O waits.',
      'CPU-bound parallelism requires `multiprocessing`, worker pools, or C/Rust extensions (e.g., NumPy) that release the GIL.',
    ],
    sampleAnswer:
      'The GIL is a mutex in CPython that ensures only one native thread executes Python bytecode at a time, protecting reference-counting memory management from race conditions. For I/O-bound workloads like calling databases or APIs, `asyncio` or `threading` still scales very well because threads release the GIL while waiting on network or disk I/O—I prefer `asyncio` for high-concurrency network services due to lower per-task memory overhead. For CPU-bound workloads like image processing or model inference, threads contend on the GIL, so I offload work to `multiprocessing` pools, separate worker queues like Celery, or C-backed libraries like NumPy that explicitly release the GIL during heavy computation.',
  },
  {
    id: 'py_a2',
    mode: 'technical',
    domain: 'Python',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'How does Python’s memory management and garbage collection work under the hood (reference counting vs cyclic GC)?',
    hint: 'Mention refcounting, cyclic references, generational GC, and `__slots__`.',
    expectedKeywords: ['reference', 'cycle', 'generational', 'gc', 'memory', 'slots', 'deallocate'],
    keyPoints: [
      'Primary mechanism is immediate reference counting (`sys.getrefcount`).',
      'Reference counting alone cannot reclaim reference cycles (e.g., A -> B -> A).',
      'Python pairs it with a generational cyclic garbage collector (generations 0, 1, 2).',
      'Optimization techniques include `__slots__` to avoid per-instance `__dict__` overhead.',
    ],
    sampleAnswer:
      'CPython primarily uses reference counting: every `PyObject` tracks how many references point to it, and as soon as the count hits zero, its memory is immediately reclaimed. However, reference counting fails when objects form reference cycles—for example, nodes pointing to each other—so CPython runs a secondary generational cyclic garbage collector across three generations (0, 1, 2) that periodically detects and breaks unreachable cycles. When building memory-intensive classes with millions of instances, I also use `__slots__` to eliminate the per-instance `__dict__` hash table and cut memory footprint substantially.',
  },

  // ===================== JAVA =====================
  {
    id: 'java_b1',
    mode: 'technical',
    domain: 'Java',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Explain the difference between `==` and `.equals()` in Java, and why overriding `hashCode()` matters when you override `equals()`.',
    hint: 'Cover reference equality vs value equality and hash-based collections like `HashMap`.',
    expectedKeywords: ['reference', 'value', 'contract', 'hashcode', 'hashmap', 'bucket', 'object'],
    keyPoints: [
      '`==` compares primitive values or object references (memory addresses); `.equals()` compares logical equality.',
      'Java’s contract requires equal objects to return the same `hashCode()`.',
      'Breaking this contract causes lookup failures in `HashMap` and `HashSet`.',
    ],
    sampleAnswer:
      'In Java, `==` checks reference equality for objects—meaning whether two variables point to the exact same instance on the heap—whereas `.equals()` checks logical value equality. Whenever I override `equals()` on a class, I must also override `hashCode()` because collections like `HashMap` and `HashSet` first use `hashCode()` to locate a bucket before calling `equals()`. If two logically equal objects produce different hash codes, a `HashMap` will look in the wrong bucket and fail to find the key.',
  },
  {
    id: 'java_b2',
    mode: 'technical',
    domain: 'Java',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'What is the difference between an `interface` and an `abstract class` in modern Java?',
    hint: 'Include multiple implementation, state/constructors, and `default` methods since Java 8.',
    expectedKeywords: ['multiple', 'state', 'constructor', 'default', 'implement', 'extend', 'contract'],
    keyPoints: [
      'A class can implement multiple interfaces but extend only one abstract class.',
      'Abstract classes can hold instance fields and constructors; interfaces define behavior contracts (plus `default`/`static` methods).',
      'Use interfaces for capabilities ("Comparable"); abstract classes for shared base state and template logic.',
    ],
    sampleAnswer:
      'An interface defines a capability contract that multiple unrelated classes can implement, while an abstract class provides a shared base implementation in a single-inheritance hierarchy. Abstract classes can declare mutable instance fields and constructors to initialize common state, whereas interfaces cannot have instance state—even though Java 8+ allows `default` and `static` methods on interfaces. I use interfaces for roles and dependency injection boundaries, and abstract classes when closely related subclasses share core state or a template method.',
  },
  {
    id: 'java_i1',
    mode: 'technical',
    domain: 'Java',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'How does `HashMap` work internally in Java 8+, including collision handling and resizing?',
    hint: 'Mention hashing, buckets, linked list to red-black tree conversion (threshold 8), and load factor 0.75.',
    expectedKeywords: ['bucket', 'collision', 'tree', 'linked', 'load factor', 'resize', 'o(1)', 'red-black'],
    keyPoints: [
      'Keys are hashed and masked to find an array bucket index.',
      'Collisions store entries in a linked list; in Java 8+, lists exceeding 8 nodes convert to a balanced red-black tree (improving worst-case from O(n) to O(log n)).',
      'When size exceeds capacity * load factor (default 0.75), the array doubles and rehashes.',
    ],
    sampleAnswer:
      'Java’s `HashMap` backs its storage with an array of buckets. On `put()`, it computes a spread hash of the key and maps it to a bucket index. If multiple keys collide in the same bucket, entries are chained in a linked list; starting in Java 8, once a bucket reaches 8 entries (and table capacity is at least 64), that chain converts into a red-black tree, improving worst-case lookup from O(n) to O(log n). When total entries exceed `capacity * 0.75` (the default load factor), `HashMap` doubles the bucket array and redistributes entries to maintain amortized O(1) operations.',
  },
  {
    id: 'java_i2',
    mode: 'technical',
    domain: 'Java',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'When would you use `CompletableFuture` over a basic `ExecutorService` + `Future` in Java?',
    hint: 'Discuss non-blocking callbacks, composing async stages, and combining multiple service calls.',
    expectedKeywords: ['non-blocking', 'compose', 'thenapply', 'callback', 'exception', 'combine', 'blocking'],
    keyPoints: [
      'Traditional `Future.get()` blocks the calling thread until completion.',
      '`CompletableFuture` supports non-blocking pipelines (`thenApply`, `thenCompose`, `allOf`).',
      'Built-in error recovery via `exceptionally` and `handle`, ideal for fanning out microservice calls.',
    ],
    sampleAnswer:
      'With a plain `Future`, retrieving the result via `.get()` blocks the thread, making it awkward to chain dependent async operations. `CompletableFuture` solves this by letting you build non-blocking, declarative pipelines using `thenApply`, `thenCompose`, and `thenCombine`, plus clean error handling with `exceptionally` or `handle`. For example, in an API gateway aggregating user profile, orders, and notifications from three microservices, I can launch all three in parallel with `CompletableFuture.allOf` and combine them without tying up request threads prematurely.',
  },
  {
    id: 'java_a1',
    mode: 'technical',
    domain: 'Java',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'Explain how JVM Garbage Collection works (Generational hypothesis, G1GC / ZGC) and how you diagnose a memory leak in production.',
    hint: 'Cover young/old gen, stop-the-world pauses, heap dumps, MAT/VisualVM, and common leak sources.',
    expectedKeywords: ['young', 'old', 'heap', 'g1', 'pause', 'dump', 'reference', 'leak'],
    keyPoints: [
      'Generational hypothesis: most objects die young (Eden/Survivor spaces vs Tenured/Old gen).',
      'G1GC partitions heap into regions to meet pause-time goals; ZGC targets sub-millisecond pauses.',
      'Diagnosis: capture GC logs and heap dumps (`jmap`), analyze retained sizes in Eclipse MAT to find unclosed streams, static caches, or ThreadLocal leaks.',
    ],
    sampleAnswer:
      'JVM GC is built on the weak generational hypothesis—most objects become unreachable quickly. New allocations go to Eden in the Young Generation; survivors move through Survivor spaces and eventually promote to the Old Generation. Modern collectors like G1GC divide the heap into regions and prioritize collecting regions with the most garbage first to respect a target pause-time SLA, while ZGC performs concurrent compaction for ultra-low latency. To diagnose a memory leak in production, I monitor GC pause frequency and Old Gen growth via Prometheus/GC logs, take a heap dump (`jcmd` or `-XX:+HeapDumpOnOutOfMemoryError`), and inspect dominator trees in Eclipse MAT—typically uncovering unbounded static maps, unclosed resources, or forgotten `ThreadLocal` values.',
  },

  // ===================== AI/ML =====================
  {
    id: 'ai_b1',
    mode: 'technical',
    domain: 'AI/ML',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Explain the bias-variance tradeoff and how you recognize overfitting vs underfitting in a machine learning model.',
    hint: 'Compare training vs validation error and mention regularization or more data.',
    expectedKeywords: ['underfitting', 'overfitting', 'training', 'validation', 'generalize', 'regularization', 'complexity'],
    keyPoints: [
      'High bias (underfitting): model is too simple; both training and validation errors are high.',
      'High variance (overfitting): model memorizes noise; training error is very low while validation error is high.',
      'Balance via cross-validation, regularization (L1/L2, dropout), feature selection, or more data.',
    ],
    sampleAnswer:
      'The bias-variance tradeoff describes the tension between a model being too rigid versus too sensitive to training noise. High bias causes underfitting—the model cannot capture the underlying pattern, so both training and validation errors stay high. High variance causes overfitting—the model memorizes training quirks, giving near-zero training error but poor validation performance. To fix underfitting, I increase model capacity or add richer features; to fix overfitting, I apply regularization (L1/L2 or dropout), use early stopping, simplify features, or gather more diverse training data.',
  },
  {
    id: 'ai_b2',
    mode: 'technical',
    domain: 'AI/ML',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Why is accuracy often a misleading metric for classification problems, and when would you use Precision, Recall, or F1-score instead?',
    hint: 'Use an imbalanced dataset example like fraud detection or medical screening.',
    expectedKeywords: ['imbalanced', 'precision', 'recall', 'false', 'positive', 'negative', 'f1'],
    keyPoints: [
      'On imbalanced datasets (e.g., 99% negative), predicting all negatives gives 99% accuracy while missing every positive.',
      'Precision measures correctness of positive predictions (minimizing false positives).',
      'Recall measures coverage of actual positives (minimizing false negatives); F1 is their harmonic mean.',
    ],
    sampleAnswer:
      'Accuracy fails whenever classes are imbalanced. For instance, in credit card fraud detection where 99.5% of transactions are legitimate, a naive model predicting "not fraud" every time gets 99.5% accuracy yet catches zero fraud. Instead, I look at Precision when false positives are costly (like flagging legitimate emails as spam) and Recall when false negatives are dangerous (like missing cancer diagnoses or fraud). When I need a balanced single metric on an imbalanced dataset, I optimize F1-score or PR-AUC.',
  },
  {
    id: 'ai_i1',
    mode: 'technical',
    domain: 'AI/ML',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'When building an enterprise LLM application, how do you decide between Retrieval-Augmented Generation (RAG) and Fine-Tuning?',
    hint: 'Compare dynamic knowledge/grounding/citations vs style/format/domain behavior, cost, and hallucination control.',
    expectedKeywords: ['rag', 'knowledge', 'hallucination', 'citation', 'style', 'fine-tuning', 'retrieval', 'dynamic'],
    keyPoints: [
      'RAG injects up-to-date external facts at inference time via vector/hybrid search, reducing hallucinations and providing citations.',
      'Fine-tuning teaches the model new behavior, tone, structured output formats, or specialized terminology.',
      'They are complementary: RAG for dynamic factual knowledge, fine-tuning for consistent formatting or domain reasoning.',
    ],
    sampleAnswer:
      'I choose RAG when the problem is about dynamic, proprietary, or verifiable knowledge—such as answering questions over company policies or product docs—because you can update the index without retraining and cite exact source chunks to curb hallucinations. I choose fine-tuning when the model needs to learn a specific behavior, strict output schema, or domain-specific phrasing that prompting alone cannot stabilize. In practice, many production systems combine both: RAG retrieves the authoritative context, and a lightly fine-tuned model synthesizes answers in the exact tone and structure required.',
  },
  {
    id: 'ai_i2',
    mode: 'technical',
    domain: 'AI/ML',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'What is data leakage in machine learning, and what safeguards do you put in place to prevent it?',
    hint: 'Mention scaling/imputing before train-test split, target leakage, and time-series splitting.',
    expectedKeywords: ['split', 'test', 'future', 'scaler', 'pipeline', 'target', 'validation'],
    keyPoints: [
      'Data leakage happens when information from the test set or future leaks into training features.',
      'Common causes: fitting `StandardScaler` or target encoding on the full dataset before splitting.',
      'Prevention: fit preprocessing strictly inside cross-validation pipelines and use temporal splits for time-series.',
    ],
    sampleAnswer:
      'Data leakage occurs when information that would not be available at prediction time—or statistics from the validation/test split—creeps into training, causing inflated offline metrics that collapse in production. Classic examples include normalizing or imputing missing values across the entire dataset before `train_test_split`, or using future timestamps in churn features. To prevent it, I split data first (using chronological splits for time-series), wrap every transformer inside a scikit-learn `Pipeline` so `fit` only sees training folds, and audit features against production availability.',
  },
  {
    id: 'ai_a1',
    mode: 'technical',
    domain: 'AI/ML',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'Explain scaled dot-product self-attention in Transformers. Why do we divide by √d_k, and what are the bottlenecks at long context lengths?',
    hint: 'Cover Q/K/V projections, softmax saturation without scaling, and O(n^2) memory/compute.',
    expectedKeywords: ['query', 'key', 'value', 'softmax', 'variance', 'quadratic', 'memory', 'attention'],
    keyPoints: [
      'Each token projects into Query, Key, Value vectors; attention weights are `softmax(QK^T / sqrt(d_k)) V`.',
      'Dividing by `sqrt(d_k)` keeps dot-product variance near 1 so softmax does not saturate into tiny gradients.',
      'Self-attention is O(n^2) in sequence length for compute and KV-cache memory, mitigated by FlashAttention, GQA, or sparse attention.',
    ],
    sampleAnswer:
      'In self-attention, each input token embedding is projected into Query (Q), Key (K), and Value (V) vectors. Compatibility scores are computed via `QK^T`, scaled by `1 / sqrt(d_k)`, passed through softmax, and used to weight V. Without dividing by `sqrt(d_k)`, the variance of the dot product grows linearly with dimension `d_k`, pushing large magnitudes into regions where softmax saturates and gradients vanish. At long context lengths, standard attention scales quadratically—O(n^2)—in both compute and memory due to the `n x n` attention matrix and growing KV cache, which modern architectures mitigate using FlashAttention (IO-aware tiling), Grouped-Query Attention (GQA), and RoPE scaling.',
  },

  // ===================== WEB DEVELOPMENT =====================
  {
    id: 'web_b1',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'How does React’s virtual DOM and reconciliation work, and why are stable `key` props important when rendering lists?',
    hint: 'Explain diffing, avoiding index keys on dynamic lists, and component state preservation.',
    expectedKeywords: ['key', 'diff', 'state', 're-render', 'index', 'dom', 'identity'],
    keyPoints: [
      'React diffs the new virtual tree against the previous one to compute minimal real DOM updates.',
      'Keys give list elements a stable identity across renders.',
      'Using array index as a key on reordered/filtered lists causes state bugs and unnecessary DOM mutations.',
    ],
    sampleAnswer:
      'React maintains a lightweight in-memory tree (virtual DOM) and runs a reconciliation diff whenever state or props change so it only patches the necessary parts of the real DOM. When rendering lists, React uses the `key` prop to match items between renders. If you use an array index as a key and then insert, delete, or reorder items, React pairs the wrong component instances with existing DOM state—causing bugs like input text sticking to the wrong row. Using a unique, stable ID from the data keeps state and animations accurate.',
  },
  {
    id: 'web_b2',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'What is the difference between `localStorage`, `sessionStorage`, and HTTP cookies? When should you use each?',
    hint: 'Compare capacity, lifetime, automatic transmission on HTTP requests, and `HttpOnly` security.',
    expectedKeywords: ['cookie', 'httponly', 'server', 'tab', 'persist', 'xss', 'token'],
    keyPoints: [
      '`localStorage` persists across browser restarts (~5–10MB); `sessionStorage` is scoped to a single tab.',
      'Cookies are small (~4KB), sent automatically with matching HTTP requests, and support `HttpOnly`/`Secure`/`SameSite` flags.',
      'Store auth session tokens in `HttpOnly` cookies to protect against XSS; UI preferences in `localStorage`.',
    ],
    sampleAnswer:
      '`localStorage` and `sessionStorage` are client-side Web Storage APIs holding around 5–10MB of key-value strings; `localStorage` persists across restarts while `sessionStorage` clears when the tab closes, and neither is sent to the server automatically. Cookies are limited to ~4KB, attach automatically to matching HTTP requests, and crucially support the `HttpOnly` flag so JavaScript cannot read them. Because of that, I store authentication tokens in `HttpOnly`, `Secure`, `SameSite` cookies to mitigate XSS theft, and use `localStorage` for non-sensitive UI preferences like theme or sidebar state.',
  },
  {
    id: 'web_i1',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Explain the JavaScript Event Loop, including the difference between the Call Stack, Microtask Queue, and Macrotask (Task) Queue.',
    hint: 'Give the execution order between synchronous code, `Promise.then`, and `setTimeout`.',
    expectedKeywords: ['stack', 'microtask', 'promise', 'macrotask', 'settimeout', 'render', 'queue'],
    keyPoints: [
      'Synchronous code runs to completion on the Call Stack.',
      'After each task, the engine drains the entire Microtask Queue (`Promise.then`, `queueMicrotask`) before picking the next Macrotask (`setTimeout`, UI events).',
      'Starving the microtask queue blocks browser rendering and user input.',
    ],
    sampleAnswer:
      'JavaScript executes synchronously on a single Call Stack. Asynchronous callbacks are scheduled in queues: macrotasks (like `setTimeout`, `setInterval`, or DOM events) and microtasks (like `Promise.then` callbacks and `queueMicrotask`). After the Call Stack clears, the Event Loop drains the entire Microtask Queue—including any new microtasks queued during that phase—before allowing the browser to paint and dequeuing the next single macrotask. That is why a resolved `Promise.then` always runs before a `setTimeout(..., 0)`.',
  },
  {
    id: 'web_i2',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'How do you diagnose and optimize a slow React page with large lists and frequent re-renders?',
    hint: 'Mention React Profiler, virtualization, code splitting, memoization, and avoiding premature `useMemo`.',
    expectedKeywords: ['profiler', 'virtualization', 'lazy', 'memo', 'state', 'bundle', 're-render'],
    keyPoints: [
      'Measure first with React DevTools Profiler and Chrome Performance/Lighthouse.',
      'Colocate state closer to where it is used so parent updates do not cascade.',
      'Virtualize long lists (e.g., `react-window`), lazy-load routes/heavy charts, and apply `React.memo`/`useCallback` selectively.',
    ],
    sampleAnswer:
      'I always start by profiling with React DevTools Profiler and Chrome Performance to pinpoint whether the bottleneck is bundle size, wasted renders, or expensive DOM layout. First, I push state down to the smallest component subtree that needs it—often eliminating most cascading re-renders without adding `useMemo` everywhere. For long tables or feeds, I add list virtualization so only visible rows render in the DOM, lazy-load heavy routes or chart libraries via `React.lazy`, and use `React.memo` plus stable callbacks only on verified hot paths.',
  },
  {
    id: 'web_a1',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'Compare XSS and CSRF vulnerabilities in web applications and explain defense-in-depth protections for both.',
    hint: 'Cover CSP, output escaping, `HttpOnly` cookies, `SameSite`, and CSRF tokens.',
    expectedKeywords: ['xss', 'csrf', 'csp', 'sanitize', 'samesite', 'token', 'httponly', 'origin'],
    keyPoints: [
      'XSS injects malicious JS into a trusted page; defend via context-aware escaping, strict CSP, avoiding `dangerouslySetInnerHTML`, and `HttpOnly` cookies.',
      'CSRF tricks an authenticated browser into sending unwanted state-changing requests; defend via `SameSite=Lax/Strict`, anti-CSRF tokens, and checking `Origin`/`Referer`.',
    ],
    sampleAnswer:
      'XSS (Cross-Site Scripting) executes attacker-controlled JavaScript inside the victim’s browser origin, allowing session or data theft. Defense-in-depth includes framework auto-escaping, sanitizing any rich HTML with DOMPurify, enforcing a strict Content Security Policy (CSP) without `unsafe-inline`, and marking session cookies `HttpOnly`. CSRF (Cross-Site Request Forgery), by contrast, exploits the browser automatically attaching cookies on cross-origin requests to perform unwanted actions. We mitigate CSRF by setting `SameSite=Lax` or `Strict` on session cookies, requiring custom headers or anti-CSRF synchronizer tokens on state-changing endpoints, and validating `Origin` headers server-side.',
  },

  // ===================== DSA =====================
  {
    id: 'dsa_b1',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Compare arrays and linked lists in terms of memory layout, access time, and insertion/deletion complexity.',
    hint: 'Include CPU cache locality alongside Big-O complexity.',
    expectedKeywords: ['contiguous', 'o(1)', 'o(n)', 'pointer', 'cache', 'index', 'memory'],
    keyPoints: [
      'Arrays store elements contiguously: O(1) random access, O(n) middle insert/delete.',
      'Linked lists use node pointers: O(n) access by index, O(1) insert/delete given a node reference.',
      'Arrays often beat linked lists in practice due to CPU cache locality and no per-node pointer overhead.',
    ],
    sampleAnswer:
      'Arrays store elements in contiguous memory, giving O(1) random access by index, while inserting or deleting in the middle costs O(n) due to shifting elements. Linked lists store non-contiguous nodes connected by pointers, so accessing the k-th element takes O(n) traversal, whereas inserting or deleting at a known node reference is O(1). In real systems, dynamic arrays (`ArrayList` / Python `list`) usually outperform linked lists even for many modifications because contiguous memory provides far better CPU cache locality and avoids extra pointer memory overhead.',
  },
  {
    id: 'dsa_b2',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'When would you use a Stack versus a Queue, and how can you implement a Queue using two Stacks?',
    hint: 'Explain LIFO vs FIFO and amortized O(1) dequeue with inbox/outbox stacks.',
    expectedKeywords: ['lifo', 'fifo', 'amortized', 'push', 'pop', 'o(1)', 'reverse'],
    keyPoints: [
      'Stack is LIFO (DFS, undo history, call stack, parenthesis matching); Queue is FIFO (BFS, task scheduling).',
      'Two-stack queue: push onto `inStack`; on dequeue, if `outStack` is empty, pop all from `inStack` into `outStack`.',
      'Each element moves at most once from `inStack` to `outStack`, yielding amortized O(1) operations.',
    ],
    sampleAnswer:
      'A Stack follows LIFO (Last-In, First-Out) and is ideal for backtracking, DFS, expression parsing, and undo stacks. A Queue follows FIFO (First-In, First-Out) and powers BFS, job scheduling, and rate-limiting buffers. To build a Queue with two stacks (`inStack` and `outStack`), `enqueue` always pushes onto `inStack`. For `dequeue`, if `outStack` is empty, we pop every element from `inStack` and push it onto `outStack`—reversing their order—then pop from `outStack`. Because each item is moved between stacks at most once, both operations run in amortized O(1) time.',
  },
  {
    id: 'dsa_i1',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Compare BFS and DFS on graphs. How do you detect a cycle in an undirected graph vs a directed graph?',
    hint: 'Mention shortest unweighted path for BFS, parent tracking in undirected graphs, and 3-color (visiting/visited) state in directed graphs.',
    expectedKeywords: ['shortest', 'queue', 'stack', 'parent', 'visiting', 'visited', 'cycle', 'directed'],
    keyPoints: [
      'BFS uses a queue and finds shortest paths in unweighted graphs; DFS uses recursion/stack and suits topological sort or cycle detection.',
      'Undirected cycle detection: a visited neighbor that is not the immediate parent indicates a cycle.',
      'Directed cycle detection: requires 3 states (unvisited, visiting/in-stack, visited); hitting a "visiting" node means a back-edge cycle.',
    ],
    sampleAnswer:
      'BFS explores level by level using a queue, which guarantees the shortest path in unweighted graphs, whereas DFS goes deep using a call stack and naturally supports topological sorting and path exploration. Detecting cycles differs between graph types: in an undirected graph, seeing an already-visited neighbor that is not your immediate parent proves a cycle. In a directed graph, two states aren’t enough because two paths converging on a node aren’t a cycle—you need three states (unvisited, currently on recursion stack, completely visited), and a cycle exists only if you encounter a node currently on the active recursion stack.',
  },
  {
    id: 'dsa_i2',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'How does a Min-Heap / Priority Queue work, and how would you use one to find the Top K frequent elements in O(n log k)?',
    hint: 'Explain heapify/sift operations and maintaining a size-K min-heap.',
    expectedKeywords: ['heap', 'o(n log k)', 'frequency', 'map', 'pop', 'size', 'tree', 'priority'],
    keyPoints: [
      'A binary heap is a complete binary tree stored in an array with O(log n) push/pop and O(1) peek.',
      'Count frequencies with a hash map in O(n), then maintain a min-heap of size K.',
      'Whenever heap size exceeds K, pop the smallest frequency; remaining K elements are the Top K in O(n log k) time.',
    ],
    sampleAnswer:
      'A binary min-heap is a complete binary tree backed by an array where every parent is smaller than or equal to its children, giving O(1) access to the minimum and O(log k) insertion and deletion. To find the Top K frequent elements, I first count frequencies in a hash map in O(n) time. Then I iterate through unique elements and push `(freq, item)` into a min-heap; whenever the heap size exceeds K, I pop the smallest element. At the end, the heap holds the Top K items in O(n log k) time and O(n) space—faster than sorting all unique items when K is small.',
  },
  {
    id: 'dsa_a1',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'What problem does a Trie (Prefix Tree) solve better than a Hash Table, and how do you optimize its memory footprint in production?',
    hint: 'Mention prefix autocomplete, lexicographical ordering, and compressed tries / radix trees.',
    expectedKeywords: ['prefix', 'autocomplete', 'radix', 'memory', 'hash', 'lexicographical', 'o(l)'],
    keyPoints: [
      'Hash tables handle exact lookups in O(L) average time but cannot efficiently find all keys sharing a prefix.',
      'Tries support prefix search, autocomplete, and lexicographical traversal in O(L) time.',
      'Optimize memory via Radix/Compressed Tries (merging single-child chains) or array/hashmap child sizing.',
    ],
    sampleAnswer:
      'While a hash table excels at exact-match lookups in O(L) time for a word of length L, it cannot efficiently retrieve all keys matching a prefix or iterate in sorted order. A Trie stores characters along tree edges so prefix matching, autocomplete, and spell-check queries run in O(L + results) without scanning the entire dictionary. Because naive tries waste memory on sparse 26-element child arrays per node, in production I optimize them using a Radix Tree (compressed trie) that merges single-child chains into one edge, or by storing children in compact hash maps/sorted arrays on sparse lower levels.',
  },
  {
    id: 'dsa_i3',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Explain the difference between Top-Down (Memoization) and Bottom-Up (Tabulation) Dynamic Programming, and when you prefer each.',
    hint: 'Cover recursion stack overflow, subproblem coverage, and space optimization.',
    expectedKeywords: ['memoization', 'tabulation', 'subproblem', 'overlapping', 'recursion', 'space', 'stack'],
    keyPoints: [
      'Both require optimal substructure and overlapping subproblems.',
      'Top-Down caches recursive calls lazily (only computes reachable states) but risks recursion stack overflow.',
      'Bottom-Up fills a DP table iteratively, avoids call-stack overhead, and enables rolling-array space optimization.',
    ],
    sampleAnswer:
      'Dynamic Programming applies when a problem has overlapping subproblems and optimal substructure. Top-Down (memoization) starts from the original problem recursively and caches computed subproblems—its main advantage is writing natural recursive transitions and only evaluating reachable states, though deep recursion can overflow the call stack. Bottom-Up (tabulation) computes smaller subproblems iteratively in topological order inside a table; it avoids recursion overhead and often lets us compress space from O(n^2) to O(n) or O(1) using rolling arrays.',
  },
  {
    id: 'dsa_a2',
    mode: 'technical',
    domain: 'DSA',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'How does the Disjoint Set Union (Union-Find) data structure achieve nearly O(1) amortized time, and where is it applied?',
    hint: 'Discuss path compression, union by rank/size, inverse Ackermann α(n), and Kruskal’s MST.',
    expectedKeywords: ['path compression', 'rank', 'amortized', 'connected', 'kruskal', 'cycle', 'parent'],
    keyPoints: [
      'Maintains disjoint sets with `find` and `union` operations.',
      'Combining Path Compression with Union by Rank/Size brings amortized time to O(α(n)), practically constant.',
      'Used in Kruskal’s Minimum Spanning Tree, dynamic connectivity, and undirected cycle detection.',
    ],
    sampleAnswer:
      'Disjoint Set Union (Union-Find) tracks dynamic connected components through `find(x)` and `union(a, b)`. By applying two optimizations together—Path Compression during `find` to flatten trees directly toward the root, and Union by Rank/Size to always attach the shorter tree under the taller one—the amortized time per operation drops to O(α(n)), the inverse Ackermann function, which is effectively constant for any realistic input size. I use Union-Find in Kruskal’s Minimum Spanning Tree algorithm, network connectivity checks, and incremental cycle detection in undirected graphs.',
  },

  // ===================== SYSTEM DESIGN =====================
  {
    id: 'sd_b1',
    mode: 'technical',
    domain: 'System Design',
    difficulty: 'beginner',
    estimatedMinutes: 4,
    prompt: 'Explain horizontal vs vertical scaling and the role of a Load Balancer in a web architecture.',
    hint: 'Cover stateless servers, health checks, and algorithms like round-robin / least connections.',
    expectedKeywords: ['horizontal', 'vertical', 'stateless', 'health', 'round', 'single point', 'traffic'],
    keyPoints: [
      'Vertical scaling upgrades a single machine (CPU/RAM); horizontal scaling adds more instances behind a load balancer.',
      'Load balancers distribute traffic, run health checks, and eliminate single points of failure.',
      'Horizontal scaling requires keeping application servers stateless (sessions in Redis/DB).',
    ],
    sampleAnswer:
      'Vertical scaling (scaling up) adds CPU or RAM to a single server, which is simple but hits hardware limits and leaves a single point of failure. Horizontal scaling (scaling out) adds multiple commodity instances behind a Load Balancer. The Load Balancer distributes incoming requests using strategies like round-robin or least-connections, terminates TLS, and runs periodic health checks to route around failed nodes. To scale horizontally cleanly, application servers must stay stateless by storing shared session or cache state in an external store like Redis.',
  },
  {
    id: 'sd_i1',
    mode: 'technical',
    domain: 'System Design',
    difficulty: 'intermediate',
    estimatedMinutes: 5,
    prompt: 'Design a Rate Limiter for a public API. Which algorithm would you pick and how would you make it work across multiple servers?',
    hint: 'Compare Token Bucket / Sliding Window Log vs Counter, Redis atomic Lua scripts.',
    expectedKeywords: ['token bucket', 'sliding window', 'redis', 'atomic', '429', 'burst', 'distributed'],
    keyPoints: [
      'Token Bucket allows controlled bursts while enforcing a steady refill rate; Sliding Window prevents boundary spikes.',
      'In a distributed setup, store counters in centralized Redis using atomic Lua scripts to avoid race conditions.',
      'Return HTTP 429 with `Retry-After` and `X-RateLimit-*` headers.',
    ],
    sampleAnswer:
      'For a public API rate limiter, I usually pick the Token Bucket algorithm when short bursts should be allowed, or a Sliding Window Counter when strict smoothness across window boundaries matters. Across multiple API gateway servers, local in-memory counters would diverge, so I centralize state in Redis using an atomic Lua script (or Redis INCR + EXPIRE) to check and decrement tokens in a single round trip without race conditions. Rejected requests return HTTP 429 Too Many Requests with `Retry-After` and remaining quota headers.',
  },
  {
    id: 'sd_a1',
    mode: 'technical',
    domain: 'System Design',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'How do you prevent Cache Stampede (Thundering Herd) and handle cache invalidation in a high-traffic read-heavy system?',
    hint: 'Discuss cache-aside, write-through, request coalescing (singleflight), TTL jitter, and probabilistic early expiration.',
    expectedKeywords: ['stampede', 'ttl', 'jitter', 'singleflight', 'lock', 'invalidation', 'cache-aside', 'stale'],
    keyPoints: [
      'Cache Stampede happens when a hot key expires and thousands of requests hit the DB simultaneously.',
      'Prevent via request coalescing (`singleflight`/mutex per key), adding random jitter to TTLs, or serving stale-while-revalidate.',
      'Use cache-aside with explicit invalidation on writes plus short TTLs as a safety net.',
    ],
    sampleAnswer:
      'A Cache Stampede occurs when a popular key expires or gets evicted and thousands of concurrent requests miss the cache and hammer the primary database at once. I mitigate this with three layers: first, adding random jitter to TTLs so keys do not expire simultaneously; second, request coalescing (like Go’s `singleflight` or a distributed per-key lock) so only one worker recomputes the value while others wait; and third, stale-while-revalidate so callers receive slightly stale data while an async refresh runs. For invalidation, I pair cache-aside with event-driven deletes on database writes and bounded TTLs to self-heal missed events.',
  },

  // ===================== SQL & DATABASES =====================
  {
    id: 'sql_b1',
    mode: 'technical',
    domain: 'SQL & Databases',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'What is a database index, how does it speed up queries, and what is the trade-off of adding too many indexes?',
    hint: 'Mention B-Tree lookups vs full table scans and write amplification on INSERT/UPDATE/DELETE.',
    expectedKeywords: ['b-tree', 'scan', 'write', 'insert', 'storage', 'read', 'lookup'],
    keyPoints: [
      'An index (typically B-Tree) allows O(log n) lookups instead of O(n) sequential table scans.',
      'Trade-off: every INSERT, UPDATE, or DELETE must update all indexes, slowing writes and increasing disk/RAM usage.',
    ],
    sampleAnswer:
      'A database index is an auxiliary data structure—most commonly a balanced B-Tree—that keeps key values sorted with pointers to table rows. It lets the query planner locate matching rows in O(log n) time instead of scanning the entire table row by row. However, indexes are not free: they consume extra disk and buffer-pool memory, and every `INSERT`, `UPDATE`, or `DELETE` must also update each affected index, which slows down write-heavy workloads. I only index columns frequently used in `WHERE`, `JOIN`, or `ORDER BY` clauses.',
  },
  {
    id: 'sql_i1',
    mode: 'technical',
    domain: 'SQL & Databases',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Explain the ACID properties of a database transaction and what the N+1 query problem is in ORMs.',
    hint: 'Define Atomicity, Consistency, Isolation, Durability, and solving N+1 with JOINs / eager loading.',
    expectedKeywords: ['atomicity', 'consistency', 'isolation', 'durability', 'join', 'eager', 'loop', 'query'],
    keyPoints: [
      'ACID: Atomicity (all or nothing), Consistency (valid invariants), Isolation (concurrent safety), Durability (persisted after commit).',
      'N+1 problem: fetching N parent rows in 1 query, then firing N separate queries inside a loop for child records.',
      'Fix N+1 via `JOIN`, `WHERE IN` batching, or ORM eager loading (`include`/`prefetch_related`).',
    ],
    sampleAnswer:
      'ACID guarantees reliable transactions: Atomicity ensures all operations succeed or roll back together; Consistency ensures constraints and invariants stay valid; Isolation prevents concurrent transactions from corrupting each other’s view; and Durability ensures committed writes survive crashes via write-ahead logs. The N+1 problem happens when an ORM fetches N parent records in one query and then lazily executes N additional queries inside a loop to load each parent’s children. I eliminate N+1 queries using explicit `JOIN`s, `WHERE id IN (...)` batching, or ORM eager loading.',
  },
  {
    id: 'sql_a1',
    mode: 'technical',
    domain: 'SQL & Databases',
    difficulty: 'advanced',
    estimatedMinutes: 5,
    prompt: 'How do database isolation levels (Read Committed, Repeatable Read, Serializable) differ, and what anomalies does each prevent?',
    hint: 'Cover dirty reads, non-repeatable reads, phantom reads, and MVCC.',
    expectedKeywords: ['dirty', 'phantom', 'repeatable', 'serializable', 'mvcc', 'snapshot', 'lock'],
    keyPoints: [
      'Read Committed prevents dirty reads but allows non-repeatable and phantom reads.',
      'Repeatable Read (often via MVCC snapshot) prevents dirty and non-repeatable reads.',
      'Serializable prevents all anomalies including phantoms and write skew, at higher contention/retry cost.',
    ],
    sampleAnswer:
      'Isolation levels trade concurrency overhead against read/write anomalies. Read Committed (Postgres default) ensures you never see uncommitted dirty writes, though re-reading a row within the same transaction can yield a different value if another transaction commits in between. Repeatable Read gives a consistent snapshot across the transaction via MVCC so existing rows don’t change mid-transaction. Serializable guarantees execution equivalence to a serial order—preventing phantom reads and subtle write skew—though applications must handle occasional serialization retry errors.',
  },

  // ===================== HR & BEHAVIORAL =====================
  {
    id: 'hr_b1',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Tell me about yourself and why you are interested in this role.',
    hint: 'Use Present → Past → Future: current focus, 1–2 relevant achievements with numbers, and why this team.',
    expectedKeywords: ['built', 'project', 'experience', 'team', 'role', 'skills', 'impact', 'goal'],
    keyPoints: [
      'Concise 60–90 second narrative (Present, Past, Future) rather than reading your entire resume.',
      'Highlight 1–2 concrete projects or internships with measurable outcomes.',
      'Connect your skills directly to what this role and company are building.',
    ],
    sampleAnswer:
      'I’m a final-year Computer Science student focused on building fast, user-centric web applications. Recently, I interned as a frontend developer at a fintech startup where I rebuilt their onboarding flow in React and cut drop-off by 18%. Outside my internship, I shipped a campus resume-review tool now used by over 1,500 students. I’m excited about this role because your team pairs strong engineering craft with real-world product impact, and I’d love to contribute my frontend and API integration experience while growing into full-stack ownership.',
  },
  {
    id: 'hr_b2',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'beginner',
    estimatedMinutes: 3,
    prompt: 'Describe a challenging technical bug or project obstacle you faced and how you resolved it.',
    hint: 'Structure with STAR (Situation, Task, Action, Result) and focus on your debugging process.',
    expectedKeywords: ['situation', 'debug', 'root', 'fixed', 'result', 'tested', 'issue', 'cause'],
    keyPoints: [
      'Clearly explain the symptom and stakes (Situation/Task).',
      'Walk through the systematic debugging steps you personally took (Action).',
      'Share the measurable fix and what you changed to prevent recurrence (Result).',
    ],
    sampleAnswer:
      'During my internship, our checkout page suddenly began timing out for about 10% of mobile users right before a release (Situation). I was tasked with isolating the bottleneck before launch (Task). Using Chrome DevTools network throttling and React Profiler, I reproduced the issue and discovered an unthrottled search listener firing duplicate API calls on every keystroke alongside an unindexed query on the backend. I added a 300ms debounce with `AbortController` to cancel stale requests on the client and partnered with backend to add a composite index (Action). Page latency dropped from 4.2 seconds to 380ms, and we added a performance budget check to CI so it wouldn’t regress (Result).',
  },
  {
    id: 'hr_i1',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Tell me about a time you disagreed with a teammate or manager on a technical approach. How did you handle it?',
    hint: 'Show empathy, data-driven discussion, and alignment after a decision was made.',
    expectedKeywords: ['disagreed', 'perspective', 'data', 'trade-off', 'compromise', 'team', 'agreed', 'outcome'],
    keyPoints: [
      'Respect the other person’s rationale without making it personal.',
      'Use objective benchmarks, prototypes, or trade-off comparisons rather than opinions.',
      'Commit constructively to the final team decision and reflect on the outcome.',
    ],
    sampleAnswer:
      'On a university capstone project, a teammate wanted to introduce GraphQL for a small 4-endpoint service, while I felt REST would get us to our demo faster. Instead of debating in abstract, I listened to their concern about over-fetching on the mobile dashboard, then put together a quick comparison of setup time, caching complexity, and payload size for our four screens. Seeing the timeline numbers together, we agreed to stick with REST for v1 and added a single aggregated summary endpoint to address their over-fetching concern. We shipped two days ahead of deadline, and the process taught me how effective lightweight prototypes are for resolving technical disagreements.',
  },
  {
    id: 'hr_i2',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'intermediate',
    estimatedMinutes: 4,
    prompt: 'Describe a situation where you had to learn an unfamiliar technology quickly under a tight deadline.',
    hint: 'Highlight how you prioritized fundamentals, built small feedback loops, and delivered reliably.',
    expectedKeywords: ['deadline', 'learned', 'documentation', 'prototype', 'delivered', 'feedback', 'tested'],
    keyPoints: [
      'Show structured learning: docs, minimal proof-of-concept, and peer review.',
      'Balance speed with basic testing/reliability so nothing breaks.',
      'Quantify the delivery result.',
    ],
    sampleAnswer:
      'Two weeks before a hackathon submission, our team’s backend lead fell ill and I needed to take over deploying our Python FastAPI service with Docker and Postgres—neither of which I had used in production. I spent the first evening reading the official FastAPI and Docker Compose guides and built a minimal health-check container before touching business logic. I broke the endpoints into small testable PRs and asked a mentor to review my Dockerfile and DB connection pooling. We shipped a stable API with 99% uptime during judging and placed top 3 out of 40 teams.',
  },
  {
    id: 'hr_a1',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'advanced',
    estimatedMinutes: 4,
    prompt: 'Tell me about a time you owned a project end-to-end where requirements were ambiguous or kept shifting.',
    hint: 'Demonstrate stakeholder communication, milestone scoping, risk management, and measurable outcome.',
    expectedKeywords: ['ambiguous', 'stakeholder', 'scope', 'milestone', 'risk', 'feedback', 'launched', 'impact'],
    keyPoints: [
      'Clarified success metrics and constraints with stakeholders early.',
      'De-risked ambiguity with iterative milestones and early demos.',
      'Delivered measurable impact and documented trade-offs.',
    ],
    sampleAnswer:
      'While building an internal analytics portal for student placement coordinators, the initial ask was simply "make placement tracking easier," with five coordinators wanting different workflows. I started by interviewing three coordinators to identify the highest-friction task—manually reconciling spreadsheet statuses—and proposed a two-milestone plan: an MVP tracker in week one followed by automated alerts in week two. By demoing early prototypes every three days, I surfaced conflicting column definitions before writing heavy backend code. The launched tool cut weekly coordinator reporting from 4 hours to 25 minutes across 600+ student records.',
  },
  {
    id: 'hr_a2',
    mode: 'hr',
    domain: 'Behavioral',
    difficulty: 'advanced',
    estimatedMinutes: 4,
    prompt: 'Describe a mistake or failure in a project you owned, how you took accountability, and what systemic change followed.',
    hint: 'Own the mistake plainly without blaming others, and emphasize the process/tooling safeguard you introduced.',
    expectedKeywords: ['mistake', 'ownership', 'communicated', 'rollback', 'postmortem', 'prevent', 'automated'],
    keyPoints: [
      'Clear ownership without deflecting blame.',
      'Fast mitigation and transparent communication with affected stakeholders.',
      'Concrete systemic fix (tests, CI guard, checklist) that prevented repeats.',
    ],
    sampleAnswer:
      'Early in my internship, I merged a CSS and routing tweak right before a Friday demo without checking mobile Safari, which broke the primary CTA button below the fold. As soon as QA flagged it, I owned the miss, immediately rolled back the commit so the demo stayed healthy, and informed the product manager within ten minutes. Afterward, I wrote a short blameless note and added a Playwright responsive viewport check to our PR checklist so every layout change is verified at 375px width before merging. We had zero mobile layout regressions for the rest of my internship.',
  },
];

/**
 * Select a balanced set of questions for the chosen mode, domain, and difficulty.
 */
export function selectInterviewQuestions({ mode, domain, difficulty, count = 5 }) {
  const techPoolExact = QUESTION_BANK.filter(
    (q) => q.mode === 'technical' && q.domain === domain && q.difficulty === difficulty,
  );
  const techPoolDomain = QUESTION_BANK.filter(
    (q) => q.mode === 'technical' && q.domain === domain && q.difficulty !== difficulty,
  );
  const techPoolFallback = QUESTION_BANK.filter((q) => q.mode === 'technical' && q.domain !== domain);

  const hrPoolExact = QUESTION_BANK.filter((q) => q.mode === 'hr' && q.difficulty === difficulty);
  const hrPoolOther = QUESTION_BANK.filter((q) => q.mode === 'hr' && q.difficulty !== difficulty);

  const techOrdered = [...techPoolExact, ...techPoolDomain, ...techPoolFallback];
  const hrOrdered = [...hrPoolExact, ...hrPoolOther];

  const picked = [];
  const usedIds = new Set();

  const takeFrom = (pool) => {
    for (const q of pool) {
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        picked.push(q);
        return true;
      }
    }
    return false;
  };

  if (mode === 'technical') {
    while (picked.length < count && takeFrom(techOrdered)) {
      // fill technical
    }
  } else if (mode === 'hr') {
    while (picked.length < count && takeFrom(hrOrdered)) {
      // fill HR
    }
  } else {
    // Mixed: alternate technical and HR starting with technical
    let i = 0;
    while (picked.length < count) {
      const preferTech = i % 2 === 0;
      const added = preferTech ? takeFrom(techOrdered) || takeFrom(hrOrdered) : takeFrom(hrOrdered) || takeFrom(techOrdered);
      if (!added) break;
      i += 1;
    }
  }

  return picked;
}

export const INITIAL_INTERVIEW_SESSIONS = [
  {
    id: 'int_104',
    title: 'Web Development · Intermediate Mock',
    mode: 'technical',
    domain: 'Web Development',
    difficulty: 'intermediate',
    createdAt: daysFromNow(-1),
    durationSeconds: 780,
    questionCount: 3,
    answeredCount: 3,
    scores: {
      overall: 82,
      accuracy: 84,
      technicalKnowledge: 82,
      communication: 81,
    },
    items: [
      {
        questionId: 'web_i1',
        prompt:
          'Explain the JavaScript Event Loop, including the difference between the Call Stack, Microtask Queue, and Macrotask (Task) Queue.',
        domain: 'Web Development',
        mode: 'technical',
        difficulty: 'intermediate',
        userAnswer:
          'JavaScript runs synchronous code on a single Call Stack. Once the Call Stack is empty, the Event Loop checks the Microtask Queue first—things like Promise.then callbacks—and runs all of them before taking the next Macrotask such as setTimeout or DOM events. That is why Promises resolve before setTimeout 0ms.',
        timeSpentSeconds: 240,
        evaluation: {
          overall: 85,
          accuracy: 88,
          technicalKnowledge: 84,
          communication: 84,
          matchedConcepts: ['stack', 'microtask', 'promise', 'macrotask', 'settimeout'],
          missingConcepts: ['render', 'queue'],
          strengths: [
            'Accurately explained execution priority between Microtasks and Macrotasks.',
            'Clear, concise pacing with a concrete `Promise` vs `setTimeout` comparison.',
          ],
          weaknesses: [
            'Omitted browser rendering/paint timing between macrotasks and microtask starvation risk.',
          ],
          suggestions: [
            'Mention that draining an unbounded microtask queue blocks browser rendering and user input.',
            'Reference `queueMicrotask` alongside `Promise.then` to show broader runtime knowledge.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'web_i1').sampleAnswer,
        },
      },
      {
        questionId: 'web_i2',
        prompt: 'How do you diagnose and optimize a slow React page with large lists and frequent re-renders?',
        domain: 'Web Development',
        mode: 'technical',
        difficulty: 'intermediate',
        userAnswer:
          'I start by profiling in React DevTools Profiler to find which components re-render unnecessarily. Then I push state closer to child components, use list virtualization for long tables, and lazy load heavy modules or charts.',
        timeSpentSeconds: 260,
        evaluation: {
          overall: 80,
          accuracy: 81,
          technicalKnowledge: 81,
          communication: 79,
          matchedConcepts: ['profiler', 'virtualization', 'lazy', 'state', 're-render'],
          missingConcepts: ['memo', 'bundle'],
          strengths: [
            'Great debugging-first mindset by starting with React DevTools Profiler.',
            'Identified state colocation and list virtualization effectively.',
          ],
          weaknesses: [
            'Did not cover selective memoization (`React.memo`, `useCallback`) or bundle-size analysis.',
          ],
          suggestions: [
            'Add a brief example of using `React.memo` only on verified hot paths rather than everywhere.',
            'Mention pairing Chrome Lighthouse/Performance traces with React Profiler.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'web_i2').sampleAnswer,
        },
      },
      {
        questionId: 'web_b1',
        prompt: 'How does React’s virtual DOM and reconciliation work, and why are stable `key` props important when rendering lists?',
        domain: 'Web Development',
        mode: 'technical',
        difficulty: 'beginner',
        userAnswer:
          'React compares the new virtual DOM with the previous snapshot to batch minimal DOM updates. Stable keys let React track element identity across reorders or deletions so component state stays tied to the right item rather than array index.',
        timeSpentSeconds: 280,
        evaluation: {
          overall: 81,
          accuracy: 83,
          technicalKnowledge: 81,
          communication: 80,
          matchedConcepts: ['key', 'diff', 'state', 'index', 'dom', 'identity'],
          missingConcepts: ['re-render'],
          strengths: [
            'Directly connected stable keys to preserving component state during list reordering.',
          ],
          weaknesses: [
            'Missing a concrete UI bug illustration when array indexes are used as keys.',
          ],
          suggestions: [
            'Include a quick example—like uncontrolled input text sticking to the wrong row after deleting an item.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'web_b1').sampleAnswer,
        },
      },
    ],
  },
  {
    id: 'int_103',
    title: 'HR & Behavioral · Beginner Mock',
    mode: 'hr',
    domain: 'Python',
    difficulty: 'beginner',
    createdAt: daysFromNow(-3),
    durationSeconds: 540,
    questionCount: 2,
    answeredCount: 2,
    scores: {
      overall: 84,
      accuracy: 82,
      technicalKnowledge: 83,
      communication: 87,
    },
    items: [
      {
        questionId: 'hr_b1',
        prompt: 'Tell me about yourself and why you are interested in this role.',
        domain: 'Behavioral',
        mode: 'hr',
        difficulty: 'beginner',
        userAnswer:
          'I am a final-year CSE student passionate about building reliable web and Python products. During my startup internship I shipped a dashboard feature that reduced manual reporting by 20%, and I built a campus project serving 1,500+ students. I am excited by your team’s engineering culture and want to contribute from day one.',
        timeSpentSeconds: 250,
        evaluation: {
          overall: 86,
          accuracy: 84,
          technicalKnowledge: 84,
          communication: 89,
          matchedConcepts: ['built', 'project', 'team', 'role', 'impact'],
          missingConcepts: ['skills'],
          strengths: [
            'Strong Present-Past-Future narrative arc with quantified outcomes (20% reduction, 1,500+ users).',
            'Confident, enthusiastic closing connecting your background to the team.',
          ],
          weaknesses: [
            'Did not explicitly name the core stack or domain skills aligned with the role.',
          ],
          suggestions: [
            'Explicitly weave in 2–3 core technical skills (e.g., FastAPI, PostgreSQL, React) matched to the job.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'hr_b1').sampleAnswer,
        },
      },
      {
        questionId: 'hr_b2',
        prompt: 'Describe a challenging technical bug or project obstacle you faced and how you resolved it.',
        domain: 'Behavioral',
        mode: 'hr',
        difficulty: 'beginner',
        userAnswer:
          'Our checkout API slowed down right before release. I profiled the requests, found duplicate calls from an unthrottled input, added debouncing plus request cancellation, and dropped latency under 400ms.',
        timeSpentSeconds: 290,
        evaluation: {
          overall: 82,
          accuracy: 80,
          technicalKnowledge: 82,
          communication: 85,
          matchedConcepts: ['debug', 'fixed', 'issue', 'cause'],
          missingConcepts: ['tested', 'result'],
          strengths: [
            'Clearly articulated root cause and concrete fix with measurable latency improvement.',
          ],
          weaknesses: [
            'Lacks follow-up on automated tests or monitoring added to prevent regressions.',
          ],
          suggestions: [
            'Close your STAR Result by sharing the regression safeguard (CI budget or integration test) you put in place.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'hr_b2').sampleAnswer,
        },
      },
    ],
  },
  {
    id: 'int_102',
    title: 'DSA · Intermediate Mixed',
    mode: 'mixed',
    domain: 'DSA',
    difficulty: 'intermediate',
    createdAt: daysFromNow(-6),
    durationSeconds: 920,
    questionCount: 2,
    answeredCount: 2,
    scores: {
      overall: 71,
      accuracy: 69,
      technicalKnowledge: 70,
      communication: 74,
    },
    items: [
      {
        questionId: 'dsa_i1',
        prompt: 'Compare BFS and DFS on graphs. How do you detect a cycle in an undirected graph vs a directed graph?',
        domain: 'DSA',
        mode: 'technical',
        difficulty: 'intermediate',
        userAnswer:
          'BFS uses a queue and finds shortest paths in unweighted graphs. DFS uses a stack or recursion. For cycle detection, in an undirected graph you check if a visited node is not the parent.',
        timeSpentSeconds: 420,
        evaluation: {
          overall: 68,
          accuracy: 66,
          technicalKnowledge: 68,
          communication: 71,
          matchedConcepts: ['shortest', 'queue', 'stack', 'parent', 'cycle'],
          missingConcepts: ['visiting', 'visited', 'directed'],
          strengths: [
            'Correctly stated BFS shortest-path guarantee and undirected parent check.',
          ],
          weaknesses: [
            'Missed explaining 3-state tracking (unvisited, visiting, visited) required for directed graph cycle detection.',
          ],
          suggestions: [
            'Contrast undirected parent-tracking with directed 3-color DFS (back-edge to an active recursion-stack node).',
            'State time and space complexity O(V + E) explicitly to demonstrate algorithmic rigor.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'dsa_i1').sampleAnswer,
        },
      },
      {
        questionId: 'hr_i1',
        prompt: 'Tell me about a time you disagreed with a teammate or manager on a technical approach. How did you handle it?',
        domain: 'Behavioral',
        mode: 'hr',
        difficulty: 'intermediate',
        userAnswer:
          'A teammate wanted GraphQL for a small project, while I thought REST was faster to ship. We compared setup time and settled on REST with one summary endpoint, finishing early.',
        timeSpentSeconds: 500,
        evaluation: {
          overall: 74,
          accuracy: 72,
          technicalKnowledge: 72,
          communication: 77,
          matchedConcepts: ['team', 'agreed'],
          missingConcepts: ['data', 'trade-off', 'compromise'],
          strengths: [
            'Showed constructive compromise and focus on shipping.',
          ],
          weaknesses: [
            'Brief on how you listened to their perspective and backed the decision with concrete data.',
          ],
          suggestions: [
            'Highlight the specific trade-offs you evaluated (payload size, caching, setup time) before aligning.',
            'Include a reflection on what you learned from resolving the disagreement.',
          ],
          improvedSampleAnswer: QUESTION_BANK.find((q) => q.id === 'hr_i1').sampleAnswer,
        },
      },
    ],
  },
];

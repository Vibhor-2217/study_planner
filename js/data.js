/* NIGHTSHIFT data: tracks, timetable, problems, resources. Edit freely; the app reads everything from here. */
(function () {
  const TRACKS = [
    { id: 'start-here', title: 'Start Here', group: 'Method', bg: '#191428', fg: '#b6a6ff', motif: 'moon' },
    { id: 'dsa-foundations', title: 'DSA Foundations', group: 'DSA', bg: '#0f3b3a', fg: '#6fd6c3', motif: 'array' },
    { id: 'dsa-patterns', title: 'DSA Patterns', group: 'DSA', bg: '#0c2f2a', fg: '#9be89a', motif: 'tree' },
    { id: 'sd-fundamentals', title: 'System Design Fundamentals', group: 'System Design', bg: '#2e1838', fg: '#c78be6', motif: 'boxes' },
    { id: 'sd-case-studies', title: 'System Design Case Studies', group: 'System Design', bg: '#3a1830', fg: '#f08ac0', motif: 'fanout' },
    { id: 'os', title: 'Operating Systems', group: 'CS Core', bg: '#3a1418', fg: '#e0785c', motif: 'pages' },
    { id: 'dbms', title: 'DBMS & SQL', group: 'CS Core', bg: '#1b1e4a', fg: '#8c9bff', motif: 'btree' },
    { id: 'networks', title: 'Computer Networks', group: 'CS Core', bg: '#0e2f44', fg: '#59b7e8', motif: 'arcs' },
    { id: 'oop-lld', title: 'OOP & Low-Level Design', group: 'CS Core', bg: '#17321f', fg: '#7bd389', motif: 'classes' },
    { id: 'cpp', title: 'C++ for Interviews', group: 'CS Core', bg: '#1d2633', fg: '#9fb6d1', motif: 'braces' },
    { id: 'python-for-ml', title: 'Python for ML', group: 'AI', bg: '#2e3214', fg: '#d3d36a', motif: 'snake' },
    { id: 'math-for-ml', title: 'Math for ML', group: 'AI', bg: '#3b220f', fg: '#f0a35e', motif: 'contour' },
    { id: 'ml-foundations', title: 'Machine Learning', group: 'AI', bg: '#12333a', fg: '#5fd0e0', motif: 'scatter' },
    { id: 'deep-learning', title: 'Deep Learning', group: 'AI', bg: '#301a12', fg: '#ff8f5a', motif: 'neurons' },
    { id: 'genai-llms', title: 'GenAI & LLMs', group: 'AI', bg: '#2a0f2e', fg: '#ff6fb1', motif: 'attention' },
    { id: 'ai-frontier', title: 'AI Frontier', group: 'AI', bg: '#0d1b33', fg: '#7fb2ff', motif: 'rays' },
    { id: 'ml-coding', title: 'ML Coding Drills', group: 'AI · Expert', bg: '#132530', fg: '#8fdcff', motif: 'code' },
    { id: 'rl', title: 'Reinforcement Learning', group: 'AI · Expert', bg: '#0f2a22', fg: '#5fe0a8', motif: 'loop' },
    { id: 'prob-ml', title: 'Probabilistic ML', group: 'AI · Expert', bg: '#1a2440', fg: '#9ab8ff', motif: 'bell' },
    { id: 'ml-theory', title: 'Learning Theory & Optimization', group: 'AI · Expert', bg: '#26203a', fg: '#c3a6ff', motif: 'bound' },
    { id: 'vision-repr', title: 'Vision & Representation Learning', group: 'AI · Expert', bg: '#102a33', fg: '#66d9ef', motif: 'eye' },
    { id: 'gen-models', title: 'Generative Models', group: 'AI · Expert', bg: '#2c1430', fg: '#f59bd6', motif: 'noise' },
    { id: 'llm-training', title: 'Training LLMs from Scratch', group: 'AI · Expert', bg: '#2d1a10', fg: '#ffad6b', motif: 'loss' },
    { id: 'llm-systems', title: 'GPUs & LLM Systems', group: 'AI · Expert', bg: '#14261a', fg: '#8ee06f', motif: 'gpu' },
    { id: 'applied-ml', title: 'Applied ML & ML System Design', group: 'AI · Expert', bg: '#2a2410', fg: '#e6d36a', motif: 'funnel' },
    { id: 'ai-safety-interp', title: 'Interpretability, Alignment & Evals', group: 'AI · Expert', bg: '#1a1a33', fg: '#a6a6ff', motif: 'lens' },
    { id: 'playbook', title: 'Playbook', group: 'Career', bg: '#33190f', fg: '#ff9a6b', motif: 'target' },
    { id: 'behavioral', title: 'Behavioral & HR', group: 'Interview', bg: '#33220f', fg: '#e8c07d', motif: 'quotes' },
  ];

  // Lesson queues: the plan pulls "the next unread lessons" from these, in order.
  // Falling behind never breaks the plan; future days simply re-project.
  const QUEUES = {
    cs: { title: 'CS fundamentals', tracks: ['os', 'dbms', 'networks', 'oop-lld', 'cpp'] },
    sdf: { title: 'System design', tracks: ['sd-fundamentals'] },
    sdc: { title: 'System design case study', tracks: ['sd-case-studies'] },
    ml: { title: 'ML / GenAI', tracks: ['python-for-ml', 'math-for-ml', 'ml-foundations', 'deep-learning', 'genai-llms', 'ml-coding', 'ai-frontier', 'rl', 'llm-training', 'llm-systems', 'prob-ml', 'ml-theory', 'gen-models', 'vision-repr', 'applied-ml', 'ai-safety-interp'] },
    beh: { title: 'Behavioral', tracks: ['behavioral'] },
    play: { title: 'Playbook', tracks: ['playbook'] },
  };

  // [title, difficulty]
  const P = {
    'two-sum': ['Two Sum', 'E'], 'contains-duplicate': ['Contains Duplicate', 'E'], 'valid-anagram': ['Valid Anagram', 'E'],
    'group-anagrams': ['Group Anagrams', 'M'], 'top-k-frequent-elements': ['Top K Frequent Elements', 'M'],
    'product-of-array-except-self': ['Product of Array Except Self', 'M'], 'longest-consecutive-sequence': ['Longest Consecutive Sequence', 'M'],
    'valid-palindrome': ['Valid Palindrome', 'E'], 'two-sum-ii-input-array-is-sorted': ['Two Sum II', 'M'], '3sum': ['3Sum', 'M'],
    'container-with-most-water': ['Container With Most Water', 'M'],
    'best-time-to-buy-and-sell-stock': ['Best Time to Buy and Sell Stock', 'E'], 'maximum-average-subarray-i': ['Maximum Average Subarray I', 'E'],
    'longest-substring-without-repeating-characters': ['Longest Substring Without Repeating Characters', 'M'],
    'longest-repeating-character-replacement': ['Longest Repeating Character Replacement', 'M'], 'permutation-in-string': ['Permutation in String', 'M'],
    'minimum-window-substring': ['Minimum Window Substring', 'H'],
    'range-sum-query-immutable': ['Range Sum Query - Immutable', 'E'], 'subarray-sum-equals-k': ['Subarray Sum Equals K', 'M'],
    'continuous-subarray-sum': ['Continuous Subarray Sum', 'M'], 'valid-parentheses': ['Valid Parentheses', 'E'], 'min-stack': ['Min Stack', 'M'],
    'evaluate-reverse-polish-notation': ['Evaluate Reverse Polish Notation', 'M'],
    'binary-search': ['Binary Search', 'E'], 'search-a-2d-matrix': ['Search a 2D Matrix', 'M'],
    'find-minimum-in-rotated-sorted-array': ['Find Minimum in Rotated Sorted Array', 'M'], 'search-in-rotated-sorted-array': ['Search in Rotated Sorted Array', 'M'],
    'koko-eating-bananas': ['Koko Eating Bananas', 'M'], 'capacity-to-ship-packages-within-d-days': ['Capacity To Ship Packages Within D Days', 'M'],
    'split-array-largest-sum': ['Split Array Largest Sum', 'H'],
    'reverse-linked-list': ['Reverse Linked List', 'E'], 'merge-two-sorted-lists': ['Merge Two Sorted Lists', 'E'], 'linked-list-cycle': ['Linked List Cycle', 'E'],
    'reorder-list': ['Reorder List', 'M'], 'remove-nth-node-from-end-of-list': ['Remove Nth Node From End of List', 'M'],
    'daily-temperatures': ['Daily Temperatures', 'M'], 'next-greater-element-i': ['Next Greater Element I', 'E'], 'car-fleet': ['Car Fleet', 'M'],
    'largest-rectangle-in-histogram': ['Largest Rectangle in Histogram', 'H'],
    'invert-binary-tree': ['Invert Binary Tree', 'E'], 'maximum-depth-of-binary-tree': ['Maximum Depth of Binary Tree', 'E'], 'same-tree': ['Same Tree', 'E'],
    'subtree-of-another-tree': ['Subtree of Another Tree', 'E'], 'binary-tree-level-order-traversal': ['Binary Tree Level Order Traversal', 'M'],
    'diameter-of-binary-tree': ['Diameter of Binary Tree', 'E'], 'balanced-binary-tree': ['Balanced Binary Tree', 'E'], 'path-sum': ['Path Sum', 'E'],
    'lowest-common-ancestor-of-a-binary-tree': ['Lowest Common Ancestor of a Binary Tree', 'M'], 'binary-tree-right-side-view': ['Binary Tree Right Side View', 'M'],
    'count-good-nodes-in-binary-tree': ['Count Good Nodes in Binary Tree', 'M'], 'binary-tree-maximum-path-sum': ['Binary Tree Maximum Path Sum', 'H'],
    'validate-binary-search-tree': ['Validate Binary Search Tree', 'M'], 'kth-smallest-element-in-a-bst': ['Kth Smallest Element in a BST', 'M'],
    'lowest-common-ancestor-of-a-binary-search-tree': ['Lowest Common Ancestor of a BST', 'M'],
    'construct-binary-tree-from-preorder-and-inorder-traversal': ['Construct Binary Tree from Preorder and Inorder', 'M'],
    'kth-largest-element-in-an-array': ['Kth Largest Element in an Array', 'M'], 'last-stone-weight': ['Last Stone Weight', 'E'],
    'k-closest-points-to-origin': ['K Closest Points to Origin', 'M'], 'find-median-from-data-stream': ['Find Median from Data Stream', 'H'],
    'merge-intervals': ['Merge Intervals', 'M'], 'insert-interval': ['Insert Interval', 'M'], 'non-overlapping-intervals': ['Non-overlapping Intervals', 'M'],
    'minimum-number-of-arrows-to-burst-balloons': ['Minimum Number of Arrows to Burst Balloons', 'M'],
    'subsets': ['Subsets', 'M'], 'permutations': ['Permutations', 'M'], 'combination-sum': ['Combination Sum', 'M'], 'subsets-ii': ['Subsets II', 'M'],
    'word-search': ['Word Search', 'M'], 'n-queens': ['N-Queens', 'H'],
    'number-of-islands': ['Number of Islands', 'M'], 'max-area-of-island': ['Max Area of Island', 'M'], 'clone-graph': ['Clone Graph', 'M'],
    'rotting-oranges': ['Rotting Oranges', 'M'], 'pacific-atlantic-water-flow': ['Pacific Atlantic Water Flow', 'M'], 'surrounded-regions': ['Surrounded Regions', 'M'],
    'word-ladder': ['Word Ladder', 'H'],
    'course-schedule': ['Course Schedule', 'M'], 'course-schedule-ii': ['Course Schedule II', 'M'], 'number-of-provinces': ['Number of Provinces', 'M'],
    'redundant-connection': ['Redundant Connection', 'M'], 'number-of-operations-to-make-network-connected': ['Number of Operations to Make Network Connected', 'M'],
    'accounts-merge': ['Accounts Merge', 'M'],
    'network-delay-time': ['Network Delay Time', 'M'], 'cheapest-flights-within-k-stops': ['Cheapest Flights Within K Stops', 'M'],
    'path-with-minimum-effort': ['Path With Minimum Effort', 'M'], 'min-cost-to-connect-all-points': ['Min Cost to Connect All Points', 'M'],
    'jump-game': ['Jump Game', 'M'], 'jump-game-ii': ['Jump Game II', 'M'], 'gas-station': ['Gas Station', 'M'], 'hand-of-straights': ['Hand of Straights', 'M'],
    'partition-labels': ['Partition Labels', 'M'],
    'climbing-stairs': ['Climbing Stairs', 'E'], 'min-cost-climbing-stairs': ['Min Cost Climbing Stairs', 'E'], 'house-robber': ['House Robber', 'M'],
    'house-robber-ii': ['House Robber II', 'M'], 'decode-ways': ['Decode Ways', 'M'],
    'partition-equal-subset-sum': ['Partition Equal Subset Sum', 'M'], 'coin-change': ['Coin Change', 'M'], 'coin-change-ii': ['Coin Change II', 'M'],
    'target-sum': ['Target Sum', 'M'],
    'longest-increasing-subsequence': ['Longest Increasing Subsequence', 'M'], 'longest-common-subsequence': ['Longest Common Subsequence', 'M'],
    'word-break': ['Word Break', 'M'], 'longest-palindromic-substring': ['Longest Palindromic Substring', 'M'],
    'unique-paths': ['Unique Paths', 'M'], 'edit-distance': ['Edit Distance', 'M'],
    'best-time-to-buy-and-sell-stock-with-cooldown': ['Best Time to Buy and Sell Stock with Cooldown', 'M'], 'house-robber-iii': ['House Robber III', 'M'],
    'burst-balloons': ['Burst Balloons', 'H'], 'distinct-subsequences': ['Distinct Subsequences', 'H'],
    'implement-trie-prefix-tree': ['Implement Trie (Prefix Tree)', 'M'], 'design-add-and-search-words-data-structure': ['Design Add and Search Words', 'M'],
    'word-search-ii': ['Word Search II', 'H'], 'lru-cache': ['LRU Cache', 'M'], 'time-based-key-value-store': ['Time Based Key-Value Store', 'M'],
    'task-scheduler': ['Task Scheduler', 'M'], 'merge-k-sorted-lists': ['Merge k Sorted Lists', 'H'], 'design-twitter': ['Design Twitter', 'M'],
    'sliding-window-maximum': ['Sliding Window Maximum', 'H'],
    'single-number': ['Single Number', 'E'], 'number-of-1-bits': ['Number of 1 Bits', 'E'], 'counting-bits': ['Counting Bits', 'E'],
    'reverse-bits': ['Reverse Bits', 'E'], 'missing-number': ['Missing Number', 'E'], 'powx-n': ['Pow(x, n)', 'M'],
    'rotate-image': ['Rotate Image', 'M'], 'spiral-matrix': ['Spiral Matrix', 'M'], 'set-matrix-zeroes': ['Set Matrix Zeroes', 'M'],
    'find-the-duplicate-number': ['Find the Duplicate Number', 'M'], 'first-missing-positive': ['First Missing Positive', 'H'],
    'trapping-rain-water': ['Trapping Rain Water', 'H'], 'maximum-product-subarray': ['Maximum Product Subarray', 'M'],
    'reverse-nodes-in-k-group': ['Reverse Nodes in k-Group', 'H'],
    // maintenance pool (phase 3)
    'maximum-subarray': ['Maximum Subarray', 'M'], 'sort-colors': ['Sort Colors', 'M'], 'find-all-anagrams-in-a-string': ['Find All Anagrams in a String', 'M'],
    'valid-sudoku': ['Valid Sudoku', 'M'], 'generate-parentheses': ['Generate Parentheses', 'M'], 'copy-list-with-random-pointer': ['Copy List with Random Pointer', 'M'],
    'add-two-numbers': ['Add Two Numbers', 'M'], 'serialize-and-deserialize-binary-tree': ['Serialize and Deserialize Binary Tree', 'H'],
    'combination-sum-ii': ['Combination Sum II', 'M'], 'palindrome-partitioning': ['Palindrome Partitioning', 'M'],
    'letter-combinations-of-a-phone-number': ['Letter Combinations of a Phone Number', 'M'],
    'longest-increasing-path-in-a-matrix': ['Longest Increasing Path in a Matrix', 'H'], 'reconstruct-itinerary': ['Reconstruct Itinerary', 'H'],
    'swim-in-rising-water': ['Swim in Rising Water', 'H'], 'interleaving-string': ['Interleaving String', 'M'],
    'valid-parenthesis-string': ['Valid Parenthesis String', 'M'], 'merge-triplets-to-form-target-triplet': ['Merge Triplets to Form Target Triplet', 'M'],
    'multiply-strings': ['Multiply Strings', 'M'], 'happy-number': ['Happy Number', 'E'], 'plus-one': ['Plus One', 'E'],
    'sum-of-two-integers': ['Sum of Two Integers', 'M'], 'reverse-integer': ['Reverse Integer', 'M'], 'median-of-two-sorted-arrays': ['Median of Two Sorted Arrays', 'H'],
    'longest-palindromic-subsequence': ['Longest Palindromic Subsequence', 'M'], 'palindromic-substrings': ['Palindromic Substrings', 'M'],
    'kth-largest-element-in-a-stream': ['Kth Largest Element in a Stream', 'E'], 'search-suggestions-system': ['Search Suggestions System', 'M'],
    'minimum-interval-to-include-each-query': ['Minimum Interval to Include Each Query', 'H'], 'detect-squares': ['Detect Squares', 'M'],
    'regular-expression-matching': ['Regular Expression Matching', 'H'], 'open-the-lock': ['Open the Lock', 'M'],
    'is-graph-bipartite': ['Is Graph Bipartite?', 'M'], 'shortest-path-in-binary-matrix': ['Shortest Path in Binary Matrix', 'M'],
    'online-stock-span': ['Online Stock Span', 'M'], 'asteroid-collision': ['Asteroid Collision', 'M'], 'decode-string': ['Decode String', 'M'],
    'search-a-2d-matrix-ii': ['Search a 2D Matrix II', 'M'], 'find-peak-element': ['Find Peak Element', 'M'],
    'minimum-size-subarray-sum': ['Minimum Size Subarray Sum', 'M'], 'fruit-into-baskets': ['Fruit Into Baskets', 'M'],
    'max-consecutive-ones-iii': ['Max Consecutive Ones III', 'M'], 'longest-string-chain': ['Longest String Chain', 'M'],
  };

  const MAINTENANCE_POOL = [
    'maximum-subarray', 'sort-colors', 'find-all-anagrams-in-a-string', 'minimum-size-subarray-sum', 'valid-sudoku', 'generate-parentheses',
    'copy-list-with-random-pointer', 'add-two-numbers', 'decode-string', 'asteroid-collision', 'online-stock-span', 'find-peak-element',
    'search-a-2d-matrix-ii', 'combination-sum-ii', 'palindrome-partitioning', 'letter-combinations-of-a-phone-number', 'is-graph-bipartite',
    'shortest-path-in-binary-matrix', 'open-the-lock', 'kth-largest-element-in-a-stream', 'fruit-into-baskets', 'max-consecutive-ones-iii',
    'palindromic-substrings', 'longest-palindromic-subsequence', 'interleaving-string', 'longest-string-chain', 'valid-parenthesis-string',
    'merge-triplets-to-form-target-triplet', 'search-suggestions-system', 'serialize-and-deserialize-binary-tree', 'longest-increasing-path-in-a-matrix',
    'reconstruct-itinerary', 'swim-in-rising-water', 'median-of-two-sorted-arrays', 'multiply-strings', 'happy-number', 'plus-one',
    'sum-of-two-integers', 'reverse-integer', 'detect-squares', 'minimum-interval-to-include-each-query', 'regular-expression-matching',
  ];

  // Lesson references use keyword matching against lesson titles in a track: { t: track, q: ['keyword', 'fallback keyword'] }.
  const L = (t, ...q) => ({ t, q });
  const F = 'dsa-foundations';
  const PT = 'dsa-patterns';

  // Fixed DSA syllabus for phases 1–2 (date -> topic).
  const DSA = {
    '2026-12-09': { topic: 'Big-O, arrays & hashing', lessons: [L(F, 'study dsa', 'how to study'), L(F, 'big-o', 'complexity'), L(F, 'hash')], problems: ['two-sum', 'contains-duplicate', 'valid-anagram'] },
    '2026-12-10': { topic: 'Hashing patterns', lessons: [L(PT, 'never seen', 'unseen', 'crack'), L(PT, 'hashing')], problems: ['group-anagrams', 'top-k-frequent-elements', 'product-of-array-except-self', 'longest-consecutive-sequence'] },
    '2026-12-11': { topic: 'Two pointers', lessons: [L(PT, 'two pointer')], problems: ['valid-palindrome', 'two-sum-ii-input-array-is-sorted', '3sum', 'container-with-most-water'] },
    '2026-12-12': { topic: 'Sliding window', lessons: [L(PT, 'fixed'), L(PT, 'variable')], problems: ['best-time-to-buy-and-sell-stock', 'maximum-average-subarray-i', 'longest-substring-without-repeating-characters', 'longest-repeating-character-replacement', 'permutation-in-string', 'minimum-window-substring'] },
    '2026-12-13': { topic: 'Prefix sums & stacks', lessons: [L(PT, 'prefix'), L(F, 'stacks, queues')], problems: ['range-sum-query-immutable', 'subarray-sum-equals-k', 'continuous-subarray-sum', 'valid-parentheses', 'min-stack', 'evaluate-reverse-polish-notation'] },
    '2026-12-14': { topic: 'Binary search', lessons: [L(F, 'binary search'), L(PT, 'rotated', 'sorted')], problems: ['binary-search', 'search-a-2d-matrix', 'find-minimum-in-rotated-sorted-array', 'search-in-rotated-sorted-array'] },
    '2026-12-15': { topic: 'Binary search on the answer', lessons: [L(PT, 'answer')], problems: ['koko-eating-bananas', 'capacity-to-ship-packages-within-d-days', 'split-array-largest-sum'] },
    '2026-12-16': { topic: 'Linked lists', lessons: [L(F, 'linked list'), L(PT, 'fast')], problems: ['reverse-linked-list', 'merge-two-sorted-lists', 'linked-list-cycle', 'reorder-list', 'remove-nth-node-from-end-of-list'] },
    '2026-12-17': { topic: 'Monotonic stack', lessons: [L(PT, 'monotonic stack')], problems: ['next-greater-element-i', 'daily-temperatures', 'car-fleet', 'largest-rectangle-in-histogram'] },
    '2026-12-18': { topic: 'Trees: traversals', lessons: [L(F, 'trees', 'tree')], problems: ['invert-binary-tree', 'maximum-depth-of-binary-tree', 'same-tree', 'subtree-of-another-tree', 'binary-tree-level-order-traversal'] },
    '2026-12-19': { topic: 'Trees: DFS & BFS patterns', lessons: [L(PT, 'tree dfs'), L(PT, 'tree bfs')], problems: ['diameter-of-binary-tree', 'balanced-binary-tree', 'path-sum', 'lowest-common-ancestor-of-a-binary-tree', 'binary-tree-right-side-view', 'count-good-nodes-in-binary-tree', 'binary-tree-maximum-path-sum'] },
    '2026-12-20': { topic: 'BSTs & heaps', lessons: [L(PT, 'bst'), L(F, 'heap'), L(PT, 'heap')], problems: ['validate-binary-search-tree', 'kth-smallest-element-in-a-bst', 'lowest-common-ancestor-of-a-binary-search-tree', 'construct-binary-tree-from-preorder-and-inorder-traversal', 'kth-largest-element-in-an-array', 'last-stone-weight', 'k-closest-points-to-origin', 'find-median-from-data-stream'] },
    '2026-12-21': { topic: 'Intervals', lessons: [L(PT, 'interval')], problems: ['merge-intervals', 'insert-interval', 'non-overlapping-intervals', 'minimum-number-of-arrows-to-burst-balloons'] },
    '2026-12-22': { topic: 'Revision before the break', lessons: [L(PT, 'drill', 'recognition')], problems: [], resolve: ['longest-consecutive-sequence', 'minimum-window-substring', 'search-in-rotated-sorted-array', 'largest-rectangle-in-histogram', 'binary-tree-maximum-path-sum', 'find-median-from-data-stream'] },
    '2026-12-31': { topic: 'Re-entry: re-solve from memory', lessons: [L(PT, 'never seen', 'unseen', 'crack')], problems: [], resolve: ['3sum', 'longest-substring-without-repeating-characters', 'koko-eating-bananas', 'daily-temperatures', 'lowest-common-ancestor-of-a-binary-tree', 'merge-intervals'] },
    '2027-01-01': { topic: 'Backtracking', lessons: [L(F, 'recursion:', 'think recursively'), L(PT, 'backtracking')], problems: ['subsets', 'permutations', 'combination-sum', 'subsets-ii', 'word-search', 'n-queens'] },
    '2027-01-02': { topic: 'Graphs: BFS & DFS', lessons: [L(F, 'graphs 1', 'bfs'), L(F, 'graphs 2', 'dfs'), L(PT, 'graph bfs'), L(PT, 'graph dfs')], problems: ['number-of-islands', 'max-area-of-island', 'clone-graph', 'rotting-oranges', 'pacific-atlantic-water-flow', 'surrounded-regions', 'word-ladder'] },
    '2027-01-03': { topic: 'Topological sort & union-find', lessons: [L(PT, 'topological'), L(PT, 'union')], problems: ['course-schedule', 'course-schedule-ii', 'number-of-provinces', 'redundant-connection', 'number-of-operations-to-make-network-connected', 'accounts-merge'] },
    '2027-01-04': { topic: 'Shortest paths & MST', lessons: [L(PT, 'shortest paths and', 'dijkstra')], problems: ['network-delay-time', 'cheapest-flights-within-k-stops', 'path-with-minimum-effort', 'min-cost-to-connect-all-points'] },
    '2027-01-05': { topic: 'Greedy', lessons: [L(PT, 'greedy')], problems: ['jump-game', 'jump-game-ii', 'gas-station', 'hand-of-straights', 'partition-labels'] },
    '2027-01-06': { topic: 'DP 1: how to think, 1D DP', lessons: [L(PT, 'dynamic programming 1', 'dp 1', '1d')], problems: ['climbing-stairs', 'min-cost-climbing-stairs', 'house-robber', 'house-robber-ii', 'decode-ways'] },
    '2027-01-07': { topic: 'DP 2: knapsack family', lessons: [L(PT, 'knapsack')], problems: ['partition-equal-subset-sum', 'target-sum', 'coin-change', 'coin-change-ii'] },
    '2027-01-08': { topic: 'DP 3: subsequences & strings', lessons: [L(PT, 'subsequence')], problems: ['longest-increasing-subsequence', 'longest-common-subsequence', 'word-break', 'longest-palindromic-substring'] },
    '2027-01-09': { topic: 'DP 4: grid, interval, trees, state machines', lessons: [L(PT, 'grid dp', 'dp 4', 'interval dp')], problems: ['unique-paths', 'edit-distance', 'best-time-to-buy-and-sell-stock-with-cooldown', 'house-robber-iii', 'distinct-subsequences', 'burst-balloons'] },
    '2027-01-10': { topic: 'Tries & design problems', lessons: [L(F, 'trie'), L(PT, 'design')], problems: ['implement-trie-prefix-tree', 'design-add-and-search-words-data-structure', 'word-search-ii', 'lru-cache', 'time-based-key-value-store'] },
    '2027-01-11': { topic: 'Heaps advanced & monotonic deque', lessons: [L(PT, 'deque')], problems: ['task-scheduler', 'merge-k-sorted-lists', 'design-twitter', 'sliding-window-maximum'] },
    '2027-01-12': { topic: 'Bit manipulation & math', lessons: [L(F, 'bit'), L(F, 'math')], problems: ['single-number', 'number-of-1-bits', 'counting-bits', 'reverse-bits', 'missing-number', 'powx-n'] },
    '2027-01-13': { topic: 'Timed mock A (40 min per problem)', lessons: [L(F, 'arrays')], problems: ['rotate-image', 'spiral-matrix', 'set-matrix-zeroes'], mock: true },
    '2027-01-14': { topic: 'Cyclic sort + your weakest pattern', lessons: [L(PT, 'cyclic')], problems: ['find-the-duplicate-number', 'first-missing-positive'] },
    '2027-01-15': { topic: 'Timed mock B (hard mix)', lessons: [], problems: ['trapping-rain-water', 'maximum-product-subarray', 'reverse-nodes-in-k-group'], mock: true },
    '2027-01-16': { topic: 'Full mock interview loop', lessons: [], problems: [], mock: true },
    '2027-01-17': { topic: 'Readiness checkpoint', lessons: [L(PT, 'drill', 'recognition')], problems: [] },
  };

  // Milestone builds (date -> task). These turn reading into doing.
  const MILESTONES = {
    '2026-12-13': { kind: 'ml', label: 'Colab warm-up: NumPy arrays, broadcasting, and a matrix multiply written by hand vs `@`' },
    '2026-12-20': { kind: 'ml', label: 'Build: linear regression with gradient descent from scratch in NumPy, plot the loss curve' },
    '2027-01-02': { kind: 'beh', label: 'Behavioral: write 6 STAR stories into your story bank (see Behavioral track)' },
    '2027-01-03': { kind: 'ml', label: 'Build: logistic regression on a real dataset; report precision, recall, F1, ROC-AUC' },
    '2027-01-09': { kind: 'beh', label: 'Behavioral: rehearse "Tell me about yourself" + 3 stories aloud, record yourself once' },
    '2027-01-10': { kind: 'ml', label: 'GenAI interview primer: explain attention, RAG, fine-tuning vs RAG, and agents aloud in 2 minutes each' },
    '2027-01-16': { kind: 'mock', label: 'Mock loop: 2 DSA (45 min each) + 1 system design (45 min) + behavioral, with a peer or on a mock platform' },
    '2027-01-17': { kind: 'ml', label: 'Build: scikit-learn Pipeline end-to-end on Kaggle Titanic; make a submission' },
    '2027-01-24': { kind: 'ml', label: 'Build: micrograd from scratch (Karpathy, Zero to Hero ep. 1) and train a tiny MLP' },
    '2027-01-31': { kind: 'ml', label: "Build: Karpathy's \"Let's build GPT\" on tiny Shakespeare; annotate every line" },
    '2027-02-07': { kind: 'ml', label: 'Build: a RAG app over your own notes (embeddings + vector search + LLM API) with a 20-question eval set' },
  };

  const PLAN = {
    start: '2026-12-09',
    end: '2027-02-10',
    ready: '2027-01-17',
    away: { from: '2026-12-23', to: '2026-12-30', label: 'Away — no plan. Optional: 10 minutes of flashcards if you feel like it.' },
    phases: [
      { id: 1, from: '2026-12-09', to: '2026-12-22', title: 'Rebuild the base', note: 'DSA core patterns, system design fundamentals, CS core on the phone, Python + math for ML.' },
      { id: 2, from: '2026-12-31', to: '2027-01-17', title: 'Interview sprint', note: 'Graphs, DP, mocks, case studies, behavioral, classic ML + a GenAI primer.' },
      { id: 3, from: '2027-01-18', to: '2027-02-10', title: 'Go deep on AI', note: 'Deep learning, LLMs from scratch, the frontier. DSA and system design on maintenance.' },
    ],
  };

  // Block templates. kind: dsa | sd | cs | ml | side | recap | review | mock | beh
  // q = lesson queue, n = lessons per block; pq = problem queue size.
  function blocksFor(date, dow, phase) {
    const wk = dow === 0 || dow === 6;
    const B = (id, time, kind, label, mins, extra) => Object.assign({ id, time, kind, label, mins }, extra || {});
    if (phase < 3) {
      if (!wk) {
        const late = dow === 3
          ? B('side', '00:15', 'side', 'Side project', 45)
          : B('ml', '00:15', 'ml', 'ML / GenAI', 45, { q: 'ml', n: 2 });
        const mid = dow === 2 || dow === 4
          ? B('cs', '23:15', 'cs', 'CS fundamentals (laptop, with notes)', 60, { q: 'cs', n: 3 })
          : B('sd', '23:15', 'sd', 'System design', 60, { q: 'sdf', n: 2 });
        return [
          B('dsa', '21:00', 'dsa', 'DSA', 120),
          mid,
          late,
          B('recap', '01:00', 'recap', 'Recap: write 3 things you learned from memory, then check', 15),
        ];
      }
      const sat = dow === 6;
      return [
        B('dsa', '11:00', 'dsa', 'DSA — learn the pattern, solve', 120),
        B('sdc', '14:00', 'sd', 'System design case study — sketch yours first, then read', 120, { q: 'sdc', n: 1 }),
        B('side', '16:15', 'side', 'Side project', 90),
        B('cs', '18:00', 'cs', 'CS fundamentals / LLD', 60, { q: 'cs', n: 3 }),
        B('ml', '21:00', 'ml', 'ML / GenAI — read, then run the code in Colab', 120, { q: 'ml', n: 4 }),
        sat
          ? B('dsa2', '23:15', 'dsa', 'DSA — finish the set, then re-solve 2 from this week', 90)
          : B('weekly', '23:15', 'review', 'Weekly review: re-solve 3 from the error log, retro, plan next week', 90),
      ];
    }
    if (!wk) {
      const mid = dow === 3
        ? B('side', '00:15', 'side', 'Side project', 45)
        : dow === 1 || dow === 4
          ? B('sdc', '00:15', 'sd', 'System design case study', 45, { q: 'sdc', n: 1 })
          : B('cs', '00:15', 'cs', 'CS fundamentals', 45, { q: 'cs', n: 2 });
      return [
        B('dsa', '21:00', 'dsa', 'DSA maintenance — mixed problems', 60, { pq: 2 }),
        B('ml', '22:00', 'ml', 'ML / GenAI deep block', 120, { q: 'ml', n: 3 }),
        mid,
        B('recap', '01:00', 'recap', 'Recap: write 3 things you learned from memory, then check', 15),
      ];
    }
    return [
      B('dsa', '11:00', 'dsa', 'DSA maintenance — mixed problems', 90, { pq: 3 }),
      B('ml', '14:00', 'ml', 'ML / GenAI deep block — code along', 240, { q: 'ml', n: 5 }),
      B('side', '18:15', 'side', 'Side project', 90),
      B('sdc', '21:00', 'sd', 'System design case study', 90, { q: 'sdc', n: 1 }),
      dow === 0
        ? B('weekly', '22:45', 'review', 'Weekly review: retro, re-solve 3, plan next week', 60)
        : B('mlb', '22:45', 'ml', 'Build session (this week\'s milestone)', 90),
    ];
  }

  const PHONE = [
    { id: 'cards', label: 'Flashcards (morning, 10–15 min)' },
    { id: 'phone-play', label: 'Playbook: how people land top jobs', q: 'play', n: 1 },
    { id: 'phone-cs', label: 'CS lessons on the phone (commute / lunch)', q: 'cs', n: 3 },
  ];

  const INTERVIEW_CHECKLIST = [
    { from: 99, to: 6, items: [
      'Read the job description; list the 5 skills it stresses and map each to a story or project',
      'Company-tagged problems: do 2–3 per day from the LeetCode company tag (last 6 months)',
      'Re-solve 10 classics from your error log, timed',
      'System design: redo 3 case studies closest to the company product, out loud, 35 minutes each',
      'Behavioral: tailor 6 STAR stories to the company values',
    ] },
    { from: 5, to: 2, items: [
      'One full mock (DSA + SD) with a peer or mock platform',
      'Flashcards: clear the due pile daily (CS + SD decks)',
      'Prepare "Tell me about yourself" (90 seconds) and 3 questions to ask them',
      'Review your own projects: architecture, trade-offs, numbers, what you would change',
    ] },
    { from: 1, to: 1, items: [
      'Light day: pattern drill + 2 easy warm-ups only',
      'Check logistics: link / address, ID, setup, charger, quiet room, water',
      'Sleep before 1am',
    ] },
    { from: 0, to: 0, items: [
      'Warm-up: one easy problem 60 minutes before',
      'In the room: clarify, examples, brute force, optimise, code, test, complexity — think aloud',
      'After: write down every question asked into the error log',
    ] },
  ];

  // Curated resources. type: course | video | book | site | practice | paper | newsletter
  const RESOURCES = [
    { cat: 'Learn how to learn', items: [
      ['Learning How to Learn', 'Barbara Oakley · Coursera', 'course', 'https://www.coursera.org/learn/learning-how-to-learn', 'Focused vs diffuse mode, chunking, procrastination. Do this first, in a weekend.'],
      ['Make It Stick', 'Brown, Roediger, McDaniel', 'book', 'https://www.retrievalpractice.org/make-it-stick', 'The research behind retrieval practice, spacing, interleaving.'],
      ['How to write good prompts (for spaced repetition)', 'Andy Matuschak', 'site', 'https://andymatuschak.org/prompts/', 'Write flashcards that build understanding instead of trivia.'],
      ['Augmenting long-term memory', 'Michael Nielsen', 'site', 'http://augmentingcognition.com/ltm.html', 'How an expert uses spaced repetition to read papers deeply.'],
    ] },
    { cat: 'DSA', items: [
      ['NeetCode Roadmap + 150', 'NeetCode', 'practice', 'https://neetcode.io/roadmap', 'Pattern-ordered problem list with free video explanations. Your main problem source.'],
      ["Striver's A2Z DSA Sheet", 'takeUforward', 'practice', 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2', 'Exhaustive, C++-friendly sheet with videos when you want more depth on a topic.'],
      ['Tech Interview Handbook + Grind 75', 'Yangshun Tay', 'site', 'https://www.techinterviewhandbook.org/grind75', 'Customisable week-by-week plan, cheat sheets per topic.'],
      ['LeetCode Patterns', 'Sean Prashad', 'practice', 'https://seanprashad.com/leetcode-patterns/', 'Filter problems by pattern and company.'],
      ['VisuAlgo', 'NUS', 'site', 'https://visualgo.net/', 'Animated data structures and algorithms. Watch before coding a structure.'],
      ['Algorithms playlist', 'Abdul Bari · YouTube', 'video', 'https://www.youtube.com/playlist?list=PLDN4rrl48XKpZkf03iYFl-O29szjTrs_O', 'Whiteboard-clear explanations of classic algorithms.'],
      ["Competitive Programmer's Handbook", 'Antti Laaksonen', 'book', 'https://cses.fi/book/book.pdf', 'Free, C++, compact. Great for graphs, DP, and bit tricks.'],
      ['cp-algorithms', 'community', 'site', 'https://cp-algorithms.com/', 'Reference implementations: Dijkstra, DSU, KMP, segment trees.'],
      ['learncpp.com', 'Alex', 'site', 'https://www.learncpp.com/', 'Best free modern C++ tutorial. Use alongside the C++ track.'],
      ['cppreference', 'community', 'site', 'https://en.cppreference.com/', 'The STL reference. Look up complexities and iterator rules here.'],
    ] },
    { cat: 'System design', items: [
      ['Hello Interview — System Design in a Hurry', 'Hello Interview', 'site', 'https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction', 'The most interview-shaped free guide; read alongside the case studies.'],
      ['System Design Primer', 'Donne Martin · GitHub', 'site', 'https://github.com/donnemartin/system-design-primer', 'The classic free index of concepts and worked designs.'],
      ['System Design Interview Vol. 1 & 2', 'Alex Xu (ByteByteGo)', 'book', 'https://bytebytego.com/', 'Step-by-step case studies. Vol. 1 first.'],
      ['Designing Data-Intensive Applications', 'Martin Kleppmann', 'book', 'https://dataintensive.net/', 'The book that makes you the most knowledgeable person in the room on databases and distributed systems.'],
      ['ByteByteGo YouTube', 'Alex Xu', 'video', 'https://www.youtube.com/@ByteByteGo', 'Short animated explainers; great on the phone.'],
      ['Gaurav Sen', 'YouTube', 'video', 'https://www.youtube.com/@gkcs', 'Intuition-first system design videos.'],
      ['Jordan has no life', 'YouTube', 'video', 'https://www.youtube.com/@jordanhasnolife5163', 'Deep, DDIA-grounded system design walk-throughs.'],
      ['Distributed Systems lectures', 'Martin Kleppmann · Cambridge', 'video', 'https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB', 'Clocks, replication, consensus — properly.'],
      ['Awesome Low-Level Design', 'Ashish Pratap Singh', 'site', 'https://github.com/ashishps1/awesome-low-level-design', 'LLD problems with solutions for machine-coding rounds.'],
      ['Refactoring.Guru design patterns', 'Alexander Shvets', 'site', 'https://refactoring.guru/design-patterns', 'Every GoF pattern with diagrams and C++ code.'],
    ] },
    { cat: 'CS fundamentals', items: [
      ['Operating Systems: Three Easy Pieces', 'Arpaci-Dusseau', 'book', 'https://pages.cs.wisc.edu/~remzi/OSTEP/', 'Free and readable. Read the concurrency and virtualization parts.'],
      ['Gate Smashers', 'YouTube', 'video', 'https://www.youtube.com/@GateSmashers', 'Quick OS, DBMS, CN explanations for interview revision.'],
      ['CMU 15-445 Database Systems', 'Andy Pavlo', 'course', 'https://15445.courses.cs.cmu.edu/', 'The best database internals course; lectures on YouTube.'],
      ['Use The Index, Luke', 'Markus Winand', 'site', 'https://use-the-index-luke.com/', 'SQL indexing explained for developers.'],
      ['SQL 50 study plan', 'LeetCode', 'practice', 'https://leetcode.com/studyplan/top-sql-50/', 'Do 2–3 a day on the phone browser in phase 2.'],
      ['Computer Networking: A Top-Down Approach', 'Kurose & Ross', 'book', 'https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm', 'Free video lectures by the authors.'],
      ['High Performance Browser Networking', 'Ilya Grigorik', 'book', 'https://hpbn.co/', 'Free. TCP, TLS, HTTP/2, WebSockets from a web engineer’s view.'],
      ['The Missing Semester', 'MIT', 'course', 'https://missing.csail.mit.edu/', 'Shell, git, debugging — the tools nobody teaches.'],
      ['Teach Yourself CS', 'Oz Nova & Myles Byrne', 'site', 'https://teachyourselfcs.com/', 'Long-term map once interviews are done.'],
    ] },
    { cat: 'Python & math for ML', items: [
      ['NumPy: the absolute basics', 'numpy.org', 'site', 'https://numpy.org/doc/stable/user/absolute_beginners.html', 'Arrays, shapes, broadcasting.'],
      ['Essence of Linear Algebra', '3Blue1Brown', 'video', 'https://www.3blue1brown.com/topics/linear-algebra', 'Watch on the phone. Matrices as transformations will click.'],
      ['Essence of Calculus', '3Blue1Brown', 'video', 'https://www.3blue1brown.com/topics/calculus', 'Derivatives and the chain rule visually.'],
      ['StatQuest', 'Josh Starmer', 'video', 'https://www.youtube.com/@statquest', 'Statistics and ML algorithms, one clear idea per video.'],
      ['Mathematics for Machine Learning', 'Deisenroth, Faisal, Ong', 'book', 'https://mml-book.github.io/', 'Free reference when you want the full math.'],
    ] },
    { cat: 'Machine learning', items: [
      ['Machine Learning Specialization', 'Andrew Ng · Coursera', 'course', 'https://www.coursera.org/specializations/machine-learning-introduction', 'The gentlest rigorous start. Audit for free.'],
      ['Hands-On Machine Learning (3rd ed.)', 'Aurélien Géron', 'book', 'https://github.com/ageron/handson-ml3', 'The practical bible: scikit-learn then deep learning. Notebooks are free.'],
      ['An Introduction to Statistical Learning (Python)', 'James, Witten, Hastie, Tibshirani', 'book', 'https://www.statlearning.com/', 'Free. The theory behind classic ML, clearly.'],
      ['Kaggle Learn', 'Kaggle', 'course', 'https://www.kaggle.com/learn', 'Short hands-on micro-courses; then do competitions.'],
      ['scikit-learn User Guide', 'scikit-learn', 'site', 'https://scikit-learn.org/stable/user_guide.html', 'Read the guide, not just the API.'],
    ] },
    { cat: 'Deep learning', items: [
      ['Neural Networks: Zero to Hero', 'Andrej Karpathy', 'video', 'https://karpathy.ai/zero-to-hero.html', 'The single best path from backprop to GPT, in code. Type along, never just watch.'],
      ['Practical Deep Learning for Coders', 'fast.ai', 'course', 'https://course.fast.ai/', 'Top-down: train real models in lesson 1, understand them by lesson 8.'],
      ['Dive into Deep Learning', 'd2l.ai', 'book', 'https://d2l.ai/', 'Free interactive book with PyTorch code for every concept.'],
      ['Understanding Deep Learning', 'Simon Prince', 'book', 'https://udlbook.github.io/udlbook/', 'Free, modern, beautifully illustrated. Includes transformers and diffusion.'],
      ['PyTorch Tutorials', 'PyTorch', 'site', 'https://pytorch.org/tutorials/', 'Learn the Basics series first.'],
      ['Neural Networks series', '3Blue1Brown', 'video', 'https://www.3blue1brown.com/topics/neural-networks', 'Backprop and transformers visualised.'],
      ['CS231n', 'Stanford', 'course', 'https://cs231n.stanford.edu/', 'CNNs and vision; notes are excellent.'],
    ] },
    { cat: 'GenAI & LLMs', items: [
      ["Let's build GPT: from scratch, in code", 'Andrej Karpathy', 'video', 'https://www.youtube.com/watch?v=kCc8FmEb1nY', 'Build a transformer line by line. Do this twice.'],
      ['Deep Dive into LLMs like ChatGPT', 'Andrej Karpathy', 'video', 'https://www.youtube.com/watch?v=7xTGNNLPyMI', 'The full stack: pretraining, post-training, RL, in 3.5 hours.'],
      ['The Illustrated Transformer', 'Jay Alammar', 'site', 'https://jalammar.github.io/illustrated-transformer/', 'The clearest diagrams of attention.'],
      ['LLM Visualization', 'Brendan Bycroft', 'site', 'https://bbycroft.net/llm', 'Walk through a GPT in 3D, every matrix multiply visible.'],
      ['The Annotated Transformer', 'Harvard NLP', 'site', 'https://nlp.seas.harvard.edu/annotated-transformer/', 'The original paper, implemented line by line.'],
      ['Build a Large Language Model (From Scratch)', 'Sebastian Raschka', 'book', 'https://github.com/rasbt/LLMs-from-scratch', 'Pretrain and fine-tune a GPT yourself; code is free on GitHub.'],
      ['Hugging Face LLM Course', 'Hugging Face', 'course', 'https://huggingface.co/learn/llm-course', 'Transformers library, fine-tuning, the HF ecosystem.'],
      ['CS336: Language Modeling from Scratch', 'Stanford', 'course', 'https://stanford-cs336.github.io/', 'Advanced: tokenizers, kernels, scaling, alignment. For phase 3+.'],
      ['AI Engineering', 'Chip Huyen', 'book', 'https://www.oreilly.com/library/view/ai-engineering/9781098166298/', 'Building production apps on foundation models: evals, RAG, agents, cost.'],
      ["Lilian Weng's blog", 'Lil’Log', 'site', 'https://lilianweng.github.io/', 'Deep, well-cited surveys: agents, hallucination, RL, diffusion.'],
      ['Prompt engineering guide', 'Anthropic docs', 'site', 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview', 'Practical prompting from a frontier lab.'],
      ['OpenAI Cookbook', 'OpenAI', 'site', 'https://cookbook.openai.com/', 'Runnable recipes: RAG, evals, function calling.'],
      ['Model Context Protocol', 'modelcontextprotocol.io', 'site', 'https://modelcontextprotocol.io/', 'The standard for connecting tools to models; build a server.'],
      ['DeepLearning.AI short courses', 'DeepLearning.AI', 'course', 'https://www.deeplearning.ai/short-courses/', '1–2 hour focused courses on RAG, agents, fine-tuning.'],
    ] },
    { cat: 'Stay current', items: [
      ['Simon Willison’s Weblog', 'Simon Willison', 'newsletter', 'https://simonwillison.net/', 'Hands-on, honest notes on every new model and tool.'],
      ['Latent Space', 'swyx & Alessio', 'newsletter', 'https://www.latent.space/', 'The AI engineer’s podcast and newsletter.'],
      ['The Batch', 'DeepLearning.AI', 'newsletter', 'https://www.deeplearning.ai/the-batch/', 'Weekly digest; good on the phone.'],
      ['Import AI', 'Jack Clark', 'newsletter', 'https://importai.substack.com/', 'Weekly research digest with policy context.'],
      ['Interconnects', 'Nathan Lambert', 'newsletter', 'https://www.interconnects.ai/', 'Post-training, RL, and open models from a practitioner.'],
      ['Ahead of AI', 'Sebastian Raschka', 'newsletter', 'https://magazine.sebastianraschka.com/', 'Paper deep dives with code.'],
      ['Hugging Face Daily Papers', 'Hugging Face', 'site', 'https://huggingface.co/papers', 'What researchers are reading today.'],
      ['LMArena', 'LMSYS', 'site', 'https://lmarena.ai/', 'Crowd-ranked model leaderboard.'],
      ['Epoch AI', 'Epoch AI', 'site', 'https://epoch.ai/', 'Data on compute, models, and trends.'],
    ] },
    { cat: 'Interview practice', items: [
      ['Behavioral interview guide', 'Tech Interview Handbook', 'site', 'https://www.techinterviewhandbook.org/behavioral-interview/', 'Question bank and STAR guidance.'],
      ['interviewing.io', 'interviewing.io', 'practice', 'https://interviewing.io/', 'Anonymous mocks with engineers from top companies.'],
      ['Pramp', 'Exponent', 'practice', 'https://www.pramp.com/', 'Free peer-to-peer mock interviews.'],
      ['LeetCode contests', 'LeetCode', 'practice', 'https://leetcode.com/contest/', 'Weekly (Sun 08:00 IST) and biweekly (Sat 20:00 IST) — or do them virtually.'],
      ['levels.fyi', 'levels.fyi', 'site', 'https://www.levels.fyi/', 'Compensation data before negotiating.'],
    ] },
  ];

  window.NS_DATA = { TRACKS, QUEUES, P, MAINTENANCE_POOL, DSA, MILESTONES, PLAN, PHONE, INTERVIEW_CHECKLIST, RESOURCES, blocksFor };
})();

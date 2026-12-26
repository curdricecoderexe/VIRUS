/** Starter syllabi. Minutes are a suggested study budget per leaf. */
const n = (name, targetMinutes, children) => ({ name, ...(targetMinutes ? { targetMinutes } : {}), ...(children ? { children } : {}) })

export const TEMPLATES = [
  {
    id: 'dsa',
    label: 'DSA (placement prep)',
    root: n('DSA', 0, [
      n('Complexity analysis', 60),
      n('Arrays', 0, [n('Two pointers', 120), n('Sliding window', 120), n('Prefix sums', 90), n('Kadane & subarrays', 90)]),
      n('Strings', 0, [n('Hashing & anagrams', 90), n('Pattern matching (KMP, Z)', 120), n('Palindromes', 60)]),
      n('Linked lists', 0, [n('Reversal & pointers', 90), n('Fast & slow pointers', 60), n('Merge & sort', 60)]),
      n('Stacks & queues', 0, [n('Monotonic stack', 90), n('Deque / sliding max', 60), n('Expression parsing', 60)]),
      n('Searching & sorting', 0, [n('Binary search', 120), n('Binary search on answer', 90), n('Merge / quick sort', 90)]),
      n('Recursion & backtracking', 0, [n('Subsets & permutations', 120), n('N-Queens / Sudoku', 90)]),
      n('Trees', 0, [n('Traversals', 90), n('BST operations', 90), n('LCA & diameter', 90), n('Tries', 60)]),
      n('Heaps', 0, [n('Top-K problems', 90), n('Two heaps / median', 60)]),
      n('Graphs', 0, [n('BFS / DFS', 120), n('Topological sort', 90), n('Shortest paths (Dijkstra, Bellman-Ford)', 120), n('Union-Find', 90), n('MST (Kruskal, Prim)', 60)]),
      n('Dynamic programming', 0, [n('1D DP', 120), n('2D / grid DP', 120), n('Knapsack', 120), n('LIS / LCS', 120), n('DP on trees', 90)]),
      n('Greedy', 0, [n('Intervals', 90), n('Activity selection', 60)]),
      n('Bit manipulation', 60),
    ]),
  },
  {
    id: 'dbms',
    label: 'DBMS',
    root: n('DBMS', 0, [
      n('ER model', 60),
      n('Relational model & algebra', 90),
      n('SQL', 0, [n('Joins', 90), n('Subqueries & CTEs', 90), n('Window functions', 90), n('Indexes', 60)]),
      n('Normalization (1NF–BCNF)', 120),
      n('Transactions & ACID', 90),
      n('Concurrency control', 90),
      n('Recovery', 60),
    ]),
  },
  {
    id: 'os',
    label: 'Operating systems',
    root: n('Operating systems', 0, [
      n('Processes & threads', 90),
      n('CPU scheduling', 90),
      n('Synchronization', 0, [n('Locks & semaphores', 90), n('Classic problems', 60)]),
      n('Deadlocks', 60),
      n('Memory management', 0, [n('Paging & segmentation', 90), n('Virtual memory', 90)]),
      n('File systems', 60),
    ]),
  },
  {
    id: 'cn',
    label: 'Computer networks',
    root: n('Computer networks', 0, [
      n('OSI & TCP/IP models', 60),
      n('Application layer (HTTP, DNS)', 90),
      n('Transport layer (TCP, UDP)', 120),
      n('Network layer (IP, routing)', 120),
      n('Data link layer', 60),
      n('Security basics (TLS)', 60),
    ]),
  },
]

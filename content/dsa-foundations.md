# How to study DSA so it sticks
<!-- mins: 9 | tags: dsa, study-method, interview-framework, communication -->

## The problem

Most people "study" DSA by reading a solution, nodding, and moving on. A week later they cannot solve the same problem. Recognition feels like understanding, but interviews test recall and construction.

The goal is not to remember 500 solutions. It is to own about 20 building blocks and 15-20 patterns so well that a new problem looks like a remix of things you already know.

## Intuition: you are training a pattern-matcher

Think of a chess player. They do not calculate every move from scratch. They see a position and recognise "this is a fork pattern". That recognition comes from many deliberate repetitions, not from reading.

Your brain works the same way. Each problem you genuinely struggle with and then re-solve builds a link: "sorted array + find a pair" leads to "two pointers". You want these links to fire quickly under pressure.

## The method

**1. Learn building blocks before patterns.** You cannot use a heap-based pattern if you are unsure how a heap works. This file covers the blocks. The patterns file covers how to combine them.

**2. Pattern-first practice.** Do 5-8 problems of the same pattern in a row, then mix. Grouping builds the pattern; mixing trains you to recognise which pattern applies.

**3. Struggle 20-30 minutes, then study.** Real attempt first: write examples, try brute force, look for structure. If you are stuck after 20-30 minutes with no new ideas, read the solution. Struggling longer has sharply diminishing returns; not struggling at all means nothing sticks.

**4. Study the solution actively.** Do not just read it. Ask: what is the key insight? What signal in the problem should have pointed me to it? Then close the tab and write the code yourself.

**5. Re-solve from scratch after 1, 3 and 7 days.** This is spaced repetition. If you can produce the solution cold on day 7, you own it. If not, the clock resets.

**6. Keep an error log.** One line per failure, focused on the cause, not the problem.

```text
Date   | Problem                 | Why I failed                         | Fix / signal
-------+-------------------------+--------------------------------------+-------------------------------
03 Dec | Search in rotated array | Did not see one half is always sorted| "rotated sorted" -> check which half is sorted
05 Dec | Merge intervals         | Forgot to sort by start first        | intervals -> sort first, almost always
06 Dec | Subarray sum = k        | Tried sliding window with negatives  | negatives break window -> prefix sum + hashmap
```

Reviewing this log weekly is more valuable than doing ten new problems.

**7. Explain aloud.** Explain the solution as if teaching someone (rubber duck, or your phone's voice recorder). Gaps in understanding become obvious the moment you try to say "and then we..." and cannot finish the sentence.

## The interview problem-solving framework

Use the same seven steps every time, so under stress you never wonder what to do next.

| Step | What you do | Typical time (45 min interview) |
|---|---|---|
| 1. Clarify | Restate the problem. Ask about input size, ranges, negatives, duplicates, empty input, return format. | 2-3 min |
| 2. Examples | Work one normal example by hand, plus one edge case. | 2-3 min |
| 3. Brute force | State the obvious solution and its complexity. Do not code it unless asked. | 1-2 min |
| 4. Optimise | Find the bottleneck in brute force; pick a data structure or pattern that removes it. | 5-10 min |
| 5. Code | Write clean code with good names. Talk while writing. | 10-15 min |
| 6. Test | Dry-run your code on the example, then on edge cases. Fix bugs calmly. | 3-5 min |
| 7. Complexity | State time and space, and justify them. | 1 min |

### Worked example of steps 1-4

Problem: "Given an array of integers and a target, return indices of two numbers that sum to target."

```text
Clarify : exactly one answer? can I use same element twice? (no) n up to? (1e5)
Example : [2, 7, 11, 15], target 9 -> [0, 1]
Brute   : try every pair i < j -> O(n^2) time, O(1) space. 1e5^2 = 1e10, too slow.
Bottleneck: for each x, we scan the array looking for (target - x).
Optimise: "have I seen target - x before?" is a lookup -> hash map value->index.
          one pass: O(n) time, O(n) space.
```

Notice the move in step 4: name the repeated work, then pick a structure that does it faster. That single habit solves a huge share of problems.

## How to communicate

Interviewers grade your process, not just the final code. Silence gives them nothing to grade.

- **Think out loud, but in structured sentences.** "The brute force is O(n^2) because for each element we scan the rest. The repeated work is the scan, so I want O(1) lookup."
- **Get buy-in before coding.** "I am going to use a hash map for O(n). Does that sound good?" This avoids coding the wrong thing for 15 minutes.
- **Name trade-offs.** "Sorting gives O(1) extra space but O(n log n) time and loses the original indices."
- **When stuck, say what you are trying.** "I am checking whether sorting helps... it loses indices, so let me think about hashing instead." Interviewers often hint when they can see your reasoning.
- **Test like an engineer.** Walk through your code line by line with real values, not "this should work".

## Common pitfalls

- Doing hundreds of problems once instead of fewer problems several times.
- Reading solutions after 2 minutes. You skip the struggle that builds memory.
- Jumping into code before agreeing on an approach.
- Never practising with a timer or out loud, then freezing in the real thing.
- Memorising code instead of the one-sentence insight behind it.

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - run the full 7-step framework out loud
- [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (Easy) - state brute force, then optimise
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) (Easy) - compare two approaches and their trade-offs
- [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) (Easy) - find the repeated work in brute force

### Check yourself
- How long should you struggle before reading a solution? :: About 20-30 minutes of genuine attempts; stop earlier only if you have truly run out of new ideas.
- What is the re-solve schedule after learning a solution? :: Re-solve from scratch (no peeking) after 1, 3 and 7 days.
- What are the seven steps of the interview framework? :: Clarify, examples, brute force, optimise, code, test, complexity.
- What is the key move when optimising a brute force? :: Identify the repeated work (the bottleneck) and pick a data structure or pattern that does that work faster.
- Why get buy-in before coding? :: So you do not spend 15 minutes coding an approach the interviewer would have redirected; it also shows collaboration.

### Flashcards
- What should an error log entry capture? :: The cause of failure and the signal you missed, not just the problem name.
- Why do 5-8 problems of one pattern, then mix? :: Grouping builds the pattern; mixing trains recognition of which pattern applies.
- Typical clarifying questions to ask :: Input size, value ranges, negatives, duplicates, empty input, expected output format, whether input is sorted.
- Why explain solutions aloud? :: Gaps in understanding show up immediately when you cannot finish a sentence; it also rehearses interview communication.
- What to say when stuck in an interview? :: Narrate what you are trying and why it fails; interviewers hint when they can see your reasoning.
- What should you memorise from a solution? :: The one-sentence key insight and the signal that points to it, not the code.

# Complexity analysis: Big-O, Omega, Theta
<!-- mins: 11 | tags: dsa, big-o, amortized, complexity -->

## Why it exists

You need a way to compare algorithms that does not depend on the machine, the compiler, or the input you happened to test. Complexity analysis asks: as the input size n grows, how does the work grow?

In interviews, it also tells you which algorithm is even allowed before you write a line of code.

## Intuition

Imagine you have to find a name in a phone book of n pages.

- Read every page: work grows with n. Double the book, double the work. That is O(n).
- Open the middle, discard half, repeat: double the book, one extra step. That is O(log n).
- Compare every page with every other page: double the book, four times the work. That is O(n^2).

Big-O ignores constants and small terms because, for large n, the growth shape dominates everything else.

## Precise definitions

Let f(n) be the number of operations an algorithm performs.

- **Big-O (upper bound):** f(n) = O(g(n)) if there exist constants c > 0 and n0 such that f(n) <= c * g(n) for all n >= n0. "Grows no faster than g."
- **Big-Omega (lower bound):** f(n) = Omega(g(n)) if f(n) >= c * g(n) for all n >= n0. "Grows at least as fast as g."
- **Big-Theta (tight bound):** both O(g) and Omega(g). "Grows exactly like g, up to constants."

Example: f(n) = 3n^2 + 5n + 20. For n >= 1, f(n) <= 28n^2, so it is O(n^2). Also f(n) >= 3n^2, so Omega(n^2). Hence Theta(n^2).

Technically 3n^2 is also O(n^3) (a loose upper bound). In interviews, "Big-O" colloquially means the tight bound. Always give the tightest one you can justify.

**Bounds are not cases.** Best, average and worst case describe which inputs you consider. O, Omega, Theta describe how tightly you bound the function for that case. "Quicksort worst case is Theta(n^2)" is a valid sentence.

## Counting operations

Rules of thumb:

- Sequential blocks add: O(n) then O(n^2) is O(n^2).
- Nested loops multiply, if inner work does not depend on the outer index in a way that shrinks it.
- Drop constants and lower-order terms.
- Different inputs get different variables: looping over arrays of size n and m is O(n + m), not O(n).

```cpp
// O(n^2): for each i, the inner loop runs n - i - 1 times.
// Total = (n-1) + (n-2) + ... + 0 = n(n-1)/2 -> Theta(n^2)
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++)
        if (a[i] + a[j] == target) return true;

// O(log n): i doubles each step, so it reaches n after about log2(n) steps.
for (int i = 1; i < n; i *= 2) work();

// O(n log n): outer runs n times, inner log n times.
for (int i = 0; i < n; i++)
    for (int j = 1; j < n; j *= 2) work();
```

## log n intuition

log2(n) answers: "how many times can I halve n before reaching 1?"

```text
n          log2(n)
1,000      ~10
1,000,000  ~20
1e9        ~30
```

Any time the problem size is cut by a constant fraction each step (binary search, balanced tree height, repeated halving), expect log n. That is why log n algorithms feel almost free: a billion elements need about 30 steps.

## Amortized analysis: vector doubling

`std::vector::push_back` is usually O(1), but when the buffer is full it allocates a buffer twice as large and copies everything: O(n) for that one push. Is push_back O(n)?

Amortized analysis averages the cost over a sequence of operations. Trace pushing 9 elements into a vector starting with capacity 1:

```text
push #  size before  capacity  copies on this push
1       0            1         0
2       1            1 -> 2    1
3       2            2 -> 4    2
4       3            4         0
5       4            4 -> 8    4
6-8     5..7         8         0
9       8            8 -> 16   8
total copies = 1 + 2 + 4 + 8 = 15 < 2 * 9
```

Copies form a geometric series 1 + 2 + 4 + ... + n < 2n. So n pushes cost O(n) total, which is O(1) amortized per push.

Amortized is not average-case. Amortized is a guarantee over any sequence; no randomness is involved. Growing by a constant (+10 each time) instead of a factor would give O(n^2) total, which is why vectors multiply capacity.

## The constraints-to-complexity table

A typical judge does roughly 1e8 simple operations per second. Read n from the constraints and you know the target complexity before thinking about the algorithm.

| n up to | Feasible complexity | Typical technique |
|---|---|---|
| 10-11 | O(n!) | permutations, brute force |
| 20-25 | O(2^n), O(2^n * n) | subsets, bitmask DP |
| 100 | O(n^4) | small DP over ranges |
| 500 | O(n^3) | Floyd-Warshall, interval DP |
| 5,000 | O(n^2) | 2D DP, all pairs |
| 1e5 to 1e6 | O(n log n) or O(n) | sorting, heaps, binary search, two pointers, hashing |
| 1e8 | O(n) with small constants | single pass |
| larger (1e9, 1e18) | O(log n) or O(1) | binary search on answer, math, fast exponentiation |

Example: n <= 1e5 and you have an O(n^2) idea. That is 1e10 operations, about 100 seconds. You must find O(n log n) or better.

## Common pitfalls

- Forgetting hidden costs: string concatenation in a loop, `s.substr()` (O(length)), copying a vector into a function by value, `list.erase(find(...))`.
- Calling `v.size()` is O(1), but `std::count` or `std::find` is O(n).
- Saying "O(n) because one loop" when the loop body itself is O(n).
- Mixing up n and m: a grid of R x C is O(R * C), not O(n^2) where n is ambiguous.
- Hash map operations are O(1) average, O(n) worst case. Say "average" when it matters.

### Interview angle

Interviewers almost always ask "what is the time and space complexity?" Answer with the bound and a one-line justification: "O(n log n), dominated by the sort; the scan afterwards is O(n)." For amortized structures, say "amortized O(1)" explicitly.

### Practice
- [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (Easy) - compare O(n^2), O(n log n) and O(n) solutions
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (Medium) - O(n^3) to O(n^2) to O(n)
- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) (Easy) - O(sqrt n) versus O(log n)
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - O(n) versus O(log n)
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - time-space trade-off

### Check yourself
- What is the difference between O, Omega and Theta? :: O is an upper bound, Omega a lower bound, Theta both (tight bound), each up to constant factors for large n.
- Why is vector push_back amortized O(1)? :: Capacity doubles, so total copying over n pushes is 1 + 2 + 4 + ... < 2n, i.e. O(n) total, O(1) per push.
- n <= 1e5: which complexities are safe? :: O(n log n) or O(n); O(n^2) = 1e10 operations is too slow.
- How many steps does binary search take on 1e9 elements? :: About 30, since log2(1e9) is about 30.
- Is amortized the same as average-case? :: No. Amortized is a worst-case guarantee over any sequence of operations; average-case depends on an input distribution.

### Flashcards
- Rough operations per second on a judge :: About 1e8 simple operations.
- n <= 10 suggests :: O(n!) - permutations or brute force.
- n <= 20 suggests :: O(2^n) - subsets or bitmask DP.
- n <= 500 suggests :: O(n^3).
- n <= 5000 suggests :: O(n^2).
- n up to 1e9 or 1e18 suggests :: O(log n) or O(1) - binary search on answer, math, fast power.
- What does log2(n) mean intuitively? :: How many times you can halve n before reaching 1.
- Loops over two different arrays of sizes n and m :: O(n + m) sequentially or O(n * m) nested; never collapse them into one n.

# Space complexity and the recursion stack
<!-- mins: 8 | tags: dsa, space-complexity, recursion, memory -->

## Why it exists

Time is not the only budget. A typical judge gives 256 MB. An interviewer may ask "can you do it in O(1) extra space?" And recursion can crash with a stack overflow even when the heap has plenty of room.

Space complexity measures how memory grows with input size, using the same O, Omega, Theta language as time.

## Intuition

Think of solving a problem at a desk. The input is the stack of papers handed to you. Auxiliary space is the scratch paper you use. Total space is both together.

Interviewers almost always mean auxiliary (extra) space when they say "space complexity". Clarify if unsure: "Not counting the output, it is O(1)."

## Auxiliary vs total

- **Total space** = input + auxiliary.
- **Auxiliary space** = everything you allocate beyond the input: extra arrays, hash maps, recursion stack frames.
- **Output space** is usually excluded too, by convention. Returning an n x n matrix does not make an algorithm "O(n^2) extra space" in most interview discussions, but say so explicitly.

Example: reversing an array in place with two pointers is O(1) auxiliary, O(n) total. Building a reversed copy is O(n) auxiliary.

## Memory you can see vs memory you cannot

Easy to see:

- `vector<int> v(n)` is O(n).
- `vector<vector<int>> dp(n, vector<int>(m))` is O(n * m).
- A hash map with up to n entries is O(n), with a large constant (nodes, pointers, buckets).

Easy to miss:

- **The recursion stack.** Every active call holds a stack frame (parameters, locals, return address). Maximum depth d means O(d) space, even if each call allocates nothing.
- **Copies.** Passing `vector<int> v` by value copies it at every call. Use `const vector<int>&`.
- **Substrings.** `s.substr(i)` in each recursive call creates new strings.

## Recursion stack space: worked example

```cpp
// Sum of 1..n, recursively. Time O(n), space O(n) because of n stack frames.
long long sumTo(int n) {
    if (n == 0) return 0;          // base case
    return n + sumTo(n - 1);       // each call waits for the next one
}
```

Trace for n = 3, showing the call stack at its deepest point:

```text
call sumTo(3)            stack: [3]
  call sumTo(2)          stack: [3, 2]
    call sumTo(1)        stack: [3, 2, 1]
      call sumTo(0)      stack: [3, 2, 1, 0]   <- max depth 4 = n + 1
      returns 0          stack: [3, 2, 1]
    returns 1 + 0 = 1    stack: [3, 2]
  returns 2 + 1 = 3      stack: [3]
returns 3 + 3 = 6        stack: []
```

The key quantity is maximum simultaneous depth, not total calls. Recursive Fibonacci `fib(n) = fib(n-1) + fib(n-2)` makes about 2^n calls, but at most n are on the stack at once, so it uses O(n) space and O(2^n) time.

## Rules for recursive space

- Space = O(max depth * space per frame) + any heap allocations.
- Balanced binary tree traversal: depth O(log n).
- Skewed tree (a linked list in disguise): depth O(n). Always say "O(h) where h is the height; O(n) worst case".
- Divide and conquer: merge sort has depth O(log n) but allocates O(n) temporary arrays, so O(n) total auxiliary.

## Stack overflow in practice

The default thread stack is often 1 MB on Windows and 8 MB on Linux. A frame of ~50-100 bytes means somewhere around 1e4 to 1e5 levels before crashing, depending on platform and frame size.

So recursion depth 1e5 (DFS on a path graph, or a skewed tree) can crash. Fixes: convert to iteration with an explicit stack (heap memory, which is large), or restructure to reduce depth.

## Trading space for time

Many optimisations spend memory to save time:

| Technique | Time | Extra space |
|---|---|---|
| Two Sum brute force | O(n^2) | O(1) |
| Two Sum with hash map | O(n) | O(n) |
| Fibonacci naive recursion | O(2^n) | O(n) stack |
| Fibonacci memoised | O(n) | O(n) |
| Fibonacci two variables | O(n) | O(1) |

The last row shows the reverse trick: if a DP only looks at the previous one or two states, keep only those, and space drops from O(n) to O(1).

```cpp
// O(n) time, O(1) space: keep only the last two values.
long long fib(int n) {
    if (n < 2) return n;
    long long prev = 0, cur = 1;
    for (int i = 2; i <= n; i++) {
        long long next = prev + cur;
        prev = cur;
        cur = next;
    }
    return cur;
}
```

## Common pitfalls

- Claiming O(1) space for a recursive solution. Recursion depth counts.
- Forgetting that `sort` is not free in space: `std::sort` uses O(log n) stack; merge sort uses O(n).
- Passing containers by value in recursion, silently turning O(n) space into O(n^2).
- Forgetting that a hash set of n strings costs the total length of the strings, not n.

### Interview angle

Common follow-up: "Can you reduce the space?" Look for (1) DP rows you can discard, (2) reusing the input array as storage when allowed, (3) replacing a hash map with a fixed-size array when keys are small (26 letters), (4) two pointers instead of a copy. Ask whether modifying the input is allowed.

### Practice
- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) (Easy) - reduce O(n) DP to O(1)
- [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) (Easy) - recursion vs memo vs two variables
- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) (Easy) - recursion space is O(h)
- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) (Medium) - O(1) extra space excluding output

### Check yourself
- What is auxiliary space? :: Memory used beyond the input (and usually beyond the output): extra structures plus the recursion stack.
- Recursive Fibonacci makes O(2^n) calls. What is its space? :: O(n), because space depends on maximum stack depth, which is n.
- What is the space of a recursive DFS on a tree of height h? :: O(h): O(log n) when balanced, O(n) when skewed.
- How do you avoid stack overflow on depth 1e5 recursion? :: Convert to an iterative solution with an explicit stack (heap memory), or reduce recursion depth.

### Flashcards
- Space of recursion :: O(max depth x frame size) plus heap allocations.
- Total vs auxiliary space :: Total = input + auxiliary; interviews usually mean auxiliary.
- Merge sort auxiliary space :: O(n) for temporary arrays (stack depth is only O(log n)).
- std::sort extra space :: O(log n) recursion stack.
- Hidden space cost in recursion :: Passing vectors or strings by value, or calling substr, at each level.
- Space trick for DP depending on last k states :: Keep only those k values; O(n) space becomes O(k).

# Arrays, dynamic arrays and matrices
<!-- mins: 11 | tags: dsa, arrays, vector, matrix, cache -->

## Why arrays matter

The array is the most important data structure. Most interview inputs are arrays or strings, and many other structures (heaps, hash tables, adjacency lists) are built on top of arrays.

Its superpower: O(1) access to any index. Its weakness: inserting or deleting in the middle is O(n).

## Intuition: a row of numbered lockers

An array is a row of identical lockers in one contiguous block. To open locker i, you do not walk past lockers 0..i-1. You compute its position directly: start + i * lockerWidth.

That arithmetic is why indexing is O(1). It is also why inserting in the middle is expensive: every locker after it must shift right by one.

## Memory layout

```text
int a[5] = {7, 3, 9, 1, 4};   // int is 4 bytes

address: 1000  1004  1008  1012  1016
value  :   7     3     9     1     4
index  :   0     1     2     3     4

address of a[i] = 1000 + 4 * i
```

## Cache locality

CPUs do not fetch single bytes from RAM. They fetch a cache line, usually 64 bytes (16 ints). Reading a[0] brings a[1..15] into cache for free.

So scanning an array sequentially is extremely fast in practice, often 10x faster than following pointers through a linked list with the same Big-O. This is why `vector` beats `list` for almost everything.

## Dynamic arrays: std::vector

A fixed array cannot grow. `std::vector` stores a pointer to a heap buffer, a size and a capacity. When size reaches capacity, it allocates a bigger buffer (typically 1.5x or 2x), moves elements and frees the old buffer.

| Operation | Cost |
|---|---|
| `v[i]`, `v.back()` | O(1) |
| `push_back`, `pop_back` | O(1) amortized / O(1) |
| `insert(v.begin() + i, x)`, `erase(v.begin() + i)` | O(n - i) shifts |
| `insert` / `erase` at front | O(n) |
| find a value | O(n) unsorted, O(log n) if sorted with binary search |
| `reserve(n)` | avoids repeated reallocations |

Pitfall: reallocation invalidates pointers, references and iterators into the vector. Never hold `&v[0]` across a `push_back`.

## Common operations and tricks

- **Swap-and-pop delete:** if order does not matter, delete index i in O(1) by `v[i] = v.back(); v.pop_back();`.
- **In-place compaction (write pointer):** keep a `write` index; copy elements you keep forward. Used in "remove element" and "move zeroes".
- **Reverse a range:** two pointers from both ends, swapping.
- **Prefix sums:** `pre[i+1] = pre[i] + a[i]` gives any range sum in O(1). (Covered fully in patterns.)

```cpp
// Move all zeroes to the end, keeping the order of non-zeros. O(n) time, O(1) space.
void moveZeroes(vector<int>& a) {
    int write = 0;                          // next position for a non-zero
    for (int read = 0; read < (int)a.size(); read++)
        if (a[read] != 0) swap(a[write++], a[read]);
}
```

## 2D arrays

`vector<vector<int>> g(R, vector<int>(C, 0))` is a vector of rows. Each row is contiguous, but rows may be in different places in memory.

C++ is row-major: iterate rows in the outer loop and columns in the inner loop to stay cache friendly. Swapping the loops on a large matrix can be several times slower.

A flat alternative is `vector<int> g(R * C)` with cell (r, c) at index `r * C + c`. This is also handy for mapping a grid cell to a single integer ID (for union-find or visited arrays).

## Directions arrays

Grid problems constantly visit the 4 neighbours of a cell. Do not write four if-blocks. Use direction arrays:

```cpp
const int dr[4] = {-1, 1, 0, 0};   // up, down, left, right
const int dc[4] = {0, 0, -1, 1};

for (int k = 0; k < 4; k++) {
    int nr = r + dr[k], nc = c + dc[k];
    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;  // bounds check first
    // process grid[nr][nc]
}
```

For 8 directions (including diagonals), loop `dr` and `dc` over -1..1 and skip (0, 0).

## Spiral traversal

Keep four boundaries and shrink them after each side.

```cpp
vector<int> spiralOrder(const vector<vector<int>>& m) {
    vector<int> out;
    if (m.empty()) return out;
    int top = 0, bottom = m.size() - 1, left = 0, right = m[0].size() - 1;
    while (top <= bottom && left <= right) {
        for (int c = left; c <= right; c++) out.push_back(m[top][c]);      // top row
        top++;
        for (int r = top; r <= bottom; r++) out.push_back(m[r][right]);    // right column
        right--;
        if (top <= bottom) {                                               // row still exists?
            for (int c = right; c >= left; c--) out.push_back(m[bottom][c]); // bottom row
            bottom--;
        }
        if (left <= right) {                                               // column still exists?
            for (int r = bottom; r >= top; r--) out.push_back(m[r][left]);   // left column
            left++;
        }
    }
    return out;
}
```

Trace on a 3x3 matrix:

```text
1 2 3
4 5 6
7 8 9

top=0 bottom=2 left=0 right=2
top row    -> 1 2 3      top=1
right col  -> 6 9        right=1
bottom row -> 8 7        bottom=1
left col   -> 4          left=1
top row    -> 5          top=2
right col  -> (none)     right=0
top<=bottom fails, left<=right fails, loop ends
output: 1 2 3 6 9 8 7 4 5
```

The two `if` checks prevent double-counting when only one row or column remains.

## Rotate a square matrix 90 degrees clockwise in place

Insight: clockwise rotation = transpose, then reverse each row.

```text
original     transpose    reverse rows
1 2 3        1 4 7        7 4 1
4 5 6   ->   2 5 8   ->   8 5 2
7 8 9        3 6 9        9 6 3
```

```cpp
void rotate(vector<vector<int>>& m) {
    int n = m.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)      // j > i: swap each pair once
            swap(m[i][j], m[j][i]);
    for (auto& row : m) reverse(row.begin(), row.end());
}
```

Counter-clockwise: transpose, then reverse each column (or reverse rows first, then transpose).

## Common pitfalls

- Off-by-one on boundaries: `i < n` vs `i <= n`. Decide whether bounds are inclusive and stay consistent.
- `int` vs `size_t`: `v.size() - 1` underflows to a huge number when v is empty. Cast to int first.
- Mixing up `grid[r][c]` with `grid[x][y]`. Rows are y-like, columns are x-like. Name them r and c.
- Transposing with `j` starting at 0 swaps every pair twice, undoing the transpose.

### Practice
- [Move Zeroes](https://leetcode.com/problems/move-zeroes/) (Easy) - write-pointer compaction
- [Rotate Array](https://leetcode.com/problems/rotate-array/) (Medium) - reversal trick
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) (Medium) - boundary shrinking
- [Rotate Image](https://leetcode.com/problems/rotate-image/) (Medium) - transpose + reverse
- [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/) (Medium) - use first row/column as markers
- [Transpose Matrix](https://leetcode.com/problems/transpose-matrix/) (Easy) - non-square transpose

### Check yourself
- Why is array indexing O(1)? :: Elements are contiguous and equal-sized, so the address is base + i * elementSize, computed directly.
- Why is a vector usually faster than a linked list even at the same Big-O? :: Contiguous memory gives cache locality; one cache line fetch brings many neighbouring elements.
- How do you rotate an n x n matrix 90 degrees clockwise in place? :: Transpose (swap m[i][j] and m[j][i] for j > i), then reverse each row.
- How do you delete index i from a vector in O(1) when order does not matter? :: Copy the last element into position i, then pop_back.
- What breaks a pointer into a vector? :: Any reallocation, e.g. a push_back when size equals capacity.

### Flashcards
- Cache line size (typical) :: 64 bytes - 16 ints fetched together.
- Vector insert or erase in the middle :: O(n) because later elements shift.
- Flatten grid cell (r, c) in an R x C grid :: id = r * C + c; back: r = id / C, c = id % C.
- 4-direction arrays :: dr = {-1, 1, 0, 0}, dc = {0, 0, -1, 1}; bounds check before access.
- Spiral traversal idea :: Four boundaries (top, bottom, left, right), shrink after each side, re-check before bottom row and left column.
- Danger of v.size() - 1 :: size() is unsigned; on an empty vector it wraps to a huge number.
- Loop order for cache-friendly 2D traversal in C++ :: Rows outer, columns inner (row-major layout).

# Strings
<!-- mins: 9 | tags: dsa, strings, anagram, palindrome -->

## Why strings deserve their own lesson

A string is an array of characters, so everything from arrays applies. But strings add traps: hidden copying, character encoding, and the fact that the alphabet is often tiny (26 letters), which unlocks fixed-size counting tricks.

## Immutability: other languages vs C++

In Java, Python, JavaScript and C#, strings are immutable. `s = s + c` creates a brand-new string and copies all existing characters. Doing that in a loop of n steps copies 1 + 2 + ... + n characters: O(n^2).

The fix in those languages is a builder: `StringBuilder` in Java, a list plus `"".join(parts)` in Python. A builder is just a dynamic array of characters with amortized O(1) append, converted to a string once at the end.

In C++, `std::string` is mutable and is itself that builder:

```cpp
string s;
for (int i = 0; i < n; i++) s += 'a';       // amortized O(1) per append: O(n) total
for (int i = 0; i < n; i++) s.push_back('a'); // same

string t;
for (int i = 0; i < n; i++) t = t + 'a';    // builds a temporary copy each time: O(n^2)
```

Hidden O(length) operations in C++: `s.substr(i, len)`, `s + t`, `s == t`, passing `string` by value, `s.find(t)` (worst case O(n * m)).

## Character counting arrays

When the alphabet is small, replace a hash map with an array indexed by character. It is faster, simpler, and O(1) space (26 is a constant).

```cpp
int cnt[26] = {0};
for (char c : s) cnt[c - 'a']++;     // 'a' -> 0, 'b' -> 1, ...
```

For any ASCII character use `int cnt[128]` and index by `(unsigned char)c`. Use `vector<int> cnt(26)` if you need to compare or copy counts.

## Palindromes: two pointers from the ends

A palindrome reads the same forwards and backwards. Compare the outermost pair, then move inwards.

```cpp
// Valid palindrome ignoring non-alphanumeric chars and case. O(n) time, O(1) space.
bool isPalindrome(const string& s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) {
        if (!isalnum((unsigned char)s[l])) { l++; continue; }
        if (!isalnum((unsigned char)s[r])) { r--; continue; }
        if (tolower((unsigned char)s[l]) != tolower((unsigned char)s[r])) return false;
        l++; r--;
    }
    return true;
}
```

Trace on `"ab,Ba"`:

```text
l=0 'a'  r=4 'a'  equal      -> l=1 r=3
l=1 'b'  r=3 'B'  'b'=='b'   -> l=2 r=2
l=2  r=2  l < r is false     -> stop, return true
```

Other palindrome ideas you will meet later: expand around each centre (2n - 1 centres) for the longest palindromic substring, and DP for palindromic subsequences.

## Anagrams: build a signature

Two strings are anagrams if they contain the same characters with the same counts. The trick: map every string to a canonical signature, so anagrams share it.

| Signature | Cost per string of length k | Notes |
|---|---|---|
| Sorted string ("eat" -> "aet") | O(k log k) | simplest to write |
| Count vector as key ("a1e1t1" or 26 counts) | O(k) | faster for long strings |

```cpp
// Group anagrams: signature = sorted word.
vector<vector<string>> groupAnagrams(const vector<string>& words) {
    unordered_map<string, vector<string>> groups;
    for (const string& w : words) {
        string key = w;
        sort(key.begin(), key.end());
        groups[key].push_back(w);
    }
    vector<vector<string>> out;
    for (auto& [key, list] : groups) out.push_back(move(list));
    return out;
}
```

```text
words: eat tea tan ate nat bat
eat -> aet   groups: aet:[eat]
tea -> aet   groups: aet:[eat, tea]
tan -> ant   groups: aet:[eat, tea], ant:[tan]
ate -> aet   groups: aet:[eat, tea, ate], ant:[tan]
nat -> ant   groups: ..., ant:[tan, nat]
bat -> abt   groups: ..., abt:[bat]
```

Checking whether two strings are anagrams is simpler: increment counts for s, decrement for t, and verify every count is zero.

The signature idea generalises: whenever you must group "equivalent" things, find a canonical form (sorted, normalised, counted) and hash it.

## Useful C++ string tools

- `s.size()`, `s[i]`, `s.back()`, `s.pop_back()`: O(1).
- `reverse(s.begin(), s.end())`, `sort(...)`: in place.
- `to_string(x)`, `stoi(s)`, `stoll(s)`: conversions (stoi throws on overflow).
- `c - '0'` converts a digit character to its value; `'0' + d` goes back.
- `isalpha`, `isdigit`, `isalnum`, `tolower`, `toupper` from `<cctype>`: cast to `unsigned char` first.
- `stringstream ss(line); while (ss >> word)` splits on whitespace.
- `string_view` (C++17) gives a non-owning view, avoiding copies when slicing.

## Common pitfalls

- Using `s = s + c` in a loop (O(n^2)).
- `cnt[c - 'a']` when the string can contain uppercase letters, digits or spaces: index out of range.
- Comparing `'5'` with `5`. Characters are codes; `'5'` is 53 in ASCII.
- Forgetting that `substr(pos, len)` takes a length, not an end index.
- Assuming one character is one byte. UTF-8 characters can be multiple bytes; interviews usually say ASCII, but it is worth asking.

### Interview angle

Clarify the character set immediately: "lowercase English letters only?" That one answer decides whether you can use a 26-array. Expect follow-ups like "what if the input is Unicode?" (switch to a hash map) or "what if the strings are huge and streamed?" (counts still work in O(1) space).

### Practice
- [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) (Easy) - two pointers with skipping
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) (Easy) - 26-count array
- [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) (Easy) - count then scan
- [Ransom Note](https://leetcode.com/problems/ransom-note/) (Easy) - counting
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/) (Medium) - canonical signature
- [Reverse Words in a String](https://leetcode.com/problems/reverse-words-in-a-string/) (Medium) - parsing and building

### Check yourself
- Why is `s = s + c` in a loop O(n^2) but `s += c` O(n) in C++? :: `s + c` builds a new temporary string copying all of s each time; `+=` appends in place with amortized O(1) growth.
- What is a StringBuilder, conceptually? :: A dynamic array of characters with amortized O(1) append, converted to an immutable string once at the end.
- How do you check two lowercase strings are anagrams in O(n) and O(1) space? :: Use a 26-int array: increment for s, decrement for t, then confirm all counts are zero (and lengths match).
- Two ways to build an anagram signature? :: Sort the characters (O(k log k)) or encode the 26 counts (O(k)).

### Flashcards
- Index of a lowercase letter c :: c - 'a' gives 0..25.
- Digit char to int :: c - '0'.
- Space of a 26-letter count array :: O(1), since the alphabet size is constant.
- Palindrome check technique :: Two pointers from both ends moving inwards; O(n) time, O(1) space.
- substr signature in C++ :: s.substr(pos, len) - second argument is a length; cost O(len).
- Why cast to unsigned char before isalpha / tolower? :: Passing a negative char value is undefined behaviour.
- Canonical form idea :: Map equivalent items to one key (sorted, counted, normalised) and group them with a hash map.

# Hashing and hash tables
<!-- mins: 11 | tags: dsa, hashing, unordered_map, map, collisions -->

## Why hash tables exist

Arrays give O(1) access by integer index. But we often want O(1) access by an arbitrary key: a string, a large number, a pair. A hash table turns any key into an array index, giving average O(1) insert, lookup and delete.

It is the single most useful tool for turning O(n^2) brute force into O(n).

## Intuition: a coat check

You hand over your coat and get ticket 47. Later you show 47 and get the coat instantly, without searching every hook. A hash function is the attendant who converts "your coat" into "hook 47".

Sometimes two coats map to the same hook. The coat check then needs a rule for sharing hooks. That rule is collision handling.

## Mechanism

1. **Hash function:** converts a key to a large integer. Good hash functions spread keys uniformly and are fast. Equal keys must give equal hashes.
2. **Bucket index:** `index = hash(key) % bucketCount`.
3. **Collision handling:** different keys can land in the same bucket.
4. **Load factor:** `alpha = size / bucketCount`. As it grows, collisions grow.
5. **Rehash:** when alpha exceeds a threshold (1.0 by default for `std::unordered_map`), allocate more buckets (roughly double) and reinsert every element. This costs O(n) but happens rarely, so insert stays amortized O(1).

## Collision strategies

**Separate chaining:** each bucket holds a list of entries. Lookup hashes to a bucket, then scans its short list. `std::unordered_map` uses chaining.

**Open addressing:** all entries live in the array itself. On collision, probe other slots: linear probing (next slot), quadratic probing, or double hashing. Deletion needs tombstones so later probes do not stop early. It is cache friendly but degrades badly as alpha approaches 1.

## Worked example

Insert keys 12, 7, 22, 3 into 5 buckets with `h(k) = k % 5`.

```text
12 % 5 = 2, 7 % 5 = 2, 22 % 5 = 2, 3 % 5 = 3

Separate chaining:
bucket 0: -
bucket 1: -
bucket 2: 12 -> 7 -> 22
bucket 3: 3
bucket 4: -

Linear probing (one key per slot):
insert 12: slot 2 free                 -> [_, _, 12, _, _]
insert 7 : slot 2 taken, try 3         -> [_, _, 12, 7, _]
insert 22: slots 2, 3 taken, try 4     -> [_, _, 12, 7, 22]
insert 3 : slots 3, 4 taken, wrap to 0 -> [3, _, 12, 7, 22]
```

Notice how one crowded region (slots 2-4) made key 3 probe three times despite hashing to its own bucket. That is clustering.

## Complexity

| Operation | Average | Worst case |
|---|---|---|
| insert / find / erase | O(1) | O(n) when many keys collide |
| iterate all | O(n + buckets) | same |

The worst case is real: crafted inputs can force collisions (anti-hash tests on competitive judges). Mitigations: random seeds, better hash functions, or switching to `std::map` for guaranteed O(log n).

## unordered_map vs map

| | `unordered_map` / `unordered_set` | `map` / `set` |
|---|---|---|
| Structure | hash table (chaining) | balanced BST (red-black tree) |
| find / insert / erase | O(1) average, O(n) worst | O(log n) guaranteed |
| Ordered iteration | no | yes, sorted by key |
| lower_bound, predecessor, min/max | no | yes |
| Key requirements | hash + equality | `operator<` |
| `pair` or `vector` keys | need a custom hash | work out of the box |

Default to `unordered_map` for pure lookups. Use `map` when you need order, range queries, or the nearest key.

## Frequency maps and set tricks

```cpp
// Frequency map
unordered_map<int, int> freq;
for (int x : a) freq[x]++;              // operator[] default-inserts 0 then increments

// Membership without inserting
if (freq.count(x)) { /* present */ }
auto it = freq.find(x);
if (it != freq.end()) { /* use it->second */ }

// "Seen before?" in one pass
unordered_set<int> seen;
for (int x : a) {
    if (seen.count(x)) return true;      // duplicate
    seen.insert(x);
}
```

Common tricks:

- **Complement lookup:** for each x, check whether `target - x` is in the map (Two Sum).
- **Dedupe:** `unordered_set<int> s(a.begin(), a.end());`.
- **Sequence starts:** in Longest Consecutive Sequence, only start counting from x when `x - 1` is not in the set, so each element is walked once overall: O(n).
- **Prefix-sum counts:** a map from prefix sum to how many times it occurred counts subarrays with sum k (covered in patterns).

## Hashing pairs in C++

`unordered_map<pair<int,int>, int>` does not compile without a hash. Options:

```cpp
// Option 1: encode into one 64-bit key (works when values fit in 32 bits)
long long key = ((long long)r << 32) | (unsigned int)c;

// Option 2: custom hash functor
struct PairHash {
    size_t operator()(const pair<int,int>& p) const {
        return hash<long long>()(((long long)p.first << 32) ^ (unsigned int)p.second);
    }
};
unordered_map<pair<int,int>, int, PairHash> m;
```

Or simply use `map<pair<int,int>, int>` and accept O(log n).

## Common pitfalls

- `if (m[key] > 0)` silently inserts key with value 0. Use `count` or `find` for checks.
- Modifying a map while iterating over it with a range-for loop.
- Assuming iteration order of `unordered_map` is meaningful. It is not.
- Forgetting the hash table's memory overhead: each node holds the key, value, a pointer and the cached hash.
- Calling `reserve(n)` helps performance by avoiding rehashes when the final size is known.

### Interview angle

"Can you do better than O(n^2)?" is very often answered by a hash map. Say "O(1) average" rather than just "O(1)". A good follow-up answer: "If worst case matters or I need ordering, I would switch to `std::map` at O(log n)."

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - complement lookup
- [Happy Number](https://leetcode.com/problems/happy-number/) (Easy) - seen set for cycle detection
- [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) (Easy) - two-way mapping
- [Design HashMap](https://leetcode.com/problems/design-hashmap/) (Easy) - implement chaining yourself
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) (Medium) - set + sequence starts
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) (Medium) - prefix-sum counts

### Check yourself
- Walk through what happens on `m[key] = v` in a hash table. :: Hash the key, take modulo bucket count, look in that bucket for the key (chaining scans the list), update or insert, and rehash if the load factor exceeds the threshold.
- Chaining vs open addressing? :: Chaining stores a list per bucket; open addressing stores entries in the array and probes other slots on collision (needs tombstones for delete).
- Why is hash table insert amortized O(1) despite rehashing? :: Rehash doubles the buckets, so the O(n) reinsertion happens geometrically rarely; total cost over n inserts is O(n).
- When choose `map` over `unordered_map`? :: When you need sorted order, lower_bound/nearest key, min/max, guaranteed O(log n), or keys without a hash (like pairs).
- Why is `if (m[k])` risky? :: operator[] inserts a default value when k is missing, changing the map's size and contents.

### Flashcards
- Load factor :: size / bucketCount; std::unordered_map rehashes when it exceeds max_load_factor (1.0 by default).
- Hash table worst case :: O(n) per operation when all keys collide into one bucket.
- Collision strategy of std::unordered_map :: Separate chaining.
- Clustering :: In linear probing, filled runs grow and make unrelated keys probe longer.
- Membership check without insertion :: m.count(k) or m.find(k) != m.end().
- Hashing a pair in C++ :: Encode as ((long long)a << 32) | (unsigned)b, write a custom hash, or use std::map.
- Longest consecutive sequence trick :: Only start counting at x when x - 1 is absent, giving O(n) total.

# Recursion: how to think recursively
<!-- mins: 10 | tags: dsa, recursion, call-stack, recursion-tree -->

## Why recursion matters

Trees, graphs, divide and conquer, backtracking and dynamic programming are all naturally recursive. If recursion feels like magic, half of DSA will feel like magic. The fix is a disciplined way of thinking that does not require tracing every call in your head.

## Intuition: delegating to a clone

Imagine you must count the people in a queue, but you can only see the person in front of you. You ask that person: "How many people are in front of you, including you?" They ask the next person the same question. The person at the front answers "1". Each answer flows back, plus one.

Each person does a tiny amount of work and trusts the answer from the smaller problem. That trust is the "recursive leap of faith".

## The three-step recipe

1. **Contract:** state exactly what the function returns for given arguments. "`height(node)` returns the number of nodes on the longest path from node down to a leaf; 0 for null."
2. **Base case:** the smallest input you can answer directly, without recursion. Every path must eventually reach one.
3. **Recursive case:** assume the function already works for smaller inputs (leap of faith). Combine those answers to solve the current input.

Do not trace the recursion to check it. Check that (a) the base case is correct, (b) each call makes progress towards a base case, and (c) the combination step is correct given correct sub-answers. That is a proof by induction.

## Example: tree height

```cpp
struct TreeNode { int val; TreeNode *left, *right; };

// Contract: number of nodes on the longest root-to-leaf path; 0 for an empty tree.
int height(TreeNode* node) {
    if (!node) return 0;                          // base case
    int l = height(node->left);                   // trust: correct height of left subtree
    int r = height(node->right);                  // trust: correct height of right subtree
    return 1 + max(l, r);                         // combine
}
```

## The call stack

Each call gets a stack frame holding its arguments, locals and where to return. A call is paused while its children run. The frames form a stack: last called, first finished.

Example: `power(2, 3)` computed as `x * power(x, n - 1)`.

```cpp
long long power(long long x, int n) {
    if (n == 0) return 1;            // base case
    return x * power(x, n - 1);      // recursive case
}
```

```text
power(2,3) waits on power(2,2)       stack: [p(2,3)]
  power(2,2) waits on power(2,1)     stack: [p(2,3), p(2,2)]
    power(2,1) waits on power(2,0)   stack: [p(2,3), p(2,2), p(2,1)]
      power(2,0) returns 1           stack: [..., p(2,0)] then popped
    power(2,1) returns 2 * 1 = 2
  power(2,2) returns 2 * 2 = 4
power(2,3) returns 2 * 4 = 8
```

## The recursion tree

When a function calls itself more than once, draw the calls as a tree. It shows the time complexity (count nodes, times work per node) and reveals repeated work.

```text
fib(n) = fib(n-1) + fib(n-2)

                 fib(4)
              /         \
          fib(3)        fib(2)
         /     \        /    \
     fib(2)  fib(1)  fib(1) fib(0)
     /    \
 fib(1)  fib(0)

9 calls for n = 4; fib(2) is computed twice.
Branching factor 2, depth n -> O(2^n) time, O(n) stack space.
```

Repeated identical subtrees are the signal for memoisation (dynamic programming). Branching with no repeats (like generating all subsets) is the signal for backtracking.

Quick complexity rules from the tree:

- One recursive call, shrinking by 1, O(1) work: O(n). (Factorial, list sum.)
- One call, halving: O(log n). (Binary search, fast power.)
- Two calls, halving, O(n) merge work: O(n log n). (Merge sort.)
- Two calls, shrinking by 1: O(2^n). (Naive Fibonacci, subsets.)

## Tail recursion

A call is a tail call if it is the very last thing the function does, with nothing left to compute afterwards.

```cpp
// Not tail recursive: must multiply after the call returns.
long long fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }

// Tail recursive: carries the partial result in an accumulator.
long long factAcc(int n, long long acc = 1) {
    if (n <= 1) return acc;
    return factAcc(n - 1, acc * n);
}
```

A compiler may reuse the frame for a tail call (tail-call optimisation), turning recursion into a loop. C++ compilers often do this at -O2, but the standard does not guarantee it, so do not rely on it for deep recursion.

## Converting recursion to iteration

- **Tail recursion** becomes a simple loop: the parameters become loop variables.
- **General recursion** becomes a loop with an explicit `stack`, pushing the "pending work" a call would have done.

```cpp
// factAcc as a loop
long long factIter(int n) {
    long long acc = 1;
    while (n > 1) { acc *= n; n--; }
    return acc;
}
```

Iterative tree traversals in the trees lesson show the explicit-stack version.

## Common pitfalls

- Missing or wrong base case: infinite recursion and a stack overflow.
- Not making progress: calling `f(n)` from `f(n)`, or `f(n/2)` when n can be 0 or negative in a way that never terminates.
- Forgetting to return the recursive result: writing `f(n - 1);` instead of `return f(n - 1);`.
- Passing large containers by value at every level.
- Tracing deep recursion in your head instead of trusting the contract.

### Interview angle

Interviewers want to hear the contract stated aloud: "This returns the height of the subtree rooted at node." For complexity, describe the recursion tree: "Each call branches twice and depth is n, so O(2^n); with memo it becomes O(n)." Be ready to give an iterative version if they ask about stack depth.

### Practice
- [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) (Easy) - draw the recursion tree
- [Power of Two](https://leetcode.com/problems/power-of-two/) (Easy) - simple recursive halving
- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) (Easy) - recursive leap of faith
- [Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/) (Medium) - recurse on the rest
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - halving recursion
- [K-th Symbol in Grammar](https://leetcode.com/problems/k-th-symbol-in-grammar/) (Medium) - reason about the parent call

### Check yourself
- What are the three steps for writing a recursive function? :: State the contract, write the base case(s), then combine trusted answers for smaller inputs.
- How do you convince yourself recursion is correct without tracing? :: Induction: base case correct, every call progresses towards a base case, and the combination is correct assuming correct sub-answers.
- Naive Fibonacci: time and space? :: O(2^n) time (about 2^n nodes in the recursion tree), O(n) space (maximum stack depth).
- What signal in a recursion tree suggests DP? :: Identical subproblems appearing repeatedly (overlapping subproblems).
- Is tail-call optimisation guaranteed in C++? :: No. Compilers often apply it with optimisation, but the standard does not require it.

### Flashcards
- Recursive leap of faith :: Assume the function already works for smaller inputs and only write the combination step.
- Recursion time from tree :: Number of nodes in the recursion tree times work per node.
- Recursion space :: Maximum depth of the recursion tree times frame size.
- Tail call :: A recursive call that is the last operation, with nothing to compute after it returns.
- Convert general recursion to iteration :: Use an explicit stack holding the pending work of each call.
- Two calls halving + O(n) combine :: O(n log n), as in merge sort.
- Two calls shrinking by 1 :: O(2^n), as in naive Fibonacci or subsets.

# Sorting algorithms
<!-- mins: 14 | tags: dsa, sorting, merge-sort, quick-sort, comparators -->

## Why sorting matters

Sorting is rarely the whole problem, but it is the first step of countless solutions. Sorted data unlocks binary search, two pointers, grouping duplicates, sweeping intervals and greedy choices.

You will almost always call `std::sort`. You study the algorithms because interviews ask about them, and because merge and partition ideas reappear in other problems (counting inversions, quickselect, Kth largest).

## The simple O(n^2) sorts (for intuition)

**Bubble sort:** repeatedly swap adjacent out-of-order pairs. After pass k, the k largest elements have "bubbled" to the end. Stop early if a pass makes no swaps.

**Selection sort:** find the minimum of the unsorted part and swap it to the front. Always O(n^2) comparisons, but at most n - 1 swaps.

**Insertion sort:** like sorting playing cards in your hand. Take the next card and slide it left until it fits.

```cpp
void insertionSort(vector<int>& a) {
    for (int i = 1; i < (int)a.size(); i++) {
        int x = a[i], j = i - 1;
        while (j >= 0 && a[j] > x) { a[j + 1] = a[j]; j--; }  // shift bigger ones right
        a[j + 1] = x;
    }
}
```

Insertion sort is O(n) on nearly sorted input and very fast for tiny arrays, which is why real sort implementations use it for small partitions.

## Merge sort: divide and conquer

Split the array in half, sort each half recursively, then merge two sorted halves with two pointers.

```cpp
// Sorts a[lo, hi). tmp is a buffer of the same size as a.
void mergeSort(vector<int>& a, vector<int>& tmp, int lo, int hi) {
    if (hi - lo <= 1) return;                       // 0 or 1 element: sorted
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi)
        tmp[k++] = (a[j] < a[i]) ? a[j++] : a[i++]; // take left on ties: stable
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi)  tmp[k++] = a[j++];
    for (int t = lo; t < hi; t++) a[t] = tmp[t];
}
```

```text
[5, 2, 4, 1]
split      [5, 2]        [4, 1]
split    [5]   [2]     [4]   [1]
merge      [2, 5]        [1, 4]
merge [2,5] + [1,4]:
  2 vs 1 -> take 1     out: [1]
  2 vs 4 -> take 2     out: [1, 2]
  5 vs 4 -> take 4     out: [1, 2, 4]
  left has 5           out: [1, 2, 4, 5]
```

log n levels, O(n) merge work per level: O(n log n) in all cases. O(n) extra space. Stable. Great for linked lists (no random access needed) and external sorting.

## Quick sort: partition around a pivot

Pick a pivot, rearrange so smaller elements are left of it and larger ones right, then recurse on each side. The pivot ends at its final sorted position.

```cpp
// Lomuto partition on a[lo..hi] (inclusive) with pivot a[hi].
int partition(vector<int>& a, int lo, int hi) {
    int pivot = a[hi], i = lo;                       // invariant: a[lo..i-1] < pivot
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) swap(a[i++], a[j]);
    swap(a[i], a[hi]);                               // place pivot after the smaller block
    return i;
}

mt19937 rng(12345);
void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int r = lo + rng() % (hi - lo + 1);              // random pivot defeats bad inputs
    swap(a[r], a[hi]);
    int p = partition(a, lo, hi);
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);
}
```

Partition trace on `[3, 8, 2, 5, 1, 4]`, pivot 4:

```text
i=0
j=0: 3 < 4 swap a[0],a[0]  [3, 8, 2, 5, 1, 4]  i=1
j=1: 8 no
j=2: 2 < 4 swap a[1],a[2]  [3, 2, 8, 5, 1, 4]  i=2
j=3: 5 no
j=4: 1 < 4 swap a[2],a[4]  [3, 2, 1, 5, 8, 4]  i=3
end: swap a[3],a[5]        [3, 2, 1, 4, 8, 5]  pivot 4 at index 3
```

**Partition schemes.** Lomuto (above) is simple. Hoare uses two pointers moving inwards and does about three times fewer swaps on average; it returns a split point, not the pivot's final index. Three-way (Dutch national flag) partition splits into `< pivot`, `== pivot`, `> pivot`, which keeps many duplicates from causing O(n^2).

**Worst case.** If the pivot is always the smallest or largest (for example, last element on already sorted input), partitions are size n - 1 and 0: O(n^2) time and O(n) stack depth. Random pivots make this astronomically unlikely: expected O(n log n).

Quick sort is in place (O(log n) expected stack) and cache friendly, so it is usually the fastest in practice. It is not stable.

## Non-comparison sorts

Any comparison sort needs Omega(n log n) comparisons in the worst case (a decision tree must distinguish n! orderings, and log2(n!) is about n log n). You beat this only by not comparing.

- **Counting sort:** values in a small range [0, k]. Count occurrences, then rebuild. O(n + k).
- **Bucket sort:** spread values over buckets by range, sort each bucket. O(n) average for uniform data.
- **Radix sort:** sort by each digit from least significant to most, using a stable counting sort per digit. O(d * (n + base)).

```cpp
void countingSort(vector<int>& a, int maxVal) {      // values in [0, maxVal]
    vector<int> cnt(maxVal + 1, 0);
    for (int x : a) cnt[x]++;
    int k = 0;
    for (int v = 0; v <= maxVal; v++)
        while (cnt[v]-- > 0) a[k++] = v;
}
```

## Summary table

| Algorithm | Best | Average | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Bubble | O(n) | O(n^2) | O(n^2) | O(1) | yes |
| Selection | O(n^2) | O(n^2) | O(n^2) | O(1) | no |
| Insertion | O(n) | O(n^2) | O(n^2) | O(1) | yes |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | yes |
| Quick (random) | O(n log n) | O(n log n) | O(n^2) | O(log n) | no |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | no |
| Counting | O(n + k) | O(n + k) | O(n + k) | O(k) | yes (prefix-sum version) |

## Stability

A stable sort keeps equal elements in their original relative order. It matters when sorting by one key after another: sort students by name, then stable-sort by grade, and students with equal grades remain in name order.

`std::sort` is not stable. `std::stable_sort` is (merge-sort based, O(n log n), uses extra memory).

## std::sort internals: introsort

`std::sort` uses introsort: quicksort with median-of-three pivots, switching to heapsort if recursion depth exceeds about 2 log n (guaranteeing O(n log n) worst case), and finishing small partitions (around 16 elements) with insertion sort.

## Custom comparators

A comparator `comp(a, b)` must return true if a should come strictly before b. It must be a strict weak ordering: `comp(x, x)` is false, and the relation is transitive.

```cpp
// Sort intervals by start, then by end descending.
sort(v.begin(), v.end(), [](const vector<int>& a, const vector<int>& b) {
    if (a[0] != b[0]) return a[0] < b[0];
    return a[1] > b[1];
});

// Sort pairs by second element: lambda by const reference avoids copies.
sort(p.begin(), p.end(), [](const pair<int,int>& a, const pair<int,int>& b) {
    return a.second < b.second;
});
```

Using `<=` instead of `<` breaks strict weak ordering and is undefined behaviour; in practice it can crash `std::sort` by reading out of bounds.

## Common pitfalls

- Writing `<=` in a comparator.
- Copying large objects in comparator parameters (take `const T&`).
- Forgetting sorting destroys original indices. Sort indices or pairs `(value, index)` instead.
- Assuming `std::sort` is stable.
- Integer overflow in comparators written as `return a - b < 0`.

### Interview angle

Common asks: implement merge sort or quick sort, explain why quick sort is O(n^2) worst case and how to avoid it, name a stable sort, or explain when counting sort beats O(n log n). Partition is reused in quickselect (Kth largest in O(n) average), and merge in counting inversions.

### Practice
- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) (Easy) - merge from the back
- [Sort an Array](https://leetcode.com/problems/sort-an-array/) (Medium) - implement merge sort and quick sort
- [Sort Colors](https://leetcode.com/problems/sort-colors/) (Medium) - three-way partition
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - quickselect
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/) (Medium) - sort then sweep
- [Largest Number](https://leetcode.com/problems/largest-number/) (Medium) - custom comparator

### Check yourself
- Why is merge sort O(n log n) in every case? :: It always splits in half (log n levels) and does O(n) merge work per level, regardless of input order.
- When is quick sort O(n^2) and how do you prevent it? :: When pivots are repeatedly the min or max (e.g. last-element pivot on sorted input); use random or median-of-three pivots, and three-way partition for many duplicates.
- What is a stable sort and why does it matter? :: It keeps equal elements in original relative order; needed when sorting by multiple keys in passes.
- How does std::sort guarantee O(n log n) worst case? :: Introsort switches from quicksort to heapsort when recursion depth exceeds about 2 log n, and uses insertion sort for small ranges.
- Why is `<=` in a comparator a bug? :: Comparators must be strict weak orderings (comp(x, x) is false); `<=` is undefined behaviour and can crash std::sort.

### Flashcards
- Comparison sort lower bound :: Omega(n log n), since log2(n!) is about n log n.
- Counting sort complexity :: O(n + k) time and O(k) space for values in [0, k].
- Merge sort space and stability :: O(n) extra space; stable.
- Quick sort space and stability :: O(log n) expected stack; not stable.
- Insertion sort best case :: O(n) on nearly sorted input; used for small partitions in introsort.
- Stable sort in C++ :: std::stable_sort.
- Lomuto partition invariant :: a[lo..i-1] < pivot; scan j and swap smaller elements into position i.
- Quickselect :: Partition once, recurse only into the side containing index k; O(n) average.

# Binary search fundamentals
<!-- mins: 11 | tags: dsa, binary-search, lower-bound, invariants -->

## Why it exists

Scanning n elements is O(n). If the data has order, you can discard half the remaining candidates with each comparison: O(log n). On a billion elements, that is about 30 steps instead of a billion.

Binary search is simple to describe and notoriously easy to get wrong by one. The cure is to stop memorising variants and use one invariant-based template.

## Intuition: guessing a number

"I am thinking of a number from 1 to 100." You guess 50; "higher". Now 51..100 remain. Each guess halves the range. Seven guesses always suffice, because 2^7 = 128 > 100.

## The key reframe: first true in a monotonic predicate

Forget "find target in array". Think of a yes/no question `pred(i)` that is false for a prefix of indices and true for the rest:

```text
index : 0  1  2  3  4  5  6
pred  : F  F  F  T  T  T  T
                 ^ first true: the answer
```

Binary search finds the boundary. Every variant (lower bound, upper bound, first bad version, minimum capacity, square root) is just a different predicate.

## The template

```cpp
// Returns the first index in [lo, hi) where pred is true, or hi if none is.
// Requires pred to be monotonic: once true, stays true.
int firstTrue(int lo, int hi, function<bool(int)> pred) {
    // Invariant: everything before lo is false; everything at or after hi is true.
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;      // avoids overflow of (lo + hi)
        if (pred(mid)) hi = mid;           // mid might be the answer: keep it
        else lo = mid + 1;                 // mid is false: discard it
    }
    return lo;                             // lo == hi: the boundary
}
```

Why it terminates: `mid` is always in `[lo, hi)`, so either `hi` decreases to mid (< hi) or `lo` increases to mid + 1 (> lo). The range strictly shrinks.

Why it is correct: the invariant holds at the start (nothing before lo, nothing at or after hi, has been examined) and each update preserves it. When `lo == hi`, the boundary is pinned.

## lower_bound and upper_bound

- **lower_bound(x):** first index with `a[i] >= x`. Predicate: `a[i] >= x`.
- **upper_bound(x):** first index with `a[i] > x`. Predicate: `a[i] > x`.

Consequences on a sorted array:

- x exists iff `lb < n && a[lb] == x`.
- Count of x = `ub - lb`.
- Last index with `a[i] <= x` is `ub - 1`; last index with `a[i] < x` is `lb - 1`.

```cpp
int lowerBound(const vector<int>& a, int x) {
    int lo = 0, hi = a.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}
```

## Worked example

lower_bound of 3 in `[1, 3, 3, 5, 8]`:

```text
lo=0 hi=5   mid=2  a[2]=3 >= 3 true   hi=2
lo=0 hi=2   mid=1  a[1]=3 >= 3 true   hi=1
lo=0 hi=1   mid=0  a[0]=1 >= 3 false  lo=1
lo=1 hi=1   stop -> answer 1 (first 3)
```

upper_bound of 3 on the same array:

```text
lo=0 hi=5   mid=2  a[2]=3 > 3 false   lo=3
lo=3 hi=5   mid=4  a[4]=8 > 3 true    hi=4
lo=3 hi=4   mid=3  a[3]=5 > 3 true    hi=3
lo=3 hi=3   stop -> answer 3; count of 3s = 3 - 1 = 2
```

## The classic exact-match version

You will also see this form. It is fine for "is x present, return its index":

```cpp
int search(const vector<int>& a, int x) {
    int lo = 0, hi = (int)a.size() - 1;       // inclusive range [lo, hi]
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == x) return mid;
        if (a[mid] < x) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
```

Notice that this uses an inclusive range, so it loops while `lo <= hi` and moves both bounds past mid. Never mix the conventions of the two templates.

## Off-by-one discipline

Before writing a binary search, answer four questions:

1. What is the predicate, and is it monotonic (F...F T...T)?
2. What is the search range, and is `hi` exclusive (`[lo, hi)`) or inclusive?
3. What should be returned if no index is true? (With `[lo, hi)`, you get `hi`.)
4. Does every branch shrink the range? If you ever write `lo = mid`, compute `mid = lo + (hi - lo + 1) / 2` (round up) or you will loop forever when `hi = lo + 1`.

## Beyond arrays

The predicate need not index an array. "Find the smallest speed k such that all bananas are eaten within h hours" is first-true over k, because a faster speed never makes things worse. This "binary search on the answer" idea is developed in the patterns file. Floating-point versions run a fixed number of iterations (for example 100) instead of `lo < hi`.

## C++ standard library

```cpp
auto it = lower_bound(a.begin(), a.end(), x);   // iterator to first >= x
int idx = it - a.begin();
auto jt = upper_bound(a.begin(), a.end(), x);   // first > x
bool has = binary_search(a.begin(), a.end(), x);
auto [l, r] = equal_range(a.begin(), a.end(), x); // both bounds at once

set<int> s;
auto st = s.lower_bound(x);   // use the member function on set/map: O(log n)
```

Calling `std::lower_bound(s.begin(), s.end(), x)` on a `set` compiles but is O(n), because set iterators are not random access.

## Common pitfalls

- `(lo + hi) / 2` overflowing when lo and hi are near INT_MAX. Use `lo + (hi - lo) / 2`.
- Searching an unsorted array or a non-monotonic predicate.
- Mixing inclusive and exclusive bounds within one loop.
- Returning lo without checking it is within range and actually matches.
- Infinite loop from `lo = mid` with floor division.

### Interview angle

Interviewers watch for confident, bug-free bounds. Say your invariant out loud: "lo is always a candidate or the answer is at or after lo; hi is always true." Rotated arrays, peak finding, and minimum-capacity problems are all binary search with a cleverer predicate.

### Practice
- [Binary Search](https://leetcode.com/problems/binary-search/) (Easy) - exact match
- [Search Insert Position](https://leetcode.com/problems/search-insert-position/) (Easy) - lower_bound
- [First Bad Version](https://leetcode.com/problems/first-bad-version/) (Easy) - first true
- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) (Easy) - last true on mid * mid <= x
- [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) (Medium) - lower and upper bound
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) (Medium) - decide which half is sorted

### Check yourself
- What property must hold for binary search to work? :: A monotonic predicate over the search space: false for a prefix, true for the rest (or the reverse).
- Write the first-true loop body. :: `mid = lo + (hi - lo) / 2; if (pred(mid)) hi = mid; else lo = mid + 1;` while `lo < hi`, returning lo.
- How do you count occurrences of x in a sorted array? :: upper_bound(x) - lower_bound(x).
- Why can `lo = mid` cause an infinite loop? :: With floor division, when hi = lo + 1 then mid = lo, so the range never shrinks; round mid up in that variant.
- Why not use std::lower_bound on a std::set? :: Set iterators are bidirectional, so it degrades to O(n); use s.lower_bound(x), which is O(log n).

### Flashcards
- lower_bound(x) :: First index i with a[i] >= x.
- upper_bound(x) :: First index i with a[i] > x.
- Overflow-safe midpoint :: lo + (hi - lo) / 2.
- Half-open template return when nothing is true :: hi (one past the last candidate).
- Last index with a[i] <= x :: upper_bound(x) - 1.
- Binary search on 1e9 range :: About 30 iterations.
- Floating-point binary search loop :: Run a fixed number of iterations (e.g. 100) instead of comparing lo and hi exactly.

# Linked lists
<!-- mins: 11 | tags: dsa, linked-list, two-pointers, reversal -->

## Why linked lists exist

Arrays need contiguous memory and shift elements on insert. A linked list stores each element in its own node with a pointer to the next node, so inserting or deleting at a known position is O(1): just rewire pointers.

In practice vectors win on speed due to cache locality, but linked lists are an interview staple because they test pointer manipulation precisely. They also appear inside real structures: LRU caches, hash table chains, free lists.

## Intuition: a treasure hunt

Each clue (node) holds a prize (value) and tells you where the next clue is. To reach clue 50, you must follow 49 clues. But to insert a new clue after clue 10, you only change what clue 10 points to.

## Structure

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v, ListNode* n = nullptr) : val(v), next(n) {}
};
```

```text
singly:  head -> [1] -> [2] -> [3] -> null
doubly:  null <- [1] <-> [2] <-> [3] -> null   (each node has prev and next)
```

| Operation | Singly | Doubly |
|---|---|---|
| Access k-th | O(k) | O(k) |
| Insert/delete at head | O(1) | O(1) |
| Insert after a given node | O(1) | O(1) |
| Delete a given node | O(n) (need predecessor) | O(1) |
| Insert at tail | O(1) with a tail pointer | O(1) |

Doubly linked lists cost an extra pointer per node but allow O(1) removal of any node you hold a pointer to. That is why an LRU cache pairs a hash map with a doubly linked list. `std::list` is doubly linked.

## The dummy (sentinel) node

Many bugs come from special-casing the head: "what if the node to delete is the first one?" A dummy node placed before the head makes every real node have a predecessor.

```cpp
// Remove all nodes with value val.
ListNode* removeElements(ListNode* head, int val) {
    ListNode dummy(0, head);
    ListNode* prev = &dummy;
    while (prev->next) {
        if (prev->next->val == val) prev->next = prev->next->next;  // unlink
        else prev = prev->next;
    }
    return dummy.next;                    // the head may have changed
}
```

## Reversal: iterative

Walk the list, turning each arrow around. You need three pointers: `prev` (already reversed part), `cur` (node being processed) and `next` (saved before you break the link).

```cpp
ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* cur = head;
    while (cur) {
        ListNode* next = cur->next;   // save the rest
        cur->next = prev;             // flip the arrow
        prev = cur;                   // advance prev
        cur = next;                   // advance cur
    }
    return prev;                      // new head
}
```

```text
start      prev=null  cur=1   list: 1->2->3->null
step 1     1->null            prev=1  cur=2
step 2     2->1->null         prev=2  cur=3
step 3     3->2->1->null      prev=3  cur=null
return 3
```

## Reversal: recursive

Contract: `reverse(head)` reverses the list starting at head and returns the new head. Leap of faith: reverse everything after head, then attach head at the end.

```cpp
ListNode* reverseRec(ListNode* head) {
    if (!head || !head->next) return head;   // 0 or 1 node
    ListNode* newHead = reverseRec(head->next);
    head->next->next = head;                 // the old next is now the tail: point it back
    head->next = nullptr;                    // head becomes the new tail
    return newHead;
}
```

O(n) time, O(n) stack space, versus O(1) space for the iterative version.

## Fast and slow pointers

Two pointers moving at different speeds reveal structure without extra memory.

**Middle node:** slow moves 1, fast moves 2. When fast reaches the end, slow is in the middle.

```cpp
ListNode* middle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;     // for even length, returns the second middle
}
```

**Cycle detection (Floyd):** if there is a cycle, fast eventually laps slow inside it and they meet. If fast reaches null, there is no cycle. O(n) time, O(1) space.

**Cycle start:** after they meet, move one pointer to head and advance both one step at a time; they meet at the cycle start. Why: let a = head to cycle start, b = start to meeting point, c = cycle length. Slow walked a + b, fast walked 2(a + b), and the difference is a whole number of laps: a + b = k * c. So a = k * c - b, meaning walking a steps from the meeting point lands exactly on the start.

**Nth from end:** advance fast n steps first, then move both until fast reaches the end.

## Merging two sorted lists

The dummy node shines again: build the output after it.

```cpp
ListNode* mergeTwo(ListNode* a, ListNode* b) {
    ListNode dummy(0);
    ListNode* tail = &dummy;
    while (a && b) {
        if (a->val <= b->val) { tail->next = a; a = a->next; }
        else                  { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;    // attach whatever remains
    return dummy.next;
}
```

```text
a: 1->4    b: 2->3->5
1 vs 2 -> take 1   out: 1
4 vs 2 -> take 2   out: 1 2
4 vs 3 -> take 3   out: 1 2 3
4 vs 5 -> take 4   out: 1 2 3 4
a empty, attach 5  out: 1 2 3 4 5
```

## Common pitfalls

- Losing the rest of the list by overwriting `cur->next` before saving it.
- Dereferencing null: check `fast && fast->next` before `fast->next->next`.
- Forgetting the head can change: return `dummy.next`, not `head`.
- Off-by-one when finding the nth-from-end; trace on a 1-node list.
- Draw the boxes and arrows on paper. Every linked list bug is visible in a drawing.

### Interview angle

Interviewers watch pointer hygiene and edge cases: empty list, one node, two nodes, operation at head or tail. Often they ask for O(1) extra space, which rules out copying into a vector. Mention the dummy node by name; it signals experience.

### Practice
- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) (Easy) - iterative and recursive
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) (Easy) - dummy node
- [Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/) (Easy) - fast and slow
- [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) (Easy) - Floyd
- [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) (Medium) - gap of n
- [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) (Medium) - find the cycle start

### Check yourself
- What three pointers does iterative reversal use and why? :: prev (reversed part), cur (current node), next (saved so the rest is not lost when cur->next is flipped).
- Why use a dummy node? :: It gives the head a predecessor, removing special cases when the head is deleted or the output list is built.
- How do you find the start of a cycle? :: Floyd: find a meeting point with slow/fast, then move one pointer to head and step both by one; they meet at the cycle start.
- Why does an LRU cache use a doubly linked list? :: It allows O(1) removal of any node you hold a pointer to, plus O(1) move-to-front.
- Middle of an even-length list with `while (fast && fast->next)`? :: It returns the second of the two middle nodes.

### Flashcards
- Insert after a known node in a linked list :: O(1) - rewire two pointers.
- Delete a given node in a singly list :: O(n) to find its predecessor (O(1) in a doubly list).
- Floyd cycle detection cost :: O(n) time, O(1) space.
- Recursive reversal core lines :: head->next->next = head; head->next = nullptr; return newHead.
- Nth node from end :: Move fast n steps ahead, then move both until fast hits the end.
- Cycle start proof idea :: a + b = k * c, so a steps from head and from the meeting point both reach the start.
- std::list :: Doubly linked list in C++.

# Stacks, queues and deques
<!-- mins: 11 | tags: dsa, stack, queue, deque, circular-queue -->

## Why they exist

Many problems process items in a specific order. A stack processes the most recent item first (LIFO). A queue processes the oldest item first (FIFO). Restricting access to one or two ends makes operations O(1) and makes the intent of the code obvious.

## Intuition

- **Stack:** a pile of plates. You add and remove from the top only. Useful when the most recent unfinished thing must be resolved first: matching brackets, undo, function calls.
- **Queue:** a line at a ticket counter. First in, first out. Useful for fairness and level-by-level processing: BFS, task scheduling, buffering.
- **Deque:** a line where people can join or leave at either end.

## Stack: mechanism

A stack is just a dynamic array where you only touch the back.

```cpp
stack<int> st;       // adapter over deque by default
st.push(5);          // O(1)
st.top();            // O(1) - read the top; undefined if empty
st.pop();            // O(1) - removes, returns nothing
st.empty(); st.size();

vector<int> v;       // a vector works as a stack too, and allows iteration
v.push_back(5); v.back(); v.pop_back();
```

## Balanced parentheses

Every closing bracket must match the most recent unmatched opening bracket. "Most recent unmatched" means stack.

```cpp
bool isValid(const string& s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') { st.push(c); continue; }
        if (st.empty()) return false;                        // closer with nothing open
        char o = st.top(); st.pop();
        if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{'))
            return false;                                    // wrong type
    }
    return st.empty();                                       // leftover openers fail
}
```

```text
input "{[()]}"
{  push        stack: {
[  push        stack: { [
(  push        stack: { [ (
)  pop ( ok    stack: { [
]  pop [ ok    stack: {
}  pop { ok    stack: (empty) -> valid

input "(]"
(  push        stack: (
]  pop ( mismatch -> invalid
```

## Expression evaluation

**Reverse Polish notation** (postfix, e.g. `2 1 + 3 *`) is evaluated with one stack: push numbers; on an operator, pop two, apply, push the result.

```cpp
int evalRPN(const vector<string>& tokens) {
    stack<long long> st;
    for (const string& t : tokens) {
        if (t == "+" || t == "-" || t == "*" || t == "/") {
            long long b = st.top(); st.pop();     // right operand popped first
            long long a = st.top(); st.pop();
            if (t == "+") st.push(a + b);
            else if (t == "-") st.push(a - b);
            else if (t == "*") st.push(a * b);
            else st.push(a / b);
        } else st.push(stoll(t));
    }
    return (int)st.top();
}
```

```text
tokens: 2 1 + 3 *
2 -> [2]
1 -> [2, 1]
+ -> pop 1, 2 -> push 3 -> [3]
3 -> [3, 3]
* -> pop 3, 3 -> push 9 -> [9]
```

**Infix with precedence** (`3+2*2`, no parentheses): keep a stack of terms. For `+x` push x, for `-x` push -x, for `*x` or `/x` pop the top, combine with x, push back. The answer is the sum of the stack. With parentheses, the general tool is two stacks (operands and operators) or recursion at each `(`.

## Min-stack: O(1) getMin

Store, alongside each value, the minimum of the stack at that moment. Popping restores the previous minimum automatically.

```cpp
class MinStack {
    vector<pair<int,int>> st;   // (value, min so far)
public:
    void push(int x) { st.push_back({x, st.empty() ? x : min(x, st.back().second)}); }
    void pop() { st.pop_back(); }
    int top() { return st.back().first; }
    int getMin() { return st.back().second; }
};
```

## Queues and deques

```cpp
queue<int> q;            // FIFO
q.push(1); q.front(); q.back(); q.pop();

deque<int> d;            // double-ended: O(1) at both ends, O(1) random access
d.push_front(1); d.push_back(2); d.pop_front(); d.pop_back(); d[0];
```

`std::deque` is implemented as a sequence of fixed-size blocks, so both ends grow without shifting. It is the backbone of the sliding-window maximum (monotonic deque) and 0-1 BFS.

**Queue from two stacks:** push onto `in`; when `out` is empty, pour all of `in` into `out` (reversing order), then pop from `out`. Each element moves at most once, so operations are amortized O(1).

## Circular queue (ring buffer)

A fixed-size array where the front and back wrap around using modulo. No shifting, no reallocation: ideal for bounded buffers.

```cpp
class CircularQueue {
    vector<int> buf;
    int head = 0, count = 0;              // head = index of front element
public:
    explicit CircularQueue(int k) : buf(k) {}
    bool enqueue(int x) {
        if (count == (int)buf.size()) return false;            // full
        buf[(head + count) % buf.size()] = x;
        count++;
        return true;
    }
    bool dequeue() {
        if (count == 0) return false;                          // empty
        head = (head + 1) % buf.size();
        count--;
        return true;
    }
    int front() const { return count ? buf[head] : -1; }
    int rear()  const { return count ? buf[(head + count - 1) % buf.size()] : -1; }
};
```

```text
capacity 3
enqueue 1   buf [1 _ _]  head=0 count=1
enqueue 2   buf [1 2 _]  head=0 count=2
enqueue 3   buf [1 2 3]  head=0 count=3  (full)
dequeue     buf [1 2 3]  head=1 count=2  front=2
enqueue 4   slot (1+2)%3=0 -> buf [4 2 3]  head=1 count=3  front=2 rear=4
```

Storing `count` avoids the classic ambiguity of "head == tail" meaning both full and empty.

## Common pitfalls

- Calling `top()` or `front()` on an empty container: undefined behaviour.
- Popping operands in the wrong order for `-` and `/`.
- `stack::pop()` returns void; read `top()` first.
- Using a `vector` as a queue with `erase(begin())`: O(n) per pop.

### Interview angle

Stack signals: matching pairs, nested structure, "most recent", undo, and "next greater element" (monotonic stack, in the patterns file). Queue signals: level order, shortest steps in unweighted graphs, processing in arrival order. Design questions: min-stack, queue via stacks, circular buffer.

### Practice
- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) (Easy) - matching with a stack
- [Implement Queue using Stacks](https://leetcode.com/problems/implement-queue-using-stacks/) (Easy) - amortized O(1)
- [Min Stack](https://leetcode.com/problems/min-stack/) (Medium) - store min alongside
- [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) (Medium) - operand stack
- [Basic Calculator II](https://leetcode.com/problems/basic-calculator-ii/) (Medium) - precedence with a term stack
- [Design Circular Queue](https://leetcode.com/problems/design-circular-queue/) (Medium) - ring buffer

### Check yourself
- Why is a stack the right tool for bracket matching? :: Each closer must match the most recent unmatched opener, which is exactly LIFO order.
- How does a min-stack get the minimum in O(1)? :: Each entry stores the minimum of the stack at the time it was pushed, so the top entry always holds the current min.
- How do you build a queue from two stacks with amortized O(1)? :: Push to `in`; to pop, if `out` is empty pour all of `in` into `out`; pop from `out`. Each element moves at most once.
- How does a circular queue compute the slot for a new element? :: (head + count) % capacity.
- In RPN evaluation, which operand is popped first? :: The right operand b; then the left operand a, computing a op b.

### Flashcards
- LIFO vs FIFO :: Stack is last-in-first-out; queue is first-in-first-out.
- std::deque operations :: O(1) push/pop at both ends and O(1) random access.
- Stack signals in a problem :: Matching pairs, nesting, undo, most recent unresolved item, next greater element.
- Queue signals in a problem :: Level-by-level processing, shortest steps in unweighted graphs, arrival-order processing.
- Why store count in a ring buffer? :: To distinguish full from empty when head and tail coincide.
- stack::pop return value :: void - read top() before popping.

# Binary trees and traversals
<!-- mins: 13 | tags: dsa, trees, traversal, bfs, recursion -->

## Why trees exist

Many things are hierarchical: file systems, HTML, org charts, expression parse trees. Trees also make search fast: balanced search trees, heaps and tries are all trees. Tree problems are the most common category in coding interviews after arrays.

## Intuition

A tree is a family tree turned upside down. One ancestor (the root) at the top, each person has children, and people with no children are leaves. There are no cycles: you cannot be your own ancestor.

## Terminology

- **Node, edge:** a tree with n nodes has exactly n - 1 edges.
- **Root:** the top node with no parent. **Leaf:** a node with no children.
- **Depth of a node:** number of edges from the root to it (root depth 0).
- **Height of a node:** number of edges on the longest path down to a leaf (leaf height 0). Height of the tree = height of the root. Many LeetCode problems count nodes instead of edges ("maximum depth" of a single node is 1). Always confirm which convention.
- **Binary tree:** each node has at most two children, left and right.
- **Full:** every node has 0 or 2 children. **Complete:** all levels full except possibly the last, which is filled left to right (heaps). **Perfect:** all levels completely full, 2^(h+1) - 1 nodes.
- **Balanced:** heights of left and right subtrees differ by a small bound everywhere, giving height O(log n).

```cpp
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};
```

## The four traversals

Example tree used throughout:

```text
        1
       / \
      2   3
     / \   \
    4   5   6

preorder  (root, left, right): 1 2 4 5 3 6
inorder   (left, root, right): 4 2 5 1 3 6
postorder (left, right, root): 4 5 2 6 3 1
level order (by depth)       : [1] [2 3] [4 5 6]
```

When to use which:

- **Preorder:** process a node before its children: copying or serialising a tree, passing information down (path sums).
- **Inorder:** on a BST, visits values in sorted order.
- **Postorder:** process children before the node: heights, subtree sums, deleting a tree. Any "compute from children's answers" problem.
- **Level order:** anything by level: level averages, right side view, minimum depth.

## Recursive traversals

The three depth-first orders differ only in where the "visit" line sits.

```cpp
void dfs(TreeNode* node, vector<int>& out) {
    if (!node) return;
    // out.push_back(node->val);   // here -> preorder
    dfs(node->left, out);
    out.push_back(node->val);      // here -> inorder
    dfs(node->right, out);
    // out.push_back(node->val);   // here -> postorder
}
```

O(n) time, O(h) stack space.

## Iterative traversals

Interviewers ask for these to test whether you understand what recursion is doing. The explicit stack replaces the call stack.

**Preorder:** pop a node, visit it, push right then left (so left is processed first).

```cpp
vector<int> preorder(TreeNode* root) {
    vector<int> out;
    if (!root) return out;
    stack<TreeNode*> st;
    st.push(root);
    while (!st.empty()) {
        TreeNode* n = st.top(); st.pop();
        out.push_back(n->val);
        if (n->right) st.push(n->right);
        if (n->left) st.push(n->left);
    }
    return out;
}
```

**Inorder:** go left as far as possible pushing nodes; pop and visit; then move to the right child.

```cpp
vector<int> inorder(TreeNode* root) {
    vector<int> out;
    stack<TreeNode*> st;
    TreeNode* cur = root;
    while (cur || !st.empty()) {
        while (cur) { st.push(cur); cur = cur->left; }   // dive left
        cur = st.top(); st.pop();
        out.push_back(cur->val);                          // visit
        cur = cur->right;                                 // then the right subtree
    }
    return out;
}
```

```text
dive: push 1, 2, 4           stack [1 2 4]   cur=null
pop 4, visit 4, cur=4.right=null              out: 4
pop 2, visit 2, cur=5        stack [1]        out: 4 2
dive: push 5                 stack [1 5]
pop 5, visit 5, cur=null                      out: 4 2 5
pop 1, visit 1, cur=3        stack []         out: 4 2 5 1
dive: push 3                 stack [3]
pop 3, visit 3, cur=6                         out: 4 2 5 1 3
dive: push 6; pop 6, visit 6, cur=null        out: 4 2 5 1 3 6
cur null and stack empty -> done
```

**Postorder:** do a modified preorder (root, right, left), then reverse the output to get (left, right, root).

```cpp
vector<int> postorder(TreeNode* root) {
    vector<int> out;
    if (!root) return out;
    stack<TreeNode*> st;
    st.push(root);
    while (!st.empty()) {
        TreeNode* n = st.top(); st.pop();
        out.push_back(n->val);
        if (n->left) st.push(n->left);     // left pushed first -> right processed first
        if (n->right) st.push(n->right);
    }
    reverse(out.begin(), out.end());
    return out;
}
```

## Level-order traversal (BFS)

Use a queue. Snapshot the queue size at the start of each level so you know where the level ends.

```cpp
vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> levels;
    if (!root) return levels;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int sz = q.size();                 // number of nodes on this level
        levels.emplace_back();
        for (int i = 0; i < sz; i++) {
            TreeNode* n = q.front(); q.pop();
            levels.back().push_back(n->val);
            if (n->left) q.push(n->left);
            if (n->right) q.push(n->right);
        }
    }
    return levels;
}
```

## Height and depth

```cpp
// Height counted in nodes (LeetCode "maximum depth"): 0 for empty, 1 for a single node.
int maxDepth(TreeNode* root) {
    if (!root) return 0;
    return 1 + max(maxDepth(root->left), maxDepth(root->right));
}
```

Height is a postorder computation (needs children first). Depth is a preorder computation (pass `depth + 1` down to the children).

## Building a tree from traversals

Preorder's first element is the root. Find it in inorder: everything to its left is the left subtree, everything to its right is the right subtree. Recurse. (Assumes distinct values.)

```cpp
class Builder {
    unordered_map<int, int> pos;   // value -> index in inorder
    int preIdx = 0;                // next root in preorder
    TreeNode* build(const vector<int>& pre, int inL, int inR) {
        if (inL > inR) return nullptr;            // empty range: no subtree
        TreeNode* root = new TreeNode(pre[preIdx++]);
        int k = pos[root->val];
        root->left = build(pre, inL, k - 1);      // build left first: preorder is root, left, right
        root->right = build(pre, k + 1, inR);
        return root;
    }
public:
    TreeNode* buildTree(const vector<int>& pre, const vector<int>& in) {
        for (int i = 0; i < (int)in.size(); i++) pos[in[i]] = i;
        return build(pre, 0, (int)in.size() - 1);
    }
};
```

```text
pre = [1 2 4 5 3 6]  in = [4 2 5 1 3 6]
root 1 (in idx 3): left in[0..2] = 4 2 5, right in[4..5] = 3 6
root 2 (in idx 1): left 4, right 5
root 3 (in idx 4): left empty, right 6
```

Inorder plus preorder (or postorder) uniquely defines a binary tree with distinct values. Preorder plus postorder alone does not, unless the tree is full.

## Common pitfalls

- Forgetting the null check at the start of recursion.
- Confusing depth (from the root, top-down) with height (to the leaves, bottom-up), and edges vs nodes.
- In level order, using `q.size()` inside the for-condition while pushing children (it changes). Snapshot it first.
- Linear search in inorder when building: O(n^2). Use a hash map for O(n).

### Interview angle

Most tree questions are "choose the traversal and decide what each call returns". Say: "I will do a postorder DFS where each call returns the height of its subtree." Expect "do it iteratively" as a follow-up, and "what is the space?" (O(h), O(n) worst case for a skewed tree; BFS uses O(width)).

### Practice
- [Binary Tree Inorder Traversal](https://leetcode.com/problems/binary-tree-inorder-traversal/) (Easy) - do it iteratively
- [Binary Tree Preorder Traversal](https://leetcode.com/problems/binary-tree-preorder-traversal/) (Easy)
- [Binary Tree Postorder Traversal](https://leetcode.com/problems/binary-tree-postorder-traversal/) (Easy)
- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) (Easy) - postorder
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) (Medium) - BFS with size snapshot
- [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) (Medium)

### Check yourself
- Give the preorder, inorder and postorder of a root 1 with left child 2 and right child 3. :: Preorder 1 2 3, inorder 2 1 3, postorder 2 3 1.
- Describe iterative inorder traversal. :: Push nodes while going left; pop and visit; move to the popped node's right child; repeat while cur or the stack is non-empty.
- How do you get iterative postorder simply? :: Do preorder visiting root, right, left with a stack, then reverse the output.
- Why snapshot the queue size in level order? :: The queue grows as children are added; the snapshot tells you exactly how many nodes belong to the current level.
- How do you rebuild a tree from preorder and inorder? :: The next preorder value is the root; its inorder index splits left and right subtrees; recurse, using a hash map for indices.

### Flashcards
- Edges in a tree with n nodes :: n - 1.
- Depth vs height :: Depth counts edges from the root down to the node; height counts edges from the node down to its deepest leaf.
- Inorder traversal of a BST :: Visits values in sorted order.
- Traversal for computing from children's results :: Postorder.
- Space of DFS vs BFS on a tree :: DFS O(h); BFS O(maximum width), up to about n/2 on the last level.
- Complete binary tree :: All levels full except possibly the last, which is filled left to right.
- Iterative preorder push order :: Push right child, then left child, so left is popped first.

# Binary search trees
<!-- mins: 12 | tags: dsa, bst, balanced-trees, std-set, std-map -->

## Why BSTs exist

A sorted array gives O(log n) search but O(n) insert. A hash table gives O(1) average insert and search but no order. A binary search tree aims for both: O(log n) search, insert and delete, while keeping keys in sorted order (min, max, predecessor, range queries).

## Intuition

A BST is binary search frozen into a data structure. At each node you ask "smaller or larger?" and go left or right, discarding a whole subtree each step, exactly like halving the range in binary search.

## The BST property

For every node: all keys in its left subtree are smaller, and all keys in its right subtree are larger. This is about whole subtrees, not just the direct children.

```text
        5
       / \
      3   8
     / \ / \
    2  4 7  9
        /
       6

inorder: 2 3 4 5 6 7 8 9   (always sorted for a valid BST)
```

The inorder-is-sorted property is the most useful fact about BSTs. Kth smallest, validation, and converting to a sorted list all follow from it.

## Search and insert

```cpp
TreeNode* searchBST(TreeNode* root, int key) {
    while (root && root->val != key)
        root = key < root->val ? root->left : root->right;
    return root;                                  // nullptr if absent
}

TreeNode* insertBST(TreeNode* root, int key) {
    if (!root) return new TreeNode(key);          // empty spot found: new leaf
    if (key < root->val) root->left = insertBST(root->left, key);
    else if (key > root->val) root->right = insertBST(root->right, key);
    return root;                                  // duplicates ignored
}
```

Both cost O(h), where h is the height. New keys always become leaves.

## Delete: three cases

1. **Leaf:** remove it.
2. **One child:** replace the node with its child.
3. **Two children:** replace its value with its inorder successor (the minimum of the right subtree), then delete that successor from the right subtree. The successor has no left child, so that second delete is case 1 or 2.

```cpp
TreeNode* deleteNode(TreeNode* root, int key) {
    if (!root) return nullptr;
    if (key < root->val) root->left = deleteNode(root->left, key);
    else if (key > root->val) root->right = deleteNode(root->right, key);
    else {
        if (!root->left) return root->right;          // cases 1 and 2
        if (!root->right) return root->left;
        TreeNode* succ = root->right;                  // case 3
        while (succ->left) succ = succ->left;          // min of right subtree
        root->val = succ->val;
        root->right = deleteNode(root->right, succ->val);
    }
    return root;
}
```

(Interview code usually skips freeing memory; mention `delete` if asked.)

Trace: delete 5 from the tree above.

```text
5 has two children -> successor = min of right subtree
  start at 8, go left to 7, go left to 6, no left child -> successor 6
copy 6 into the root
delete 6 from the right subtree: 6 is a leaf -> 7.left = null

        6
       / \
      3   8
     / \ / \
    2  4 7  9
```

## Validation

Checking only `left->val < node->val < right->val` is wrong. Counter-example: root 5, left child 3, and 3 has right child 6. Every parent-child pair looks fine, but 6 sits in 5's left subtree.

Pass down the allowed range instead:

```cpp
bool valid(TreeNode* n, long long lo, long long hi) {     // keys must be in (lo, hi)
    if (!n) return true;
    if (n->val <= lo || n->val >= hi) return false;
    return valid(n->left, lo, n->val) && valid(n->right, n->val, hi);
}
// call: valid(root, LLONG_MIN, LLONG_MAX)  -- long long so INT_MIN/INT_MAX values are allowed
```

Alternative: inorder traversal, checking each value is strictly greater than the previous one.

## Height is everything

Every operation is O(h). If keys arrive in random order, h is about O(log n). If they arrive sorted (1, 2, 3, ...), each insert goes right, and the tree degenerates into a linked list: h = n, so operations become O(n).

## Balanced BSTs (concept level)

Self-balancing trees restructure themselves after inserts and deletes so that h stays O(log n). The basic tool is a **rotation**: a local rewiring that changes the shape but keeps the inorder order.

```text
right rotation at y:

      y                x
     / \              / \
    x   C    --->    A   y
   / \                  / \
  A   B                B   C

inorder before and after: A x B y C
```

- **AVL tree:** at every node, the heights of the left and right subtrees differ by at most 1. Rebalances with rotations after each update. Very strictly balanced (height at most about 1.44 log n), so lookups are fast.
- **Red-black tree:** each node is red or black; no red node has a red child; every root-to-null path has the same number of black nodes. Height at most 2 log2(n + 1). Looser balance, fewer rotations on updates. This is what `std::map` and `std::set` use.

You will not be asked to implement either in a typical interview. Know that they guarantee O(log n) and how rotations preserve order.

## std::set and std::map: your balanced BST

```cpp
set<int> s = {5, 1, 8};
s.insert(3);                     // O(log n)
s.erase(8);                      // erase by value
s.count(3);                      // 0 or 1
auto it = s.lower_bound(4);      // first >= 4 -> 5
auto jt = s.upper_bound(5);      // first > 5 -> end() here
int mn = *s.begin();             // minimum
int mx = *s.rbegin();            // maximum
if (it != s.begin()) { int pred = *prev(it); }   // largest < 4 -> 3

map<string, int> m;              // sorted by key
m["bob"] = 3;
for (auto& [k, v] : m) { /* keys in sorted order */ }

multiset<int> ms = {2, 2, 3};
ms.erase(ms.find(2));            // removes ONE copy
ms.erase(2);                     // removes ALL copies
```

Use these whenever you need a sorted, dynamic collection: sliding window median, nearest timestamps, interval scheduling with lookups, "closest value smaller than x".

## Common pitfalls

- Validating only parent-child pairs instead of full ranges.
- Using `int` bounds in validation when node values can be INT_MIN or INT_MAX.
- Claiming BST operations are O(log n) without saying "if balanced"; plain BSTs are O(h).
- `multiset::erase(value)` deleting all copies.
- Dereferencing `prev(s.begin())` or `*s.end()`.

### Interview angle

Typical asks: validate a BST, kth smallest (inorder with a counter), lowest common ancestor in a BST (walk down: if both keys are smaller, go left; both larger, go right; else this node), insert and delete. Mention that `std::map` is a red-black tree when justifying O(log n).

### Practice
- [Search in a Binary Search Tree](https://leetcode.com/problems/search-in-a-binary-search-tree/) (Easy)
- [Insert into a Binary Search Tree](https://leetcode.com/problems/insert-into-a-binary-search-tree/) (Medium)
- [Delete Node in a BST](https://leetcode.com/problems/delete-node-in-a-bst/) (Medium) - three cases
- [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) (Medium) - range bounds
- [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) (Medium) - inorder
- [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) (Medium)

### Check yourself
- State the BST property precisely. :: For every node, all keys in the left subtree are smaller and all keys in the right subtree are larger (whole subtrees, not just children).
- How do you delete a node with two children? :: Replace its value with the inorder successor (min of right subtree), then delete the successor from the right subtree.
- Why does validating parent-child pairs fail? :: A deeper node can satisfy its parent but violate an ancestor's bound; pass down a (lo, hi) range instead.
- When does a BST degrade to O(n)? :: When it becomes skewed, e.g. inserting keys in sorted order without balancing.
- What does std::map use internally and what does it guarantee? :: A red-black tree; O(log n) insert, erase, find, lower_bound, with keys in sorted order.

### Flashcards
- BST inorder traversal :: Produces keys in sorted order.
- BST operation cost :: O(h); O(log n) if balanced, O(n) if skewed.
- Inorder successor of a node with a right child :: The leftmost (minimum) node of its right subtree.
- AVL balance rule :: At every node, left and right subtree heights differ by at most 1.
- Red-black height bound :: At most 2 log2(n + 1).
- Rotation :: Local rewiring that rebalances while preserving inorder order.
- Predecessor of x in a std::set :: it = s.lower_bound(x); if it != s.begin(), the answer is *prev(it).
- Remove one copy from a multiset :: ms.erase(ms.find(x)), not ms.erase(x).

# Heaps and priority queues
<!-- mins: 12 | tags: dsa, heap, priority-queue, heapify, heap-sort -->

## Why heaps exist

Many problems repeatedly ask "give me the smallest (or largest) item" while items keep arriving: task schedulers, Dijkstra, merging k sorted lists, top-k, running median.

A sorted array gives O(1) min but O(n) insert. A heap gives O(1) peek, O(log n) insert and O(log n) remove-min. It only keeps enough order to know the top, which is why it is cheaper than full sorting.

## Intuition: a company hierarchy

In a min-heap, every manager is smaller than (ranks above) their direct reports. The CEO at the top is the overall minimum. Nobody cares how siblings compare to each other. When a new hire arrives, they start at the bottom and get promoted while smaller than their manager.

## Structure

A binary heap is a complete binary tree stored in an array with no pointers:

```text
array: [1, 3, 5, 7, 4]
index:  0  1  2  3  4

          1(0)
         /    \
      3(1)    5(2)
      /  \
   7(3)  4(4)

parent(i) = (i - 1) / 2
left(i)   = 2i + 1
right(i)  = 2i + 2
```

**Heap property (min-heap):** every node is less than or equal to its children. So the minimum is at index 0. Because the tree is complete, its height is floor(log2 n).

## Sift up (insert)

Append the new value at the end, then swap it with its parent while it is smaller.

```text
push 2 into [1, 3, 5, 7, 4]
append       [1, 3, 5, 7, 4, 2]   2 at index 5, parent index 2 holds 5
2 < 5 swap   [1, 3, 2, 7, 4, 5]   2 at index 2, parent index 0 holds 1
2 > 1 stop
```

## Sift down (pop)

Move the last element to the root, shrink, then swap it with its smaller child while it is larger than that child.

```text
pop from [1, 3, 2, 7, 4, 5]
move last to root   [5, 3, 2, 7, 4]    removed 1
children of 5: 3, 2 -> smaller is 2 (index 2); 5 > 2 swap   [2, 3, 5, 7, 4]
5 at index 2 has no children (5 and 6 are out of range) -> stop
```

## Implementation

```cpp
class MinHeap {
    vector<int> h;
    void siftUp(int i) {
        while (i > 0) {
            int p = (i - 1) / 2;
            if (h[p] <= h[i]) break;          // heap property holds
            swap(h[p], h[i]);
            i = p;
        }
    }
    void siftDown(int i) {
        int n = h.size();
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, smallest = i;
            if (l < n && h[l] < h[smallest]) smallest = l;
            if (r < n && h[r] < h[smallest]) smallest = r;
            if (smallest == i) break;          // both children are larger or absent
            swap(h[i], h[smallest]);
            i = smallest;
        }
    }
public:
    void push(int x) { h.push_back(x); siftUp(h.size() - 1); }
    int top() const { return h[0]; }
    void pop() { h[0] = h.back(); h.pop_back(); if (!h.empty()) siftDown(0); }
    bool empty() const { return h.empty(); }
};
```

## Heapify in O(n)

Building a heap by n pushes costs O(n log n). Bottom-up heapify is faster: sift down every non-leaf node, from index n/2 - 1 back to 0.

Why O(n): half the nodes are leaves (no work), a quarter can sink at most 1 level, an eighth at most 2, and so on. Total work is n/4 * 1 + n/8 * 2 + n/16 * 3 + ... which is at most n. Most nodes are near the bottom, where sifting down is cheap.

## Heap sort

Build a max-heap in place (O(n)). Repeatedly swap the root (max) with the last element of the heap, shrink the heap by one, and sift down. O(n log n) worst case, O(1) extra space, not stable, and slower than quicksort in practice because of poor cache locality. It is the fallback inside introsort.

## Heaps in C++

```cpp
priority_queue<int> maxHeap;                               // max-heap by default
priority_queue<int, vector<int>, greater<int>> minHeap;    // min-heap

minHeap.push(5); minHeap.top(); minHeap.pop(); minHeap.size();

// Pairs compare lexicographically: smallest distance first, then node id.
priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq;

// Custom comparator: returns true if a has LOWER priority than b (a sits below b).
auto cmp = [](const vector<int>& a, const vector<int>& b) { return a[1] > b[1]; };
priority_queue<vector<int>, vector<vector<int>>, decltype(cmp)> byCol1(cmp);  // min by a[1]

// Heapify an existing vector in O(n)
vector<int> v = {5, 1, 8, 3};
priority_queue<int> pqFromV(v.begin(), v.end());
make_heap(v.begin(), v.end());                             // or work on the vector directly
```

The comparator is "backwards": with `less` (the default) the largest element is on top. Remember: comparator true means "a goes below b".

## Common heap techniques

- **Top k largest:** keep a min-heap of size k; push each element and pop when size exceeds k. The heap holds the k largest; its top is the kth largest. O(n log k).
- **Merge k sorted lists:** heap of the current head of each list. O(N log k).
- **Running median:** max-heap for the lower half, min-heap for the upper half, kept balanced.
- **No decrease-key in std::priority_queue:** push a new entry and skip stale ones when popped (lazy deletion). This is the standard Dijkstra trick.

## Common pitfalls

- Expecting `priority_queue` to be a min-heap by default. It is a max-heap.
- Iterating a heap expecting sorted order. Only the top is guaranteed.
- Using a max-heap of size k for "k largest" (you want a min-heap so the smallest of the k is evicted).
- Calling `top()` on an empty heap.

### Interview angle

"Kth largest", "k closest", "top k frequent", "merge k sorted", "schedule by earliest deadline": all heap signals. Explain why the heap size is k and give O(n log k). For kth largest also mention quickselect (O(n) average) as an alternative.

### Practice
- [Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) (Easy) - basic max-heap
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - size-k min-heap
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (Medium) - count then heap
- [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) (Medium) - custom comparator
- [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) (Hard) - heap of heads
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) (Hard) - two heaps

### Check yourself
- How are parent and children indices computed in an array heap? :: parent = (i - 1) / 2, left = 2i + 1, right = 2i + 2.
- Describe pop on a min-heap. :: Move the last element to the root, remove the last slot, then sift down by swapping with the smaller child until the heap property holds.
- Why is bottom-up heapify O(n) rather than O(n log n)? :: Most nodes are near the bottom and sift down only a few levels; the sum n/4*1 + n/8*2 + ... is bounded by n.
- How do you declare a min-heap of ints in C++? :: `priority_queue<int, vector<int>, greater<int>>`.
- For the k largest elements, which heap and why? :: A min-heap of size k, so the smallest of the current top k is the one evicted; O(n log k).

### Flashcards
- Heap operation costs :: Peek O(1); push O(log n); pop O(log n); build O(n).
- std::priority_queue default :: Max-heap (largest on top).
- Heap sort :: O(n log n) worst, O(1) extra space, not stable.
- Heap shape :: Complete binary tree, so height is floor(log2 n).
- Decrease-key workaround in C++ :: Push a new entry and skip stale ones when popped (lazy deletion).
- Running median structure :: Max-heap of the lower half plus min-heap of the upper half, sizes differing by at most 1.
- Priority queue comparator meaning :: comp(a, b) true means a has lower priority and sits below b.

# Graphs 1: representations and BFS
<!-- mins: 13 | tags: dsa, graphs, adjacency-list, bfs, shortest-path -->

## Why graphs exist

A graph models things (vertices) and relationships between them (edges): roads between cities, friendships, course prerequisites, web links, states in a puzzle. Trees and linked lists are special graphs. Once you can see a problem as a graph, a small set of algorithms solves a huge range of problems.

## Vocabulary

- **Vertex (node)** and **edge**. Usually V vertices and E edges.
- **Undirected:** edge u-v works both ways (friendship). **Directed:** u -> v only (follows, prerequisites).
- **Weighted:** each edge has a cost (distance, time). **Unweighted:** every edge counts as 1.
- **Degree:** number of edges at a vertex. In directed graphs, in-degree (incoming) and out-degree (outgoing). In an undirected graph, the sum of degrees is 2E (each edge counted at both ends).
- **Path, cycle:** a sequence of edges; a cycle returns to its start. A **DAG** is a directed acyclic graph.
- **Connected:** every vertex reachable from every other (undirected). **Component:** a maximal connected piece.
- **Sparse vs dense:** E close to V is sparse; E close to V^2 is dense.

## Representations

```text
undirected graph:          adjacency list:        adjacency matrix:
                                                     0 1 2 3 4
  0 --- 1 --- 3            0: 1 2               0 [ 0 1 1 0 0 ]
  |     |                  1: 0 3 4             1 [ 1 0 0 1 1 ]
  2 --- 4                  2: 0 4               2 [ 1 0 0 0 1 ]
                           3: 1                 3 [ 0 1 0 0 0 ]
                           4: 1 2               4 [ 0 1 1 0 0 ]

edge list: (0,1) (0,2) (1,3) (1,4) (2,4)
```

| | Adjacency list | Adjacency matrix | Edge list |
|---|---|---|---|
| Space | O(V + E) | O(V^2) | O(E) |
| Is u-v an edge? | O(deg u) | O(1) | O(E) |
| Iterate neighbours of u | O(deg u) | O(V) | O(E) |
| Best for | most problems (sparse) | dense graphs, small V, Floyd-Warshall | Kruskal (sort edges), Bellman-Ford |

Default to the adjacency list. Interview inputs usually arrive as an edge list, so build the list first:

```cpp
int n = 5;
vector<vector<int>> edges = {{0,1},{0,2},{1,3},{1,4},{2,4}};
vector<vector<int>> adj(n);
for (auto& e : edges) {
    adj[e[0]].push_back(e[1]);
    adj[e[1]].push_back(e[0]);   // omit this line for a directed graph
}

// Weighted: store (neighbour, weight)
vector<vector<pair<int,int>>> wadj(n);
```

## BFS: intuition

Drop a stone in a pond. Ripples spread outward one ring at a time. BFS visits all vertices at distance 1, then all at distance 2, and so on. Because it explores in order of distance, the first time BFS reaches a vertex is via a shortest path (counting edges).

The ring-by-ring order comes from a queue: vertices discovered earlier are processed earlier.

## BFS: code

```cpp
// Shortest edge-count distance from src to every vertex; -1 if unreachable.
vector<int> bfs(const vector<vector<int>>& adj, int src) {
    vector<int> dist(adj.size(), -1);    // -1 doubles as "not visited"
    queue<int> q;
    dist[src] = 0;
    q.push(src);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] != -1) continue;   // already discovered
            dist[v] = dist[u] + 1;         // mark when ENQUEUING
            q.push(v);
        }
    }
    return dist;
}
```

## Worked trace

BFS from 0 on the graph above:

```text
init           queue [0]        dist [0  -  -  -  -]
pop 0: 1, 2    queue [1, 2]     dist [0  1  1  -  -]
pop 1: 0 seen, 3 new, 4 new
               queue [2, 3, 4]  dist [0  1  1  2  2]
pop 2: 0 seen, 4 seen
               queue [3, 4]
pop 3: 1 seen  queue [4]
pop 4: 1 seen, 2 seen
               queue []         final dist [0 1 1 2 2]
```

## Reconstructing the path

Store `parent[v] = u` when v is discovered. Walk back from the target through parents, then reverse.

```cpp
vector<int> path;
for (int v = target; v != -1; v = parent[v]) path.push_back(v);  // parent[src] = -1
reverse(path.begin(), path.end());
```

## Complexity

Each vertex is enqueued at most once, and each adjacency list is scanned once: O(V + E) time with an adjacency list, O(V^2) with a matrix. Space O(V) for the queue and distances.

## Variants you will meet

- **Multi-source BFS:** push all sources with distance 0 at the start (rotting oranges, distance to nearest gate).
- **Level-by-level BFS:** snapshot queue size per level, as in tree level order.
- **0-1 BFS:** edge weights 0 or 1, using a deque (push_front for 0, push_back for 1).
- **Weighted shortest paths** need Dijkstra (a heap instead of a queue). Plain BFS is only correct when all edges have equal weight.

## Common pitfalls

- Marking visited when popping instead of when pushing. A vertex can then be enqueued many times, blowing up time and memory.
- Forgetting the graph might be disconnected: some vertices stay at -1.
- Adding only one direction for an undirected edge.
- Using BFS for weighted shortest paths.

### Interview angle

"Minimum number of steps/moves/transformations" in an unweighted setting is the classic BFS signal (word ladder, knight moves, open the lock). Say: "Each state is a vertex, each move an edge, all edges cost 1, so BFS gives the shortest path in O(V + E)."

### Practice
- [Find if Path Exists in Graph](https://leetcode.com/problems/find-if-path-exists-in-graph/) (Easy) - build the list, BFS
- [Find the Town Judge](https://leetcode.com/problems/find-the-town-judge/) (Easy) - in-degree and out-degree
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - BFS on a grid
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) (Medium) - multi-source BFS
- [Shortest Path in Binary Matrix](https://leetcode.com/problems/shortest-path-in-binary-matrix/) (Medium) - 8-direction BFS distances

### Check yourself
- Compare adjacency list and matrix in space and edge lookup. :: List O(V + E) space, edge check O(deg); matrix O(V^2) space, edge check O(1).
- Why does BFS find shortest paths in unweighted graphs? :: It processes vertices in non-decreasing distance order (via a FIFO queue), so the first time a vertex is reached is via a fewest-edges path.
- Why mark visited when enqueuing rather than dequeuing? :: Otherwise the same vertex can be enqueued many times before it is popped, wasting time and memory.
- What is BFS's complexity with an adjacency list? :: O(V + E) time, O(V) extra space.
- What changes for multi-source BFS? :: Push all sources with distance 0 before the loop; the rest is identical.

### Flashcards
- Sum of degrees in an undirected graph :: 2E.
- Default graph representation :: Adjacency list, vector<vector<int>> adj(n).
- When use an adjacency matrix :: Dense graphs or small V (about 1e3 or less), or Floyd-Warshall.
- BFS path reconstruction :: Record parent[v] on discovery, walk back from target, reverse.
- 0-1 BFS :: Deque; push_front for weight-0 edges, push_back for weight-1 edges.
- BFS signal in problem statements :: Minimum steps or moves with uniform cost per move.
- DAG :: Directed acyclic graph - directed with no cycles; supports topological order.

# Graphs 2: DFS, components and grids
<!-- mins: 13 | tags: dsa, graphs, dfs, cycle-detection, components, grids -->

## Why DFS exists

BFS answers "how far". DFS answers "what is reachable, and what is the structure": connected components, cycles, topological order, paths, and anything where you explore one possibility fully before trying the next (backtracking is DFS over choices).

## Intuition: exploring a maze with a ball of string

Walk down a corridor as far as you can. At a dead end, follow the string back to the last junction with an unexplored corridor and take it. Chalk-mark every junction you visit so you never re-explore it. That is DFS: go deep, backtrack, and keep a visited set.

## Recursive DFS

```cpp
void dfs(int u, const vector<vector<int>>& adj, vector<bool>& visited) {
    visited[u] = true;
    for (int v : adj[u])
        if (!visited[v]) dfs(v, adj, visited);
}
```

O(V + E) time with an adjacency list, O(V) space (visited array plus recursion depth up to V).

## Iterative DFS

Replace the call stack with an explicit stack. Mark visited when popping, because a vertex may be pushed several times before it is processed.

```cpp
void dfsIter(int src, const vector<vector<int>>& adj, vector<bool>& visited) {
    stack<int> st;
    st.push(src);
    while (!st.empty()) {
        int u = st.top(); st.pop();
        if (visited[u]) continue;              // pushed twice; skip the stale copy
        visited[u] = true;
        for (int v : adj[u])
            if (!visited[v]) st.push(v);
    }
}
```

The visit order can differ from the recursive version (neighbours come off the stack in reverse), which rarely matters for reachability or counting. Use the iterative version when depth could reach 1e5 or more.

## Connected components

Loop over every vertex. Each time you find an unvisited one, it starts a new component; DFS marks the whole component.

```cpp
int countComponents(int n, const vector<vector<int>>& adj) {
    vector<bool> visited(n, false);
    int components = 0;
    for (int u = 0; u < n; u++) {
        if (visited[u]) continue;
        components++;
        dfs(u, adj, visited);
    }
    return components;
}
```

The outer loop matters: a single DFS from vertex 0 only sees 0's component.

## Visited states: white, gray, black

For cycle detection in directed graphs, a boolean visited is not enough. Use three states:

- **White (0):** not yet discovered.
- **Gray (1):** on the current recursion path (started, not finished).
- **Black (2):** fully finished; all descendants explored.

An edge to a gray vertex points back to an ancestor on the current path: a back edge, meaning a cycle. An edge to a black vertex is safe; that vertex was fully explored with no cycle through it.

```cpp
// Returns true if a cycle is reachable from u in a directed graph.
bool hasCycle(int u, const vector<vector<int>>& adj, vector<int>& color) {
    color[u] = 1;                                   // gray: on current path
    for (int v : adj[u]) {
        if (color[v] == 1) return true;             // back edge -> cycle
        if (color[v] == 0 && hasCycle(v, adj, color)) return true;
    }
    color[u] = 2;                                   // black: finished
    return false;
}
```

Trace on edges 0->1, 1->2, 2->0, and 0->3:

```text
visit 0      color [G W W W]
  visit 1    color [G G W W]
    visit 2  color [G G G W]
      edge 2->0: 0 is gray -> cycle found
```

Now edges 0->1, 0->2, 1->2 (no cycle, a diamond):

```text
visit 0       color [G W W]
  visit 1     color [G G W]
    visit 2   color [G G G] -> no edges -> black [G G B]
  1 done      color [G B B]
  edge 0->2: 2 is black -> safe (not a cycle)
0 done        color [B B B] -> no cycle
```

With only a boolean visited, the edge 0->2 would look like a cycle. That is why black exists.

**Undirected graphs** are simpler: a cycle exists if DFS meets a visited neighbour that is not the vertex it came from (pass `parent` down). Or use union-find.

## Grids as graphs

A grid is an implicit graph: each cell is a vertex, and edges connect each cell to its 4 (or 8) neighbours. No adjacency list needed; generate neighbours with direction arrays.

```cpp
// Number of islands: count connected components of '1' cells.
void sink(vector<vector<char>>& g, int r, int c) {
    if (r < 0 || r >= (int)g.size() || c < 0 || c >= (int)g[0].size()) return;
    if (g[r][c] != '1') return;                 // water or already visited
    g[r][c] = '0';                              // mark visited by overwriting
    sink(g, r + 1, c); sink(g, r - 1, c);
    sink(g, r, c + 1); sink(g, r, c - 1);
}

int numIslands(vector<vector<char>>& g) {
    int count = 0;
    for (int r = 0; r < (int)g.size(); r++)
        for (int c = 0; c < (int)g[0].size(); c++)
            if (g[r][c] == '1') { count++; sink(g, r, c); }
    return count;
}
```

```text
grid        scan (0,0)='1' -> count 1, sink   scan (1,2)='1' -> count 2, sink
1 1 0       0 0 0                              0 0 0
0 0 1       0 0 1                              0 0 0
0 1 1       0 1 1                              0 0 0
total islands = 2
```

O(R * C) time: each cell is sunk at most once and checked from at most 4 neighbours.

Overwriting the grid saves memory but mutates input. Ask first, or use a separate `visited` array. On a 1000 x 1000 all-land grid, recursion depth can reach 1e6 and overflow the stack: use BFS or an iterative stack for large grids.

## BFS or DFS?

| Need | Use |
|---|---|
| Shortest path, unweighted | BFS |
| Reachability, components, flood fill | either (DFS is shorter to write) |
| Cycle detection (directed) | DFS with 3 colours (or Kahn's algorithm) |
| Topological order | DFS postorder reversed, or Kahn's BFS |
| Explore all paths / choices | DFS (backtracking) |
| Very deep graphs | BFS or iterative DFS |

## Common pitfalls

- Forgetting the outer loop over all vertices, so disconnected parts are missed.
- Using a boolean visited for directed cycle detection.
- In undirected cycle detection, treating the parent edge as a cycle.
- Recursion depth overflow on big grids or path-like graphs.
- Bounds check after the array access instead of before.

### Interview angle

Expect grid problems (islands, flood fill, surrounded regions) and dependency problems (course schedule: directed cycle detection). State the graph model explicitly: "Cells are vertices, adjacent land cells share an edge, so islands are connected components."

### Practice
- [Flood Fill](https://leetcode.com/problems/flood-fill/) (Easy) - grid DFS
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - components on a grid
- [Max Area of Island](https://leetcode.com/problems/max-area-of-island/) (Medium) - DFS returns a size
- [Number of Provinces](https://leetcode.com/problems/number-of-provinces/) (Medium) - components from a matrix
- [Course Schedule](https://leetcode.com/problems/course-schedule/) (Medium) - directed cycle detection
- [Clone Graph](https://leetcode.com/problems/clone-graph/) (Medium) - DFS with a map old -> new

### Check yourself
- How do you count connected components? :: Loop over all vertices; for each unvisited one, increment the count and DFS/BFS to mark its whole component.
- What do white, gray and black mean in DFS? :: White = undiscovered, gray = on the current recursion path, black = fully finished.
- Which edge indicates a cycle in a directed graph? :: An edge to a gray vertex (a back edge to an ancestor on the current path).
- Why mark visited on pop in iterative DFS? :: A vertex can be pushed multiple times before it is processed; marking on pop and skipping visited entries keeps the DFS order correct.
- What is the risk of recursive DFS on a 1000 x 1000 grid? :: Recursion depth up to 1e6 can overflow the stack; use BFS or an explicit stack.

### Flashcards
- DFS complexity :: O(V + E) time with an adjacency list; O(V) space.
- Undirected cycle check with DFS :: A visited neighbour that is not the parent means a cycle.
- Edge to a black vertex in directed DFS :: Not a cycle; that vertex is fully explored.
- Grid as a graph :: Cells are vertices; edges to 4 or 8 neighbours generated with direction arrays.
- Grid traversal complexity :: O(R * C) time.
- Marking visited in grid DFS :: Overwrite the cell (mutates input) or use a separate visited array.
- Topological order via DFS :: Reverse of the order in which vertices finish (turn black).

# Tries (prefix trees)
<!-- mins: 10 | tags: dsa, trie, prefix, strings -->

## Why tries exist

A hash set answers "is this exact word present?" in O(L). It cannot efficiently answer "is any word starting with `app`?" or "list all words with this prefix" without scanning every word.

A trie stores strings by sharing common prefixes, so any prefix query costs O(length of prefix), independent of how many words are stored.

## Intuition: autocomplete

As you type "a", "ap", "app", your phone narrows the suggestions. Each typed letter moves one step down a tree where each edge is a letter. Every path from the root spells a prefix; nodes marked "end" complete a real word.

## Structure

Inserting "app", "apple", "bat":

```text
root
 |-- a
 |   `-- p
 |       `-- p  (end: "app")
 |           `-- l
 |               `-- e  (end: "apple")
 `-- b
     `-- a
         `-- t  (end: "bat")
```

"app" and "apple" share the nodes a, p, p. Each node holds up to 26 child links (lowercase letters) and an `isEnd` flag. The flag matters: "ap" is a valid path but not a stored word.

## Implementation

```cpp
struct TrieNode {
    TrieNode* child[26] = {};    // all nullptr
    bool isEnd = false;          // a word ends exactly here
};

class Trie {
    TrieNode* root = new TrieNode();

    // Follow s from the root; return the final node, or nullptr if the path breaks.
    TrieNode* walk(const string& s) const {
        TrieNode* cur = root;
        for (char ch : s) {
            cur = cur->child[ch - 'a'];
            if (!cur) return nullptr;
        }
        return cur;
    }
public:
    void insert(const string& w) {
        TrieNode* cur = root;
        for (char ch : w) {
            int c = ch - 'a';
            if (!cur->child[c]) cur->child[c] = new TrieNode();   // create missing link
            cur = cur->child[c];
        }
        cur->isEnd = true;
    }
    bool search(const string& w) const {
        TrieNode* n = walk(w);
        return n && n->isEnd;            // path exists AND a word ends here
    }
    bool startsWith(const string& p) const {
        return walk(p) != nullptr;       // path exists is enough
    }
};
```

## Worked trace

```text
insert "app": create a, p, p; mark last p end
insert "apple": reuse a, p, p; create l, e; mark e end
search "ap"      : walk a -> p, node exists, isEnd false   -> false
startsWith "ap"  : walk a -> p, node exists                -> true
search "app"     : walk a -> p -> p, isEnd true            -> true
search "apples"  : after e, child 's' missing -> nullptr    -> false
startsWith "c"   : root has no child 'c'                   -> false
```

## Complexity

Let L be the word length.

- insert, search, startsWith: O(L) time, regardless of how many words are stored.
- Space: O(total characters inserted x alphabet size) in the worst case with child arrays, since each node reserves 26 slots.

## Memory trade-offs

The child array is fast (direct indexing) but heavy. A node with 26 pointers is about 26 x 8 = 208 bytes on a 64-bit machine. One million nodes (100,000 words of 10 letters with little sharing) is about 200 MB.

| Children storage | Lookup | Memory | When |
|---|---|---|---|
| `TrieNode* child[26]` | O(1) | high, 26 slots per node | small alphabet, interview default |
| `unordered_map<char, TrieNode*>` | O(1) average | proportional to actual children, but per-entry overhead | large or unknown alphabet |
| `map<char, TrieNode*>` | O(log alphabet) | as above | need children in sorted order |
| Node pool: `vector<array<int,26>>` with int indices | O(1) | 4-byte indices, one allocation | performance-sensitive code |

The pointer version above never frees its nodes. Interviewers usually accept that; mention a destructor or `unique_ptr` if asked, or use a node pool.

## Useful extensions

- **Counts:** store `prefixCount` per node (incremented on insert) to answer "how many words start with p" in O(L).
- **Delete:** unmark `isEnd` (and decrement counts); optionally prune nodes with no children and no end flag.
- **Wildcard search:** for `.`, try all children recursively (Add and Search Word).
- **Word Search II:** build a trie of target words, then DFS the board while walking the trie, pruning as soon as the path leaves the trie.
- **Binary trie:** store numbers bit by bit (alphabet {0, 1}) to answer "maximum XOR with x" greedily.

## Trie vs hash set

| Question | Hash set | Trie |
|---|---|---|
| Exact word lookup | O(L) average | O(L) |
| Prefix exists / count words with prefix | O(total words) | O(prefix length) |
| Words in sorted order | sort separately | DFS in child order |
| Memory | lower | higher |

## Common pitfalls

- Forgetting `isEnd`, so prefixes are reported as words.
- Using `ch - 'a'` when input can contain uppercase letters or other characters.
- Recreating nodes that already exist on insert, losing earlier words.
- Underestimating memory when the alphabet or number of words is large.

### Interview angle

Signals: "prefix", "starts with", "autocomplete", "dictionary of words" combined with search on a board, or many queries against a fixed word list. Be ready to justify trie over hash set by the prefix queries, and to discuss memory.

### Practice
- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) (Medium)
- [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) (Medium) - wildcard DFS
- [Replace Words](https://leetcode.com/problems/replace-words/) (Medium) - shortest root prefix
- [Longest Word in Dictionary](https://leetcode.com/problems/longest-word-in-dictionary/) (Medium) - every prefix must be a word
- [Word Search II](https://leetcode.com/problems/word-search-ii/) (Hard) - trie + grid DFS

### Check yourself
- What is the difference between search and startsWith in a trie? :: Both walk the path; search additionally requires the final node's isEnd flag to be true.
- What is the time complexity of trie insert and search? :: O(L), where L is the word length, independent of the number of stored words.
- Why can tries be memory heavy? :: Each node reserves a slot per alphabet letter (26 pointers, about 208 bytes), even if most are null.
- When would you choose a trie over a hash set? :: When you need prefix queries, prefix counts, or sorted traversal of words.

### Flashcards
- Trie node contents :: Child links (array of 26 or a map) and an isEnd flag; optionally a prefix count.
- Trie operation cost :: O(L) for insert, search, startsWith.
- Trie with large alphabet :: Use unordered_map or map children instead of a fixed array.
- Binary trie use :: Maximum XOR queries, choosing the opposite bit greedily at each level.
- Word Search II idea :: Trie of the words plus DFS on the board, pruning when the path leaves the trie.
- Count words with a prefix :: Store prefixCount per node, incremented on each insert.

# Bit manipulation
<!-- mins: 11 | tags: dsa, bits, xor, bitmask, twos-complement -->

## Why bits matter

Every integer is already an array of bits, and the CPU operates on all 32 or 64 of them in one instruction. Bit tricks give O(1) answers to questions like "is this a power of two?", represent a subset of up to ~20 items in a single int, and solve puzzles like "find the element that appears once" in O(1) space.

## Intuition: a row of light switches

Think of an int as 32 light switches. Bit i is on or off. Bitwise operators flip, test, or combine whole rows of switches at once. A subset of {a, b, c} is just a row of 3 switches: 101 means {a, c}.

## Binary representation

```text
13 in binary (8 bits): 0000 1101
bit index:             7654 3210
13 = 8 + 4 + 1 = 2^3 + 2^2 + 2^0
```

## Two's complement (negative numbers)

Signed integers use two's complement: the top bit has weight -2^(w-1). To negate x: invert all bits and add 1, so `-x == ~x + 1`.

```text
 5 = 0000 0101
~5 = 1111 1010
+1 = 1111 1011 = -5   (-128 + 64 + 32 + 16 + 8 + 2 + 1 = -5)
-1 = 1111 1111
```

Why this design: ordinary binary addition works for negative numbers with no special cases. A 32-bit int ranges from -2^31 to 2^31 - 1, so `-INT_MIN` overflows.

## Operators

```text
a = 1100, b = 1010

a & b   AND: 1 where both are 1          1000
a | b   OR : 1 where either is 1         1110
a ^ b   XOR: 1 where they differ         0110
~a      NOT: flip every bit              ...0011
a << 1  shift left  (multiply by 2^k)    11000
a >> 2  shift right (divide by 2^k)      0011   (floor, for non-negative a)
```

## The essential tricks

```cpp
bool isSet   = (x >> i) & 1;        // check bit i
x |=  (1 << i);                     // set bit i
x &= ~(1 << i);                     // clear bit i
x ^=  (1 << i);                     // toggle bit i
int low = x & -x;                   // isolate lowest set bit: 12 (1100) -> 4 (0100)
x = x & (x - 1);                    // clear lowest set bit:   12 (1100) -> 8 (1000)
bool pow2 = x > 0 && (x & (x - 1)) == 0;   // power of two has exactly one set bit
int ones = __builtin_popcount(x);   // number of set bits (popcountll for 64-bit)
```

Why `x & (x - 1)` clears the lowest set bit: subtracting 1 flips the lowest 1 to 0 and all zeros below it to 1. ANDing with the original keeps everything above and wipes the rest.

```text
x     = 1011 000
x - 1 = 1010 111
AND   = 1010 000   (lowest 1 removed)
```

Counting bits by repeatedly clearing the lowest one (Kernighan) loops once per set bit:

```cpp
int countBits(unsigned int x) {
    int c = 0;
    while (x) { x &= x - 1; c++; }
    return c;
}
```

## XOR: the cancellation operator

Properties: `a ^ a = 0`, `a ^ 0 = a`, and XOR is commutative and associative. So XOR-ing a list cancels every value that appears an even number of times.

**Single Number:** every element appears twice except one. XOR everything.

```text
[4, 1, 2, 1, 2]
acc = 0
^4 -> 4
^1 -> 5   (100 ^ 001 = 101)
^2 -> 7   (101 ^ 010 = 111)
^1 -> 6   (111 ^ 001 = 110)
^2 -> 4   (110 ^ 010 = 100)  -> answer 4
```

**Missing Number** (0..n with one missing): XOR all indices 0..n and all values; pairs cancel, leaving the missing one.

## Subsets via bitmasks

For n items, each integer mask from 0 to 2^n - 1 encodes one subset: bit i set means item i is included. This enumerates all 2^n subsets without recursion.

```cpp
vector<vector<int>> subsets(const vector<int>& a) {
    int n = a.size();
    vector<vector<int>> out;
    for (int mask = 0; mask < (1 << n); mask++) {
        vector<int> cur;
        for (int i = 0; i < n; i++)
            if (mask & (1 << i)) cur.push_back(a[i]);
        out.push_back(cur);
    }
    return out;
}
```

```text
a = [x, y, z]
mask 000 -> {}        mask 100 -> {z}
mask 001 -> {x}       mask 101 -> {x, z}
mask 010 -> {y}       mask 110 -> {y, z}
mask 011 -> {x, y}    mask 111 -> {x, y, z}
```

O(2^n * n). This is why n <= 20 hints at bitmasks: 2^20 is about 1e6. Bitmasks also serve as compact "visited sets" in bitmask DP (for example, travelling salesman over 15-20 cities).

Bonus: `bits[i] = bits[i >> 1] + (i & 1)` counts set bits for every number up to n in O(n).

## Common pitfalls

- **Precedence:** `x & 1 == 0` parses as `x & (1 == 0)`. Always parenthesise: `(x & 1) == 0`.
- **Shift width:** `1 << 40` overflows a 32-bit int. Use `1LL << 40`. Shifting by the bit width or more is undefined.
- **Signed shifts:** left-shifting into the sign bit and right-shifting negative numbers have historically been implementation-defined or undefined. Use `unsigned` for bit-twiddling.
- `x & -x` on INT_MIN negates INT_MIN, which overflows; use unsigned.

### Interview angle

Bit questions are usually short: power of two, count bits, single number variants, reverse bits, subsets. Say why the trick works, not just the trick. Bitmask enumeration is also the standard answer to "generate all subsets iteratively".

### Practice
- [Single Number](https://leetcode.com/problems/single-number/) (Easy) - XOR cancellation
- [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/) (Easy) - Kernighan
- [Counting Bits](https://leetcode.com/problems/counting-bits/) (Easy) - bits[i >> 1] + (i & 1)
- [Missing Number](https://leetcode.com/problems/missing-number/) (Easy) - XOR indices and values
- [Reverse Bits](https://leetcode.com/problems/reverse-bits/) (Easy) - shifting
- [Subsets](https://leetcode.com/problems/subsets/) (Medium) - bitmask enumeration

### Check yourself
- How do you check, set, clear and toggle bit i? :: Check `(x >> i) & 1`; set `x |= 1 << i`; clear `x &= ~(1 << i)`; toggle `x ^= 1 << i`.
- What does `x & (x - 1)` do and why? :: Clears the lowest set bit; x - 1 flips that bit and all zeros below it, so the AND removes them.
- How do you negate a number in two's complement? :: Invert all bits and add 1.
- Why does XOR of all elements find the single non-duplicated number? :: a ^ a = 0 and a ^ 0 = a, and XOR is order-independent, so pairs cancel.
- How many subsets do n items have and how do masks enumerate them? :: 2^n; each mask 0..2^n - 1 includes item i iff bit i is set.

### Flashcards
- Power of two test :: x > 0 && (x & (x - 1)) == 0.
- Lowest set bit :: x & -x.
- Built-in popcount :: __builtin_popcount(x), __builtin_popcountll for 64-bit.
- 32-bit int range :: -2^31 to 2^31 - 1 (about -2.1e9 to 2.1e9).
- Precedence trap :: Comparison binds tighter than &, so write (x & 1) == 0.
- Shift beyond 31 bits :: Use 1LL << k for k >= 31.
- XOR identities :: a ^ a = 0, a ^ 0 = a, commutative and associative.

# Math for DSA
<!-- mins: 12 | tags: dsa, math, gcd, modular-arithmetic, sieve, combinatorics -->

## Why math shows up

A handful of number theory tools appear again and again: GCD for fractions and periodicity, modular arithmetic when answers are huge, fast exponentiation when exponents are huge, sieves for primes, and nCr for counting. Each is short to code once you understand why it works.

## GCD and LCM: Euclid's algorithm

Intuition: any number dividing both a and b also divides a - b, and hence a mod b. So gcd(a, b) = gcd(b, a mod b). The numbers shrink quickly until one is 0.

```cpp
long long gcd(long long a, long long b) {
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}
long long lcm(long long a, long long b) { return a / gcd(a, b) * b; }  // divide first
```

```text
gcd(48, 18)
(48, 18) -> 48 % 18 = 12 -> (18, 12)
(18, 12) -> 18 % 12 = 6  -> (12, 6)
(12, 6)  -> 12 % 6  = 0  -> (6, 0)  -> gcd = 6
lcm = 48 / 6 * 18 = 144
```

O(log(min(a, b))) steps. C++17 also provides `std::gcd` and `std::lcm` in `<numeric>`.

## Modular arithmetic and 1e9+7

When the true answer is astronomically large (counting paths, arrangements), problems ask for it modulo 1e9+7. This number is prime (so division via inverses works), and fits in a 32-bit int; the sum of two residues fits in int, and the product of two fits in a 64-bit `long long`.

Rules: you may take the modulus after every step.

```cpp
const long long MOD = 1'000'000'007;
long long add(long long a, long long b) { return (a + b) % MOD; }
long long sub(long long a, long long b) { return ((a - b) % MOD + MOD) % MOD; }  // keep non-negative
long long mul(long long a, long long b) { return a % MOD * (b % MOD) % MOD; }
```

Division is the exception: `(a / b) % m` is not `(a % m) / (b % m)`. Multiply by the modular inverse of b instead. For prime m, Fermat's little theorem gives `inverse(b) = b^(m-2) mod m`.

## Fast exponentiation

Computing x^n by multiplying n times is O(n): far too slow for n = 1e18. Insight: x^13 = x^8 * x^4 * x^1 because 13 = 1101 in binary. Square the base each step and multiply it into the result whenever the current bit of n is 1.

```cpp
long long power(long long base, long long exp, long long mod) {
    long long result = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1) result = result * base % mod;  // this bit contributes
        base = base * base % mod;                   // x, x^2, x^4, x^8, ...
        exp >>= 1;
    }
    return result;
}
```

```text
3^13 without mod, exp = 13 = 1101b
exp=13 (odd)  result = 3          base = 9      exp = 6
exp=6  (even) result = 3          base = 81     exp = 3
exp=3  (odd)  result = 243        base = 6561   exp = 1
exp=1  (odd)  result = 1594323    base = ...    exp = 0
3^13 = 1594323
```

O(log n) multiplications. For LeetCode's Pow(x, n) with doubles, handle negative n by computing (1/x)^(-n), storing n in a `long long` first because `-INT_MIN` overflows.

## Primes and the sieve of Eratosthenes

**Single test:** n is prime iff no number from 2 to sqrt(n) divides it. If n = a * b with a <= b, then a <= sqrt(n). O(sqrt n).

**All primes up to n:** start with everything marked prime. For each prime p, cross out its multiples starting at p * p (smaller multiples were already crossed by smaller primes).

```cpp
vector<bool> sieve(int n) {
    vector<bool> isPrime(n + 1, true);
    isPrime[0] = false;
    if (n >= 1) isPrime[1] = false;
    for (long long p = 2; p * p <= n; p++) {
        if (!isPrime[p]) continue;
        for (long long m = p * p; m <= n; m += p) isPrime[m] = false;
    }
    return isPrime;
}
```

```text
n = 20
p=2: cross 4 6 8 10 12 14 16 18 20
p=3: cross 9 15 (12, 18 already crossed)
p=4: not prime, skip
p=5: 25 > 20, loop ends
primes: 2 3 5 7 11 13 17 19
```

O(n log log n) time, which is nearly linear; O(n) space.

## Combinatorics: nCr

nCr = n! / (r! (n - r)!) counts ways to choose r items from n. Grid paths are a classic: moving right m-1 times and down n-1 times in some order gives C(m + n - 2, m - 1) paths.

Three ways to compute, by constraints:

- **Small n, no mod (answer fits in 64 bits):** multiplicative formula, keeping every intermediate exact.

```cpp
long long nCr(int n, int r) {
    r = min(r, n - r);
    long long res = 1;
    for (int i = 1; i <= r; i++) res = res * (n - r + i) / i;   // exact at every step
    return res;
}
```

- **Many queries, n up to ~1000:** Pascal's triangle, `C[n][r] = C[n-1][r-1] + C[n-1][r]`, O(n^2) precompute, works with or without mod.
- **Large n with a prime mod:** precompute factorials and inverse factorials mod p in O(n), then each nCr is O(1): `fact[n] * invFact[r] % p * invFact[n-r] % p`.

## Overflow handling

| Type | Max | Rough size |
|---|---|---|
| `int` | 2^31 - 1 | 2.1e9 |
| `long long` | 2^63 - 1 | 9.2e18 |

- `int a = 1e5, b = 1e5; long long c = a * b;` overflows: the multiplication happens in int before conversion. Write `1LL * a * b`.
- Sum of 1e5 values up to 1e9 is 1e14: use `long long` accumulators.
- Signed overflow is undefined behaviour in C++, not a wrap-around.
- `abs(INT_MIN)` and `-INT_MIN` overflow.
- In modular code, reduce before multiplying so both factors are below MOD.

## Common pitfalls

- Negative results from `%` in C++: `-7 % 3 == -1`. Add MOD and reduce again.
- Computing LCM as `a * b / gcd` and overflowing; divide first.
- Starting the sieve's inner loop at `2 * p` (correct but slower) or using `int` for `p * p` near the limit.
- Dividing under a modulus without an inverse.

### Interview angle

Math appears as a sub-step: "return the answer modulo 1e9+7" (reduce at every step), "count paths" (nCr or DP), "pow(x, n)" (binary exponentiation, negative and INT_MIN edge cases), "count primes" (sieve). Mention overflow proactively; interviewers notice.

### Practice
- [Find Greatest Common Divisor of Array](https://leetcode.com/problems/find-greatest-common-divisor-of-array/) (Easy) - Euclid
- [Pascal's Triangle](https://leetcode.com/problems/pascals-triangle/) (Easy) - nCr recurrence
- [Count Primes](https://leetcode.com/problems/count-primes/) (Medium) - sieve
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - fast exponentiation, INT_MIN edge case
- [Unique Paths](https://leetcode.com/problems/unique-paths/) (Medium) - nCr or DP
- [Super Pow](https://leetcode.com/problems/super-pow/) (Medium) - modular exponentiation

### Check yourself
- Why does gcd(a, b) = gcd(b, a mod b)? :: Any common divisor of a and b also divides a - kb = a mod b, and vice versa, so the set of common divisors is unchanged.
- Why is 1e9+7 used as a modulus? :: It is prime (inverses exist), fits in an int, and the product of two residues fits in a long long.
- How does fast exponentiation work? :: Write the exponent in binary; square the base each step and multiply it into the result when the current bit is 1; O(log n).
- Why does the sieve start crossing at p * p? :: Smaller multiples k * p with k < p were already crossed out by the smaller prime factor k.
- Why does `long long c = a * b` overflow for int a, b? :: The product is computed in int before conversion; cast first with 1LL * a * b.

### Flashcards
- LCM without overflow :: a / gcd(a, b) * b.
- Modular subtraction :: ((a - b) % MOD + MOD) % MOD.
- Modular inverse with prime p :: b^(p - 2) mod p by Fermat's little theorem.
- Sieve complexity :: O(n log log n) time, O(n) space.
- Primality by trial division :: Check divisors from 2 to sqrt(n); O(sqrt n).
- Pascal recurrence :: C(n, r) = C(n-1, r-1) + C(n-1, r).
- Grid paths from top-left to bottom-right in m x n :: C(m + n - 2, m - 1).
- C++ remainder of a negative number :: Negative (e.g. -7 % 3 == -1); add MOD to normalise.

# Algorithm paradigms: brute force, greedy, divide and conquer, DP
<!-- mins: 11 | tags: dsa, greedy, dynamic-programming, divide-and-conquer, brute-force -->

## Why paradigms matter

Data structures tell you how to store things. Paradigms tell you how to search for the answer. Recognising the paradigm early is often the hardest part of a problem; the code follows. This lesson gives a first intuition. The patterns file goes deep on each.

## Brute force: try everything

Enumerate every candidate (pairs, subsets, permutations, all substrings) and keep the best valid one. It is always your starting point in an interview, because it is obviously correct and gives a baseline complexity to beat.

Brute force is the real answer when n is tiny (n <= 10 for permutations, n <= 20 for subsets). Systematic brute force with pruning is called backtracking.

## Greedy: commit to the best-looking choice

At each step make the locally best choice and never reconsider it. Greedy is fast (often a sort plus one pass) but only correct when the problem has the greedy-choice property: some optimal solution starts with the greedy choice.

Analogy: making change in US coins (25, 10, 5, 1). Always take the largest coin that fits. For 63 cents: 25, 25, 10, 1, 1, 1. That is optimal for this coin system.

But change the coins to {1, 3, 4} and the amount to 6:

```text
greedy : take 4 -> remaining 2 -> take 1 -> take 1   = 3 coins (4+1+1)
optimal: 3 + 3                                       = 2 coins
```

Greedy committed to 4 and could never undo it. This is the core danger: greedy needs a proof (usually an exchange argument: "any optimal solution can be changed to include the greedy choice without getting worse"). In interviews, try to find a counter-example to your greedy idea before coding it.

Classic greedy wins: interval scheduling (pick the earliest-ending interval), assigning cookies (sort both, match smallest sufficient), jump game (track the furthest reachable index).

## Dynamic programming: remember subproblem answers

DP applies when:

1. **Optimal substructure:** the best answer is built from best answers to subproblems.
2. **Overlapping subproblems:** the same subproblems recur many times (the repeated subtrees in a recursion tree).

Instead of committing to one choice like greedy, DP tries all choices at each step, but each subproblem is solved once and cached.

Coin change done right, `dp[a]` = fewest coins to make amount a:

```cpp
int coinChange(const vector<int>& coins, int amount) {
    const int INF = INT_MAX / 2;
    vector<int> dp(amount + 1, INF);
    dp[0] = 0;                                    // zero coins make amount 0
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = min(dp[a], dp[a - c] + 1);   // try each last coin
    return dp[amount] >= INF ? -1 : dp[amount];
}
```

```text
coins {1, 3, 4}, amount 6
dp[0] = 0
dp[1] = dp[0]+1 = 1                       (1)
dp[2] = dp[1]+1 = 2                       (1+1)
dp[3] = min(dp[2]+1, dp[0]+1) = 1         (3)
dp[4] = min(dp[3]+1, dp[1]+1, dp[0]+1) = 1 (4)
dp[5] = min(dp[4]+1, dp[2]+1, dp[1]+1) = 2 (4+1)
dp[6] = min(dp[5]+1, dp[3]+1, dp[2]+1) = 2 (3+3)
```

O(amount * coins) time. Two styles: **memoisation** (top-down recursion plus a cache) and **tabulation** (bottom-up loops, as above). Same complexity; tabulation avoids recursion depth issues and often allows space optimisation.

## Divide and conquer: split, solve independently, combine

Split the problem into independent parts, solve each recursively, combine. Examples: merge sort, quick sort, binary search, quickselect, closest pair of points.

Difference from DP: in divide and conquer the subproblems do not overlap (the left and right halves of merge sort share nothing), so no caching is needed. If you find yourself solving the same subproblem twice, you have moved into DP territory.

## Recognising the paradigm

| Signal in the problem | Likely paradigm |
|---|---|
| n very small, "all combinations/permutations", "generate every" | brute force / backtracking |
| "maximum number of non-overlapping", "minimum number of X to cover", a natural sort order | greedy (after sorting), but look for counter-examples |
| "number of ways", "minimum/maximum cost", choices at each step that affect later steps | DP |
| "longest/shortest subsequence", "can you reach / partition into" | DP |
| problem halves cleanly, sorted data, "kth element" | divide and conquer / binary search |
| greedy has a counter-example | DP |

A practical workflow:

1. Write the brute force recursion (try every choice).
2. Draw its recursion tree. Repeated subproblems? Add memoisation: that is DP.
3. Is one choice provably always best? Then you do not need to try them all: that is greedy.
4. Do subproblems split independently? Divide and conquer.

## Common pitfalls

- Trusting a greedy idea because it works on the given examples. Always hunt for a counter-example.
- Calling something DP when subproblems do not overlap (no benefit from caching).
- Jumping to DP before writing the plain recursion; the recursion defines the state.
- Forgetting that DP state must capture everything the future depends on.

### Interview angle

When you propose greedy, the interviewer will often ask "why is that correct?" Give an exchange-argument sketch, or say "I am not sure, let me test {1, 3, 4} with amount 6..." For DP, state the state, transition, base case and answer location explicitly; that is how DP solutions are evaluated.

### Practice
- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) (Easy) - first DP
- [Assign Cookies](https://leetcode.com/problems/assign-cookies/) (Easy) - greedy after sorting
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (Medium) - DP (Kadane) and divide and conquer
- [Jump Game](https://leetcode.com/problems/jump-game/) (Medium) - greedy reach
- [House Robber](https://leetcode.com/problems/house-robber/) (Medium) - take/skip DP
- [Coin Change](https://leetcode.com/problems/coin-change/) (Medium) - where greedy fails

### Check yourself
- What two properties make a problem suitable for DP? :: Optimal substructure and overlapping subproblems.
- Give a coin system where greedy fails. :: Coins {1, 3, 4} for amount 6: greedy gives 4+1+1 (3 coins), optimal is 3+3 (2 coins).
- How does divide and conquer differ from DP? :: Divide and conquer subproblems are independent (no overlap), so nothing needs caching; DP caches overlapping subproblems.
- How do you justify a greedy algorithm? :: An exchange argument: show any optimal solution can be transformed to include the greedy choice without becoming worse.
- What is a practical path from brute force to DP? :: Write the plain recursion over choices, spot repeated subproblems in its tree, then memoise or tabulate.

### Flashcards
- Greedy :: Commit to the locally best choice and never revisit; needs the greedy-choice property.
- DP :: Try all choices but solve each subproblem once, caching results.
- Memoisation vs tabulation :: Top-down recursion with cache vs bottom-up loops; same complexity.
- Divide and conquer examples :: Merge sort, quick sort, binary search, quickselect.
- Backtracking :: Brute force via DFS over choices with undo and pruning.
- "Number of ways" signal :: Usually DP.
- Greedy interview habit :: Search for a counter-example before coding.

# Choosing the right data structure
<!-- mins: 10 | tags: dsa, data-structures, design, complexity -->

## Why this matters

Many optimisations are not clever algorithms at all; they are swapping a structure with an O(n) operation for one where the same operation is O(1) or O(log n). The skill is to name the operation you keep doing, then look up which structure makes it cheap.

## The method

1. List the operations the problem performs, and how often (inserts, lookups, deletes, min, order, range, prefix).
2. Find the bottleneck operation in the brute force.
3. Pick the structure that makes that operation cheap without making the others expensive.
4. If no single structure does everything, combine two (hash map + linked list, hash map + array, two heaps).

## Decision table

| Operation needed | Structure | Complexity |
|---|---|---|
| Access by index, append | `vector` | O(1), amortized O(1) |
| Membership / lookup by key | `unordered_set` / `unordered_map` | O(1) average |
| Count frequencies | `unordered_map<T,int>` or `int cnt[26]` | O(1) per update |
| Sorted order with inserts and deletes | `set` / `map` (red-black tree) | O(log n) |
| Nearest value, floor/ceiling, predecessor | `set::lower_bound` / `upper_bound` | O(log n) |
| Duplicates allowed, sorted | `multiset` | O(log n) |
| Repeated min or max with inserts | `priority_queue` (heap) | O(log n) push/pop, O(1) peek |
| Top k of a stream | min-heap of size k | O(n log k) |
| Running median | two heaps | O(log n) insert, O(1) median |
| Most recent unmatched item, undo, nesting | `stack` | O(1) |
| Process in arrival order, BFS | `queue` | O(1) |
| Push/pop both ends, sliding window max | `deque` (monotonic) | O(1) amortized |
| Range sum on a static array | prefix sum array | O(n) build, O(1) query |
| Range query with point updates | Fenwick tree / segment tree | O(log n) |
| Prefix queries on strings | trie | O(L) |
| Dynamic connectivity, grouping | union-find (DSU) | near O(1) amortized |
| O(1) delete of a known element, reordering | doubly linked list (`list`) | O(1) |
| Relationships, networks, dependencies | graph (adjacency list) | O(V + E) traversal |

## Worked example: insert, delete, getRandom in O(1)

Requirement: insert(x), remove(x), getRandom() all in average O(1).

- Hash set: insert/remove O(1), but no O(1) random element (no indexing).
- Vector: random index O(1), but removing an arbitrary value is O(n) (find plus shift).

Combine them: a vector holds the values (for random indexing), and a hash map stores each value's index in the vector (for O(1) find). To remove from the middle without shifting, swap the element with the last one and pop.

```cpp
class RandomizedSet {
    vector<int> vals;
    unordered_map<int, int> pos;     // value -> index in vals
public:
    bool insert(int x) {
        if (pos.count(x)) return false;
        pos[x] = vals.size();
        vals.push_back(x);
        return true;
    }
    bool remove(int x) {
        auto it = pos.find(x);
        if (it == pos.end()) return false;
        int i = it->second, last = vals.back();
        vals[i] = last;              // move last into the hole
        pos[last] = i;
        vals.pop_back();
        pos.erase(x);                // erase after updating last (x may equal last)
        return true;
    }
    int getRandom() { return vals[rand() % vals.size()]; }
};
```

```text
insert 5   vals [5]        pos {5:0}
insert 8   vals [5, 8]     pos {5:0, 8:1}
insert 2   vals [5, 8, 2]  pos {5:0, 8:1, 2:2}
remove 5   i=0, last=2 -> vals [2, 8, 2] -> pos[2]=0 -> pop -> vals [2, 8]
           erase 5         pos {2:0, 8:1}
getRandom  vals[rand() % 2]
```

## More combinations worth knowing

- **LRU cache:** hash map (key -> list node) + doubly linked list (recency order). get/put O(1): look up the node, move it to the front; evict from the back.
- **Time-based key-value store:** `unordered_map<string, vector<pair<int,string>>>` with timestamps appended in increasing order; binary search for the latest time <= t.
- **Leaderboard / order book:** `map` or `multiset` for sorted access plus a hash map for direct lookup.
- **Twitter-style feed:** per-user tweet lists + a heap to merge the k most recent across followees.

## Container cheat sheet (C++)

| Container | Underlying | Key costs |
|---|---|---|
| `vector` | dynamic array | index O(1), push_back amortized O(1), middle insert O(n) |
| `deque` | blocks of arrays | both ends O(1), index O(1) |
| `list` | doubly linked list | insert/erase at iterator O(1), no indexing |
| `set` / `map` | red-black tree | O(log n), ordered |
| `unordered_set` / `unordered_map` | hash table, chaining | O(1) average, unordered |
| `priority_queue` | binary heap on a vector | push/pop O(log n), top O(1) |
| `stack` / `queue` | adapters over deque | O(1) |

## Common pitfalls

- Reaching for `map` when you only need lookups (pay O(log n) for nothing), or `unordered_map` when you need order.
- Using a heap when you need to delete arbitrary elements (use a `set` or lazy deletion).
- Using `vector::erase` in a loop for frequent middle deletions.
- Forgetting that combining structures means keeping them in sync on every update.

### Interview angle

Design questions (LRU cache, RandomizedSet, time-based store) are pure data-structure selection. Walk through each operation, state the cost with each candidate structure, and explain why the combination meets every requirement. This narrative is exactly what is graded.

### Practice
- [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) (Medium) - array + hash map
- [LRU Cache](https://leetcode.com/problems/lru-cache/) (Medium) - hash map + doubly linked list
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/) (Medium) - map + binary search
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (Medium) - hash map + heap
- [Design Twitter](https://leetcode.com/problems/design-twitter/) (Medium) - lists + heap merge

### Check yourself
- What is the first step in choosing a data structure? :: List the operations performed and find the bottleneck operation in the brute force.
- How do you remove an arbitrary element from a vector in O(1)? :: Swap it with the last element (updating any index map) and pop_back.
- Which structures make up an LRU cache and why? :: A hash map for O(1) key lookup and a doubly linked list for O(1) recency reordering and eviction.
- Which structure for "closest value not exceeding x" with inserts? :: A std::set (balanced BST) with upper_bound/lower_bound, O(log n).
- When do you need a Fenwick or segment tree instead of a prefix sum? :: When the array is updated between range queries.

### Flashcards
- Repeated min/max with inserts :: Heap (priority_queue), O(log n) per operation.
- Ordered keys with floor/ceiling queries :: std::set / std::map, O(log n).
- Sliding window maximum :: Monotonic deque, O(1) amortized per step.
- Static range sums :: Prefix sum array, O(1) per query.
- Dynamic connectivity :: Union-find (DSU), near O(1) amortized.
- RandomizedSet design :: Vector of values + hash map value -> index; swap with last on remove.
- Arbitrary deletion from a heap :: Not supported directly; use a set or lazy deletion.

# DSA foundations rapid-fire
<!-- mins: 8 | tags: dsa, review, rapid-fire -->

## How to use this lesson

Cover the right column and answer aloud. Anything you hesitate on, revisit its lesson. Speed matters: in an interview these facts should come out instantly so your thinking goes into the problem.

## Complexity

| Question | Answer |
|---|---|
| Simple ops per second on a judge | about 1e8 |
| n <= 20 | O(2^n) |
| n <= 5000 | O(n^2) |
| n <= 1e5 | O(n log n) |
| n up to 1e18 | O(log n) or O(1) |
| log2(1e9) | about 30 |
| vector push_back | amortized O(1) (capacity doubling) |
| Recursive Fibonacci time / space | O(2^n) / O(n) |
| Recursion space rule | maximum depth x frame size |

## Core structures

| Question | Answer |
|---|---|
| Array access / middle insert | O(1) / O(n) |
| Hash map ops average / worst | O(1) / O(n) |
| std::map structure and ops | red-black tree, O(log n) |
| Heap push / pop / peek / build | O(log n) / O(log n) / O(1) / O(n) |
| Heap index of parent, children | (i-1)/2, 2i+1, 2i+2 |
| BST ops | O(h): O(log n) balanced, O(n) skewed |
| BST inorder | sorted |
| Trie ops | O(L) |
| Linked list insert after known node | O(1) |
| Stack vs queue | LIFO vs FIFO |

## Algorithms

| Question | Answer |
|---|---|
| Comparison sort lower bound | Omega(n log n) |
| Merge sort space, stable? | O(n), yes |
| Quick sort worst case and fix | O(n^2); random pivot |
| std::sort algorithm | introsort (quick + heap + insertion) |
| Stable sort in C++ | std::stable_sort |
| Binary search template | first true of a monotonic predicate, `lo < hi`, `hi = mid` / `lo = mid + 1` |
| lower_bound vs upper_bound | first >= x vs first > x |
| BFS gives | shortest paths in unweighted graphs, O(V + E) |
| Directed cycle detection | DFS edge to a gray vertex |
| Count components | outer loop + DFS/BFS from each unvisited vertex |

## Tricks

| Question | Answer |
|---|---|
| Clear lowest set bit | x & (x - 1) |
| Power of two | x > 0 && (x & (x - 1)) == 0 |
| Single number among pairs | XOR everything |
| Rotate matrix clockwise | transpose, reverse each row |
| Reverse linked list pointers | prev, cur, next |
| Middle of list / cycle | slow 1 step, fast 2 steps |
| Head may change | dummy node |
| Anagram signature | sorted string or 26 counts |
| gcd | gcd(b, a % b) until b = 0 |
| Fast power | square base, multiply on set bits, O(log n) |
| Sieve | cross multiples from p*p, O(n log log n) |
| int * int into long long | 1LL * a * b |

## Paradigms

| Signal | Paradigm |
|---|---|
| Generate all / n tiny | brute force, backtracking |
| Local best choice provably safe | greedy |
| Number of ways, min/max cost with overlapping choices | DP |
| Independent halves | divide and conquer |

## Common pitfalls recap

- `v.size() - 1` on an empty vector wraps around.
- `m[key]` inserts; use `count` or `find`.
- Comparator with `<=` is undefined behaviour.
- Marking BFS visited on pop instead of push.
- `priority_queue` is a max-heap by default.
- `(x & 1) == 0` needs parentheses.
- Recursion depth of 1e5+ can overflow the stack.

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - hashing
- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) (Easy) - stack
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) (Easy) - linked list
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - graph traversal
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - heap or quickselect
- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) (Medium) - trie

### Check yourself
- Name the right structure for repeated "give me the smallest" with inserts. :: A min-heap: priority_queue with greater<>, O(log n) per push/pop.
- What complexity does n <= 1e5 call for, and why? :: O(n log n) or better; O(n^2) is 1e10 operations, about 100 seconds.
- Which traversal gives sorted output on a BST? :: Inorder (left, root, right).
- How does BFS differ from DFS in what it guarantees? :: BFS visits in order of distance, giving shortest unweighted paths; DFS goes deep first and suits reachability, cycles and topological order.
- Why is std::sort worst case O(n log n)? :: Introsort falls back to heapsort when quicksort recursion gets too deep.

### Flashcards
- Hash map vs ordered map :: unordered_map O(1) average, no order; map O(log n), sorted, supports lower_bound.
- Heap build complexity :: O(n) with bottom-up heapify.
- Three DFS colours :: White (unseen), gray (on current path), black (finished).
- Dummy node purpose :: Gives the head a predecessor so head changes need no special case.
- Binary search loop invariant :: Answer always lies in [lo, hi]; pred(hi) is treated as true.
- Amortized vs average :: Amortized is a worst-case bound over a sequence; average depends on input distribution.
- First step when optimising brute force :: Identify the repeated work and choose a structure that does it faster.
- Space of BFS on a tree :: O(maximum width).

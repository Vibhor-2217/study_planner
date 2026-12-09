# How to study DSA so it sticks
<!-- mins: 9 | tags: dsa, study-method, interview-framework, communication -->

> [!TLDR]
> Own about 20 building blocks and 15-20 patterns instead of memorising 500 solutions. Struggle first, study the key insight, then re-solve from scratch after 1, 3 and 7 days. In interviews, run the same seven-step framework every time and think out loud.

> [!DEF] Problem-solving pattern
> A reusable solution shape that fits a whole family of problems, recognised by signals in the problem statement rather than by the specific problem.
> *Example:* "sorted array, find a pair with a given sum" signals the two-pointers pattern.

> [!DEF] Spaced repetition
> A study method that reviews the same material at growing time gaps (for example 1, 3 and 7 days later), recalling it from memory each time instead of re-reading it.

> [!DEF] Brute force
> The most direct solution to a problem: try every possible candidate answer and check each one, with no cleverness about which candidates to skip. Usually correct but slow, and the starting point for optimising.
> *Example:* for Two Sum, test every pair of indices \( (i, j) \).

## The problem

Most people "study" DSA by reading a solution, nodding, and moving on. A week later they cannot solve the same problem. Recognition feels like understanding, but interviews test recall and construction.

> [!KEY]
> The goal is not to remember 500 solutions. It is to own about 20 building blocks and 15-20 patterns so well that a new problem looks like a remix of things you already know.

## Intuition: you are training a pattern-matcher

> [!ANALOGY] The chess player
> A strong chess player does not calculate every move from scratch. They see a position and recognise "this is a fork pattern". That recognition comes from many deliberate repetitions, not from reading.

Your brain works the same way. Each problem you genuinely struggle with and then re-solve builds a link: "sorted array + find a pair" leads to "two pointers". You want these links to fire quickly under pressure.

```diagram
{"type":"cycle","title":"The learning loop for one problem","center":"own it by day 7","items":["Attempt 20-30 min",{"label":"Study the key insight","hl":true},"Write it yourself","Re-solve day 1, 3, 7","Log the failure cause"],
 "caption":"Struggle creates the question; the insight answers it; spaced re-solving is what makes it stick."}
```

## The method

**1. Learn building blocks before patterns.** You cannot use a heap-based pattern if you are unsure how a heap works. This file covers the blocks. The patterns file covers how to combine them.

**2. Pattern-first practice.** Do 5-8 problems of the same pattern in a row, then mix. Grouping builds the pattern; mixing trains you to recognise which pattern applies.

**3. Struggle 20-30 minutes, then study.** Real attempt first: write examples, try brute force, look for structure. If you are stuck after 20-30 minutes with no new ideas, read the solution. Struggling longer has sharply diminishing returns; not struggling at all means nothing sticks.

**4. Study the solution actively.** Do not just read it. Ask: what is the key insight? What signal in the problem should have pointed me to it? Then close the tab and write the code yourself.

**5. Re-solve from scratch after 1, 3 and 7 days.** This is spaced repetition. If you can produce the solution cold on day 7, you own it. If not, the clock resets.

```diagram
{"type":"timeline","title":"Spaced re-solves for one problem","lanes":["Problem"],"width":420,"unit":"days","max":8,"tick":1,"spans":[
 {"lane":"Problem","start":0,"end":1,"label":"learn"},{"lane":"Problem","start":1,"end":2,"label":"R1"},
 {"lane":"Problem","start":3,"end":4,"label":"R2"},{"lane":"Problem","start":7,"end":8,"label":"R3","hl":true}],
 "caption":"Each gap is longer than the last; a cold success on day 7 means you own it."}
```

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

> [!KEY] The optimisation move
> Name the repeated work in the brute force, then pick a structure that does it faster. That single habit solves a huge share of problems.

```diagram
{"type":"flow","title":"From brute force to optimal (Two Sum)","gap":[175,90],"nodes":[
 {"id":"b","label":"Brute force","sub":"all pairs, O(n^2)","col":0,"row":0},
 {"id":"r","label":"Repeated work","sub":"scan for target - x","col":1,"row":0},
 {"id":"s","label":"Hash map","sub":"value -> index, O(1)","col":2,"row":0,"hl":true},
 {"id":"o","label":"One pass","sub":"O(n) time, O(n) space","col":2,"row":1,"kind":"note"}],
 "edges":[{"from":"b","to":"r","label":"find"},{"from":"r","to":"s","label":"replace"},{"from":"s","to":"o"}],
 "caption":"The structure you pick is whatever makes the repeated work cheap."}
```

## How to communicate

Interviewers grade your process, not just the final code. Silence gives them nothing to grade.

- **Think out loud, but in structured sentences.** "The brute force is O(n^2) because for each element we scan the rest. The repeated work is the scan, so I want O(1) lookup."
- **Get buy-in before coding.** "I am going to use a hash map for O(n). Does that sound good?" This avoids coding the wrong thing for 15 minutes.
- **Name trade-offs.** "Sorting gives O(1) extra space but O(n log n) time and loses the original indices."
- **When stuck, say what you are trying.** "I am checking whether sorting helps... it loses indices, so let me think about hashing instead." Interviewers often hint when they can see your reasoning.
- **Test like an engineer.** Walk through your code line by line with real values, not "this should work".

> [!INTERVIEW]
> "The brute force is O(n^2) because for each element we scan the rest. The repeated work is that scan, so I want O(1) lookup with a hash map. Shall I go with that?" One sentence that shows complexity, bottleneck, fix and buy-in.

## Common pitfalls

> [!PITFALL] Recognition is not recall
> Reading a solution and nodding feels like learning, but you only find out on a cold re-solve. If you have not produced it from a blank page, you do not own it yet.

- Doing hundreds of problems once instead of fewer problems several times.
- Reading solutions after 2 minutes. You skip the struggle that builds memory.
- Jumping into code before agreeing on an approach.
- Never practising with a timer or out loud, then freezing in the real thing.
- Memorising code instead of the one-sentence insight behind it.

> [!DEEP] Why this method works (learning science)
> - **Retrieval practice (testing effect):** Roediger and Karpicke (2006) showed that practising recall beats re-reading for long-term retention, even though re-reading feels more productive. Re-solving cold is retrieval practice.
> - **Spacing effect:** first measured by Ebbinghaus (1885); reviews spread out over growing gaps beat the same amount of massed review. The 1-3-7 schedule is a light version of expanding intervals.
> - **Interleaving:** mixing problem types after a blocked phase (Rohrer and Taylor, 2007) trains discrimination: the skill of choosing which method applies. Blocked practice alone inflates in-session performance but transfers worse.
> - **Desirable difficulties** (Bjork, 1994): conditions that make practice feel harder (spacing, interleaving, generation before reading) usually improve retention. If studying feels effortless, it is probably not working.
> - **Generation effect:** attempting a problem before seeing the answer makes the later explanation stick better, even when the attempt fails. That is why the 20-30 minute struggle is not wasted time.

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - run the full 7-step framework out loud
- [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (Easy) - state brute force, then optimise
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) (Easy) - compare two approaches and their trade-offs
- [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) (Easy) - find the repeated work in brute force

> [!REMEMBER]
> - Struggle 20-30 minutes, extract the one-sentence insight, then re-solve cold after 1, 3 and 7 days.
> - Interview loop: clarify, examples, brute force, optimise, code, test, complexity.
> - Optimising = name the repeated work, then choose a structure that makes it cheap.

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

> [!TLDR]
> Complexity describes how work grows as input size n grows, ignoring constants. O is an upper bound, Omega a lower bound, Theta a tight bound. Read n from the constraints and you know which complexity is allowed before you design anything.

> [!DEF] Time complexity
> A description of how the number of basic steps an algorithm performs grows as the input size n grows, ignoring constant factors and machine speed.
> *Example:* scanning an array once takes time proportional to n, written O(n).

> [!DEF] Big-O notation
> A way to state an upper bound on a function's growth: f(n) = O(g(n)) means that, for all large enough n, f(n) is at most a constant times g(n).
> *Example:* \( 3n^2 + 5n = O(n^2) \).

> [!DEF] Big-Omega notation
> A way to state a lower bound on a function's growth: f(n) = Ω(g(n)) means that, for all large enough n, f(n) is at least a positive constant times g(n).

> [!DEF] Big-Theta notation
> A way to state a tight bound on a function's growth: f(n) = Θ(g(n)) means f(n) is both O(g(n)) and Ω(g(n)), so it grows exactly like g(n) up to constant factors.

## Why it exists

You need a way to compare algorithms that does not depend on the machine, the compiler, or the input you happened to test. Complexity analysis asks: as the input size n grows, how does the work grow?

In interviews, it also tells you which algorithm is even allowed before you write a line of code.

## Intuition

> [!ANALOGY] The phone book
> Imagine you have to find a name in a phone book of n pages.
> - Read every page: double the book, double the work. That is O(n).
> - Open the middle, discard half, repeat: double the book, one extra step. That is O(log n).
> - Compare every page with every other page: double the book, four times the work. That is O(n^2).

> [!KEY]
> Big-O ignores constants and small terms because, for large n, the growth shape dominates everything else.

```diagram
{"type":"plot","title":"Growth curves (same y range)","x":[1,20],"y":[0,400],"xlabel":"n","ylabel":"operations","series":[
 {"label":"n","fn":"x"},{"label":"n log2 n","fn":"x*log2(x)"},{"label":"n^2","fn":"x^2"},{"label":"2^n","fn":"2^x","style":"dashed"}],
 "marks":[{"at":[8.5,362],"label":"2^n leaves the chart at n ≈ 8.6"}],
 "caption":"By n = 20, n^2 is at 400 and 2^n is past a million; the shape matters far more than any constant."}
```

## Precise definitions

Let f(n) be the number of operations an algorithm performs.

$$
f(n) = O(g(n)) \iff \exists\, c > 0,\ n_0 \ \text{such that}\ f(n) \le c\, g(n) \ \text{for all}\ n \ge n_0
$$

Here \( g(n) \) is the comparison function (like \( n^2 \)), \( c \) is a constant multiplier you may choose, and \( n_0 \) is the point after which the inequality must always hold. Small inputs before \( n_0 \) do not matter.

- **Big-O (upper bound):** f(n) = O(g(n)) if there exist constants c > 0 and n0 such that f(n) <= c * g(n) for all n >= n0. "Grows no faster than g."
- **Big-Omega (lower bound):** f(n) = Omega(g(n)) if f(n) >= c * g(n) for some c > 0 and all n >= n0. "Grows at least as fast as g."
- **Big-Theta (tight bound):** both O(g) and Omega(g). "Grows exactly like g, up to constants."

> [!EXAMPLE]
> f(n) = 3n^2 + 5n + 20. For n >= 1, f(n) <= 3n^2 + 5n^2 + 20n^2 = 28n^2, so it is O(n^2) with c = 28, n0 = 1. Also f(n) >= 3n^2, so Omega(n^2). Hence Theta(n^2).

Technically 3n^2 is also O(n^3) (a loose upper bound). In interviews, "Big-O" colloquially means the tight bound. Always give the tightest one you can justify.

> [!PITFALL] Bounds are not cases
> Best, average and worst case describe which inputs you consider. O, Omega, Theta describe how tightly you bound the function for that case. "Quicksort worst case is Theta(n^2)" and "quicksort best case is Theta(n log n)" are both valid sentences. "Big-O means worst case" is a myth.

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

```diagram
{"type":"array","title":"Halving 8 candidates down to 1","rows":[{"label":"range","cells":[1,2,3,4,5,6,7,8]}],
 "window":{"row":0,"from":0,"to":7,"label":"8 left"},"note":"Start: 8 candidates.",
 "steps":[
  {"window":{"row":0,"from":0,"to":7,"label":"8 left"},"note":"Start: 8 candidates. Each step throws away half."},
  {"rows":[{"label":"range","cells":[1,2,3,4,5,6,7,8],"dim":[0,1,2,3]}],"window":{"row":0,"from":4,"to":7,"label":"4 left"},"note":"Step 1: 8 -> 4."},
  {"rows":[{"label":"range","cells":[1,2,3,4,5,6,7,8],"dim":[0,1,2,3,6,7]}],"window":{"row":0,"from":4,"to":5,"label":"2 left"},"note":"Step 2: 4 -> 2."},
  {"rows":[{"label":"range","cells":[1,2,3,4,5,6,7,8],"dim":[0,1,2,3,4,6,7],"ok":[5]}],"window":{"row":0,"from":5,"to":5,"label":"1 left"},"note":"Step 3: 2 -> 1. log2(8) = 3 steps; 16 items would need just one more."}]}
```

| n | log2(n) |
|---|---|
| 1,000 | ~10 |
| 1,000,000 | ~20 |
| 1e9 | ~30 |

> [!KEY]
> Any time the problem size is cut by a constant fraction each step (binary search, balanced tree height, repeated halving), expect log n. That is why log n algorithms feel almost free: a billion elements need about 30 steps.

## Amortized analysis: vector doubling

> [!DEF] Amortized analysis
> A way of measuring cost that averages the total cost of a worst-case sequence of operations over the number of operations, so rare expensive steps are paid for by many cheap ones. No randomness is involved.
> *Example:* vector push_back is amortized O(1) even though an occasional resize costs O(n).

`std::vector::push_back` is usually O(1), but when the buffer is full it allocates a bigger buffer (libstdc++ and libc++ double it; MSVC grows by 1.5x) and copies everything: O(n) for that one push. Is push_back O(n)?

Amortized analysis averages the cost over a sequence of operations. Step through pushes into a vector that starts with capacity 1 and doubles (grey cells are allocated but unused):

```diagram
{"type":"array","title":"push_back with capacity doubling","rows":[{"label":"buffer","cells":["a"]}],"note":"push a: capacity 1, no copies.",
 "steps":[
  {"rows":[{"label":"buffer","cells":["a"],"hl":[0]}],"note":"push a: capacity 1, 0 copies. Total copies so far: 0."},
  {"rows":[{"label":"buffer","cells":["a","b"],"ok":[0],"hl":[1]}],"note":"push b: full, so allocate 2 and copy 1 (green). Total copies: 1."},
  {"rows":[{"label":"buffer","cells":["a","b","c",""],"ok":[0,1],"hl":[2],"dim":[3]}],"note":"push c: full, allocate 4 and copy 2. Total copies: 3."},
  {"rows":[{"label":"buffer","cells":["a","b","c","d"],"hl":[3]}],"note":"push d: there is room, 0 copies. Cheap pushes bank time for the next resize."},
  {"rows":[{"label":"buffer","cells":["a","b","c","d","e","","",""],"ok":[0,1,2,3],"hl":[4],"dim":[5,6,7]}],"note":"push e: full, allocate 8 and copy 4. Total copies: 7."},
  {"rows":[{"label":"buffer","cells":["a","b","c","d","e","f","g","h"],"hl":[5,6,7]}],"note":"push f, g, h: room for all three, 0 copies. 8 pushes, 7 copies in total: fewer than 2 per push."}]}
```

| push # | size before | capacity | copies on this push |
|---|---|---|---|
| 1 | 0 | 1 | 0 |
| 2 | 1 | 1 -> 2 | 1 |
| 3 | 2 | 2 -> 4 | 2 |
| 4 | 3 | 4 | 0 |
| 5 | 4 | 4 -> 8 | 4 |
| 6-8 | 5..7 | 8 | 0 |
| 9 | 8 | 8 -> 16 | 8 |
| total | | | 1 + 2 + 4 + 8 = 15 < 2 * 9 |

Copies form a geometric series 1 + 2 + 4 + ... + n < 2n. So n pushes cost O(n) total, which is O(1) amortized per push.

> [!PITFALL] Amortized is not average-case
> Amortized is a guarantee over any sequence; no randomness is involved. Growing by a constant (+10 each time) instead of a factor would give O(n^2) total, which is why vectors multiply capacity.

> [!DEEP] The potential method (a cleaner amortized proof)
> Define a "potential" \( \Phi \) on the data structure, like money saved in a bank. The amortized cost of an operation is its actual cost plus the change in potential: \( \hat{c} = c + \Delta\Phi \). Summing over n operations, \( \sum c = \sum \hat{c} - \Phi_{\text{end}} + \Phi_{\text{start}} \), so if \( \Phi_{\text{end}} \ge 0 \) and \( \Phi_{\text{start}} \le 0 \), the real total is at most the amortized total.
>
> For a doubling vector choose \( \Phi = 2\cdot\text{size} - \text{capacity} \).
> - Push with room: actual cost 1, size grows by 1, so \( \Delta\Phi = 2 \) and \( \hat{c} = 3 \).
> - Push into a full buffer of size k: actual cost k + 1 (copy k, write 1). Before, \( \Phi = 2k - k = k \); after, \( \Phi = 2(k+1) - 2k = 2 \). So \( \hat{c} = (k+1) + (2-k) = 3 \).
>
> Every push costs exactly 3 amortized, so n pushes cost at most 3n: O(1) each. Intuition: each cheap push deposits 2 coins, one to pay for copying itself later and one to pay for copying an element from the older half.
>
> Shrinking: if you halve when the array is half empty, alternating push/pop at the boundary costs O(n) every time (thrashing). Halve only at one-quarter full instead. Growth factor 2 is simplest to analyse; 1.5 wastes less memory and lets freed blocks be reused by the allocator, which is why some libraries prefer it.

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

```diagram
{"type":"bars","title":"Operations at the limit of each row (budget ≈ 1e8)","log":true,"width":250,"items":[
 {"label":"n = 10, n!","value":3628800},
 {"label":"n = 20, 2^n · n","value":20971520},
 {"label":"n = 500, n^3","value":125000000},
 {"label":"n = 5000, n^2","value":25000000},
 {"label":"n = 1e6, n log n","value":20000000},
 {"label":"n = 1e5, n^2","value":10000000000,"hl":true,"note":"too slow"},
 {"label":"n = 1e18, log n","value":60}],
 "caption":"Every feasible row lands near 1e7-1e8 operations; the highlighted mismatch is 100x over budget."}
```

> [!KEY]
> Work backwards: n tells you the complexity, the complexity tells you the family of techniques. Plug the maximum n into your idea and compare with about 1e8 per second.

## Common pitfalls

> [!PITFALL] Hidden costs inside one line
> Forgetting hidden costs: string concatenation in a loop, `s.substr()` (O(length)), copying a vector into a function by value, `list.erase(find(...))`. "One loop" is O(n) only if the body is O(1).

- Calling `v.size()` is O(1), but `std::count` or `std::find` is O(n).
- Saying "O(n) because one loop" when the loop body itself is O(n).
- Mixing up n and m: a grid of R x C is O(R * C), not O(n^2) where n is ambiguous.
- Hash map operations are O(1) average, O(n) worst case. Say "average" when it matters.

### Interview angle

> [!INTERVIEW]
> Interviewers almost always ask "what is the time and space complexity?" Answer with the bound and a one-line justification: "O(n log n), dominated by the sort; the scan afterwards is O(n)." For amortized structures, say "amortized O(1)" explicitly.

### Practice
- [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (Easy) - compare O(n^2), O(n log n) and O(n) solutions
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (Medium) - O(n^3) to O(n^2) to O(n)
- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) (Easy) - O(sqrt n) versus O(log n)
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - O(n) versus O(log n)
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - time-space trade-off

> [!REMEMBER]
> - O = upper bound, Omega = lower bound, Theta = tight; cases (best/worst/average) are a separate question.
> - About 1e8 simple operations per second: n <= 1e5 needs O(n log n) or better, n <= 20 allows O(2^n).
> - Doubling a buffer makes push_back amortized O(1): total copies form a geometric series below 2n.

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

> [!TLDR]
> Space complexity measures how extra memory grows with n. Interviews usually mean auxiliary space: what you allocate beyond the input and output, including recursion stack frames. Recursion space is the maximum depth, not the number of calls.

> [!DEF] Space complexity
> A description of how the memory an algorithm needs grows as the input size n grows, stated with the same O, Ω and Θ notation as time.

> [!DEF] Auxiliary space
> The extra memory an algorithm uses beyond its input (and, by convention, its output): temporary arrays, hash maps and recursion stack frames.
> *Example:* reversing an array in place with two pointers uses O(1) auxiliary space.

> [!DEF] Stack frame
> The block of memory on the call stack that holds one active function call's parameters, local variables and return address. It is pushed when the function is called and popped when it returns.

> [!DEF] Call stack
> The region of memory (usually 1-8 MB per thread) that holds one stack frame for every function call that has started but not yet returned, newest on top.

## Why it exists

Time is not the only budget. A typical judge gives 256 MB. An interviewer may ask "can you do it in O(1) extra space?" And recursion can crash with a stack overflow even when the heap has plenty of room.

Space complexity measures how memory grows with input size, using the same O, Omega, Theta language as time.

## Intuition

> [!ANALOGY] Scratch paper at a desk
> The input is the stack of papers handed to you. Auxiliary space is the scratch paper you use. Total space is both together.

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

> [!PITFALL] Invisible memory
> - **The recursion stack.** Every active call holds a stack frame (parameters, locals, return address). Maximum depth d means O(d) space, even if each call allocates nothing.
> - **Copies.** Passing `vector<int> v` by value copies it at every call. Use `const vector<int>&`.
> - **Substrings.** `s.substr(i)` in each recursive call creates new strings.

## Recursion stack space: worked example

```cpp
// Sum of 1..n, recursively. Time O(n), space O(n) because of n stack frames.
long long sumTo(int n) {
    if (n == 0) return 0;          // base case
    return n + sumTo(n - 1);       // each call waits for the next one
}
```

Step through n = 3 and watch the call stack grow to its deepest point, then unwind (top of the picture = top of the stack):

```diagram
{"type":"stack","title":"Call stack for sumTo(3)","width":320,"layers":[{"label":"sumTo(3)","sub":"waiting","hl":true}],"note":"main calls sumTo(3).",
 "steps":[
  {"layers":[{"label":"sumTo(3)","sub":"n = 3, waiting","hl":true}],"note":"Call sumTo(3): one frame."},
  {"layers":[{"label":"sumTo(2)","sub":"n = 2, waiting","hl":true},{"label":"sumTo(3)","sub":"waits for sumTo(2)"}],"note":"sumTo(3) cannot finish until sumTo(2) returns, so its frame stays."},
  {"layers":[{"label":"sumTo(1)","sub":"n = 1, waiting","hl":true},{"label":"sumTo(2)","sub":"waits"},{"label":"sumTo(3)","sub":"waits"}],"note":"Three frames alive at once."},
  {"layers":[{"label":"sumTo(0)","sub":"base case: return 0","hl":true,"tag":"max"},{"label":"sumTo(1)","sub":"waits"},{"label":"sumTo(2)","sub":"waits"},{"label":"sumTo(3)","sub":"waits"}],"note":"Maximum depth 4 = n + 1 frames. This is the space cost."},
  {"layers":[{"label":"sumTo(1)","sub":"1 + 0 = 1","hl":true},{"label":"sumTo(2)","sub":"waits"},{"label":"sumTo(3)","sub":"waits"}],"note":"sumTo(0) returns 0 and its frame is popped."},
  {"layers":[{"label":"sumTo(2)","sub":"2 + 1 = 3","hl":true},{"label":"sumTo(3)","sub":"waits"}],"note":"sumTo(1) returns 1."},
  {"layers":[{"label":"sumTo(3)","sub":"3 + 3 = 6","hl":true}],"note":"sumTo(2) returns 3; sumTo(3) returns 6 and the stack is empty again."}]}
```

> [!KEY]
> The key quantity is maximum simultaneous depth, not total calls. Recursive Fibonacci `fib(n) = fib(n-1) + fib(n-2)` makes about 2^n calls, but at most n are on the stack at once, so it uses O(n) space and O(2^n) time.

## Rules for recursive space

- Space = O(max depth * space per frame) + any heap allocations.
- Balanced binary tree traversal: depth O(log n).
- Skewed tree (a linked list in disguise): depth O(n). Always say "O(h) where h is the height; O(n) worst case".
- Divide and conquer: merge sort has depth O(log n) but allocates O(n) temporary arrays, so O(n) total auxiliary.

## Stack overflow in practice

> [!DEF] Stack overflow
> A crash that happens when the call stack runs out of its fixed space, usually because recursion went too deep or a frame holds a very large local array.

The default thread stack is often 1 MB on Windows and 8 MB on Linux. A frame of ~50-100 bytes means somewhere around 1e4 to 1e5 levels before crashing, depending on platform and frame size.

> [!PITFALL]
> Recursion depth 1e5 (DFS on a path graph, or a skewed tree) can crash. Fixes: convert to iteration with an explicit stack (heap memory, which is large), or restructure to reduce depth.

```diagram
{"type":"stack","title":"Where a C++ program's memory lives","width":340,"layers":[
 {"label":"Stack","sub":"1-8 MB, call frames","hl":true,"tag":"high"},
 {"label":"(free space)","sub":"stack grows down"},
 {"label":"Heap","sub":"GBs, new / vector / map"},
 {"label":"Globals and statics","sub":"fixed size"},
 {"label":"Code","sub":"read-only","tag":"low"}],
 "caption":"Deep recursion exhausts the small stack long before the heap; an explicit std::stack lives on the heap."}
```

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

```diagram
{"type":"array","title":"Rolling two variables through Fibonacci","rows":[{"label":"fib","cells":[0,1,1,2,3,5,8]}],"note":"Only two cells are ever needed.",
 "steps":[
  {"rows":[{"label":"fib","cells":[0,1,"","","","",""],"hl":[0,1]}],"pointers":[{"at":0,"label":"prev"},{"at":1,"label":"cur"}],"note":"Start: prev = 0, cur = 1."},
  {"rows":[{"label":"fib","cells":[0,1,1,"","","",""],"dim":[0],"hl":[1,2]}],"pointers":[{"at":1,"label":"prev"},{"at":2,"label":"cur"}],"note":"i = 2: next = 0 + 1 = 1. The old prev is never read again."},
  {"rows":[{"label":"fib","cells":[0,1,1,2,"","",""],"dim":[0,1],"hl":[2,3]}],"pointers":[{"at":2,"label":"prev"},{"at":3,"label":"cur"}],"note":"i = 3: next = 1 + 1 = 2."},
  {"rows":[{"label":"fib","cells":[0,1,1,2,3,"",""],"dim":[0,1,2],"hl":[3,4]}],"pointers":[{"at":3,"label":"prev"},{"at":4,"label":"cur"}],"note":"i = 4: next = 1 + 2 = 3."},
  {"rows":[{"label":"fib","cells":[0,1,1,2,3,5,8],"dim":[0,1,2,3,4],"ok":[6],"hl":[5]}],"pointers":[{"at":5,"label":"prev"},{"at":6,"label":"cur"}],"note":"i = 6: fib(6) = 8. The window of two slides right; grey cells could have been thrown away, so O(1) space."}]}
```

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

> [!PITFALL] "Recursive, so O(1) space"
> Claiming O(1) space for a recursive solution is the most common space mistake. Recursion depth counts, even when each frame allocates nothing.

- Forgetting that `sort` is not free in space: `std::sort` uses O(log n) stack; merge sort uses O(n).
- Passing containers by value in recursion, silently turning O(n) space into O(n^2).
- Forgetting that a hash set of n strings costs the total length of the strings, not n.

> [!DEEP] Tail calls, frame sizes and what compilers really do
> - C++ compilers may turn a tail call into a jump (tail-call optimisation) at `-O2`, but the standard never guarantees it, and destructors of locals or a `try` block can prevent it. Never rely on TCO for correctness in C++.
> - Frame size depends on locals, saved registers and alignment; a frame holding a `std::array<int, 1000>` is about 4 KB, so even depth 2,000 overflows a 1 MB Windows stack.
> - You can raise the limit (`ulimit -s` on Linux, linker `/STACK` on MSVC, or run the work in a `std::thread` created with a bigger stack via platform APIs), but interviewers prefer the explicit-stack rewrite.
> - Heap allocations are not free either: each `new` carries allocator headers (often 8-16 bytes), which is why a `std::unordered_map<int,int>` costs several times more than 8 bytes per entry.

### Interview angle

> [!INTERVIEW]
> Common follow-up: "Can you reduce the space?" Look for (1) DP rows you can discard, (2) reusing the input array as storage when allowed, (3) replacing a hash map with a fixed-size array when keys are small (26 letters), (4) two pointers instead of a copy. Ask whether modifying the input is allowed.

### Practice
- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) (Easy) - reduce O(n) DP to O(1)
- [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) (Easy) - recursion vs memo vs two variables
- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) (Easy) - recursion space is O(h)
- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) (Medium) - O(1) extra space excluding output

> [!REMEMBER]
> - Space usually means auxiliary space: extra structures plus the recursion stack, excluding input and output.
> - Recursion space = maximum simultaneous depth, not total calls (fib: O(2^n) calls, O(n) space).
> - Depth around 1e5 can overflow the stack; switch to an explicit stack on the heap.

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

> [!TLDR]
> An array is one contiguous block of equal-sized slots, so any index is one multiplication away: O(1) access. Inserting or deleting in the middle shifts everything after it: O(n). Contiguity also makes arrays cache-friendly, which is why `std::vector` beats node-based containers in practice.

> [!DEF] Array
> A data structure that stores elements of one type in a single contiguous block of memory, one equal-sized slot per element, so element i is found by arithmetic on its index.
> *Example:* `int a[5]` reserves 5 adjacent 4-byte slots.

> [!DEF] Dynamic array
> An array that can grow: it keeps a heap buffer with spare capacity and, when the buffer fills, allocates a larger one (usually 1.5x or 2x) and moves the elements over. `std::vector` is C++'s dynamic array.

> [!DEF] Cache locality
> The speed benefit of accessing memory addresses that are close to ones accessed recently, because the CPU loads memory in 64-byte chunks (cache lines) into small, fast caches.
> *Example:* reading `a[0]` also brings `a[1]` to `a[15]` (ints) into cache.

> [!DEF] Row-major order
> A layout for a 2D array that stores each row's elements next to each other, one row after another; C and C++ use it, so iterating columns in the inner loop is the cache-friendly order.

## Why arrays matter

The array is the most important data structure. Most interview inputs are arrays or strings, and many other structures (heaps, hash tables, adjacency lists) are built on top of arrays.

> [!KEY]
> Its superpower: O(1) access to any index. Its weakness: inserting or deleting in the middle is O(n).

## Intuition: a row of numbered lockers

> [!ANALOGY] Numbered lockers
> An array is a row of identical lockers in one contiguous block. To open locker i, you do not walk past lockers 0..i-1. You compute its position directly: start + i * lockerWidth.

That arithmetic is why indexing is O(1). It is also why inserting in the middle is expensive: every locker after it must shift right by one.

```diagram
{"type":"array","title":"Insert 5 at index 1 (shifting)","rows":[{"label":"a","cells":[7,3,9,1,""],"dim":[4]}],"note":"Start: size 4, capacity 5.",
 "steps":[
  {"rows":[{"label":"a","cells":[7,3,9,1,""],"dim":[4]}],"pointers":[{"at":1,"label":"insert here"}],"note":"We want 5 at index 1, but slot 1 is taken."},
  {"rows":[{"label":"a","cells":[7,3,9,1,1],"hl":[4]}],"note":"Shift from the back: a[4] = a[3]."},
  {"rows":[{"label":"a","cells":[7,3,9,9,1],"hl":[3]}],"note":"a[3] = a[2]."},
  {"rows":[{"label":"a","cells":[7,3,3,9,1],"hl":[2]}],"note":"a[2] = a[1]. Three moves so far: one per element after the gap."},
  {"rows":[{"label":"a","cells":[7,5,3,9,1],"ok":[1]}],"note":"Write 5 into a[1]. Inserting at index i costs n - i moves: O(n) at the front."}]}
```

## Memory layout

```diagram
{"type":"array","title":"int a[5] = {7, 3, 9, 1, 4} in memory","rows":[{"label":"a","cells":[7,3,9,1,4],"marks":{"0":"1000","1":"1004","2":"1008","3":"1012","4":"1016"},"hl":[3]}],
 "caption":"Addresses go up by sizeof(int) = 4 bytes, so a[3] lives at 1000 + 4 * 3 = 1012 with no searching."}
```

$$
\text{address}(a[i]) = \text{base} + i \cdot \text{sizeof(element)}
$$

Here base is the address of a[0]. One multiply and one add, whatever i is: that is the O(1).

## Cache locality

CPUs do not fetch single bytes from RAM. They fetch a cache line, usually 64 bytes (16 ints). Reading a[0] brings a[1..15] into cache for free.

> [!KEY]
> Scanning an array sequentially is extremely fast in practice, often 10x faster than following pointers through a linked list with the same Big-O. This is why `vector` beats `list` for almost everything.

> [!DEEP] Cache effects in numbers
> - Rough latencies: L1 hit about 1 ns (4 cycles), L2 about 4 ns, L3 about 10-15 ns, main memory about 60-100 ns. A cache miss costs roughly as much as 100 simple additions.
> - Sequential scans are even better than "one miss per 64 bytes": the hardware prefetcher detects the stride and fetches lines before you ask, so a scan runs near memory bandwidth.
> - Pointer chasing (linked lists, `std::map`, `std::list`) defeats the prefetcher because the next address is unknown until the current node is loaded. Each hop can be a full miss.
> - Column-major traversal of a row-major `int` matrix with 1,000+ columns touches a new cache line on every access; transposing the loop order commonly gives a 3-10x speed-up with identical Big-O.
> - Structure of arrays (separate `vector<int> x, y`) versus array of structures (`vector<Point>`) matters when a loop touches only some fields: only the bytes you read should occupy the cache.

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

> [!PITFALL] Iterator invalidation
> Reallocation invalidates pointers, references and iterators into the vector. Never hold `&v[0]` across a `push_back`.

## Common operations and tricks

> [!DEF] Prefix sum
> An auxiliary array where entry i+1 holds the sum of the first i+1 input elements, so the sum of any range a[l..r] is one subtraction: pre[r+1] - pre[l].
> *Example:* a = [3, 1, 4] gives pre = [0, 3, 4, 8]; sum of a[1..2] = 8 - 3 = 5.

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

```diagram
{"type":"array","title":"moveZeroes on [0, 1, 0, 3, 12]","rows":[{"label":"a","cells":[0,1,0,3,12]}],"note":"write marks where the next non-zero goes.",
 "steps":[
  {"rows":[{"label":"a","cells":[0,1,0,3,12],"bad":[0]}],"pointers":[{"at":0,"label":"read, write"}],"note":"read = 0: a zero, skip. write stays at 0."},
  {"rows":[{"label":"a","cells":[1,0,0,3,12],"ok":[0]}],"pointers":[{"at":0,"label":"write"},{"at":1,"label":"read"}],"note":"read = 1: non-zero 1, swap into a[write = 0]; write becomes 1."},
  {"rows":[{"label":"a","cells":[1,0,0,3,12],"ok":[0],"bad":[2]}],"pointers":[{"at":1,"label":"write"},{"at":2,"label":"read"}],"note":"read = 2: zero, skip."},
  {"rows":[{"label":"a","cells":[1,3,0,0,12],"ok":[0,1]}],"pointers":[{"at":1,"label":"write"},{"at":3,"label":"read"}],"note":"read = 3: swap 3 into a[1]; write becomes 2."},
  {"rows":[{"label":"a","cells":[1,3,12,0,0],"ok":[0,1,2]}],"pointers":[{"at":2,"label":"write"},{"at":4,"label":"read"}],"note":"read = 4: swap 12 into a[2]. Everything left of write is final; zeros collected at the end."}]}
```

> [!KEY] Read pointer, write pointer
> Everything left of `write` is the finished answer; `read` scans ahead. The same skeleton solves remove-element, remove-duplicates and partition-style problems.

## 2D arrays

`vector<vector<int>> g(R, vector<int>(C, 0))` is a vector of rows. Each row is contiguous, but rows may be in different places in memory.

C++ is row-major: iterate rows in the outer loop and columns in the inner loop to stay cache friendly. Swapping the loops on a large matrix can be several times slower.

A flat alternative is `vector<int> g(R * C)` with cell (r, c) at index `r * C + c`. This is also handy for mapping a grid cell to a single integer ID (for union-find or visited arrays).

```diagram
{"type":"matrix","title":"Row-major IDs in a 3 x 4 grid: id = r * C + c","rows":["r=0","r=1","r=2"],"cols":["c=0","c=1","c=2","c=3"],
 "values":[[0,1,2,3],[4,5,6,7],[8,9,10,11]],"hl":[[1,2]],
 "caption":"(1, 2) maps to 1 * 4 + 2 = 6; back again with r = 6 / 4 = 1, c = 6 % 4 = 2. Rows are stored one after another."}
```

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

Step through a 3x3 matrix; highlighted cells are output by the current side:

```diagram
{"type":"matrix","title":"Spiral order on a 3 x 3 matrix","values":[[1,2,3],[4,5,6],[7,8,9]],"note":"top=0 bottom=2 left=0 right=2",
 "steps":[
  {"hl":[],"note":"Boundaries: top=0, bottom=2, left=0, right=2."},
  {"hl":[[0,0],[0,1],[0,2]],"note":"Top row left to right: 1 2 3. Then top = 1."},
  {"hl":[[1,2],[2,2]],"note":"Right column top to bottom: 6 9. Then right = 1."},
  {"hl":[[2,1],[2,0]],"note":"top <= bottom, so bottom row right to left: 8 7. Then bottom = 1."},
  {"hl":[[1,0]],"note":"left <= right, so left column bottom to top: 4. Then left = 1."},
  {"hl":[[1,1]],"note":"Next loop: top row is just 5; top = 2. Right column is empty (top > bottom); right = 0."},
  {"hl":[[0,0],[0,1],[0,2],[1,2],[2,2],[2,1],[2,0],[1,0],[1,1]],"note":"Both guards now fail and the loop ends. Output: 1 2 3 6 9 8 7 4 5."}]}
```

> [!PITFALL]
> The two `if` checks prevent double-counting when only one row or column remains. Without them, the 1 x 3 matrix [[1, 2, 3]] outputs 1 2 3 2 1: the bottom-row pass walks back over the row that was already taken.

## Rotate a square matrix 90 degrees clockwise in place

> [!KEY]
> Clockwise rotation = transpose, then reverse each row.

```diagram
{"type":"matrix","title":"Rotate 90° clockwise = transpose, then reverse rows","items":[
 {"label":"original","values":[[1,2,3],[4,5,6],[7,8,9]],"hl":[[0,0],[0,1],[0,2]]},
 {"label":"transpose","values":[[1,4,7],[2,5,8],[3,6,9]],"hl":[[0,0],[1,0],[2,0]]},
 {"label":"reverse rows","values":[[7,4,1],[8,5,2],[9,6,3]],"hl":[[0,2],[1,2],[2,2]]}],"ops":["→","→"],
 "caption":"Follow the top row 1 2 3: transpose turns it into the first column, reversing rows moves it to the last column."}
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

> [!PITFALL] Unsigned size()
> `v.size() - 1` underflows to a huge number when v is empty, because `size()` returns an unsigned `size_t`. Cast to int first: `(int)v.size() - 1`.

- Off-by-one on boundaries: `i < n` vs `i <= n`. Decide whether bounds are inclusive and stay consistent.
- Mixing up `grid[r][c]` with `grid[x][y]`. Rows are y-like, columns are x-like. Name them r and c.
- Transposing with `j` starting at 0 swaps every pair twice, undoing the transpose.

### Practice
- [Move Zeroes](https://leetcode.com/problems/move-zeroes/) (Easy) - write-pointer compaction
- [Rotate Array](https://leetcode.com/problems/rotate-array/) (Medium) - reversal trick
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) (Medium) - boundary shrinking
- [Rotate Image](https://leetcode.com/problems/rotate-image/) (Medium) - transpose + reverse
- [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/) (Medium) - use first row/column as markers
- [Transpose Matrix](https://leetcode.com/problems/transpose-matrix/) (Easy) - non-square transpose

> [!REMEMBER]
> - Index = base + i * size: O(1) access; middle insert/erase shifts n - i elements.
> - Contiguous memory = cache lines + prefetching; iterate row-major (rows outer, columns inner).
> - Matrix tricks: direction arrays, four shrinking boundaries for spiral, transpose + reverse rows for clockwise rotation.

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

> [!TLDR]
> A string is an array of characters with extra traps: hidden copies, encoding, and a tiny alphabet that lets a 26-slot array replace a hash map. Palindromes are two pointers from the ends; anagrams are solved by mapping each word to a canonical signature.

> [!DEF] String
> A sequence of characters stored like an array, where each character is a small integer code (for example ASCII, where 'a' is 97). In C++, `std::string` is a mutable dynamic array of bytes.

> [!DEF] Palindrome
> A sequence that reads the same forwards and backwards.
> *Example:* "racecar", or "A man, a plan, a canal: Panama" after removing non-letters and ignoring case.

> [!DEF] Anagram
> A word or string formed by rearranging all the characters of another, so both contain exactly the same characters with the same counts.
> *Example:* "listen" and "silent".

> [!DEF] Canonical form
> One standard representative chosen for every group of items that count as equivalent, so two items are equivalent exactly when their canonical forms are equal.
> *Example:* sorting letters maps "eat", "tea" and "ate" all to "aet".

## Why strings deserve their own lesson

A string is an array of characters, so everything from arrays applies. But strings add traps: hidden copying, character encoding, and the fact that the alphabet is often tiny (26 letters), which unlocks fixed-size counting tricks.

## Immutability: other languages vs C++

> [!DEF] Immutable string
> A string whose characters can never be changed after creation; any "modification" builds a brand-new string. Strings in Java, Python, JavaScript and C# are immutable; `std::string` is not.

In Java, Python, JavaScript and C#, strings are immutable. `s = s + c` creates a brand-new string and copies all existing characters. Doing that in a loop of n steps copies 1 + 2 + ... + n characters: O(n^2).

> [!ANALOGY]
> Appending to an immutable string is like rewriting a whole letter by hand every time you add a word. A builder is a notebook you keep writing into, and you photocopy it once at the end.

The fix in those languages is a builder: `StringBuilder` in Java, a list plus `"".join(parts)` in Python. A builder is just a dynamic array of characters with amortized O(1) append, converted to a string once at the end.

In C++, `std::string` is mutable and is itself that builder:

```cpp
string s;
for (int i = 0; i < n; i++) s += 'a';       // amortized O(1) per append: O(n) total
for (int i = 0; i < n; i++) s.push_back('a'); // same

string t;
for (int i = 0; i < n; i++) t = t + 'a';    // builds a temporary copy each time: O(n^2)
```

> [!PITFALL] Hidden O(length) operations in C++
> `s.substr(i, len)`, `s + t`, `s == t`, passing `string` by value, `s.find(t)` (worst case O(n * m)). Each looks like one step but touches every character.

## Character counting arrays

When the alphabet is small, replace a hash map with an array indexed by character. It is faster, simpler, and O(1) space (26 is a constant).

```cpp
int cnt[26] = {0};
for (char c : s) cnt[c - 'a']++;     // 'a' -> 0, 'b' -> 1, ...
```

For any ASCII character use `int cnt[128]` and index by `(unsigned char)c`. Use `vector<int> cnt(26)` if you need to compare or copy counts.

Anagram check with one count array (only the slots for a, e, t are shown): add for s = "tea", subtract for t = "eat".

```diagram
{"type":"array","title":"Anagram check: +1 for \"tea\", -1 for \"eat\"","rows":[{"label":"cnt","cells":[0,0,0],"marks":{"0":"a","1":"e","2":"t"},"indices":false}],"note":"All counts start at 0.",
 "steps":[
  {"rows":[{"label":"cnt","cells":[0,0,0],"marks":{"0":"a","1":"e","2":"t"},"indices":false}],"note":"All counts start at 0."},
  {"rows":[{"label":"cnt","cells":[1,1,1],"marks":{"0":"a","1":"e","2":"t"},"indices":false,"hl":[0,1,2]}],"note":"After s = \"tea\": t, e, a each +1."},
  {"rows":[{"label":"cnt","cells":[1,0,1],"marks":{"0":"a","1":"e","2":"t"},"indices":false,"hl":[1]}],"note":"t[0] = 'e': cnt[e]--."},
  {"rows":[{"label":"cnt","cells":[0,0,1],"marks":{"0":"a","1":"e","2":"t"},"indices":false,"hl":[0]}],"note":"t[1] = 'a': cnt[a]--."},
  {"rows":[{"label":"cnt","cells":[0,0,0],"marks":{"0":"a","1":"e","2":"t"},"indices":false,"ok":[0,1,2]}],"note":"t[2] = 't': cnt[t]--. Every slot is 0, so they are anagrams. O(n) time, O(26) = O(1) space."}]}
```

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

Step through `"ab,Ba"`:

```diagram
{"type":"array","title":"isPalindrome(\"ab,Ba\")","rows":[{"label":"s","cells":["a","b",",","B","a"]}],"note":"Compare the outermost pair first.",
 "steps":[
  {"rows":[{"label":"s","cells":["a","b",",","B","a"],"hl":[0,4]}],"pointers":[{"at":0,"label":"l"},{"at":4,"label":"r"}],"note":"l = 0 'a', r = 4 'a': equal, move both inwards."},
  {"rows":[{"label":"s","cells":["a","b",",","B","a"],"ok":[0,4],"hl":[1,3]}],"pointers":[{"at":1,"label":"l"},{"at":3,"label":"r"}],"note":"'b' vs 'B': tolower makes both 'b', equal. Move inwards."},
  {"rows":[{"label":"s","cells":["a","b",",","B","a"],"ok":[0,1,3,4],"dim":[2]}],"pointers":[{"at":2,"label":"l, r"}],"note":"l = r = 2: l < r is false, stop. The middle character (here ',') never needs checking. Return true."}]}
```

> [!KEY]
> Two pointers from the ends turn "reads the same both ways" into n/2 comparisons with O(1) space. Skipping characters is just moving one pointer without comparing.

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

```diagram
{"type":"array","title":"Group anagrams: words land in the bucket of their sorted key","rows":[{"label":"aet","cells":["eat"]}],"note":"eat -> key aet.",
 "steps":[
  {"rows":[{"label":"aet","cells":["eat"],"hl":[0],"indices":false}],"note":"eat sorts to aet: new group."},
  {"rows":[{"label":"aet","cells":["eat","tea"],"hl":[1],"indices":false}],"note":"tea also sorts to aet: same group."},
  {"rows":[{"label":"aet","cells":["eat","tea"],"indices":false},{"label":"ant","cells":["tan"],"hl":[0],"indices":false}],"note":"tan sorts to ant: new group."},
  {"rows":[{"label":"aet","cells":["eat","tea","ate"],"hl":[2],"indices":false},{"label":"ant","cells":["tan"],"indices":false}],"note":"ate -> aet."},
  {"rows":[{"label":"aet","cells":["eat","tea","ate"],"indices":false},{"label":"ant","cells":["tan","nat"],"hl":[1],"indices":false}],"note":"nat -> ant."},
  {"rows":[{"label":"aet","cells":["eat","tea","ate"],"ok":[0,1,2],"indices":false},{"label":"ant","cells":["tan","nat"],"ok":[0,1],"indices":false},{"label":"abt","cells":["bat"],"ok":[0],"indices":false}],"note":"bat -> abt. Three groups; total cost O(n k log k) for n words of length k."}]}
```

Checking whether two strings are anagrams is simpler: increment counts for s, decrement for t, and verify every count is zero.

> [!KEY] Canonical form
> Whenever you must group "equivalent" things, find a canonical form (sorted, normalised, counted) and hash it. Anagrams, rotations, shapes of islands and equivalent fractions all fall to this idea.

## Useful C++ string tools

- `s.size()`, `s[i]`, `s.back()`, `s.pop_back()`: O(1).
- `reverse(s.begin(), s.end())`, `sort(...)`: in place.
- `to_string(x)`, `stoi(s)`, `stoll(s)`: conversions (stoi throws on overflow).
- `c - '0'` converts a digit character to its value; `'0' + d` goes back.
- `isalpha`, `isdigit`, `isalnum`, `tolower`, `toupper` from `<cctype>`: cast to `unsigned char` first.
- `stringstream ss(line); while (ss >> word)` splits on whitespace.
- `string_view` (C++17) gives a non-owning view, avoiding copies when slicing.

## Common pitfalls

> [!PITFALL] Out-of-range counting
> `cnt[c - 'a']` when the string can contain uppercase letters, digits or spaces indexes outside 0..25: undefined behaviour, often a silent wrong answer. Ask for the character set first.

- Using `s = s + c` in a loop (O(n^2)).
- Comparing `'5'` with `5`. Characters are codes; `'5'` is 53 in ASCII.
- Forgetting that `substr(pos, len)` takes a length, not an end index.
- Assuming one character is one byte. UTF-8 characters can be multiple bytes; interviews usually say ASCII, but it is worth asking.

> [!DEEP] What std::string really does
> - **Small string optimisation (SSO):** libstdc++ stores up to 15 chars and libc++ up to 22 chars inside the string object itself, with no heap allocation. Short strings are cheap to create; long ones allocate.
> - **No copy-on-write:** since C++11, `std::string` may not share buffers between copies, so every copy of a long string really copies.
> - **`s.find(t)`** in common libraries is a simple scan with worst case O(n * m). For guaranteed O(n + m) use KMP or the Z-function; for many patterns, Aho-Corasick; for fast average-case comparison of substrings, a rolling (Rabin-Karp) hash.
> - **`std::string_view`** is a pointer plus length. It makes slicing O(1) but does not own the data: returning a view of a local string is a dangling reference.
> - **Encoding:** `std::string` is bytes. `s.size()` counts bytes, not user-visible characters; "é" can be 2 bytes in UTF-8, and some emoji are 4 bytes or several code points.

### Interview angle

> [!INTERVIEW]
> Clarify the character set immediately: "lowercase English letters only?" That one answer decides whether you can use a 26-array. Expect follow-ups like "what if the input is Unicode?" (switch to a hash map) or "what if the strings are huge and streamed?" (counts still work in O(1) space).

### Practice
- [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) (Easy) - two pointers with skipping
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) (Easy) - 26-count array
- [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) (Easy) - count then scan
- [Ransom Note](https://leetcode.com/problems/ransom-note/) (Easy) - counting
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/) (Medium) - canonical signature
- [Reverse Words in a String](https://leetcode.com/problems/reverse-words-in-a-string/) (Medium) - parsing and building

> [!REMEMBER]
> - Build strings with `+=` / `push_back` (amortized O(1)); `s = s + c` in a loop is O(n^2).
> - Small alphabet = fixed count array (`cnt[c - 'a']`), O(1) space.
> - Palindrome = two pointers from the ends; anagram groups = canonical signature as a hash key.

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

> [!TLDR]
> A hash table turns any key into an array index with a hash function, giving O(1) average insert, find and erase. Collisions are handled by chaining (a list per bucket) or open addressing (probe other slots). Keep the load factor low by rehashing, and remember the worst case is O(n).

> [!DEF] Hash table
> A data structure that stores key-value pairs in an array of slots called buckets and uses a hash function to compute which bucket a key belongs in, giving O(1) average insert, lookup and delete. `std::unordered_map` is C++'s hash table.

> [!DEF] Hash function
> A function that turns a key of any type into a fixed-size integer, quickly and deterministically, so equal keys always get equal values and different keys tend to spread out evenly.
> *Example:* \( h(k) = k \bmod 5 \) maps 12 to 2.

> [!DEF] Hash collision
> The situation where two different keys are assigned the same bucket. Collisions are unavoidable, so every hash table needs a rule for storing both keys.

> [!DEF] Load factor
> The average number of entries per bucket in a hash table: number of entries divided by number of buckets. Higher values mean more collisions; past a threshold the table grows and reinserts everything (rehashing).

## Why hash tables exist

Arrays give O(1) access by integer index. But we often want O(1) access by an arbitrary key: a string, a large number, a pair. A hash table turns any key into an array index, giving average O(1) insert, lookup and delete.

> [!KEY]
> It is the single most useful tool for turning O(n^2) brute force into O(n): "have I seen X before?" becomes one lookup.

## Intuition: a coat check

> [!ANALOGY] The coat check
> You hand over your coat and get ticket 47. Later you show 47 and get the coat instantly, without searching every hook. A hash function is the attendant who converts "your coat" into "hook 47".
>
> Sometimes two coats map to the same hook. The coat check then needs a rule for sharing hooks. That rule is collision handling.

## Mechanism

```diagram
{"type":"flow","title":"From key to bucket","gap":[175,90],"nodes":[
 {"id":"k","label":"key","sub":"\"apple\"","col":0,"row":0},
 {"id":"h","label":"hash(key)","sub":"large integer","col":1,"row":0},
 {"id":"b","label":"% bucketCount","sub":"index 0..m-1","col":2,"row":0,"hl":true},
 {"id":"s","label":"bucket","sub":"scan for equal key","col":2,"row":1,"kind":"store"}],
 "edges":[{"from":"k","to":"h"},{"from":"h","to":"b"},{"from":"b","to":"s"}],
 "caption":"Hashing picks the bucket; equality comparison inside the bucket finds the exact key."}
```

1. **Hash function:** converts a key to a large integer. Good hash functions spread keys uniformly and are fast. Equal keys must give equal hashes.
2. **Bucket index:** `index = hash(key) % bucketCount`.
3. **Collision handling:** different keys can land in the same bucket.
4. **Load factor:** `alpha = size / bucketCount`. As it grows, collisions grow.
5. **Rehash:** when alpha exceeds a threshold (1.0 by default for `std::unordered_map`), allocate more buckets (roughly double) and reinsert every element. This costs O(n) but happens rarely, so insert stays amortized O(1).

## Collision strategies

> [!DEF] Separate chaining
> A collision strategy where each bucket holds a small list of all entries that hashed to it; lookup goes to the bucket and scans its list.

**Separate chaining:** each bucket holds a list of entries. Lookup hashes to a bucket, then scans its short list. `std::unordered_map` uses chaining.

> [!DEF] Open addressing
> A collision strategy where every entry lives directly in the table's array; if a key's slot is taken, it tries other slots in a fixed order (probing) until it finds a free one.

**Open addressing:** all entries live in the array itself. On collision, probe other slots: linear probing (next slot), quadratic probing, or double hashing. Deletion needs tombstones so later probes do not stop early. It is cache friendly but degrades badly as alpha approaches 1.

## Worked example

Insert keys 12, 7, 22, 3 into 5 buckets with `h(k) = k % 5`. So 12 % 5 = 2, 7 % 5 = 2, 22 % 5 = 2, 3 % 5 = 3: three keys collide in bucket 2.

```diagram
{"type":"array","title":"Separate chaining, h(k) = k % 5","rows":[{"label":"0","cells":["-"],"dim":[0],"indices":false},{"label":"1","cells":["-"],"dim":[0],"indices":false},{"label":"2","cells":["-"],"dim":[0],"indices":false},{"label":"3","cells":["-"],"dim":[0],"indices":false},{"label":"4","cells":["-"],"dim":[0],"indices":false}],"note":"Five empty buckets.",
 "steps":[
  {"note":"Five empty buckets; each will hold a chain (list) of entries."},
  {"rows":[{"label":"0","cells":["-"],"dim":[0],"indices":false},{"label":"1","cells":["-"],"dim":[0],"indices":false},{"label":"2","cells":[12],"hl":[0],"indices":false},{"label":"3","cells":["-"],"dim":[0],"indices":false},{"label":"4","cells":["-"],"dim":[0],"indices":false}],"note":"12 % 5 = 2: chain in bucket 2 is [12]."},
  {"rows":[{"label":"0","cells":["-"],"dim":[0],"indices":false},{"label":"1","cells":["-"],"dim":[0],"indices":false},{"label":"2","cells":[12,7],"bad":[1],"indices":false},{"label":"3","cells":["-"],"dim":[0],"indices":false},{"label":"4","cells":["-"],"dim":[0],"indices":false}],"note":"7 % 5 = 2: collision, append to the chain."},
  {"rows":[{"label":"0","cells":["-"],"dim":[0],"indices":false},{"label":"1","cells":["-"],"dim":[0],"indices":false},{"label":"2","cells":[12,7,22],"bad":[2],"indices":false},{"label":"3","cells":["-"],"dim":[0],"indices":false},{"label":"4","cells":["-"],"dim":[0],"indices":false}],"note":"22 % 5 = 2: chain grows to 3. Finding 22 now scans 3 entries."},
  {"rows":[{"label":"0","cells":["-"],"dim":[0],"indices":false},{"label":"1","cells":["-"],"dim":[0],"indices":false},{"label":"2","cells":[12,7,22],"indices":false},{"label":"3","cells":[3],"ok":[0],"indices":false},{"label":"4","cells":["-"],"dim":[0],"indices":false}],"note":"3 % 5 = 3: its own bucket, found in one step. Chains stay short only if keys spread out."}]}
```

```diagram
{"type":"array","title":"Linear probing, h(k) = k % 5","rows":[{"label":"slots","cells":["","","","",""]}],"note":"One key per slot.",
 "steps":[
  {"rows":[{"label":"slots","cells":["","","12","",""],"ok":[2]}],"pointers":[{"at":2,"label":"h=2"}],"note":"insert 12: slot 2 free."},
  {"rows":[{"label":"slots","cells":["","","12","7",""],"bad":[2],"ok":[3]}],"pointers":[{"at":2,"label":"h=2"}],"note":"insert 7: slot 2 taken, probe 3: free."},
  {"rows":[{"label":"slots","cells":["","","12","7","22"],"bad":[2,3],"ok":[4]}],"pointers":[{"at":2,"label":"h=2"}],"note":"insert 22: slots 2 and 3 taken, probe 4: free."},
  {"rows":[{"label":"slots","cells":["3","","12","7","22"],"bad":[3,4],"ok":[0]}],"pointers":[{"at":3,"label":"h=3"}],"note":"insert 3: hashes to 3 but 3 and 4 are taken, wrap to 0. Three probes for a key that never collided on its hash: clustering."}]}
```

> [!PITFALL] Clustering
> One crowded region (slots 2-4) made key 3 probe three times despite hashing to its own bucket. In linear probing, filled runs grow and swallow unrelated keys.

## Complexity

| Operation | Average | Worst case |
|---|---|---|
| insert / find / erase | O(1) | O(n) when many keys collide |
| iterate all | O(n + buckets) | same |

The worst case is real: crafted inputs can force collisions (anti-hash tests on competitive judges). Mitigations: random seeds, better hash functions, or switching to `std::map` for guaranteed O(log n).

> [!DEEP] Open addressing, probe counts and modern tables
> With load factor \( \alpha \) and a uniform hash, Knuth's analysis of linear probing gives expected probes of about \( \tfrac{1}{2}\left(1 + \tfrac{1}{1-\alpha}\right) \) for a successful search and \( \tfrac{1}{2}\left(1 + \tfrac{1}{(1-\alpha)^2}\right) \) for an unsuccessful one. At \( \alpha = 0.5 \) that is 1.5 and 2.5 probes; at \( \alpha = 0.9 \) it is 5.5 and 50.5. That cliff is why open-addressing tables cap the load factor around 0.5-0.875.
>
> - **Quadratic probing** (\( h + 1, h + 4, h + 9, \ldots \)) breaks up primary clusters; **double hashing** (\( h_1 + i \cdot h_2 \)) also breaks secondary clusters, since keys with the same home slot follow different paths.
> - **Deletion** cannot simply empty a slot: a later search would stop there and miss keys that probed past it. Mark a tombstone, and rebuild when tombstones pile up. Linear probing also allows backward-shift deletion with no tombstones.
> - **Robin Hood hashing** lets an inserting key steal a slot from a key that is closer to its home, equalising probe lengths.
> - **Swiss tables** (Google's `absl::flat_hash_map`, 2017) store 7 bits of each hash in a metadata array and compare 16 slots at once with SIMD. Open-addressing tables like this are often 2-3x faster than `std::unordered_map`, whose node-per-entry chaining costs a cache miss per lookup; the standard's API (stable references, bucket interface) effectively forces chaining.
> - **Anti-hash defence:** `std::hash<int>` is the identity on common implementations, so adversarial keys like multiples of the bucket count all collide. A seeded mixer such as splitmix64 with a random seed fixes this.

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

```diagram
{"type":"compare","title":"unordered_map or map?","cols":[
 {"title":"unordered_map","points":["O(1) average, O(n) worst","No order","Needs std::hash for the key"],"verdict":"Pure lookups, counting","hl":true},
 {"title":"map","points":["O(log n) guaranteed","Sorted iteration, lower_bound","Needs operator< only"],"verdict":"Order, nearest key, ranges"}]}
```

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
// Option 1: encode into one 64-bit key (works when values fit in 32 bits).
// Cast through unsigned so negative r or c never hits a signed-shift problem.
unsigned long long key = ((unsigned long long)(unsigned int)r << 32) | (unsigned int)c;

// Option 2: custom hash functor
struct PairHash {
    size_t operator()(const pair<int,int>& p) const {
        unsigned long long k = ((unsigned long long)(unsigned int)p.first << 32) | (unsigned int)p.second;
        return hash<unsigned long long>()(k);
    }
};
unordered_map<pair<int,int>, int, PairHash> m;
```

Or simply use `map<pair<int,int>, int>` and accept O(log n).

## Common pitfalls

> [!PITFALL] operator[] inserts
> `if (m[key] > 0)` silently inserts key with value 0 when it is missing. Use `count` or `find` for checks.

- Modifying a map while iterating over it with a range-for loop.
- Assuming iteration order of `unordered_map` is meaningful. It is not.
- Forgetting the hash table's memory overhead: each node holds the key, value, a pointer and often the cached hash.
- Not calling `reserve(n)` when the final size is known: it avoids repeated rehashes.

### Interview angle

> [!INTERVIEW]
> "Can you do better than O(n^2)?" is very often answered by a hash map. Say "O(1) average" rather than just "O(1)". A good follow-up answer: "If worst case matters or I need ordering, I would switch to `std::map` at O(log n)."

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - complement lookup
- [Happy Number](https://leetcode.com/problems/happy-number/) (Easy) - seen set for cycle detection
- [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) (Easy) - two-way mapping
- [Design HashMap](https://leetcode.com/problems/design-hashmap/) (Easy) - implement chaining yourself
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) (Medium) - set + sequence starts
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) (Medium) - prefix-sum counts

> [!REMEMBER]
> - Key -> hash -> % buckets -> scan bucket: O(1) average, O(n) worst when keys collide.
> - Chaining keeps a list per bucket (std::unordered_map); open addressing probes inside the array and needs tombstones.
> - Use `count`/`find` for membership; `operator[]` inserts. Switch to `std::map` for order or guaranteed O(log n).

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
- Hashing a pair in C++ :: Encode as ((unsigned long long)(unsigned)a << 32) | (unsigned)b, write a custom hash, or use std::map.
- Longest consecutive sequence trick :: Only start counting at x when x - 1 is absent, giving O(n) total.

# Recursion: how to think recursively
<!-- mins: 10 | tags: dsa, recursion, call-stack, recursion-tree -->

> [!TLDR]
> Write recursion by stating a contract, a base case, and a combination step that trusts smaller calls (the leap of faith); correctness is induction, not tracing. Time = nodes in the recursion tree times work per node; space = maximum depth. Repeated identical subtrees signal memoisation.

> [!DEF] Recursion
> A technique where a function solves a problem by calling itself on smaller instances of the same problem and combining their answers, stopping at instances small enough to answer directly.
> *Example:* the sum of a list is its first element plus the sum of the rest.

> [!DEF] Base case
> An input to a recursive function small or simple enough to answer directly, without another recursive call. Every chain of calls must reach one, or the recursion never stops.
> *Example:* `height(nullptr)` returns 0.

> [!DEF] Recursive leap of faith
> The habit of assuming a recursive call already returns the correct answer for its smaller input, and only checking the base case and the step that combines those answers. It is the informal version of proof by induction.

> [!DEF] Recursion tree
> A drawing of every call a recursive function makes: each call is a node and its children are the calls it makes. Number of nodes times work per node gives time; the tree's depth gives stack space.

## Why recursion matters

Trees, graphs, divide and conquer, backtracking and dynamic programming are all naturally recursive. If recursion feels like magic, half of DSA will feel like magic. The fix is a disciplined way of thinking that does not require tracing every call in your head.

## Intuition: delegating to a clone

> [!ANALOGY] Counting a queue you cannot see
> You must count the people in a queue, but you can only see the person in front of you. You ask that person: "How many people are in front of you, including you?" They ask the next person the same question. The person at the front answers "1". Each answer flows back, plus one.

Each person does a tiny amount of work and trusts the answer from the smaller problem. That trust is the "recursive leap of faith".

## The three-step recipe

1. **Contract:** state exactly what the function returns for given arguments. "`height(node)` returns the number of nodes on the longest path from node down to a leaf; 0 for null."
2. **Base case:** the smallest input you can answer directly, without recursion. Every path must eventually reach one.
3. **Recursive case:** assume the function already works for smaller inputs (leap of faith). Combine those answers to solve the current input.

> [!KEY] Check, do not trace
> Do not trace the recursion to check it. Check that (a) the base case is correct, (b) each call makes progress towards a base case, and (c) the combination step is correct given correct sub-answers. That is a proof by induction.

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

```diagram
{"type":"stack","title":"Call stack for power(2, 3)","width":320,"layers":[{"label":"power(2,3)","sub":"waiting"}],"note":"Top of the picture = top of the stack.",
 "steps":[
  {"layers":[{"label":"power(2,3)","sub":"needs power(2,2)","hl":true}],"note":"power(2,3) starts and immediately calls power(2,2). It is paused, not finished."},
  {"layers":[{"label":"power(2,2)","sub":"needs power(2,1)","hl":true},{"label":"power(2,3)","sub":"paused"}],"note":"A new frame is pushed on top."},
  {"layers":[{"label":"power(2,1)","sub":"needs power(2,0)","hl":true},{"label":"power(2,2)","sub":"paused"},{"label":"power(2,3)","sub":"paused"}],"note":"Three frames waiting."},
  {"layers":[{"label":"power(2,0)","sub":"base case: 1","hl":true,"tag":"top"},{"label":"power(2,1)","sub":"paused"},{"label":"power(2,2)","sub":"paused"},{"label":"power(2,3)","sub":"paused"}],"note":"Base case reached at depth 4. Nothing new is pushed; answers now flow back."},
  {"layers":[{"label":"power(2,1)","sub":"2 * 1 = 2","hl":true},{"label":"power(2,2)","sub":"paused"},{"label":"power(2,3)","sub":"paused"}],"note":"power(2,0) is popped; power(2,1) resumes and multiplies."},
  {"layers":[{"label":"power(2,2)","sub":"2 * 2 = 4","hl":true},{"label":"power(2,3)","sub":"paused"}],"note":"Last called, first finished."},
  {"layers":[{"label":"power(2,3)","sub":"2 * 4 = 8","hl":true}],"note":"The original call finishes with 8 and the stack is empty."}]}
```

## The recursion tree

When a function calls itself more than once, draw the calls as a tree. It shows the time complexity (count nodes, times work per node) and reveals repeated work.

Step through `fib(4)` with `fib(n) = fib(n-1) + fib(n-2)`, in the order the calls really happen (green = returned):

```diagram
{"type":"tree","title":"Recursion tree of fib(4)","root":{"id":"a","label":"fib(4)","children":[
  {"id":"b","label":"fib(3)","children":[
    {"id":"d","label":"fib(2)","children":[{"id":"h","label":"fib(1)"},{"id":"i","label":"fib(0)"}]},
    {"id":"e","label":"fib(1)"}]},
  {"id":"c","label":"fib(2)","children":[{"id":"f","label":"fib(1)"},{"id":"g","label":"fib(0)"}]}]},
 "steps":[
  {"hl":["a"],"note":"Call fib(4). It needs fib(3) first."},
  {"hl":["a","b"],"note":"fib(3) needs fib(2) first."},
  {"hl":["a","b","d"],"note":"fib(2) needs fib(1) and fib(0)."},
  {"hl":["a","b","d","h"],"ok":["h"],"labels":{"h":"1"},"note":"fib(1) is a base case: returns 1. Deepest point: 4 frames on the stack."},
  {"hl":["a","b","d","i"],"ok":["h","i"],"labels":{"h":"1","i":"0"},"note":"fib(0) returns 0."},
  {"hl":["a","b"],"ok":["h","i","d"],"labels":{"h":"1","i":"0","d":"1"},"note":"fib(2) returns 1 + 0 = 1."},
  {"hl":["a","b","e"],"ok":["h","i","d","e","b"],"labels":{"h":"1","i":"0","d":"1","e":"1","b":"2"},"note":"fib(1) returns 1, so fib(3) returns 1 + 1 = 2."},
  {"hl":["a","c","f","g"],"ok":["h","i","d","e","b","f","g","c"],"labels":{"h":"1","i":"0","d":"1","e":"1","b":"2","f":"1","g":"0","c":"1"},"note":"fib(2) is computed again from scratch: the same subtree as before. This is the repeated work memoisation removes."},
  {"ok":["a","b","c","d","e","f","g","h","i"],"labels":{"a":"3","h":"1","i":"0","d":"1","e":"1","b":"2","f":"1","g":"0","c":"1"},"note":"fib(4) = 2 + 1 = 3. 9 calls, depth 4: O(2^n) time, O(n) stack space."}]}
```

> [!DEF] Memoisation
> An optimisation that stores the result of each function call in a table keyed by its arguments, so a repeated call returns the saved answer instead of recomputing it. It turns naive recursive Fibonacci from O(2^n) into O(n).

> [!KEY] Read the tree
> Repeated identical subtrees are the signal for memoisation (dynamic programming). Branching with no repeats (like generating all subsets) is the signal for backtracking.

Quick complexity rules from the tree:

- One recursive call, shrinking by 1, O(1) work: O(n). (Factorial, list sum.)
- One call, halving: O(log n). (Binary search, fast power.)
- Two calls, halving, O(n) merge work: O(n log n). (Merge sort.)
- Two calls, shrinking by 1: O(2^n). (Naive Fibonacci, subsets.)

> [!DEEP] The master theorem for divide-and-conquer recurrences
> Many recursive algorithms split a problem of size n into a subproblems of size n/b and do f(n) extra work to split and combine:
>
> $$
> T(n) = a\,T\!\left(\frac{n}{b}\right) + f(n)
> $$
>
> Here \( a \ge 1 \) is the number of recursive calls, \( b > 1 \) is the shrink factor, and \( f(n) \) is the non-recursive work. Compare \( f(n) \) with \( n^{\log_b a} \), the total work done at the leaves of the recursion tree:
> - **Leaves dominate:** if \( f(n) = O(n^{c}) \) with \( c < \log_b a \), then \( T(n) = \Theta(n^{\log_b a}) \).
> - **Balanced:** if \( f(n) = \Theta(n^{\log_b a} \log^k n) \) with \( k \ge 0 \), then \( T(n) = \Theta(n^{\log_b a} \log^{k+1} n) \). Every level does the same work, times log n levels.
> - **Root dominates:** if \( f(n) = \Omega(n^{c}) \) with \( c > \log_b a \) and \( a f(n/b) \le k f(n) \) for some \( k < 1 \), then \( T(n) = \Theta(f(n)) \).
>
> Examples: binary search \( a=1, b=2, f=1 \): \( \log_2 1 = 0 \), balanced, \( \Theta(\log n) \). Merge sort \( a=2, b=2, f=n \): balanced, \( \Theta(n \log n) \). Karatsuba multiplication \( a=3, b=2, f=n \): leaves dominate, \( \Theta(n^{\log_2 3}) \approx \Theta(n^{1.585}) \). Tree traversal \( a=2, b=2, f=1 \): \( \Theta(n) \).
>
> It does not cover "subtract and conquer" recurrences like \( T(n) = 2T(n-1) + 1 \) (that is \( \Theta(2^n) \); draw the tree) or uneven splits like quicksort's; for those use the recursion tree or the Akra-Bazzi method.

## Tail recursion

> [!DEF] Tail call
> A function call that is the very last action of the calling function, so its return value is passed straight back with no further work. A recursive function whose recursive calls are all tail calls is tail recursive.
> *Example:* `return factAcc(n - 1, acc * n);` is a tail call; `return n * fact(n - 1);` is not.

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

> [!DEF] Tail-call optimisation (TCO)
> A compiler transformation that reuses the current stack frame for a tail call instead of pushing a new one, so tail recursion runs in O(1) stack space like a loop.

> [!PITFALL] Tail-call optimisation is not guaranteed in C++
> A compiler may reuse the frame for a tail call (tail-call optimisation), turning recursion into a loop. C++ compilers often do this at -O2, but the standard does not guarantee it, so do not rely on it for deep recursion.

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

> [!PITFALL] The silent missing return
> Writing `f(n - 1);` instead of `return f(n - 1);` compiles (often with only a warning) and returns garbage. Turn on `-Wall`; it flags "control reaches end of non-void function".

- Missing or wrong base case: infinite recursion and a stack overflow.
- Not making progress: calling `f(n)` from `f(n)`, or `f(n/2)` when n can be 0 or negative in a way that never terminates.
- Passing large containers by value at every level.
- Tracing deep recursion in your head instead of trusting the contract.

### Interview angle

> [!INTERVIEW]
> Interviewers want to hear the contract stated aloud: "This returns the height of the subtree rooted at node." For complexity, describe the recursion tree: "Each call branches twice and depth is n, so O(2^n); with memo it becomes O(n)." Be ready to give an iterative version if they ask about stack depth.

### Practice
- [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) (Easy) - draw the recursion tree
- [Power of Two](https://leetcode.com/problems/power-of-two/) (Easy) - simple recursive halving
- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) (Easy) - recursive leap of faith
- [Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/) (Medium) - recurse on the rest
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - halving recursion
- [K-th Symbol in Grammar](https://leetcode.com/problems/k-th-symbol-in-grammar/) (Medium) - reason about the parent call

> [!REMEMBER]
> - Contract, base case, combine trusted sub-answers: correctness is induction, not tracing.
> - Time = nodes in the recursion tree x work per node; space = maximum depth.
> - Repeated identical subtrees mean memoise (DP); branching without repeats means backtracking.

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

> [!TLDR]
> Comparison sorts cannot beat Omega(n log n). Merge sort splits, sorts halves and merges with two pointers: always O(n log n), stable, O(n) extra space. Quick sort partitions around a pivot: O(n log n) expected, in place, not stable. `std::sort` is introsort; `std::stable_sort` keeps equal elements in order.

> [!DEF] Comparison sort
> A sorting algorithm that learns about the order of elements only by comparing pairs of them ("is a < b?"). Every such algorithm needs Ω(n log n) comparisons in the worst case.

> [!DEF] Stable sort
> A sorting algorithm that keeps elements with equal keys in the same relative order they had in the input.
> *Example:* sorting (Bob, A), (Ann, B), (Dan, A) by grade stably gives Bob before Dan.

> [!DEF] Merge sort
> A sorting algorithm that splits the array into two halves, sorts each half recursively, then merges the two sorted halves with two pointers. O(n log n) in every case, stable, O(n) extra memory.

> [!DEF] Quick sort
> A sorting algorithm that picks one element as the pivot, rearranges the array so smaller elements come before it and larger after it (partitioning), then sorts each side recursively. O(n log n) expected, O(n^2) worst case, not stable.

## Why sorting matters

Sorting is rarely the whole problem, but it is the first step of countless solutions. Sorted data unlocks binary search, two pointers, grouping duplicates, sweeping intervals and greedy choices.

> [!KEY]
> You will almost always call `std::sort`. You study the algorithms because interviews ask about them, and because merge and partition ideas reappear in other problems (counting inversions, quickselect, Kth largest).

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

```diagram
{"type":"array","title":"Insertion sort on [5, 2, 4, 1]","rows":[{"label":"a","cells":[5,2,4,1]}],"note":"Green = sorted prefix.",
 "steps":[
  {"rows":[{"label":"a","cells":[5,2,4,1],"ok":[0]}],"pointers":[{"at":1,"label":"i"}],"note":"a[0..0] is trivially sorted. Next card: x = 2."},
  {"rows":[{"label":"a","cells":[2,5,4,1],"ok":[0,1],"hl":[0]}],"pointers":[{"at":1,"label":"i"}],"note":"5 > 2 shifts right; 2 drops into slot 0. Sorted prefix: [2, 5]."},
  {"rows":[{"label":"a","cells":[2,4,5,1],"ok":[0,1,2],"hl":[1]}],"pointers":[{"at":2,"label":"i"}],"note":"x = 4: 5 shifts right, 2 < 4 stops. One shift."},
  {"rows":[{"label":"a","cells":[1,2,4,5],"ok":[0,1,2,3],"hl":[0]}],"pointers":[{"at":3,"label":"i"}],"note":"x = 1: 5, 4, 2 all shift. Shifts = inversions, so nearly sorted input costs only O(n)."}]}
```

Insertion sort is O(n) on nearly sorted input and very fast for tiny arrays, which is why real sort implementations use it for small partitions.

## Merge sort: divide and conquer

Split the array in half, sort each half recursively, then merge two sorted halves with two pointers.

> [!ANALOGY]
> Two sorted piles of exam papers face up on a desk. Repeatedly take the smaller of the two top papers. You never look below the top of either pile, so merging is one pass.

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

The recursion first splits all the way down, then merges on the way back up:

```diagram
{"type":"tree","title":"Merge sort on [5, 2, 4, 1]","root":{"id":"r","label":"5 2 4 1","children":[
  {"id":"L","label":"5 2","children":[{"id":"a","label":"5"},{"id":"b","label":"2"}]},
  {"id":"R","label":"4 1","children":[{"id":"c","label":"4"},{"id":"d","label":"1"}]}]},
 "steps":[
  {"hl":["r"],"note":"Sort [5, 2, 4, 1]: split at mid = 2."},
  {"hl":["r","L","R"],"note":"Each half is split again."},
  {"ok":["a","b","c","d"],"note":"Single elements are sorted by definition (base case)."},
  {"ok":["a","b","c","d","L"],"hl":["L"],"labels":{"L":"2 5"},"note":"Merge [5] and [2] into [2, 5]."},
  {"ok":["a","b","c","d","L","R"],"hl":["R"],"labels":{"L":"2 5","R":"1 4"},"note":"Merge [4] and [1] into [1, 4]."},
  {"ok":["a","b","c","d","L","R","r"],"hl":["r"],"labels":{"L":"2 5","R":"1 4","r":"1 2 4 5"},"note":"Merge [2, 5] and [1, 4]: log2(4) = 2 levels, each doing O(n) merge work."}]}
```

The final merge, pointer by pointer:

```diagram
{"type":"array","title":"Merging [2, 5] and [1, 4]","rows":[{"label":"left","cells":[2,5]},{"label":"right","cells":[1,4]},{"label":"out","cells":["","","",""]}],"note":"Compare the two fronts; take the smaller.",
 "steps":[
  {"rows":[{"label":"left","cells":[2,5],"hl":[0]},{"label":"right","cells":[1,4],"hl":[0]},{"label":"out","cells":["","","",""]}],"pointers":[{"row":0,"at":0,"label":"i"},{"row":1,"at":0,"label":"j"}],"note":"2 vs 1: take 1 from the right."},
  {"rows":[{"label":"left","cells":[2,5],"hl":[0]},{"label":"right","cells":[1,4],"dim":[0],"hl":[1]},{"label":"out","cells":[1,"","",""],"ok":[0]}],"pointers":[{"row":0,"at":0,"label":"i"},{"row":1,"at":1,"label":"j"}],"note":"2 vs 4: take 2 from the left."},
  {"rows":[{"label":"left","cells":[2,5],"dim":[0],"hl":[1]},{"label":"right","cells":[1,4],"dim":[0],"hl":[1]},{"label":"out","cells":[1,2,"",""],"ok":[0,1]}],"pointers":[{"row":0,"at":1,"label":"i"},{"row":1,"at":1,"label":"j"}],"note":"5 vs 4: take 4. On a tie we would take from the left, which keeps the sort stable."},
  {"rows":[{"label":"left","cells":[2,5],"dim":[0],"hl":[1]},{"label":"right","cells":[1,4],"dim":[0,1]},{"label":"out","cells":[1,2,4,""],"ok":[0,1,2]}],"pointers":[{"row":0,"at":1,"label":"i"}],"note":"Right is exhausted: copy the rest of the left."},
  {"rows":[{"label":"left","cells":[2,5],"dim":[0,1]},{"label":"right","cells":[1,4],"dim":[0,1]},{"label":"out","cells":[1,2,4,5],"ok":[0,1,2,3]}],"note":"Done in 4 steps: one per output element, so merging is O(n)."}]}
```

> [!MATH] Why O(n log n)
> The recurrence is \( T(n) = 2T(n/2) + cn \): two half-size sorts plus a linear merge. The recursion tree has \( \log_2 n \) levels and every level merges n elements in total, so \( T(n) = cn \log_2 n = \Theta(n \log n) \), whatever the input order.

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

Step through the Lomuto partition of `[3, 8, 2, 5, 1, 4]` with pivot 4 (green = the "< pivot" block):

```diagram
{"type":"array","title":"Lomuto partition, pivot = 4","rows":[{"label":"a","cells":[3,8,2,5,1,4]}],"note":"Invariant: a[lo..i-1] < pivot.",
 "steps":[
  {"rows":[{"label":"a","cells":[3,8,2,5,1,4],"hl":[5]}],"pointers":[{"at":0,"label":"i"}],"note":"Pivot 4 sits at the end. i = 0: the smaller block is empty. j will scan indexes 0..4."},
  {"rows":[{"label":"a","cells":[3,8,2,5,1,4],"ok":[0],"hl":[5]}],"pointers":[{"at":0,"label":"j"},{"at":1,"label":"i"}],"note":"j = 0: 3 < 4, swap a[0] with itself; i becomes 1."},
  {"rows":[{"label":"a","cells":[3,8,2,5,1,4],"ok":[0],"bad":[1],"hl":[5]}],"pointers":[{"at":1,"label":"i, j"}],"note":"j = 1: 8 is not < 4, skip. i stays at 1."},
  {"rows":[{"label":"a","cells":[3,2,8,5,1,4],"ok":[0,1],"hl":[5]}],"pointers":[{"at":2,"label":"i, j"}],"note":"j = 2: 2 < 4, swap a[1] and a[2]; i becomes 2."},
  {"rows":[{"label":"a","cells":[3,2,8,5,1,4],"ok":[0,1],"bad":[3],"hl":[5]}],"pointers":[{"at":2,"label":"i"},{"at":3,"label":"j"}],"note":"j = 3: 5 is not < 4, skip."},
  {"rows":[{"label":"a","cells":[3,2,1,5,8,4],"ok":[0,1,2],"hl":[5]}],"pointers":[{"at":3,"label":"i"},{"at":4,"label":"j"}],"note":"j = 4: 1 < 4, swap a[2] and a[4]; i becomes 3."},
  {"rows":[{"label":"a","cells":[3,2,1,4,8,5],"ok":[0,1,2],"hl":[3]}],"pointers":[{"at":3,"label":"p"}],"note":"Swap the pivot into a[i = 3]. It is now in its final sorted position; recurse on [3, 2, 1] and [8, 5]."}]}
```

> [!KEY]
> After one partition the pivot is exactly where it will be in the sorted array. Quick sort does its work before recursing (partition); merge sort does its work after (merge).

**Partition schemes.** Lomuto (above) is simple. Hoare uses two pointers moving inwards and does about three times fewer swaps on average; it returns a split point, not the pivot's final index. Three-way (Dutch national flag) partition splits into `< pivot`, `== pivot`, `> pivot`, which keeps many duplicates from causing O(n^2).

> [!PITFALL] Sorted input + last-element pivot
> If the pivot is always the smallest or largest (for example, last element on already sorted input), partitions are size n - 1 and 0: O(n^2) time and O(n) stack depth. Random pivots make this astronomically unlikely: expected O(n log n).

> [!DEF] In-place algorithm
> An algorithm that rearranges its input inside the input's own memory, using only a small amount of extra space (O(1), or O(log n) for a recursion stack), rather than building a copy.

Quick sort is in place (O(log n) expected stack) and cache friendly, so it is usually the fastest in practice. It is not stable.

```diagram
{"type":"compare","title":"Merge sort vs quick sort","cols":[
 {"title":"Merge sort","points":["O(n log n) always","O(n) extra space","Stable","Work happens in the merge"],"verdict":"Linked lists, stability, external sort"},
 {"title":"Quick sort","points":["O(n log n) expected, O(n^2) worst","O(log n) stack, in place","Not stable","Work happens in the partition"],"verdict":"Fastest in-memory arrays","hl":true}]}
```

## Non-comparison sorts

> [!KEY] The comparison lower bound
> Any comparison sort needs Omega(n log n) comparisons in the worst case (a decision tree must distinguish n! orderings, and log2(n!) is about n log n). You beat this only by not comparing.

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

```diagram
{"type":"array","title":"Stable sort by grade keeps name order","rows":[{"label":"by name","cells":["Ann B","Bob A","Cat B","Dan A"],"indices":false},{"label":"stable","cells":["Bob A","Dan A","Ann B","Cat B"],"ok":[0,1,2,3],"indices":false}],
 "caption":"Among equal grades (A: Bob, Dan; B: Ann, Cat) the earlier name order survives. An unstable sort may output Dan before Bob."}
```

`std::sort` is not stable. `std::stable_sort` is (merge-sort based, O(n log n), uses extra memory).

## std::sort internals: introsort

> [!DEF] Introsort
> A hybrid sorting algorithm (short for introspective sort): it runs quick sort, switches to heap sort if the recursion gets too deep, and finishes small ranges with insertion sort, giving quick sort's speed with an O(n log n) worst case.

`std::sort` uses introsort: quicksort with median-of-three pivots, switching to heapsort if recursion depth exceeds about 2 log n (guaranteeing O(n log n) worst case), and finishing small partitions (around 16 elements) with insertion sort.

> [!DEEP] Introsort in detail, and what came after
> - **Origin:** David Musser (1997) proposed introspective sort to keep quicksort's speed while bounding its worst case. Since C++11 the standard requires `std::sort` to make O(n log n) comparisons in the worst case, not just on average.
> - **libstdc++ (GCC):** depth limit is 2 * floor(log2 n). The pivot is the median of the second, middle and last elements, moved to the front, followed by an unguarded Hoare-style partition. Partitions of 16 or fewer elements are left unsorted; one final insertion-sort pass over the whole array finishes them, which is cheap because every element is within 16 slots of home.
> - **Heapsort fallback:** when the depth budget runs out on a sub-range, that range is heap-sorted in O(m log m). Adversarial "median-of-3 killer" inputs exist, which is exactly why the fallback is needed.
> - **pdqsort** (Orson Peters, 2016-2021) extends introsort with pattern detection: it notices already sorted or reversed runs, uses block partitioning to avoid branch mispredictions, and shuffles elements when partitions are badly unbalanced. Rust's `sort_unstable` (until its 2024 successor ipnsort), Go's `sort` (since 1.19) and Boost use it.
> - **Stable sorts in practice:** `std::stable_sort` is a merge sort that falls back to an O(n log^2 n) in-place merge if it cannot allocate a buffer. Python and Java (objects) use Timsort (Tim Peters, 2002; Python 3.11 switched its merge policy to Powersort), a merge sort that finds natural runs and gallops, so nearly sorted data costs close to O(n).
> - **Why insertion sort for tiny ranges:** for about 16 elements its tight loop, no recursion and sequential memory access beat the asymptotically better algorithms.

## Custom comparators

> [!DEF] Strict weak ordering
> The rule a "less than" comparison must obey for sorting to work: nothing is less than itself, if a < b and b < c then a < c, and "neither is less than the other" behaves as a consistent equivalence. `<` qualifies; `<=` does not.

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

> [!PITFALL] `<=` in a comparator
> Using `<=` instead of `<` breaks strict weak ordering and is undefined behaviour; in practice it can crash `std::sort` by reading out of bounds (the unguarded partition relies on `comp(x, x)` being false to stop).

## Common pitfalls

- Copying large objects in comparator parameters (take `const T&`).
- Forgetting sorting destroys original indices. Sort indices or pairs `(value, index)` instead.
- Assuming `std::sort` is stable.
- Integer overflow in comparators written as `return a - b < 0`.

### Interview angle

> [!INTERVIEW]
> Common asks: implement merge sort or quick sort, explain why quick sort is O(n^2) worst case and how to avoid it, name a stable sort, or explain when counting sort beats O(n log n). Partition is reused in quickselect (Kth largest in O(n) average), and merge in counting inversions.

### Practice
- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) (Easy) - merge from the back
- [Sort an Array](https://leetcode.com/problems/sort-an-array/) (Medium) - implement merge sort and quick sort
- [Sort Colors](https://leetcode.com/problems/sort-colors/) (Medium) - three-way partition
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - quickselect
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/) (Medium) - sort then sweep
- [Largest Number](https://leetcode.com/problems/largest-number/) (Medium) - custom comparator

> [!REMEMBER]
> - Merge sort: split, recurse, merge with two pointers; O(n log n) always, O(n) space, stable.
> - Quick sort: partition so the pivot lands in its final slot; random pivot for O(n log n) expected; in place, not stable.
> - Comparison sorts are Omega(n log n); counting/radix beat it by not comparing. Comparators must use strict `<`.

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

> [!TLDR]
> Binary search finds the boundary of a monotonic yes/no predicate (F F F T T T) in O(log n) by discarding half the candidates each step. Use one half-open template, `[lo, hi)` with `if (pred(mid)) hi = mid; else lo = mid + 1;`, and every variant becomes "choose the predicate".

> [!DEF] Binary search
> A search method for ordered data that checks the middle of the remaining range and discards the half that cannot contain the answer, so n candidates shrink to one in about \( \log_2 n \) steps.
> *Example:* finding 7 in [1, 3, 5, 7, 9, 11] checks 5, then 9, then 7.

> [!DEF] Monotonic predicate
> A yes/no test over an ordered range that, once it becomes true, stays true for every later position (pattern F F F T T T), or the mirror image. Binary search finds the point where it flips.
> *Example:* "a[i] >= 3" on the sorted array [1, 3, 3, 5].

> [!DEF] lower_bound
> The first position in a sorted range whose value is greater than or equal to x (or the end if none is). It is also where x could be inserted while keeping the range sorted.

> [!DEF] upper_bound
> The first position in a sorted range whose value is strictly greater than x (or the end if none is). upper_bound(x) minus lower_bound(x) is the number of copies of x.

## Why it exists

Scanning n elements is O(n). If the data has order, you can discard half the remaining candidates with each comparison: O(log n). On a billion elements, that is about 30 steps instead of a billion.

> [!DEF] Loop invariant
> A statement about a loop's variables that is true before the loop starts and stays true after every iteration, so when the loop ends it tells you what you have computed.
> *Example:* "everything before lo is false; everything at or after hi is true".

Binary search is simple to describe and notoriously easy to get wrong by one. The cure is to stop memorising variants and use one invariant-based template.

## Intuition: guessing a number

> [!ANALOGY] Higher or lower
> "I am thinking of a number from 1 to 100." You guess 50; "higher". Now 51..100 remain. Each guess halves the range. Seven guesses always suffice, because 2^7 = 128 > 100.

## The key reframe: first true in a monotonic predicate

Forget "find target in array". Think of a yes/no question `pred(i)` that is false for a prefix of indices and true for the rest:

```diagram
{"type":"array","title":"A monotonic predicate","rows":[{"label":"pred","cells":["F","F","F","T","T","T","T"],"dim":[0,1,2],"ok":[3,4,5,6]}],"pointers":[{"at":3,"label":"first true = answer"}],
 "caption":"Once true, always true. Binary search finds this boundary without looking at most of the cells."}
```

> [!KEY]
> Binary search finds the boundary. Every variant (lower bound, upper bound, first bad version, minimum capacity, square root) is just a different predicate.

## The template

> [!DEF] Half-open interval
> A range written [lo, hi) that includes lo but excludes hi, so it holds hi - lo elements and is empty exactly when lo == hi. C++ iterator ranges [begin, end) use this convention.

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

Why it is correct: the invariant holds at the start (no indices lie before lo or at or after hi yet, so it is vacuously true) and each update preserves it. When `lo == hi`, the boundary is pinned.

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

lower_bound of 3 in `[1, 3, 3, 5, 8]` (the box is the live range `[lo, hi)`):

```diagram
{"type":"array","title":"lower_bound(3): first a[i] >= 3","rows":[{"label":"a","cells":[1,3,3,5,8]}],"note":"Range [0, 5).",
 "steps":[
  {"window":{"row":0,"from":0,"to":4,"label":"[0, 5)"},"pointers":[{"at":2,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"hl":[2]}],"note":"mid = 2: a[2] = 3 >= 3 is true, so mid might be the answer: hi = 2."},
  {"window":{"row":0,"from":0,"to":1,"label":"[0, 2)"},"pointers":[{"at":1,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"hl":[1],"dim":[2,3,4]}],"note":"mid = 1: a[1] = 3 >= 3 is true: hi = 1."},
  {"window":{"row":0,"from":0,"to":0,"label":"[0, 1)"},"pointers":[{"at":0,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"bad":[0],"dim":[1,2,3,4]}],"note":"mid = 0: a[0] = 1 >= 3 is false, so discard it: lo = 1."},
  {"pointers":[{"at":1,"label":"lo = hi"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"ok":[1]}],"note":"lo == hi == 1: the first 3 is at index 1. Three comparisons for five elements."}]}
```

upper_bound of 3 on the same array:

```diagram
{"type":"array","title":"upper_bound(3): first a[i] > 3","rows":[{"label":"a","cells":[1,3,3,5,8]}],"note":"Range [0, 5).",
 "steps":[
  {"window":{"row":0,"from":0,"to":4,"label":"[0, 5)"},"pointers":[{"at":2,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"bad":[2]}],"note":"mid = 2: a[2] = 3 > 3 is false: lo = 3."},
  {"window":{"row":0,"from":3,"to":4,"label":"[3, 5)"},"pointers":[{"at":4,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"dim":[0,1,2],"hl":[4]}],"note":"mid = 4: a[4] = 8 > 3 is true: hi = 4."},
  {"window":{"row":0,"from":3,"to":3,"label":"[3, 4)"},"pointers":[{"at":3,"label":"mid"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"dim":[0,1,2,4],"hl":[3]}],"note":"mid = 3: a[3] = 5 > 3 is true: hi = 3."},
  {"pointers":[{"at":3,"label":"lo = hi"}],"rows":[{"label":"a","cells":[1,3,3,5,8],"ok":[3]}],"note":"Answer 3. Count of 3s = upper_bound - lower_bound = 3 - 1 = 2."}]}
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

> [!PITFALL] Mixing conventions
> This uses an inclusive range, so it loops while `lo <= hi` and moves both bounds past mid. Never mix the conventions of the two templates.

## Off-by-one discipline

Before writing a binary search, answer four questions:

1. What is the predicate, and is it monotonic (F...F T...T)?
2. What is the search range, and is `hi` exclusive (`[lo, hi)`) or inclusive?
3. What should be returned if no index is true? (With `[lo, hi)`, you get `hi`.)
4. Does every branch shrink the range? If you ever write `lo = mid`, compute `mid = lo + (hi - lo + 1) / 2` (round up) or you will loop forever when `hi = lo + 1`.

## Beyond arrays

> [!DEF] Binary search on the answer
> A technique that binary searches over the range of possible answer values rather than over array indices, using a feasibility check "can the task be done with value k?" that is monotonic in k.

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

> [!PITFALL] std::lower_bound on a set
> Calling `std::lower_bound(s.begin(), s.end(), x)` on a `set` compiles but is O(n), because set iterators are not random access and every "jump to the middle" walks node by node.

> [!DEEP] Famous bugs and faster variants
> - **The overflow bug:** Joshua Bloch (Google, 2006) reported that `mid = (low + high) / 2` in Java's `Arrays.binarySearch` (and in the version in Bentley's *Programming Pearls*) overflowed for arrays over about 2^30 elements. It had survived for about nine years. Use `lo + (hi - lo) / 2`, or `std::midpoint` (C++20).
> - **Comparisons:** the half-open template always makes about \( \log_2 n \) predicate calls (it never stops early, which keeps the loop simple and predictable), while the exact-match version can stop early but does two comparisons per step.
> - **Branchless binary search:** replace the `if` with a conditional move (`lo = pred ? lo : mid`) over a shrinking length; on large arrays this avoids branch mispredictions, which cost 15-20 cycles each and are a coin flip for random queries.
> - **Cache behaviour:** for big sorted arrays the first few probes are cache misses far apart. The Eytzinger layout (store the implicit BST in BFS order, like a heap) makes probes walk down contiguous memory and enables prefetching; it can be 2-3x faster than `std::lower_bound` on arrays larger than cache.
> - **Interpolation search** guesses the position from the values (like opening a dictionary near "S"): O(log log n) on uniformly distributed keys, O(n) worst case.

## Common pitfalls

> [!PITFALL] The infinite loop
> `lo = mid` with floor division never shrinks the range when `hi = lo + 1`. Either use the `hi = mid` / `lo = mid + 1` template, or round mid up in the "last true" variant.

- `(lo + hi) / 2` overflowing when lo and hi are near INT_MAX. Use `lo + (hi - lo) / 2`.
- Searching an unsorted array or a non-monotonic predicate.
- Mixing inclusive and exclusive bounds within one loop.
- Returning lo without checking it is within range and actually matches.

### Interview angle

> [!INTERVIEW]
> Interviewers watch for confident, bug-free bounds. Say your invariant out loud: "Everything before lo is false; everything at or after hi is true; when they meet, lo is the first true." Rotated arrays, peak finding, and minimum-capacity problems are all binary search with a cleverer predicate.

### Practice
- [Binary Search](https://leetcode.com/problems/binary-search/) (Easy) - exact match
- [Search Insert Position](https://leetcode.com/problems/search-insert-position/) (Easy) - lower_bound
- [First Bad Version](https://leetcode.com/problems/first-bad-version/) (Easy) - first true
- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) (Easy) - last true on mid * mid <= x
- [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) (Medium) - lower and upper bound
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) (Medium) - decide which half is sorted

> [!REMEMBER]
> - Reframe every search as "first true" of a monotonic predicate.
> - Template: `[lo, hi)`, `while (lo < hi)`, `mid = lo + (hi - lo) / 2`, `pred(mid) ? hi = mid : lo = mid + 1`.
> - lower_bound = first >= x, upper_bound = first > x; count = ub - lb.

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

> [!TLDR]
> A linked list stores each element in its own node with a pointer to the next, so inserting or deleting at a known node is O(1) but reaching the k-th node is O(k). Interviews test pointer hygiene: the dummy node, three-pointer reversal, and fast/slow pointers for middles and cycles.

> [!DEF] Node
> A small record in a linked data structure that holds one value plus one or more pointers to other nodes. Linked lists, trees and graphs are all built from nodes.

> [!DEF] Linked list
> A sequence data structure made of nodes scattered in memory, where each node points to the next one; the list is reached through a pointer to the first node (the head).
> *Example:* 1 -> 2 -> 3 -> null.

> [!DEF] Doubly linked list
> A linked list whose nodes point both to the next node and to the previous one, so a node you hold can be unlinked in O(1) and the list can be walked in either direction. `std::list` is one.

> [!DEF] Dummy node
> A placeholder node (also called a sentinel) placed before the real head of a list and holding no real data, so every real node has a predecessor and head changes need no special-case code.

## Why linked lists exist

Arrays need contiguous memory and shift elements on insert. A linked list stores each element in its own node with a pointer to the next node, so inserting or deleting at a known position is O(1): just rewire pointers.

> [!DEF] Least recently used cache (LRU cache)
> A fixed-size cache that, when full, evicts the entry that has gone unused for the longest time. The standard design pairs a hash map (key to node) with a doubly linked list kept in order of use, giving O(1) get and put.

In practice vectors win on speed due to cache locality, but linked lists are an interview staple because they test pointer manipulation precisely. They also appear inside real structures: LRU caches, hash table chains, free lists.

## Intuition: a treasure hunt

> [!ANALOGY] A treasure hunt
> Each clue (node) holds a prize (value) and tells you where the next clue is. To reach clue 50, you must follow 49 clues. But to insert a new clue after clue 10, you only change what clue 10 points to.

## Structure

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v, ListNode* n = nullptr) : val(v), next(n) {}
};
```

```diagram
{"type":"flow","title":"Singly and doubly linked","gap":[130,80],"nodes":[
 {"id":"h","label":"head","kind":"note","col":0,"row":0},
 {"id":"a","label":"1","col":1,"row":0},{"id":"b","label":"2","col":2,"row":0},{"id":"c","label":"3","col":3,"row":0},
 {"id":"x","label":"1","sub":"prev | next","col":1,"row":1},{"id":"y","label":"2","sub":"prev | next","col":2,"row":1,"hl":true},{"id":"z","label":"3","sub":"prev | next","col":3,"row":1}],
 "edges":[{"from":"h","to":"a"},{"from":"a","to":"b"},{"from":"b","to":"c"},{"from":"x","to":"y","dir":"both"},{"from":"y","to":"z","dir":"both"}],
 "caption":"Top: singly linked, one arrow per node. Bottom: doubly linked, so a node you hold can unlink itself in O(1)."}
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

> [!KEY] The dummy (sentinel) node
> Many bugs come from special-casing the head: "what if the node to delete is the first one?" A dummy node placed before the head makes every real node have a predecessor, and `dummy.next` is always the current head.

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

Step through reversing 1 -> 2 -> 3 (the "sub" line under a node says which pointer variable holds it):

```diagram
{"type":"flow","title":"Iterative reversal, pointer by pointer","gap":[130,80],
 "nodes":[{"id":"n1","label":"1","sub":"cur","col":0,"row":0,"hl":true},{"id":"n2","label":"2","col":1,"row":0},{"id":"n3","label":"3","col":2,"row":0},{"id":"nr","label":"null","kind":"external","col":3,"row":0},{"id":"nl","label":"null","sub":"prev","kind":"external","col":0,"row":1}],
 "edges":[{"from":"n1","to":"n2"},{"from":"n2","to":"n3"},{"from":"n3","to":"nr"}],
 "steps":[
  {"note":"Start: prev = null, cur = 1. The list is 1 -> 2 -> 3 -> null."},
  {"nodes":[{"id":"n1","label":"1","sub":"cur","col":0,"row":0,"hl":true},{"id":"n2","label":"2","sub":"next","col":1,"row":0},{"id":"n3","label":"3","col":2,"row":0},{"id":"nr","label":"null","kind":"external","col":3,"row":0},{"id":"nl","label":"null","sub":"prev","kind":"external","col":0,"row":1}],
   "note":"next = cur->next: save node 2 before touching any arrow."},
  {"nodes":[{"id":"n1","label":"1","sub":"cur","col":0,"row":0,"hl":true},{"id":"n2","label":"2","sub":"next","col":1,"row":0},{"id":"n3","label":"3","col":2,"row":0},{"id":"nr","label":"null","kind":"external","col":3,"row":0},{"id":"nl","label":"null","sub":"prev","kind":"external","col":0,"row":1}],
   "edges":[{"from":"n1","to":"nl","hl":true},{"from":"n2","to":"n3"},{"from":"n3","to":"nr"}],
   "note":"cur->next = prev: flip 1's arrow to null. Nothing points to 2 any more; only the saved next keeps it reachable."},
  {"nodes":[{"id":"n1","label":"1","sub":"prev","col":0,"row":0},{"id":"n2","label":"2","sub":"cur","col":1,"row":0,"hl":true},{"id":"n3","label":"3","col":2,"row":0},{"id":"nr","label":"null","kind":"external","col":3,"row":0},{"id":"nl","label":"null","kind":"external","col":0,"row":1}],
   "edges":[{"from":"n1","to":"nl"},{"from":"n2","to":"n3"},{"from":"n3","to":"nr"}],
   "note":"prev = cur, cur = next. Reversed part: 1 -> null. Rest: 2 -> 3 -> null."},
  {"nodes":[{"id":"n1","label":"1","col":0,"row":0},{"id":"n2","label":"2","sub":"prev","col":1,"row":0},{"id":"n3","label":"3","sub":"cur","col":2,"row":0,"hl":true},{"id":"nr","label":"null","kind":"external","col":3,"row":0},{"id":"nl","label":"null","kind":"external","col":0,"row":1}],
   "edges":[{"from":"n1","to":"nl"},{"from":"n2","to":"n1","hl":true},{"from":"n3","to":"nr"}],
   "note":"Iteration 2: save 3, flip 2 -> 1, advance. Reversed part: 2 -> 1 -> null."},
  {"nodes":[{"id":"n1","label":"1","col":0,"row":0},{"id":"n2","label":"2","col":1,"row":0},{"id":"n3","label":"3","sub":"prev = new head","col":2,"row":0,"hl":true},{"id":"nr","label":"null","sub":"cur","kind":"external","col":3,"row":0},{"id":"nl","label":"null","kind":"external","col":0,"row":1}],
   "edges":[{"from":"n1","to":"nl"},{"from":"n2","to":"n1"},{"from":"n3","to":"n2","hl":true}],
   "note":"Iteration 3: flip 3 -> 2. cur is null, so the loop ends; return prev = 3. Result: 3 -> 2 -> 1 -> null."}]}
```

> [!PITFALL] Save before you flip
> Overwriting `cur->next` before saving it loses the rest of the list. The order is always: save next, flip, advance prev, advance cur.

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

> [!DEF] Fast and slow pointers
> A technique where two pointers walk the same sequence at different speeds, typically one step and two steps at a time, so their positions reveal the middle, a cycle, or a fixed gap without extra memory.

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

> [!DEF] Floyd's cycle detection
> An algorithm (also called tortoise and hare) that detects a cycle in a linked sequence using fast and slow pointers: if the fast pointer ever meets the slow one there is a cycle; if it reaches the end there is none. O(n) time, O(1) space.

**Cycle detection (Floyd):** if there is a cycle, fast eventually laps slow inside it and they meet. If fast reaches null, there is no cycle. O(n) time, O(1) space.

> [!ANALOGY]
> Two runners on a circular track: the faster one must eventually lap the slower one. On a straight road, the fast one simply reaches the end.

```diagram
{"type":"graph","title":"Floyd: tortoise (S) and hare (F)","nodes":[{"id":"1","x":0,"y":1},{"id":"2","x":1,"y":1},{"id":"3","x":2,"y":1},{"id":"4","x":3,"y":0},{"id":"5","x":4,"y":1},{"id":"6","x":3,"y":2}],
 "edges":[{"from":"1","to":"2","directed":true},{"from":"2","to":"3","directed":true},{"from":"3","to":"4","directed":true},{"from":"4","to":"5","directed":true},{"from":"5","to":"6","directed":true},{"from":"6","to":"3","directed":true}],
 "steps":[
  {"hl":["1"],"notes":{"1":"S F"},"note":"Both start at the head. The cycle is 3 -> 4 -> 5 -> 6 -> 3."},
  {"hl":["2","3"],"notes":{"2":"S","3":"F"},"note":"S moves 1, F moves 2."},
  {"hl":["3","5"],"notes":{"3":"S","5":"F"},"note":"F is already inside the cycle."},
  {"hl":["4","3"],"notes":{"4":"S","3":"F"},"note":"F goes 5 -> 6 -> 3 and is now chasing S around the loop, closing the gap by 1 each step."},
  {"hl":["5"],"done":["5"],"notes":{"5":"S F"},"note":"They meet at 5: a cycle exists. Here a = 2 (head to start), b = 2 (start to meeting), c = 4, and a + b = c."},
  {"hl":["2","6"],"done":["5"],"notes":{"2":"P","6":"Q"},"note":"Phase 2: P restarts at the head, Q stays on the cycle; both move 1 step."},
  {"hl":["3"],"done":["3"],"notes":{"3":"P Q"},"note":"They meet at 3, the cycle start, because a = kc - b."}]}
```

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

```diagram
{"type":"array","title":"Merging a: 1->4 and b: 2->3->5","rows":[{"label":"a","cells":[1,4]},{"label":"b","cells":[2,3,5]},{"label":"out","cells":[""]}],"note":"tail starts at the dummy node.",
 "steps":[
  {"rows":[{"label":"a","cells":[1,4],"hl":[0]},{"label":"b","cells":[2,3,5],"hl":[0]},{"label":"out","cells":[1],"ok":[0],"indices":false}],"note":"1 vs 2: link 1 after the dummy."},
  {"rows":[{"label":"a","cells":[1,4],"dim":[0],"hl":[1]},{"label":"b","cells":[2,3,5],"hl":[0]},{"label":"out","cells":[1,2],"ok":[0,1],"indices":false}],"note":"4 vs 2: link 2."},
  {"rows":[{"label":"a","cells":[1,4],"dim":[0],"hl":[1]},{"label":"b","cells":[2,3,5],"dim":[0],"hl":[1]},{"label":"out","cells":[1,2,3],"ok":[0,1,2],"indices":false}],"note":"4 vs 3: link 3."},
  {"rows":[{"label":"a","cells":[1,4],"dim":[0],"hl":[1]},{"label":"b","cells":[2,3,5],"dim":[0,1],"hl":[2]},{"label":"out","cells":[1,2,3,4],"ok":[0,1,2,3],"indices":false}],"note":"4 vs 5: link 4. List a is now empty."},
  {"rows":[{"label":"a","cells":[1,4],"dim":[0,1]},{"label":"b","cells":[2,3,5],"dim":[0,1],"hl":[2]},{"label":"out","cells":[1,2,3,4,5],"ok":[0,1,2,3,4],"indices":false}],"note":"Attach the rest of b in one pointer assignment: no loop needed. Return dummy.next."}]}
```

## Common pitfalls

- Losing the rest of the list by overwriting `cur->next` before saving it.
- Dereferencing null: check `fast && fast->next` before `fast->next->next`.
- Forgetting the head can change: return `dummy.next`, not `head`.
- Off-by-one when finding the nth-from-end; trace on a 1-node list.

> [!KEY]
> Draw the boxes and arrows on paper. Every linked list bug is visible in a drawing.

> [!DEEP] Linked lists in real systems
> - **Intrusive lists:** the Linux kernel's `list_head` embeds the prev/next pointers inside the object itself, so one object can sit in several lists with zero extra allocations, and removal given the object is O(1).
> - **Why `std::list` is rarely right:** each node is a separate heap allocation (about 24 bytes of overhead on 64-bit for prev, next and allocator header around a 4-byte int), and traversal is a chain of cache misses. A `vector` with erase-and-shift often wins up to thousands of elements. Use `std::list` when you need iterator stability under insert/erase, or `splice` in O(1).
> - **XOR linked list:** stores `prev XOR next` in one field to get a doubly linked list with one pointer per node. A curiosity: it breaks garbage collectors and debuggers.
> - **Skip lists** (Pugh, 1990) stack express lanes of linked lists over a sorted list for O(log n) expected search; Redis sorted sets and LevelDB's memtable use them.
> - **Floyd vs Brent:** Brent's cycle detection (1980) teleports the slow pointer to the fast one at powers of two; it finds the cycle length directly and uses about 36% fewer steps on average.

### Interview angle

> [!INTERVIEW]
> Interviewers watch pointer hygiene and edge cases: empty list, one node, two nodes, operation at head or tail. Often they ask for O(1) extra space, which rules out copying into a vector. Mention the dummy node by name; it signals experience.

### Practice
- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) (Easy) - iterative and recursive
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) (Easy) - dummy node
- [Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/) (Easy) - fast and slow
- [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) (Easy) - Floyd
- [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) (Medium) - gap of n
- [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) (Medium) - find the cycle start

> [!REMEMBER]
> - Reversal: save next, flip cur->next to prev, advance prev, advance cur; return prev.
> - A dummy node removes head special cases; return dummy.next.
> - Fast/slow pointers: middle when fast hits the end, cycle when they meet, cycle start by restarting one from head.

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

> [!TLDR]
> A stack (LIFO) resolves the most recent unfinished item first: brackets, undo, expression evaluation, recursion. A queue (FIFO) processes items in arrival order: BFS, scheduling, buffering. Restricting access to the ends makes every operation O(1); a deque allows both ends.

> [!DEF] Stack
> A collection that allows adding and removing items only at one end, the top, so the last item pushed is the first popped (last in, first out, or LIFO).
> *Example:* push 1, push 2, pop returns 2.

> [!DEF] Queue
> A collection where items are added at the back and removed from the front, so they leave in arrival order (first in, first out, or FIFO).
> *Example:* push 1, push 2, pop returns 1.

> [!DEF] Deque (double-ended queue)
> A collection that supports adding and removing items at both the front and the back in O(1). It can act as a stack or a queue; `std::deque` also allows O(1) indexing.

## Why they exist

Many problems process items in a specific order. A stack processes the most recent item first (LIFO). A queue processes the oldest item first (FIFO). Restricting access to one or two ends makes operations O(1) and makes the intent of the code obvious.

## Intuition

> [!ANALOGY] Plates and ticket lines
> - **Stack:** a pile of plates. You add and remove from the top only. Useful when the most recent unfinished thing must be resolved first: matching brackets, undo, function calls.
> - **Queue:** a line at a ticket counter. First in, first out. Useful for fairness and level-by-level processing: BFS, task scheduling, buffering.
> - **Deque:** a line where people can join or leave at either end.

```diagram
{"type":"compare","title":"Stack vs queue","cols":[
 {"title":"Stack (LIFO)","points":["push and pop at the top","Most recent first","Brackets, undo, DFS, call stack"],"verdict":"Resolve the newest","hl":true},
 {"title":"Queue (FIFO)","points":["push at back, pop at front","Oldest first","BFS, scheduling, buffers"],"verdict":"Serve in arrival order"}]}
```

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

Step through `"{[()]}"` (the stack row grows to the right; its last cell is the top):

```diagram
{"type":"array","title":"Bracket matching on \"{[()]}\"","rows":[{"label":"input","cells":["{","[","(",")","]","}"]},{"label":"stack","cells":[""],"indices":false}],"note":"Openers are pushed; closers must match the top.",
 "steps":[
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"hl":[0]},{"label":"stack","cells":["{"],"indices":false}],"pointers":[{"at":0,"label":"c"}],"note":"'{' is an opener: push."},
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"hl":[1]},{"label":"stack","cells":["{","["],"indices":false}],"pointers":[{"at":1,"label":"c"}],"note":"'[': push."},
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"hl":[2]},{"label":"stack","cells":["{","[","("],"hl":[2],"indices":false}],"pointers":[{"at":2,"label":"c"}],"note":"'(': push. The top is always the most recent unmatched opener."},
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"ok":[2,3]},{"label":"stack","cells":["{","["],"indices":false}],"pointers":[{"at":3,"label":"c"}],"note":"')': pop '(' and it matches."},
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"ok":[1,2,3,4]},{"label":"stack","cells":["{"],"indices":false}],"pointers":[{"at":4,"label":"c"}],"note":"']': pop '[' and it matches."},
  {"rows":[{"label":"input","cells":["{","[","(",")","]","}"],"ok":[0,1,2,3,4,5]},{"label":"stack","cells":["empty"],"dim":[0],"indices":false}],"pointers":[{"at":5,"label":"c"}],"note":"'}': pop '{', matches. Stack empty at the end: valid. For \"(]\", popping '(' for ']' would be a mismatch: invalid."}]}
```

## Expression evaluation

> [!DEF] Reverse Polish notation (RPN)
> A way of writing arithmetic where each operator comes after its two operands (also called postfix), so no parentheses or precedence rules are needed.
> *Example:* `(2 + 1) * 3` is written `2 1 + 3 *`.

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

```diagram
{"type":"array","title":"Evaluating RPN: 2 1 + 3 *","rows":[{"label":"tokens","cells":["2","1","+","3","*"]},{"label":"stack","cells":[""],"indices":false}],"note":"Numbers push; operators pop two and push one.",
 "steps":[
  {"rows":[{"label":"tokens","cells":["2","1","+","3","*"],"hl":[0]},{"label":"stack","cells":[2],"indices":false}],"note":"2: push."},
  {"rows":[{"label":"tokens","cells":["2","1","+","3","*"],"hl":[1]},{"label":"stack","cells":[2,1],"indices":false}],"note":"1: push."},
  {"rows":[{"label":"tokens","cells":["2","1","+","3","*"],"hl":[2]},{"label":"stack","cells":[3],"ok":[0],"indices":false}],"note":"+: pop b = 1, then a = 2; push a + b = 3. Right operand comes off first."},
  {"rows":[{"label":"tokens","cells":["2","1","+","3","*"],"hl":[3]},{"label":"stack","cells":[3,3],"indices":false}],"note":"3: push."},
  {"rows":[{"label":"tokens","cells":["2","1","+","3","*"],"hl":[4]},{"label":"stack","cells":[9],"ok":[0],"indices":false}],"note":"*: pop 3 and 3, push 9. One value left: the answer, (2 + 1) * 3 = 9."}]}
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

```diagram
{"type":"array","title":"Min-stack: each entry remembers the min below it","rows":[{"label":"value","cells":[5]},{"label":"min","cells":[5],"indices":false}],"note":"push 5",
 "steps":[
  {"rows":[{"label":"value","cells":[5]},{"label":"min","cells":[5],"hl":[0],"indices":false}],"note":"push 5: min = 5."},
  {"rows":[{"label":"value","cells":[5,3]},{"label":"min","cells":[5,3],"hl":[1],"indices":false}],"note":"push 3: min(3, 5) = 3."},
  {"rows":[{"label":"value","cells":[5,3,7]},{"label":"min","cells":[5,3,3],"hl":[2],"indices":false}],"note":"push 7: min stays 3."},
  {"rows":[{"label":"value","cells":[5,3,7,2]},{"label":"min","cells":[5,3,3,2],"hl":[3],"indices":false}],"note":"push 2: new min 2. getMin() reads the top pair: O(1)."},
  {"rows":[{"label":"value","cells":[5,3,7]},{"label":"min","cells":[5,3,3],"ok":[2],"indices":false}],"note":"pop: the old min 3 is back automatically, with no search."}]}
```

## Queues and deques

```cpp
queue<int> q;            // FIFO
q.push(1); q.front(); q.back(); q.pop();

deque<int> d;            // double-ended: O(1) at both ends, O(1) random access
d.push_front(1); d.push_back(2); d.pop_front(); d.pop_back(); d[0];
```

`std::deque` is implemented as a sequence of fixed-size blocks, so both ends grow without shifting. It is the backbone of the sliding-window maximum (monotonic deque) and 0-1 BFS.

> [!KEY] Queue from two stacks
> Push onto `in`; when `out` is empty, pour all of `in` into `out` (reversing order), then pop from `out`. Each element moves at most once, so operations are amortized O(1).

## Circular queue (ring buffer)

> [!DEF] Ring buffer (circular queue)
> A queue stored in a fixed-size array whose front and back indices wrap around to 0 after the last slot, so it never shifts or reallocates elements.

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

```diagram
{"type":"array","title":"Circular queue, capacity 3","rows":[{"label":"buf","cells":["","",""]}],"note":"head = 0, count = 0",
 "steps":[
  {"rows":[{"label":"buf","cells":[1,"",""],"ok":[0]}],"pointers":[{"at":0,"label":"head"}],"note":"enqueue 1 at (0 + 0) % 3 = 0. count = 1."},
  {"rows":[{"label":"buf","cells":[1,2,""],"ok":[1]}],"pointers":[{"at":0,"label":"head"}],"note":"enqueue 2 at (0 + 1) % 3 = 1. count = 2."},
  {"rows":[{"label":"buf","cells":[1,2,3],"ok":[2]}],"pointers":[{"at":0,"label":"head"}],"note":"enqueue 3 at slot 2. count = 3: full."},
  {"rows":[{"label":"buf","cells":[1,2,3],"dim":[0]}],"pointers":[{"at":1,"label":"head"}],"note":"dequeue: head = 1, count = 2. Slot 0 is free; nothing is shifted."},
  {"rows":[{"label":"buf","cells":[4,2,3],"ok":[0]}],"pointers":[{"at":1,"label":"head = front"},{"at":0,"label":"rear"}],"note":"enqueue 4 at (1 + 2) % 3 = 0: it wraps around. front = 2, rear = 4, count = 3."}]}
```

> [!KEY]
> Storing `count` avoids the classic ambiguity of "head == tail" meaning both full and empty.

## Common pitfalls

> [!PITFALL] Empty containers
> Calling `top()` or `front()` on an empty container is undefined behaviour, not an exception. Check `empty()` first, especially on a closing bracket.

- Popping operands in the wrong order for `-` and `/`.
- `stack::pop()` returns void; read `top()` first.
- Using a `vector` as a queue with `erase(begin())`: O(n) per pop.

> [!DEEP] Under the hood
> - `std::stack` and `std::queue` are adapters over `std::deque` by default; `std::stack<int, std::vector<int>>` is often faster because a vector is one contiguous block.
> - `std::deque` keeps a "map" (array of pointers) to fixed-size blocks (512 bytes per block in libstdc++; libc++ uses 4096 bytes or 16 elements, whichever is larger). Push at either end fills the edge block or adds a new one, so element references stay valid on push_front/push_back, unlike a vector.
> - Two-stack queue, potential argument: let \( \Phi = 2 \times |\text{in}| \). A push costs 1 and adds 2 to \( \Phi \) (amortized 3); pouring k elements costs 2k and drops \( \Phi \) by 2k (amortized 0), so every operation is O(1) amortized.
> - Real ring buffers often use a power-of-two capacity and `index & (cap - 1)` instead of `%`, and keep head and tail as ever-growing counters (full when `tail - head == cap`). A single-producer single-consumer version needs only two atomics and no locks; it is the core of logging pipelines and audio buffers.

### Interview angle

> [!INTERVIEW]
> Stack signals: matching pairs, nested structure, "most recent", undo, and "next greater element" (monotonic stack, in the patterns file). Queue signals: level order, shortest steps in unweighted graphs, processing in arrival order. Design questions: min-stack, queue via stacks, circular buffer.

### Practice
- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) (Easy) - matching with a stack
- [Implement Queue using Stacks](https://leetcode.com/problems/implement-queue-using-stacks/) (Easy) - amortized O(1)
- [Min Stack](https://leetcode.com/problems/min-stack/) (Medium) - store min alongside
- [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) (Medium) - operand stack
- [Basic Calculator II](https://leetcode.com/problems/basic-calculator-ii/) (Medium) - precedence with a term stack
- [Design Circular Queue](https://leetcode.com/problems/design-circular-queue/) (Medium) - ring buffer

> [!REMEMBER]
> - Stack = most recent unresolved first (brackets, RPN, undo); queue = arrival order (BFS, buffers).
> - Min-stack stores (value, min so far); two stacks make a queue with amortized O(1).
> - Ring buffer: slot = (head + count) % capacity; keep count to tell full from empty.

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

> [!TLDR]
> A binary tree is a hierarchy where each node has at most two children. Depth-first traversals (pre, in, post) differ only in when you visit the node relative to its children; level order uses a queue. Most tree problems are "pick the traversal and decide what each call returns".

> [!DEF] Tree
> A hierarchical data structure of nodes joined by parent-child links: one node, the root, has no parent, every other node has exactly one parent, and there are no cycles. Nodes with no children are leaves.

> [!DEF] Binary tree
> A tree in which every node has at most two children, called the left child and the right child.

> [!DEF] Tree traversal
> A systematic walk that visits every node of a tree exactly once in a fixed order. Depth-first orders (preorder, inorder, postorder) go deep before wide; level order goes level by level.

> [!DEF] Level-order traversal
> A tree traversal that visits nodes level by level from the root down, left to right within a level, using a queue.
> *Example:* for root 1 with children 2 and 3, the order is 1, 2, 3.

## Why trees exist

Many things are hierarchical: file systems, HTML, org charts, expression parse trees. Trees also make search fast: balanced search trees, heaps and tries are all trees. Tree problems are the most common category in coding interviews after arrays.

## Intuition

> [!ANALOGY] An upside-down family tree
> One ancestor (the root) at the top, each person has children, and people with no children are leaves. There are no cycles: you cannot be your own ancestor.

## Terminology

- **Node, edge:** a tree with n nodes has exactly n - 1 edges.
- **Root:** the top node with no parent. **Leaf:** a node with no children.
- **Depth of a node:** number of edges from the root to it (root depth 0).
- **Height of a node:** number of edges on the longest path down to a leaf (leaf height 0). Height of the tree = height of the root.
- **Binary tree:** each node has at most two children, left and right.
- **Full:** every node has 0 or 2 children. **Complete:** all levels full except possibly the last, which is filled left to right (heaps). **Perfect:** all levels completely full, 2^(h+1) - 1 nodes.
- **Balanced:** heights of left and right subtrees differ by a small bound everywhere, giving height O(log n).

> [!PITFALL] Edges or nodes?
> Many LeetCode problems count nodes instead of edges ("maximum depth" of a single node is 1). Always confirm which convention before answering a height question.

```cpp
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};
```

## The four traversals

Example tree used throughout. Step through a preorder walk (blue = current path, green = already visited):

```diagram
{"type":"tree","title":"Preorder: root, left, right","root":{"label":"1","children":[{"label":"2","children":[{"label":"4"},{"label":"5"}]},{"label":"3","children":[null,{"label":"6"}]}]},
 "steps":[
  {"hl":["1"],"note":"Visit 1 first: the root comes before its subtrees."},
  {"hl":["1","2"],"ok":["1"],"note":"Go left: visit 2."},
  {"hl":["1","2","4"],"ok":["1","2"],"note":"Visit 4 (a leaf), then back up."},
  {"hl":["1","2","5"],"ok":["1","2","4"],"note":"2's right child: visit 5. The left subtree of 1 is done."},
  {"hl":["1","3"],"ok":["1","2","4","5"],"note":"Now 1's right subtree: visit 3."},
  {"hl":["1","3","6"],"ok":["1","2","4","5","3","6"],"note":"Visit 6. Preorder = 1 2 4 5 3 6."}]}
```

> [!DEF] Preorder traversal
> A depth-first tree traversal that visits a node before its subtrees: node, then left subtree, then right subtree.

> [!DEF] Inorder traversal
> A depth-first binary tree traversal that visits the left subtree, then the node, then the right subtree. On a tree that keeps smaller keys on the left and larger on the right, it yields the keys in sorted order.

> [!DEF] Postorder traversal
> A depth-first tree traversal that visits a node only after both of its subtrees: left subtree, right subtree, then the node. It suits computations that need the children's answers first.

| Traversal | Rule | Output on this tree |
|---|---|---|
| preorder | root, left, right | 1 2 4 5 3 6 |
| inorder | left, root, right | 4 2 5 1 3 6 |
| postorder | left, right, root | 4 5 2 6 3 1 |
| level order | by depth | [1] [2 3] [4 5 6] |

When to use which:

- **Preorder:** process a node before its children: copying or serialising a tree, passing information down (path sums).
- **Inorder:** on a BST, visits values in sorted order.
- **Postorder:** process children before the node: heights, subtree sums, deleting a tree. Any "compute from children's answers" problem.
- **Level order:** anything by level: level averages, right side view, minimum depth.

## Recursive traversals

> [!KEY]
> The three depth-first orders differ only in where the "visit" line sits.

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

```diagram
{"type":"tree","title":"Iterative inorder (blue = on the stack, green = visited)","root":{"label":"1","children":[{"label":"2","children":[{"label":"4"},{"label":"5"}]},{"label":"3","children":[null,{"label":"6"}]}]},
 "steps":[
  {"hl":["1","2","4"],"note":"Dive left pushing 1, 2, 4. stack [1 2 4], cur = null."},
  {"hl":["1","2"],"ok":["4"],"note":"Pop 4 and visit it; cur = 4.right = null. out: 4"},
  {"hl":["1"],"ok":["4","2"],"note":"Pop 2 and visit; cur = 5. stack [1]. out: 4 2"},
  {"hl":["1"],"ok":["4","2","5"],"note":"Dive: push 5; pop 5 and visit; cur = null. out: 4 2 5"},
  {"ok":["4","2","5","1"],"note":"Pop 1 and visit; cur = 3. stack []. out: 4 2 5 1"},
  {"ok":["4","2","5","1","3"],"note":"Dive: push 3; pop 3 and visit; cur = 6. out: 4 2 5 1 3"},
  {"ok":["4","2","5","1","3","6"],"note":"Push 6, pop and visit 6; cur = null and the stack is empty: done. out: 4 2 5 1 3 6"}]}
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

```diagram
{"type":"tree","title":"Level order with a size snapshot","root":{"label":"1","children":[{"label":"2","children":[{"label":"4"},{"label":"5"}]},{"label":"3","children":[null,{"label":"6"}]}]},
 "steps":[
  {"hl":["1"],"note":"queue [1], snapshot sz = 1: level 0 is [1]."},
  {"ok":["1"],"hl":["2","3"],"note":"Popping 1 pushed 2 and 3. queue [2 3], sz = 2: level 1 is [2 3]."},
  {"ok":["1","2","3"],"hl":["4","5","6"],"note":"Popping 2 and 3 pushed 4, 5, 6. queue [4 5 6], sz = 3: level 2."},
  {"ok":["1","2","3","4","5","6"],"note":"Leaves push nothing; the queue empties. Result [[1], [2, 3], [4, 5, 6]]."}]}
```

## Height and depth

```cpp
// Height counted in nodes (LeetCode "maximum depth"): 0 for empty, 1 for a single node.
int maxDepth(TreeNode* root) {
    if (!root) return 0;
    return 1 + max(maxDepth(root->left), maxDepth(root->right));
}
```

> [!KEY]
> Height is a postorder computation (needs children first). Depth is a preorder computation (pass `depth + 1` down to the children).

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

With `pre = [1 2 4 5 3 6]` and `in = [4 2 5 1 3 6]`:

```diagram
{"type":"tree","title":"Rebuilding from preorder + inorder","root":{"label":"1","children":[{"label":"2","children":[{"label":"4"},{"label":"5"}]},{"label":"3","children":[null,{"label":"6"}]}]},
 "steps":[
  {"hl":["1"],"dim":["2","3","4","5","6"],"note":"pre[0] = 1 is the root. In inorder it sits at index 3: left = [4 2 5], right = [3 6]."},
  {"ok":["1"],"hl":["2"],"dim":["3","4","5","6"],"note":"Next preorder value 2 roots the left part. Inorder [4 | 2 | 5]: left 4, right 5."},
  {"ok":["1","2","4","5"],"dim":["3","6"],"note":"4 and 5 become leaves (their ranges have one element)."},
  {"ok":["1","2","4","5"],"hl":["3"],"dim":["6"],"note":"Next preorder value 3 roots the right part [3 6]: left range empty, right is [6]."},
  {"ok":["1","2","3","4","5","6"],"note":"6 is a leaf. Each value is placed once with O(1) hash lookups: O(n)."}]}
```

> [!KEY]
> Inorder plus preorder (or postorder) uniquely defines a binary tree with distinct values. Preorder plus postorder alone does not, unless the tree is full.

## Common pitfalls

> [!PITFALL] Changing queue size
> In level order, using `q.size()` inside the for-condition while pushing children breaks the level boundary, because the size changes as you push. Snapshot it first.

- Forgetting the null check at the start of recursion.
- Confusing depth (from the root, top-down) with height (to the leaves, bottom-up), and edges vs nodes.
- Linear search in inorder when building: O(n^2). Use a hash map for O(n).

> [!DEEP] O(1)-space traversal and counting trees
> - **Morris traversal** (Joseph Morris, 1979) does inorder in O(n) time and O(1) extra space. For each node with a left child, find its inorder predecessor (rightmost node of the left subtree) and temporarily point that node's right pointer back to the current node (a "thread"). The second time you arrive via the thread, remove it, visit, and go right. The tree is restored at the end. Each edge is walked at most about three times.
> - **How many shapes?** The number of distinct binary tree shapes with n nodes is the Catalan number \( C_n = \frac{1}{n+1}\binom{2n}{n} \): 1, 1, 2, 5, 14, 42, ... This is also the answer to "unique BSTs with values 1..n".
> - **Recursion depth in practice:** a skewed tree of 1e5 nodes (a sorted insert into a plain BST) overflows the default stack with recursive DFS; iterative traversals or Morris avoid it.
> - **Serialisation:** preorder with explicit null markers ("1,2,#,#,3,#,#") uniquely encodes any binary tree, even with duplicate values, because the markers fix the shape.

### Interview angle

> [!INTERVIEW]
> Most tree questions are "choose the traversal and decide what each call returns". Say: "I will do a postorder DFS where each call returns the height of its subtree." Expect "do it iteratively" as a follow-up, and "what is the space?" (O(h), O(n) worst case for a skewed tree; BFS uses O(width)).

### Practice
- [Binary Tree Inorder Traversal](https://leetcode.com/problems/binary-tree-inorder-traversal/) (Easy) - do it iteratively
- [Binary Tree Preorder Traversal](https://leetcode.com/problems/binary-tree-preorder-traversal/) (Easy)
- [Binary Tree Postorder Traversal](https://leetcode.com/problems/binary-tree-postorder-traversal/) (Easy)
- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) (Easy) - postorder
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) (Medium) - BFS with size snapshot
- [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) (Medium)

> [!REMEMBER]
> - Pre/in/post differ only in where the visit happens; inorder of a BST is sorted.
> - Postorder when a node needs its children's answers; preorder when passing info down; BFS with a size snapshot for levels.
> - DFS space is O(h) (O(n) if skewed); BFS space is O(max width).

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

> [!TLDR]
> A binary search tree keeps every left subtree smaller and every right subtree larger, so search, insert and delete walk one root-to-leaf path: O(h). Inorder traversal is sorted. Balanced variants (AVL, red-black) keep h = O(log n); in C++ you use them as `std::set` and `std::map`.

> [!DEF] Binary search tree (BST)
> A binary tree that keeps keys ordered: for every node, all keys in its left subtree are smaller and all keys in its right subtree are larger. Search, insert and delete each walk one root-to-leaf path.

> [!DEF] Self-balancing binary search tree
> A binary search tree that restructures itself after inserts and deletes so its height stays O(log n) whatever the insertion order. AVL and red-black trees are the classic kinds; `std::set` and `std::map` are red-black trees.

> [!DEF] Inorder successor
> The node that comes immediately after a given node in inorder (sorted) order: the next larger key in a binary search tree. If the node has a right subtree, it is that subtree's leftmost node.

## Why BSTs exist

A sorted array gives O(log n) search but O(n) insert. A hash table gives O(1) average insert and search but no order. A binary search tree aims for both: O(log n) search, insert and delete, while keeping keys in sorted order (min, max, predecessor, range queries).

## Intuition

> [!ANALOGY] Binary search, frozen
> A BST is binary search frozen into a data structure. At each node you ask "smaller or larger?" and go left or right, discarding a whole subtree each step, exactly like halving the range in binary search.

## The BST property

For every node: all keys in its left subtree are smaller, and all keys in its right subtree are larger. This is about whole subtrees, not just the direct children.

```diagram
{"type":"tree","title":"Search for 6","root":{"label":"5","children":[{"label":"3","children":[{"label":"2"},{"label":"4"}]},{"label":"8","children":[{"label":"7","children":[{"label":"6"},null]},{"label":"9"}]}]},
 "steps":[
  {"hl":["5"],"note":"6 > 5: the whole left subtree (2, 3, 4) is discarded. Go right."},
  {"hl":["5","8"],"dim":["2","3","4"],"note":"6 < 8: discard 9. Go left."},
  {"hl":["5","8","7"],"dim":["2","3","4","9"],"note":"6 < 7: go left."},
  {"hl":["5","8","7","6"],"ok":["6"],"dim":["2","3","4","9"],"note":"Found after 4 comparisons = the depth of 6 plus one. Inserting 6 into a tree without it would follow the same path and hang a new leaf here."}]}
```

> [!KEY]
> Inorder of a valid BST is always sorted: here 2 3 4 5 6 7 8 9. Kth smallest, validation, and converting to a sorted list all follow from it.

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

Step through deleting 5 (two children) from the tree above:

```diagram
{"type":"tree","title":"Delete 5: replace with the inorder successor","root":{"label":"5","children":[{"label":"3","children":[{"label":"2"},{"label":"4"}]},{"label":"8","children":[{"label":"7","children":[{"label":"6"},null]},{"label":"9"}]}]},
 "steps":[
  {"hl":["5"],"note":"5 has two children: case 3. Its successor is the minimum of the right subtree."},
  {"hl":["5","8","7","6"],"ok":["6"],"note":"Start at 8, go left to 7, left to 6. 6 has no left child: successor = 6."},
  {"hl":["5","6"],"labels":{"5":"6"},"note":"Copy 6 into the root. Now 6 appears twice."},
  {"root":{"label":"5","children":[{"label":"3","children":[{"label":"2"},{"label":"4"}]},{"label":"8","children":[{"label":"7"},{"label":"9"}]}]},"labels":{"5":"6"},"ok":["5"],"note":"Delete the old 6 from the right subtree: it is a leaf (case 1), so 7.left = null. Inorder is still sorted: 2 3 4 6 7 8 9."}]}
```

## Validation

> [!PITFALL] Checking only parent and child
> Checking only `left->val < node->val < right->val` is wrong. Counter-example: root 5, left child 3, and 3 has right child 6. Every parent-child pair looks fine, but 6 sits in 5's left subtree.

```diagram
{"type":"tree","title":"Locally fine, globally invalid","root":{"label":"5","children":[{"label":"3","children":[null,{"label":"6","sub":"must be in (3, 5)","hl":true}]},{"label":"8"}]},
 "caption":"6 > 3 satisfies its parent, but it lives in 5's left subtree, so it must also be < 5. Passing the allowed range down catches it."}
```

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

```diagram
{"type":"tree","title":"Inserting 1, 2, 3, 4 in sorted order","root":{"label":"1","children":[null,{"label":"2","children":[null,{"label":"3","children":[null,{"label":"4","hl":true}]}]}]},
 "caption":"Every key goes right: a linked list in disguise with height n. The same keys inserted as 2, 1, 3, 4 give height 2."}
```

## Balanced BSTs (concept level)

> [!DEF] Tree rotation
> A constant-time local rewiring of a parent and one child in a binary search tree that swaps which of the two is higher, changing the tree's shape and heights while keeping the inorder order of keys unchanged.

Self-balancing trees restructure themselves after inserts and deletes so that h stays O(log n). The basic tool is a **rotation**: a local rewiring that changes the shape but keeps the inorder order.

```diagram
{"type":"tree","title":"Right rotation at y","root":{"label":"y","children":[{"label":"x","children":[{"label":"A"},{"label":"B"}]},{"label":"C"}]},
 "steps":[
  {"hl":["y","x"],"note":"Before: x is y's left child. Inorder: A x B y C."},
  {"root":{"label":"x","children":[{"label":"A"},{"label":"y","children":[{"label":"B"},{"label":"C"}]}]},"hl":["x","y"],"ok":["B"],"note":"After: x is the root and y its right child. Subtree B moves from x's right to y's left. Inorder is still A x B y C, but A rose one level and C sank one."}]}
```

> [!DEF] AVL tree
> A self-balancing binary search tree in which, at every node, the heights of the left and right subtrees differ by at most 1; rotations restore this after each update. Named after inventors Adelson-Velsky and Landis.

> [!DEF] Red-black tree
> A self-balancing binary search tree where each node is coloured red or black, no red node has a red child, and every path from a node down to a null child passes the same number of black nodes, which keeps height at most \( 2\log_2(n+1) \).

- **AVL tree:** at every node, the heights of the left and right subtrees differ by at most 1. Rebalances with rotations after each update. Very strictly balanced (height at most about 1.44 log n), so lookups are fast.
- **Red-black tree:** each node is red or black; no red node has a red child; every root-to-null path has the same number of black nodes. Height at most 2 log2(n + 1). Looser balance, fewer rotations on updates. This is what `std::map` and `std::set` use.

You will not be asked to implement either in a typical interview. Know that they guarantee O(log n) and how rotations preserve order.

> [!DEEP] Why the balance rules give O(log n)
> - **AVL:** let \( N(h) \) be the fewest nodes in an AVL tree of height h. The sparsest tree has subtrees of heights h-1 and h-2, so \( N(h) = N(h-1) + N(h-2) + 1 \), a Fibonacci recurrence. Hence \( N(h) \ge \varphi^{h} \) roughly, with \( \varphi \approx 1.618 \), giving \( h \le 1.44 \log_2 n \).
> - **Red-black:** every root-to-null path has the same number b of black nodes, and reds cannot be adjacent, so the longest path is at most 2b and the subtree holds at least \( 2^{b} - 1 \) nodes. That gives \( h \le 2\log_2(n+1) \).
> - **Trade-off:** AVL does more rotations on insert/delete but gives shorter paths for lookups; red-black needs at most 2 rotations per insert and 3 per delete (plus recolouring), which is why standard libraries prefer it.
> - **Other balanced trees:** treaps and skip lists balance by randomness (expected O(log n)); splay trees move each accessed key to the root (amortized O(log n), great for skewed access); B-trees and B+ trees put hundreds of keys per node so a lookup touches only 3-4 disk pages, which is why every database index uses them.
> - **`std::map` node cost:** about 32 bytes of overhead (three pointers plus colour) per entry, and each lookup is a chain of cache misses. A sorted `vector` with `lower_bound` (or `boost::flat_map`) is often faster when the data changes rarely.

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

> [!PITFALL] "O(log n)" without "if balanced"
> Claiming BST operations are O(log n) without saying "if balanced" is a red flag. A plain BST is O(h), and h can be n.

- Validating only parent-child pairs instead of full ranges.
- Using `int` bounds in validation when node values can be INT_MIN or INT_MAX.
- `multiset::erase(value)` deleting all copies.
- Dereferencing `prev(s.begin())` or `*s.end()`.

### Interview angle

> [!INTERVIEW]
> Typical asks: validate a BST, kth smallest (inorder with a counter), lowest common ancestor in a BST (walk down: if both keys are smaller, go left; both larger, go right; else this node), insert and delete. Mention that `std::map` is a red-black tree when justifying O(log n).

### Practice
- [Search in a Binary Search Tree](https://leetcode.com/problems/search-in-a-binary-search-tree/) (Easy)
- [Insert into a Binary Search Tree](https://leetcode.com/problems/insert-into-a-binary-search-tree/) (Medium)
- [Delete Node in a BST](https://leetcode.com/problems/delete-node-in-a-bst/) (Medium) - three cases
- [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) (Medium) - range bounds
- [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) (Medium) - inorder
- [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) (Medium)

> [!REMEMBER]
> - BST property is about whole subtrees; validate by passing a (lo, hi) range down.
> - Search/insert/delete are O(h); delete with two children copies the inorder successor.
> - Sorted inserts make a plain BST a list; balanced trees (std::set/map) guarantee O(log n).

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

> [!TLDR]
> A binary heap is a complete binary tree stored in an array where every parent beats its children, so the best item is always at index 0. Push sifts up and pop sifts down, both O(log n); building from n items is O(n). Use it whenever you repeatedly need the current min or max: top-k, merge k lists, Dijkstra, running median.

> [!DEF] Priority queue
> An abstract collection where every item has a priority and removal always returns the highest-priority item (smallest or largest), regardless of insertion order. A binary heap is the usual implementation.

> [!DEF] Complete binary tree
> A binary tree in which every level is completely full except possibly the last, and the last level is filled from left to right with no gaps. Its height is \( \lfloor \log_2 n \rfloor \).

> [!DEF] Binary heap
> A complete binary tree stored level by level in an array (no pointers) that satisfies the heap property, so the minimum (min-heap) or maximum (max-heap) sits at index 0.

> [!DEF] Heap property
> The ordering rule of a heap: every parent is less than or equal to its children (min-heap) or greater than or equal to them (max-heap). Siblings are not ordered relative to each other.

## Why heaps exist

Many problems repeatedly ask "give me the smallest (or largest) item" while items keep arriving: task schedulers, Dijkstra, merging k sorted lists, top-k, running median.

> [!KEY]
> A sorted array gives O(1) min but O(n) insert. A heap gives O(1) peek, O(log n) insert and O(log n) remove-min. It only keeps enough order to know the top, which is why it is cheaper than full sorting.

## Intuition: a company hierarchy

> [!ANALOGY] A company hierarchy
> In a min-heap, every manager is smaller than (ranks above) their direct reports. The CEO at the top is the overall minimum. Nobody cares how siblings compare to each other. When a new hire arrives, they start at the bottom and get promoted while smaller than their manager.

## Structure

A binary heap is a complete binary tree stored in an array with no pointers:

```diagram
{"type":"array","title":"The array [1, 3, 5, 7, 4] ...","rows":[{"label":"h","cells":[1,3,5,7,4],"hl":[1],"ok":[3,4]}],"pointers":[{"at":1,"label":"i = 1"}],
 "caption":"Children of index 1 are 2*1 + 1 = 3 and 2*1 + 2 = 4 (green); the parent of 3 or 4 is (i - 1) / 2 = 1."}
```

```diagram
{"type":"tree","title":"... is this tree (index under each node)","root":{"id":"i0","label":"1","sub":"0","children":[{"id":"i1","label":"3","sub":"1","hl":true,"children":[{"id":"i3","label":"7","sub":"3"},{"id":"i4","label":"4","sub":"4"}]},{"id":"i2","label":"5","sub":"2"}]},
 "caption":"Level by level, left to right, is exactly array order. That is why no pointers are needed."}
```

```text
parent(i) = (i - 1) / 2
left(i)   = 2i + 1
right(i)  = 2i + 2
```

> [!KEY] Heap property (min-heap)
> Every node is less than or equal to its children. So the minimum is at index 0. Because the tree is complete, its height is floor(log2 n).

## Sift up (insert)

> [!DEF] Sift up
> The heap repair step after an insert: repeatedly swap the new element with its parent while it beats the parent, so it rises to its correct level. O(log n).

Append the new value at the end, then swap it with its parent while it is smaller.

```diagram
{"type":"tree","title":"push 2 into [1, 3, 5, 7, 4]","root":{"id":"i0","label":"1","children":[{"id":"i1","label":"3","children":[{"id":"i3","label":"7"},{"id":"i4","label":"4"}]},{"id":"i2","label":"5","children":[{"id":"i5","label":"2"}]}]},
 "steps":[
  {"hl":["i5"],"note":"Append 2 at index 5 (the next free slot keeps the tree complete). Array: [1, 3, 5, 7, 4, 2]."},
  {"hl":["i2","i5"],"note":"Its parent (index 2) holds 5. 2 < 5, so swap."},
  {"hl":["i0","i2"],"labels":{"i2":"2","i5":"5"},"note":"2 is now at index 2: [1, 3, 2, 7, 4, 5]. Its parent (index 0) holds 1."},
  {"ok":["i0","i2"],"labels":{"i2":"2","i5":"5"},"note":"2 > 1: stop. At most height = floor(log2 n) swaps: O(log n)."}]}
```

## Sift down (pop)

> [!DEF] Sift down
> The heap repair step after the root is replaced: repeatedly swap the element with its better child (the smaller one in a min-heap) while that child beats it, so it sinks to its correct level. O(log n).

Move the last element to the root, shrink, then swap it with its smaller child while it is larger than that child.

```diagram
{"type":"tree","title":"pop from [1, 3, 2, 7, 4, 5]","root":{"id":"i0","label":"1","children":[{"id":"i1","label":"3","children":[{"id":"i3","label":"7"},{"id":"i4","label":"4"}]},{"id":"i2","label":"2","children":[{"id":"i5","label":"5"}]}]},
 "steps":[
  {"hl":["i0"],"note":"The answer is the root, 1. Remove it."},
  {"root":{"id":"i0","label":"5","children":[{"id":"i1","label":"3","children":[{"id":"i3","label":"7"},{"id":"i4","label":"4"}]},{"id":"i2","label":"2"}]},"hl":["i0"],"note":"Move the last element (5) to the root and shrink: [5, 3, 2, 7, 4]. The shape stays complete."},
  {"root":{"id":"i0","label":"5","children":[{"id":"i1","label":"3","children":[{"id":"i3","label":"7"},{"id":"i4","label":"4"}]},{"id":"i2","label":"2"}]},"hl":["i0","i2"],"note":"Children are 3 and 2; the smaller is 2. 5 > 2, so swap with it (swapping with 3 would put 3 above 2)."},
  {"root":{"id":"i0","label":"2","children":[{"id":"i1","label":"3","children":[{"id":"i3","label":"7"},{"id":"i4","label":"4"}]},{"id":"i2","label":"5"}]},"ok":["i0","i2"],"note":"[2, 3, 5, 7, 4]. Index 2 has no children (5 and 6 are out of range): stop."}]}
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

> [!DEF] Heapify
> Turning an unordered array into a heap in place, bottom-up: sift down every non-leaf node from the last one back to the root. It costs O(n), less than n separate pushes.

Building a heap by n pushes costs O(n log n). Bottom-up heapify is faster: sift down every non-leaf node, from index n/2 - 1 back to 0.

```diagram
{"type":"array","title":"Bottom-up heapify of [5, 3, 8, 1, 4] (min-heap)","rows":[{"label":"h","cells":[5,3,8,1,4]}],"note":"Leaves (indexes 2, 3, 4) are already heaps.",
 "steps":[
  {"rows":[{"label":"h","cells":[5,3,8,1,4],"dim":[2,3,4]}],"note":"n = 5, so start at n/2 - 1 = 1. Leaves need no work."},
  {"rows":[{"label":"h","cells":[5,3,8,1,4],"hl":[1],"ok":[3,4]}],"pointers":[{"at":1,"label":"i"}],"note":"i = 1 (value 3): children 1 and 4. The smaller, 1, beats 3: swap."},
  {"rows":[{"label":"h","cells":[5,1,8,3,4],"ok":[1]}],"pointers":[{"at":1,"label":"i"}],"note":"Subtree at index 1 is a heap: [1 over 3, 4]."},
  {"rows":[{"label":"h","cells":[5,1,8,3,4],"hl":[0],"ok":[1,2]}],"pointers":[{"at":0,"label":"i"}],"note":"i = 0 (value 5): children 1 and 8; swap with 1."},
  {"rows":[{"label":"h","cells":[1,5,8,3,4],"hl":[1],"ok":[3,4]}],"pointers":[{"at":1,"label":"5 sinks"}],"note":"5 keeps sinking: its children are 3 and 4; swap with 3."},
  {"rows":[{"label":"h","cells":[1,3,8,5,4],"ok":[0,1,2,3,4]}],"note":"Done: [1, 3, 8, 5, 4] is a min-heap. Only 3 swaps, because most nodes sit near the bottom."}]}
```

> [!MATH] Why heapify is O(n)
> Half the nodes are leaves (no work), a quarter can sink at most 1 level, an eighth at most 2, and so on:
>
> $$
> \sum_{h \ge 1} \frac{n}{2^{h+1}} \cdot h = \frac{n}{2} \sum_{h \ge 1} \frac{h}{2^{h}} = \frac{n}{2} \cdot 2 = n
> $$
>
> Here h is how far a node can sink and \( n/2^{h+1} \) is how many nodes can sink that far. Most nodes are near the bottom, where sifting down is cheap; pushing one by one instead sifts up from the bottom, where most nodes are, costing O(n log n).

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

> [!PITFALL] The backwards comparator
> With `less` (the default) the largest element is on top. Remember: comparator true means "a goes below b".

## Common heap techniques

- **Top k largest:** keep a min-heap of size k; push each element and pop when size exceeds k. The heap holds the k largest; its top is the kth largest. O(n log k).
- **Merge k sorted lists:** heap of the current head of each list. O(N log k).
- **Running median:** max-heap for the lower half, min-heap for the upper half, kept balanced.
- **No decrease-key in std::priority_queue:** push a new entry and skip stale ones when popped (lazy deletion). This is the standard Dijkstra trick.

> [!DEEP] Beyond the binary heap
> - **d-ary heaps:** with d children per node, height drops to \( \log_d n \), so push is cheaper, but pop compares d children per level. A 4-ary heap is often faster than binary in practice because the children sit in one cache line.
> - **Decrease-key matters for Dijkstra:** with a binary heap Dijkstra is O((V + E) log V). Fibonacci heaps (Fredman and Tarjan, 1984) give O(1) amortized decrease-key and O(log n) amortized pop, so Dijkstra becomes O(E + V log V), but their constants are large; pairing heaps are the practical compromise.
> - **Lazy deletion cost:** with duplicates the heap can hold up to E entries, so pops cost O(log E) = O(log V) since E < V^2. Same asymptotics, simpler code.
> - **Indexed heap:** store each key's position in a side array so decrease-key can sift up in O(log n); used when E is huge and memory matters.
> - **Heap sort's weakness** is memory access: sift-down jumps from i to 2i + 1, so for large n almost every level is a cache miss, which is why it loses to quicksort and merge sort in practice despite O(1) space.

## Common pitfalls

> [!PITFALL] Wrong heap for top-k
> Using a max-heap of size k for "k largest" evicts the wrong element. You want a min-heap of size k so the smallest of the current top k is the one evicted.

- Expecting `priority_queue` to be a min-heap by default. It is a max-heap.
- Iterating a heap expecting sorted order. Only the top is guaranteed.
- Calling `top()` on an empty heap.

### Interview angle

> [!INTERVIEW]
> "Kth largest", "k closest", "top k frequent", "merge k sorted", "schedule by earliest deadline": all heap signals. Explain why the heap size is k and give O(n log k). For kth largest also mention quickselect (O(n) average) as an alternative.

### Practice
- [Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) (Easy) - basic max-heap
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - size-k min-heap
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (Medium) - count then heap
- [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) (Medium) - custom comparator
- [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) (Hard) - heap of heads
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) (Hard) - two heaps

> [!REMEMBER]
> - Array heap: parent (i - 1) / 2, children 2i + 1 and 2i + 2; the root is the min (or max).
> - Push = append + sift up; pop = move last to root + sift down toward the smaller child; both O(log n). Heapify is O(n).
> - `priority_queue` is a max-heap by default; for k largest keep a size-k min-heap: O(n log k).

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

> [!TLDR]
> A graph is vertices plus edges; store it as an adjacency list by default (O(V + E) space). BFS explores outward ring by ring with a queue, so the first time it reaches a vertex is along a shortest path in an unweighted graph. Mark vertices visited when you enqueue them; the whole search is O(V + E).

> [!DEF] Graph
> A data structure made of a set of vertices (things) and a set of edges, each edge connecting a pair of vertices (a relationship between them). V is the number of vertices and E the number of edges.
> *Example:* cities as vertices and roads as edges.

> [!DEF] Adjacency list
> A graph representation that stores, for each vertex, a list of the vertices it has an edge to. It takes O(V + E) space and lists a vertex's neighbours in time proportional to how many it has.
> *Example:* `adj[1] = {0, 3, 4}`.

> [!DEF] Adjacency matrix
> A graph representation as a V x V table where cell (u, v) records whether (or with what weight) an edge goes from u to v. Edge checks are O(1) but it always costs O(V^2) space.

> [!DEF] Breadth-first search (BFS)
> A graph traversal that starts at a source and visits vertices in order of their distance in edges from it, all at distance 1, then all at distance 2, and so on, using a FIFO queue. In an unweighted graph it finds shortest paths.

## Why graphs exist

A graph models things (vertices) and relationships between them (edges): roads between cities, friendships, course prerequisites, web links, states in a puzzle. Trees and linked lists are special graphs. Once you can see a problem as a graph, a small set of algorithms solves a huge range of problems.

## Vocabulary

> [!DEF] Directed graph
> A graph whose edges have a direction: an edge u -> v lets you go from u to v but not back. Edges in an undirected graph work both ways.
> *Example:* "A follows B" on a social network.

> [!DEF] Weighted graph
> A graph in which every edge carries a number (its weight), such as a distance, time or cost; the length of a path is the sum of its edge weights rather than its number of edges.

> [!DEF] Directed acyclic graph (DAG)
> A directed graph with no cycles: following edge directions, you can never return to a vertex you started from. So its vertices can be listed in an order where every edge points forward (a topological order).
> *Example:* course prerequisites.

- **Vertex (node)** and **edge**. Usually V vertices and E edges.
- **Undirected:** edge u-v works both ways (friendship). **Directed:** u -> v only (follows, prerequisites).
- **Weighted:** each edge has a cost (distance, time). **Unweighted:** every edge counts as 1.
- **Degree:** number of edges at a vertex. In directed graphs, in-degree (incoming) and out-degree (outgoing). In an undirected graph, the sum of degrees is 2E (each edge counted at both ends).
- **Path, cycle:** a sequence of edges; a cycle returns to its start. A **DAG** is a directed acyclic graph.
- **Connected:** every vertex reachable from every other (undirected). **Component:** a maximal connected piece.
- **Sparse vs dense:** E close to V is sparse; E close to V^2 is dense.

## Representations

One undirected graph, three ways to store it. Edge list: (0,1) (0,2) (1,3) (1,4) (2,4).

```diagram
{"type":"graph","title":"The graph","nodes":[{"id":"0","x":0,"y":0},{"id":"1","x":1.5,"y":0},{"id":"3","x":3,"y":0},{"id":"2","x":0,"y":1.5},{"id":"4","x":1.5,"y":1.5}],
 "edges":[{"from":"0","to":"1"},{"from":"1","to":"3"},{"from":"0","to":"2"},{"from":"1","to":"4"},{"from":"2","to":"4"}]}
```

```diagram
{"type":"array","title":"Adjacency list: adj[u] = neighbours of u","rows":[{"label":"0","cells":[1,2],"indices":false},{"label":"1","cells":[0,3,4],"hl":[0,1,2],"indices":false},{"label":"2","cells":[0,4],"indices":false},{"label":"3","cells":[1],"indices":false},{"label":"4","cells":[1,2],"indices":false}],
 "caption":"Each undirected edge appears twice (once per end), so the total length is 2E. Iterating the neighbours of 1 touches exactly deg(1) = 3 cells."}
```

```diagram
{"type":"matrix","title":"Adjacency matrix: m[u][v] = 1 if u-v is an edge","rows":["0","1","2","3","4"],"cols":["0","1","2","3","4"],
 "values":[[0,1,1,0,0],[1,0,0,1,1],[1,0,0,0,1],[0,1,0,0,0],[0,1,1,0,0]],"hl":[[1,3],[3,1]],
 "caption":"Symmetric for undirected graphs. Checking an edge is one lookup, but V^2 cells are stored even when most are 0."}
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

> [!ANALOGY] Ripples in a pond
> Drop a stone in a pond. Ripples spread outward one ring at a time. BFS visits all vertices at distance 1, then all at distance 2, and so on.

> [!KEY]
> Because BFS explores in order of distance, the first time it reaches a vertex is via a shortest path (counting edges). The ring-by-ring order comes from a queue: vertices discovered earlier are processed earlier.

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

BFS from 0 on the graph above (blue = in the queue, green = popped and finished, label = dist):

```diagram
{"type":"graph","title":"BFS from 0","nodes":[{"id":"0","x":0,"y":0},{"id":"1","x":1.5,"y":0},{"id":"3","x":3,"y":0},{"id":"2","x":0,"y":1.5},{"id":"4","x":1.5,"y":1.5}],
 "edges":[{"from":"0","to":"1"},{"from":"1","to":"3"},{"from":"0","to":"2"},{"from":"1","to":"4"},{"from":"2","to":"4"}],
 "steps":[
  {"hl":["0"],"notes":{"0":"d=0"},"note":"Init: dist[0] = 0. queue [0]."},
  {"done":["0"],"hl":["1","2"],"hlEdges":[["0","1"],["0","2"]],"notes":{"0":"d=0","1":"d=1","2":"d=1"},"note":"Pop 0: discover 1 and 2 at distance 1, marking them as they are pushed. queue [1, 2]."},
  {"done":["0","1"],"hl":["2","3","4"],"hlEdges":[["0","1"],["0","2"],["1","3"],["1","4"]],"notes":{"0":"d=0","1":"d=1","2":"d=1","3":"d=2","4":"d=2"},"note":"Pop 1: 0 is already seen; 3 and 4 are new at distance 2. queue [2, 3, 4]."},
  {"done":["0","1","2"],"hl":["3","4"],"hlEdges":[["0","1"],["0","2"],["1","3"],["1","4"]],"notes":{"0":"d=0","1":"d=1","2":"d=1","3":"d=2","4":"d=2"},"note":"Pop 2: 0 and 4 are already seen, so nothing is pushed. 4 is not enqueued twice. queue [3, 4]."},
  {"done":["0","1","2","3"],"hl":["4"],"hlEdges":[["0","1"],["0","2"],["1","3"],["1","4"]],"notes":{"0":"d=0","1":"d=1","2":"d=1","3":"d=2","4":"d=2"},"note":"Pop 3: neighbour 1 already seen. queue [4]."},
  {"done":["0","1","2","3","4"],"hlEdges":[["0","1"],["0","2"],["1","3"],["1","4"]],"notes":{"0":"d=0","1":"d=1","2":"d=1","3":"d=2","4":"d=2"},"note":"Pop 4: all neighbours seen. queue []. dist = [0, 1, 1, 2, 2]; highlighted edges form the BFS (shortest-path) tree."}]}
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

> [!DEEP] Why BFS is correct, and when it is not enough
> - **Invariant:** at every moment the queue holds vertices with distances d, d, ..., d, d+1, ..., d+1: at most two consecutive values, in non-decreasing order. Popping a vertex at distance d can only push vertices at d + 1 to the back, so the invariant survives. Hence vertices are finalised in order of distance, and the first discovery of v uses a shortest path (by induction on distance).
> - **0-1 BFS** keeps the same "two values" invariant with a deque: a 0-edge keeps distance d, so it goes to the front. It is Dijkstra specialised to weights {0, 1}, in O(V + E).
> - **Bidirectional BFS:** search from both source and target and stop when the frontiers meet. With branching factor b and distance d, that explores about \( 2b^{d/2} \) states instead of \( b^d \), a huge win in word-ladder-style state spaces.
> - **Implicit graphs:** in puzzle problems you never build adj; neighbours are generated on the fly from the state (a string, a board, a bitmask), and `visited` is a hash set of states.
> - **Memory:** BFS holds a whole frontier, which on a wide graph can be O(V); iterative deepening DFS trades extra time for O(d) memory when the frontier is too large.

## Common pitfalls

> [!PITFALL] Marking visited on pop
> Marking visited when popping instead of when pushing lets a vertex be enqueued many times (once per already-discovered neighbour), blowing up time and memory. Mark it the moment you push it.

- Forgetting the graph might be disconnected: some vertices stay at -1.
- Adding only one direction for an undirected edge.
- Using BFS for weighted shortest paths.

### Interview angle

> [!INTERVIEW]
> "Minimum number of steps/moves/transformations" in an unweighted setting is the classic BFS signal (word ladder, knight moves, open the lock). Say: "Each state is a vertex, each move an edge, all edges cost 1, so BFS gives the shortest path in O(V + E)."

### Practice
- [Find if Path Exists in Graph](https://leetcode.com/problems/find-if-path-exists-in-graph/) (Easy) - build the list, BFS
- [Find the Town Judge](https://leetcode.com/problems/find-the-town-judge/) (Easy) - in-degree and out-degree
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - BFS on a grid
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) (Medium) - multi-source BFS
- [Shortest Path in Binary Matrix](https://leetcode.com/problems/shortest-path-in-binary-matrix/) (Medium) - 8-direction BFS distances

> [!REMEMBER]
> - Default to an adjacency list: O(V + E) space; build it from the edge list (both directions if undirected).
> - BFS = queue + mark on push; first discovery is a shortest path in edge count; O(V + E).
> - Weighted edges need Dijkstra; weights 0/1 need 0-1 BFS with a deque.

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

> [!TLDR]
> DFS goes as deep as possible, then backtracks, marking vertices so nothing is explored twice: O(V + E). It counts connected components (outer loop over all vertices), detects directed cycles with white/gray/black colours, and floods grids, which are graphs whose neighbours come from direction arrays.

> [!DEF] Depth-first search (DFS)
> A graph traversal that follows one path as far as it can, then backs up to the most recent vertex with an unexplored edge and continues from there, marking vertices so none is explored twice. It uses recursion or an explicit stack.

> [!DEF] Connected component
> A largest possible group of vertices in an undirected graph in which every vertex can reach every other; no edge leaves the group. A graph is connected when it has exactly one component.

> [!DEF] Implicit graph
> A graph that is never stored as lists or a matrix: a vertex's neighbours are generated on demand by a rule, such as the 4 adjacent cells of a grid or the states one move away in a puzzle.

## Why DFS exists

> [!DEF] Backtracking
> A search technique that builds a solution one choice at a time and, as soon as a partial solution cannot lead to a valid answer or a branch is fully explored, undoes the last choice and tries the next option. It is depth-first search over a tree of choices.
> *Example:* generating all subsets by choosing "include" or "skip" for each element.

BFS answers "how far". DFS answers "what is reachable, and what is the structure": connected components, cycles, topological order, paths, and anything where you explore one possibility fully before trying the next (backtracking is DFS over choices).

## Intuition: exploring a maze with a ball of string

> [!ANALOGY] A maze, a ball of string and chalk
> Walk down a corridor as far as you can. At a dead end, follow the string back to the last junction with an unexplored corridor and take it. Chalk-mark every junction you visit so you never re-explore it. That is DFS: go deep, backtrack, and keep a visited set.

## Recursive DFS

```cpp
void dfs(int u, const vector<vector<int>>& adj, vector<bool>& visited) {
    visited[u] = true;
    for (int v : adj[u])
        if (!visited[v]) dfs(v, adj, visited);
}
```

O(V + E) time with an adjacency list, O(V) space (visited array plus recursion depth up to V).

Step through recursive DFS from 0 on the graph from the BFS lesson, with `adj[0] = {1, 2}`, `adj[1] = {0, 3, 4}`, `adj[2] = {0, 4}`, `adj[3] = {1}`, `adj[4] = {1, 2}` (blue = on the call stack, green = finished):

```diagram
{"type":"graph","title":"Recursive DFS from 0","nodes":[{"id":"0","x":0,"y":0},{"id":"1","x":1.5,"y":0},{"id":"3","x":3,"y":0},{"id":"2","x":0,"y":1.5},{"id":"4","x":1.5,"y":1.5}],
 "edges":[{"from":"0","to":"1"},{"from":"1","to":"3"},{"from":"0","to":"2"},{"from":"1","to":"4"},{"from":"2","to":"4"}],
 "steps":[
  {"hl":["0"],"notes":{"0":"1st"},"note":"dfs(0). Call stack: [0]."},
  {"hl":["0","1"],"hlEdges":[["0","1"]],"notes":{"0":"1st","1":"2nd"},"note":"First neighbour of 0 is 1: go deep. Stack: [0, 1]."},
  {"hl":["0","1","3"],"hlEdges":[["0","1"],["1","3"]],"notes":{"0":"1st","1":"2nd","3":"3rd"},"note":"From 1: 0 is visited, so go to 3. Stack: [0, 1, 3]."},
  {"hl":["0","1"],"done":["3"],"hlEdges":[["0","1"],["1","3"]],"notes":{"0":"1st","1":"2nd","3":"3rd"},"note":"3's only neighbour is visited: dead end, backtrack to 1."},
  {"hl":["0","1","4"],"done":["3"],"hlEdges":[["0","1"],["1","3"],["1","4"]],"notes":{"0":"1st","1":"2nd","3":"3rd","4":"4th"},"note":"Next neighbour of 1 is 4. Stack: [0, 1, 4]."},
  {"hl":["0","1","4","2"],"done":["3"],"hlEdges":[["0","1"],["1","3"],["1","4"],["4","2"]],"notes":{"0":"1st","1":"2nd","3":"3rd","4":"4th","2":"5th"},"note":"From 4: 1 visited, go to 2. Stack depth 4: the deepest point."},
  {"done":["0","1","2","3","4"],"hlEdges":[["0","1"],["1","3"],["1","4"],["4","2"]],"notes":{"0":"1st","1":"2nd","3":"3rd","4":"4th","2":"5th"},"note":"2's neighbours are all visited; everything unwinds. When 0 finally checks 2, it is already visited. Highlighted edges form the DFS tree."}]}
```

> [!KEY]
> Compare with BFS on the same graph: BFS reached 2 second (distance 1), DFS reached it last via a long detour. DFS order says nothing about distance.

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

> [!PITFALL]
> The outer loop matters: a single DFS from vertex 0 only sees 0's component.

## Visited states: white, gray, black

For cycle detection in directed graphs, a boolean visited is not enough. Use three states:

- **White (0):** not yet discovered.
- **Gray (1):** on the current recursion path (started, not finished).
- **Black (2):** fully finished; all descendants explored.

> [!DEF] Back edge
> In a depth-first search of a directed graph, an edge from the current vertex to one of its ancestors that is still on the current path. A directed graph has a cycle exactly when a DFS over all its vertices finds a back edge.

> [!KEY]
> An edge to a gray vertex points back to an ancestor on the current path: a back edge, meaning a cycle. An edge to a black vertex is safe; that vertex was fully explored with no cycle through it.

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

Step through edges 0->1, 1->2, 2->0, and 0->3 (blue = gray, green = black, plain = white):

```diagram
{"type":"graph","title":"Directed cycle: 0 -> 1 -> 2 -> 0","nodes":[{"id":"0","x":0,"y":1},{"id":"1","x":1.5,"y":0},{"id":"2","x":3,"y":1},{"id":"3","x":0,"y":2.5}],
 "edges":[{"from":"0","to":"1","directed":true},{"from":"1","to":"2","directed":true},{"from":"2","to":"0","directed":true},{"from":"0","to":"3","directed":true}],
 "steps":[
  {"hl":["0"],"notes":{"0":"gray"},"note":"visit 0: colour it gray (on the current path)."},
  {"hl":["0","1"],"hlEdges":[["0","1"]],"notes":{"0":"gray","1":"gray"},"note":"0 -> 1: 1 is white, recurse. Path: 0, 1."},
  {"hl":["0","1","2"],"hlEdges":[["0","1"],["1","2"]],"notes":{"0":"gray","1":"gray","2":"gray"},"note":"1 -> 2: white, recurse. Path: 0, 1, 2."},
  {"hl":["0","1","2"],"hlEdges":[["0","1"],["1","2"],["2","0"]],"notes":{"0":"gray","1":"gray","2":"gray"},"note":"2 -> 0: 0 is gray, an ancestor on the current path. Back edge: cycle found, return true. (0 -> 3 is never needed.)"}]}
```

Now edges 0->1, 0->2, 1->2 (no cycle, a diamond):

```diagram
{"type":"graph","title":"Diamond: no cycle","nodes":[{"id":"0","x":0,"y":1},{"id":"1","x":1.5,"y":0},{"id":"2","x":3,"y":1}],
 "edges":[{"from":"0","to":"1","directed":true},{"from":"0","to":"2","directed":true},{"from":"1","to":"2","directed":true}],
 "steps":[
  {"hl":["0"],"notes":{"0":"gray"},"note":"visit 0: gray."},
  {"hl":["0","1"],"hlEdges":[["0","1"]],"notes":{"0":"gray","1":"gray"},"note":"0 -> 1: white, recurse."},
  {"hl":["0","1","2"],"hlEdges":[["0","1"],["1","2"]],"notes":{"0":"gray","1":"gray","2":"gray"},"note":"1 -> 2: white, recurse."},
  {"hl":["0","1"],"done":["2"],"hlEdges":[["0","1"],["1","2"]],"notes":{"0":"gray","1":"gray","2":"black"},"note":"2 has no out-edges: finished, black."},
  {"hl":["0"],"done":["1","2"],"hlEdges":[["0","1"],["1","2"]],"notes":{"0":"gray","1":"black","2":"black"},"note":"1 is finished: black."},
  {"done":["0","1","2"],"hlEdges":[["0","1"],["1","2"],["0","2"]],"notes":{"0":"black","1":"black","2":"black"},"note":"0 -> 2: 2 is black, so it is safe, not a cycle. 0 finishes. No cycle."}]}
```

> [!PITFALL] Boolean visited in directed graphs
> With only a boolean visited, the edge 0->2 in the diamond would look like a cycle. That is why black exists: "visited" must distinguish "still on my path" from "finished earlier".

> [!DEF] Union-find (disjoint set union)
> A data structure that tracks which items belong to the same group, supporting "merge two groups" and "are these two in the same group?" in nearly O(1) amortized time each.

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

```diagram
{"type":"matrix","title":"Number of islands on a 3 x 3 grid","rows":["r0","r1","r2"],"cols":["c0","c1","c2"],"values":[[1,1,0],[0,0,1],[0,1,1]],"note":"Scan row by row.",
 "steps":[
  {"hl":[[0,0]],"note":"Scan reaches (0,0) = 1: new island, count = 1. Start sinking."},
  {"values":[[0,0,0],[0,0,1],[0,1,1]],"hl":[[0,0],[0,1]],"note":"sink turns (0,0) and its land neighbour (0,1) into 0. Island 1 is gone."},
  {"values":[[0,0,0],[0,0,1],[0,1,1]],"hl":[[1,2]],"note":"Scan continues over zeros until (1,2) = 1: count = 2."},
  {"values":[[0,0,0],[0,0,0],[0,0,0]],"hl":[[1,2],[2,2],[2,1]],"note":"sink spreads (1,2) -> (2,2) -> (2,1). The rest of the scan sees only water: 2 islands."}]}
```

O(R * C) time: each cell is sunk at most once and checked from at most 4 neighbours.

> [!PITFALL] Mutating input and deep recursion
> Overwriting the grid saves memory but mutates input. Ask first, or use a separate `visited` array. On a 1000 x 1000 all-land grid, recursion depth can reach 1e6 and overflow the stack: use BFS or an iterative stack for large grids.

## BFS or DFS?

| Need | Use |
|---|---|
| Shortest path, unweighted | BFS |
| Reachability, components, flood fill | either (DFS is shorter to write) |
| Cycle detection (directed) | DFS with 3 colours (or Kahn's algorithm) |
| Topological order | DFS postorder reversed, or Kahn's BFS |
| Explore all paths / choices | DFS (backtracking) |
| Very deep graphs | BFS or iterative DFS |

> [!DEEP] What DFS timestamps reveal
> - **Edge classification** (directed DFS): a *tree* edge discovers a white vertex; a *back* edge goes to a gray ancestor (cycle); a *forward* edge goes to a black descendant; a *cross* edge goes to a black vertex in another branch. In undirected DFS only tree and back edges exist.
> - **Topological order:** in a DAG, the reverse of finishing order is a valid topological sort, because every edge u -> v has v finishing before u.
> - **Low-link values** (Tarjan, 1972): record each vertex's discovery time and the earliest discovery time reachable through one back edge from its subtree. This single DFS finds bridges, articulation points and strongly connected components in O(V + E).
> - **Iterative DFS with colours:** the simple "mark on pop" stack version does not know when a vertex finishes, so it cannot colour black. For cycle detection or postorder iteratively, push (vertex, next-neighbour-index) frames and pop a frame only when its neighbours are exhausted; that is an exact simulation of recursion.

## Common pitfalls

- Forgetting the outer loop over all vertices, so disconnected parts are missed.
- Using a boolean visited for directed cycle detection.
- In undirected cycle detection, treating the parent edge as a cycle.
- Recursion depth overflow on big grids or path-like graphs.
- Bounds check after the array access instead of before.

### Interview angle

> [!INTERVIEW]
> Expect grid problems (islands, flood fill, surrounded regions) and dependency problems (course schedule: directed cycle detection). State the graph model explicitly: "Cells are vertices, adjacent land cells share an edge, so islands are connected components."

### Practice
- [Flood Fill](https://leetcode.com/problems/flood-fill/) (Easy) - grid DFS
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - components on a grid
- [Max Area of Island](https://leetcode.com/problems/max-area-of-island/) (Medium) - DFS returns a size
- [Number of Provinces](https://leetcode.com/problems/number-of-provinces/) (Medium) - components from a matrix
- [Course Schedule](https://leetcode.com/problems/course-schedule/) (Medium) - directed cycle detection
- [Clone Graph](https://leetcode.com/problems/clone-graph/) (Medium) - DFS with a map old -> new

> [!REMEMBER]
> - DFS: go deep, backtrack, mark visited; O(V + E). Loop over all vertices to count components.
> - Directed cycle = edge to a gray (on-path) vertex; black vertices are finished and safe.
> - Grids are implicit graphs: direction arrays + bounds check first; prefer BFS/iterative for huge grids.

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

> [!TLDR]
> A trie stores strings letter by letter along root-to-node paths, so words with a common prefix share nodes. Insert, search and prefix queries cost O(L) for a word of length L, no matter how many words are stored. An `isEnd` flag separates real words from mere prefixes; the price is memory.

> [!DEF] Trie (prefix tree)
> A tree for storing strings in which each edge is labelled with one character, so every path from the root spells a prefix and strings that share a prefix share those nodes. Lookups take time proportional to the string's length.
> *Example:* "app" and "apple" share the path a -> p -> p.

> [!DEF] Prefix
> A string formed by the first k characters of another string, for some k from 0 up to its full length.
> *Example:* "", "a", "ap" and "app" are prefixes of "app".

> [!DEF] End-of-word flag
> A boolean stored in a trie node that is true only if some inserted word ends exactly at that node, distinguishing stored words from paths that are merely prefixes of longer words.

## Why tries exist

A hash set answers "is this exact word present?" in O(L). It cannot efficiently answer "is any word starting with `app`?" or "list all words with this prefix" without scanning every word.

> [!KEY]
> A trie stores strings by sharing common prefixes, so any prefix query costs O(length of prefix), independent of how many words are stored.

## Intuition: autocomplete

> [!ANALOGY] Autocomplete
> As you type "a", "ap", "app", your phone narrows the suggestions. Each typed letter moves one step down a tree where each edge is a letter. Every path from the root spells a prefix; nodes marked "end" complete a real word.

## Structure

Inserting "app", "apple", "bat", then running queries (green = a node where a word ends, grey = not created yet):

```diagram
{"type":"tree","title":"Trie of app, apple, bat","root":{"id":"r","label":"root","children":[
  {"id":"a1","label":"a","children":[{"id":"p1","label":"p","children":[{"id":"p2","label":"p","sub":"end","children":[{"id":"l","label":"l","children":[{"id":"e","label":"e","sub":"end"}]}]}]}]},
  {"id":"b","label":"b","children":[{"id":"a2","label":"a","children":[{"id":"t","label":"t","sub":"end"}]}]}]},
 "steps":[
  {"hl":["r","a1","p1","p2"],"ok":["p2"],"dim":["l","e","b","a2","t"],"note":"insert \"app\": create a, p, p and mark the last p as end."},
  {"hl":["r","a1","p1","p2","l","e"],"ok":["p2","e"],"dim":["b","a2","t"],"note":"insert \"apple\": reuse a, p, p (shared prefix), create l, e, mark e."},
  {"hl":["r","b","a2","t"],"ok":["p2","e","t"],"note":"insert \"bat\": a new branch from the root."},
  {"hl":["r","a1","p1"],"ok":["p2","e","t"],"note":"search \"ap\": the path exists but p is not an end node, so false. startsWith \"ap\" only needs the path: true."},
  {"hl":["r","a1","p1","p2"],"ok":["p2","e","t"],"note":"search \"app\": path exists and isEnd is true: true."},
  {"hl":["r","a1","p1","p2","l","e"],"ok":["p2","e","t"],"note":"search \"apples\": after e there is no child 's', walk returns nullptr: false. startsWith \"c\": the root has no 'c' child: false."}]}
```

> [!KEY] The end flag
> "app" and "apple" share the nodes a, p, p. Each node holds up to 26 child links (lowercase letters) and an `isEnd` flag. The flag matters: "ap" is a valid path but not a stored word.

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

The stepper above walks these operations; here they are in one table for review:

| Operation | Walk | Result |
|---|---|---|
| search "ap" | a -> p, isEnd false | false |
| startsWith "ap" | a -> p exists | true |
| search "app" | a -> p -> p, isEnd true | true |
| search "apples" | after e, child 's' missing | false |
| startsWith "c" | root has no 'c' | false |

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

> [!DEEP] Compressed and production tries
> - **Radix (Patricia) trees** merge chains of single-child nodes into one edge labelled with a whole substring ("pple"), so the node count is at most about twice the number of words. Linux's routing tables and many key-value stores use variants; the Adaptive Radix Tree (Leis et al., 2013) switches node layouts (4, 16, 48, 256 children) by fan-out to stay cache-friendly.
> - **Double-array tries** pack all child arrays into two integer arrays (base and check) for compact, fast lookups; widely used in tokenisers and morphological analysers.
> - **Ternary search trees** store one character per node with less/equal/greater children: far less memory than 26-way nodes, at the cost of O(L + log n) lookups.
> - **Aho-Corasick** (1975) adds failure links to a trie of patterns, turning it into an automaton that finds all occurrences of all patterns in one O(text + matches) pass; it powers `grep -F` with many patterns and intrusion detection.
> - **Suffix tries/trees/automata** index every suffix of a text for substring queries; the suffix automaton has O(n) states and builds in O(n).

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

> [!PITFALL] Forgetting isEnd
> Without the end flag, every prefix of a stored word is reported as a word: inserting "apple" would make search("app") true.

- Using `ch - 'a'` when input can contain uppercase letters or other characters.
- Recreating nodes that already exist on insert, losing earlier words.
- Underestimating memory when the alphabet or number of words is large.

### Interview angle

> [!INTERVIEW]
> Signals: "prefix", "starts with", "autocomplete", "dictionary of words" combined with search on a board, or many queries against a fixed word list. Be ready to justify trie over hash set by the prefix queries, and to discuss memory.

### Practice
- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) (Medium)
- [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) (Medium) - wildcard DFS
- [Replace Words](https://leetcode.com/problems/replace-words/) (Medium) - shortest root prefix
- [Longest Word in Dictionary](https://leetcode.com/problems/longest-word-in-dictionary/) (Medium) - every prefix must be a word
- [Word Search II](https://leetcode.com/problems/word-search-ii/) (Hard) - trie + grid DFS

> [!REMEMBER]
> - Each root-to-node path spells a prefix; shared prefixes share nodes.
> - search needs the path AND isEnd; startsWith needs only the path. Both O(L).
> - 26-pointer nodes are about 208 bytes each: use maps, compression or a node pool when memory matters.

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

> [!TLDR]
> An integer is a row of 32 or 64 switches, and bitwise operators flip, test or combine the whole row in one instruction. A few identities (`x & (x - 1)`, `x & -x`, `a ^ a = 0`) answer power-of-two, bit-count and "find the single one" questions in O(1) space, and an int mask is the cheapest way to represent a subset of up to ~20 items.

> [!DEF] Bit
> A binary digit, 0 or 1: the smallest unit of data. A w-bit integer is a row of w bits, where bit i (counting from 0 at the right) is worth \( 2^i \).
> *Example:* 13 is 1101 in binary: 8 + 4 + 1.

> [!DEF] Bitwise operator
> An operator that works on integers bit by bit, combining the bits in each position independently: AND (`&`), OR (`|`), XOR (`^`), NOT (`~`), and the shifts `<<` and `>>` that slide all bits left or right.

> [!DEF] Two's complement
> The standard way computers store signed integers: the top bit has negative weight \( -2^{w-1} \), so negating a number means inverting all its bits and adding 1, and ordinary binary addition works for negative numbers too.
> *Example:* in 8 bits, -1 is 1111 1111.

> [!DEF] Bitmask
> An integer used as a compact set of yes/no flags, where bit i being 1 means item i is included. Set operations become single bitwise instructions.
> *Example:* mask 101 means items 0 and 2 are in the set.

## Why bits matter

Every integer is already an array of bits, and the CPU operates on all 32 or 64 of them in one instruction. Bit tricks give O(1) answers to questions like "is this a power of two?", represent a subset of up to ~20 items in a single int, and solve puzzles like "find the element that appears once" in O(1) space.

## Intuition: a row of light switches

> [!ANALOGY] A row of light switches
> Think of an int as 32 light switches. Bit i is on or off. Bitwise operators flip, test, or combine whole rows of switches at once. A subset of {a, b, c} is just a row of 3 switches: 101 means {a, c}.

## Binary representation

Bit i carries weight \( 2^i \). For a w-bit unsigned value with bits \( b_{w-1} \dots b_1 b_0 \):

$$
x = \sum_{i=0}^{w-1} b_i \, 2^i
$$

Here \( b_i \in \{0, 1\} \) is the bit at index i (index 0 is the rightmost, least significant bit) and w is the width (8, 32 or 64).

```diagram
{"type":"array","title":"13 in binary (8 bits): 0000 1101","rows":[
 {"label":"bit index","cells":[7,6,5,4,3,2,1,0],"indices":false,"dim":[0,1,2,3,4,5,6,7]},
 {"label":"13","cells":[0,0,0,0,1,1,0,1],"indices":false,"hl":[4,5,7],"marks":{"4":"8","5":"4","7":"1"}}],
 "caption":"13 = 8 + 4 + 1 = 2^3 + 2^2 + 2^0: only the switched-on bits contribute their weight."}
```

## Two's complement (negative numbers)

Signed integers use two's complement: the top bit has weight -2^(w-1). To negate x: invert all bits and add 1, so `-x == ~x + 1`.

$$
x = -b_{w-1}\,2^{w-1} + \sum_{i=0}^{w-2} b_i \, 2^i
$$

The only change from the unsigned formula is the sign of the top bit's weight: in 8 bits it is worth -128 instead of +128.

```diagram
{"type":"array","title":"Negating 5 in 8-bit two's complement","rows":[
 {"label":"5","cells":[0,0,0,0,0,1,0,1],"indices":false}],
 "note":"5 = 0000 0101.",
 "steps":[
  {"rows":[{"label":"5","cells":[0,0,0,0,0,1,0,1],"indices":false,"hl":[5,7]}],"note":"5 = 0000 0101 (4 + 1)."},
  {"rows":[{"label":"5","cells":[0,0,0,0,0,1,0,1],"indices":false,"dim":[0,1,2,3,4,5,6,7]},{"label":"~5","cells":[1,1,1,1,1,0,1,0],"indices":false,"hl":[0,1,2,3,4,5,6,7]}],"note":"~5 = 1111 1010: every switch flipped."},
  {"rows":[{"label":"~5","cells":[1,1,1,1,1,0,1,0],"indices":false,"dim":[0,1,2,3,4,5,6,7]},{"label":"+1 = -5","cells":[1,1,1,1,1,0,1,1],"indices":false,"ok":[7],"marks":{"0":"-128"}}],"note":"+1 = 1111 1011 = -5, since -128 + 64 + 32 + 16 + 8 + 2 + 1 = -5."},
  {"rows":[{"label":"-1","cells":[1,1,1,1,1,1,1,1],"indices":false,"hl":[0,1,2,3,4,5,6,7],"marks":{"0":"-128"}}],"note":"-1 = 1111 1111: all ones, because -128 + 127 = -1."}]}
```

> [!KEY]
> Why this design: ordinary binary addition works for negative numbers with no special cases. A 32-bit int ranges from -2^31 to 2^31 - 1, so `-INT_MIN` overflows.

> [!DEEP] Two's complement is arithmetic modulo 2^w
> A w-bit register computes every sum and product modulo \( 2^w \). Two's complement simply chooses the representatives \( -2^{w-1} \dots 2^{w-1}-1 \) for those residues, so -5 and \( 2^8 - 5 = 251 \) are the same bit pattern. That is why one adder circuit serves signed and unsigned numbers, and why `~x + 1` (which equals \( 2^w - x \)) negates.
> - C++20 finally mandates two's complement for signed integers, but signed **overflow** is still undefined behaviour: the optimiser may assume `x + 1 > x` for signed x. Unsigned arithmetic is defined to wrap modulo \( 2^w \).
> - Right shift of a negative signed value is arithmetic (sign-extending) on every mainstream compiler and guaranteed since C++20; `-5 >> 1 == -3` (floor), whereas `-5 / 2 == -2` (truncation toward zero).
> - The asymmetry (one more negative value than positive) is why `abs(INT_MIN)` and `-INT_MIN` overflow.

## Operators

With a = 1100 and b = 1010:

| Expression | Name | Rule | Result |
|---|---|---|---|
| `a & b` | AND | 1 where both are 1 | 1000 |
| `a \| b` | OR | 1 where either is 1 | 1110 |
| `a ^ b` | XOR | 1 where they differ | 0110 |
| `~a` | NOT | flip every bit | ...0011 |
| `a << 1` | shift left | multiply by 2^k | 11000 |
| `a >> 2` | shift right | divide by 2^k (floor, for non-negative a) | 0011 |

```diagram
{"type":"array","title":"a = 1100, b = 1010: the three binary operators","rows":[
 {"label":"a","cells":[1,1,0,0],"indices":false},
 {"label":"b","cells":[1,0,1,0],"indices":false}],
 "note":"Line the bits up column by column; each column is computed independently.",
 "steps":[
  {"rows":[{"label":"a","cells":[1,1,0,0],"indices":false},{"label":"b","cells":[1,0,1,0],"indices":false},{"label":"a & b","cells":[1,0,0,0],"indices":false,"ok":[0]}],"note":"AND keeps a 1 only where both rows have 1: 1000. Use it to TEST or CLEAR bits."},
  {"rows":[{"label":"a","cells":[1,1,0,0],"indices":false},{"label":"b","cells":[1,0,1,0],"indices":false},{"label":"a | b","cells":[1,1,1,0],"indices":false,"ok":[0,1,2]}],"note":"OR gives 1 where either row has 1: 1110. Use it to SET bits."},
  {"rows":[{"label":"a","cells":[1,1,0,0],"indices":false},{"label":"b","cells":[1,0,1,0],"indices":false},{"label":"a ^ b","cells":[0,1,1,0],"indices":false,"hl":[1,2]}],"note":"XOR gives 1 where the rows differ: 0110. Use it to TOGGLE bits or cancel pairs."}]}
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

> [!KEY] Masks
> Every single-bit trick is "build a mask `1 << i`, then AND to test or clear, OR to set, XOR to toggle". Learn that one sentence instead of eight lines.

Why `x & (x - 1)` clears the lowest set bit: subtracting 1 flips the lowest 1 to 0 and all zeros below it to 1. ANDing with the original keeps everything above and wipes the rest.

```diagram
{"type":"array","title":"x & (x - 1) clears the lowest set bit","rows":[
 {"label":"x","cells":[1,0,1,1,0,0,0],"indices":false,"hl":[3],"marks":{"3":"lowest 1"}}],
 "note":"x = 1011 000. The lowest set bit sits above three zeros.",
 "steps":[
  {"rows":[{"label":"x","cells":[1,0,1,1,0,0,0],"indices":false,"hl":[3],"marks":{"3":"lowest 1"}}],"note":"x = 1011 000. The lowest set bit sits above three zeros."},
  {"rows":[{"label":"x","cells":[1,0,1,1,0,0,0],"indices":false},{"label":"x - 1","cells":[1,0,1,0,1,1,1],"indices":false,"hl":[3,4,5,6]}],"note":"x - 1 = 1010 111: the borrow flips the lowest 1 to 0 and every zero below it to 1. Bits above are untouched."},
  {"rows":[{"label":"x","cells":[1,0,1,1,0,0,0],"indices":false},{"label":"x - 1","cells":[1,0,1,0,1,1,1],"indices":false},{"label":"AND","cells":[1,0,1,0,0,0,0],"indices":false,"ok":[0,2],"bad":[3]}],"note":"AND = 1010 000: the upper bits agree and survive; the lowest 1 and everything below are wiped."}]}
```

> [!DEF] Population count (popcount)
> The number of bits set to 1 in an integer's binary form, also called the Hamming weight.
> *Example:* popcount(13) = 3, since 13 = 1101.

Counting bits by repeatedly clearing the lowest one (Kernighan) loops once per set bit:

```cpp
int countBits(unsigned int x) {
    int c = 0;
    while (x) { x &= x - 1; c++; }
    return c;
}
```

## XOR: the cancellation operator

> [!DEF] Exclusive or (XOR)
> A bitwise operation that outputs 1 in each position where its two inputs differ and 0 where they are equal; written `^` in C++. Any value XOR-ed with itself gives 0.
> *Example:* 1100 ^ 1010 = 0110.

Properties: `a ^ a = 0`, `a ^ 0 = a`, and XOR is commutative and associative. So XOR-ing a list cancels every value that appears an even number of times.

> [!ANALOGY] Toggle switches
> XOR with a value toggles that value's switches. Toggling the same switches twice puts them back where they started, so every pair undoes itself and only the unpaired value's toggles remain.

**Single Number:** every element appears twice except one. XOR everything.

```diagram
{"type":"array","title":"Single Number: XOR everything in [4, 1, 2, 1, 2]","rows":[
 {"label":"nums","cells":[4,1,2,1,2]},
 {"label":"acc bits","cells":[0,0,0],"indices":false,"marks":{"0":"4","1":"2","2":"1"}}],
 "note":"acc = 0.",
 "steps":[
  {"rows":[{"label":"nums","cells":[4,1,2,1,2]},{"label":"acc bits","cells":[0,0,0],"indices":false,"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[],"note":"acc = 0 (000)."},
  {"rows":[{"label":"nums","cells":[4,1,2,1,2],"hl":[0]},{"label":"acc bits","cells":[1,0,0],"indices":false,"hl":[0],"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[{"row":0,"at":0,"label":"i"}],"note":"^4 -> 4 (000 ^ 100 = 100)."},
  {"rows":[{"label":"nums","cells":[4,1,2,1,2],"hl":[1]},{"label":"acc bits","cells":[1,0,1],"indices":false,"hl":[2],"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[{"row":0,"at":1,"label":"i"}],"note":"^1 -> 5 (100 ^ 001 = 101)."},
  {"rows":[{"label":"nums","cells":[4,1,2,1,2],"hl":[2]},{"label":"acc bits","cells":[1,1,1],"indices":false,"hl":[1],"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[{"row":0,"at":2,"label":"i"}],"note":"^2 -> 7 (101 ^ 010 = 111)."},
  {"rows":[{"label":"nums","cells":[4,1,2,1,2],"hl":[3],"dim":[1]},{"label":"acc bits","cells":[1,1,0],"indices":false,"hl":[2],"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[{"row":0,"at":3,"label":"i"}],"note":"^1 -> 6 (111 ^ 001 = 110): the second 1 cancels the first."},
  {"rows":[{"label":"nums","cells":[4,1,2,1,2],"ok":[0],"dim":[1,2,3,4]},{"label":"acc bits","cells":[1,0,0],"indices":false,"ok":[0],"marks":{"0":"4","1":"2","2":"1"}}],"pointers":[{"row":0,"at":4,"label":"i"}],"note":"^2 -> 4 (110 ^ 010 = 100): the 2s cancel too. Answer 4, O(n) time, O(1) space."}]}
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

```diagram
{"type":"matrix","title":"a = [x, y, z]: mask -> subset","rows":["000 {}","001 {x}","010 {y}","011 {x, y}","100 {z}","101 {x, z}","110 {y, z}","111 {x, y, z}"],"cols":["x (bit 0)","y (bit 1)","z (bit 2)"],
 "values":[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],"scale":"heat","hl":[[5,0],[5,2]],
 "caption":"Counting 0..7 in binary visits every subset exactly once; mask 101 = {x, z} because bits 0 and 2 are on."}
```

O(2^n * n). This is why n <= 20 hints at bitmasks: 2^20 is about 1e6. Bitmasks also serve as compact "visited sets" in bitmask DP (for example, travelling salesman over 15-20 cities).

> [!KEY]
> A mask is a subset. `mask | (1 << i)` adds item i, `mask & ~(1 << i)` removes it, `mask & (1 << i)` asks "is i in?", and `a & b` / `a | b` are set intersection / union, each in one instruction.

Bonus: `bits[i] = bits[i >> 1] + (i & 1)` counts set bits for every number up to n in O(n).

> [!DEEP] What experts reach for
> - **Hardware:** `__builtin_popcount` compiles to a single `POPCNT` instruction when targeting a CPU that has it (`-mpopcnt` or `-march=native`); otherwise it falls back to a table or SWAR routine. `__builtin_ctz(x)` (count trailing zeros) gives the index of the lowest set bit and `__builtin_clz(x)` the leading zeros, so `31 - __builtin_clz(x)` is floor(log2 x). Both are undefined for x = 0.
> - **C++20 `<bit>`:** `std::popcount`, `std::countr_zero`, `std::bit_width`, `std::has_single_bit` (power of two) are the portable, well-defined versions for unsigned types.
> - **`std::bitset<N>`:** fixed-size bit arrays with word-parallel `&`, `|`, `^`, shifts and `count()`; they speed up O(n^2) set operations by a factor of 64 (for example reachability or subset-sum DP with `dp |= dp << w`).
> - **Submask enumeration:** `for (int s = m; s; s = (s - 1) & m)` visits every non-empty submask of m. Over all masks this totals \( 3^n \) iterations (each item is in neither, mask only, or both), the cost of many bitmask DPs.
> - **Gosper's hack** steps to the next larger integer with the same popcount, enumerating all k-subsets in order: `c = x & -x; r = x + c; x = (((r ^ x) >> 2) / c) | r;`.
> - **SWAR popcount** (Hacker's Delight, Warren 2002) adds bits in parallel pairs, nibbles and bytes with masks 0x55..., 0x33..., 0x0F..., then a multiply by 0x01010101 sums the bytes: O(1) without a hardware instruction.

## Common pitfalls

> [!PITFALL] Operator precedence
> `x & 1 == 0` parses as `x & (1 == 0)`, which is always 0. Comparison binds tighter than `&`, `|` and `^`. Always parenthesise: `(x & 1) == 0`.

- **Shift width:** `1 << 40` overflows a 32-bit int. Use `1LL << 40`. Shifting by the bit width or more is undefined.
- **Signed shifts:** left-shifting into the sign bit and right-shifting negative numbers have historically been implementation-defined or undefined. Use `unsigned` for bit-twiddling.
- `x & -x` on INT_MIN negates INT_MIN, which overflows; use unsigned.

### Interview angle

> [!INTERVIEW]
> Bit questions are usually short: power of two, count bits, single number variants, reverse bits, subsets. Say why the trick works, not just the trick. Bitmask enumeration is also the standard answer to "generate all subsets iteratively".

### Practice
- [Single Number](https://leetcode.com/problems/single-number/) (Easy) - XOR cancellation
- [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/) (Easy) - Kernighan
- [Counting Bits](https://leetcode.com/problems/counting-bits/) (Easy) - bits[i >> 1] + (i & 1)
- [Missing Number](https://leetcode.com/problems/missing-number/) (Easy) - XOR indices and values
- [Reverse Bits](https://leetcode.com/problems/reverse-bits/) (Easy) - shifting
- [Subsets](https://leetcode.com/problems/subsets/) (Medium) - bitmask enumeration

> [!REMEMBER]
> - Masks: `1 << i`, then AND to test/clear, OR to set, XOR to toggle; parenthesise every comparison.
> - `x & (x - 1)` drops the lowest set bit (power-of-two test, Kernighan count); `x & -x` isolates it.
> - XOR cancels pairs; masks 0..2^n - 1 enumerate all subsets, so n <= 20 hints at bitmasks.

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

> [!TLDR]
> Five short tools cover almost all interview maths: Euclid's GCD (O(log n)), arithmetic modulo 1e9+7 (reduce after every step, divide via inverses), fast exponentiation by squaring (O(log n)), the sieve of Eratosthenes (O(n log log n)) and nCr. Around them sits one habit: predict overflow before it happens.

> [!DEF] Greatest common divisor (GCD)
> The largest positive integer that divides each of two (or more) integers with no remainder.
> *Example:* gcd(48, 18) = 6.

> [!DEF] Least common multiple (LCM)
> The smallest positive integer that is a multiple of each of two (or more) integers; for two numbers it equals their product divided by their GCD.
> *Example:* lcm(4, 6) = 12.

> [!DEF] Modular arithmetic
> Arithmetic on remainders: every result is replaced by its remainder after dividing by a fixed number m (the modulus), so values wrap around like hours on a clock and always stay between 0 and m - 1.
> *Example:* (8 + 9) mod 12 = 5.

> [!DEF] Binomial coefficient (nCr)
> The number of ways to choose r items from n distinct items when order does not matter, written \( \binom{n}{r} \) and equal to \( \frac{n!}{r!(n-r)!} \).
> *Example:* \( \binom{4}{2} = 6 \).

## Why math shows up

A handful of number theory tools appear again and again: GCD for fractions and periodicity, modular arithmetic when answers are huge, fast exponentiation when exponents are huge, sieves for primes, and nCr for counting. Each is short to code once you understand why it works.

## GCD and LCM: Euclid's algorithm

Intuition: any number dividing both a and b also divides a - b, and hence a mod b. So gcd(a, b) = gcd(b, a mod b). The numbers shrink quickly until one is 0.

$$
\gcd(a, b) = \gcd(b,\ a \bmod b), \qquad \gcd(a, 0) = a, \qquad \operatorname{lcm}(a, b) = \frac{a}{\gcd(a, b)} \cdot b
$$

Here \( a \bmod b \) is the remainder of a divided by b; the second rule is the base case, and the LCM divides before multiplying to avoid overflow.

> [!ANALOGY] Tiling a rectangle with squares
> gcd(48, 18) is the side of the largest square tile that exactly covers a 48 x 18 floor. Lay as many 18 x 18 squares as fit (two), leaving a 12 x 18 strip; now tile that strip the same way. When nothing is left over, the last square size is the answer.

```cpp
long long gcd(long long a, long long b) {
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}
long long lcm(long long a, long long b) { return a / gcd(a, b) * b; }  // divide first
```

```diagram
{"type":"array","title":"Euclid: gcd(48, 18)","rows":[{"label":"state","cells":[48,18,12],"indices":false,"marks":{"0":"a","1":"b","2":"a % b"}}],
 "note":"(48, 18) -> 48 % 18 = 12 -> (18, 12).",
 "steps":[
  {"rows":[{"label":"state","cells":[48,18,12],"indices":false,"hl":[2],"marks":{"0":"a","1":"b","2":"a % b"}}],"note":"(48, 18) -> 48 % 18 = 12 -> next pair is (18, 12)."},
  {"rows":[{"label":"state","cells":[18,12,6],"indices":false,"hl":[2],"marks":{"0":"a","1":"b","2":"a % b"}}],"note":"(18, 12) -> 18 % 12 = 6 -> next pair is (12, 6)."},
  {"rows":[{"label":"state","cells":[12,6,0],"indices":false,"hl":[2],"marks":{"0":"a","1":"b","2":"a % b"}}],"note":"(12, 6) -> 12 % 6 = 0 -> next pair is (6, 0)."},
  {"rows":[{"label":"state","cells":[6,0,"-"],"indices":false,"ok":[0],"marks":{"0":"a","1":"b"}}],"note":"b = 0, so gcd = 6. lcm = 48 / 6 * 18 = 144."}]}
```

O(log(min(a, b))) steps. C++17 also provides `std::gcd` and `std::lcm` in `<numeric>`.

> [!KEY]
> Every two Euclid steps at least halve the larger number (if b <= a/2 the remainder is below b; otherwise a - b < a/2), which is where O(log) comes from.

## Modular arithmetic and 1e9+7

When the true answer is astronomically large (counting paths, arrangements), problems ask for it modulo 1e9+7. This number is prime (so division via inverses works), and fits in a 32-bit int; the sum of two residues fits in int, and the product of two fits in a 64-bit `long long`.

> [!ANALOGY] Clock arithmetic
> A clock does arithmetic modulo 12: 9 hours after 8 o'clock is 5 o'clock. You can wrap around as often as you like during a calculation and the final hand position is the same; that is why reducing after every step is safe.

Rules: you may take the modulus after every step.

$$
(a + b) \bmod m = \big((a \bmod m) + (b \bmod m)\big) \bmod m, \qquad (a \cdot b) \bmod m = \big((a \bmod m)(b \bmod m)\big) \bmod m
$$

Here m is the modulus (1e9+7). Both rules hold because a and \( a \bmod m \) differ by a multiple of m, and multiples of m vanish modulo m.

```cpp
const long long MOD = 1'000'000'007;
long long add(long long a, long long b) { return (a + b) % MOD; }
long long sub(long long a, long long b) { return ((a - b) % MOD + MOD) % MOD; }  // keep non-negative
long long mul(long long a, long long b) { return a % MOD * (b % MOD) % MOD; }
```

> [!DEF] Modular inverse
> For a number b and modulus m, the number x with \( b \cdot x \bmod m = 1 \); multiplying by x undoes multiplying by b, so it plays the role of division. It exists exactly when b and m share no common factor.
> *Example:* modulo 7, the inverse of 3 is 5, since 15 mod 7 = 1.

Division is the exception: `(a / b) % m` is not `(a % m) / (b % m)`. Multiply by the modular inverse of b instead. For prime m, Fermat's little theorem gives `inverse(b) = b^(m-2) mod m`.

$$
b^{p-1} \equiv 1 \pmod p \;\Rightarrow\; b \cdot b^{p-2} \equiv 1 \pmod p \;\Rightarrow\; b^{-1} \equiv b^{p-2} \pmod p
$$

This holds for prime p and any b not divisible by p; \( b^{-1} \) is the number that multiplies with b to give 1 modulo p.

## Fast exponentiation

> [!DEF] Exponentiation by squaring
> A method for computing \( x^n \) with O(log n) multiplications instead of n - 1: repeatedly square the base and multiply it into the result whenever the matching bit of n's binary form is 1. Also called fast or binary exponentiation.

Computing x^n by multiplying n times is O(n): far too slow for n = 1e18. Insight: x^13 = x^8 * x^4 * x^1 because 13 = 1101 in binary. Square the base each step and multiply it into the result whenever the current bit of n is 1.

$$
x^{n} = \prod_{i \,:\, b_i = 1} x^{2^i}, \qquad n = \sum_i b_i 2^i
$$

The \( b_i \) are the binary digits of n; the factors \( x, x^2, x^4, x^8, \dots \) come from repeated squaring, and only those whose bit is 1 are multiplied in.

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

```diagram
{"type":"array","title":"3^13 without mod, exp = 13 = 1101b","rows":[{"label":"bits of 13","cells":[1,1,0,1],"indices":false,"marks":{"0":"x^8","1":"x^4","2":"x^2","3":"x^1"}}],
 "note":"result = 1, base = 3. Read the bits from the right (lowest) end.",
 "steps":[
  {"rows":[{"label":"bits of 13","cells":[1,1,0,1],"indices":false,"hl":[3],"marks":{"0":"x^8","1":"x^4","2":"x^2","3":"x^1"}}],"pointers":[{"row":0,"at":3,"label":"bit 0"}],"note":"exp=13 (odd): result = 3, then base = 9, exp = 6."},
  {"rows":[{"label":"bits of 13","cells":[1,1,0,1],"indices":false,"ok":[3],"dim":[2],"marks":{"0":"x^8","1":"x^4","2":"x^2","3":"x^1"}}],"pointers":[{"row":0,"at":2,"label":"bit 1"}],"note":"exp=6 (even): bit is 0, result stays 3; base = 81, exp = 3."},
  {"rows":[{"label":"bits of 13","cells":[1,1,0,1],"indices":false,"ok":[3],"hl":[1],"dim":[2],"marks":{"0":"x^8","1":"x^4","2":"x^2","3":"x^1"}}],"pointers":[{"row":0,"at":1,"label":"bit 2"}],"note":"exp=3 (odd): result = 3 * 81 = 243; base = 6561, exp = 1."},
  {"rows":[{"label":"bits of 13","cells":[1,1,0,1],"indices":false,"ok":[0,1,3],"dim":[2],"marks":{"0":"x^8","1":"x^4","2":"x^2","3":"x^1"}}],"pointers":[{"row":0,"at":0,"label":"bit 3"}],"note":"exp=1 (odd): result = 243 * 6561 = 1594323; exp = 0, stop. 3^13 = 1594323 in 4 iterations instead of 12 multiplications."}]}
```

```diagram
{"type":"plot","title":"Multiplications needed for x^n","x":[1,64],"y":[0,64],"xlabel":"n","ylabel":"multiplications","series":[
 {"label":"naive: n - 1","fn":"x - 1"},{"label":"squaring: about 2 log2 n","fn":"2*log(x)/log(2)"}],
 "caption":"At n = 64 the naive loop needs 63 multiplications, squaring about 12; at n = 1e18 it is 1e18 versus about 120."}
```

O(log n) multiplications. For LeetCode's Pow(x, n) with doubles, handle negative n by computing (1/x)^(-n), storing n in a `long long` first because `-INT_MIN` overflows.

## Primes and the sieve of Eratosthenes

**Single test:** n is prime iff no number from 2 to sqrt(n) divides it. If n = a * b with a <= b, then a <= sqrt(n). O(sqrt n).

> [!DEF] Sieve of Eratosthenes
> An algorithm that finds all primes up to n by starting with every number marked prime and, for each prime p in turn, crossing out its multiples from \( p^2 \) upward; whatever stays unmarked is prime. O(n log log n) time.

**All primes up to n:** start with everything marked prime. For each prime p, cross out its multiples starting at p * p (smaller multiples were already crossed by smaller primes).

> [!ANALOGY] A sieve
> Pour all the numbers onto a mesh. Each prime shakes loose its own multiples; whatever never falls through any mesh is prime.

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

```diagram
{"type":"matrix","title":"Sieve, n = 20 (numbers 1..20, five per row)","values":[[1,2,3,4,5],[6,7,8,9,10],[11,12,13,14,15],[16,17,18,19,20]],
 "note":"Everything starts marked prime except 1.",
 "steps":[
  {"values":[["-",2,3,4,5],[6,7,8,9,10],[11,12,13,14,15],[16,17,18,19,20]],"hl":[[0,1]],"note":"Start: 1 is not prime. p = 2 is still marked prime."},
  {"values":[["-",2,3,4,5],[6,7,8,9,10],[11,12,13,14,15],[16,17,18,19,20]],"hl":[[0,3],[1,0],[1,2],[1,4],[2,1],[2,3],[3,0],[3,2],[3,4]],"note":"p=2: cross 4 6 8 10 12 14 16 18 20 (starting at 2 * 2 = 4)."},
  {"values":[["-",2,3,"×",5],["×",7,"×",9,"×"],[11,"×",13,"×",15],["×",17,"×",19,"×"]],"hl":[[1,3],[2,4]],"note":"p=3: cross 9 15, starting at 3 * 3 = 9 (12 and 18 were already crossed by 2)."},
  {"values":[["-",2,3,"×",5],["×",7,"×","×","×"],[11,"×",13,"×","×"],["×",17,"×",19,"×"]],"hl":[[0,3]],"note":"p=4: already crossed, so not prime: skip."},
  {"values":[["-",2,3,"×",5],["×",7,"×","×","×"],[11,"×",13,"×","×"],["×",17,"×",19,"×"]],"hl":[[0,1],[0,2],[0,4],[1,1],[2,0],[2,2],[3,1],[3,3]],"note":"p=5: 25 > 20, loop ends. Primes: 2 3 5 7 11 13 17 19."}]}
```

O(n log log n) time, which is nearly linear; O(n) space.

> [!KEY]
> Both prime tools rest on the same fact: a composite number has a factor no larger than its square root. Trial division only tests up to sqrt(n); the sieve only needs primes p with p * p <= n.

## Combinatorics: nCr

nCr = n! / (r! (n - r)!) counts ways to choose r items from n. Grid paths are a classic: moving right m-1 times and down n-1 times in some order gives C(m + n - 2, m - 1) paths.

$$
\binom{n}{r} = \frac{n!}{r!\,(n-r)!} = \binom{n-1}{r-1} + \binom{n-1}{r}
$$

The second form (Pascal's rule) says: either item n is chosen (choose the other r - 1 from n - 1) or it is not (choose all r from n - 1).

```diagram
{"type":"matrix","title":"Pascal's triangle: C(n, r)","rows":["n=0","n=1","n=2","n=3","n=4","n=5"],"cols":["r=0","r=1","r=2","r=3","r=4","r=5"],
 "values":[[1,null,null,null,null,null],[1,1,null,null,null,null],[1,2,1,null,null,null],[1,3,3,1,null,null],[1,4,6,4,1,null],[1,5,10,10,5,1]],
 "hl":[[3,1],[3,2],[4,2]],"caption":"Each entry is the sum of the two above it: C(4, 2) = C(3, 1) + C(3, 2) = 3 + 3 = 6."}
```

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

```diagram
{"type":"bars","title":"Where values land (log scale)","log":true,"width":200,"items":[
 {"label":"MOD","value":1000000007},
 {"label":"int max","value":2147483647},
 {"label":"1e5 * 1e5","value":10000000000,"note":"> int","hl":true},
 {"label":"1e5 x 1e9 sum","value":100000000000000},
 {"label":"(MOD-1)^2","value":1000000012000000036},
 {"label":"long long max","value":9223372036854775807}],
 "caption":"A product of two residues (about 1e18) stays under long long max (9.2e18), but 1e5 * 1e5 already escapes int (2.1e9)."}
```

- `int a = 1e5, b = 1e5; long long c = a * b;` overflows: the multiplication happens in int before conversion. Write `1LL * a * b`.
- Sum of 1e5 values up to 1e9 is 1e14: use `long long` accumulators.
- Signed overflow is undefined behaviour in C++, not a wrap-around.
- `abs(INT_MIN)` and `-INT_MIN` overflow.
- In modular code, reduce before multiplying so both factors are below MOD.

> [!DEEP] Beyond the basics
> - **Lamé's theorem (1844):** Euclid's worst case is consecutive Fibonacci numbers; gcd(F(k+1), F(k)) takes k - 1 steps. Since Fibonacci numbers grow like \( \varphi^k \) with \( \varphi \approx 1.618 \), the step count is at most about \( \log_\varphi(\min(a,b)) \approx 4.8 \log_{10}(\min(a,b)) \).
> - **Extended Euclid** also returns x, y with \( ax + by = \gcd(a, b) \) (Bezout). When gcd(b, m) = 1, x from \( bx + my = 1 \) is \( b^{-1} \bmod m \), which works for non-prime moduli where Fermat does not.
> - **Inverse factorials in O(n):** compute `fact[n]`, one inverse `invFact[n] = power(fact[n], MOD - 2)`, then `invFact[i - 1] = invFact[i] * i % MOD` downwards. Only one exponentiation for the whole table.
> - **Why n log log n:** the sieve does \( \sum_{p \le n} n/p \) crossings, and the sum of reciprocals of primes up to n grows like \( \ln \ln n \) (Mertens, 1874). A **linear sieve** crosses each composite exactly once via its smallest prime factor and also yields that factor for O(log n) factorisation.
> - **Large moduli:** for 64-bit m, `a * b` overflows even `long long`; use `__int128` (GCC/Clang) or Montgomery multiplication. **Lucas' theorem** gives \( \binom{n}{r} \bmod p \) when n exceeds the prime p, by multiplying binomials of the base-p digits.
> - **Fermat primality** (\( a^{n-1} \equiv 1 \)) is fooled by Carmichael numbers like 561; **Miller-Rabin** with the first 12 primes as bases is deterministic for all 64-bit n.

## Common pitfalls

> [!PITFALL] The minus sign and the modulus
> C++ `%` keeps the sign of the dividend: `-7 % 3 == -1`, not 2. After any subtraction under a modulus, add MOD and reduce again, or your answer (and array indices built from it) can go negative.

- Negative results from `%` in C++: `-7 % 3 == -1`. Add MOD and reduce again.
- Computing LCM as `a * b / gcd` and overflowing; divide first.
- Starting the sieve's inner loop at `2 * p` (correct but slower) or using `int` for `p * p` near the limit.
- Dividing under a modulus without an inverse.

### Interview angle

> [!INTERVIEW]
> Math appears as a sub-step: "return the answer modulo 1e9+7" (reduce at every step), "count paths" (nCr or DP), "pow(x, n)" (binary exponentiation, negative and INT_MIN edge cases), "count primes" (sieve). Mention overflow proactively; interviewers notice.

### Practice
- [Find Greatest Common Divisor of Array](https://leetcode.com/problems/find-greatest-common-divisor-of-array/) (Easy) - Euclid
- [Pascal's Triangle](https://leetcode.com/problems/pascals-triangle/) (Easy) - nCr recurrence
- [Count Primes](https://leetcode.com/problems/count-primes/) (Medium) - sieve
- [Pow(x, n)](https://leetcode.com/problems/powx-n/) (Medium) - fast exponentiation, INT_MIN edge case
- [Unique Paths](https://leetcode.com/problems/unique-paths/) (Medium) - nCr or DP
- [Super Pow](https://leetcode.com/problems/super-pow/) (Medium) - modular exponentiation

> [!REMEMBER]
> - gcd(a, b) = gcd(b, a % b) until b = 0, O(log); lcm = a / gcd * b.
> - Under a modulus: reduce after every add/multiply, fix negatives with + MOD, divide by multiplying with \( b^{p-2} \).
> - Fast power squares the base and multiplies on set bits (O(log n)); the sieve crosses from p * p (O(n log log n)); cast with 1LL before multiplying ints.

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

> [!TLDR]
> Brute force tries everything, greedy commits to the locally best choice, divide and conquer splits into independent parts, and dynamic programming tries every choice but solves each repeated subproblem once. Start from the brute-force recursion: repeated subproblems mean DP, a provably safe choice means greedy, independent halves mean divide and conquer.

> [!DEF] Greedy algorithm
> An algorithm that builds a solution step by step, at each step taking the choice that looks best right now and never undoing it. Fast, but correct only for problems where some optimal solution always contains the greedy choice.
> *Example:* paying 63 cents with the largest US coin that fits each time.

> [!DEF] Exchange argument
> A proof technique for greedy algorithms: take any optimal solution that differs from the greedy one and show you can swap in the greedy choice without making it worse, so the greedy solution is optimal too.

> [!DEF] Divide and conquer
> An algorithm design paradigm that splits a problem into smaller independent subproblems of the same kind, solves each recursively, and combines their answers.
> *Example:* merge sort sorts two halves separately, then merges them.

> [!DEF] Dynamic programming (DP)
> A method for problems whose subproblems repeat: define the answer in terms of answers to smaller subproblems, solve each distinct subproblem only once, and store the results in a table for reuse.
> *Example:* fewest coins for amount a = 1 + the best over the fewest coins for a - c, for each coin c.

## Why paradigms matter

Data structures tell you how to store things. Paradigms tell you how to search for the answer. Recognising the paradigm early is often the hardest part of a problem; the code follows. This lesson gives a first intuition. The patterns file goes deep on each.

```diagram
{"type":"mindmap","center":"Paradigms","branches":[
 {"label":"Brute force","items":["Try every candidate","Backtracking = DFS + prune","n <= 10 to 20"]},
 {"label":"Greedy","items":["One choice, never undone","Usually sort + one pass","Needs a proof"]},
 {"label":"Divide and conquer","items":["Split, solve, combine","Independent parts","Merge sort, binary search"]},
 {"label":"Dynamic programming","items":["All choices, each once","Overlapping subproblems","Memo or table"],"hl":true}]}
```

## Brute force: try everything

Enumerate every candidate (pairs, subsets, permutations, all substrings) and keep the best valid one. It is always your starting point in an interview, because it is obviously correct and gives a baseline complexity to beat.

Brute force is the real answer when n is tiny (n <= 10 for permutations, n <= 20 for subsets). Systematic brute force with pruning is called backtracking.

## Greedy: commit to the best-looking choice

At each step make the locally best choice and never reconsider it. Greedy is fast (often a sort plus one pass) but only correct when the problem has the greedy-choice property: some optimal solution starts with the greedy choice.

> [!ANALOGY] Making change
> Making change in US coins (25, 10, 5, 1): always take the largest coin that fits. For 63 cents: 25, 25, 10, 1, 1, 1. That is optimal for this coin system.

But change the coins to {1, 3, 4} and the amount to 6:

```diagram
{"type":"tree","title":"Amount 6 with coins {1, 3, 4}: every choice of first coin","root":{"id":"r","label":"6","children":[
  {"id":"g2","label":"2","edge":"-4","children":[{"id":"g1","label":"1","edge":"-1","children":[{"id":"g0","label":"0","edge":"-1"}]}]},
  {"id":"t3","label":"3","edge":"-3","children":[{"id":"t0","label":"0","edge":"-3"},{"id":"t2","label":"2","edge":"-1"}]},
  {"id":"f5","label":"5","edge":"-1","children":[{"id":"f1","label":"1","edge":"-4"},{"id":"f2","label":"2","edge":"-3"},{"id":"f4","label":"4","edge":"-1"}]}]},
 "steps":[
  {"hl":["r"],"note":"Node = amount still to pay; edge = coin taken. Greedy only looks at the largest coin that fits: 4."},
  {"hl":["r","g2","g1","g0"],"dim":["t3","t0","t2","f5","f1","f2","f4"],"note":"greedy: take 4 -> remaining 2 -> take 1 -> take 1 = 3 coins (4+1+1). It never looks at the other branches."},
  {"hl":["r","t3","t0"],"ok":["t0"],"dim":["g2","g1","g0","f5","f1","f2","f4"],"note":"optimal: 3 + 3 = 2 coins, found only by exploring the branch greedy skipped."},
  {"hl":["g2","t2","f2"],"note":"Exploring every branch repeats work: amount 2 appears three times (and 1 twice). Caching those answers is dynamic programming."}]}
```

> [!KEY]
> Greedy committed to 4 and could never undo it. This is the core danger: greedy needs a proof (usually an exchange argument: "any optimal solution can be changed to include the greedy choice without getting worse"). In interviews, try to find a counter-example to your greedy idea before coding it.

Classic greedy wins: interval scheduling (pick the earliest-ending interval), assigning cookies (sort both, match smallest sufficient), jump game (track the furthest reachable index).

## Dynamic programming: remember subproblem answers

> [!DEF] Optimal substructure
> The property that an optimal solution to a problem is built from optimal solutions to its subproblems, so solving the subproblems well is enough to solve the whole.

> [!DEF] Overlapping subproblems
> The property that a naive recursive solution solves the same subproblem many times, which shows up as identical repeated subtrees in its recursion tree. It is what makes caching pay off.

DP applies when:

1. **Optimal substructure:** the best answer is built from best answers to subproblems.
2. **Overlapping subproblems:** the same subproblems recur many times (the repeated subtrees in a recursion tree).

Instead of committing to one choice like greedy, DP tries all choices at each step, but each subproblem is solved once and cached.

> [!ANALOGY] A notebook of answers
> Greedy is a hiker who always takes the steepest path up and hopes. DP is a surveyor who measures every junction once, writes the height in a notebook, and never measures that junction again.

Coin change done right, `dp[a]` = fewest coins to make amount a:

$$
dp[0] = 0, \qquad dp[a] = \min_{c \,\in\, \text{coins},\ c \le a} \big( dp[a - c] + 1 \big)
$$

In words: the best way to pay a ends with some last coin c; whatever came before it must be the best way to pay a - c.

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

```diagram
{"type":"array","title":"coins {1, 3, 4}, amount 6: filling dp","rows":[{"label":"dp","cells":[0,"∞","∞","∞","∞","∞","∞"]}],
 "note":"dp[0] = 0; everything else starts at infinity.",
 "steps":[
  {"rows":[{"label":"dp","cells":[0,"∞","∞","∞","∞","∞","∞"],"ok":[0]}],"note":"dp[0] = 0: zero coins make amount 0."},
  {"rows":[{"label":"dp","cells":[0,1,"∞","∞","∞","∞","∞"],"hl":[0],"ok":[1]}],"pointers":[{"at":1,"label":"a"}],"note":"dp[1] = dp[0]+1 = 1   (1)."},
  {"rows":[{"label":"dp","cells":[0,1,2,"∞","∞","∞","∞"],"hl":[1],"ok":[2]}],"pointers":[{"at":2,"label":"a"}],"note":"dp[2] = dp[1]+1 = 2   (1+1)."},
  {"rows":[{"label":"dp","cells":[0,1,2,1,"∞","∞","∞"],"hl":[2,0],"ok":[3]}],"pointers":[{"at":3,"label":"a"}],"note":"dp[3] = min(dp[2]+1, dp[0]+1) = 1   (3)."},
  {"rows":[{"label":"dp","cells":[0,1,2,1,1,"∞","∞"],"hl":[3,1,0],"ok":[4]}],"pointers":[{"at":4,"label":"a"}],"note":"dp[4] = min(dp[3]+1, dp[1]+1, dp[0]+1) = 1   (4)."},
  {"rows":[{"label":"dp","cells":[0,1,2,1,1,2,"∞"],"hl":[4,2,1],"ok":[5]}],"pointers":[{"at":5,"label":"a"}],"note":"dp[5] = min(dp[4]+1, dp[2]+1, dp[1]+1) = 2   (4+1)."},
  {"rows":[{"label":"dp","cells":[0,1,2,1,1,2,2],"hl":[5,3,2],"ok":[6]}],"pointers":[{"at":6,"label":"a"}],"note":"dp[6] = min(dp[5]+1, dp[3]+1, dp[2]+1) = 2   (3+3). Greedy said 3."}]}
```

> [!DEF] Tabulation
> The bottom-up style of dynamic programming: fill a table with loops from the smallest subproblems up to the full one, so every entry's inputs are already computed when you reach it. No recursion is used.

O(amount * coins) time. Two styles: **memoisation** (top-down recursion plus a cache) and **tabulation** (bottom-up loops, as above). Same complexity; tabulation avoids recursion depth issues and often allows space optimisation.

## Divide and conquer: split, solve independently, combine

Split the problem into independent parts, solve each recursively, combine. Examples: merge sort, quick sort, binary search, quickselect, closest pair of points.

Difference from DP: in divide and conquer the subproblems do not overlap (the left and right halves of merge sort share nothing), so no caching is needed. If you find yourself solving the same subproblem twice, you have moved into DP territory.

```diagram
{"type":"tree","title":"Overlapping subproblems: fib(4)","root":{"id":"f4","label":"fib(4)","children":[
  {"id":"f3","label":"fib(3)","children":[{"id":"f2a","label":"fib(2)","children":[{"id":"f1a","label":"fib(1)"},{"id":"f0a","label":"fib(0)"}]},{"id":"f1b","label":"fib(1)"}]},
  {"id":"f2b","label":"fib(2)","children":[{"id":"f1c","label":"fib(1)"},{"id":"f0b","label":"fib(0)"}]}]},
 "steps":[
  {"hl":["f4"],"note":"fib(n) = fib(n-1) + fib(n-2): split into two subproblems."},
  {"hl":["f2a","f2b"],"note":"fib(2) is solved twice and fib(1) three times: the subproblems overlap, so cache them (DP, O(n))."},
  {"hl":["f1a","f1b","f1c"],"note":"Without a cache the repeats compound: plain recursive fib is O(2^n)."}]}
```

```diagram
{"type":"tree","title":"Independent subproblems: merge sort of [5, 2, 4, 1]","root":{"label":"[5,2,4,1]","sub":"-> [1,2,4,5]","children":[
  {"label":"[5,2]","sub":"-> [2,5]","hl":true,"children":[{"label":"[5]"},{"label":"[2]"}]},
  {"label":"[4,1]","sub":"-> [1,4]","hl":true,"children":[{"label":"[4]"},{"label":"[1]"}]}]},
 "caption":"The halves are disjoint slices: nothing repeats, so caching buys nothing. That is divide and conquer."}
```

> [!DEEP] Proving greedy, solving recurrences, and what DP really is
> - **When greedy is provably right:** if feasible sets form a **matroid** (Rado 1957, Edmonds 1971), the greedy "add the heaviest element that keeps the set feasible" is optimal for every weighting; Kruskal's MST is the canonical case. Outside matroids you need a problem-specific **exchange argument** or "greedy stays ahead" induction.
> - **Coin systems:** a system where greedy is always optimal is called canonical. Pearson (2005) gives an O(n^3) test; when greedy fails, a counter-example exists below the sum of the two largest coins (Kozen and Zaks, 1994), so a short brute-force check settles it.
> - **Master theorem** for divide and conquer \( T(n) = a\,T(n/b) + f(n) \) (a subproblems of size n/b, f(n) work to split and combine): compare f(n) with \( n^{\log_b a} \). If f is polynomially smaller, \( T = \Theta(n^{\log_b a}) \); if equal up to \( \log^k n \), \( T = \Theta(n^{\log_b a} \log^{k+1} n) \); if polynomially larger (and regular), \( T = \Theta(f(n)) \). Merge sort: a = b = 2, f = n gives \( \Theta(n \log n) \); binary search: a = 1, b = 2, f = 1 gives \( \Theta(\log n) \).
> - **DP is shortest/longest path in a DAG** whose vertices are states and edges are choices. Running time = number of states x transitions per state. If the state graph had cycles, you would need Dijkstra or Bellman-Ford instead of a fill order.
> - **Pseudo-polynomial:** coin change's O(amount x coins) is polynomial in the value of amount, not in its bit length; the decision problem is NP-hard in general, which is why huge amounts need different ideas.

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

```diagram
{"type":"flow","title":"From brute force to the right paradigm","gap":[180,96],"nodes":[
 {"id":"b","label":"Brute-force recursion","sub":"try every choice","col":0,"row":0},
 {"id":"t","label":"Draw its recursion tree","col":1,"row":0,"hl":true},
 {"id":"dp","label":"DP","sub":"memoise or tabulate","col":2,"row":0},
 {"id":"g","label":"Greedy","sub":"prove it, hunt counter-examples","col":2,"row":1},
 {"id":"dc","label":"Divide and conquer","sub":"no cache needed","col":1,"row":1},
 {"id":"bt","label":"Keep it: backtracking","sub":"prune early","col":0,"row":1}],
 "edges":[{"from":"b","to":"t"},{"from":"t","to":"dp","label":"subproblems repeat"},
 {"from":"t","to":"g","label":"one choice always safe"},{"from":"t","to":"dc","label":"parts independent"},
 {"from":"b","to":"bt","label":"n tiny","style":"dashed"}],
 "caption":"The recursion tree is the diagnostic: its shape tells you which paradigm removes the waste."}
```

## Common pitfalls

> [!PITFALL] "It passed the examples"
> A greedy that works on the given examples proves nothing; the examples are usually chosen so that it does. Before coding greedy, spend a minute trying to break it with a tiny case such as coins {1, 3, 4} and amount 6.

- Trusting a greedy idea because it works on the given examples. Always hunt for a counter-example.
- Calling something DP when subproblems do not overlap (no benefit from caching).
- Jumping to DP before writing the plain recursion; the recursion defines the state.
- Forgetting that DP state must capture everything the future depends on.

### Interview angle

> [!INTERVIEW]
> When you propose greedy, the interviewer will often ask "why is that correct?" Give an exchange-argument sketch, or say "I am not sure, let me test {1, 3, 4} with amount 6..." For DP, state the state, transition, base case and answer location explicitly; that is how DP solutions are evaluated.

### Practice
- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) (Easy) - first DP
- [Assign Cookies](https://leetcode.com/problems/assign-cookies/) (Easy) - greedy after sorting
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (Medium) - DP (Kadane) and divide and conquer
- [Jump Game](https://leetcode.com/problems/jump-game/) (Medium) - greedy reach
- [House Robber](https://leetcode.com/problems/house-robber/) (Medium) - take/skip DP
- [Coin Change](https://leetcode.com/problems/coin-change/) (Medium) - where greedy fails

> [!REMEMBER]
> - Always start with the brute-force recursion; its recursion tree tells you what to do next.
> - Repeated subproblems: DP (state, transition, base case, answer). Independent halves: divide and conquer.
> - Greedy needs a proof (exchange argument); {1, 3, 4} with amount 6 is the counter-example to remember.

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

> [!TLDR]
> Most speed-ups are not clever algorithms but a better container: name the operation you keep repeating, then pick the structure that makes it O(1) or O(log n). When no single structure covers every operation, combine two and keep them in sync, as in RandomizedSet (array + hash map) and LRU cache (hash map + linked list).

> [!DEF] Data structure
> A way of organising data in memory together with the operations it supports, chosen so that the operations you need most are cheap.
> *Example:* a hash table makes lookup by key O(1) on average but keeps no order.

> [!DEF] Bottleneck operation
> The single operation that dominates an algorithm's running time, usually because it is both slow and repeated many times; speeding it up is what improves the overall complexity.
> *Example:* the inner scan for target - x in brute-force Two Sum.

## Why this matters

Many optimisations are not clever algorithms at all; they are swapping a structure with an O(n) operation for one where the same operation is O(1) or O(log n). The skill is to name the operation you keep doing, then look up which structure makes it cheap.

> [!ANALOGY] A workshop wall of tools
> You do not pick a tool because it is the best tool; you pick it because of the job in front of you. A hammer for nails, a screwdriver for screws, and for a shelf you need both. Data structures are tools for operations, and real designs often use two.

## The method

1. List the operations the problem performs, and how often (inserts, lookups, deletes, min, order, range, prefix).
2. Find the bottleneck operation in the brute force.
3. Pick the structure that makes that operation cheap without making the others expensive.
4. If no single structure does everything, combine two (hash map + linked list, hash map + array, two heaps).

> [!KEY]
> Choose by operation, not by habit. The question is never "which structure is fastest?" but "which structure makes my most frequent operation cheap?"

```diagram
{"type":"mindmap","center":"What do you keep doing?","branches":[
 {"label":"Find by key","items":["unordered_map / set","int cnt[26]"]},
 {"label":"Keep sorted, nearest","items":["set / map","lower_bound","multiset"]},
 {"label":"Repeated min or max","items":["priority_queue","two heaps (median)","size-k heap (top k)"],"hl":true},
 {"label":"Ends of a sequence","items":["stack (LIFO)","queue (FIFO)","monotonic deque"]},
 {"label":"Ranges and prefixes","items":["prefix sums","Fenwick / segment tree","trie"]},
 {"label":"Connections","items":["adjacency list","union-find"]}]}
```

## Decision table

> [!DEF] Monotonic deque
> A deque whose contents are kept in increasing (or decreasing) order by popping elements from the back that would break the order before each push; its front is then always the current minimum (or maximum) of a sliding window.

> [!DEF] Fenwick tree (binary indexed tree)
> An array-based structure that stores partial sums over ranges chosen by the bits of each index, so both "add to element i" and "sum of the first i elements" take O(log n).

> [!DEF] Segment tree
> A binary tree over an array where each node stores a summary (sum, min, max) of one contiguous range and its children split that range in half, so range queries and updates take O(log n).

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

```diagram
{"type":"array","title":"RandomizedSet: vals (array) + pos (value -> index)","rows":[{"label":"vals","cells":["-"]},{"label":"pos","cells":["{}"],"indices":false}],
 "note":"Both structures start empty.",
 "steps":[
  {"rows":[{"label":"vals","cells":[5],"ok":[0]},{"label":"pos","cells":["5:0"],"indices":false,"ok":[0]}],"note":"insert 5: vals [5], pos {5:0}."},
  {"rows":[{"label":"vals","cells":[5,8],"ok":[1]},{"label":"pos","cells":["5:0","8:1"],"indices":false,"ok":[1]}],"note":"insert 8: vals [5, 8], pos {5:0, 8:1}."},
  {"rows":[{"label":"vals","cells":[5,8,2],"ok":[2]},{"label":"pos","cells":["5:0","8:1","2:2"],"indices":false,"ok":[2]}],"note":"insert 2: vals [5, 8, 2], pos {5:0, 8:1, 2:2}."},
  {"rows":[{"label":"vals","cells":[2,8,2],"hl":[0,2]},{"label":"pos","cells":["5:0","8:1","2:2"],"indices":false,"hl":[0]}],"pointers":[{"row":0,"at":0,"label":"i"},{"row":0,"at":2,"label":"last"}],"note":"remove 5: pos says i = 0; last = 2. Copy last into the hole: vals [2, 8, 2]."},
  {"rows":[{"label":"vals","cells":[2,8,2],"hl":[0]},{"label":"pos","cells":["5:0","8:1","2:0"],"indices":false,"hl":[2]}],"pointers":[{"row":0,"at":0,"label":"i"}],"note":"pos[2] = 0: the moved value's index is updated."},
  {"rows":[{"label":"vals","cells":[2,8],"ok":[0,1]},{"label":"pos","cells":["2:0","8:1"],"indices":false,"ok":[0,1]}],"note":"pop_back -> vals [2, 8]; erase 5 -> pos {2:0, 8:1}. No shifting, so O(1)."},
  {"rows":[{"label":"vals","cells":[2,8],"hl":[0,1]},{"label":"pos","cells":["2:0","8:1"],"indices":false}],"note":"getRandom: vals[rand() % 2], each value equally likely because vals is dense."}]}
```

> [!PITFALL] Order of updates in remove
> Update `pos[last]` before `pos.erase(x)`. If x is itself the last element, erasing first and then writing `pos[last] = i` would re-insert the removed value into the map.

## More combinations worth knowing

- **LRU cache:** hash map (key -> list node) + doubly linked list (recency order). get/put O(1): look up the node, move it to the front; evict from the back.

```diagram
{"type":"flow","title":"LRU cache = hash map + doubly linked list","gap":[170,100],"nodes":[
 {"id":"m","label":"unordered_map","sub":"key -> list iterator","kind":"store","col":1,"row":0,"hl":true},
 {"id":"a","label":"key 3","sub":"front: most recent","col":0,"row":1},
 {"id":"b","label":"key 1","col":1,"row":1},
 {"id":"c","label":"key 2","sub":"back: evict next","col":2,"row":1}],
 "edges":[{"from":"m","to":"a","style":"dashed"},{"from":"m","to":"b","style":"dashed"},{"from":"m","to":"c","style":"dashed"},
 {"from":"a","to":"b","dir":"both"},{"from":"b","to":"c","dir":"both"}],
 "caption":"The map finds a node in O(1); the list moves it to the front or evicts the back in O(1)."}
```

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

> [!DEEP] Big-O ties are broken by memory layout
> - **Cache effects:** a `vector` scan streams through contiguous memory that the prefetcher loves; a `list` or `set` traversal chases pointers to scattered nodes, often a cache miss each (around 100 ns versus about 1 ns for L1). For n up to a few thousand, a linear scan of a sorted `vector` routinely beats `std::set`, and Stroustrup's well-known benchmark shows `vector` insert-in-sorted-position beating `list` despite O(n) shifting.
> - **`std::unordered_map` is node-based chaining** because the standard requires stable references and the bucket API. Open-addressing tables (Abseil `flat_hash_map` / Swiss tables, 2017; `ankerl::unordered_dense`) store entries inline with SIMD-probed metadata and are typically 2-3x faster. Linear probing is the most cache-friendly probe sequence but needs a good hash and load factor below about 0.7-0.9.
> - **Balanced trees in practice:** red-black trees (`std::map`) have about 3 pointers plus colour per node; B-trees (Abseil `btree_map`, databases) pack many keys per node, cutting cache misses by the node fan-out.
> - **Heaps:** `priority_queue` is a binary heap in a vector, which is why it is faster than a `set` used as a priority queue even though both are O(log n). It cannot decrease-key or delete arbitrary items; use lazy deletion or an indexed heap.
> - **Randomness:** `rand() % n` is biased and low quality; in production use `std::mt19937` with `std::uniform_int_distribution`.

## Common pitfalls

> [!PITFALL] Two structures, one truth
> Combining structures buys speed at the price of an invariant: every update must touch both. Most bugs in RandomizedSet and LRU solutions are a forgotten update in one of them (a stale index, a dangling iterator, an evicted key still in the map).

- Reaching for `map` when you only need lookups (pay O(log n) for nothing), or `unordered_map` when you need order.
- Using a heap when you need to delete arbitrary elements (use a `set` or lazy deletion).
- Using `vector::erase` in a loop for frequent middle deletions.
- Forgetting that combining structures means keeping them in sync on every update.

### Interview angle

> [!INTERVIEW]
> Design questions (LRU cache, RandomizedSet, time-based store) are pure data-structure selection. Walk through each operation, state the cost with each candidate structure, and explain why the combination meets every requirement. This narrative is exactly what is graded.

### Practice
- [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) (Medium) - array + hash map
- [LRU Cache](https://leetcode.com/problems/lru-cache/) (Medium) - hash map + doubly linked list
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/) (Medium) - map + binary search
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (Medium) - hash map + heap
- [Design Twitter](https://leetcode.com/problems/design-twitter/) (Medium) - lists + heap merge

> [!REMEMBER]
> - List the operations, find the bottleneck, pick the structure that makes it cheap.
> - Hash for lookup, tree for order and nearest, heap for repeated min/max, deque for ends, prefix sums or Fenwick for ranges, DSU for connectivity.
> - If one structure cannot do it all, combine two and update both on every operation (swap-with-last for O(1) array removal).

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

> [!TLDR]
> A one-page recall drill of the whole foundations track: complexity budgets, structure costs, algorithm guarantees, bit and math tricks, and paradigm signals. Cover the answers, say them aloud, and send yourself back to any lesson where you hesitate.

> [!DEF] Retrieval practice
> A study method in which you pull an answer out of memory before checking it, instead of re-reading the material; the act of recalling is what strengthens long-term memory.
> *Example:* covering the answer column of a table and saying each answer aloud.

## How to use this lesson

Cover the right column and answer aloud. Anything you hesitate on, revisit its lesson. Speed matters: in an interview these facts should come out instantly so your thinking goes into the problem.

> [!KEY]
> Retrieval, not re-reading, is what strengthens memory. A fact you can produce in under two seconds is one you can build on while solving; a fact you have to reconstruct steals working memory from the problem.

```diagram
{"type":"mindmap","center":"DSA foundations","branches":[
 {"label":"Complexity","items":["1e8 ops/s","n -> allowed O(...)","amortized vs average"]},
 {"label":"Linear structures","items":["array, string","linked list","stack, queue, deque"]},
 {"label":"Lookup and order","items":["hash table","BST, std::map","heap","trie"],"hl":true},
 {"label":"Algorithms","items":["sorting","binary search","BFS, DFS","recursion"]},
 {"label":"Tricks","items":["bits","gcd, mod, fast power","sieve, nCr"]},
 {"label":"Paradigms","items":["brute force","greedy","divide and conquer","DP"]}]}
```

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

> [!PITFALL] The bugs that cost the most interviews
> Unsigned wrap-around (`v.size() - 1`), accidental inserts (`m[key]`), and marking BFS nodes visited too late are silent: the code compiles, passes the sample, and fails on hidden tests. Scan for these three before you say "done".

- `v.size() - 1` on an empty vector wraps around.
- `m[key]` inserts; use `count` or `find`.
- Comparator with `<=` is undefined behaviour.
- Marking BFS visited on pop instead of push.
- `priority_queue` is a max-heap by default.
- `(x & 1) == 0` needs parentheses.
- Recursion depth of 1e5+ can overflow the stack.

> [!DEEP] Three distinctions experts keep sharp
> - **Amortized vs average vs worst case:** amortized O(1) for `push_back` is a guarantee over any sequence of operations (the potential argument: each doubling's copy is paid for by the cheap pushes since the last one); average O(1) for a hash table assumes well-spread keys and can degrade to O(n) on adversarial input; worst case bounds every single operation.
> - **Constants and memory matter at equal Big-O:** contiguous arrays beat pointer-based structures by large factors because of caches; `std::sort` (introsort: quicksort, switching to heapsort past depth about 2 log n and to insertion sort for small ranges) is O(n log n) worst case and fast in practice.
> - **Lower bounds frame what is possible:** comparison sorting needs \( \log_2 n! = \Theta(n \log n) \) comparisons; reading the input is \( \Omega(n) \). If your solution meets the bound, stop optimising the asymptotics and polish the code.

### Interview angle

> [!INTERVIEW]
> Interviewers rarely ask these facts directly; they show up inside your reasoning. "n is 1e5, so I need O(n log n)", "I will use a min-heap of size k, O(n log k)", "BFS because the graph is unweighted". Saying the fact and its consequence in one breath is what signals fluency.

### Practice
- [Two Sum](https://leetcode.com/problems/two-sum/) (Easy) - hashing
- [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) (Easy) - stack
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) (Easy) - linked list
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium) - graph traversal
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium) - heap or quickselect
- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) (Medium) - trie

> [!REMEMBER]
> - Constraints pick the complexity: about 1e8 simple operations per second.
> - Operations pick the structure: hash for lookup, tree for order, heap for extremes, deque for ends.
> - Hesitation is a signal: any row you could not answer instantly sends you back to its lesson today.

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

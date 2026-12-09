# Map of the C++ track
<!-- mins: 5 | tags: cpp, overview -->

## Why this track exists

Most DSA interviews let you pick a language, and C++ is a strong choice: fast, with a rich standard library (the STL). But C++ also has sharp edges. Interviewers at product companies use those edges to test depth: "what happens when this vector grows?", "why is this undefined behaviour?", "how do virtual functions work?".

This track has two goals. First, make you fluent enough to write correct LeetCode-style C++ quickly. Second, give you the mental models to answer C++ theory questions confidently.

## The mental model

C++ gives you direct control over three things other languages hide:

1. **Where objects live** (stack vs heap) and **when they die** (scope, destructors).
2. **Whether data is copied, moved or shared** (values, references, pointers, smart pointers).
3. **What the compiler is allowed to assume** (undefined behaviour means "the compiler assumes this never happens").

Almost every C++ interview question is one of these three in disguise.

## Track order

```text
1. Foundations
   compilation model -> types and overflow -> pointers/references/const
   -> memory and undefined behaviour

2. Resource management
   RAII and smart pointers -> copy semantics (rule of 3/5/0)
   -> move semantics -> templates

3. The STL for DSA
   containers (with complexity) -> iterators and invalidation
   -> algorithms -> strings -> lambdas, auto, bindings

4. Interview practice
   LeetCode idioms and common bugs -> class features
   (virtual, static, inline, const, friend) -> concurrency

5. Rapid-fire revision
```

## How to study it

Read each lesson once, then type out the small examples yourself. C++ knowledge sticks through the fingers: the first time you see a `size_t` underflow bug in your own code, you never forget it.

Keep a compiler handy. Compile with warnings and sanitizers when practising:

```bash
g++ -std=c++17 -O2 -Wall -Wextra -fsanitize=address,undefined main.cpp -o main
```

Sanitizers turn silent undefined behaviour into loud, precise error reports.

## What interviewers probe

- **DSA rounds**: correct STL use, complexity of containers, overflow, comparators, passing by reference.
- **C++ theory rounds**: vtables, smart pointers, rule of 3/5/0, move semantics, memory layout, UB.
- **Systems or backend roles**: threads, mutexes, condition variables, atomics, deadlocks.

### Check yourself
- Name the three things C++ lets you control that most interview questions target. :: Where objects live and when they die, whether data is copied/moved/shared, and what the compiler may assume (undefined behaviour).
- Why compile practice code with sanitizers? :: They detect undefined behaviour such as out-of-bounds access, use-after-free and signed overflow at runtime instead of letting it fail silently.
- What does undefined behaviour mean in one line? :: The standard places no requirements on the program; the compiler may assume it never happens.

### Flashcards
- STL :: Standard Template Library: containers, iterators, algorithms.
- Sanitizer flags :: `-fsanitize=address,undefined`.
- Warning flags to always use :: `-Wall -Wextra`.
- Three hidden questions behind most C++ interview questions :: Lifetime and location, copy/move/share, what the compiler assumes.

# How C++ compiles: preprocessing, compiling, linking and the ODR
<!-- mins: 9 | tags: cpp, compilation, linker, odr -->

## The problem

Errors like `undefined reference to foo()` or `multiple definition of bar` confuse people who think of compilation as one step. It is actually a pipeline, and each kind of error belongs to a specific stage. Knowing the stages lets you read errors instantly.

## Intuition

Think of writing a book with co-authors. Each author writes a chapter separately (compilation). Chapters reference each other: "see the table in chapter 4". An editor finally binds the chapters and checks every reference points somewhere real (linking). If chapter 4 has no table, the editor complains, not the author of chapter 2.

## The four stages

```text
main.cpp --preprocess--> translation unit --compile--> main.o --+
util.cpp --preprocess--> translation unit --compile--> util.o --+--link--> program
                                                   libraries --+
```

1. **Preprocessing**: handles lines starting with `#`. `#include` literally pastes the file's text. `#define` macros are substituted. `#if`/`#ifdef` remove code. The result is one big source file called a **translation unit** (TU).
2. **Compilation**: each TU is parsed, type-checked, optimized and turned into machine code in an **object file** (`.o` or `.obj`). Each object file has a symbol table: symbols it *defines* and symbols it *uses but does not define*.
3. **Assembly** is usually folded into compilation.
4. **Linking**: the linker combines object files and libraries, matching every used symbol to exactly one definition, and produces the executable.

You can see each stage with g++: `-E` (preprocess only), `-S` (emit assembly), `-c` (object file), and no flag for the full build.

## Declarations vs definitions

A **declaration** says "this exists": `int add(int, int);`. A **definition** provides the body or storage: `int add(int a, int b) { return a + b; }`.

Headers (`.h`) usually contain declarations; source files (`.cpp`) contain definitions. Each `.cpp` that calls `add` includes the header so it compiles, and the linker later finds the one definition.

```cpp
// math.h
#pragma once                 // include guard: paste this header only once per TU
int add(int a, int b);

// math.cpp
#include "math.h"
int add(int a, int b) { return a + b; }

// main.cpp
#include "math.h"
int main() { return add(2, 3); }
```

`#pragma once` (or the classic `#ifndef X / #define X / #endif` guard) prevents the same header being pasted twice into one TU, which would cause redefinition errors for classes.

## The One Definition Rule (ODR)

- Every non-inline **function and variable** used in the program must be defined **exactly once in the whole program**.
- **Classes, inline functions, inline variables and templates** may be defined in multiple TUs (they live in headers), but every definition must be **identical**.

Violating the first part gives linker errors. Violating the second part (two different definitions of the same class in different files) is undefined behaviour with **no diagnostic required**: it may silently misbehave.

## Reading common errors

| Error | Stage | Typical cause |
|---|---|---|
| `'foo' was not declared in this scope` | compile | missing include or typo |
| `undefined reference to 'foo()'` | link | declared but never defined, or the `.cpp` was not compiled/linked |
| `multiple definition of 'foo'` | link | non-inline function or global variable defined in a header included by two `.cpp` files |
| `redefinition of 'class X'` | compile | header included twice in one TU without guards |

## Worked example: the header-definition trap

```cpp
// util.h (no inline)
int square(int x) { return x * x; }
```

If both `a.cpp` and `b.cpp` include this header, each object file defines `square`. The linker sees two definitions: `multiple definition of square`. Fixes: mark it `inline`, or move the body to `util.cpp` and keep only the declaration in the header.

## Linkage keywords

- `static` at namespace scope, or an **anonymous namespace**, gives **internal linkage**: the name is private to its TU, so two files can each have a helper called `helper` without conflict.
- `extern int counter;` declares a global defined elsewhere.

## Why templates live in headers

A template is a recipe, not code. The compiler generates code only when it sees a use like `maxOf<int>`, and it needs the full template body at that moment. So template definitions go in headers, and the ODR exemption allows the resulting identical instantiations in many TUs.

## Pitfalls

- Defining global variables in headers (`int counter = 0;`). Use `inline int counter = 0;` (C++17) or `extern` plus one definition.
- Macros ignore scope and types: `#define SQ(x) x*x` makes `SQ(a+1)` expand to `a+1*a+1`. Prefer `constexpr` functions.
- Thinking `#include` imports a module. It pastes text, which is why large headers slow compilation.

### Interview angle

"What happens when you compile a C++ program?" Walk through the four stages. "Difference between a compile error and a linker error?" Compile errors are per-file syntax and type problems; linker errors are missing or duplicate symbols across files. Bonus: explain ODR and why templates are in headers.

### Check yourself
- What does the preprocessor do with `#include`? :: Literally pastes the contents of the named file into the translation unit.
- What is a translation unit? :: One source file after preprocessing, with all includes expanded; the unit the compiler turns into an object file.
- What causes `undefined reference` errors? :: The linker found a use of a symbol but no definition, e.g. a declared but undefined function or an unlinked source file.
- State the ODR in two parts. :: Non-inline functions and variables must be defined exactly once in the program; classes, inline functions and templates may be defined in several TUs but all definitions must be identical.
- Why must template definitions be visible in headers? :: The compiler instantiates templates at the point of use and needs the full body in that translation unit.

### Flashcards
- Pipeline :: Preprocess, compile (and assemble), link.
- `#pragma once` :: Include guard: the header is pasted at most once per translation unit.
- Internal linkage :: `static` at namespace scope or an anonymous namespace; name private to one TU.
- Fix for function defined in header included twice :: Mark it `inline` or move the body to a `.cpp`.
- g++ stage flags :: `-E` preprocess, `-S` assembly, `-c` object file.
- ODR violation with differing class definitions :: Undefined behaviour, no diagnostic required.
- Macro pitfall example :: `#define SQ(x) x*x` with `SQ(a+1)` gives `a+1*a+1`.

# Types, integer sizes, overflow and casts
<!-- mins: 10 | tags: cpp, types, overflow, casts -->

## The problem

The most common wrong answer in C++ DSA solutions is not a logic error; it is integer overflow. A product of two values up to 1e5 silently wraps, and the program prints garbage on large tests. Knowing exact ranges and how C++ converts between types prevents a whole class of failures.

## Intuition

An `int` is a car odometer with a fixed number of digits. Drive past the maximum and, for unsigned types, it rolls back to zero. For signed types, C++ goes further: overflow is undefined behaviour, so the compiler is allowed to assume it never happens and may optimize your code in surprising ways.

## Integer sizes

The standard sets minimums; real platforms are fairly uniform:

| Type | Minimum | Typical 64-bit | Max value (typical) |
|---|---|---|---|
| `char` | 8 bits | 8 bits | 127 or 255 |
| `short` | 16 | 16 | 32,767 |
| `int` | 16 | 32 | 2,147,483,647 (about 2.1e9) |
| `long` | 32 | 32 on Windows, 64 on Linux | varies |
| `long long` | 64 | 64 | about 9.22e18 |

Because `long` differs between Windows and Linux, use `long long` or fixed-width types (`int32_t`, `int64_t`, `uint64_t` from `<cstdint>`) when width matters. Limits are in `<climits>`: `INT_MAX`, `INT_MIN`, `LLONG_MAX`, or `std::numeric_limits<int>::max()`.

Handy facts: `1e9 + 7` fits in `int`; the product of two such values needs `long long`. `INT_MAX + 1` overflows. Sums of 1e5 values each up to 1e9 reach 1e14: `long long`.

## Signed vs unsigned overflow

- **Unsigned** arithmetic wraps modulo 2^n by definition. `0u - 1` is `4294967295` for 32-bit unsigned.
- **Signed** overflow is **undefined behaviour**. Not "wraps to negative": the compiler may, for example, assume `i + 1 > i` is always true and delete your overflow check.

## Worked example: overflow before assignment

```cpp
int a = 100000, b = 100000;
long long bad  = a * b;            // multiplication done in int: overflow (UB)
long long good = 1LL * a * b;      // 1LL promotes the whole expression to long long
long long also = (long long)a * b; // same idea
```

The type of an expression is decided by its operands, not by the variable you store it in. Promote *before* the operation.

## Implicit conversions that bite

- **Mixed signed/unsigned comparison**: the signed value converts to unsigned. `-1 < v.size()` is **false**, because `-1` becomes a huge unsigned number.
- **Integer division truncates toward zero**: `7 / 2 == 3`, `-7 / 2 == -3`, `-7 % 2 == -1`. For a non-negative modulo use `((a % m) + m) % m`.
- **Shifts**: `1 << 31` does not produce 2^31 as an `int`, and shifting by the type's width or more is UB. Write `1LL << k` for large `k`.
- **Floating literals**: `1e9` is a `double`. `int x = 1e9;` is fine (exact), but `pow(10, 9)` returns a `double` that may be `999999999.99...`; never use `pow` for integer powers.
- **Doubles** hold about 15-16 significant digits. Never compare with `==`; compare `fabs(a - b) < 1e-9`.

## Ceiling division

For positive integers: `(a + b - 1) / b`. Avoid `ceil((double)a / b)`, which can be off for large values due to rounding.

## The four C++ casts

| Cast | Use for | Notes |
|---|---|---|
| `static_cast<T>(x)` | well-defined conversions: int to double, base to derived pointer when you know the type | checked at compile time only |
| `dynamic_cast<T*>(p)` | safe downcast in a polymorphic hierarchy | runtime check via RTTI; returns `nullptr` (pointer) or throws `std::bad_cast` (reference); needs a virtual function in the base |
| `const_cast<T>(x)` | add or remove `const` | modifying an object that was originally const is UB |
| `reinterpret_cast<T>(x)` | reinterpret bits, pointer to integer | almost never needed in interviews |

C-style casts `(int)x` silently try these in sequence, which can hide dangerous conversions. In interviews, use `static_cast` for numeric conversions; `(long long)` is acceptable in quick DSA code.

## Pitfalls

- `int mid = (lo + hi) / 2;` overflows when both are near `INT_MAX`. Use `lo + (hi - lo) / 2`.
- `accumulate(v.begin(), v.end(), 0)` sums in `int` because the initial value is `int`. Use `0LL`.
- `abs(INT_MIN)` and `INT_MIN / -1` overflow.
- `char` may be signed or unsigned depending on the platform; cast to `unsigned char` before indexing a 256-entry table.

### Interview angle

DSA interviewers watch for `long long` where needed and safe midpoint computation. Theory interviewers ask "is signed overflow defined?" (no, UB) and "difference between `static_cast` and `dynamic_cast`?" (compile-time vs runtime-checked downcast).

### Check yourself
- What is `INT_MAX` approximately, and what about `LLONG_MAX`? :: About 2.1e9 (2^31 - 1) and about 9.2e18 (2^63 - 1).
- Why does `long long x = a * b;` overflow for two ints? :: The multiplication is performed in `int` before conversion; promote first with `1LL * a * b`.
- Signed vs unsigned overflow behaviour? :: Unsigned wraps modulo 2^n by definition; signed overflow is undefined behaviour.
- Why is `-1 < v.size()` false? :: The comparison converts `-1` to an unsigned `size_t`, giving a huge value.
- When does `dynamic_cast` return `nullptr`? :: When downcasting a pointer to a type the object is not actually an instance of (requires a polymorphic base).

### Flashcards
- `int` range (typical) :: -2,147,483,648 to 2,147,483,647.
- `long` on Windows vs Linux 64-bit :: 32 bits vs 64 bits.
- Safe midpoint :: `lo + (hi - lo) / 2`.
- Non-negative modulo :: `((a % m) + m) % m`.
- `-7 / 2` and `-7 % 2` in C++ :: -3 and -1 (truncation toward zero).
- Integer ceiling division :: `(a + b - 1) / b` for positive values.
- Why not `pow` for integers :: Returns double; rounding can give off-by-one results.
- `const_cast` danger :: Modifying an originally const object is UB.

# Pointers, references, const correctness and parameter passing
<!-- mins: 9 | tags: cpp, pointers, references, const -->

## The problem

Every function call in C++ makes a choice: copy the argument, or refer to the caller's object. Choosing wrong costs either performance (copying a million-element vector per call) or correctness (modifying something the caller did not expect). Pointers, references and `const` are how you express that choice.

## Intuition

A **pointer** is a slip of paper with a house address written on it. You can erase it and write a different address, or leave it blank (null). A **reference** is a nickname for a specific house. Once given, the nickname always means that house, and there is no "blank" nickname.

## Precise mechanism

```cpp
int x = 10, y = 20;

int* p = &x;    // p holds the address of x
*p = 11;        // dereference: x is now 11
p = &y;         // reseat: p now points to y
p = nullptr;    // pointers can be null

int& r = x;     // r is another name for x; must be initialized
r = 12;         // x is now 12
r = y;          // NOT reseating: assigns y's value (20) to x
```

| | Pointer | Reference |
|---|---|---|
| Can be null | yes | no (in valid code) |
| Can be reseated | yes | no |
| Must be initialized | no | yes |
| Arithmetic | yes (`p + 1`) | no |
| Syntax to access | `*p`, `p->m` | plain name |

Use references by default for parameters; use pointers when "no object" is a valid input or you need to reseat.

## const correctness

Read declarations right to left:

```cpp
const int* a;        // pointer to const int: can't modify *a, can reseat a
int* const b = &x;   // const pointer to int: can modify *b, can't reseat b
const int* const c = &x;  // neither
```

`const` documents intent and lets the compiler enforce it. A `const` reference parameter promises the function will not modify the argument, and it can bind to temporaries:

```cpp
void greet(const std::string& name);  // greet("asha") works: temporary binds to const&
void edit(std::string& name);         // edit("asha") fails: non-const ref can't bind to a temporary
```

## Parameter passing rules of thumb

| Situation | Signature |
|---|---|
| Small, cheap type (int, double, char, pointers) | `f(int x)` by value |
| Large object, read-only | `f(const std::vector<int>& v)` |
| Function must modify caller's object | `f(std::vector<int>& v)` |
| Function keeps its own copy anyway (sink) | `f(std::string s)` then `std::move(s)` into a member |
| Optional object | `f(const Node* n)` (may be `nullptr`) |

## Worked example: the cost of passing by value

```cpp
// O(n) copy on every call: with 1e5 recursive calls this is 1e10 work
int dfsBad(std::vector<int> adj, int u);

// O(1) to pass
int dfsGood(const std::vector<int>& adj, int u);
```

On LeetCode, a solution that is O(n log n) on paper but passes a vector by value inside recursion often gets Time Limit Exceeded.

## Returning references

Returning a reference to a local variable is a bug: the local dies when the function returns, leaving a **dangling reference**.

```cpp
const std::string& bad() {
    std::string s = "hi";
    return s;          // dangling: s is destroyed here
}
```

Return by value instead; the compiler elides or moves the copy, so it is cheap.

## Arrays decay to pointers

A C array passed to a function becomes a pointer to its first element; its size is lost. Inside the function, `sizeof(arr)` gives the pointer size (8), not the array size. Prefer `std::vector` or `std::array`, which know their size.

## Pitfalls

- Using `NULL` or `0` for pointers; use `nullptr`, which has its own type and avoids overload ambiguity.
- Dereferencing null or uninitialized pointers: undefined behaviour.
- Thinking `r = y` reseats a reference: it assigns through it.
- Taking `const T&` for an `int`: harmless but pointless; small types are cheaper by value.

### Interview angle

"Pointer vs reference?" is basic but expected: list null, reseating, initialization and arithmetic. "When pass by const reference?" For large read-only objects. Interviewers also notice `vector<int> nums` without `&` in your function signatures.

### Check yourself
- Give three differences between pointers and references. :: Pointers can be null, can be reseated and need not be initialized; references cannot be null, cannot be reseated and must be initialized.
- What is the difference between `const int* p` and `int* const p`? :: The first is a pointer to const int (data read-only, pointer reseatable); the second is a const pointer (pointer fixed, data modifiable).
- Why can `const std::string&` accept a string literal while `std::string&` cannot? :: A temporary string is created from the literal, and only const lvalue references (or rvalue references) can bind to temporaries.
- What goes wrong when you return a reference to a local? :: The local is destroyed at return, so the caller holds a dangling reference; using it is undefined behaviour.

### Flashcards
- Read `const` declarations :: Right to left: `const int* p` is pointer to const int.
- Default for large read-only parameters :: `const T&`.
- Default for small types like int :: Pass by value.
- `nullptr` vs `NULL` :: `nullptr` has type `std::nullptr_t`, avoiding integer overload ambiguity.
- Array passed to a function :: Decays to a pointer; size is lost.
- Assigning to a reference :: Assigns to the referred object; references never reseat.

# Memory: stack vs heap, new/delete and undefined behaviour
<!-- mins: 11 | tags: cpp, memory, stack, heap, ub -->

## The problem

In garbage-collected languages, memory "just works". In C++ you decide where each object lives and when it is freed. Get it wrong and you get leaks, crashes, or worse: programs that seem to work on your laptop and fail on the judge.

## Intuition

The **stack** is a pile of plates in a cafeteria: each function call puts a plate (frame) on top, and returning removes it. Fast and automatic, but the pile has limited height. The **heap** is a warehouse: you request space of any size, get a ticket (pointer), and must return the space yourself.

## Process memory layout

```text
high addresses
+------------------+
|      stack       |  grows down: locals, return addresses, function frames
|        |         |
|        v         |
|                  |
|        ^         |
|        |         |
|       heap       |  grows up: new / malloc
+------------------+
|   data / bss     |  globals and statics (bss = zero-initialized)
+------------------+
|   text (code)    |  machine instructions, read-only
+------------------+
low addresses
```

## Stack vs heap

| | Stack | Heap |
|---|---|---|
| Allocation | move the stack pointer: nearly free | allocator call: slower |
| Lifetime | ends automatically at scope exit | until `delete` (or smart pointer release) |
| Size limit | small: about 1 MB default on Windows, 8 MB typical on Linux | large: limited by RAM |
| Typical use | locals, small fixed arrays | dynamic size, outlives scope, large data |

`std::vector<int> v(1000000);` is a small object on the stack (pointer, size, capacity) whose elements live on the heap. That is why large data belongs in vectors, not local arrays: `int a[10000000];` inside a function overflows the stack, while a global array of the same size lives in bss and is fine.

## new and delete

```cpp
int* p = new int(5);        // one int on the heap
delete p;                   // free it

int* arr = new int[100];    // array
delete[] arr;               // must use delete[] for arrays
```

Mismatching `new[]` with `delete` (or `new` with `delete[]`) is undefined behaviour. In modern C++, you rarely write `new`/`delete` directly; use containers and smart pointers.

## The classic memory bugs

- **Leak**: heap memory never freed. Often caused by an early `return` or an exception between `new` and `delete`.
- **Dangling pointer**: pointer to memory that has been freed or to a local that has gone out of scope.
- **Use-after-free**: dereferencing a dangling pointer.
- **Double free**: deleting the same pointer twice.
- **Invalidated pointer into a vector**: `int* p = &v[0]; v.push_back(1);` may reallocate, leaving `p` dangling.

## Worked example: a leak on an exception path

```cpp
void process() {
    int* buf = new int[1000];
    if (!validate()) return;     // leak: early return skips delete
    risky();                     // leak if risky() throws
    delete[] buf;
}

void processFixed() {
    std::vector<int> buf(1000);  // freed automatically on every path
    if (!validate()) return;
    risky();
}
```

The fix is RAII, covered in the next lesson: tie the resource to an object whose destructor frees it.

## Undefined behaviour catalogue

Undefined behaviour (UB) means the standard imposes no requirements. The program may crash, print wrong output, or appear to work. Compilers *exploit* UB: they assume it cannot happen and optimize accordingly.

| UB | Example |
|---|---|
| Out-of-bounds access | `v[v.size()]`, `a[-1]` |
| Null or dangling dereference | `*nullptr`, use after `delete` |
| Signed integer overflow | `INT_MAX + 1` |
| Reading an uninitialized variable | `int x; cout << x;` |
| Double delete, mismatched `new[]`/`delete` | `delete p; delete p;` |
| Data race | two threads write the same variable without synchronization |
| Shift by negative or by at least the bit width | `1 << 32` for 32-bit int |
| Modifying a string literal | `char* s = (char*)"hi"; s[0] = 'H';` |
| Missing `return` in a non-void function | falling off the end |
| Division by zero, `INT_MIN / -1` | |
| Using an invalidated iterator | erase then `++it` |
| Comparator violating strict weak ordering in `sort` | `return a <= b;` |

`v.at(i)` is the bounds-checked alternative to `v[i]`: it throws `std::out_of_range`.

## Why "it worked on my machine" happens

With UB, the same binary can behave differently across compilers, optimization levels, or even runs. Out-of-bounds reads may hit memory that happens to be valid locally. On the judge, with `-O2` and different layout, it crashes or returns garbage. Treat any UB as a bug even if tests pass.

## Tools

- `-fsanitize=address` (ASan): out-of-bounds, use-after-free, leaks.
- `-fsanitize=undefined` (UBSan): signed overflow, bad shifts, null dereference.
- `-D_GLIBCXX_DEBUG`: checked STL containers and iterators in libstdc++.
- Valgrind on Linux.

### Interview angle

"Stack vs heap?" Expect to mention lifetime, speed, size limits and what lives where. "What is undefined behaviour? Give examples." List five from the table and explain that the compiler assumes UB never happens. "Why did my recursive DFS crash at n = 1e6?" Stack overflow: frames exceed the stack size.

### Check yourself
- Why is stack allocation faster than heap allocation? :: It only moves the stack pointer; heap allocation calls an allocator that must find and track free blocks.
- Where do a `std::vector`'s elements live? :: On the heap; the vector object itself (pointer, size, capacity) can live on the stack.
- What is a dangling pointer? :: A pointer to memory that has been freed or to an object whose lifetime has ended.
- Why can't you rely on UB code that passes your tests? :: The compiler may optimize assuming UB never happens, so behaviour can change with compiler, flags or memory layout.
- What must match `new[]`? :: `delete[]`; mixing with plain `delete` is undefined behaviour.

### Flashcards
- Default stack size :: About 1 MB on Windows (MSVC), about 8 MB typical on Linux.
- Big array inside a function :: Stack overflow risk; use a vector or a global array.
- ASan detects :: Out-of-bounds, use-after-free, double free, leaks.
- UBSan detects :: Signed overflow, invalid shifts, null dereference and other UB.
- Bounds-checked vector access :: `v.at(i)` throws `std::out_of_range`.
- bss segment :: Zero-initialized globals and statics.
- Leak on exception path fix :: RAII: let a destructor free the resource.

# RAII and smart pointers
<!-- mins: 11 | tags: cpp, raii, smart-pointers, memory -->

## The problem

Manual `delete` must run on every path out of a function: normal returns, early returns, and exceptions. Humans forget. Locks have the same issue: forget `unlock()` on one path and the program deadlocks.

## Intuition

RAII is a hotel key card that automatically deactivates when you check out. You never have to remember to hand it back; leaving the hotel (scope) does it for you.

## RAII: Resource Acquisition Is Initialization

The rule: **acquire a resource in a constructor and release it in the destructor**. Because C++ guarantees destructors run when objects go out of scope, including during exception unwinding, the resource is always released.

```cpp
class File {
    FILE* f_;
public:
    explicit File(const char* path) : f_(std::fopen(path, "r")) {
        if (!f_) throw std::runtime_error("open failed");
    }
    ~File() { std::fclose(f_); }
    File(const File&) = delete;            // owning a handle: forbid copies
    File& operator=(const File&) = delete;
    FILE* get() const { return f_; }
};
```

STL examples: `std::vector` (memory), `std::string`, `std::lock_guard` (mutex), `std::fstream` (file), smart pointers (heap objects).

## std::unique_ptr: exclusive ownership

```cpp
auto p = std::make_unique<Node>(5);   // C++14
p->val = 6;
// auto q = p;                         // error: cannot copy
auto q = std::move(p);                 // ownership transferred; p is now null
```

- Exactly one owner. Move-only.
- Zero overhead compared to a raw pointer with the default deleter.
- Freed when the owner goes out of scope.
- Default choice for owning heap objects: tree children, polymorphic objects in a container (`vector<unique_ptr<Shape>>`).

Custom deleter example: `std::unique_ptr<FILE, decltype(&fclose)> f(fopen("a.txt", "r"), &fclose);`

## std::shared_ptr: shared ownership

```cpp
auto a = std::make_shared<Config>();
auto b = a;                  // reference count = 2
a.reset();                   // count = 1
// object destroyed when b goes out of scope (count = 0)
```

- A **control block** stores the strong count, the weak count and the deleter.
- `make_shared` allocates object and control block in one allocation (faster, better locality).
- Count updates are atomic, so copying a `shared_ptr` across threads is safe. The *pointed-to object* is not automatically thread-safe.
- Cost: two pointers per `shared_ptr`, atomic increments on copy.

## std::weak_ptr: non-owning observer

A `weak_ptr` refers to an object managed by `shared_ptr` without keeping it alive. To use it, call `lock()`, which returns a `shared_ptr` (empty if the object is gone).

```cpp
std::weak_ptr<Config> w = b;
if (auto sp = w.lock()) { /* object still alive, use sp */ }
```

## Worked example: the reference cycle leak

```cpp
struct Child;
struct Parent { std::shared_ptr<Child> child; ~Parent() { puts("~Parent"); } };
struct Child  { std::shared_ptr<Parent> parent; ~Child() { puts("~Child"); } };

void leak() {
    auto p = std::make_shared<Parent>();
    auto c = std::make_shared<Child>();
    p->child = c;
    c->parent = p;
}   // neither destructor runs: each keeps the other's count at 1
```

When `leak` returns, the local `p` and `c` are destroyed, dropping each count from 2 to 1. The objects still own each other, so the counts never reach zero: a leak.

**Fix**: make the back-pointer weak: `std::weak_ptr<Parent> parent;`. Ownership should form a tree (parents own children); back-references and observers use `weak_ptr` or raw non-owning pointers.

## Choosing

| Need | Use |
|---|---|
| Single owner | `unique_ptr` |
| Genuinely shared lifetime, unclear last owner | `shared_ptr` |
| Observe a shared object without owning; break cycles | `weak_ptr` |
| Non-owning access where lifetime is guaranteed | raw pointer or reference |

## Pitfalls

- Creating two `shared_ptr`s from the same raw pointer: two control blocks, double delete. Always use `make_shared` or construct from `new` exactly once.
- Getting a `shared_ptr` to `this` inside a member function: inherit from `std::enable_shared_from_this<T>` and call `shared_from_this()`.
- Passing `shared_ptr` by value everywhere: needless atomic increments. Pass `const T&` or `T*` when the callee does not take ownership.
- Defaulting to `shared_ptr` "to be safe": it hides ownership design and costs performance. Start with `unique_ptr`.

### Interview angle

Very common: "Explain unique_ptr vs shared_ptr vs weak_ptr", "How is shared_ptr implemented?" (control block with strong and weak counts), "How do you break a cycle?" (weak_ptr). Also "What is RAII?" with `lock_guard` as an example beyond memory.

### Check yourself
- What does RAII stand for and what is the rule? :: Resource Acquisition Is Initialization: acquire in the constructor, release in the destructor, so scope exit (including exceptions) frees the resource.
- Why is `unique_ptr` move-only? :: It models exclusive ownership; copying would create two owners and a double delete.
- What is in a `shared_ptr` control block? :: Strong reference count, weak reference count, the deleter (and allocator), and sometimes the object itself with `make_shared`.
- How do two objects pointing to each other via `shared_ptr` leak? :: Each holds the other's count at one, so neither count reaches zero after external owners are gone.
- What does `weak_ptr::lock()` return? :: A `shared_ptr` that keeps the object alive while used, or an empty one if the object has been destroyed.

### Flashcards
- Default owning smart pointer :: `std::unique_ptr` via `std::make_unique`.
- `make_shared` advantage :: One allocation for object and control block; exception-safe.
- Is `shared_ptr` thread-safe? :: Its reference count is; access to the pointed-to object is not.
- Break shared_ptr cycles :: Make back-references `weak_ptr`.
- `enable_shared_from_this` :: Lets a member function safely get a `shared_ptr` to `this`.
- Double control block bug :: Two `shared_ptr`s constructed from the same raw pointer cause a double delete.
- RAII examples beyond memory :: `lock_guard` for mutexes, `fstream` for files.

# Copy semantics and the rule of 3, 5 and 0
<!-- mins: 10 | tags: cpp, copy, rule-of-three, rule-of-five -->

## The problem

The compiler generates copy operations for your classes automatically by copying each member. For a class that owns a raw pointer, that copies the *pointer*, not the data. Now two objects think they own the same buffer, and both destructors free it: a double free.

## Intuition

A shallow copy is photocopying a house key: two people can now open the same house, and if one demolishes it, the other's key is useless. A deep copy builds a second identical house with its own key.

## The special member functions

| Function | Signature | Called when |
|---|---|---|
| Destructor | `~T()` | lifetime ends |
| Copy constructor | `T(const T&)` | `T b = a;`, `T b(a);`, pass/return by value (unless elided) |
| Copy assignment | `T& operator=(const T&)` | `b = a;` on an existing object |
| Move constructor | `T(T&&)` | construct from an rvalue |
| Move assignment | `T& operator=(T&&)` | assign from an rvalue |

Note the difference: `T b = a;` is construction (copy constructor), while `b = a;` on an existing `b` is assignment.

## Worked example: the shallow-copy bug

```cpp
class Buffer {
    int* data_;
    size_t n_;
public:
    explicit Buffer(size_t n) : data_(new int[n]()), n_(n) {}
    ~Buffer() { delete[] data_; }
    // compiler-generated copy copies data_ pointer: shallow
};

void bug() {
    Buffer a(10);
    Buffer b = a;     // b.data_ == a.data_
}                     // b destroyed: delete[]; a destroyed: delete[] again -> double free
```

## Rule of three

**If a class needs a user-defined destructor, copy constructor or copy assignment, it almost certainly needs all three.** A custom destructor signals the class owns a resource, and then default copying is wrong.

```cpp
class Buffer {
    int* data_;
    size_t n_;
public:
    explicit Buffer(size_t n) : data_(new int[n]()), n_(n) {}
    ~Buffer() { delete[] data_; }

    Buffer(const Buffer& o) : data_(new int[o.n_]), n_(o.n_) {      // deep copy
        std::copy(o.data_, o.data_ + n_, data_);
    }

    Buffer& operator=(Buffer o) {      // copy-and-swap: o is a copy
        swap(o);
        return *this;                  // old data freed when o dies
    }

    void swap(Buffer& o) noexcept {
        std::swap(data_, o.data_);
        std::swap(n_, o.n_);
    }
};
```

## Copy-and-swap

Taking the parameter by value makes the copy first. If copying throws, `*this` is untouched (strong exception guarantee). Then swapping hands our old data to the temporary, whose destructor frees it. Self-assignment `a = a` is automatically safe. As a bonus, the same by-value `operator=` also acts as move assignment when called with an rvalue.

## Rule of five

C++11 added move operations. If you define any of destructor, copy constructor, copy assignment, move constructor or move assignment, consider all five. Important detail: **declaring a destructor or copy operation suppresses the implicit move operations**, so the class silently falls back to copying, which is correct but slower.

## Rule of zero

The best rule: **design classes so they need none of these**. Hold resources in members that already manage themselves: `std::vector`, `std::string`, `std::unique_ptr`. Then the compiler-generated versions do the right thing.

```cpp
class Buffer {
    std::vector<int> data_;     // copies deeply, moves cheaply, frees itself
public:
    explicit Buffer(size_t n) : data_(n) {}
};   // no destructor, no copy/move functions needed
```

## Forbidding copies

For unique resources (mutexes, file handles, sockets), delete copying:

```cpp
class Socket {
public:
    Socket(const Socket&) = delete;
    Socket& operator=(const Socket&) = delete;
    Socket(Socket&&) noexcept = default;           // allow moves if meaningful
    Socket& operator=(Socket&&) noexcept = default;
};
```

## Copy elision

Returning a local by value usually does not copy. Since C++17, returning a temporary (`return Buffer(10);`) is guaranteed to construct directly in the caller's storage. Returning a named local (`return b;`) is usually elided too (NRVO) and otherwise moved.

## Pitfalls

- Forgetting the self-assignment case in hand-written `operator=` that deletes first and then copies from itself.
- Writing a destructor "just to log something" and unknowingly disabling implicit moves.
- Implementing copy assignment without returning `*this` by reference, which breaks chaining `a = b = c`.

### Interview angle

"What is the rule of three/five/zero?" is standard. Show the shallow-copy double-free bug, then the deep copy, then say the modern answer is the rule of zero. "Copy constructor vs assignment operator?" Construction of a new object vs overwriting an existing one.

### Check yourself
- Why does the default copy break a class owning a raw pointer? :: It copies the pointer, so two objects share and both free the same memory (double free) or see each other's changes.
- State the rule of three. :: If a class needs a custom destructor, copy constructor or copy assignment, it needs all three.
- What does the rule of zero recommend? :: Use self-managing members like vector, string and unique_ptr so no special member functions need to be written.
- Why is copy-and-swap exception-safe? :: The copy happens before any modification of `*this`; if it throws, the object is unchanged.
- What silently happens to moves if you declare a destructor? :: Implicit move operations are not generated, so moves fall back to copies.

### Flashcards
- `T b = a;` calls :: The copy constructor, not assignment.
- Shallow vs deep copy :: Shallow copies pointers; deep copies the pointed-to data.
- Rule of five additions :: Move constructor and move assignment.
- Copy-and-swap signature :: `T& operator=(T other)` then swap with `other`.
- Forbid copying :: `T(const T&) = delete; T& operator=(const T&) = delete;`
- Guaranteed copy elision :: C++17: returning a prvalue constructs directly in the caller.
- Copy assignment return type :: `T&` returning `*this`.

# Move semantics, rvalue references and perfect forwarding
<!-- mins: 11 | tags: cpp, move, rvalue, forwarding -->

## The problem

Before C++11, returning a big vector from a function or inserting a temporary string into a container meant copying all its data, even though the source was about to be destroyed. Move semantics let you *steal* the guts of an object that nobody needs any more.

## Intuition

Copying is photocopying a 500-page document. Moving is handing over the original folder: instant, and the old owner is left with an empty folder. You only do it when the old owner does not need the document.

## lvalues and rvalues

- An **lvalue** has identity and a name: you can take its address. `x`, `v[0]`, `*p`.
- An **rvalue** is a temporary or a value about to expire: `5`, `a + b`, `std::string("hi")`, a function returning by value.

An **rvalue reference** `T&&` binds only to rvalues. It is how overloads detect "this argument is a temporary, safe to steal from".

```cpp
void take(const std::string& s);   // binds to anything, cannot steal
void take(std::string&& s);        // chosen for rvalues: may steal
```

## The move constructor

```cpp
class Buffer {
    int* data_ = nullptr;
    size_t n_ = 0;
public:
    explicit Buffer(size_t n) : data_(new int[n]()), n_(n) {}
    ~Buffer() { delete[] data_; }

    Buffer(Buffer&& o) noexcept : data_(o.data_), n_(o.n_) {   // steal
        o.data_ = nullptr;                                   // leave source valid
        o.n_ = 0;
    }
    Buffer& operator=(Buffer&& o) noexcept {
        if (this != &o) {
            delete[] data_;
            data_ = o.data_; n_ = o.n_;
            o.data_ = nullptr; o.n_ = 0;
        }
        return *this;
    }
};
```

A move is O(1): copy two fields and null the source. The source must be left in a **valid but unspecified state**: safe to destroy or assign to.

## std::move does not move

`std::move(x)` is just a cast to `T&&`. It says "I no longer need `x`; treat it as an rvalue". The actual stealing happens in the move constructor or move assignment that the cast makes eligible.

```cpp
std::vector<std::string> names;
std::string s = "a long string that would be expensive to copy";
names.push_back(s);              // copies: s is still needed
names.push_back(std::move(s));   // moves: s is now valid but unspecified (likely empty)
```

After `std::move(s)`, only assign to `s` or let it die. Reading it is allowed but meaningless.

## Why noexcept matters

When a `vector` reallocates, it must transfer elements to new storage. If an element's move constructor could throw midway, the vector could not restore the original state, breaking its strong exception guarantee. So `vector` uses `std::move_if_noexcept`: it **moves only if the move constructor is `noexcept`**, otherwise it copies. Always mark move operations `noexcept` when they cannot throw.

## Worked example: where moves happen automatically

```cpp
std::vector<int> makeBig() {
    std::vector<int> v(1000000, 1);
    return v;                        // NRVO or implicit move: never a deep copy
}

auto big = makeBig();                // no copy
std::vector<int> other = std::move(big);   // O(1) move; big is now empty in practice
```

Do **not** write `return std::move(v);` for a local: it disables NRVO (copy elision) and can only make things slower.

## Perfect forwarding

Generic wrappers like `emplace_back` or `make_unique` need to pass arguments to another function *preserving* whether they were lvalues or rvalues.

```cpp
template <class T>
void wrapper(T&& arg) {               // forwarding (universal) reference
    target(std::forward<T>(arg));     // lvalue stays lvalue, rvalue stays rvalue
}
```

`T&&` is a **forwarding reference** only when `T` is a deduced template parameter. Deduction plus **reference collapsing** makes it work:

| Argument | `T` deduced as | `T&&` becomes |
|---|---|---|
| lvalue `std::string` | `std::string&` | `std::string&` (& && collapses to &) |
| rvalue `std::string` | `std::string` | `std::string&&` |

Rule: any `&` in the combination wins; only `&& &&` stays `&&`. `std::forward<T>` casts back to rvalue only if the original was an rvalue.

## push_back vs emplace_back

`push_back(x)` takes an already-built object (copy or move). `emplace_back(args...)` perfectly forwards the constructor arguments and builds the element in place. For `vector<pair<int,int>>`, `v.emplace_back(1, 2)` avoids a temporary pair. For simple types, the difference is negligible.

## Pitfalls

- `std::move` on a `const` object: `const T&&` cannot bind to the move constructor, so it silently copies.
- Using an object after moving from it and expecting its old value.
- Forgetting `noexcept` on move operations: vectors copy instead of moving on growth.
- `return std::move(local);` preventing elision.
- Assuming `T&&` in a non-template function is a forwarding reference; it is a plain rvalue reference.

### Interview angle

Expect: "What does `std::move` do?" (a cast, nothing more), "lvalue vs rvalue?", "Why should move constructors be noexcept?" (vector reallocation), and sometimes "What is perfect forwarding?" with the reference collapsing table. A precise answer to the `noexcept` question stands out.

### Check yourself
- What does `std::move` actually do? :: It casts its argument to an rvalue reference, making it eligible for move operations; it moves nothing itself.
- What state is a moved-from object in? :: Valid but unspecified: it can be destroyed or assigned to, but its value should not be relied on.
- Why should move constructors be `noexcept`? :: `vector` reallocation uses `move_if_noexcept`; without `noexcept` it copies elements to keep its strong exception guarantee.
- When is `T&&` a forwarding reference? :: Only when `T` is a deduced template parameter of that function (or `auto&&`).
- State the reference collapsing rule. :: If either reference is an lvalue reference the result is `&`; only rvalue-to-rvalue gives `&&`.

### Flashcards
- lvalue vs rvalue :: lvalue has identity and an address; rvalue is a temporary or expiring value.
- Cost of moving a vector :: O(1): pointer, size and capacity are transferred.
- `std::forward<T>(x)` :: Casts to rvalue only if the original argument was an rvalue.
- `return std::move(local);` :: Anti-pattern: blocks NRVO.
- Moving a const object :: Silently copies.
- `emplace_back` advantage :: Constructs the element in place by forwarding constructor arguments.
- `move_if_noexcept` :: Moves if the move constructor is noexcept (or the type is not copyable), otherwise copies.

# Templates and generic programming basics
<!-- mins: 10 | tags: cpp, templates, generics -->

## The problem

You write `maxInt(int, int)`, then need `maxDouble`, then `maxString`. The logic is identical; only the type changes. Copy-pasting is error-prone. Templates let you write the logic once and have the compiler generate a version per type.

## Intuition

A template is a cookie cutter. The cutter (template) is not a cookie; pressing it into dough of a given type (instantiation) produces an actual cookie (a real function or class). The STL is built entirely from such cutters: `vector<int>`, `vector<string>`, `map<string, int>`.

## Function templates

```cpp
template <typename T>
T maxOf(T a, T b) {
    return a < b ? b : a;
}

int    x = maxOf(3, 7);                 // T deduced as int
double y = maxOf(2.5, 1.5);             // T deduced as double
// maxOf(1, 2.5);                       // error: T deduced as both int and double
double z = maxOf<double>(1, 2.5);       // explicit: 1 converts to double
```

The template only requires that `T` supports `<` and copying. This implicit contract is checked when instantiated; using `maxOf` with a type lacking `<` produces a (famously long) compile error.

## Class templates

```cpp
template <typename T>
class Stack {
    std::vector<T> items_;
public:
    void push(const T& x) { items_.push_back(x); }
    void pop() { items_.pop_back(); }
    const T& top() const { return items_.back(); }
    bool empty() const { return items_.empty(); }
};

Stack<int> s;
s.push(1);
```

**CTAD** (class template argument deduction, C++17) lets you omit arguments when the constructor makes them obvious: `std::pair p(1, 2.5);` deduces `pair<int, double>`, and `std::vector v{1, 2, 3};` deduces `vector<int>`.

## Non-type template parameters

Templates can take compile-time values:

```cpp
template <typename T, size_t N>
struct FixedArray { T data[N]; size_t size() const { return N; } };

std::array<int, 26> freq{};     // the STL's version: size is part of the type
std::bitset<64> bits;
```

## How instantiation works

Every distinct set of template arguments produces separate machine code: `maxOf<int>` and `maxOf<double>` are two functions. Consequences:

- **Zero runtime overhead**: calls are direct and can be inlined, unlike virtual functions.
- **Code bloat**: many instantiations increase binary size and compile time.
- **Definitions in headers**: the compiler needs the full template body wherever it is used.

## Specialization

You can provide a custom version for a specific type:

```cpp
template <typename T>
std::string describe(const T&) { return "something"; }

template <>
std::string describe<bool>(const bool& b) { return b ? "yes" : "no"; }   // full specialization
```

Class templates also support **partial specialization**, for example a different implementation of `Box<T*>` for all pointer types. `std::vector<bool>` is a famous (and controversial) specialization that packs bits.

## Variadic templates and fold expressions (C++17)

```cpp
template <typename... Ts>
auto sum(Ts... xs) {
    return (xs + ... + 0);       // fold expression: x1 + (x2 + (... + 0))
}
// sum(1, 2, 3) == 6
```

This is how `make_unique`, `emplace_back` and `std::tuple` accept any number of arguments.

## if constexpr (C++17)

Chooses a branch at compile time, discarding the other:

```cpp
template <typename T>
std::string toText(const T& x) {
    if constexpr (std::is_arithmetic_v<T>) return std::to_string(x);
    else return std::string(x);
}
```

Without `if constexpr`, both branches must compile for every `T`, which fails for `T = int` in the `std::string(x)` branch.

## Templates vs virtual functions

| | Templates | Virtual functions |
|---|---|---|
| Polymorphism | compile-time (static) | runtime (dynamic) |
| Call cost | direct, inlinable | indirect through vtable |
| Mix types at runtime in one container | no | yes (`vector<unique_ptr<Base>>`) |
| Binary size | grows per instantiation | one copy |

## Constraining templates

Before C++20, SFINAE ("substitution failure is not an error") with `std::enable_if` removed overloads that do not fit. C++20 **concepts** express requirements directly: `template <std::integral T> T gcdOf(T a, T b);`. For interviews, knowing the names and purpose is usually enough.

## Pitfalls

- Defining a template in a `.cpp` and using it elsewhere: linker error, because no instantiation was generated.
- Inside templates, dependent type names need `typename`: `typename std::vector<T>::iterator it;`.
- Expecting implicit conversions during deduction: `maxOf(1, 2.5)` fails to deduce.

### Interview angle

Typical questions: "Templates vs virtual functions?", "Why are templates defined in headers?", "What is template specialization?". In coding rounds, writing a small generic helper (like a templated `Stack` or `LRUCache<K, V>`) shows fluency.

### Check yourself
- What happens when you call a function template with a new type? :: The compiler instantiates a separate concrete function for that type at compile time.
- Why does `maxOf(1, 2.5)` fail to compile? :: Deduction gets `int` from one argument and `double` from the other; templates do not convert during deduction.
- What is CTAD? :: Class template argument deduction (C++17): template arguments are deduced from constructor arguments, e.g. `std::pair p(1, 2.5)`.
- Give one advantage and one disadvantage of templates versus virtual functions. :: Advantage: no runtime dispatch cost and inlining. Disadvantage: code bloat, longer compiles, and no mixing of types at runtime.
- What does `if constexpr` add? :: Compile-time branch selection; the discarded branch need not compile for that type.

### Flashcards
- Template analogy :: A cookie cutter; instantiation makes the actual cookie.
- Non-type template parameter example :: `std::array<int, 26>` where 26 is part of the type.
- Fold expression for sum :: `(xs + ... + 0)`.
- `typename` keyword need :: For dependent type names inside templates, e.g. `typename vector<T>::iterator`.
- `std::vector<bool>` :: A bit-packed specialization; elements are not real bool objects.
- C++20 template constraints :: Concepts, e.g. `template <std::integral T>`.

# STL containers deep dive
<!-- mins: 14 | tags: cpp, stl, containers, complexity -->

## The problem

Choosing the wrong container turns an O(n log n) algorithm into O(n^2), or gives Time Limit Exceeded from a hidden constant. Interviewers also ask directly: "How does vector grow?", "What is the worst case of unordered_map?". You need both the complexity table and the mechanism behind each entry.

## The complexity table

| Container | Structure | Access | Insert/erase | Search | Ordered? |
|---|---|---|---|---|---|
| `vector` | dynamic array | O(1) index | O(1) amortized at back, O(n) middle | O(n) | no |
| `array<T,N>` | fixed array | O(1) | n/a | O(n) | no |
| `deque` | chunked array | O(1) index | O(1) both ends, O(n) middle | O(n) | no |
| `list` | doubly linked list | O(n) | O(1) at an iterator | O(n) | no |
| `set` / `map` | red-black tree | O(log n) | O(log n) | O(log n) | yes, sorted |
| `multiset` / `multimap` | red-black tree | O(log n) | O(log n) | O(log n) | yes, duplicates |
| `unordered_set` / `unordered_map` | hash table | O(1) avg | O(1) avg, O(n) worst | O(1) avg, O(n) worst | no |
| `priority_queue` | binary heap on vector | O(1) top | O(log n) push/pop | n/a | heap order |
| `stack` / `queue` | adaptor on deque | O(1) top/front | O(1) | n/a | n/a |
| `bitset<N>` | packed bits | O(1) bit | O(N/64) bulk ops | n/a | n/a |

## vector: growth and amortized O(1)

A vector holds a pointer to a heap array, a **size** (elements used) and a **capacity** (slots allocated). When `push_back` finds `size == capacity`, it allocates a bigger array, moves (or copies) all elements, and frees the old one.

Capacity grows geometrically: factor 2 in GCC's libstdc++ and Clang's libc++, 1.5 in MSVC. That is what makes `push_back` **amortized O(1)**: with doubling, building n elements costs at most about n + n/2 + n/4 + ... < 2n element transfers in total.

```cpp
std::vector<int> v;
v.reserve(1000000);          // one allocation up front: no reallocations
for (int i = 0; i < 1000000; ++i) v.push_back(i);
```

`reserve(n)` sets capacity; `resize(n)` changes size (creating elements). `clear()` sets size to 0 but keeps capacity. Reallocation invalidates all pointers, references and iterators into the vector.

## deque, list, array

- `deque`: a map of fixed-size blocks. O(1) push and pop at both ends, O(1) indexing with a slightly higher constant than vector, not contiguous. Default container behind `stack` and `queue`.
- `list`: each node is a separate allocation with prev and next pointers. O(1) insert and erase at a known iterator, and `splice` moves nodes between lists in O(1). Poor cache locality; mostly used for LRU caches.
- `array<T, N>`: fixed-size, lives inline (on the stack for locals), knows its size, no heap allocation.

## set and map: red-black trees

Self-balancing binary search trees keep height O(log n), so insert, erase and find are O(log n), and iteration is in **sorted order**. They support ordered queries: `s.lower_bound(x)` (first element >= x), `s.upper_bound(x)` (first > x), `*s.begin()` (min), `*s.rbegin()` (max).

Always use the **member** `s.lower_bound(x)`. The free function `std::lower_bound(s.begin(), s.end(), x)` works on tree iterators but is O(n), because tree iterators are not random-access.

## multiset: erase carefully

```cpp
std::multiset<int> ms = {5, 5, 5, 7};
ms.erase(ms.find(5));   // removes ONE 5   -> {5, 5, 7}
ms.erase(5);            // removes ALL 5s  -> {7}
```

Used for sliding-window medians and "maintain a sorted bag with duplicates".

## unordered_map: hashing, rehash and worst case

A hash table is an array of **buckets**. A key's hash picks a bucket; colliding keys share a bucket (libstdc++ chains them in a linked list). Average O(1) for insert, find and erase.

- **Load factor** = size / bucket count. When it exceeds `max_load_factor()` (default 1.0), the table **rehashes**: allocates more buckets and redistributes every element, O(n) for that insert, amortized O(1) overall. `reserve(n)` pre-sizes the table to avoid rehashes.
- **Worst case O(n)** per operation when many keys land in one bucket. Adversarial inputs can force this against the default integer hash (known "anti-hash" tests on Codeforces). Defend with a randomized custom hash such as splitmix64.
- No default hash for `pair` or `vector`; you must supply one, or encode a pair as `a * BIG + b` in a `long long`.
- Iteration order is unspecified; never rely on it.

Choose `map` when you need order, ordered queries or guaranteed O(log n); `unordered_map` for raw lookup speed.

## priority_queue: max-heap by default

```cpp
std::priority_queue<int> maxHeap;                                       // largest on top
std::priority_queue<int, std::vector<int>, std::greater<int>> minHeap; // smallest on top

// Custom: min-heap of (dist, node) for Dijkstra
using P = std::pair<long long, int>;
std::priority_queue<P, std::vector<P>, std::greater<P>> pq;

// Custom comparator: returns true if a should come out AFTER b
auto cmp = [](const P& a, const P& b) { return a.first > b.first; };
std::priority_queue<P, std::vector<P>, decltype(cmp)> pq2(cmp);
```

The comparator's meaning is inverted from what people expect: `less` gives a max-heap because the heap puts the "largest according to the comparator" on top. Think "comparator returns true when a has lower priority than b". `top()` is O(1); `push` and `pop` are O(log n); there is no decrease-key and no iteration.

## stack and queue

Adaptors with restricted interfaces: `stack` (`push`, `pop`, `top`), `queue` (`push`, `pop`, `front`, `back`). `pop()` returns `void`; read `top()` or `front()` first. Calling `top()` or `pop()` on an empty one is UB.

## bitset

`std::bitset<N>` packs N bits (N fixed at compile time). Bulk operations (`&`, `|`, `^`, `<<`, `count()`) work 64 bits at a time, so they are O(N/64). Used for subset-sum speedups, visited sets over small universes, and bitmask DP.

## Pitfalls

- Using `vector::insert` or `erase` at the front in a loop: O(n^2). Use `deque` or reverse the logic.
- `std::lower_bound` on a `set`: O(n). Use the member function.
- `multiset::erase(value)` removing all copies when one was intended.
- `unordered_map` with pair keys and no hash: compile error.
- `vector<bool>` returning proxy objects: `auto& b = vb[0];` does not compile.

### Interview angle

Expect "How does vector grow and why is push_back amortized O(1)?", "map vs unordered_map?", "Worst case of a hash map and why?", and "How do you make a min-heap in C++?". Quote the growth factor and the doubling sum argument; mention rehash and adversarial collisions.

### Check yourself
- Why is `vector::push_back` amortized O(1)? :: Capacity grows geometrically, so total element transfers across n pushes is bounded by a constant times n.
- What data structure backs `std::map` and what does it guarantee? :: A red-black tree: O(log n) insert, erase and find, plus sorted iteration.
- When does `unordered_map` rehash and what does it cost? :: When size exceeds bucket_count times max_load_factor (default 1.0); it redistributes all elements in O(n), amortized O(1) per insert.
- How do you declare a min-heap of ints? :: `std::priority_queue<int, std::vector<int>, std::greater<int>>`.
- How do you remove exactly one copy of x from a multiset? :: `ms.erase(ms.find(x))` after checking `find` is not `end()`.

### Flashcards
- vector growth factor :: 2 in libstdc++ and libc++, 1.5 in MSVC.
- `reserve` vs `resize` :: reserve changes capacity only; resize changes size and creates elements.
- unordered_map worst case :: O(n) per operation when keys collide into one bucket.
- Defend against anti-hash tests :: Custom randomized hash such as splitmix64 with a time-based seed.
- set ordered queries :: `lower_bound`, `upper_bound`, `begin()` min, `rbegin()` max, all as members.
- Default container under stack/queue :: `std::deque`.
- priority_queue comparator meaning :: Returns true if a has lower priority (should be below b).
- bitset bulk op cost :: O(N/64).

# Iterators and iterator invalidation
<!-- mins: 10 | tags: cpp, iterators, invalidation, stl -->

## The problem

Iterators are the glue between containers and algorithms. But an iterator is only a position inside a container's memory. When the container reorganizes its memory, old iterators can silently point to garbage. Using them is undefined behaviour, and these bugs often pass small tests and fail large ones.

## Intuition

An iterator is a bookmark. In a bound book (`list`, `map`), adding pages elsewhere does not move your page. In a stack of loose sheets that gets recopied into a bigger binder when full (`vector`), your bookmark still points into the old binder, which has been thrown away.

## Iterator basics

```cpp
std::vector<int> v = {3, 1, 4};
for (auto it = v.begin(); it != v.end(); ++it) std::cout << *it;
```

- Ranges are **half-open**: `[begin, end)`. `end()` is one past the last element and must never be dereferenced.
- `rbegin()`/`rend()` iterate backwards; `cbegin()`/`cend()` give const iterators.
- `it - v.begin()` gives the index (random-access iterators only). `std::distance` and `std::next` work for any iterator.

## Iterator categories

| Category | Operations | Containers |
|---|---|---|
| Forward | `++`, `*` | `forward_list`, unordered containers |
| Bidirectional | plus `--` | `list`, `set`, `map` |
| Random access | plus `+ n`, `- n`, `[]`, `<` | `vector`, `deque`, `array`, `string` |

Algorithms state what they need. `std::sort` requires random access, which is why you cannot `std::sort` a `list` (use `list.sort()`). `std::lower_bound` works on bidirectional iterators but in O(n) steps, which is why `set` provides a member `lower_bound`.

## Invalidation rules

| Container | Insert | Erase |
|---|---|---|
| `vector`, `string` | if reallocation happens: **all** iterators, pointers and references invalid. Otherwise those **at or after** the insertion point | those at or after the erased position |
| `deque` | at either end: all **iterators** invalid, **references stay valid**; in the middle: everything invalid | at either end: only the erased elements (plus `end()` when erasing the back); in the middle: everything |
| `list`, `forward_list` | nothing invalidated | only the erased elements |
| `set`, `map`, multi versions | nothing invalidated | only the erased elements |
| `unordered_*` | if a **rehash** happens: all iterators invalid but **references and pointers stay valid**; otherwise none | only the erased elements |

The node-based containers (`list`, `set`, `map`) are the stable ones: elements never move in memory.

## Worked example 1: reference into a vector

```cpp
std::vector<int> v = {1, 2, 3};
int& first = v[0];
v.push_back(4);          // may reallocate (capacity was 3)
std::cout << first;      // UB: first refers to freed memory
```

Fix: store the index, or `reserve` enough capacity beforehand, or re-take the reference after inserting.

## Worked example 2: erasing while iterating

```cpp
// Wrong: after erase, it is invalid, and ++it is UB
for (auto it = v.begin(); it != v.end(); ++it)
    if (*it % 2 == 0) v.erase(it);

// Right: erase returns the next valid iterator
for (auto it = v.begin(); it != v.end(); ) {
    if (*it % 2 == 0) it = v.erase(it);
    else ++it;
}
```

The same pattern works for `map`, `set`, `list` and unordered containers (their `erase` also returns the next iterator since C++11).

For vectors, the loop above is O(n^2) in the worst case because each erase shifts the tail. The **erase-remove idiom** is O(n):

```cpp
v.erase(std::remove_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; }), v.end());
// C++20: std::erase_if(v, pred);
```

`remove_if` does not erase anything; it moves the kept elements to the front and returns the new logical end. `erase` then chops off the tail.

## Worked example 3: range-for and modification

```cpp
for (int x : v)
    if (x == 2) v.push_back(5);   // UB: range-for holds begin/end iterators that may be invalidated
```

Range-for is sugar for an iterator loop, so inserting into a vector inside it is unsafe. Iterate by index with a fixed bound, or collect changes and apply them after the loop.

## Pitfalls

- Dereferencing `end()` or `prev(begin())`.
- Comparing iterators from different containers.
- Keeping `auto it = m.find(k)` across an insertion into an `unordered_map` that may rehash.
- Calling `*max_element(v.begin(), v.end())` on an empty vector: dereferences `end()`.

### Interview angle

"What are iterator invalidation rules for vector?" is a common C++ question; answer with the reallocation distinction. "How do you erase elements from a vector while iterating?" Answer with `it = v.erase(it)` and then the erase-remove idiom for O(n). Mentioning that `unordered_map` rehash keeps references valid but not iterators shows real depth.

### Check yourself
- When does `push_back` invalidate all iterators of a vector? :: When it triggers reallocation because size reached capacity.
- Which containers never invalidate iterators on insert? :: Node-based ones: `list`, `forward_list`, `set`, `map` and their multi versions.
- What happens to references when an unordered_map rehashes? :: Iterators are invalidated, but references and pointers to elements remain valid.
- How do you correctly erase from a container while iterating? :: Use `it = c.erase(it)` in the erase branch and `++it` otherwise.
- What does `std::remove_if` actually do? :: Moves kept elements to the front and returns the new logical end; it does not change the container's size.

### Flashcards
- Half-open range :: `[begin, end)`; `end()` is one past the last element.
- Why no `std::sort` on list :: It needs random-access iterators; use `list::sort()`.
- Erase-remove idiom :: `v.erase(remove_if(v.begin(), v.end(), pred), v.end());`
- deque insert at ends :: Invalidates iterators but not references.
- Range-for while inserting into vector :: Undefined behaviour if reallocation occurs.
- Get index from vector iterator :: `it - v.begin()`.

# STL algorithms for DSA
<!-- mins: 13 | tags: cpp, stl, algorithms, dsa -->

## The problem

Rewriting binary search, deduplication or permutation generation by hand under interview pressure invites off-by-one bugs. The `<algorithm>` and `<numeric>` headers give tested, optimal implementations. Knowing exactly what each returns, and its preconditions, is what separates fluent C++ from guesswork.

## Sorting

```cpp
std::vector<int> v = {5, 2, 9, 1};
std::sort(v.begin(), v.end());                       // ascending
std::sort(v.begin(), v.end(), std::greater<int>());  // descending
std::sort(v.rbegin(), v.rend());                     // descending, another way

// Sort intervals by start, then by end descending
std::vector<std::pair<int,int>> iv = {{1,3}, {1,5}, {0,2}};
std::sort(iv.begin(), iv.end(), [](const auto& a, const auto& b) {
    if (a.first != b.first) return a.first < b.first;
    return a.second > b.second;
});
```

- `std::sort` is introsort (quicksort + heapsort fallback + insertion sort): **O(n log n) worst case**, **not stable**.
- `std::stable_sort` keeps equal elements in their original order: merge sort, O(n log n) with a buffer (O(n log^2 n) if memory is unavailable).
- The comparator must be a **strict weak ordering**: use `<`, never `<=`. `comp(a, a)` must be false. Violations are undefined behaviour and can crash `sort`.
- `std::partial_sort` (top k sorted) and `std::nth_element` (k-th element in place, average O(n)) are handy for "k-th largest".

## Binary search family

All require a range sorted by the same ordering.

| Function | Returns |
|---|---|
| `lower_bound(b, e, x)` | iterator to first element **>= x** |
| `upper_bound(b, e, x)` | iterator to first element **> x** |
| `equal_range(b, e, x)` | pair of the two above |
| `binary_search(b, e, x)` | `bool` only |

```cpp
std::vector<int> a = {1, 3, 3, 3, 7};
int i = std::lower_bound(a.begin(), a.end(), 3) - a.begin();   // 1
int j = std::upper_bound(a.begin(), a.end(), 3) - a.begin();   // 4
int count3 = j - i;                                             // 3
bool has5 = std::binary_search(a.begin(), a.end(), 5);          // false
// Largest element <= x: prev(upper_bound(...)) if it isn't begin()
```

If nothing qualifies, the result is `end()`: always check before dereferencing.

## Aggregates and extremes

```cpp
#include <numeric>
long long total = std::accumulate(v.begin(), v.end(), 0LL);   // 0LL, not 0!
auto mx = *std::max_element(v.begin(), v.end());              // iterator: dereference
int idx = std::min_element(v.begin(), v.end()) - v.begin();
auto [lo, hi] = std::minmax_element(v.begin(), v.end());
int best = std::max({a, b, c});                               // initializer-list max
int evens = std::count_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; });
```

`accumulate` uses the type of its initial value for the running sum. `accumulate(v.begin(), v.end(), 0)` on large values overflows in `int`.

Prefix sums: `std::partial_sum(v.begin(), v.end(), pre.begin());`.

## Rearranging

```cpp
std::reverse(s.begin(), s.end());
std::rotate(v.begin(), v.begin() + k, v.end());   // left-rotate by k
std::iota(idx.begin(), idx.end(), 0);             // fill 0, 1, 2, ...
std::fill(v.begin(), v.end(), -1);
std::swap(a, b);
```

`iota` plus a lambda sort gives "sort indices by value" without moving the data:

```cpp
std::vector<int> idx(v.size());
std::iota(idx.begin(), idx.end(), 0);
std::sort(idx.begin(), idx.end(), [&](int a, int b) { return v[a] < v[b]; });
```

## Deduplicate: sort + unique + erase

`std::unique` removes only **consecutive** duplicates and returns the new logical end. Sort first, then erase the tail:

```cpp
std::sort(v.begin(), v.end());
v.erase(std::unique(v.begin(), v.end()), v.end());
```

This is the core of **coordinate compression**: after dedup, `lower_bound(v.begin(), v.end(), x) - v.begin()` maps each value to its rank.

## next_permutation

Rearranges into the next lexicographically greater permutation and returns `false` when it wraps around to the smallest. To enumerate all permutations, **sort first**:

```cpp
std::vector<int> p = {1, 2, 3};
do {
    // use p: 123, 132, 213, 231, 312, 321
} while (std::next_permutation(p.begin(), p.end()));
```

Each call is O(n) worst case; all permutations take O(n * n!). Duplicates are handled correctly (no repeated permutations).

## memset pitfalls

`memset` sets **bytes**, not elements.

```cpp
int a[100];
memset(a, 0, sizeof a);     // all 0: fine
memset(a, -1, sizeof a);    // all bytes 0xFF -> every int is -1: fine
memset(a, 0x3f, sizeof a);  // every int 0x3f3f3f3f = 1061109567: common "infinity"
memset(a, 1, sizeof a);     // every int 0x01010101 = 16843009, NOT 1
```

Use `memset` only on plain arrays of trivial types. Never on a `std::vector` object or a class; for vectors use `std::fill`, `assign`, or construct with a value: `vector<int> d(n, INT_MAX)`.

## Bit tricks and number theory

```cpp
int bits = __builtin_popcount(13u);      // 3 (unsigned int)
int bitsLL = __builtin_popcountll(x);    // for 64-bit values
int tz = __builtin_ctz(x);               // trailing zeros; undefined for x == 0
int lz = __builtin_clz(x);               // leading zeros; undefined for x == 0
int g = std::gcd(12, 18);                // 6, C++17 <numeric>
long long l = std::lcm(4LL, 6LL);        // 12
```

`__builtin_*` are GCC/Clang extensions (not available in MSVC); C++20 adds portable `std::popcount` in `<bit>`. For lcm of large values, compute `a / gcd(a, b) * b` to reduce overflow risk.

## Searching and predicates

`find`, `find_if`, `count`, `any_of`, `all_of`, `none_of` are linear. On sorted data, prefer the binary search family.

### Interview angle

Interviewers expect you to reach for `sort` with a lambda, `lower_bound` for "first index >= x", and `sort + unique + erase` for dedup without hesitation. Common verbal follow-ups: "Is `std::sort` stable?" (no), "What does `unique` really do?" (compacts consecutive duplicates, returns new end), "Why `0LL` in accumulate?".

### Check yourself
- What do `lower_bound` and `upper_bound` return? :: Iterators to the first element >= x and the first element > x, respectively, in a sorted range.
- How do you count occurrences of x in a sorted vector? :: `upper_bound(x) - lower_bound(x)`, in O(log n).
- Why must you sort before `unique`? :: `unique` only removes consecutive duplicates.
- Why does `memset(a, 1, sizeof a)` not set ints to 1? :: memset writes bytes, so each int becomes 0x01010101 = 16843009.
- What does `next_permutation` return after the last permutation? :: `false`, and it rearranges the range to the first (sorted) permutation.

### Flashcards
- Is `std::sort` stable? :: No; use `std::stable_sort` for stability.
- `std::sort` worst case :: O(n log n) (introsort).
- Comparator rule :: Strict weak ordering: use `<`, never `<=`.
- Dedup idiom :: `sort`, then `v.erase(unique(v.begin(), v.end()), v.end())`.
- Safe memset values for int arrays :: 0, -1, and 0x3f (for about 1.06e9 infinity).
- `accumulate` overflow trap :: Initial value 0 sums in int; use `0LL`.
- k-th smallest in average O(n) :: `std::nth_element`.
- popcount for 64-bit :: `__builtin_popcountll`.

# Strings in C++
<!-- mins: 11 | tags: cpp, strings, string_view, parsing -->

## The problem

String problems are a large share of DSA questions, and C++ strings have hidden costs: `substr` allocates, `s = s + c` is quadratic in a loop, and `string_view` can dangle. Knowing what each operation costs keeps your O(n) solution actually O(n).

## Intuition

A `std::string` is a `vector<char>` with string conveniences. Most performance intuition from vectors carries over: appending at the end is cheap, inserting at the front is expensive, and copying is proportional to length.

## Basics and costs

| Operation | Cost |
|---|---|
| `s[i]`, `s.size()`, `s.back()` | O(1) |
| `s += t`, `s.push_back(c)` | amortized O(len(t)) |
| `s = s + t` | O(len(s) + len(t)): builds a new string |
| `s.substr(pos, len)` | O(len): new string, allocation |
| `s.find(t)` | O(n * m) worst case in typical implementations |
| `s.insert(0, t)`, `s.erase(0, k)` | O(n) |
| `s == t`, `s < t` | O(min length) lexicographic |

**Small String Optimization (SSO)**: short strings (up to 15 chars in libstdc++, 22 in libc++) are stored inside the string object itself with no heap allocation.

## Worked example: accidental O(n^2)

```cpp
std::string out;
for (char c : input) out = out + c;    // copies out every iteration: O(n^2)
for (char c : input) out += c;         // amortized O(1) per char: O(n)
```

Similarly, checking every substring with `substr` inside two loops is O(n^3), not O(n^2). Compare characters by index, or use `string_view`.

## find and npos

```cpp
std::string s = "interview";
size_t pos = s.find("view");             // 5
if (s.find("xyz") == std::string::npos) { /* not found */ }
```

`find` returns `size_t`; `npos` is the largest `size_t`. Never store the result in an `int` and compare against `-1` casually; compare with `std::string::npos`.

## string_view (C++17)

A `std::string_view` is a non-owning (pointer, length) window into characters. Creating one or calling its `substr` is O(1) with no allocation.

```cpp
bool isPal(std::string_view s) {
    for (size_t i = 0, j = s.size(); i + 1 < j; ++i, --j)
        if (s[i] != s[j - 1]) return false;
    return true;
}
```

Danger: it does not own data. `std::string_view sv = std::string("temp");` dangles immediately because the temporary string dies at the end of the statement. Also, `string_view` is not guaranteed to be null-terminated, so do not pass `sv.data()` to C functions expecting a C string.

## Character arithmetic

Characters are small integers, so arithmetic works:

```cpp
int digit = c - '0';                // '7' -> 7
char ch = 'a' + 3;                  // 'd'
int idx = c - 'a';                  // 'a'..'z' -> 0..25
int freq[26] = {};                  // frequency table
for (char c : s) freq[c - 'a']++;
bool up = std::isupper(static_cast<unsigned char>(c));
char lo = std::tolower(static_cast<unsigned char>(c));
```

The `unsigned char` cast matters: passing a negative `char` to `isupper`, `isdigit` or `tolower` is undefined behaviour.

## Conversions

```cpp
int n = std::stoi("123");           // throws std::invalid_argument / std::out_of_range
long long big = std::stoll("9000000000");
std::string t = std::to_string(42);
```

## Splitting with stringstream

```cpp
#include <sstream>

// Split on whitespace
std::istringstream iss("the quick  brown fox");
std::vector<std::string> words;
for (std::string w; iss >> w; ) words.push_back(w);    // handles repeated spaces

// Split on a delimiter
std::istringstream in("a,b,,c");
std::vector<std::string> parts;
for (std::string tok; std::getline(in, tok, ','); ) parts.push_back(tok);   // "a","b","","c"
```

`>>` skips any whitespace and never yields empty tokens; `getline` with a delimiter preserves empty fields. Streams are convenient but slow; for performance-critical parsing, scan indices manually.

## Reading input

```cpp
std::ios::sync_with_stdio(false);
std::cin.tie(nullptr);
int n; std::cin >> n;
std::string line;
std::getline(std::cin >> std::ws, line);   // skip the leftover newline after >>
```

Mixing `cin >> x` with `getline` is a classic bug: `>>` leaves the newline in the buffer, so the next `getline` reads an empty line. `std::ws` consumes it.

## Pitfalls

- Using `s.size() - 1` on an empty string: unsigned underflow.
- Comparing `char` with string literal: `c == "a"` compares against a pointer; use `'a'`.
- Building strings with `+` in loops.
- Returning `string_view` to a local string.
- `s.substr(pos)` with `pos > s.size()` throws `std::out_of_range`.

### Interview angle

Interviewers notice O(n^2) string building and `substr` in hot loops. Being able to say "`substr` is O(k) and allocates; I will compare by index instead" signals maturity. Frequency arrays with `c - 'a'` and `stringstream` splitting are everyday tools.

### Check yourself
- What is the cost of `s.substr(pos, k)`? :: O(k) time plus a heap allocation (unless SSO applies), because it creates a new string.
- Why is `out = out + c` in a loop quadratic? :: Each iteration builds a new string copying all of `out`, giving O(n^2) total.
- What is the main danger of `string_view`? :: It does not own memory, so it dangles if the underlying string is destroyed or reallocated.
- How do you split a string on commas keeping empty fields? :: `std::getline(stream, token, ',')` in a loop over an `istringstream`.
- Why cast to `unsigned char` before `isdigit` or `tolower`? :: Passing a negative char value (other than EOF) to these functions is undefined behaviour.

### Flashcards
- SSO :: Small String Optimization: short strings stored inline without heap allocation.
- Not found from `find` :: `std::string::npos`.
- char to digit :: `c - '0'`.
- Lowercase letter index :: `c - 'a'`.
- `cin >>` then `getline` bug :: Leftover newline gives an empty line; use `getline(cin >> ws, line)`.
- `string_view::substr` cost :: O(1), no allocation.
- Fast IO lines :: `ios::sync_with_stdio(false); cin.tie(nullptr);`

# Lambdas, auto, structured bindings, pair and tuple
<!-- mins: 11 | tags: cpp, lambdas, auto, structured-bindings, modern-cpp -->

## The problem

Sorting with custom orders, writing recursive DFS helpers, iterating maps: modern C++ features make these concise. Misusing them causes subtle bugs, like a lambda capturing a reference to a variable that no longer exists, or `auto` silently copying a large object.

## Lambdas

A lambda is an unnamed function object written inline:

```text
[captures](parameters) -> return_type { body }
```

The compiler creates a unique class with an `operator()`; captured variables become its members.

```cpp
int threshold = 10;
auto isBig = [threshold](int x) { return x > threshold; };
int cnt = std::count_if(v.begin(), v.end(), isBig);
```

## Captures

| Capture | Meaning |
|---|---|
| `[]` | nothing |
| `[x]` | copy of x, made when the lambda is created |
| `[&x]` | reference to x |
| `[=]` | copy everything used |
| `[&]` | reference to everything used |
| `[this]` | the enclosing object's pointer (members by reference) |
| `[*this]` | a copy of the enclosing object (C++17) |
| `[p = std::move(ptr)]` | init-capture: new member initialized by an expression (C++14) |

Captured copies are `const` inside the lambda by default. Add `mutable` to modify the lambda's own copy: `[count]() mutable { return ++count; }`.

**Copy capture timing**: `[x]` captures the value at creation. Later changes to `x` are not seen.

## The dangling capture bug

```cpp
std::function<int()> makeCounter() {
    int count = 0;
    return [&count]() { return ++count; };   // count dies when makeCounter returns
}
```

Calling the returned function is undefined behaviour. Capture by reference only when the lambda will not outlive the captured variables (typical for `sort` comparators and immediate callbacks). For stored callbacks and threads, capture by value or move.

## Generic and recursive lambdas

Generic lambdas (C++14) use `auto` parameters: `[](const auto& a, const auto& b) { return a.size() < b.size(); }`.

A lambda cannot refer to itself by name. Two ways to recurse:

```cpp
// 1. std::function: simple, slight overhead (type erasure, possible allocation)
std::function<int(int)> fib = [&](int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); };

// 2. Pass itself as a parameter: no overhead, common in contest code
auto dfs = [&](auto&& self, int u, int parent) -> void {
    for (int w : adj[u]) if (w != parent) self(self, w, u);
};
dfs(dfs, 0, -1);
```

## auto

`auto` deduces the type from the initializer, using template deduction rules: **references and top-level `const` are dropped**.

```cpp
std::vector<std::string> names = {"a", "b"};
auto x = names[0];          // std::string: a COPY
auto& y = names[0];         // std::string&: refers to the element
const auto& z = names[0];   // read-only reference, no copy

for (auto s : names) {}          // copies each string
for (auto& s : names) {}         // modify in place
for (const auto& s : names) {}   // read without copying: default choice
```

Use `auto` for iterator types and long template names. For loops over containers of non-trivial objects, prefer `const auto&`.

Brace subtlety: `auto a = {1};` is `std::initializer_list<int>`, while `auto b{1};` is `int` (since C++17).

## Structured bindings (C++17)

Unpack pairs, tuples, arrays and simple structs into named variables:

```cpp
std::map<std::string, int> freq = {{"a", 2}, {"b", 5}};
for (const auto& [word, count] : freq)
    std::cout << word << " " << count << "\n";

auto [quot, rem] = std::make_pair(17 / 5, 17 % 5);
struct Point { int x, y; };
auto [px, py] = Point{3, 4};

if (auto [it, inserted] = freq.insert({"c", 1}); inserted) { /* new key */ }
```

`auto&` binds to the original elements; plain `auto` binds to a copy.

## pair and tuple

```cpp
std::pair<int, std::string> p = {1, "one"};
p.first; p.second;

std::tuple<int, double, char> t = {1, 2.5, 'x'};
int a = std::get<0>(t);
auto [i, d, c] = t;
```

Pairs and tuples compare **lexicographically**: first elements, then second, and so on. That is why `vector<pair<int,int>>` sorts by first then second by default, and why `priority_queue<pair<int,int>>` orders by the first element.

`std::tie` builds a tuple of references, useful for comparisons in custom structs:

```cpp
struct Job { int deadline, profit; };
bool operator<(const Job& a, const Job& b) {
    return std::tie(a.deadline, b.profit) < std::tie(b.deadline, a.profit);
}   // deadline ascending, then profit descending
```

## Pitfalls

- Capturing loop variables or locals by reference in callbacks stored for later.
- `[=]` in a member function captures `this` (implicitly, deprecated in C++20), so members are effectively by reference; the object can die before the lambda runs.
- `auto x = vec[i];` copying a big element when a reference was intended.
- Using `std::function` for hot recursive lambdas: slower than the self-parameter trick.

### Interview angle

You will use lambdas constantly for comparators. Theory questions: "What does a lambda compile to?" (a class with `operator()` and captured members), "Capture by value vs reference?" with the dangling example, and "What does `auto` deduce for a reference?".

### Check yourself
- What does the compiler generate for a lambda? :: An unnamed class with captured variables as members and an `operator()` containing the body.
- When is capturing by reference dangerous? :: When the lambda outlives the captured variables, e.g. returned from a function or stored as a callback or thread task.
- What does `auto x = v[0];` deduce for a `vector<string>`? :: `std::string`, a copy; references and top-level const are dropped.
- How do you write a recursive lambda without `std::function`? :: Take the lambda itself as a parameter: `auto f = [&](auto&& self, ...) { self(self, ...); }` and call `f(f, ...)`.
- How do pairs compare? :: Lexicographically: by `first`, and by `second` when the firsts are equal.

### Flashcards
- `mutable` lambda :: Allows modifying the lambda's by-value captured copies.
- Init-capture :: `[p = std::move(ptr)]` creates a capture from an expression (C++14).
- Default loop over strings :: `for (const auto& s : v)`.
- Structured binding over map :: `for (const auto& [k, v] : m)`.
- `std::tie` use :: Lexicographic comparison of several fields in custom operators.
- `auto a = {1};` deduces :: `std::initializer_list<int>`.
- Copy capture timing :: Value is captured when the lambda is created, not when called.

# LeetCode C++ idioms and the most common bugs
<!-- mins: 13 | tags: cpp, leetcode, bugs, idioms, dsa -->

## The problem

Most failed C++ submissions are not wrong algorithms. They are a handful of recurring language bugs: overflow, unsigned underflow, accidental map insertions, bad comparators, stack overflow, and accidental copies. Learn this list once and you will catch them in review before the interviewer does.

## Bug 1: overflow in the midpoint

```cpp
int mid = (lo + hi) / 2;          // lo + hi can exceed INT_MAX
int mid2 = lo + (hi - lo) / 2;    // safe
```

Same family: `a * b` for ints up to 1e5 or more, sums of many large values, `accumulate(..., 0)`. Use `long long` and `1LL *`.

## Bug 2: size_t underflow

`v.size()` returns an unsigned `size_t`. Subtracting past zero wraps to about 1.8e19.

```cpp
std::vector<int> v;                              // empty
for (int i = 0; i < v.size() - 1; ++i) {}        // v.size() - 1 is huge: loop runs, UB on v[i]

for (int i = 0; i + 1 < (int)v.size(); ++i) {}   // safe
int n = v.size();                                 // or take an int copy once
for (int i = 0; i < n - 1; ++i) {}
```

Also: `for (size_t i = n - 1; i >= 0; --i)` never ends, because an unsigned value is always >= 0. Use `int` for reverse loops.

## Bug 3: unordered_map operator[] inserts

```cpp
std::unordered_map<int, int> m;
if (m[5] > 0) {}              // inserts key 5 with value 0 as a side effect!
if (m.count(5)) {}            // pure lookup
auto it = m.find(5);          // pure lookup with access to the value
if (it != m.end()) use(it->second);
```

Consequences: the map grows unexpectedly, "does key exist" checks become true after the first query, and iterating while using `[]` can rehash and invalidate iterators. `operator[]` also does not compile on a `const` map. C++20 adds `m.contains(k)`.

`operator[]` is perfect when you *want* insertion with default value, as in counting: `freq[x]++`.

## Bug 4: comparator not a strict weak ordering

```cpp
std::sort(v.begin(), v.end(), [](int a, int b) { return a <= b; });   // UB
```

`std::sort` assumes `comp(a, a)` is false. With `<=`, the partition loop in common implementations can run past the array bounds and crash, especially with many equal elements. Always use strict `<` or `>`. The same rule applies to comparators for `set`, `map` and `priority_queue`; with a bad comparator, a set may also treat distinct items as duplicates.

## Bug 5: recursion depth

Each recursive call uses a stack frame. DFS on a path graph with 1e5 to 1e6 nodes can exceed the stack (about 1 MB on Windows, 8 MB on Linux; judges vary). Symptoms: segmentation fault or runtime error with no message.

Fixes: iterative DFS with an explicit `std::stack`, BFS where order does not matter, or reducing frame size (fewer large locals).

## Bug 6: passing containers by value

```cpp
void dfs(std::vector<std::vector<int>> g, int u);         // copies the whole graph per call
void dfs(const std::vector<std::vector<int>>& g, int u);  // O(1) per call
```

The same applies to strings in backtracking: pass `std::string& path` and push/pop, rather than `std::string path` by value (unless the copy is the intended simplification and n is small).

## Bug 7: other recurring ones

- **Negative modulo**: `-7 % 3 == -1`. Use `((a % m) + m) % m`.
- **Integer division**: `1 / 2 == 0`; write `1.0 / 2` for a double.
- **`pow` for integers**: floating point; use loops or binary exponentiation.
- **Uninitialized locals**: `int sum;` holds garbage. Globals and `static` variables are zero-initialized; locals are not.
- **`endl` in loops**: flushes every line, slow for large output. Use `'\n'`.
- **Static or global state on LeetCode**: the same process runs many test cases; globals and `static` locals keep values between them. Reset or avoid.
- **Dereferencing `end()`**: `*max_element` on an empty range; `*s.begin()` on an empty set.
- **`vector<vector<int>>` of the wrong size**: `dp(n, vector<int>(m))` vs `dp(n + 1, vector<int>(m + 1))`; off-by-one sizes cause silent out-of-bounds writes.

## Idioms worth memorizing

```cpp
// Graph
int n = 5;
std::vector<std::vector<int>> adj(n);
adj[0].push_back(1);

// Weighted graph and Dijkstra min-heap
std::vector<std::vector<std::pair<int,int>>> wadj(n);       // (neighbor, weight)
std::priority_queue<std::pair<long long,int>, std::vector<std::pair<long long,int>>,
                    std::greater<>> pq;                     // greater<> deduces types
const long long INF = 1e18;                                 // or LLONG_MAX / 4 to allow additions

// Grid directions
const int dr[] = {-1, 1, 0, 0}, dc[] = {0, 0, -1, 1};

// Memo table filled with -1
std::vector<std::vector<long long>> memo(n, std::vector<long long>(n, -1));

// Frequency map and best entry
std::unordered_map<std::string, int> freq;
for (auto& w : words) freq[w]++;

// Sort by custom key, then dedup
std::sort(v.begin(), v.end());
v.erase(std::unique(v.begin(), v.end()), v.end());

// Visited as vector<char> (faster than vector<bool>'s bit proxies)
std::vector<char> seen(n, 0);
```

On LeetCode, the signature `int solve(vector<int>& nums)` already takes a reference; keep it that way in your helpers.

## About bits/stdc++.h and using namespace std

`#include <bits/stdc++.h>` includes the whole standard library. It is a GCC-specific, non-standard header that slows compilation; fine for contests and online judges, but in an interview or real code say you would include specific headers. `using namespace std;` is acceptable in solution files but never in headers, where it pollutes every includer's namespace.

## Worked example: spotting three bugs

```cpp
int maxPairSum(vector<int> nums) {                 // bug: copy; use const&
    sort(nums.begin(), nums.end(), [](int a, int b) { return a >= b; });   // bug: >=
    int best = 0;
    for (int i = 0; i < nums.size() - 1; i++)      // bug: underflow when empty
        best = max(best, nums[i] + nums[i + 1]);   // bug: int overflow if values near 2e9
    return best;
}
```

Fixed: take `const vector<int>&` and copy only if you must sort, use `greater<int>()`, loop `i + 1 < (int)nums.size()`, and use `long long` for the sum.

### Interview angle

Interviewers often read your code line by line. Pre-empt them: say "I use `lo + (hi - lo) / 2` to avoid overflow", "I check with `count` to avoid inserting", "I pass by reference". These remarks cost seconds and show production-grade habits.

### Check yourself
- Why is `for (int i = 0; i < v.size() - 1; ++i)` dangerous? :: For an empty vector `v.size() - 1` underflows to a huge unsigned value, so the loop reads out of bounds.
- What side effect does `m[key]` have when the key is absent? :: It inserts the key with a value-initialized (default) value.
- What goes wrong with `return a <= b;` in a sort comparator? :: It violates strict weak ordering (`comp(a, a)` is true), which is UB and can crash `sort`.
- How do you avoid stack overflow in DFS on 1e6 nodes? :: Use an iterative DFS with an explicit stack (or BFS).
- Why can global variables break LeetCode solutions? :: The same process runs multiple test cases, so globals and statics carry state between them.

### Flashcards
- Unsigned reverse loop trap :: `for (size_t i = n - 1; i >= 0; --i)` never terminates.
- Lookup without insert :: `m.count(k)`, `m.find(k)`, or C++20 `m.contains(k)`.
- `endl` vs `'\n'` :: `endl` flushes every time; use `'\n'` for speed.
- Locals vs globals initialization :: Globals and statics are zero-initialized; locals are garbage.
- Visited array type :: `vector<char>` or `vector<int>` rather than `vector<bool>` for speed and real references.
- `greater<>` :: Transparent comparator that deduces argument types.
- Safe INF for shortest paths :: `1e18` or `LLONG_MAX / 4`, leaving room for addition.

# Class features: virtual, static, inline, const members and friend
<!-- mins: 11 | tags: cpp, classes, virtual, static, const, friend -->

## The problem

C++ theory rounds love short questions about class keywords: "What is a static member?", "What does a const member function guarantee?", "Is inline a performance hint?". Each keyword has a precise meaning that is often misremembered.

## virtual (recap)

- `virtual` enables runtime dispatch through the vtable; overriding functions should be marked `override`.
- `= 0` makes a function pure virtual and the class abstract.
- A polymorphic base must have a **virtual destructor**.
- `final` stops further overriding or inheritance.
- Virtual calls inside constructors and destructors do not dispatch to derived overrides.
- **Static member functions cannot be virtual**: there is no object, hence no vptr.

## static members

A **static data member** belongs to the class, not to any object: one copy shared by all instances.

```cpp
class Order {
    static inline int nextId_ = 1;      // C++17 inline: defined right here
    int id_;
public:
    Order() : id_(nextId_++) {}
    static int issued() { return nextId_ - 1; }   // static member function
    int id() const { return id_; }
};
// Order a, b; Order::issued() == 2
```

Before C++17, a non-const static data member had to be **defined** in exactly one `.cpp` file (`int Order::nextId_ = 1;`), or you get an "undefined reference" linker error. `static constexpr` and C++17 `static inline` members avoid that.

A **static member function** has no `this` pointer. It can access static members directly, and can be called as `Order::issued()` without an object.

## The three meanings of static

| Context | Meaning |
|---|---|
| Class member | shared by all instances; no `this` for functions |
| Local variable in a function | initialized once, keeps its value across calls (lifetime of the program) |
| Namespace-scope function or variable | internal linkage: visible only in this translation unit |

Function-local statics are initialized on first use in a thread-safe way since C++11; that powers the Meyers singleton.

## inline

Historically a hint to substitute the function body at the call site. Today compilers make inlining decisions themselves, and `inline` mainly means: **this function (or C++17 variable) may be defined in multiple translation units**; the linker keeps one copy. That is the ODR exemption that lets you define functions in headers.

Functions defined inside a class body are implicitly `inline`. `constexpr` functions and templates are implicitly inline-like for ODR purposes.

## const member functions

A `const` after the parameter list promises the function will not modify the object's observable state. Inside it, `this` is a pointer to `const`.

```cpp
class Account {
    long long balance_ = 0;
    mutable int reads_ = 0;              // mutable: can change even in const functions
    mutable std::mutex mu_;
public:
    long long balance() const {
        std::lock_guard<std::mutex> g(mu_);   // locking modifies mu_: needs mutable
        ++reads_;
        return balance_;
    }
    void deposit(long long x) { balance_ += x; }
};

void show(const Account& a) {
    a.balance();      // OK: const function on const object
    // a.deposit(5);  // error: non-const function on const object
}
```

Rules:
- Only `const` member functions can be called on `const` objects or through `const&`.
- You can overload on const: `T& operator[](size_t)` and `const T& operator[](size_t) const`. The STL does this everywhere.
- `mutable` members (caches, counters, mutexes) can be modified inside const functions. Use it for implementation details that do not change logical state.

Mark every member function that does not modify state as `const`; otherwise callers holding `const&` cannot use it.

## friend

A `friend` declaration grants a non-member function or another class access to private and protected members.

```cpp
class Point {
    int x_, y_;
public:
    Point(int x, int y) : x_(x), y_(y) {}
    friend std::ostream& operator<<(std::ostream& os, const Point& p) {
        return os << "(" << p.x_ << ", " << p.y_ << ")";
    }
    friend class PointSerializer;     // whole class gets access
};
```

Friendship is **not inherited, not transitive, and not mutual**. Typical legitimate uses: stream operators, symmetric binary operators (`a + b` where the left operand is not the class), and tightly coupled helper classes or test fixtures. Overuse breaks encapsulation.

## Other keywords in one line each

- `explicit`: prevents implicit conversions through a constructor or conversion operator.
- `= default`: ask for the compiler-generated version. `= delete`: forbid a function (e.g. copying).
- `this`: pointer to the current object inside non-static member functions.
- `operator()`: makes objects callable (functors), what lambdas compile to.

## Worked example: why const matters for containers

```cpp
struct Item { int w; int weight() { return w; } };      // forgot const
bool lighter(const Item& a, const Item& b) {
    return a.weight() < b.weight();                      // error: weight() not const
}
```

Fix: `int weight() const { return w; }`. Comparators and STL algorithms take `const&`, so non-const getters break them.

### Interview angle

Expect rapid questions: "Can a static function be virtual?" (no), "Can a static member function access non-static members?" (not without an object), "What is mutable?", "Is friendship inherited?" (no), "Does inline guarantee inlining?" (no; it relaxes the ODR). Short precise answers score well.

### Check yourself
- Why can't a static member function be virtual? :: It has no `this` object, so there is no vptr to dispatch through.
- What are the three meanings of `static`? :: Class-wide member, function-local variable that persists across calls, and internal linkage at namespace scope.
- What does `inline` mean in modern C++? :: Mainly that the function or variable may be defined in multiple translation units without violating the ODR; actual inlining is the compiler's decision.
- What does a `const` member function guarantee, and how can it still change a member? :: It does not modify the object's observable state; members marked `mutable` may still change.
- Is friendship inherited, transitive or mutual? :: None of the three.

### Flashcards
- C++17 static member definition shortcut :: `static inline int x = 0;` inside the class.
- Static local initialization :: Once, on first use, thread-safe since C++11.
- Const overload example :: `T& operator[](size_t)` and `const T& operator[](size_t) const`.
- `mutable` use cases :: Caches, counters, and mutexes inside const member functions.
- Typical friend use :: `operator<<` for printing private data.
- Functions defined inside a class body :: Implicitly inline.
- `this` type in a const member function :: Pointer to const object.

# Concurrency in C++
<!-- mins: 14 | tags: cpp, concurrency, threads, mutex, condition-variable, atomic -->

## The problem

Modern machines have many cores, and servers handle many requests at once. Threads let you use them, but shared mutable data accessed from several threads without synchronization is a **data race**, which in C++ is undefined behaviour. Interviews for backend roles test that you can write correct, deadlock-free code with the standard tools.

## Intuition

Threads are cooks in one kitchen. A **mutex** is the single key to the spice cabinet: whoever holds it can use the spices; others wait. A **condition variable** is a bell: a cook waiting for an order sleeps until another rings it. An **atomic** is a tally counter you click: one indivisible action, no key needed.

## std::thread

```cpp
#include <thread>
void work(int id, int& out) { out = id * 10; }

int main() {
    int r1 = 0, r2 = 0;
    std::thread t1(work, 1, std::ref(r1));   // arguments are copied unless std::ref
    std::thread t2(work, 2, std::ref(r2));
    t1.join();                               // wait for completion
    t2.join();
}
```

- A thread starts running immediately on construction.
- Before a `std::thread` object is destroyed you must `join()` (wait) or `detach()` (let it run independently). Destroying a joinable thread calls `std::terminate`.
- Arguments are **copied** into the thread; use `std::ref` to pass references, and make sure the referenced objects outlive the thread.
- `std::thread::hardware_concurrency()` hints at the number of cores.

## Data races and std::mutex

```cpp
int counter = 0;
std::mutex mu;

void inc() {
    for (int i = 0; i < 100000; ++i) {
        std::lock_guard<std::mutex> g(mu);   // locks now, unlocks at scope exit
        ++counter;
    }
}
```

`++counter` is read-modify-write. Without the lock, two threads can both read 5 and both write 6, losing an increment. And formally, the unsynchronized version is UB, not just "sometimes wrong".

## Lock types

| Type | Use |
|---|---|
| `std::lock_guard<M>` | simplest RAII lock for a scope; cannot unlock early |
| `std::unique_lock<M>` | can unlock and relock, defer locking, be moved; **required by condition_variable** |
| `std::scoped_lock<M1, M2...>` (C++17) | locks several mutexes at once with deadlock avoidance |
| `std::shared_lock<std::shared_mutex>` | many readers concurrently, writers exclusive |

Never call `mu.lock()` and `mu.unlock()` manually: an exception or early return between them leaves the mutex locked forever.

## std::atomic

```cpp
std::atomic<int> hits{0};
void handle() { hits.fetch_add(1); }   // or ++hits; indivisible, no mutex
```

Atomics are ideal for single counters and flags. They do **not** make multi-step logic safe: `if (balance >= x) balance -= x;` on an atomic is still a check-then-act race. Use `compare_exchange` loops or a mutex when an invariant spans several operations or variables. Default memory ordering is sequentially consistent (`memory_order_seq_cst`), the safest choice.

## condition_variable: producer-consumer

A bounded buffer: producers wait while full, consumers wait while empty.

```cpp
#include <condition_variable>
#include <mutex>
#include <queue>

template <class T>
class BlockingQueue {
    std::queue<T> q_;
    size_t cap_;
    std::mutex mu_;
    std::condition_variable notFull_, notEmpty_;
public:
    explicit BlockingQueue(size_t cap) : cap_(cap) {}

    void push(T x) {
        std::unique_lock<std::mutex> lk(mu_);
        notFull_.wait(lk, [&] { return q_.size() < cap_; });   // predicate handles spurious wakeups
        q_.push(std::move(x));
        lk.unlock();                    // optional: wake the consumer without holding the lock
        notEmpty_.notify_one();
    }

    T pop() {
        std::unique_lock<std::mutex> lk(mu_);
        notEmpty_.wait(lk, [&] { return !q_.empty(); });
        T x = std::move(q_.front());
        q_.pop();
        lk.unlock();
        notFull_.notify_one();
        return x;
    }
};
```

How `wait(lk, pred)` works: it checks `pred`; if false, it **atomically releases the lock and sleeps**; when woken, it reacquires the lock and checks `pred` again. The loop is essential because of **spurious wakeups** (a thread may wake with nothing changed) and because another thread may have consumed the item first.

## Deadlock

A deadlock needs four conditions at once (Coffman): mutual exclusion, hold-and-wait, no preemption, and circular wait. Breaking any one prevents it. The practical one to break is circular wait.

```cpp
struct Account { std::mutex m; long long bal = 0; };

// Deadlock: transfer(a, b) and transfer(b, a) concurrently each hold one lock and wait for the other
void transferBad(Account& from, Account& to, long long x) {
    std::lock_guard<std::mutex> g1(from.m);
    std::lock_guard<std::mutex> g2(to.m);
    from.bal -= x; to.bal += x;
}

// Fixed: scoped_lock acquires both with a deadlock-avoidance algorithm
void transfer(Account& from, Account& to, long long x) {
    if (&from == &to) return;               // locking the same mutex twice is UB
    std::scoped_lock lk(from.m, to.m);
    from.bal -= x; to.bal += x;
}
```

Pre-C++17 equivalent: `std::lock(a, b);` then two `lock_guard`s constructed with `std::adopt_lock`. Other strategies: always lock in a global order (for example by account id or address), keep critical sections small, never call unknown callbacks while holding a lock, and use `try_lock` with back-off where appropriate.

## Higher-level tools

- `std::async(std::launch::async, f)` returns a `std::future`; `future.get()` waits for and returns the result (or rethrows its exception).
- `std::promise` sets a value that a `future` waits on.
- A **thread pool** (a fixed set of workers pulling tasks from a blocking queue like the one above) avoids creating a thread per task.

## Pitfalls

- Forgetting to join: `std::terminate`.
- Passing a reference to a local into a detached thread: dangling once the function returns.
- Using `if` instead of a predicate or `while` with `wait`: spurious wakeups break it.
- Holding a lock while doing slow I/O: serializes everything.
- Assuming `volatile` provides thread safety: it does not in C++; use atomics.

### Interview angle

Classic tasks: implement a thread-safe counter, a blocking queue (producer-consumer), or print odd and even numbers alternately with two threads (one mutex, one condition variable, a shared turn flag). Theory: "mutex vs atomic", "lock_guard vs unique_lock", "four deadlock conditions and how to prevent deadlock", "what is a spurious wakeup".

### Check yourself
- What happens if a `std::thread` is destroyed while joinable? :: `std::terminate` is called.
- Why must `condition_variable::wait` use a predicate or loop? :: Spurious wakeups and competing threads mean the condition may not hold on waking, so it must be rechecked.
- Why does `condition_variable` require `unique_lock` rather than `lock_guard`? :: `wait` must unlock and relock the mutex, which only `unique_lock` supports.
- When is `std::atomic` not enough? :: When correctness depends on several operations or variables together, such as check-then-act sequences or multi-field invariants.
- Name the four deadlock conditions and a standard prevention. :: Mutual exclusion, hold-and-wait, no preemption, circular wait; prevent circular wait with a global lock order or `std::scoped_lock`/`std::lock`.

### Flashcards
- Data race in C++ :: Unsynchronized concurrent access with at least one write; undefined behaviour.
- Pass a reference to a thread :: Wrap it in `std::ref`.
- `lock_guard` vs `unique_lock` :: lock_guard is simple scope locking; unique_lock can unlock, relock, defer and move.
- `scoped_lock` :: C++17 RAII lock for multiple mutexes with deadlock avoidance.
- `wait(lk, pred)` steps :: Check pred; if false, atomically unlock and sleep; on wake, relock and recheck.
- Is `volatile` for threads? :: No; use `std::atomic` or mutexes.
- Reader-writer lock in C++ :: `std::shared_mutex` with `shared_lock` for readers and `unique_lock` for writers.
- `std::async` result :: A `std::future`; `get()` waits and returns the value or rethrows.

# C++ rapid-fire
<!-- mins: 10 | tags: cpp, revision -->

## How to use this lesson

Answer each question aloud in one or two sentences, then compare. These are the C++ questions that appear most often in SDE-1 and SDE-2 interviews.

## Language and memory

**Compilation stages?** Preprocess, compile to object files, link into an executable.

**Compile vs link error?** Compile: per-file syntax or type problem. Link: missing or duplicate symbol definitions across files.

**ODR?** Non-inline functions and variables defined once per program; inline functions, classes and templates may repeat identically across TUs.

**Pointer vs reference?** Pointer can be null and reseated; reference must be bound at init, is never null, cannot be reseated.

**Stack vs heap?** Stack: automatic lifetime, fast, small. Heap: manual or RAII-managed lifetime, larger, slower allocation.

**Undefined behaviour examples?** Out-of-bounds, null or dangling dereference, signed overflow, uninitialized reads, data races, double delete.

**Signed vs unsigned overflow?** Signed overflow is UB; unsigned wraps modulo 2^n.

## Resources and object lifetime

**RAII?** Tie a resource to an object: acquire in the constructor, release in the destructor.

**unique_ptr vs shared_ptr vs weak_ptr?** Exclusive ownership; shared ownership via reference count; non-owning observer that breaks cycles.

**Rule of 3/5/0?** Custom destructor implies custom copy operations (3), plus move operations (5); best is to need none by using RAII members (0).

**What does std::move do?** Casts to an rvalue reference; the move constructor does the actual work.

**Why noexcept move constructors?** So `vector` moves rather than copies during reallocation.

**Virtual destructor why?** Deleting a derived object via a base pointer is UB without it.

**How do virtual functions work?** Per-class vtable of function pointers; per-object vptr; indirect call through the slot.

## STL

| Question | Answer |
|---|---|
| vector push_back complexity | amortized O(1) via geometric growth |
| map implementation | red-black tree, O(log n), sorted |
| unordered_map worst case | O(n) with collisions; rehash at load factor 1.0 |
| min-heap | `priority_queue<int, vector<int>, greater<int>>` |
| first element >= x | `lower_bound` |
| first element > x | `upper_bound` |
| dedup | sort, unique, erase |
| is sort stable | no; use stable_sort |
| substr cost | O(k) with allocation |
| erase while iterating | `it = c.erase(it)` |
| vector invalidation | all on reallocation, else at/after the point |

## Common bugs

- `(lo + hi) / 2` overflow; use `lo + (hi - lo) / 2`.
- `v.size() - 1` on empty vector underflows.
- `m[k]` inserts missing keys.
- `<=` in comparators is UB.
- Deep recursion overflows the stack.
- Passing vectors by value copies them.
- `accumulate(..., 0)` sums in int.
- `memset` sets bytes, not ints.

## Classes and concurrency

**Static member function virtual?** No, there is no `this`.

**const member function?** Cannot modify non-mutable members; callable on const objects.

**inline today?** Allows multiple identical definitions across TUs; inlining itself is the compiler's choice.

**lock_guard vs unique_lock?** Simple scope lock vs flexible lock needed by condition variables.

**mutex vs atomic?** Atomic for single-variable operations; mutex for multi-step invariants.

**Prevent deadlock?** Consistent lock order or `std::scoped_lock` for multiple mutexes.

**Spurious wakeup?** A waiting thread wakes without notification; always wait with a predicate.

### Check yourself
- Name three sources of undefined behaviour. :: Out-of-bounds access, signed integer overflow, use-after-free (also null dereference, data races, uninitialized reads).
- Why prefer `make_unique` and `make_shared`? :: Exception safety, no naked `new`, and for `make_shared` a single allocation for object and control block.
- What is the worst-case complexity of `unordered_map` lookup and why? :: O(n), when many keys hash to the same bucket.
- What are the iterator invalidation rules for vector insertion? :: Reallocation invalidates everything; otherwise only iterators at or after the insertion point.
- Why does a condition variable need a predicate? :: To handle spurious wakeups and state changes by other threads before reacquiring the lock.

### Flashcards
- Copy constructor vs copy assignment :: Constructs a new object vs overwrites an existing one.
- `emplace_back` vs `push_back` :: Construct in place from arguments vs insert an existing object.
- `std::sort` complexity and stability :: O(n log n) worst case, not stable.
- `shared_ptr` cycle fix :: Use `weak_ptr` for back-references.
- Signed overflow status :: Undefined behaviour.
- Default priority_queue :: Max-heap.
- Empty class size :: 1 byte.
- `std::thread` destroyed while joinable :: `std::terminate`.

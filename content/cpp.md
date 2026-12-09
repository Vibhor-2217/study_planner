# Map of the C++ track
<!-- mins: 5 | tags: cpp, overview -->

> [!TLDR]
> C++ hands you control over **where objects live and when they die**, **whether data is copied, moved or shared**, and **what the compiler may assume**. Nearly every C++ interview question is one of those three in disguise. This track makes you fluent for DSA rounds and deep for theory rounds.

> [!DEF] Undefined behaviour (UB)
> Program behaviour for which the C++ standard places no requirements, such as signed integer overflow, reading past the end of an array, or using freed memory. The compiler may assume it never happens, so the result can be anything, including code that "works" until optimised.

> [!DEF] Standard Template Library (STL)
> The part of the C++ standard library made of generic containers (vector, map...), iterators that walk them, and algorithms (sort, find...) that work on any container through those iterators.

> [!DEF] Sanitizer
> A compiler option that adds runtime checks to a program so that bugs such as out-of-bounds access, use-after-free or signed overflow stop with a precise error report instead of failing silently.
> *Example:* `-fsanitize=address,undefined` in GCC and Clang.

## Why this track exists

Most DSA interviews let you pick a language, and C++ is a strong choice: fast, with a rich standard library (the STL). But C++ also has sharp edges. Interviewers at product companies use those edges to test depth: "what happens when this vector grows?", "why is this undefined behaviour?", "how do virtual functions work?".

This track has two goals. First, make you fluent enough to write correct LeetCode-style C++ quickly. Second, give you the mental models to answer C++ theory questions confidently.

## The mental model

C++ gives you direct control over three things other languages hide:

1. **Where objects live** (stack vs heap) and **when they die** (scope, destructors).
2. **Whether data is copied, moved or shared** (values, references, pointers, smart pointers).
3. **What the compiler is allowed to assume** (undefined behaviour means "the compiler assumes this never happens").

> [!KEY]
> Almost every C++ interview question is one of these three in disguise: lifetime and location, copy/move/share, or undefined behaviour.

```diagram
{"type":"mindmap","title":"The C++ track at a glance","center":"C++ track","width":540,"branches":[
 {"label":"Foundations","items":["Compile and link","Types and overflow","Pointers, refs, const","Stack, heap, UB"]},
 {"label":"Resources","items":["RAII, smart pointers","Rule of 3/5/0","Move semantics","Templates"],"hl":true},
 {"label":"STL for DSA","items":["Containers","Iterator invalidation","Algorithms","Strings, lambdas"]},
 {"label":"Interview practice","items":["LeetCode idioms","virtual, static, const","Concurrency"]},
 {"label":"Revision","items":["Rapid-fire"]}],
 "caption":"Resource management is the heart of modern C++; everything else hangs off it."}
```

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

> [!TRY]
> Compile `int main(){ int a[3]; return a[3]; }` with and without `-fsanitize=address`. Without it, the program "works"; with it, you get a precise stack-buffer-overflow report pointing at the line.

## What interviewers probe

- **DSA rounds**: correct STL use, complexity of containers, overflow, comparators, passing by reference.
- **C++ theory rounds**: vtables, smart pointers, rule of 3/5/0, move semantics, memory layout, UB.
- **Systems or backend roles**: threads, mutexes, condition variables, atomics, deadlocks.

> [!INTERVIEW]
> When a C++ question surprises you, ask yourself which of the three it is about. "Why is this slow?" is usually copying. "Why does this crash only in release?" is usually UB. "Why does this leak?" is lifetime and ownership.

> [!DEEP] What "the compiler may assume" really means
> Optimisers reason from the standard, not from your hardware. If a path would execute UB (signed overflow, null dereference, out-of-bounds read, data race), the optimiser may treat that path as unreachable and delete code around it. Classic example: `if (p->x) ...; if (!p) return;` lets the compiler delete the null check, because `p` was already dereferenced. This is why "it worked in debug" means nothing for UB, and why sanitizers (which instrument the program at runtime) are the right tool rather than reasoning about what the CPU "would do".

> [!REMEMBER]
> - Three questions behind every C++ question: lifetime/location, copy/move/share, what the compiler assumes.
> - Practise with `-Wall -Wextra -fsanitize=address,undefined`.
> - UB is not "random behaviour"; it is permission for the optimiser to assume it never happens.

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

> [!TLDR]
> Building C++ is a pipeline: **preprocess** (paste text) → **compile** each translation unit to an object file → **link** all object files, matching every used symbol to exactly one definition. Compile errors are per-file; "undefined reference" and "multiple definition" are linker errors. The **ODR** explains which definitions may live in headers.

> [!DEF] Translation unit (TU)
> One .cpp source file after the preprocessor has pasted in all its #includes and expanded its macros; it is the unit the compiler turns into one object file.

> [!DEF] Object file
> The compiler's output for one translation unit (.o or .obj): machine code plus a symbol table listing the names it defines and the names it uses but expects to be defined elsewhere.

> [!DEF] Linker
> The build tool that combines object files and libraries into one executable, matching every symbol that is used to exactly one definition; missing or duplicate symbols are its errors.

> [!DEF] One Definition Rule (ODR)
> The C++ rule that every non-inline function and variable has exactly one definition in the whole program, while classes, inline functions and templates may be defined in several translation units as long as every copy is identical.

## The problem

Errors like `undefined reference to foo()` or `multiple definition of bar` confuse people who think of compilation as one step. It is actually a pipeline, and each kind of error belongs to a specific stage. Knowing the stages lets you read errors instantly.

## Intuition

> [!ANALOGY]
> Think of writing a book with co-authors. Each author writes a chapter separately (compilation). Chapters reference each other: "see the table in chapter 4". An editor finally binds the chapters and checks every reference points somewhere real (linking). If chapter 4 has no table, the editor complains, not the author of chapter 2.

## The four stages

```diagram
{"type":"flow","title":"From source files to one executable","gap":[180,84],"nodes":[
 {"id":"mc","label":"main.cpp","sub":"#include \"math.h\"","col":0,"row":0},
 {"id":"uc","label":"math.cpp","sub":"#include \"math.h\"","col":1,"row":0},
 {"id":"mt","label":"main TU","sub":"headers pasted in","kind":"tensor","col":0,"row":1},
 {"id":"ut","label":"math TU","sub":"headers pasted in","kind":"tensor","col":1,"row":1},
 {"id":"mo","label":"main.o","sub":"defines main; needs add","col":0,"row":2},
 {"id":"uo","label":"math.o","sub":"defines add","col":1,"row":2},
 {"id":"lib","label":"libstdc++ / libc","kind":"store","col":2,"row":2},
 {"id":"ld","label":"Linker","sub":"one definition per symbol","col":1,"row":3,"hl":true},
 {"id":"exe","label":"program","kind":"actor","col":2,"row":3}],
 "edges":[{"from":"mc","to":"mt","label":"preprocess"},{"from":"uc","to":"ut","label":"preprocess"},
 {"from":"mt","to":"mo","label":"compile"},{"from":"ut","to":"uo","label":"compile"},
 {"from":"mo","to":"ld"},{"from":"uo","to":"ld"},{"from":"lib","to":"ld","style":"dashed"},
 {"from":"ld","to":"exe","label":"link","hl":true}],
 "caption":"Each .cpp is compiled alone; only the linker sees the whole program, so only it can notice a missing or duplicate symbol."}
```

1. **Preprocessing**: handles lines starting with `#`. `#include` literally pastes the file's text. `#define` macros are substituted. `#if`/`#ifdef` remove code. The result is one big source file called a **translation unit** (TU).
2. **Compilation**: each TU is parsed, type-checked, optimized and turned into machine code in an **object file** (`.o` or `.obj`). Each object file has a symbol table: symbols it *defines* and symbols it *uses but does not define*.
3. **Assembly** is usually folded into compilation.
4. **Linking**: the linker combines object files and libraries, matching every used symbol to exactly one definition, and produces the executable.

You can see each stage with g++: `-E` (preprocess only), `-S` (emit assembly), `-c` (object file), and no flag for the full build.

## Declarations vs definitions

> [!DEF] Declaration
> A statement that introduces a name and its type so code can refer to it, without necessarily providing its body or storage.
> *Example:* `int add(int, int);`

> [!DEF] Definition
> A declaration that also provides the thing itself: a function's body, a variable's storage, or a class's full member list.
> *Example:* `int add(int a, int b) { return a + b; }`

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

> [!KEY]
> - Every non-inline **function and variable** used in the program must be defined **exactly once in the whole program**.
> - **Classes, inline functions, inline variables and templates** may be defined in multiple TUs (they live in headers), but every definition must be **identical**.

Violating the first part gives linker errors. Violating the second part (two different definitions of the same class in different files) is undefined behaviour with **no diagnostic required**: it may silently misbehave.

```diagram
{"type":"compare","title":"What may live in a header?","cols":[
 {"title":"Exactly one definition (put in .cpp)","points":["Non-inline functions","Non-inline global variables","static data members (pre-C++17 style)"],"verdict":"Header holds only the declaration"},
 {"title":"Identical definition in every TU (header is fine)","points":["Class definitions","inline functions and inline variables","Templates","constexpr functions (implicitly inline)"],"verdict":"Linker keeps one copy","hl":true}]}
```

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

> [!DEF] Internal linkage
> The property of a name that is visible only inside its own translation unit, so another file can use the same name for something else without a linker clash. Given by `static` at namespace scope or an anonymous namespace.

- `static` at namespace scope, or an **anonymous namespace**, gives **internal linkage**: the name is private to its TU, so two files can each have a helper called `helper` without conflict.
- `extern int counter;` declares a global defined elsewhere.

## Why templates live in headers

A template is a recipe, not code. The compiler generates code only when it sees a use like `maxOf<int>`, and it needs the full template body at that moment. So template definitions go in headers, and the ODR exemption allows the resulting identical instantiations in many TUs.

## Pitfalls

> [!PITFALL]
> Defining global variables in headers (`int counter = 0;`). Use `inline int counter = 0;` (C++17) or `extern` plus one definition.

- Macros ignore scope and types: `#define SQ(x) x*x` makes `SQ(a+1)` expand to `a+1*a+1`. Prefer `constexpr` functions.
- Thinking `#include` imports a module. It pastes text, which is why large headers slow compilation.

> [!DEEP] Symbols, name mangling, ABI and how the linker keeps "one copy"
> - **Name mangling**: C++ encodes namespace, class and parameter types into the symbol name so overloads get distinct symbols (`add(int,int)` becomes `_Z3addii` under the Itanium ABI used by GCC/Clang; MSVC uses a different scheme). `extern "C"` turns mangling off so C code can link to it. Run `nm -C main.o` to see demangled symbols: `U` means used-but-undefined, `T` means defined in text.
> - **How inline and templates avoid "multiple definition"**: each TU emits its copy into a **COMDAT / weak** section; the linker silently keeps one and discards the rest. This is exactly why differing definitions are UB with no diagnostic: the linker picks one arbitrarily.
> - **ABI** (Application Binary Interface): the rules for object layout, vtable layout, calling convention and mangling. Two objects compiled with incompatible ABIs (e.g., GCC's old vs new `std::string` ABI, or MSVC vs GCC) cannot be linked even if the source is identical.
> - **Static vs dynamic linking**: static libraries (`.a`, `.lib`) are copied into the executable at link time; shared libraries (`.so`, `.dll`) are resolved by the dynamic loader at startup or first call (via the PLT/GOT on Linux).
> - **LTO** (link-time optimisation, `-flto`) keeps compiler IR in object files so the linker can inline across TUs, removing the main cost of separate compilation.
> - **C++20 modules** replace textual inclusion with compiled interfaces, fixing both compile time and macro leakage.

### Interview angle

"What happens when you compile a C++ program?" Walk through the four stages. "Difference between a compile error and a linker error?" Compile errors are per-file syntax and type problems; linker errors are missing or duplicate symbols across files. Bonus: explain ODR and why templates are in headers.

> [!REMEMBER]
> - Preprocess pastes text, compile works per TU, link resolves symbols across TUs.
> - "Not declared" is a compile error; "undefined reference" / "multiple definition" are link errors.
> - Classes, inline functions and templates may be in headers; plain functions and globals need exactly one definition.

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

> [!TLDR]
> `int` tops out near **2.1e9**; `long long` near **9.2e18**. An expression's type comes from its **operands**, not the variable you store into, so promote *before* multiplying (`1LL * a * b`). Unsigned overflow wraps; **signed overflow is undefined behaviour**. Use `static_cast` for conversions and `dynamic_cast` for checked downcasts.

> [!DEF] Integer overflow
> What happens when an arithmetic result is too large or too small for its integer type's fixed number of bits. For unsigned types the result wraps around; for signed types in C++ it is undefined behaviour.
> *Example:* `100000 * 100000` does not fit in a 32-bit `int`.

> [!DEF] Unsigned integer
> An integer type that stores only non-negative values, using every bit for magnitude, with arithmetic defined to wrap modulo \( 2^n \). `size_t`, the type returned by `.size()`, is unsigned.
> *Example:* for 32-bit `unsigned`, `0u - 1` is 4294967295.

> [!DEF] Cast
> An explicit request to convert a value from one type to another. C++ has four named casts (`static_cast`, `dynamic_cast`, `const_cast`, `reinterpret_cast`), each allowing a different kind of conversion.
> *Example:* `static_cast<double>(7) / 2` is 3.5.

## The problem

The most common wrong answer in C++ DSA solutions is not a logic error; it is integer overflow. A product of two values up to 1e5 silently wraps, and the program prints garbage on large tests. Knowing exact ranges and how C++ converts between types prevents a whole class of failures.

## Intuition

> [!ANALOGY]
> An `int` is a car odometer with a fixed number of digits. Drive past the maximum and, for unsigned types, it rolls back to zero. For signed types, C++ goes further: overflow is undefined behaviour, so the compiler is allowed to assume it never happens and may optimize your code in surprising ways.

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

```diagram
{"type":"bars","title":"DSA magnitudes vs type limits","log":true,"width":170,"items":[
 {"label":"1e9 + 7","value":1000000007},
 {"label":"INT_MAX","value":2147483647,"hl":true},
 {"label":"1e5 × 1e5","value":10000000000},
 {"label":"1e5 × 1e9 (sum)","value":100000000000000},
 {"label":"(1e9+7)² ≈ 1e18","value":1000000000000000000},
 {"label":"LLONG_MAX ≈ 9.2e18","value":9200000000000000000}],
 "caption":"Log scale. Anything longer than the INT_MAX bar needs long long; the square of a mod-1e9+7 residue still fits under LLONG_MAX, which is why modular code multiplies in long long."}
```

## Signed vs unsigned overflow

- **Unsigned** arithmetic wraps modulo 2^n by definition. `0u - 1` is `4294967295` for 32-bit unsigned.
- **Signed** overflow is **undefined behaviour**. Not "wraps to negative": the compiler may, for example, assume `i + 1 > i` is always true and delete your overflow check.

```diagram
{"type":"array","title":"An 8-bit odometer: unsigned char vs signed char","rows":[{"label":"bits","cells":["1","1","1","1","1","1","1","1"],"indices":false}],
 "note":"0b11111111 is 255 as unsigned char and -1 as signed (two's complement).",
 "steps":[
  {"rows":[{"label":"bits","cells":["0","1","1","1","1","1","1","1"],"indices":false,"hl":[0]}],"note":"0b01111111 = 127: the largest signed 8-bit value (SCHAR_MAX)."},
  {"rows":[{"label":"bits","cells":["1","0","0","0","0","0","0","0"],"indices":false,"bad":[0]}],"note":"Add 1 to the bits: 0b10000000. As unsigned this is 128; as signed the arithmetic overflowed, which for int is UB."},
  {"rows":[{"label":"bits","cells":["1","1","1","1","1","1","1","1"],"indices":false}],"note":"0b11111111: 255 unsigned, -1 signed. This is why -1 compared against an unsigned value becomes the maximum."},
  {"rows":[{"label":"bits","cells":["0","0","0","0","0","0","0","0"],"indices":false,"ok":[0,1,2,3,4,5,6,7]}],"note":"Unsigned 255 + 1 wraps to 0 by definition (modulo 2^8). Well-defined, but often still a bug."}]}
```

> [!KEY]
> The type of an arithmetic expression is decided by its operands, never by the variable that receives the result.

## Worked example: overflow before assignment

```cpp
int a = 100000, b = 100000;
long long bad  = a * b;            // multiplication done in int: overflow (UB)
long long good = 1LL * a * b;      // 1LL promotes the whole expression to long long
long long also = (long long)a * b; // same idea
```

The type of an expression is decided by its operands, not by the variable you store it in. Promote *before* the operation.

## Implicit conversions that bite

> [!DEF] Implicit conversion
> A type conversion the compiler inserts automatically, without a cast in the source, to make an expression's operand types match.
> *Example:* in `-1 < v.size()`, the `-1` is silently converted to an unsigned value.

> [!PITFALL]
> **Mixed signed/unsigned comparison**: the signed value converts to unsigned. `-1 < v.size()` is **false**, because `-1` becomes a huge unsigned number. Likewise `for (int i = 0; i < v.size() - 1; i++)` on an empty vector loops ~4 billion times because `0u - 1` wraps.

- **Integer division truncates toward zero**: `7 / 2 == 3`, `-7 / 2 == -3`, `-7 % 2 == -1`. For a non-negative modulo use `((a % m) + m) % m`.
- **Shifts**: `1 << 31` does not produce 2^31 as an `int`, and shifting by the type's width or more is UB. Write `1LL << k` for large `k`.
- **Floating literals**: `1e9` is a `double`. `int x = 1e9;` is fine (exact), but `pow(10, 9)` returns a `double` that may be `999999999.99...`; never use `pow` for integer powers.
- **Doubles** hold about 15-16 significant digits. Never compare with `==`; compare `fabs(a - b) < 1e-9`.

## Ceiling division

For positive integers: `(a + b - 1) / b`. Avoid `ceil((double)a / b)`, which can be off for large values due to rounding.

## The four C++ casts

> [!DEF] Run-time type information (RTTI)
> Type data the compiler stores for classes with virtual functions so a program can ask, while running, what the actual type of an object is; `dynamic_cast` and `typeid` use it.

> [!DEF] Downcast
> Converting a pointer or reference from a base class type to a type derived from it. It is only valid if the object really is of the derived type, which `dynamic_cast` checks and `static_cast` does not.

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

> [!DEEP] Promotions, usual arithmetic conversions, and why signed overflow is UB
> - **Integer promotion**: operands smaller than `int` (`char`, `short`, `bool`) are promoted to `int` before arithmetic. So `unsigned char a = 200, b = 100; auto c = a + b;` gives `int 300`, not a wrapped 44.
> - **Usual arithmetic conversions**: after promotion, if one operand is unsigned with rank ≥ the other, the signed one converts to unsigned. That single rule produces the `-1 < v.size()` bug. C++20 offers `std::cmp_less(-1, v.size())` which compares mathematically; `std::ssize(v)` gives a signed size.
> - **Why UB, not wrap?** Treating signed overflow as impossible lets compilers widen a 32-bit loop counter to a 64-bit register and compute `a[i]` addresses without re-checking wrap, and simplify `x * 2 / 2` to `x`. C++20 mandates two's-complement *representation*, but overflow is still UB. GCC's `-fwrapv` makes it wrap; `-ftrapv` or UBSan makes it trap.
> - **Checked arithmetic**: `__builtin_mul_overflow(a, b, &res)` (GCC/Clang) returns true on overflow; use it when inputs are untrusted.
> - **Doubles**: 53-bit mantissa, so every integer up to 2^53 ≈ 9.0e15 is exact; above that, `double` cannot represent all integers, which is another reason `long long` beats `double` for large counts.

> [!REMEMBER]
> - `int` ≈ 2.1e9, `long long` ≈ 9.2e18; promote before the operation with `1LL *`.
> - Signed overflow is UB; unsigned wraps; mixed comparisons convert signed to unsigned.
> - `static_cast` for conversions, `dynamic_cast` for runtime-checked downcasts, avoid C-style casts.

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

> [!TLDR]
> A **pointer** is an object holding an address: it can be null, reseated and do arithmetic. A **reference** is another name for an existing object: never null, never reseated. Pass small types by value, big read-only objects by `const T&`, and objects you must modify by `T&`. Read `const` declarations right to left.

> [!DEF] Pointer
> A variable whose value is the memory address of another object. It can be null, can be changed to point elsewhere, and is followed with `*p` or `p->member`.
> *Example:* `int* p = &x;`

> [!DEF] Reference
> An alias: another name for an existing object, bound once when it is created and never null or rebound afterwards. Using the reference is using the object.
> *Example:* `int& r = x; r = 5;` sets x to 5.

> [!DEF] Const correctness
> The practice of marking with `const` every variable, parameter and member function that must not modify an object, so the compiler rejects accidental modification and readers can see intent.

## The problem

Every function call in C++ makes a choice: copy the argument, or refer to the caller's object. Choosing wrong costs either performance (copying a million-element vector per call) or correctness (modifying something the caller did not expect). Pointers, references and `const` are how you express that choice.

## Intuition

> [!ANALOGY]
> A **pointer** is a slip of paper with a house address written on it. You can erase it and write a different address, or leave it blank (null). A **reference** is a nickname for a specific house. Once given, the nickname always means that house, and there is no "blank" nickname.

```diagram
{"type":"flow","title":"Pointer vs reference in memory","gap":[180,90],"nodes":[
 {"id":"p","label":"int* p","sub":"own object, holds 0x1000","kind":"tensor","col":0,"row":0},
 {"id":"x","label":"x = 10","sub":"address 0x1000","col":1,"row":0,"hl":true},
 {"id":"r","label":"int& r","sub":"no storage of its own (conceptually)","kind":"external","col":2,"row":0},
 {"id":"y","label":"y = 20","sub":"address 0x2000","col":1,"row":1}],
 "edges":[{"from":"p","to":"x","label":"points to"},{"from":"r","to":"x","label":"another name for","style":"dashed"}],
 "note":"int* p = &x; int& r = x;",
 "steps":[
  {"note":"int* p = &x; int& r = x;  p stores x's address; r is simply another name for x."},
  {"nodes":[
   {"id":"p","label":"int* p","sub":"own object, holds 0x1000","kind":"tensor","col":0,"row":0},
   {"id":"x","label":"x = 11","sub":"address 0x1000","col":1,"row":0,"hl":true},
   {"id":"r","label":"int& r","sub":"no storage of its own (conceptually)","kind":"external","col":2,"row":0},
   {"id":"y","label":"y = 20","sub":"address 0x2000","col":1,"row":1}],"note":"*p = 11 writes through the pointer: x becomes 11."},
  {"nodes":[
   {"id":"p","label":"int* p","sub":"own object, holds 0x2000","kind":"tensor","col":0,"row":0,"hl":true},
   {"id":"x","label":"x = 11","sub":"address 0x1000","col":1,"row":0},
   {"id":"r","label":"int& r","sub":"no storage of its own (conceptually)","kind":"external","col":2,"row":0},
   {"id":"y","label":"y = 20","sub":"address 0x2000","col":1,"row":1}],
   "edges":[{"from":"p","to":"y","label":"reseated","hl":true},{"from":"r","to":"x","label":"another name for","style":"dashed"}],"note":"p = &y reseats the pointer. Only p's own value changed."},
  {"nodes":[
   {"id":"p","label":"int* p","sub":"own object, holds 0x2000","kind":"tensor","col":0,"row":0},
   {"id":"x","label":"x = 20","sub":"address 0x1000","col":1,"row":0,"hl":true},
   {"id":"r","label":"int& r","sub":"no storage of its own (conceptually)","kind":"external","col":2,"row":0},
   {"id":"y","label":"y = 20","sub":"address 0x2000","col":1,"row":1}],
   "edges":[{"from":"p","to":"y","label":"points to"},{"from":"r","to":"x","label":"still x!","style":"dashed","hl":true}],"note":"r = y does NOT reseat r: it copies y's value into x. A reference is bound forever."}]}
```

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

> [!KEY]
> Use references by default for parameters; use pointers when "no object" is a valid input or you need to reseat.

## const correctness

Read declarations right to left:

```cpp
const int* a;        // pointer to const int: can't modify *a, can reseat a
int* const b = &x;   // const pointer to int: can modify *b, can't reseat b
const int* const c = &x;  // neither
```

> [!DEF] Temporary object
> An unnamed object the compiler creates while evaluating an expression, such as a function's returned value or a `std::string` built from a literal; it is destroyed at the end of the full expression unless it is bound directly to a local `const T&` or `T&&`, which extends its life.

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

> [!DEF] Dangling reference
> A reference or pointer that still exists after the object it refers to has been destroyed; reading or writing through it is undefined behaviour.

> [!PITFALL]
> Returning a reference to a local variable is a bug: the local dies when the function returns, leaving a **dangling reference**.

```cpp
const std::string& bad() {
    std::string s = "hi";
    return s;          // dangling: s is destroyed here
}
```

Return by value instead; the compiler elides or moves the copy, so it is cheap.

## Arrays decay to pointers

> [!DEF] Array-to-pointer decay
> The implicit conversion of a C-style array into a pointer to its first element when it is passed to a function or used in most expressions; the array's length is lost in the process.

A C array passed to a function becomes a pointer to its first element; its size is lost. Inside the function, `sizeof(arr)` gives the pointer size (8), not the array size. Prefer `std::vector` or `std::array`, which know their size.

## Pitfalls

- Using `NULL` or `0` for pointers; use `nullptr`, which has its own type and avoids overload ambiguity.
- Dereferencing null or uninitialized pointers: undefined behaviour.
- Thinking `r = y` reseats a reference: it assigns through it.
- Taking `const T&` for an `int`: harmless but pointless; small types are cheaper by value.

> [!DEEP] What references really compile to, lifetime extension, and modern parameter types
> - **Implementation**: a reference member or parameter is almost always implemented as a pointer under the hood; the guarantees (non-null, bound once) are language rules, not hardware ones. A local reference to a local is often optimised away entirely.
> - **Lifetime extension**: binding a temporary directly to a `const T&` (or `T&&`) *local* extends the temporary's life to the reference's scope: `const std::string& s = std::string("hi");` is safe. It does **not** work through function calls: `const auto& x = getVec()[0];` dangles, because the reference binds to the element returned by `operator[]`, not directly to the temporary vector, so the vector dies at the end of the statement.
> - **Aliasing**: `const T&` means "I won't modify it through this name", not "nobody will". `void f(const int& a, int& b) { b = 5; use(a); }` can see `a` change if the caller passes the same variable twice; this is why compilers must reload `a`.
> - **Top-level const** on by-value parameters (`void f(const int x)`) is not part of the function type; it only constrains the body.
> - **Non-owning views**: prefer `std::string_view` (C++17) and `std::span<T>` (C++20) for read-only parameters that accept many container types without copying. Both are pointer + length, passed by value, and dangle if the owner dies first.
> - **Smart pointer parameters** (Herb Sutter's guideline): take `T&` or `T*` if the function only uses the object; take `unique_ptr<T>` by value only to transfer ownership; take `shared_ptr<T>` by value only to share ownership.

> [!REMEMBER]
> - Pointer: an object holding an address (nullable, reseatable). Reference: an alias (never null, never reseated).
> - Small types by value; big read-only by `const T&`; modified by `T&`; optional by pointer.
> - Never return a reference or pointer to a local.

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

> [!TLDR]
> The **stack** holds function frames: allocation is a pointer bump and objects die automatically at scope exit, but it is small (1–8 MB). The **heap** holds anything of dynamic size or lifetime, at the cost of an allocator call and the duty to free it. Undefined behaviour (out-of-bounds, use-after-free, signed overflow...) is not "random": the optimiser assumes it never happens.

> [!DEF] Stack memory
> The per-thread memory region that holds function call frames: local variables are allocated by simply moving a stack pointer and freed automatically when their scope ends. Fast but small (about 1-8 MB).

> [!DEF] Heap memory
> The large pool of memory from which a program requests blocks of any size at run time (`new`, `malloc`); each block lives until the program explicitly frees it, whatever scope created it.

> [!DEF] Memory leak
> Heap memory that a program allocated but never frees, usually because every pointer to it was lost; the memory stays reserved until the process exits.

## The problem

In garbage-collected languages, memory "just works". In C++ you decide where each object lives and when it is freed. Get it wrong and you get leaks, crashes, or worse: programs that seem to work on your laptop and fail on the judge.

## Intuition

> [!ANALOGY]
> The **stack** is a pile of plates in a cafeteria: each function call puts a plate (frame) on top, and returning removes it. Fast and automatic, but the pile has limited height. The **heap** is a warehouse: you request space of any size, get a ticket (pointer), and must return the space yourself.

## Process memory layout

```diagram
{"type":"stack","title":"A process's virtual address space","layers":[
 {"label":"Stack  ↓ grows down","sub":"locals, return addresses","tag":"high","hl":true},
 {"label":"(unmapped gap)","sub":"guard page catches overflow","h":26},
 {"label":"Shared libs, mmap","sub":"big allocations"},
 {"label":"Heap  ↑ grows up","sub":"new / malloc"},
 {"label":"bss","sub":"zeroed globals"},
 {"label":"data","sub":"initialised globals"},
 {"label":"text, rodata","sub":"code, string literals","tag":"low"}],
 "side":[{"label":"automatic","from":0,"to":0},{"label":"dynamic","from":2,"to":3},{"label":"static","from":4,"to":6}],
 "caption":"Locals live in the stack frame; new/malloc carve memory from the heap; globals sit in data/bss for the whole run."}
```

## Stack vs heap

| | Stack | Heap |
|---|---|---|
| Allocation | move the stack pointer: nearly free | allocator call: slower |
| Lifetime | ends automatically at scope exit | until `delete` (or smart pointer release) |
| Size limit | small: about 1 MB default on Windows, 8 MB typical on Linux | large: limited by RAM |
| Typical use | locals, small fixed arrays | dynamic size, outlives scope, large data |

`std::vector<int> v(1000000);` is a small object on the stack (pointer, size, capacity) whose elements live on the heap. That is why large data belongs in vectors, not local arrays: `int a[10000000];` inside a function overflows the stack, while a global array of the same size lives in bss and is fine.

```diagram
{"type":"flow","title":"std::vector<int> v(1000000): who lives where","gap":[200,90],"nodes":[
 {"id":"v","label":"v (24 bytes)","sub":"data ptr | size | capacity","kind":"tensor","col":0,"row":0,"hl":true},
 {"id":"h","label":"1,000,000 ints","sub":"4 MB contiguous block","kind":"store","col":1,"row":0},
 {"id":"f","label":"stack frame of solve()","sub":"freed on return","kind":"note","col":0,"row":1},
 {"id":"a","label":"allocator","sub":"operator new / malloc","col":1,"row":1}],
 "edges":[{"from":"v","to":"h","label":"owns","hl":true},{"from":"a","to":"h","label":"carved from heap","style":"dashed"},{"from":"f","to":"v","label":"contains","style":"dashed"}],
 "caption":"The handle is tiny and on the stack; the payload is on the heap. The vector's destructor frees the heap block when the frame dies."}
```

## new and delete

```cpp
int* p = new int(5);        // one int on the heap
delete p;                   // free it

int* arr = new int[100];    // array
delete[] arr;               // must use delete[] for arrays
```

> [!PITFALL]
> Mismatching `new[]` with `delete` (or `new` with `delete[]`) is undefined behaviour. In modern C++, you rarely write `new`/`delete` directly; use containers and smart pointers.

## The classic memory bugs

> [!DEF] Use-after-free
> A bug in which a program reads or writes heap memory through a pointer after that memory has been freed; it is undefined behaviour and a common source of security holes.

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

> [!KEY]
> Undefined behaviour (UB) means the standard imposes no requirements. The program may crash, print wrong output, or appear to work. Compilers *exploit* UB: they assume it cannot happen and optimize accordingly.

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

> [!DEEP] What new, malloc and the stack actually do
> - **`new T(args)`** = call `operator new(sizeof(T))` (which typically calls `malloc`) **then** run the constructor. `delete p` = run the destructor **then** `operator delete`. `malloc` never constructs; that is the whole difference. On failure `new` throws `std::bad_alloc`; `new (std::nothrow) T` returns `nullptr` instead.
> - **`new T[n]`** for types with non-trivial destructors stores a hidden element count before the array (the "array cookie") so `delete[]` knows how many destructors to run. That is concretely why `delete` on a `new[]` pointer breaks: wrong address, wrong count.
> - **Placement new** `new (buf) T(...)` constructs in memory you already own; you must call `p->~T()` yourself. `std::vector` uses this to keep capacity uninitialised until `push_back`.
> - **Allocators**: glibc malloc keeps per-thread caches (tcache) and size-class bins; requests above ~128 KB go straight to `mmap`. That is why many tiny allocations are slow and fragmenting, and why pools / arenas / `std::pmr` exist.
> - **Lazy commit**: the OS maps pages on first touch, so `new int[1e9]` may "succeed" under Linux overcommit and only fail when you write to it.
> - **Stack frames**: a call pushes the return address; the callee adjusts the stack pointer by its frame size. A guard page below the stack turns overflow into a segfault (or `STATUS_STACK_OVERFLOW` on Windows). Deep recursion of depth 1e6 with ~100-byte frames needs ~100 MB: far beyond 1–8 MB.
> - **ASLR** randomises where these regions start each run, so printed addresses differ between runs.

> [!REMEMBER]
> - Stack: automatic, fast, small. Heap: dynamic, slower, must be freed (let RAII do it).
> - A vector's handle is on the stack; its elements are on the heap.
> - UB lets the optimiser assume the impossible; use ASan/UBSan, never "it passed".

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

> [!TLDR]
> **RAII**: acquire a resource in a constructor and release it in the destructor, so every exit path (return, exception) cleans up. `unique_ptr` = one owner, zero overhead. `shared_ptr` = reference-counted shared ownership via a control block. `weak_ptr` = observe without owning; it breaks reference cycles that would otherwise leak.

> [!DEF] Resource Acquisition Is Initialization (RAII)
> A C++ idiom that ties a resource (memory, file, lock, socket) to an object's lifetime: the constructor acquires it and the destructor releases it, so it is freed on every path out of the scope, including exceptions.
> *Example:* `std::lock_guard` locks a mutex when created and unlocks it when destroyed.

> [!DEF] Smart pointer
> A class that wraps a raw pointer and uses RAII to delete the pointed-to object automatically when ownership ends, encoding who owns the object in its type.

> [!DEF] std::unique_ptr
> A smart pointer that is the single, exclusive owner of an object: it cannot be copied, only moved (transferring ownership), and it deletes the object when it is destroyed. Same size and speed as a raw pointer.

> [!DEF] std::shared_ptr
> A smart pointer that shares ownership of an object with other shared_ptrs by keeping a count of owners; the object is deleted when the last owner is destroyed or reset.

## The problem

Manual `delete` must run on every path out of a function: normal returns, early returns, and exceptions. Humans forget. Locks have the same issue: forget `unlock()` on one path and the program deadlocks.

## Intuition

> [!ANALOGY]
> RAII is a hotel key card that automatically deactivates when you check out. You never have to remember to hand it back; leaving the hotel (scope) does it for you.

## RAII: Resource Acquisition Is Initialization

> [!KEY]
> The rule: **acquire a resource in a constructor and release it in the destructor**. Because C++ guarantees destructors run when objects go out of scope, including during exception unwinding, the resource is always released.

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

> [!DEF] Control block
> The separate heap record that every group of shared_ptrs to one object points to; it holds the strong (owner) count, the weak count and the deleter, and decides when the object and itself are freed.

- A **control block** stores the strong count, the weak count and the deleter.
- `make_shared` allocates object and control block in one allocation (faster, better locality).
- Count updates are atomic, so copying a `shared_ptr` across threads is safe. The *pointed-to object* is not automatically thread-safe.
- Cost: two pointers per `shared_ptr`, atomic increments on copy.

```diagram
{"type":"flow","title":"auto a = make_shared<Config>(); auto b = a; weak_ptr w = a;","gap":[180,92],"nodes":[
 {"id":"a","label":"shared_ptr a","sub":"obj ptr | ctrl ptr","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"shared_ptr b","sub":"obj ptr | ctrl ptr","kind":"tensor","col":0,"row":1},
 {"id":"w","label":"weak_ptr w","sub":"obj ptr | ctrl ptr","kind":"tensor","col":0,"row":2},
 {"id":"cb","label":"control block","sub":"strong = 2, weak = 1, deleter","col":1,"row":1,"hl":true},
 {"id":"o","label":"Config object","sub":"destroyed when strong = 0","col":2,"row":1}],
 "edges":[{"from":"a","to":"cb","label":"+1 strong"},{"from":"b","to":"cb","label":"+1 strong"},{"from":"w","to":"cb","label":"+1 weak","style":"dashed"},{"from":"cb","to":"o","label":"manages"}],
 "groups":[{"label":"one make_shared allocation","nodes":["cb","o"]}],
 "caption":"Every shared_ptr is two pointers; the counts live in the shared control block. The object dies at strong = 0, the block itself at strong = weak = 0."}
```

## std::weak_ptr: non-owning observer

> [!DEF] std::weak_ptr
> A non-owning smart pointer that refers to an object managed by shared_ptrs without keeping it alive; you must call `lock()` to get a temporary shared_ptr, which is empty if the object is already gone.

A `weak_ptr` refers to an object managed by `shared_ptr` without keeping it alive. To use it, call `lock()`, which returns a `shared_ptr` (empty if the object is gone).

```cpp
std::weak_ptr<Config> w = b;
if (auto sp = w.lock()) { /* object still alive, use sp */ }
```

## Worked example: the reference cycle leak

> [!DEF] Reference cycle
> A loop of reference-counted owners in which each object keeps the next alive (A owns B and B owns A), so their counts never reach zero and none of them is ever freed.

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

```diagram
{"type":"graph","title":"The shared_ptr cycle, step by step","unit":110,"nodes":[
 {"id":"p","label":"p","x":0,"y":0},{"id":"P","label":"Par","x":2.4,"y":0},
 {"id":"c","label":"c","x":0,"y":1.6},{"id":"C","label":"Chi","x":2.4,"y":1.6}],
 "edges":[{"from":"p","to":"P","directed":true,"w":"owns"}],
 "steps":[
  {"edges":[{"from":"p","to":"P","directed":true,"w":"owns"}],"notes":{"P":"use = 1"},"hl":["P"],"note":"auto p = make_shared<Parent>(): Parent's strong count is 1."},
  {"edges":[{"from":"p","to":"P","directed":true,"w":"owns"},{"from":"c","to":"C","directed":true,"w":"owns"}],"notes":{"P":"use = 1","C":"use = 1"},"hl":["C"],"note":"auto c = make_shared<Child>(): Child's strong count is 1."},
  {"edges":[{"from":"p","to":"P","directed":true,"w":"owns"},{"from":"c","to":"C","directed":true,"w":"owns"},{"from":"P","to":"C","directed":true,"w":"child","bend":22,"hl":true}],"notes":{"P":"use = 1","C":"use = 2"},"note":"p->child = c: Child now has two owners."},
  {"edges":[{"from":"p","to":"P","directed":true,"w":"owns"},{"from":"c","to":"C","directed":true,"w":"owns"},{"from":"P","to":"C","directed":true,"w":"child","bend":22},{"from":"C","to":"P","directed":true,"w":"parent","bend":22,"hl":true}],"notes":{"P":"use = 2","C":"use = 2"},"note":"c->parent = p: Parent now has two owners too. A cycle exists."},
  {"edges":[{"from":"P","to":"C","directed":true,"w":"child","bend":22,"hl":true},{"from":"C","to":"P","directed":true,"w":"parent","bend":22,"hl":true}],"dim":["p","c"],"hl":["P","C"],"notes":{"P":"use = 1","C":"use = 1"},"note":"leak() returns: locals c then p die, each count drops to 1, never to 0. Both objects leak."}]}
```

> [!KEY]
> **Fix**: make the back-pointer weak: `std::weak_ptr<Parent> parent;`. Ownership should form a tree (parents own children); back-references and observers use `weak_ptr` or raw non-owning pointers.

```diagram
{"type":"graph","title":"Same objects, back-pointer made weak","unit":110,"nodes":[
 {"id":"p","label":"p","x":0,"y":0},{"id":"P","label":"Par","x":2.4,"y":0},
 {"id":"c","label":"c","x":0,"y":1.6},{"id":"C","label":"Chi","x":2.4,"y":1.6}],
 "edges":[{"from":"p","to":"P","directed":true,"w":"owns"},{"from":"c","to":"C","directed":true,"w":"owns"},{"from":"P","to":"C","directed":true,"w":"child","bend":22},{"from":"C","to":"P","directed":true,"w":"weak","bend":22,"style":"dashed"}],
 "steps":[
  {"notes":{"P":"use 1, weak 1","C":"use = 2"},"note":"The weak back-pointer does not raise Parent's strong count."},
  {"edges":[{"from":"p","to":"P","directed":true,"w":"owns"},{"from":"P","to":"C","directed":true,"w":"child","bend":22},{"from":"C","to":"P","directed":true,"w":"weak","bend":22,"style":"dashed"}],"dim":["c"],"notes":{"P":"use 1, weak 1","C":"use = 1"},"note":"Locals die in reverse order: c goes first, Child drops to 1."},
  {"edges":[{"from":"P","to":"C","directed":true,"w":"child","bend":22,"hl":true},{"from":"C","to":"P","directed":true,"w":"weak","bend":22,"style":"dashed"}],"dim":["c","p"],"hl":["P"],"notes":{"P":"use 0: ~Parent","C":"use = 1"},"note":"p dies: Parent's strong count hits 0, so ~Parent runs and destroys its child member."},
  {"edges":[],"dim":["c","p","P","C"],"done":["P","C"],"notes":{"P":"freed","C":"use 0: freed"},"note":"Releasing the child member drops Child to 0: ~Child runs. Everything is freed."}]}
```

## Choosing

| Need | Use |
|---|---|
| Single owner | `unique_ptr` |
| Genuinely shared lifetime, unclear last owner | `shared_ptr` |
| Observe a shared object without owning; break cycles | `weak_ptr` |
| Non-owning access where lifetime is guaranteed | raw pointer or reference |

## Pitfalls

> [!PITFALL]
> Creating two `shared_ptr`s from the same raw pointer: two control blocks, double delete. Always use `make_shared` or construct from `new` exactly once.

- Getting a `shared_ptr` to `this` inside a member function: inherit from `std::enable_shared_from_this<T>` and call `shared_from_this()`.
- Passing `shared_ptr` by value everywhere: needless atomic increments. Pass `const T&` or `T*` when the callee does not take ownership.
- Defaulting to `shared_ptr` "to be safe": it hides ownership design and costs performance. Start with `unique_ptr`.

> [!DEEP] Inside the smart pointers
> - **`sizeof(unique_ptr<T>) == sizeof(T*)`** with the default or any stateless deleter: libstdc++ stores pointer and deleter in a compressed pair that uses the **empty base optimisation** (EBO), so the empty deleter takes zero bytes. A function-pointer deleter (`decltype(&fclose)`) costs an extra 8 bytes; a captureless lambda type does not.
> - **Type-erased deleter**: `shared_ptr<T>` stores its deleter in the control block, so `shared_ptr<Base>` built from `new Derived` deletes correctly even without a virtual destructor (`unique_ptr<Base>` would not).
> - **`make_shared` trade-off**: one allocation and better locality, but the object's memory cannot be returned until the *weak* count also hits zero, since it shares the block. With large objects and long-lived `weak_ptr`s, prefer `shared_ptr<T>(new T)`.
> - **Atomic counts**: copying a `shared_ptr` is an atomic increment (tens of cycles, plus cache-line ping-pong across cores). Moving one is free of atomics. The aliasing constructor `shared_ptr<U>(owner, ptrToMember)` shares ownership of `owner` while pointing at a sub-object.
> - **`weak_ptr::lock()`** atomically checks "strong > 0" and increments it (a compare-and-swap loop), so it never resurrects a dying object.
> - **Destructors and exceptions**: destructors are implicitly `noexcept`; if one throws during stack unwinding, `std::terminate` is called. RAII cleanup code must not throw.
> - C++20 adds `std::atomic<std::shared_ptr<T>>` for lock-free-ish sharing of the pointer itself between threads.

> [!REMEMBER]
> - Constructor acquires, destructor releases: every exit path is covered.
> - `unique_ptr` by default; `shared_ptr` only for genuinely shared lifetime; `weak_ptr` for back-pointers and observers.
> - Ownership should form a tree; a `shared_ptr` cycle never reaches count zero.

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

> [!TLDR]
> The compiler's default copy copies each member, so a class holding a raw owning pointer gets a **shallow copy** and a double free. **Rule of three/five**: if you write a destructor, copy or move operation, you probably need all of them. **Rule of zero** (the modern answer): hold resources in `vector`, `string`, `unique_ptr`, and write none.

> [!DEF] Shallow copy
> A copy that duplicates an object's fields as they are, so a pointer field is copied but the data it points to is not; the original and the copy end up sharing that data.

> [!DEF] Deep copy
> A copy that also duplicates the data an object owns through pointers, giving the copy its own independent buffer, so changing or freeing one leaves the other intact.

> [!DEF] Special member function
> A member function the compiler can generate for a class automatically: default constructor, destructor, copy constructor, copy assignment, move constructor and move assignment.

> [!DEF] Rule of three
> The guideline that a class needing a hand-written destructor, copy constructor or copy assignment almost certainly needs all three, because it manages a resource. Adding the move constructor and move assignment makes it the rule of five.

## The problem

The compiler generates copy operations for your classes automatically by copying each member. For a class that owns a raw pointer, that copies the *pointer*, not the data. Now two objects think they own the same buffer, and both destructors free it: a double free.

## Intuition

> [!ANALOGY]
> A shallow copy is photocopying a house key: two people can now open the same house, and if one demolishes it, the other's key is useless. A deep copy builds a second identical house with its own key.

```diagram
{"type":"flow","title":"Buffer b = a; shallow vs deep","gap":[190,90],"nodes":[
 {"id":"a","label":"a.data_","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"b.data_","kind":"tensor","col":0,"row":1},
 {"id":"h1","label":"int[10] on heap","sub":"owned by a AND b","col":1,"row":0.5,"hl":true}],
 "edges":[{"from":"a","to":"h1"},{"from":"b","to":"h1","label":"copied pointer","hl":true}],
 "steps":[
  {"note":"Default (member-wise) copy: b.data_ == a.data_. Both destructors will delete[] the same block: double free."},
  {"nodes":[
   {"id":"a","label":"a.data_","kind":"tensor","col":0,"row":0},
   {"id":"b","label":"b.data_","kind":"tensor","col":0,"row":1},
   {"id":"h1","label":"int[10] on heap","sub":"owned by a","col":1,"row":0},
   {"id":"h2","label":"int[10] on heap","sub":"owned by b (new copy)","col":1,"row":1,"hl":true}],
   "edges":[{"from":"a","to":"h1"},{"from":"b","to":"h2","label":"deep copy","hl":true}],
   "note":"User-written copy constructor allocates a new block and copies the elements. Each object frees only its own."}]}
```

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

> [!KEY]
> **If a class needs a user-defined destructor, copy constructor or copy assignment, it almost certainly needs all three.** A custom destructor signals the class owns a resource, and then default copying is wrong.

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

> [!DEF] Copy-and-swap idiom
> A way to write assignment: take the argument by value (making a copy), swap that copy's contents with `*this`, and let the copy's destructor free the old contents. It handles self-assignment and leaves the object unchanged if copying throws.

Taking the parameter by value makes the copy first. If copying throws, `*this` is untouched (strong exception guarantee). Then swapping hands our old data to the temporary, whose destructor frees it. Self-assignment `a = a` is automatically safe. As a bonus, the same by-value `operator=` also acts as move assignment when called with an rvalue.

## Rule of five

C++11 added move operations. If you define any of destructor, copy constructor, copy assignment, move constructor or move assignment, consider all five.

> [!PITFALL]
> **Declaring a destructor or copy operation suppresses the implicit move operations**, so the class silently falls back to copying, which is correct but slower.

## Rule of zero

> [!DEF] Rule of zero
> The guideline to design classes so they need no hand-written destructor, copy or move operations, by holding every resource in a member that already manages itself (`std::vector`, `std::string`, `std::unique_ptr`).

> [!KEY]
> The best rule: **design classes so they need none of these**. Hold resources in members that already manage themselves: `std::vector`, `std::string`, `std::unique_ptr`. Then the compiler-generated versions do the right thing.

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

> [!DEF] Copy elision
> A compiler optimisation, guaranteed in some cases since C++17, that builds an object directly in its final location instead of creating a temporary and then copying or moving it.
> *Example:* `return Buffer(10);` constructs straight into the caller's variable.

Returning a local by value usually does not copy. Since C++17, returning a temporary (`return Buffer(10);`) is guaranteed to construct directly in the caller's storage. Returning a named local (`return b;`) is usually elided too (NRVO) and otherwise moved.

## Pitfalls

- Forgetting the self-assignment case in hand-written `operator=` that deletes first and then copies from itself.
- Writing a destructor "just to log something" and unknowingly disabling implicit moves.
- Implementing copy assignment without returning `*this` by reference, which breaks chaining `a = b = c`.

> [!DEEP] Exactly what the compiler generates (Howard Hinnant's table)
> Rows: what you declare. Columns: what you get. "auto" = implicitly defaulted, "auto*" = defaulted but deprecated, "none" = not declared (so moves fall back to copies), "del" = defined as deleted.
>
> | You declare | default ctor | dtor | copy ctor | copy = | move ctor | move = |
> |---|---|---|---|---|---|---|
> | nothing | auto | auto | auto | auto | auto | auto |
> | any constructor | none | auto | auto | auto | auto | auto |
> | destructor | auto | user | auto* | auto* | none | none |
> | copy ctor | none | auto | user | auto* | none | none |
> | copy = | auto | auto | auto* | user | none | none |
> | move ctor | none | auto | del | del | user | none |
> | move = | auto | auto | del | del | none | user |
>
> Two consequences experts cite: declaring a move operation **deletes** the copies (so the type becomes move-only unless you add them back), and declaring a destructor keeps copies working but **silently removes moves**. Writing `~T() = default;` counts as declaring it.
>
> Also note: defaulted members are only *defined* if every member and base supports them; `struct S { std::unique_ptr<int> p; };` gets a deleted copy constructor automatically, which is the rule of zero working for you.

> [!REMEMBER]
> - Default copy is member-wise: owning raw pointers get shallow-copied and double-freed.
> - Rule of three/five: destructor, copy ctor, copy =, (move ctor, move =) travel together.
> - Prefer the rule of zero: let `vector`, `string`, `unique_ptr` own resources.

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

> [!TLDR]
> A **move** steals an expiring object's resources (a few pointer copies) instead of deep-copying them. `T&&` binds to rvalues; `std::move` is only a **cast** that makes an lvalue eligible to be moved from. Mark move operations `noexcept` or `vector` will copy on growth. `std::forward` preserves lvalue/rvalue-ness in generic code.

> [!DEF] Move semantics
> The C++11 feature that lets an object transfer (steal) the resources of another object that is about to expire, such as its heap buffer, by copying a few pointers instead of deep-copying the data, leaving the source empty but valid.

> [!DEF] Lvalue
> An expression that names an object with an identity that persists beyond the expression, so you can take its address; it is not moved from implicitly.
> *Example:* `x`, `v[0]`, `*p`.

> [!DEF] Rvalue
> An expression that denotes a temporary or an object whose value is about to expire, so its resources may safely be moved from.
> *Example:* `42`, `a + b`, `std::string("hi")`, `std::move(x)`.

> [!DEF] Rvalue reference
> A reference declared with `&&` (as in `T&&`) that binds only to rvalues; overloading on it lets a function detect "this argument is expiring, I may steal from it".

## The problem

Before C++11, returning a big vector from a function or inserting a temporary string into a container meant copying all its data, even though the source was about to be destroyed. Move semantics let you *steal* the guts of an object that nobody needs any more.

## Intuition

> [!ANALOGY]
> Copying is photocopying a 500-page document. Moving is handing over the original folder: instant, and the old owner is left with an empty folder. You only do it when the old owner does not need the document.

```diagram
{"type":"flow","title":"names.push_back(std::move(s))","gap":[190,92],"nodes":[
 {"id":"s","label":"std::string s","sub":"ptr | size 46 | cap","kind":"tensor","col":0,"row":0},
 {"id":"h","label":"\"a long string that...\"","sub":"46 chars on the heap","kind":"store","col":1,"row":0.5,"hl":true},
 {"id":"e","label":"names[0]","sub":"(not yet constructed)","kind":"tensor","col":0,"row":1}],
 "edges":[{"from":"s","to":"h","label":"owns"}],
 "steps":[
  {"note":"Before: s owns a heap buffer. names has room for one more element."},
  {"nodes":[
   {"id":"s","label":"std::move(s)","sub":"same object, now an xvalue","kind":"tensor","col":0,"row":0,"hl":true},
   {"id":"h","label":"\"a long string that...\"","sub":"46 chars on the heap","kind":"store","col":1,"row":0.5},
   {"id":"e","label":"names[0]","sub":"(not yet constructed)","kind":"tensor","col":0,"row":1}],
   "note":"std::move is only a cast: nothing has moved yet. It just selects the string(string&&) overload."},
  {"nodes":[
   {"id":"s","label":"std::string s","sub":"ptr | size 46 | cap","kind":"tensor","col":0,"row":0},
   {"id":"h","label":"\"a long string that...\"","sub":"46 chars on the heap","kind":"store","col":1,"row":0.5},
   {"id":"e","label":"names[0]","sub":"move ctor copies 3 fields","kind":"tensor","col":0,"row":1,"hl":true}],
   "edges":[{"from":"s","to":"h","label":"owns"},{"from":"e","to":"h","label":"steals pointer","hl":true}],
   "note":"The move constructor copies pointer, size and capacity: O(1), no character is copied."},
  {"nodes":[
   {"id":"s","label":"std::string s","sub":"null/SSO | size 0 (valid, unspecified)","kind":"tensor","col":0,"row":0},
   {"id":"h","label":"\"a long string that...\"","sub":"46 chars on the heap","kind":"store","col":1,"row":0.5},
   {"id":"e","label":"names[0]","sub":"ptr | size 46 | cap","kind":"tensor","col":0,"row":1,"hl":true}],
   "edges":[{"from":"e","to":"h","label":"owns","hl":true}],
   "note":"The source is reset so its destructor frees nothing. s is valid but unspecified: assign to it or let it die."}]}
```

## lvalues and rvalues

- An **lvalue** has identity and a name: you can take its address. `x`, `v[0]`, `*p`.
- An **rvalue** is a temporary or a value about to expire: `5`, `a + b`, `std::string("hi")`, a function returning by value.

```diagram
{"type":"tree","title":"Value categories (C++11 and later)","root":{"label":"expression","children":[
 {"label":"glvalue","sub":"has identity","children":[{"label":"lvalue","sub":"x, v[0], *p"},{"label":"xvalue","id":"xv","sub":"std::move(x)"}]},
 {"label":"rvalue","sub":"movable","children":[{"label":"prvalue","sub":"42, a + b, T{}"}]}]},
 "hl":["xv"],"caption":"An xvalue is both: it has identity (it names a real object) and may be moved from. std::move produces exactly this."}
```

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

> [!KEY]
> `std::move(x)` is just a cast to `T&&`. It says "I no longer need `x`; treat it as an rvalue". The actual stealing happens in the move constructor or move assignment that the cast makes eligible.

```cpp
std::vector<std::string> names;
std::string s = "a long string that would be expensive to copy";
names.push_back(s);              // copies: s is still needed
names.push_back(std::move(s));   // moves: s is now valid but unspecified (likely empty)
```

After `std::move(s)`, only assign to `s` or let it die. Reading it is allowed but meaningless.

## Why noexcept matters

> [!DEF] noexcept
> A specifier on a function that promises it will never throw an exception; if it does, the program terminates. Library code checks it at compile time to decide whether a faster but non-reversible operation, such as moving elements, is safe.

> [!INTERVIEW]
> When a `vector` reallocates, it must transfer elements to new storage. If an element's move constructor could throw midway, the vector could not restore the original state, breaking its strong exception guarantee. So `vector` uses `std::move_if_noexcept`: it **moves only if the move constructor is `noexcept`**, otherwise it copies. Always mark move operations `noexcept` when they cannot throw.

## Worked example: where moves happen automatically

```cpp
std::vector<int> makeBig() {
    std::vector<int> v(1000000, 1);
    return v;                        // NRVO or implicit move: never a deep copy
}

auto big = makeBig();                // no copy
std::vector<int> other = std::move(big);   // O(1) move; big is now empty in practice
```

> [!PITFALL]
> Do **not** write `return std::move(v);` for a local: it disables NRVO (copy elision) and can only make things slower.

## Perfect forwarding

> [!DEF] Perfect forwarding
> Passing a function's arguments on to another function with exactly the same value category (lvalue stays lvalue, rvalue stays rvalue) and constness, written with a forwarding reference and `std::forward`.

Generic wrappers like `emplace_back` or `make_unique` need to pass arguments to another function *preserving* whether they were lvalues or rvalues.

```cpp
template <class T>
void wrapper(T&& arg) {               // forwarding (universal) reference
    target(std::forward<T>(arg));     // lvalue stays lvalue, rvalue stays rvalue
}
```

> [!DEF] Forwarding reference
> A parameter of the form `T&&` (or `auto&&`) where T is deduced by the compiler; unlike a plain rvalue reference it binds to both lvalues and rvalues, recording which one it got in T. Also called a universal reference.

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

> [!DEEP] Value categories, the small-string trap, and "named rvalue references are lvalues"
> - **Five categories**: every expression is an **lvalue** (has identity, not movable-from by default), an **xvalue** (has identity *and* is movable: `std::move(x)`, `f()` returning `T&&`), or a **prvalue** (pure temporary: `42`, `T{}`, `f()` returning `T`). glvalue = lvalue + xvalue; rvalue = xvalue + prvalue. Since C++17, a prvalue is not even an object until it initialises one, which is what makes copy elision guaranteed.
> - **Named rvalue references are lvalues**: inside `void f(std::string&& s)`, the expression `s` is an lvalue (it has a name). To pass it on as an rvalue you must write `std::move(s)` again. This is the most common move bug in real code.
> - **Moves are not always cheap**: `std::string` uses the **small-string optimisation** (SSO: up to 15 chars in libstdc++/MSVC, 22 in libc++ stored inline in the object), so moving a short string copies its bytes. `std::array<int, 1000>` has no heap buffer at all, so moving it is a full copy.
> - **Implicit move on return** (C++11, broadened in C++20/23): `return local;` treats `local` as an rvalue if elision does not apply, so you never need `std::move` there.
> - **`std::forward` mechanics**: `std::forward<T>(x)` is `static_cast<T&&>(x)`; with `T = U&` that collapses to `U&` (stays lvalue), with `T = U` it is `U&&`.

> [!REMEMBER]
> - `std::move` is a cast; the move constructor does the stealing, in O(1).
> - Moved-from objects are valid but unspecified: assign or destroy only.
> - Mark moves `noexcept`; never `return std::move(local)`.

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

> [!TLDR]
> A template is a compile-time recipe: each distinct set of template arguments makes the compiler **instantiate** separate, fully optimisable code. That gives zero-overhead generic code (the STL) at the cost of code bloat, slow builds and header-only definitions. Templates are **static** polymorphism; virtual functions are **dynamic** polymorphism.

> [!DEF] Template
> A C++ blueprint for a function or class written with placeholder types or values (template parameters); the compiler generates a real function or class from it for each set of arguments actually used.
> *Example:* `template <typename T> T maxOf(T a, T b);`

> [!DEF] Template instantiation
> The compiler's act of generating concrete code from a template for one specific set of template arguments; `maxOf<int>` and `maxOf<double>` are two separate instantiations.

> [!DEF] Template argument deduction
> The compiler working out a template's type parameters from the types of the arguments in a call, so you can write `maxOf(3, 7)` instead of `maxOf<int>(3, 7)`. It does not apply implicit conversions.

> [!DEF] Static polymorphism
> Choosing which code runs for a given type at compile time, through templates or overloading, rather than at run time through virtual functions; calls are direct and can be inlined.

## The problem

You write `maxInt(int, int)`, then need `maxDouble`, then `maxString`. The logic is identical; only the type changes. Copy-pasting is error-prone. Templates let you write the logic once and have the compiler generate a version per type.

## Intuition

> [!ANALOGY]
> A template is a cookie cutter. The cutter (template) is not a cookie; pressing it into dough of a given type (instantiation) produces an actual cookie (a real function or class). The STL is built entirely from such cutters: `vector<int>`, `vector<string>`, `map<string, int>`.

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

```diagram
{"type":"flow","title":"One template, three instantiations","gap":[180,96],"nodes":[
 {"id":"t","label":"template <class T> T maxOf(T, T)","sub":"a recipe: no machine code yet","col":1,"row":0,"hl":true},
 {"id":"i","label":"maxOf<int>","sub":"cmp eax, edx","kind":"tensor","col":0,"row":1},
 {"id":"d","label":"maxOf<double>","sub":"maxsd xmm0, xmm1","kind":"tensor","col":1,"row":1},
 {"id":"s","label":"maxOf<std::string>","sub":"calls operator<","kind":"tensor","col":2,"row":1}],
 "edges":[{"from":"t","to":"i","label":"maxOf(3, 7)"},{"from":"t","to":"d","label":"maxOf(2.5, 1.5)"},{"from":"t","to":"s","label":"maxOf(a, b)"}],
 "caption":"Each use with a new type stamps out a separate function, type-checked and optimised for that type."}
```

- **Zero runtime overhead**: calls are direct and can be inlined, unlike virtual functions.
- **Code bloat**: many instantiations increase binary size and compile time.
- **Definitions in headers**: the compiler needs the full template body wherever it is used.

## Specialization

> [!DEF] Template specialization
> A separate, hand-written version of a template for particular template arguments, used instead of the general template when those arguments match. Full specialization fixes all arguments; partial specialization (class templates only) fixes a pattern such as "any pointer type".

You can provide a custom version for a specific type:

```cpp
template <typename T>
std::string describe(const T&) { return "something"; }

template <>
std::string describe<bool>(const bool& b) { return b ? "yes" : "no"; }   // full specialization
```

Class templates also support **partial specialization**, for example a different implementation of `Box<T*>` for all pointer types. `std::vector<bool>` is a famous (and controversial) specialization that packs bits.

## Variadic templates and fold expressions (C++17)

> [!DEF] Variadic template
> A template that accepts any number of template arguments through a parameter pack (`typename... Ts`), letting one definition handle calls with zero, one or many arguments of different types.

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

> [!DEF] Concept (C++20)
> A named compile-time requirement on template arguments, such as `std::integral`; a template constrained by a concept can only be used with types that satisfy it, and violations give short, readable errors.

Before C++20, SFINAE ("substitution failure is not an error") with `std::enable_if` removed overloads that do not fit. C++20 **concepts** express requirements directly: `template <std::integral T> T gcdOf(T a, T b);`. For interviews, knowing the names and purpose is usually enough.

## Pitfalls

> [!PITFALL]
> Defining a template in a `.cpp` and using it elsewhere: linker error, because no instantiation was generated.

- Inside templates, dependent type names need `typename`: `typename std::vector<T>::iterator it;`.
- Expecting implicit conversions during deduction: `maxOf(1, 2.5)` fails to deduce.

> [!DEEP] CRTP, SFINAE, two-phase lookup and controlling bloat
> - **CRTP** (curiously recurring template pattern): `template <class D> struct Shape { double area() const { return static_cast<const D*>(this)->areaImpl(); } }; struct Sq : Shape<Sq> { double areaImpl() const; };`. The base calls into the derived class with no vtable: static polymorphism, fully inlinable. Used for mixins (`enable_shared_from_this<T>` is CRTP), counters, and expression templates (Eigen).
> - **SFINAE**: when substituting template arguments into a declaration produces an invalid type, that overload is silently dropped instead of erroring. `template <class T, class = std::enable_if_t<std::is_integral_v<T>>> T gcdOf(T, T);` exists only for integers. Concepts (`requires std::integral<T>`) replace this with readable errors.
> - **Two-phase lookup**: names that do not depend on `T` are looked up at template definition; dependent names at instantiation. This is why calling a base-class member from a class template that derives from `Base<T>` needs `this->f()`: the compiler will not look into a dependent base during phase one.
> - **Bloat control**: `extern template class Foo<int>;` in a header plus one explicit instantiation `template class Foo<int>;` in a `.cpp` stops every TU from instantiating `Foo<int>`. Linkers also fold identical instantiations (ICF), e.g. `vector<int*>` and `vector<long*>` code may be merged.
> - **Type erasure** is the bridge back to runtime polymorphism: `std::function`, `std::any` and `shared_ptr`'s deleter hide a template behind a small virtual-like interface.

> [!REMEMBER]
> - Templates are instantiated per type at compile time: fast code, bigger binaries, definitions in headers.
> - Deduction does not convert: `maxOf(1, 2.5)` fails.
> - Templates = static polymorphism; virtual = runtime polymorphism; CRTP gets the former with an inheritance shape.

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

> [!TLDR]
> Know each container's **structure**, because the complexity follows from it: `vector` = contiguous array with geometric growth (amortised O(1) `push_back`), `set`/`map` = red-black tree (O(log n), sorted), `unordered_map` = buckets of chains (O(1) average, O(n) worst), `priority_queue` = binary heap (O(log n) push/pop, max on top by default).

> [!DEF] Container
> A standard-library class that owns and manages a collection of elements of one type, such as `vector`, `map` or `unordered_set`. Each is built on a specific data structure, which fixes the cost of its operations.

> [!DEF] Capacity
> The number of elements a `vector` (or `string`) has room for in its current heap buffer, as opposed to its size, the number actually stored. When size reaches capacity, the next insertion reallocates.
> *Example:* after `v.reserve(100)`, `v.size()` is 0 and `v.capacity()` is at least 100.

> [!DEF] Container adaptor
> A standard-library class that wraps another container and exposes only a restricted interface: `stack` (LIFO), `queue` (FIFO) and `priority_queue` (heap). It has no iterators.

> [!DEF] Ordered associative container
> A container that keeps its elements sorted by key in a balanced binary search tree, giving O(log n) insert, erase and find plus ordered queries: `set`, `map`, `multiset`, `multimap`.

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

```diagram
{"type":"matrix","title":"Cost of common operations","rows":["vector","deque","list","set / map","unordered_map","priority_queue"],"cols":["[i]","push back","insert mid","find","min / max"],
 "values":[["1","1 am.","n","n","n"],["1","1","n","n","n"],["n","1","1 *","n","n"],["—","log n","log n","log n","1"],["—","1 avg","1 avg","1 avg","n"],["—","log n","—","—","1 (max)"]],
 "hl":[[0,1],[3,3],[4,3],[5,4]],
 "caption":"am. = amortised; * = at a known iterator. Highlighted: the reason you pick each container."}
```

## vector: growth and amortized O(1)

A vector holds a pointer to a heap array, a **size** (elements used) and a **capacity** (slots allocated). When `push_back` finds `size == capacity`, it allocates a bigger array, moves (or copies) all elements, and frees the old one.

Capacity grows geometrically: factor 2 in GCC's libstdc++ and Clang's libc++, 1.5 in MSVC. That is what makes `push_back` **amortized O(1)**: with doubling, building n elements costs at most about n + n/2 + n/4 + ... < 2n element transfers in total.

```diagram
{"type":"array","title":"push_back 1..8 with doubling capacity","rows":[{"label":"buffer","cells":[1]}],
 "steps":[
  {"rows":[{"label":"buffer","cells":[1],"hl":[0]}],"note":"push 1: capacity 0 → 1. Allocate, write. Moves so far: 0."},
  {"rows":[{"label":"buffer","cells":[1,2],"ok":[0],"hl":[1]}],"note":"push 2: full! Allocate capacity 2, move 1 element, free old. Moves: 1."},
  {"rows":[{"label":"buffer","cells":[1,2,3,"·"],"ok":[0,1],"hl":[2],"dim":[3]}],"note":"push 3: full again. Capacity 2 → 4, move 2. Moves: 1 + 2 = 3."},
  {"rows":[{"label":"buffer","cells":[1,2,3,4],"hl":[3]}],"note":"push 4: spare slot, just write. No moves."},
  {"rows":[{"label":"buffer","cells":[1,2,3,4,5,"·","·","·"],"ok":[0,1,2,3],"hl":[4],"dim":[5,6,7]}],"note":"push 5: capacity 4 → 8, move 4. Moves: 3 + 4 = 7."},
  {"rows":[{"label":"buffer","cells":[1,2,3,4,5,6,7,8],"hl":[5,6,7]}],"note":"push 6, 7, 8: free writes. 8 pushes cost 8 writes + 7 moves = 15 < 2n + n."}]}
```

```diagram
{"type":"bars","title":"Work done by each push_back (writes + moves)","width":220,"items":[
 {"label":"push 1","value":1},{"label":"push 2","value":2,"hl":true},{"label":"push 3","value":3,"hl":true},{"label":"push 4","value":1},
 {"label":"push 5","value":5,"hl":true},{"label":"push 6","value":1},{"label":"push 7","value":1},{"label":"push 8","value":1},{"label":"push 9","value":9,"hl":true}],
 "caption":"Spikes at powers of two, but they get rarer as fast as they get bigger: 24 units for 9 pushes, under 3 per push on average."}
```

> [!MATH] Why doubling gives amortised O(1)
> After n pushes, the reallocations moved \( 1 + 2 + 4 + \dots + 2^{k} \) elements where \( 2^k < n \). That geometric sum is \( 2^{k+1} - 1 < 2n \). Adding the n writes, total work is under \( 3n \), so the average per push is \( O(1) \). Any constant factor \( g > 1 \) works (total moves \( \le n/(g-1) \)); growing by a fixed amount (+10) instead gives \( O(n^2) \) total.

```cpp
std::vector<int> v;
v.reserve(1000000);          // one allocation up front: no reallocations
for (int i = 0; i < 1000000; ++i) v.push_back(i);
```

> [!PITFALL]
> `reserve(n)` sets capacity; `resize(n)` changes size (creating elements). `clear()` sets size to 0 but keeps capacity. Reallocation invalidates all pointers, references and iterators into the vector.

## deque, list, array

- `deque`: a map of fixed-size blocks. O(1) push and pop at both ends, O(1) indexing with a slightly higher constant than vector, not contiguous. Default container behind `stack` and `queue`.
- `list`: each node is a separate allocation with prev and next pointers. O(1) insert and erase at a known iterator, and `splice` moves nodes between lists in O(1). Poor cache locality; mostly used for LRU caches.
- `array<T, N>`: fixed-size, lives inline (on the stack for locals), knows its size, no heap allocation.

## set and map: red-black trees

Self-balancing binary search trees keep height O(log n), so insert, erase and find are O(log n), and iteration is in **sorted order**. They support ordered queries: `s.lower_bound(x)` (first element >= x), `s.upper_bound(x)` (first > x), `*s.begin()` (min), `*s.rbegin()` (max).

Always use the **member** `s.lower_bound(x)`. The free function `std::lower_bound(s.begin(), s.end(), x)` works on tree iterators but is O(n), because tree iterators are not random-access.

> [!PITFALL]
> `std::lower_bound(s.begin(), s.end(), x)` on a `set` compiles and gives the right answer, but takes O(n) iterator steps. It is a classic hidden TLE.

## multiset: erase carefully

```cpp
std::multiset<int> ms = {5, 5, 5, 7};
ms.erase(ms.find(5));   // removes ONE 5   -> {5, 5, 7}
ms.erase(5);            // removes ALL 5s  -> {7}
```

Used for sliding-window medians and "maintain a sorted bag with duplicates".

## unordered_map: hashing, rehash and worst case

A hash table is an array of **buckets**. A key's hash picks a bucket; colliding keys share a bucket (libstdc++ chains them in a linked list). Average O(1) for insert, find and erase.

```diagram
{"type":"array","title":"Buckets: bucket = hash(key) % bucket_count","rows":[{"label":"4 buckets","cells":["8","1 → 5","2","·"],"dim":[3]}],
 "note":"Keys 8, 1, 5, 2 with 4 buckets. 1 and 5 collide (both % 4 = 1) and share a chain.",
 "steps":[
  {"note":"Keys 8, 1, 5, 2 with 4 buckets. 1 and 5 collide (both % 4 = 1) and share a chain. Load factor = 4 / 4 = 1.0."},
  {"rows":[{"label":"4 buckets","cells":["8","1 → 5","2","7"],"hl":[3]}],"note":"insert(7): 7 % 4 = 3. Size 5 > 4 × max_load_factor (1.0), so a rehash is triggered."},
  {"rows":[{"label":"4 buckets","cells":["8","1 → 5","2","7"],"dim":[0,1,2,3]},{"label":"8 buckets","cells":["8","1","2","·","·","5","·","7"],"ok":[1,5],"dim":[3,4,6]}],"note":"Rehash: allocate 8 buckets and re-insert every node by hash % 8. O(n) once; the 1/5 chain splits."},
  {"rows":[{"label":"8 buckets","cells":["8","1","2","·","·","5","·","7"],"dim":[3,4,6]}],"note":"Nodes were relinked, not copied, so references to elements survive; iterators (bucket positions) do not."}]}
```

> [!DEF] Rehash
> Growing a hash table's bucket array (roughly doubling it) and re-inserting every element into its new bucket, triggered when the load factor (elements per bucket) passes a limit. It costs O(n) once, keeping inserts amortized O(1).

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

> [!DEEP] What the complexity table hides: constants, caches and allocators
> - **Cache locality dominates**: a `vector` scan streams through memory the prefetcher predicts; `list`, `set`, `map` and `unordered_map` chase pointers to separately allocated nodes, each a potential cache miss (~100 ns). For n up to a few thousand, a sorted `vector` plus `lower_bound` often beats `set`, and linear search can beat `unordered_map`.
> - **Why 1.5 vs 2?** With factor 2, the sum of all previously freed blocks (1 + 2 + ... + 2^k = 2^(k+1) - 1) is always smaller than the next request, so an allocator can never reuse them for the vector's next growth. Any factor below the golden ratio (≈ 1.618) allows reuse; that is the argument behind MSVC's and Facebook folly's 1.5.
> - **unordered_map memory**: libstdc++ allocates one node per element (key, value, next pointer, often a cached hash) plus the bucket array: roughly 40+ bytes overhead per entry. Open-addressing tables (Abseil `flat_hash_map`, Boost `unordered_flat_map`) store elements inline with SIMD-probed metadata and are typically 2–3× faster. The standard's API (stable references, bucket interface) effectively forces chaining.
> - **`std::hash<int>` is the identity** in libstdc++, and buckets are a prime count, which is why crafted inputs that are multiples of the bucket count can collapse everything into one chain.
> - **`deque` blocks**: libstdc++ uses 512-byte blocks, so `deque<long long>` holds 64 per block; `deque<BigStruct>` with sizeof > 512 holds one element per block, degrading to a list-like structure.
> - **Node handles (C++17)**: `m.extract(k)` removes a node without freeing it, and `m2.insert(std::move(nh))` relinks it: you can change a key without reallocation.

> [!REMEMBER]
> - Structure → complexity: array, tree, hash buckets, heap.
> - `push_back` is amortised O(1) because capacity grows geometrically; `reserve` when you know n.
> - `unordered_map` is O(1) average, O(n) worst, and rehash invalidates iterators but not references.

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

> [!TLDR]
> An iterator is a position inside a container's memory. If the container **moves its elements** (vector reallocation, unordered rehash) or erases them, old iterators dangle and using them is UB. Node-based containers (`list`, `set`, `map`) keep everything else valid. Erase while iterating with `it = c.erase(it)`; for vectors prefer erase-remove.

> [!DEF] Iterator
> An object that marks a position inside a container and can be moved to the next element and dereferenced (`*it`) to reach the element there; it generalises a pointer so algorithms work on any container.
> *Example:* `v.begin()` points at the first element of `v`.

> [!DEF] Iterator invalidation
> The event, caused by some container operations, after which an existing iterator, pointer or reference into the container no longer refers to a valid element; using it is undefined behaviour.
> *Example:* a `vector` reallocating on `push_back` invalidates every iterator into it.

> [!DEF] Node-based container
> A container that stores each element in its own separately allocated node linked by pointers (`list`, `set`, `map`, unordered containers), so inserting or erasing other elements never moves an existing element in memory.

## The problem

Iterators are the glue between containers and algorithms. But an iterator is only a position inside a container's memory. When the container reorganizes its memory, old iterators can silently point to garbage. Using them is undefined behaviour, and these bugs often pass small tests and fail large ones.

## Intuition

> [!ANALOGY]
> An iterator is a bookmark. In a bound book (`list`, `map`), adding pages elsewhere does not move your page. In a stack of loose sheets that gets recopied into a bigger binder when full (`vector`), your bookmark still points into the old binder, which has been thrown away.

## Iterator basics

```cpp
std::vector<int> v = {3, 1, 4};
for (auto it = v.begin(); it != v.end(); ++it) std::cout << *it;
```

- Ranges are **half-open**: `[begin, end)`. `end()` is one past the last element and must never be dereferenced.
- `rbegin()`/`rend()` iterate backwards; `cbegin()`/`cend()` give const iterators.
- `it - v.begin()` gives the index (random-access iterators only). `std::distance` and `std::next` work for any iterator.

## Iterator categories

> [!DEF] Random-access iterator
> An iterator that can jump any number of positions in O(1) (`it + n`, `it[n]`, `it2 - it1`), not just step by one; `vector`, `deque`, `array` and `string` provide them, and `std::sort` requires them.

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

> [!KEY]
> The node-based containers (`list`, `set`, `map`) are the stable ones: elements never move in memory.

## Worked example 1: reference into a vector

```cpp
std::vector<int> v = {1, 2, 3};
int& first = v[0];
v.push_back(4);          // may reallocate (capacity was 3)
std::cout << first;      // UB: first refers to freed memory
```

```diagram
{"type":"array","title":"int& first = v[0]; v.push_back(4);","rows":[{"label":"old buffer","cells":[1,2,3]}],
 "pointers":[{"row":0,"at":0,"label":"first"}],
 "steps":[
  {"rows":[{"label":"old buffer","cells":[1,2,3],"hl":[0]}],"pointers":[{"row":0,"at":0,"label":"first"}],"note":"size 3, capacity 3. first refers to element 0 of the current buffer."},
  {"rows":[{"label":"old buffer","cells":[1,2,3],"hl":[0]},{"label":"new buffer","cells":[1,2,3,4,"·","·"],"ok":[0,1,2],"hl":[3],"dim":[4,5]}],"pointers":[{"row":0,"at":0,"label":"first"}],"note":"push_back finds size == capacity: allocate capacity 6, move 1, 2, 3 over, construct 4."},
  {"rows":[{"label":"old buffer","cells":["freed","freed","freed"],"bad":[0,1,2]},{"label":"new buffer","cells":[1,2,3,4,"·","·"],"dim":[4,5]}],"pointers":[{"row":0,"at":0,"label":"first (dangling)"}],"note":"The old buffer is freed. first still refers to it: reading it is use-after-free (UB). v.begin() from before is dead too."}]}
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

> [!DEF] Erase-remove idiom
> The standard O(n) way to delete all matching elements from a vector: `std::remove_if` compacts the elements to keep at the front and returns the new logical end, then `erase` removes the leftover tail in one call.

For vectors, the loop above is O(n^2) in the worst case because each erase shifts the tail. The **erase-remove idiom** is O(n):

```cpp
v.erase(std::remove_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; }), v.end());
// C++20: std::erase_if(v, pred);
```

`remove_if` does not erase anything; it moves the kept elements to the front and returns the new logical end. `erase` then chops off the tail.

```diagram
{"type":"array","title":"remove_if(v, isEven) then erase","rows":[{"label":"v","cells":[1,2,3,4,5,6]}],
 "pointers":[{"at":0,"label":"W, R"}],
 "steps":[
  {"rows":[{"label":"v","cells":[1,2,3,4,5,6],"ok":[0]}],"pointers":[{"at":0,"label":"W, R"}],"note":"R reads 1 (odd, keep): write it at W, advance both."},
  {"rows":[{"label":"v","cells":[1,2,3,4,5,6],"ok":[0],"dim":[1]}],"pointers":[{"at":1,"label":"W"},{"at":1,"label":"R"}],"note":"R reads 2 (even): skip it. Only R advances."},
  {"rows":[{"label":"v","cells":[1,3,3,4,5,6],"ok":[0,1]}],"pointers":[{"at":1,"label":"W"},{"at":2,"label":"R"}],"note":"R reads 3 (keep): move it into W's slot (index 1), then W advances to 2."},
  {"rows":[{"label":"v","cells":[1,3,5,4,5,6],"ok":[0,1,2]}],"pointers":[{"at":3,"label":"W"},{"at":5,"label":"R"}],"note":"4 skipped, 5 moved to W = 2, 6 skipped. remove_if returns W = begin() + 3."},
  {"rows":[{"label":"v","cells":[1,3,5],"ok":[0,1,2]}],"pointers":[],"note":"erase(W, end()) chops the leftover tail. One pass, O(n) moves in total."}]}
```

## Worked example 3: range-for and modification

> [!DEF] Range-based for loop
> The `for (auto x : container)` loop form, which the compiler rewrites into an iterator loop from `begin()` to an `end()` captured once at the start.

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

> [!PITFALL]
> Range-for over a vector while pushing into it, or keeping an `unordered_map` iterator across inserts, passes small tests (no reallocation or rehash yet) and fails on large ones. Invalidation bugs are size-dependent by nature.

> [!DEEP] Why the rules are what they are, and how to catch violations
> - Each rule is derived from the data structure: vector/string store elements contiguously, so growth moves everything and insert/erase shifts the tail. deque keeps a "map" of block pointers; growing at an end may reallocate the map (iterators hold a map pointer, so they die) but the blocks stay put (so references live). Unordered containers relink the same nodes into a new bucket array, so element addresses are stable while bucket-position iterators are not.
> - `std::vector::insert(pos, ...)` returns the iterator to the inserted element; `erase` returns the next one. Use the return values instead of the old iterators.
> - Moved containers: after `v2 = std::move(v1)`, iterators into `v1` now refer into `v2` (the buffer was transferred), except for `std::string` where SSO may break this. `swap` similarly keeps iterators valid but they now belong to the other container.
> - **Debug modes**: `-D_GLIBCXX_DEBUG` (libstdc++), `_ITERATOR_DEBUG_LEVEL=2` (MSVC debug builds) and libc++'s hardened mode track iterator validity and abort with a clear message on use of an invalidated iterator. ASan catches the use-after-free once memory is actually freed.
> - C++20 ranges add **borrowed ranges**: `std::ranges::find(getVector(), x)` returns `std::ranges::dangling` instead of an iterator into a dead temporary, turning a runtime bug into a compile error.

> [!REMEMBER]
> - Vector: reallocation kills everything; otherwise insert/erase kill at-or-after.
> - Node containers: only erased elements die. Unordered rehash: iterators die, references live.
> - Erase in loops with `it = c.erase(it)`; for vectors use erase-remove (O(n)).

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

> [!TLDR]
> `<algorithm>` and `<numeric>` give tested building blocks: `sort` (introsort, O(n log n), not stable), the binary search family (`lower_bound` = first ≥ x, `upper_bound` = first > x), `sort + unique + erase` for dedup, `next_permutation`, `accumulate` (mind `0LL`). Know exactly what each returns and its preconditions.

> [!DEF] STL algorithm
> A generic function template in `<algorithm>` or `<numeric>` that works on any range given as a pair of iterators `[first, last)`, such as `sort`, `lower_bound` or `accumulate`; it never adds or removes container elements itself.

> [!DEF] Comparator
> A function or lambda `comp(a, b)` that returns true when a must come strictly before b; algorithms and ordered containers use it in place of `<` to define a custom order.
> *Example:* `std::greater<int>()` sorts in descending order.

> [!DEF] Lexicographic order
> Dictionary order for sequences: compare element by element from the start, and the first difference decides; if one sequence runs out first, the shorter one comes first.
> *Example:* (1, 3) < (1, 5) < (2, 0), and "app" < "apple".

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
> [!DEF] Strict weak ordering
> The rules a "less than" comparator must obey for sorting and ordered containers to work: nothing is less than itself, the relation is transitive, and items that are "not less than each other" behave as consistently equivalent. `<` qualifies; `<=` does not.

- The comparator must be a **strict weak ordering**: use `<`, never `<=`. `comp(a, a)` must be false. Violations are undefined behaviour and can crash `sort`.

> [!PITFALL]
> `[](int a, int b) { return a <= b; }` looks harmless but makes `comp(a, a)` true. libstdc++'s unguarded insertion sort then walks past the start of the array on inputs with many equal elements: a crash that appears only on large tests.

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

```diagram
{"type":"array","title":"lower_bound and upper_bound for x = 3","rows":[{"label":"a","cells":[1,3,3,3,7],"hl":[1,2,3]}],
 "pointers":[{"at":1,"label":"lower_bound"},{"at":4,"label":"upper_bound"}],
 "window":{"row":0,"from":1,"to":3,"label":"count = 4 - 1 = 3"},
 "caption":"lower_bound = first element ≥ 3 (index 1); upper_bound = first element > 3 (index 4). Their difference is the count of 3s; [lb, ub) is the equal_range."}
```

> [!KEY]
> Every "first index where a condition becomes true" question on sorted data is a `lower_bound` or `upper_bound` call. "Largest ≤ x" is `prev(upper_bound(x))`; "smallest ≥ x" is `lower_bound(x)`.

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

```diagram
{"type":"array","title":"Dedup: sort, unique, erase","rows":[{"label":"v","cells":[3,1,3,2,1]}],
 "steps":[
  {"rows":[{"label":"v","cells":[3,1,3,2,1]}],"note":"Unsorted: the duplicate 3s and 1s are not adjacent, so unique alone would miss them."},
  {"rows":[{"label":"v","cells":[1,1,2,3,3]}],"note":"After sort: equal values are now neighbours."},
  {"rows":[{"label":"v","cells":[1,2,3,3,3],"ok":[0,1,2],"dim":[3,4]}],"pointers":[{"at":3,"label":"returned end"}],"note":"unique compacts first-of-each-run to the front and returns the new logical end. The tail holds leftovers (unspecified values)."},
  {"rows":[{"label":"v","cells":[1,2,3],"ok":[0,1,2]}],"note":"erase(newEnd, end()) shrinks the size. O(n log n) overall, dominated by the sort."}]}
```

> [!DEF] Coordinate compression
> Replacing each value in a data set by its rank among the distinct sorted values, so huge or sparse values (like 1e9) map to small indices 0..k-1 that can index an array.
> *Example:* [100, 5, 100, 42] becomes [2, 0, 2, 1].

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

> [!PITFALL]
> Use `memset` only on plain arrays of trivial types. Never on a `std::vector` object or a class; for vectors use `std::fill`, `assign`, or construct with a value: `vector<int> d(n, INT_MAX)`.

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

> [!DEEP] Inside the algorithms
> - **Introsort** (Musser, 1997): quicksort with median-of-three pivots; if recursion depth exceeds about 2·log2(n) it switches that subrange to heapsort (guaranteeing O(n log n)); subranges under 16 elements are left for one final insertion-sort pass, which is fast on nearly sorted data. C++11 made the O(n log n) worst case mandatory.
> - **`stable_sort`** is merge sort; it tries to allocate an n/2 buffer and falls back to an in-place O(n log² n) merge if allocation fails. `list::sort` is a stable merge sort on nodes.
> - **`nth_element`** is introselect: quickselect with a fallback, O(n) average. Afterwards everything before the k-th position is ≤ it and everything after is ≥ it, but neither side is sorted.
> - **`lower_bound` needs only partitioning**, not full sorting: the range must be partitioned by `elem < x`. That is why "binary search on the answer" works with any monotone predicate via `std::partition_point`.
> - **C++20 ranges**: `std::ranges::sort(v)`, projections (`std::ranges::sort(people, {}, &Person::age)`), and lazy views (`v | std::views::filter(f) | std::views::transform(g)`) remove the `begin(), end()` boilerplate and many iterator-mismatch bugs.
> - **Parallel algorithms** (C++17): `std::sort(std::execution::par, ...)`; with GCC these need TBB linked.

> [!REMEMBER]
> - `sort` is O(n log n) worst case and unstable; comparators must be strict (`<`).
> - `lower_bound` = first ≥ x, `upper_bound` = first > x; check against `end()`.
> - Dedup = sort + unique + erase; sum with `0LL`; `memset` only for 0, -1, 0x3f.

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

> [!TLDR]
> `std::string` is a `vector<char>` with conveniences: `+=` is amortised O(1) per char, but `s = s + c`, `substr` and front inserts copy. Short strings live inline (SSO). `string_view` is a non-owning (pointer, length) window: O(1) slicing, but it dangles if the owner dies. Compare `find` results with `npos`, and cast to `unsigned char` before `<cctype>` calls.

> [!DEF] std::string
> The standard C++ class for an owned, mutable, resizable sequence of characters (bytes), stored contiguously like a `vector<char>` with a terminating '\0' and string helpers such as `find`, `substr` and `+=`.

> [!DEF] Small string optimization (SSO)
> A `std::string` implementation technique that stores short strings (up to 15 chars in libstdc++, 22 in libc++) directly inside the string object instead of in a heap buffer, so creating or copying them needs no allocation.

> [!DEF] std::string_view
> A C++17 non-owning view of a run of characters, just a pointer and a length; copying or slicing it is O(1), but it becomes dangling if the characters it looks at are destroyed or moved.

## The problem

String problems are a large share of DSA questions, and C++ strings have hidden costs: `substr` allocates, `s = s + c` is quadratic in a loop, and `string_view` can dangle. Knowing what each operation costs keeps your O(n) solution actually O(n).

## Intuition

> [!ANALOGY]
> A `std::string` is a `vector<char>` with string conveniences. Most performance intuition from vectors carries over: appending at the end is cheap, inserting at the front is expensive, and copying is proportional to length.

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

```diagram
{"type":"flow","title":"Three ways to hold characters","gap":[175,96],"nodes":[
 {"id":"a","label":"string a = \"hi\"","sub":"chars inline (SSO), no heap","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"string b = 40 chars","sub":"ptr | size | capacity","kind":"tensor","col":0,"row":1},
 {"id":"h","label":"heap buffer","sub":"40 chars + '\\0'","kind":"store","col":1,"row":1},
 {"id":"v","label":"string_view v = b","sub":"ptr | length (non-owning)","kind":"tensor","col":2,"row":0.5,"hl":true}],
 "edges":[{"from":"b","to":"h","label":"owns"},{"from":"v","to":"h","label":"borrows","style":"dashed","hl":true}],
 "caption":"string owns its characters; string_view only borrows them. If b is destroyed or reallocates, v dangles."}
```

## Worked example: accidental O(n^2)

```cpp
std::string out;
for (char c : input) out = out + c;    // copies out every iteration: O(n^2)
for (char c : input) out += c;         // amortized O(1) per char: O(n)
```

Similarly, checking every substring with `substr` inside two loops is O(n^3), not O(n^2). Compare characters by index, or use `string_view`.

## find and npos

> [!DEF] std::string::npos
> A constant equal to the largest value of `size_t`, returned by `find` and similar string functions to mean "not found", and accepted by `substr` and `erase` to mean "until the end".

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

> [!PITFALL]
> Danger: it does not own data. `std::string_view sv = std::string("temp");` dangles immediately because the temporary string dies at the end of the statement. Also, `string_view` is not guaranteed to be null-terminated, so do not pass `sv.data()` to C functions expecting a C string.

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

> [!DEF] String stream
> A stream object (`std::istringstream`, `std::ostringstream`, `std::stringstream` in `<sstream>`) that reads from or writes to a string in memory with the same `>>`, `<<` and `getline` operations used for `cin` and `cout`.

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

> [!PITFALL]
> Mixing `cin >> x` with `getline` is a classic bug: `>>` leaves the newline in the buffer, so the next `getline` reads an empty line. `std::ws` consumes it.

## Pitfalls

- Using `s.size() - 1` on an empty string: unsigned underflow.
- Comparing `char` with string literal: `c == "a"` compares against a pointer; use `'a'`.
- Building strings with `+` in loops.
- Returning `string_view` to a local string.
- `s.substr(pos)` with `pos > s.size()` throws `std::out_of_range`.

> [!DEEP] SSO internals, the death of copy-on-write, and fast searching
> - **SSO layout**: a libstdc++ `std::string` is 32 bytes: a pointer, a size, and a 16-byte union that holds either the capacity or up to 15 chars + `'\0'`. When short, the pointer points into the object itself, which is why moving a short string copies bytes and why `std::string` cannot be trivially relocated with `memcpy` in libstdc++. libc++ packs 22 chars into 24 bytes by using a flag bit to switch layouts.
> - **Copy-on-write is banned**: pre-C++11 GCC strings shared buffers with a reference count and copied on first write. C++11 forbade it (non-const `operator[]` must not invalidate other references, and COW is hostile to threads), which forced GCC's 2015 ABI break (`_GLIBCXX_USE_CXX11_ABI`).
> - **`find` complexity**: the standard specifies no algorithm; implementations use a naive scan with `memchr` / `memcmp` speedups, worst case O(n·m). For guaranteed linear search, use KMP / Z-function yourself, or C++17 `std::search(s.begin(), s.end(), std::boyer_moore_searcher(p.begin(), p.end()))`.
> - **`std::string` + `char` overloads**: `s + 'a'` is fine, but `"abc" + 1` is pointer arithmetic on a `const char*` (yields `"bc"`). Use `std::string("abc") + ...` or the `"abc"s` literal (`using namespace std::string_literals`).
> - **`string_view` as a parameter type** accepts `std::string`, literals and slices with zero copies; as a return type or member it is a dangling risk. Treat it like a reference.

> [!REMEMBER]
> - Append with `+=`, never `s = s + c` in a loop; `substr` copies, `string_view::substr` does not.
> - `string_view` borrows: never let it outlive the string it looks at.
> - `find` returns `npos` (a huge `size_t`) on failure; cast `char` to `unsigned char` for `<cctype>`.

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

> [!TLDR]
> A lambda compiles to an unnamed class whose captured variables are members and whose body is `operator()`. Capture by reference only if the lambda dies before the captured variables. `auto` drops references and top-level `const` (so `auto x = v[0]` copies); structured bindings unpack pairs, tuples and structs; pairs and tuples compare lexicographically.

> [!DEF] Lambda expression
> An expression that defines an unnamed function object inline, where it is used, in the form `[captures](params) { body }`; the compiler turns it into a unique class whose `operator()` holds the body.
> *Example:* `[](int a, int b) { return a > b; }`

> [!DEF] Closure
> The object produced by evaluating a lambda expression: an instance of the lambda's compiler-generated class that carries copies of, or references to, the variables it captured.

> [!DEF] Lambda capture
> The list in a lambda's square brackets saying which surrounding local variables the lambda may use and whether it stores a copy (`[x]`, `[=]`) or a reference (`[&x]`, `[&]`).

> [!DEF] auto
> A placeholder type that tells the compiler to deduce a variable's type from its initializer, using template deduction rules, so references and top-level `const` are dropped unless written as `auto&` or `const auto&`.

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

```diagram
{"type":"flow","title":"What [threshold](int x) { return x > threshold; } becomes","gap":[200,96],"nodes":[
 {"id":"l","label":"lambda expression","sub":"[threshold](int x) {...}","kind":"tensor","col":0,"row":0},
 {"id":"c","label":"class __lambda_1","sub":"int threshold;  bool operator()(int x) const","col":1,"row":0,"hl":true},
 {"id":"o","label":"isBig","sub":"closure object (4 bytes)","kind":"tensor","col":1,"row":1},
 {"id":"a","label":"count_if","sub":"calls isBig(x), inlined","col":0,"row":1}],
 "edges":[{"from":"l","to":"c","label":"compiler generates"},{"from":"c","to":"o","label":"instantiated"},{"from":"a","to":"o","label":"uses"}],
 "caption":"Captures become data members; the body becomes a const operator(). Each lambda has its own unique type, so algorithms can inline it."}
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

> [!KEY]
> **Copy capture timing**: `[x]` captures the value at creation. Later changes to `x` are not seen.

## The dangling capture bug

> [!DEF] std::function
> A general-purpose wrapper that can hold any callable (function, lambda, functor) with a given signature, such as `std::function<int(int)>`, by hiding its real type; the flexibility costs an indirect call and possibly a heap allocation.

```cpp
std::function<int()> makeCounter() {
    int count = 0;
    return [&count]() { return ++count; };   // count dies when makeCounter returns
}
```

```diagram
{"type":"sequence","title":"auto f = makeCounter(); f();","actors":["caller","makeCounter frame","closure"],"gap":170,"reveal":true,"messages":[
 {"from":"caller","to":"makeCounter frame","label":"call","why":"A stack frame is pushed; the local count = 0 lives in it."},
 {"from":"makeCounter frame","to":"closure","label":"create with &count","why":"The closure stores a reference (an address) into the current frame."},
 {"from":"makeCounter frame","to":"caller","label":"return closure","why":"The frame is popped: count's lifetime ends, but the closure still holds its address."},
 {"from":"caller","to":"closure","label":"f()","hl":true,"why":"++count writes to a dead stack slot that the next call may reuse: undefined behaviour."}]}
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

> [!KEY]
> `auto` deduces the type from the initializer, using template deduction rules: **references and top-level `const` are dropped**.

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

> [!DEF] Structured binding
> A C++17 declaration that unpacks a pair, tuple, array or simple struct into several named variables at once.
> *Example:* `auto [quot, rem] = std::make_pair(3, 2);`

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

> [!DEF] std::tuple
> A fixed-size group of values of possibly different types, accessed by position with `std::get<i>`; `std::pair` is the two-element special case with members `first` and `second`. Both compare lexicographically.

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

> [!DEEP] Closures, std::function and deduction corner cases
> - **Captureless lambdas convert to function pointers**: `int (*fp)(int) = [](int x) { return x * 2; };` works, which is how lambdas are passed to C APIs like `qsort`. Adding `+` (`+[](int x){...}`) forces the conversion.
> - **Every lambda has a distinct type**, even two textually identical ones; that is why storing heterogeneous callbacks needs `std::function` (type erasure). `std::function` typically holds small callables (about 16 bytes of captures in libstdc++) inline and heap-allocates bigger ones, and every call is an indirect call that the optimiser usually cannot inline. C++23 adds `std::move_only_function` for move-only captures.
> - **C++20 template lambdas**: `[]<class T>(std::vector<T>& v) { ... }` names the type; lambdas in unevaluated contexts allow `std::set<int, decltype([](int a, int b){ return a > b; })>`.
> - **Structured bindings are not variables** (they are aliases into a hidden object), so C++17 lambdas could not capture them; C++20 allows it.
> - **`decltype(auto)`** keeps references: `decltype(auto) get() { return (member); }` returns `T&` because of the parentheses. Useful for forwarding wrappers, dangerous elsewhere.
> - **C++23 deducing this** finally gives recursive lambdas a clean form: `auto fib = [](this auto self, int n) -> int { return n < 2 ? n : self(n-1) + self(n-2); };`.

> [!REMEMBER]
> - Lambda = class with captures as members + `operator()`.
> - `[&]` only for lambdas that die before their captures (comparators); `[=]`/init-capture for stored callbacks and threads.
> - `auto` copies unless you write `auto&` / `const auto&`.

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

> [!TLDR]
> Most failed C++ submissions are not wrong algorithms but a handful of language bugs: **overflow**, **`size_t` underflow**, **`map[]` inserting on lookup**, **non-strict comparators**, **stack overflow from deep recursion**, and **accidental copies**. Learn the list once and narrate the fixes while you code.

> [!DEF] Online judge
> An automated system (LeetCode, Codeforces) that compiles your submitted code, runs it on hidden test cases with time and memory limits, and reports a verdict such as Accepted, Wrong Answer (WA), Runtime Error (RE) or Time Limit Exceeded (TLE).

> [!DEF] Unsigned underflow
> Subtracting below zero in an unsigned type, which wraps around to a huge positive value instead of going negative; well-defined in C++ but almost always a bug.
> *Example:* on an empty vector, `v.size() - 1` is about 1.8e19.

## The problem

Most failed C++ submissions are not wrong algorithms. They are a handful of recurring language bugs: overflow, unsigned underflow, accidental map insertions, bad comparators, stack overflow, and accidental copies. Learn this list once and you will catch them in review before the interviewer does.

```diagram
{"type":"mindmap","title":"The six bug families","center":"C++ WA/RE","width":540,"branches":[
 {"label":"Overflow","items":["(lo + hi) / 2","a * b in int","accumulate(..., 0)"],"hl":true},
 {"label":"Unsigned underflow","items":["v.size() - 1 when empty","size_t i >= 0 forever"]},
 {"label":"Hidden inserts","items":["if (m[k]) inserts k","use count / find"]},
 {"label":"Bad comparators","items":["a <= b in sort","set merges distinct items"]},
 {"label":"Stack depth","items":["DFS on 1e6-node path","use explicit stack"]},
 {"label":"Copies","items":["vector by value","string path by value"]}],
 "caption":"Before submitting, scan your code once per branch."}
```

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

> [!PITFALL]
> Also: `for (size_t i = n - 1; i >= 0; --i)` never ends, because an unsigned value is always >= 0. Use `int` for reverse loops.

## Bug 3: unordered_map operator[] inserts

```cpp
std::unordered_map<int, int> m;
if (m[5] > 0) {}              // inserts key 5 with value 0 as a side effect!
if (m.count(5)) {}            // pure lookup
auto it = m.find(5);          // pure lookup with access to the value
if (it != m.end()) use(it->second);
```

Consequences: the map grows unexpectedly, "does key exist" checks become true after the first query, and iterating while using `[]` can rehash and invalidate iterators. `operator[]` also does not compile on a `const` map. C++20 adds `m.contains(k)`.

```diagram
{"type":"compare","title":"Asking \"is key 5 present?\"","cols":[
 {"title":"m[5]","points":["Inserts {5, 0} if absent","Size grows; later checks see the key","Can rehash and invalidate iterators","Won't compile on a const map"],"verdict":"Use only when you want insertion (freq[x]++)"},
 {"title":"m.count(5) / m.find(5)","points":["Pure lookup, no side effects","find gives the value without a second lookup","Works on const maps","C++20: m.contains(5)"],"verdict":"Default for existence checks","hl":true}]}
```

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

> [!DEEP] How judges surface these bugs, and a few expert habits
> - **LeetCode builds C++ with AddressSanitizer** enabled, which is why an out-of-bounds read shows up as `heap-buffer-overflow` or `stack-buffer-overflow` with a stack trace instead of silent garbage. Read the first frame of your code in the trace; it is usually the exact line.
> - **Codeforces/judges with `-O2` and no sanitizers** will instead give WA or a segfault; the same UB may "pass" locally. Run locally with `-fsanitize=address,undefined -D_GLIBCXX_DEBUG` before submitting.
> - **`vector<bool>`** is a bit-packed specialization: `v[i]` returns a proxy, writes are read-modify-write of a word, and `auto& x = v[i]` fails. It saves memory (8×) but costs speed; `vector<char>` is the usual choice for visited arrays unless memory is tight.
> - **Recursion depth budget**: a typical DFS frame is 48–128 bytes, so 1 MB fits roughly 10^4 frames on Windows and 8 MB roughly 10^5 on Linux. Above ~1e5 depth, go iterative.
> - **`INF` choice**: `0x3f3f3f3f` (≈ 1.06e9) is popular because `INF + INF` still fits in `int` and `memset(a, 0x3f, ...)` fills it; `1e18` for `long long` leaves room for one addition (2e18 < 9.2e18).
> - **Fast output**: building one string and printing once beats thousands of `cout <<` calls when output is ~1e6 lines.

> [!REMEMBER]
> - Overflow: `lo + (hi - lo) / 2`, `1LL *`, `0LL`.
> - Unsigned: never `v.size() - 1` without a guard; reverse loops use `int`.
> - Lookups with `count`/`find`; comparators strict; containers by reference; deep recursion → explicit stack.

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

> [!TLDR]
> Short keyword questions with precise answers: `static` member = one per class (no `this`), `static` local = initialised once (thread-safe), `static` at namespace scope = internal linkage. `inline` today means "may be defined in many TUs", not "please inline". A `const` member function cannot change observable state except `mutable` members. Friendship is not inherited, transitive or mutual.

> [!DEF] Virtual function
> A member function declared `virtual` whose call through a base-class pointer or reference runs the override belonging to the object's actual (dynamic) type, chosen at run time.
> *Example:* `Shape* s = new Circle; s->area();` calls `Circle::area`.

> [!DEF] Static member
> A data member or member function declared `static` that belongs to the class itself rather than to any object: one shared copy of the data, and functions with no `this` pointer, callable as `Class::name`.

> [!DEF] inline
> A C++ keyword that today mainly means a function or variable may be defined identically in several translation units without breaking the One Definition Rule; whether calls are actually inlined is the optimiser's decision.

> [!DEF] Const member function
> A member function marked `const` after its parameter list, promising not to change the object's observable state; inside it `this` points to const, and only members marked `mutable` may be modified. Only such functions can be called on const objects.

## The problem

C++ theory rounds love short questions about class keywords: "What is a static member?", "What does a const member function guarantee?", "Is inline a performance hint?". Each keyword has a precise meaning that is often misremembered.

## virtual (recap)

> [!DEF] Virtual table (vtable)
> A per-class table of function pointers, one slot per virtual function, that the compiler builds for each polymorphic class; every object of such a class holds a hidden pointer to it (the vptr), and virtual calls go through the slot.

> [!DEF] Abstract class
> A class with at least one pure virtual function (declared `= 0`), which cannot be instantiated itself and exists to define an interface that derived classes implement.

- `virtual` enables runtime dispatch through the vtable; overriding functions should be marked `override`.
- `= 0` makes a function pure virtual and the class abstract.
- A polymorphic base must have a **virtual destructor**.
- `final` stops further overriding or inheritance.
- Virtual calls inside constructors and destructors do not dispatch to derived overrides.
- **Static member functions cannot be virtual**: there is no object, hence no vptr.

```diagram
{"type":"flow","title":"Shape* s = new Circle; s->area();","gap":[185,92],"nodes":[
 {"id":"p","label":"Shape* s","kind":"tensor","col":0,"row":0},
 {"id":"o","label":"Circle object","sub":"vptr | radius","col":1,"row":0,"hl":true},
 {"id":"vt","label":"Circle's vtable","sub":"[0] area  [1] ~Circle","kind":"store","col":2,"row":0},
 {"id":"f","label":"Circle::area()","sub":"machine code in .text","col":2,"row":1}],
 "edges":[{"from":"p","to":"o","label":"points to"},{"from":"o","to":"vt","label":"vptr"},{"from":"vt","to":"f","label":"slot 0","hl":true}],
 "caption":"A virtual call loads the vptr, indexes the vtable, and calls through the slot. A static function has no object, so there is no vptr to start from."}
```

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

```diagram
{"type":"flow","title":"Order a, b; one nextId_ for the whole class","gap":[185,92],"nodes":[
 {"id":"a","label":"Order a","sub":"id_ = 1","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"Order b","sub":"id_ = 2","kind":"tensor","col":0,"row":1},
 {"id":"s","label":"Order::nextId_ = 3","sub":"static storage (data segment)","kind":"store","col":1,"row":0.5,"hl":true},
 {"id":"f","label":"Order::issued()","sub":"static fn: no this","col":2,"row":0.5}],
 "edges":[{"from":"a","to":"s","label":"shares","style":"dashed"},{"from":"b","to":"s","label":"shares","style":"dashed"},{"from":"f","to":"s","label":"reads"}],
 "caption":"Each object has its own id_; nextId_ exists once, outside every object, so sizeof(Order) does not include it."}
```

A **static member function** has no `this` pointer. It can access static members directly, and can be called as `Order::issued()` without an object.

## The three meanings of static

| Context | Meaning |
|---|---|
| Class member | shared by all instances; no `this` for functions |
| Local variable in a function | initialized once, keeps its value across calls (lifetime of the program) |
| Namespace-scope function or variable | internal linkage: visible only in this translation unit |

Function-local statics are initialized on first use in a thread-safe way since C++11; that powers the Meyers singleton.

## inline

> [!KEY]
> Historically a hint to substitute the function body at the call site. Today compilers make inlining decisions themselves, and `inline` mainly means: **this function (or C++17 variable) may be defined in multiple translation units**; the linker keeps one copy. That is the ODR exemption that lets you define functions in headers.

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

> [!DEF] Friend
> A function or class that a class explicitly names with `friend`, granting it access to the class's private and protected members even though it is not a member.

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

> [!PITFALL]
> Friendship is **not inherited, not transitive, and not mutual**. Typical legitimate uses: stream operators, symmetric binary operators (`a + b` where the left operand is not the class), and tightly coupled helper classes or test fixtures. Overuse breaks encapsulation.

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

> [!DEEP] Devirtualisation, static initialisation order, and empty classes
> - **Devirtualisation**: if the compiler can prove the dynamic type (object created locally, class or function marked `final`, or whole-program knowledge via LTO), it replaces the vtable call with a direct, inlinable call. Marking leaf classes `final` is a cheap way to enable it. GCC also does *speculative* devirtualisation: "if vptr == Circle's vtable, call Circle::area inline, else do the indirect call".
> - **Static initialisation order fiasco**: globals in different TUs are initialised in an unspecified order, so a global that uses another TU's global in its constructor may see it uninitialised. Fix: wrap it in a function returning a function-local static (initialised on first use, thread-safe via a guard variable since C++11), or use C++20 `constinit` to force compile-time initialisation.
> - **Empty classes have `sizeof` 1** so distinct objects have distinct addresses, but an empty *base* can occupy zero bytes: the **empty base optimisation (EBO)**. Stateless allocators, comparators and deleters exploit it so `std::unique_ptr<T>` stays 8 bytes. C++20's `[[no_unique_address]]` gives the same saving for members.
> - **`const` is shallow**: in a `const` member function, `int* p_` becomes `int* const`, not `const int*`, so you can still modify `*p_`. Logical constness is your responsibility; `std::experimental::propagate_const` exists to enforce it.
> - **Static member function pointers** are plain function pointers (`int (*)()`), while non-static member function pointers (`int (Order::*)() const`) need an object and may be twice the size of a normal pointer to handle virtual functions and multiple inheritance.

> [!REMEMBER]
> - `static`: per-class member, once-initialised local, or internal linkage, depending on context.
> - `inline` = ODR permission for headers; inlining itself is the optimiser's call.
> - Mark non-mutating members `const`; use `mutable` only for caches, counters and mutexes.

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

> [!TLDR]
> Unsynchronised shared writes are a **data race**, which is UB. Protect shared state with a `mutex` via RAII locks (`lock_guard`, `unique_lock`, `scoped_lock`), use `std::atomic` for single counters and flags, `condition_variable` + predicate to wait for a condition, and a global lock order (or `scoped_lock`) to prevent deadlock. Always `join` or `detach` a `std::thread`.

> [!DEF] Thread
> An independent sequence of instructions running inside a process; all threads of a process share its memory (globals and heap) but each has its own stack, and they may run at the same time on different cores.

> [!DEF] Data race
> Two threads accessing the same memory location at the same time, at least one of them writing, with no synchronisation (lock or atomic) ordering the accesses. In C++ it is undefined behaviour.

> [!DEF] Mutex
> A mutual-exclusion lock: an object that at most one thread can hold at a time, so code between lock and unlock (the critical section) never runs in two threads at once; other threads trying to lock it wait.

> [!DEF] Deadlock
> A state in which two or more threads each wait forever for a resource another of them holds, so none can proceed.
> *Example:* thread 1 holds lock A and waits for B while thread 2 holds B and waits for A.

## The problem

Modern machines have many cores, and servers handle many requests at once. Threads let you use them, but shared mutable data accessed from several threads without synchronization is a **data race**, which in C++ is undefined behaviour. Interviews for backend roles test that you can write correct, deadlock-free code with the standard tools.

## Intuition

> [!ANALOGY]
> Threads are cooks in one kitchen. A **mutex** is the single key to the spice cabinet: whoever holds it can use the spices; others wait. A **condition variable** is a bell: a cook waiting for an order sleeps until another rings it. An **atomic** is a tally counter you click: one indivisible action, no key needed.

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

```diagram
{"type":"sequence","title":"Lost update: two unsynchronised ++counter","actors":["Thread 1","counter","Thread 2"],"gap":170,"reveal":true,"messages":[
 {"from":"counter","to":"Thread 1","label":"load → 5","why":"Thread 1 reads the current value into a register."},
 {"from":"counter","to":"Thread 2","label":"load → 5","why":"Before Thread 1 writes back, Thread 2 reads the same old value."},
 {"from":"Thread 1","to":"Thread 1","label":"5 + 1","why":"Each thread increments its private register copy."},
 {"from":"Thread 2","to":"Thread 2","label":"5 + 1","why":"Both now hold 6."},
 {"from":"Thread 1","to":"counter","label":"store 6","why":"Thread 1 writes 6."},
 {"from":"Thread 2","to":"counter","label":"store 6","hl":true,"why":"Thread 2 overwrites with 6. Two increments, one effect: an update is lost. A mutex or atomic makes load-add-store indivisible."}]}
```

```diagram
{"type":"timeline","title":"With a mutex, critical sections never overlap","lanes":["Thread 1","Thread 2"],"unit":"time","max":6,"tick":1,"spans":[
 {"lane":"Thread 1","start":0,"end":1,"label":"work"},
 {"lane":"Thread 1","start":1,"end":3,"label":"++counter","hl":true},
 {"lane":"Thread 1","start":3,"end":6,"label":"other work"},
 {"lane":"Thread 2","start":0,"end":1.5,"label":"work"},
 {"lane":"Thread 2","start":1.5,"end":3,"label":"blocked","kind":"idle"},
 {"lane":"Thread 2","start":3,"end":5,"label":"++counter","hl":true},
 {"lane":"Thread 2","start":5,"end":6,"label":"work"}],
 "markers":[{"at":3,"label":"unlock → T2 wakes"}],
 "caption":"Thread 2 tries to lock at t = 1.5 and sleeps until Thread 1's lock_guard releases at t = 3. Correctness is bought with waiting, so keep critical sections short."}
```

## Lock types

| Type | Use |
|---|---|
| `std::lock_guard<M>` | simplest RAII lock for a scope; cannot unlock early |
| `std::unique_lock<M>` | can unlock and relock, defer locking, be moved; **required by condition_variable** |
| `std::scoped_lock<M1, M2...>` (C++17) | locks several mutexes at once with deadlock avoidance |
| `std::shared_lock<std::shared_mutex>` | many readers concurrently, writers exclusive |

> [!PITFALL]
> Never call `mu.lock()` and `mu.unlock()` manually: an exception or early return between them leaves the mutex locked forever.

## std::atomic

> [!DEF] Atomic operation
> An operation on shared memory that other threads can only ever see as fully done or not done, never half-way, so it needs no lock; in C++ it is performed through `std::atomic<T>`.
> *Example:* `hits.fetch_add(1)` increments with no lost updates.

```cpp
std::atomic<int> hits{0};
void handle() { hits.fetch_add(1); }   // or ++hits; indivisible, no mutex
```

Atomics are ideal for single counters and flags. They do **not** make multi-step logic safe: `if (balance >= x) balance -= x;` on an atomic is still a check-then-act race. Use `compare_exchange` loops or a mutex when an invariant spans several operations or variables. Default memory ordering is sequentially consistent (`memory_order_seq_cst`), the safest choice.

## condition_variable: producer-consumer

> [!DEF] Condition variable
> A synchronisation object that lets a thread sleep, releasing a mutex while it waits, until another thread notifies it that some shared condition may now be true.

> [!DEF] Spurious wakeup
> A return from a condition-variable wait that happens without any thread having notified it, or after the condition became false again, which is why every wait must re-check its condition.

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

> [!KEY]
> How `wait(lk, pred)` works: it checks `pred`; if false, it **atomically releases the lock and sleeps**; when woken, it reacquires the lock and checks `pred` again. The loop is essential because of **spurious wakeups** (a thread may wake with nothing changed) and because another thread may have consumed the item first.

## Deadlock

A deadlock needs four conditions at once (Coffman): mutual exclusion, hold-and-wait, no preemption, and circular wait. Breaking any one prevents it. The practical one to break is circular wait.

```diagram
{"type":"graph","title":"transfer(a, b) and transfer(b, a) at the same time","unit":100,"nodes":[
 {"id":"T1","x":0,"y":0},{"id":"mA","label":"a.m","x":2.6,"y":0},
 {"id":"T2","x":2.6,"y":1.6},{"id":"mB","label":"b.m","x":0,"y":1.6}],
 "edges":[{"from":"mA","to":"T1","directed":true,"w":"held by"},{"from":"T1","to":"mB","directed":true,"w":"waits for","hl":true},
 {"from":"mB","to":"T2","directed":true,"w":"held by"},{"from":"T2","to":"mA","directed":true,"w":"waits for","hl":true}],
 "caption":"A cycle in the wait-for graph is a deadlock. Locking in one global order (or std::scoped_lock) makes the cycle impossible."}
```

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

> [!DEEP] The C++ memory model: happens-before and atomic orderings
> - **Why ordering matters**: compilers and CPUs reorder independent loads and stores. A data race is defined as two conflicting accesses not ordered by **happens-before**; mutex unlock→lock and atomic release→acquire are what create happens-before edges between threads.
> - **The orderings**: `memory_order_relaxed` = atomicity only, no ordering (fine for statistics counters). `release` on a store + `acquire` on a load that reads that value = everything written before the release is visible after the acquire (message passing). `acq_rel` for read-modify-write. `seq_cst` (default) = acquire/release plus one global order of all seq_cst operations, which costs a full fence on stores on x86.
>
> ```cpp
> std::string payload; std::atomic<bool> ready{false};
> // producer
> payload = "data";                                   // plain write
> ready.store(true, std::memory_order_release);       // publish
> // consumer
> while (!ready.load(std::memory_order_acquire)) {}   // synchronizes-with the release
> assert(payload == "data");                          // guaranteed visible
> ```
>
> - **x86 vs ARM**: x86 is strongly ordered (TSO), so acquire/release are free there and bugs hide; ARM and POWER reorder far more, so code that "works" on a laptop can fail on a phone or Graviton server.
> - **`compare_exchange_weak` loop** is the building block of lock-free code: `while (!x.compare_exchange_weak(old, f(old))) {}` (on failure `old` is refreshed). Beware the ABA problem in lock-free stacks.
> - **False sharing**: two atomics updated by different threads on the same 64-byte cache line bounce that line between cores. Pad with `alignas(std::hardware_destructive_interference_size)` (C++17) or 64.
> - **Newer tools**: C++20 `std::jthread` joins automatically in its destructor and supports cooperative cancellation via `std::stop_token`; `std::latch`, `std::barrier`, `std::counting_semaphore`, and `atomic::wait/notify` cover common coordination patterns.

> [!REMEMBER]
> - Data race = UB; protect shared mutable state with a mutex or atomics.
> - `condition_variable::wait` always with a predicate, under a `unique_lock`.
> - Deadlock needs a cycle: lock in a fixed global order or use `std::scoped_lock`.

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

> [!TLDR]
> One-line answers to the C++ questions that come up most in SDE-1/SDE-2 interviews: compilation, memory and UB, ownership and moves, STL complexity, class keywords, and concurrency. Say each answer aloud before reading it.

> [!DEF] Object slicing
> What happens when a derived-class object is copied into a variable of its base-class type by value: only the base part is copied, the derived members and behaviour are lost, and virtual calls on the copy run the base versions.
> *Example:* `Base b = derived;` then `b.f()` calls `Base::f`.

## How to use this lesson

Answer each question aloud in one or two sentences, then compare. These are the C++ questions that appear most often in SDE-1 and SDE-2 interviews.

```diagram
{"type":"mindmap","center":"C++ recall","width":540,"branches":[
 {"label":"Language and memory","items":["compile → link","pointer vs reference","stack vs heap","UB examples"]},
 {"label":"Lifetime","items":["RAII","unique / shared / weak","rule of 0, 3, 5","move semantics"],"hl":true},
 {"label":"STL","items":["container complexity","iterator invalidation","sort, lower_bound"]},
 {"label":"Common bugs","items":["int overflow","size_t underflow","dangling refs"]},
 {"label":"Classes, concurrency","items":["virtual dtor, vtable","mutex, atomic","deadlock order"]},
 {"label":"Expert extras","items":["slicing, CRTP","SBO, memory model"]}],
 "caption":"Six areas; ownership and lifetime is the one interviewers probe deepest."}
```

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

## Expert extras (to stand out)

**Object slicing?** Copying a `Derived` into a `Base` by value keeps only the `Base` part and its vptr; polymorphism needs pointers or references.

> [!DEF] Empty base optimisation (EBO)
> A compiler layout rule that lets a base class with no data members take up zero bytes inside a derived object, even though a standalone empty object has size 1.

**Empty base optimisation?** An empty base class occupies zero bytes, which is why `unique_ptr` with a stateless deleter is pointer-sized.

**SSO?** Short strings (≤ 15 chars in libstdc++) live inside the string object, so moving them copies bytes.

**Named rvalue reference?** Inside `f(T&& x)`, `x` is an lvalue; forward it with `std::move` or `std::forward`.

**memory_order_acquire / release?** A release store and an acquire load that reads it create happens-before: writes before the release are visible after the acquire.

**Devirtualisation?** When the dynamic type is provable (`final`, local object, LTO) the compiler turns a virtual call into a direct, inlinable one.

> [!REMEMBER]
> - Answer in one sentence first, then offer the mechanism ("because the vtable...").
> - The three hidden themes: lifetime, copy/move/share, and what the compiler may assume.
> - Name the fix with every bug: `lo + (hi - lo) / 2`, `count`/`find`, strict `<`, `weak_ptr`, `scoped_lock`.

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

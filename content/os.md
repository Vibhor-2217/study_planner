# OS 1: Map of this track
<!-- mins: 6 | tags: os, overview -->

> [!TLDR]
> An operating system shares a few cores, one RAM pool and a handful of devices among hundreds of programs, keeps them from breaking each other, and hides device details behind clean abstractions (process, address space, file, socket). Everything in this track is one of three jobs: **virtualization**, **concurrency**, **persistence**.

> [!DEF] Operating system (OS)
> The layer of software that manages a computer's hardware (CPU time, memory, storage, devices) on behalf of all running programs, sharing it among them, isolating them from each other, and offering simpler abstractions such as files and processes.
> *Example:* Linux, Windows, macOS, Android.

> [!DEF] Kernel
> The privileged core of the operating system: code that runs with full hardware access and is entered only when a program asks for a service, a device signals, or an instruction fails. Libraries, shells and GUIs around it are ordinary programs.

> [!DEF] Virtualization (OS)
> Giving each program the illusion of owning a resource it actually shares: the OS time-slices a few CPU cores so every program seems to have its own CPU, and maps each program's addresses onto shared RAM so each seems to have its own private memory.

## The problem an OS solves

Your laptop has a few CPU cores, one pool of RAM, one disk, one network card. Yet you run a browser, an IDE, a music player and fifty background services at once, and none of them can crash or spy on the others.

Something has to share the hardware fairly, protect programs from each other, and hide the ugly details of each device. That something is the operating system.

## Intuition: the OS as a hotel manager

> [!ANALOGY] The hotel manager
> Think of the hardware as a hotel and programs as guests. The manager (kernel) hands out rooms (memory), schedules the single elevator (CPU), keeps guests out of each other's rooms (protection), and runs the front desk where guests make requests (system calls).

> [!KEY]
> Guests never touch the wiring. They ask the front desk. That one rule explains most of OS design.

```diagram
{"type":"stack","title":"Where the OS sits","layers":[
 {"label":"Your apps: browser, IDE, server","sub":"user mode","tag":"ring 3"},
 {"label":"Libraries: libc, runtime (JVM, Node)","sub":"user mode","tag":"ring 3"},
 {"label":"System call interface","sub":"the front desk","hl":true},
 {"label":"Kernel: scheduler, VM, FS, net, drivers","sub":"kernel mode","tag":"ring 0"},
 {"label":"Hardware: CPU cores, RAM, disk, NIC","sub":"devices"}],
 "side":[{"label":"Untrusted","from":0,"to":1},{"label":"Trusted","from":3,"to":4}],
 "caption":"Programs reach the hardware only through the system call layer; that single choke point is what makes protection possible."}
```

## What an OS actually does

The OS has three jobs:

1. **Virtualization**: make one CPU look like many (processes, scheduling) and limited RAM look like a huge private memory per program (virtual memory).
2. **Concurrency**: let many things run at once without corrupting shared data (locks, semaphores, deadlock handling).
3. **Persistence**: store data that survives power loss (file systems, disks, I/O).

On top of that it provides **protection** (user vs kernel mode, permissions) and **abstraction** (files, sockets, processes instead of raw sectors and registers).

```diagram
{"type":"mindmap","center":"Operating system","branches":[
 {"label":"Virtualize CPU","items":["Processes","Threads","Context switch","Scheduling"]},
 {"label":"Concurrency","items":["Races","Locks, semaphores","Memory model","Deadlock"],"hl":true},
 {"label":"Virtualize memory","items":["Paging, TLB","Page faults, CoW","Replacement","mmap, stack/heap"]},
 {"label":"Persistence","items":["Inodes, links","Disks, SSDs","Page cache, fsync"]},
 {"label":"Communication","items":["IPC, pipes","Signals","select/epoll","io_uring"]},
 {"label":"Around the OS","items":["Boot","VMs","Containers","Linux tools"]}],
 "caption":"Every lesson in this track hangs off one of these six branches."}
```

## How the lessons connect

```text
 Kernel/user mode, syscalls (2)
          |
 Processes (3) -> Threads (4) -> Context switch (5) -> Scheduling (6)
          |
 Concurrency: races (7) -> locks (8) -> atomics & memory model (8b)
              -> classic problems (9) -> deadlock (10)
          |
 Memory: basics (11) -> paging/TLB (12) -> segmentation (13)
         -> virtual memory, mmap (14)
         -> page replacement (15) -> stack/heap (16)
          |
 Persistence: file systems (17) -> disks, I/O & page cache (18)
          |
 Communication: IPC & signals (19) -> I/O models, epoll (20)
          |
 Systems around the OS: boot (21), VMs & containers (22), Linux tools (23)
          |
 Rapid-fire revision (24)
```

Each lesson assumes only the ones above it. If a later lesson feels shaky, the missing piece is almost always "what a process is" or "what virtual memory is".

## What interviews ask most

For SDE-1/SDE-2 at product companies, OS questions cluster heavily. Roughly in order of frequency:

| Topic | Typical question |
|---|---|
| Process vs thread | "What is shared between threads? Why are threads cheaper?" |
| Synchronization | "Mutex vs semaphore? Write producer-consumer." |
| Deadlock | "Four conditions? How do you prevent it in your code?" |
| Virtual memory | "What happens on a page fault? What is a TLB?" |
| Scheduling | "Compare RR and SJF. What is starvation?" |
| Memory layout | "Stack vs heap? What causes stack overflow?" |
| I/O models | "How does Node handle 10k connections on one thread?" |
| Containers | "VM vs container? What are namespaces and cgroups?" |
| Linux | "Zombie process? kill -9 vs kill -15? What is load average?" |

Interviewers rarely want textbook definitions alone. They want the **why** and a **consequence**: "threads share the heap, so a bug in one thread can corrupt another's data".

> [!KEY] Definition + why + consequence
> The answer pattern that wins OS rounds: state the mechanism, say why it exists, then give one concrete consequence or trade-off.

## How to study this track

Read one lesson per sitting. Before checking answers, say them out loud as if to an interviewer. The worked examples (Gantt charts, Banker's algorithm, page replacement, address translation) are the ones asked as numeric problems in online assessments, so practise them with pen and paper once.

> [!TRY]
> Pick the four numeric problems (scheduling Gantt chart, Banker's safety check, LRU page-fault count, virtual-to-physical translation) and do each once on paper before reading lessons 6, 10, 12 and 15.

## Common misconceptions

> [!PITFALL] Three wrong mental models
> - "The OS is a program that runs alongside mine." Mostly the kernel runs only when something enters it: a system call, an interrupt or an exception. It is not a separate always-running loop (kernel threads such as `kworker` exist, but they are scheduled like any task).
> - "The OS is the GUI." The GUI is a user-space program. The kernel is the privileged core.
> - "Memory addresses in my program are real RAM addresses." They are virtual; lesson 12 explains the translation.

> [!DEEP] Mechanism vs policy
> A classic OS design principle (from the Hydra kernel, 1975) is to separate **mechanism** (how to do something: context switch, page table walk) from **policy** (what to do: which task runs next, which page to evict). Linux exposes this split everywhere: scheduling classes (`SCHED_OTHER`, `SCHED_FIFO`, `SCHED_DEADLINE`) and pluggable I/O schedulers swap policy without touching mechanism, and `sched_ext` (merged in Linux 6.12) even lets you load a scheduling policy as an eBPF program. When you see an OS question, ask: is this about the mechanism or the policy? It structures almost every answer.

### Interview angle

> [!INTERVIEW] "What is an operating system?"
> "Software that manages hardware resources and provides abstractions such as processes, virtual memory and files to programs, while isolating them from each other. The kernel is the privileged part that runs in kernel mode." Then offer an example: a `read()` call traps into the kernel, which talks to the disk driver.

> [!REMEMBER]
> - Three jobs: virtualization, concurrency, persistence; protection and abstraction on top.
> - The kernel runs only when entered: syscall, interrupt, or exception.
> - Good answers = mechanism + why + consequence.

### Check yourself
- Name the three big jobs of an OS. :: Virtualization (CPU and memory), concurrency, and persistence; plus protection and abstraction on top.
- When does the kernel actually run code? :: When entered via a system call, a hardware interrupt, or an exception/fault; otherwise user programs run.
- Is the GUI part of the kernel? :: No. The GUI and shell are user-space programs; the kernel is the privileged core.
- Which OS topics appear most often in SDE interviews? :: Process vs thread, synchronization (mutex/semaphore), deadlock, virtual memory/paging, scheduling, stack vs heap, I/O models, containers.

### Flashcards
- Operating system (one line) :: Software that manages hardware and gives programs safe abstractions (processes, virtual memory, files, sockets) while isolating them.
- Kernel :: The privileged core of the OS that runs in kernel mode and handles syscalls, interrupts, scheduling, memory and devices.
- Three pillars of OS design :: Virtualization, concurrency, persistence.
- Abstraction examples an OS provides :: Process (for CPU), address space (for RAM), file (for disk), socket (for network).
- Why programs cannot touch hardware directly :: Protection: only kernel mode can run privileged instructions and access devices, so one buggy program cannot break others.
- Mechanism vs policy :: Mechanism = how (context switch, page walk); policy = what/which (who runs next, which page to evict). OSes keep them separate so policy can change.

# OS 2: Kernel mode, user mode, system calls and interrupts
<!-- mins: 9 | tags: os, kernel, syscalls, interrupts -->

> [!TLDR]
> The CPU runs in two privilege modes: restricted **user mode** and all-powerful **kernel mode**. Programs cross into the kernel only through three doors: **system calls** (deliberate), **interrupts** (devices, the timer) and **exceptions** (faults). The timer interrupt is what lets the OS take the CPU back from any program.

> [!DEF] User mode and kernel mode
> Two privilege levels enforced by the CPU hardware. Code in user mode cannot run privileged instructions (talk to devices, change memory mappings, disable interrupts) and can touch only its own memory; code in kernel mode can do everything.

> [!DEF] System call (syscall)
> A deliberate, controlled request from a user-mode program to the kernel: the program puts a service number and arguments in registers and executes a special instruction that switches the CPU into kernel mode at a fixed, kernel-chosen entry point.
> *Example:* `read(fd, buf, 100)` asks the kernel to copy up to 100 bytes from a file into `buf`.

> [!DEF] Interrupt
> A signal from hardware (a device or a timer) that makes the CPU pause whatever it is running, at any moment, and jump to a kernel handler. It is asynchronous: unrelated to the instruction that happened to be executing.

> [!DEF] Exception (CPU)
> A synchronous jump into the kernel caused by the instruction currently executing, either on purpose (a trap, such as the `syscall` instruction) or by accident (a fault, such as touching an unmapped page or dividing by zero).

## The problem

If any program could disable interrupts, write to the disk controller, or change the page tables, one bug (or one malicious app) could take down the machine or read everyone's passwords.

We need hardware-enforced rules: ordinary code is restricted, and only trusted kernel code can do dangerous things.

## Intuition: the bank counter

> [!ANALOGY] The bank counter
> A bank customer cannot walk into the vault. They fill a form and hand it to the teller behind glass. The teller checks the form and does the operation.
> User programs are customers, the kernel is the teller, and the system call is the form passed through the slot.

```diagram
{"type":"flow","title":"Three doors into the kernel","gap":[175,96],"nodes":[
 {"id":"app","label":"User program","sub":"ring 3","kind":"actor","col":1,"row":0},
 {"id":"sc","label":"System call","sub":"deliberate: syscall","col":0,"row":1,"hl":true},
 {"id":"ex","label":"Exception","sub":"fault: page fault, /0","col":1,"row":1},
 {"id":"irq","label":"Interrupt","sub":"device, timer","col":2,"row":1},
 {"id":"k","label":"Kernel","sub":"ring 0 handler","col":1,"row":2},
 {"id":"hw","label":"Device","kind":"external","col":2,"row":0}],
 "edges":[{"from":"app","to":"sc"},{"from":"app","to":"ex","style":"dashed"},{"from":"hw","to":"irq"},
 {"from":"sc","to":"k","hl":true},{"from":"ex","to":"k"},{"from":"irq","to":"k"}],
 "caption":"Two doors are synchronous (caused by the current instruction); the interrupt door is asynchronous (caused by hardware)."}
```

## Mechanism: two CPU modes

The CPU has a **mode bit** (x86 calls these privilege rings; ring 0 = kernel, ring 3 = user).

- **User mode**: cannot execute privileged instructions (I/O instructions, halting the CPU, changing page table base register, disabling interrupts). Can only touch its own mapped memory.
- **Kernel mode**: full access to hardware and all memory.

If user code tries a privileged instruction, the CPU raises an exception and the kernel typically kills the process.

## System calls

A **system call** is the controlled entry point from user mode into the kernel. Examples: `read`, `write`, `open`, `fork`, `execve`, `mmap`, `socket`.

What happens on Linux x86-64 when you call `read(fd, buf, n)`:

1. Your code calls the libc wrapper `read()`.
2. The wrapper puts the syscall number in register `rax` and arguments in `rdi`, `rsi`, `rdx` (then `r10`, `r8`, `r9`).
3. It executes the `syscall` instruction.
4. The CPU switches to kernel mode, saves the user instruction pointer, and jumps to a fixed kernel entry address (set up at boot).
5. The kernel saves user registers, looks up the handler in the **syscall table** by number, validates arguments (is `buf` really in this process's memory?), and does the work.
6. The return value goes into `rax` (negative values mean errors; libc turns them into `-1` plus `errno`).
7. `sysret` switches back to user mode and continues after the call.

```diagram
{"type":"sequence","title":"read(fd, buf, n) on Linux x86-64","actors":["App","libc","Kernel"],"gap":170,"reveal":true,"messages":[
 {"from":"App","to":"libc","label":"read(fd, buf, n)","why":"An ordinary function call into the C library wrapper; still user mode."},
 {"from":"libc","to":"libc","label":"rax=0 (SYS_read), rdi/rsi/rdx=args","why":"The wrapper loads the syscall number and arguments into registers, per the ABI."},
 {"from":"libc","to":"Kernel","label":"syscall instruction","hl":true,"why":"CPU flips to ring 0, saves user RIP/RFLAGS, jumps to the entry point set at boot (MSR_LSTAR)."},
 {"from":"Kernel","to":"Kernel","label":"sys_call_table[0] → ksys_read()","why":"Kernel saves registers, dispatches by number, validates that buf really belongs to this process, reads from page cache or driver."},
 {"from":"Kernel","to":"libc","label":"sysret, rax = bytes or -errno","why":"Back to ring 3. A negative rax means error."},
 {"from":"libc","to":"App","label":"return n (or -1, errno set)","why":"libc converts -errno into -1 plus the thread-local errno variable."}]}
```

```text
user mode    app -> libc read() -> [syscall instr]
---------------------------------------------|------------
kernel mode         entry -> sys_read() -> driver/cache
---------------------------------------------|------------
user mode    app continues <- [sysret] <- result in rax
```

> [!KEY]
> This is a **mode switch**, not a context switch: the same process keeps running, just with higher privilege.

## Cost and the vDSO

A syscall costs roughly 100 ns to a few microseconds, versus about 1 ns for a normal function call. Mitigations against CPU side-channel attacks (like Meltdown) made it more expensive.

```diagram
{"type":"bars","title":"Rough cost of crossing boundaries (log scale)","unit":"ns","log":true,"width":260,"items":[
 {"label":"Function call","value":1},
 {"label":"vDSO clock_gettime","value":20},
 {"label":"Bare syscall (getpid)","value":100,"hl":true},
 {"label":"Syscall + KPTI mitigations","value":400},
 {"label":"Context switch (direct)","value":2000},
 {"label":"Context switch + cache refill","value":20000}],
 "caption":"Orders of magnitude, not exact numbers: each boundary you cross costs roughly 10x the previous one."}
```

> [!DEF] vDSO (virtual dynamic shared object)
> A small library that the Linux kernel maps into every process's memory so a few read-only kernel services, such as reading the clock, can run as plain user-mode function calls without the cost of a system call.

That is why buffered I/O (`fwrite`, `BufferedReader`) batches many small writes into one syscall. Linux also maps a small kernel-provided library, the **vDSO**, into every process so calls like `clock_gettime` can run without entering the kernel at all.

## Interrupts, traps and exceptions

The kernel is entered in three ways:

| Kind | Source | Sync? | Example |
|---|---|---|---|
| Hardware interrupt | Device | Asynchronous | Keyboard key, NIC packet, timer tick |
| Trap (software interrupt) | Intentional instruction | Synchronous | `syscall`, breakpoint `int3` |
| Exception / fault | Error in current instruction | Synchronous | Page fault, divide by zero, invalid opcode |

Faults are often **restartable**: after a page fault the kernel loads the page and re-executes the same instruction. **Aborts** (e.g. hardware machine check) are not recoverable.

> [!KEY]
> Interrupt = asynchronous, from a device. Trap = synchronous and intentional. Fault = synchronous and accidental (but often fixable and retried).

## How an interrupt is handled

1. The device raises a signal on an interrupt line (via the interrupt controller, APIC).
2. The CPU finishes the current instruction, saves minimal state (instruction pointer, flags), switches to kernel mode.
3. It indexes the **Interrupt Descriptor Table** (IDT, the interrupt vector table) by interrupt number to find the handler.
4. The handler runs quickly, acknowledges the device, and returns.

Linux splits handling into a **top half** (the fast, interrupts-disabled part: acknowledge, copy data) and a **bottom half** (softirqs, tasklets, workqueues: heavier processing later). This keeps interrupt latency low.

```diagram
{"type":"flow","title":"A network packet arrives","gap":[175,90],"nodes":[
 {"id":"nic","label":"NIC","sub":"packet DMA'd to RAM","kind":"external","col":0,"row":0},
 {"id":"apic","label":"APIC","sub":"vector 0x2X","col":1,"row":0},
 {"id":"cpu","label":"CPU","sub":"finish instr, save RIP","col":2,"row":0},
 {"id":"idt","label":"IDT lookup","sub":"vector → handler","col":2,"row":1},
 {"id":"top","label":"Top half","sub":"ack device, irqs off","col":1,"row":1,"hl":true},
 {"id":"bot","label":"Bottom half","sub":"softirq: TCP/IP stack","col":0,"row":1}],
 "edges":[{"from":"nic","to":"apic","label":"IRQ"},{"from":"apic","to":"cpu"},{"from":"cpu","to":"idt"},{"from":"idt","to":"top"},{"from":"top","to":"bot","label":"defer","style":"dashed"}],
 "steps":[
  {"note":"The NIC has already copied the packet into RAM by DMA; now it raises an interrupt line."},
  {"note":"The APIC turns the line into a vector number and interrupts one CPU core."},
  {"note":"The core finishes its current instruction, saves RIP/flags, switches to ring 0 and indexes the IDT."},
  {"note":"Top half: acknowledge the device and schedule more work, as fast as possible, with interrupts masked."},
  {"note":"Bottom half (softirq / NAPI poll): run the protocol stack later, with interrupts re-enabled."}],
 "caption":"Splitting the work keeps the time with interrupts disabled tiny."}
```

## The timer interrupt: why preemption works

A hardware timer fires periodically (or on demand). Each tick enters the kernel, which can decide that the current process has used its time slice and switch to another.

> [!KEY]
> Without the timer, a program stuck in `while(true){}` would never give the CPU back. The timer is how the OS keeps control.

## Kernel architectures

- **Monolithic kernel** (Linux): file systems, drivers, networking all run in kernel mode in one address space. Fast (function calls), but a driver bug can crash the kernel. Linux uses loadable modules for flexibility.
- **Microkernel** (MINIX, QNX, seL4): only minimal things (IPC, scheduling, basic memory) in the kernel; drivers and file systems run as user processes. More robust, more message-passing overhead.
- **Hybrid** (Windows NT, macOS XNU): mixes both.

```diagram
{"type":"compare","title":"Kernel architectures","cols":[
 {"title":"Monolithic","points":["Drivers, FS, net in ring 0","Calls are plain function calls","A driver bug can panic the box","Linux (with loadable modules)"],"verdict":"Speed","hl":true},
 {"title":"Microkernel","points":["Only IPC, scheduling, memory in ring 0","Drivers are user processes","Crashed driver is restarted","QNX, seL4, MINIX 3"],"verdict":"Robustness"},
 {"title":"Hybrid","points":["Microkernel-ish structure","Many services kept in kernel for speed","Windows NT, macOS XNU"],"verdict":"Pragmatism"}]}
```

## Pitfalls

> [!PITFALL] "A syscall is a context switch."
> No. It is a mode switch; a context switch happens only if the kernel decides to run another task (for example because `read` must block).

> [!PITFALL] "Root runs in kernel mode."
> No. Root is a user-space permission level. Root processes still run in user mode and still use syscalls.

> [!PITFALL] Language exceptions are not CPU exceptions
> Exceptions in C++/Java (`throw`) are language-level and unrelated to CPU exceptions, unless they originate from one (e.g. a JVM turning a segfault into a NullPointerException).

> [!DEEP] What really happens on the syscall path
> - **Entry**: `syscall` loads RIP from the `MSR_LSTAR` register and the kernel code segment from `MSR_STAR`; the CPU does not switch stacks, so the kernel's entry stub immediately runs `swapgs` to find per-CPU data and switches to the task's kernel stack.
> - **KPTI** (kernel page-table isolation, 2018, the Meltdown fix) keeps the kernel unmapped while in user mode, so every entry/exit also swaps CR3 (the page-table base). PCID tags avoid a full TLB flush, but this is why syscall costs jumped.
> - **Filtering**: `seccomp-bpf` runs a small BPF program on every syscall number and arguments; Docker's default profile blocks ~44 syscalls. `strace` uses `ptrace` to stop the tracee at each entry/exit (slow); `perf trace` and eBPF tracepoints are much cheaper.
> - **Avoiding syscalls entirely**: the vDSO (time), batching (`writev`, `sendmmsg`, `recvmmsg`), and **io_uring** (shared submission/completion rings; with `SQPOLL` a kernel thread polls the ring so steady-state I/O needs zero syscalls).
> - **Interrupt storms**: at high packet rates, per-packet interrupts would starve the CPU (receive livelock). Linux NAPI switches the NIC to polling under load, and NICs coalesce interrupts; this is the same trade-off as event loops vs callbacks.

### Interview angle

> [!INTERVIEW] Common prompts
> "What happens when you call `printf`?" (libc buffers, eventually `write` syscall, trap, kernel copies to terminal/file driver). "Why can't user programs disable interrupts?" (they could then monopolize the CPU). "Difference between interrupt and trap?" (asynchronous from hardware vs synchronous from the current instruction). Mention the timer interrupt as the foundation of preemptive scheduling.

> [!REMEMBER]
> - User vs kernel mode is enforced by hardware; syscalls, interrupts and exceptions are the only ways in.
> - A syscall is a mode switch (~100 ns+), not a context switch; batch them.
> - The timer interrupt is what makes preemptive scheduling possible.

### Check yourself
- What does the mode bit control? :: Whether the CPU may execute privileged instructions and access all memory (kernel mode) or not (user mode).
- Walk through a `read()` syscall in four steps. :: libc puts syscall number and args in registers, executes `syscall`, CPU jumps to kernel entry in kernel mode, kernel dispatches via syscall table, validates and works, returns result via `sysret`.
- Interrupt vs trap vs fault? :: Interrupt: asynchronous, from a device. Trap: synchronous and intentional (syscall, breakpoint). Fault: synchronous error in an instruction, often restartable (page fault).
- Why is the timer interrupt essential? :: It lets the kernel regain the CPU periodically, enabling preemptive scheduling even if a process never makes a syscall.
- Is a syscall a context switch? :: No, it is a mode switch within the same process; a context switch happens only if the kernel schedules a different task.

### Flashcards
- User mode vs kernel mode :: User mode: restricted, no privileged instructions or foreign memory. Kernel mode: full hardware access. Switched by syscalls, interrupts, exceptions.
- System call :: Controlled entry from user mode into the kernel to request a service (read, write, fork, mmap), via a trap instruction like `syscall`.
- vDSO :: Kernel-provided code mapped into every process so some calls (clock_gettime) run without a mode switch.
- IDT / interrupt vector table :: Table mapping interrupt/exception numbers to kernel handler addresses.
- Top half vs bottom half :: Top half: minimal urgent interrupt work with interrupts off. Bottom half: deferred heavy work (softirq, tasklet, workqueue).
- Monolithic vs microkernel :: Monolithic: drivers/FS in kernel space, fast but less isolated (Linux). Microkernel: minimal kernel, services in user space, robust but IPC overhead.
- Why buffered I/O is faster :: It batches many small writes into fewer syscalls, avoiding repeated mode-switch cost.
- KPTI and why syscalls got slower in 2018 :: Kernel page-table isolation (Meltdown fix) unmaps the kernel in user mode, so every syscall entry/exit switches page tables (CR3).

# OS 3: Processes, fork, exec, wait, zombies and orphans
<!-- mins: 11 | tags: os, process, fork -->

> [!TLDR]
> A **process** is a running program plus everything the kernel needs to run it: a private address space, saved registers, open files, a PCB. Unix creates processes with **fork** (clone me), **exec** (become another program) and **wait** (collect the child's exit status). Forget to wait and you get **zombies**; die before your child and it becomes an **orphan** adopted by PID 1.

> [!DEF] Process
> A program in execution: the operating system's unit of isolation, bundling the program's code with its own private memory, saved CPU registers, open files and other kernel-tracked state, so it can be paused and resumed without disturbing other programs.
> *Example:* two open terminal windows running `bash` are two processes of the same program.

> [!DEF] Process control block (PCB)
> The kernel's record for one process, holding its ID, state, saved registers, memory map, open-file table and scheduling information. Linux calls it `task_struct`.

> [!DEF] fork
> The Unix system call that creates a new process (the child) as a near-copy of the calling process (the parent); it returns twice, 0 in the child and the child's process ID in the parent.

> [!DEF] Zombie process
> A child process that has finished but whose parent has not yet collected its exit status with `wait`, so the kernel keeps a small entry (process ID plus exit status) for it.

## The problem

A program is just a file of instructions on disk. To run it, the OS needs to give it memory, a CPU to run on, open files, and a way to pause and resume it. The **process** is the bundle that holds all that.

> [!KEY] Definition
> A process is a program in execution, together with its private address space and the OS state needed to run it.

## Intuition

> [!ANALOGY] Recipe vs cook
> A program is a recipe. A process is a cook actively following that recipe in a kitchen, with their own counter space (memory), their bookmark in the recipe (program counter), and their tools (open files). Ten cooks can follow the same recipe independently.

## Address space layout

> [!DEF] Address space
> The range of memory addresses a process is allowed to use, together with what each address maps to. Each process gets its own virtual address space, so the same address in two processes can refer to different physical memory.

Each process sees its own virtual address space. On Linux it looks like this (high addresses at the top):

```diagram
{"type":"stack","title":"Process virtual address space (x86-64 Linux)","layers":[
 {"label":"Kernel space","sub":"not accessible from user mode","tag":"high","h":34},
 {"label":"Stack  ↓ grows down","sub":"locals, return addresses","hl":true},
 {"label":"(free gap)","sub":"","h":26},
 {"label":"Memory-mapped region","sub":"shared libs, mmap files"},
 {"label":"(free gap)","sub":"","h":26},
 {"label":"Heap  ↑ grows up","sub":"malloc / new"},
 {"label":"BSS","sub":"uninitialized globals (zeroed)","h":32},
 {"label":"Data","sub":"initialized globals/statics","h":32},
 {"label":"Text (code)","sub":"read-only, executable","tag":"low","h":32}],
 "side":[{"label":"Dynamic","from":1,"to":5},{"label":"From the ELF file","from":6,"to":8}],
 "caption":"Stack and heap grow toward each other into a huge unmapped gap; touching an unmapped address is a segfault."}
```

- **Text**: machine code, read-only so it can be shared among processes running the same program.
- **Data**: globals with an initial value (`int x = 5;`).
- **BSS**: globals without one (`int y;`), zero-filled at load without occupying file space.
- **Heap**: dynamic memory, grows upward.
- **Stack**: function frames, grows downward. Each thread gets its own stack.

> [!TRY]
> Run `cat /proc/self/maps` on Linux. You will see the text, heap, shared libraries (`libc.so`), `[stack]`, `[vdso]` and their permissions (`r-xp`, `rw-p`) for the `cat` process itself.

## The PCB

The kernel tracks each process with a **Process Control Block** (Linux: `task_struct`). It contains:

- PID, parent PID, user/group IDs
- Process state
- Saved CPU registers and program counter (when not running)
- Scheduling info: priority, time used
- Memory info: pointer to page tables / memory map
- Open file descriptor table, current directory
- Signal handlers and pending signals
- Accounting: CPU time, start time

> [!KEY]
> The PCB is what gets saved and restored on a context switch.

## Process states

```diagram
{"type":"flow","title":"Process state machine","gap":[180,100],"nodes":[
 {"id":"new","label":"New","col":0,"row":0},
 {"id":"ready","label":"Ready","sub":"run queue","kind":"queue","col":1,"row":0},
 {"id":"run","label":"Running","sub":"on a CPU","col":2,"row":0},
 {"id":"wait","label":"Waiting","sub":"blocked on event","col":1,"row":1},
 {"id":"term","label":"Terminated","sub":"zombie until reaped","col":2,"row":1}],
 "edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch"},
 {"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed"},{"from":"run","to":"wait","label":"I/O, lock"},
 {"from":"wait","to":"ready","label":"event done"},{"from":"run","to":"term","label":"exit"}],
 "steps":[
  {"note":"fork() creates the task; once set up it is admitted to the ready queue."},
  {"edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch","hl":true},{"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed"},{"from":"run","to":"wait","label":"I/O, lock"},{"from":"wait","to":"ready","label":"event done"},{"from":"run","to":"term","label":"exit"}],"note":"The scheduler picks it: Ready → Running. Only one task per core is Running."},
  {"edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch"},{"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed","hl":true},{"from":"run","to":"wait","label":"I/O, lock"},{"from":"wait","to":"ready","label":"event done"},{"from":"run","to":"term","label":"exit"}],"note":"Timer interrupt: its slice is used up, back to Ready (involuntary switch)."},
  {"edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch"},{"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed"},{"from":"run","to":"wait","label":"I/O, lock","hl":true},{"from":"wait","to":"ready","label":"event done"},{"from":"run","to":"term","label":"exit"}],"note":"It calls read() on a socket with no data: Running → Waiting (voluntary switch)."},
  {"edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch"},{"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed"},{"from":"run","to":"wait","label":"I/O, lock"},{"from":"wait","to":"ready","label":"event done","hl":true},{"from":"run","to":"term","label":"exit"}],"note":"Data arrives, the interrupt handler wakes it: Waiting → Ready, never straight to Running."},
  {"edges":[{"from":"new","to":"ready","label":"admitted"},{"from":"ready","to":"run","label":"dispatch"},{"from":"run","to":"ready","label":"preempted","bend":45,"style":"dashed"},{"from":"run","to":"wait","label":"I/O, lock"},{"from":"wait","to":"ready","label":"event done"},{"from":"run","to":"term","label":"exit","hl":true}],"note":"exit(): resources freed, but the PCB lingers as a zombie until the parent calls wait()."}]}
```

```text
            admitted           dispatch
  [New] ----------> [Ready] ------------> [Running] ----exit----> [Terminated]
                      ^   ^  preempted /     |
                      |   +--- timer --------+
                      |                      | wait for I/O or event
                      +---- I/O done --- [Waiting/Blocked]
```

- **Ready**: could run, waiting for a CPU.
- **Running**: on a CPU now. At most one per core.
- **Waiting/Blocked**: waiting for an event (disk, network, lock); not eligible to run.
- Linux `ps` shows `R` (running or runnable), `S` (interruptible sleep), `D` (uninterruptible sleep, usually disk I/O), `T` (stopped), `Z` (zombie).

> [!PITFALL]
> A blocked process never jumps straight to Running when its event completes. It goes to **Ready** and waits for the scheduler like everyone else.

## fork, exec, wait

Unix creates processes in two steps.

> [!DEF] exec
> The family of Unix system calls (`execve`, `execvp`, ...) that replaces the program running inside the current process with a new program loaded from a file, keeping the same process ID and (by default) the open files.

- `fork()`: creates a child that is a near-copy of the parent (same code, copied memory, copied file descriptors). It returns **twice**: `0` in the child, the child's PID in the parent, `-1` on failure.
- `exec()` family (`execvp`, `execve`): replaces the current process image with a new program. Same PID; on success it never returns.
- `wait()` / `waitpid()`: parent blocks until a child changes state, and collects its exit status.

```cpp
#include <unistd.h>
#include <sys/wait.h>
#include <cstdio>

int main() {
    pid_t pid = fork();              // one process becomes two
    if (pid < 0) { perror("fork"); return 1; }
    if (pid == 0) {                  // child
        execlp("ls", "ls", "-l", (char*)nullptr);  // become `ls`
        perror("exec");              // reached only if exec failed
        _exit(127);
    }
    int status;
    waitpid(pid, &status, 0);        // parent waits and reaps child
    printf("child exited with %d\n", WEXITSTATUS(status));
}
```

This is exactly what a shell does when you type a command. Splitting fork and exec lets the child set up redirections (`dup2`) before exec, which is how `ls > out.txt` works.

```diagram
{"type":"sequence","title":"How a shell runs  ls > out.txt","actors":["Shell","Kernel","Child"],"gap":170,"reveal":true,"messages":[
 {"from":"Shell","to":"Kernel","label":"fork()","why":"The shell clones itself. Memory is shared copy-on-write, so this is cheap."},
 {"from":"Kernel","to":"Child","label":"returns 0","why":"The child sees 0 and knows it is the child."},
 {"from":"Kernel","to":"Shell","label":"returns child PID","why":"The parent gets the child's PID so it can wait for it."},
 {"from":"Child","to":"Kernel","label":"open(out.txt); dup2(fd, 1)","hl":true,"why":"Between fork and exec the child rewires fd 1 (stdout) to the file. ls never knows."},
 {"from":"Child","to":"Kernel","label":"execve(\"/bin/ls\")","why":"The child's image is replaced by ls. Same PID, same (redirected) fds."},
 {"from":"Shell","to":"Kernel","label":"waitpid(pid)","why":"The shell blocks until the child changes state."},
 {"from":"Child","to":"Kernel","label":"exit(0)","why":"ls finishes; it becomes a zombie and the parent gets SIGCHLD."},
 {"from":"Kernel","to":"Shell","label":"status = 0, child reaped","why":"waitpid returns the exit status and the zombie entry is freed."}]}
```

> [!KEY]
> Copying all memory on fork would be slow, so modern kernels use **copy-on-write** (lesson 14): parent and child share pages until one writes.

## Worked example: counting processes

```cpp
int main() { fork(); fork(); fork(); printf("hi\n"); }
```

Each `fork` doubles the number of processes: 1 -> 2 -> 4 -> 8. "hi" prints **8** times. In general, \( n \) sequential forks give \( 2^n \) processes (\( 2^n - 1 \) children).

```diagram
{"type":"tree","title":"Three sequential forks","root":{"id":"p0","label":"P","children":[
 {"id":"p1","label":"P","edge":"f1","children":[
  {"id":"p2","label":"P","edge":"f2","children":[{"id":"p3","label":"P","edge":"f3"},{"id":"c4","label":"C4"}]},
  {"id":"c2","label":"C2","children":[{"id":"c2b","label":"C2","edge":"f3"},{"id":"c5","label":"C5"}]}]},
 {"id":"c1","label":"C1","children":[
  {"id":"c1b","label":"C1","edge":"f2","children":[{"id":"c1c","label":"C1","edge":"f3"},{"id":"c6","label":"C6"}]},
  {"id":"c3","label":"C3","children":[{"id":"c3b","label":"C3"},{"id":"c7","label":"C7"}]}]}]},
 "steps":[
  {"hl":["p0"],"note":"Start: 1 process."},
  {"hl":["p1","c1"],"note":"After fork 1: every process (just P) splits in two. 2 processes."},
  {"hl":["p2","c2","c1b","c3"],"note":"After fork 2: both run the second fork. 4 processes."},
  {"hl":["p3","c4","c2b","c5","c1c","c6","c3b","c7"],"note":"After fork 3: 8 leaves = 8 processes, so 8 lines of hi."}],
 "caption":"Each level is one fork; the left child of a node is the same process continuing, the right child is the new one."}
```

Trickier: `fork() && fork() || fork();`

- Parent: first fork returns non-zero, so it evaluates the second fork (creates C2). Non-zero, so `&&` is true and `||` short-circuits.
- C1 (child of first fork): gets 0, so `&&` is false; it evaluates the third fork (creates C4).
- C2: second fork returned 0, so `&&` is false; evaluates third fork (creates C3).
- Total: parent, C1, C2, C3, C4 = **5 processes**.

```diagram
{"type":"tree","title":"fork() && fork() || fork()","root":{"id":"P","label":"P: fork 1","children":[
 {"id":"Pa","label":"P: fork 2","edge":"> 0","children":[
  {"id":"Pb","label":"P","edge":"> 0","sub":"|| skipped"},
  {"id":"C2","label":"C2: fork 3","edge":"0","children":[{"id":"C2b","label":"C2","edge":"> 0"},{"id":"C3","label":"C3","edge":"0"}]}]},
 {"id":"C1","label":"C1: fork 3","edge":"0","sub":"&& false","children":[{"id":"C1b","label":"C1","edge":"> 0"},{"id":"C4","label":"C4","edge":"0"}]}]},
 "ok":["Pb","C2b","C3","C1b","C4"],
 "caption":"Short-circuiting decides who forks again: 5 leaves, so 5 processes."}
```

## Zombie and orphan processes

**Zombie**: the child has exited, but the parent has not yet called `wait`. The kernel keeps a tiny PCB entry with the exit status so the parent can read it later. Shown as `Z` / `<defunct>` in `ps`.

- Zombies use no user memory or CPU (just a small kernel entry), but they hold a **PID**. Thousands of zombies can exhaust the PID table.
- You cannot kill a zombie (it is already dead). Fix the parent: make it call `wait`, handle `SIGCHLD`, or kill the parent so the zombie gets reparented and reaped.

> [!DEF] Orphan process
> A process that is still running after its parent has exited. The kernel hands it to a new parent (PID 1 or a designated "subreaper") that will collect its exit status.

**Orphan**: the parent exits while the child still runs. The child is **reparented** to PID 1 (init/systemd) or a designated subreaper, which calls `wait` when it finishes. Orphans are normal; daemons are created deliberately this way (double fork).

```diagram
{"type":"compare","title":"Zombie vs orphan","cols":[
 {"title":"Zombie","points":["Child is dead, parent alive","Parent has not called wait()","Holds only a PID + exit status","Cannot be killed; fix or kill the parent"],"verdict":"Dead child, careless parent","hl":true},
 {"title":"Orphan","points":["Child alive, parent dead","Reparented to PID 1 or subreaper","New parent reaps it on exit","Normal; how daemons are made"],"verdict":"Live child, adopted"}]}
```

## Pitfalls

> [!PITFALL] Separate address spaces
> Variables changed in the child after `fork` do **not** affect the parent; they have separate address spaces.

> [!PITFALL] Duplicated output
> Output buffering: `printf("x"); fork();` without a newline/flush can print "x" twice, because the unflushed stdio buffer is copied into the child.

> [!PITFALL] What exec keeps
> `exec` keeps open file descriptors (unless marked close-on-exec), PID, and parent; it replaces code, data, heap and stack. Leaked fds without `O_CLOEXEC` are a classic security bug.

> [!DEEP] fork in the real world
> - **clone()**: on Linux, `fork`, `vfork` and `pthread_create` are all `clone()` with different flags (`CLONE_VM`, `CLONE_FILES`, `CLONE_THREAD`...). A "thread" is just a task that shares more.
> - **fork is not free with huge RSS**: CoW avoids copying pages, but page tables must still be copied and every page marked read-only. Forking a 50 GB Redis for `BGSAVE` can take tens of ms and then trigger a storm of CoW faults while writes continue (worse with transparent huge pages: one write copies 2 MB).
> - **fork + threads**: only the calling thread exists in the child. If another thread held the malloc lock at fork time, the child deadlocks on its next `malloc`. Rule: after fork in a multithreaded program, call only async-signal-safe functions until `exec`.
> - **posix_spawn / vfork**: for "fork then exec immediately", `posix_spawn` (implemented with `CLONE_VM|CLONE_VFORK` in glibc) avoids copying page tables. Python's `subprocess` and the JVM use it.
> - **PID 1 in containers**: the first process in a container is the reaper for orphans. A plain app as PID 1 that never calls `wait` accumulates zombies and ignores SIGTERM by default; this is why `tini` / `docker run --init` exist. `prctl(PR_SET_CHILD_SUBREAPER)` makes any process a reaper.
> - **pidfd** (Linux 5.3+): a file descriptor that refers to a process, so you can wait or signal it without PID-reuse races.

### Interview angle

> [!INTERVIEW] What they ask
> Expect: "What does fork return?", "How does a shell run a command?", "What is a zombie and how do you get rid of it?", and fork-counting puzzles. A complete answer on zombies mentions that the PID is the scarce resource and that the fix is in the parent (wait or SIGCHLD handler, or `signal(SIGCHLD, SIG_IGN)` on Linux to auto-reap).

> [!REMEMBER]
> - fork returns 0 to the child, the child's PID to the parent; exec replaces the image, keeps PID and fds.
> - n sequential forks give \( 2^n \) processes; trace short-circuit puzzles with a tree.
> - Zombie = dead child not reaped (fix the parent); orphan = live child adopted by PID 1.

### Check yourself
- Name the regions of a process address space from low to high. :: Text (code), data, BSS, heap (grows up), memory-mapped region/shared libs, stack (grows down), then kernel space.
- What does fork return, and to whom? :: 0 in the child, child's PID in the parent, -1 on failure.
- How many times does "hi" print with three sequential forks? :: 8 (2^3 processes).
- What is a zombie and why is it harmful? :: An exited child whose parent has not called wait; it keeps a process table entry and PID, so many zombies can exhaust PIDs.
- What happens to an orphan? :: It is reparented to init/systemd (PID 1) or a subreaper, which reaps it when it exits.

### Flashcards
- Process :: A program in execution with its own virtual address space, registers, PCB, and OS resources like open files.
- PCB (task_struct) :: Kernel record per process: PID, state, saved registers/PC, scheduling info, memory map, open files, signals.
- BSS segment :: Uninitialized globals/statics, zero-filled at load, take no space in the executable file.
- exec :: Replaces the current process image with a new program; same PID, keeps open fds; returns only on failure.
- Why fork and exec are separate :: The child can change its environment (redirect fds with dup2, change dir) between fork and exec; this is how shells implement redirection and pipes.
- Zombie process :: Exited child not yet reaped by wait; holds a PID and exit status; fix the parent, not the zombie.
- Orphan process :: Child whose parent died; adopted by PID 1 or a subreaper.
- Linux D state :: Uninterruptible sleep, usually waiting on disk I/O; cannot be killed until the I/O completes.
- fork() in a multithreaded program :: Only the calling thread is copied; locks held by other threads stay locked forever in the child, so call only async-signal-safe functions until exec.
- Why containers need an init like tini :: PID 1 must reap orphaned zombies and forward signals; most apps do neither.

# OS 4: Threads
<!-- mins: 9 | tags: os, threads -->

> [!TLDR]
> A **thread** is an independent flow of execution inside a process: its own registers, program counter and stack, but the **same** heap, globals, code and open files as its siblings. That sharing makes threads cheap to create and switch, and makes data races possible. How user threads map onto kernel threads (1:1 vs M:N) explains pthreads vs goroutines.

> [!DEF] Thread
> An independent sequence of instructions being executed inside a process. Each thread has its own program counter, registers and stack, but shares the process's memory, code and open files with the other threads of that process.

> [!DEF] Kernel-level thread
> A thread that the operating system kernel knows about and schedules directly onto CPU cores, so two of them can run in parallel and one blocking does not stop the others.
> *Example:* a `std::thread` or pthread on Linux.

> [!DEF] User-level thread (green thread)
> A thread created and scheduled by a library or language runtime inside the process, invisible to the kernel; switching between them is a cheap function-level operation, but the runtime must map them onto kernel threads to use multiple cores.
> *Example:* a Go goroutine.

## The problem

A web server handling 1000 clients could fork 1000 processes, but each needs its own address space and page tables, and sharing a cache between them needs IPC. That is heavy.

We want multiple flows of execution that share the same memory cheaply. That is a **thread**.

## Intuition

> [!ANALOGY] People in a house
> A process is a house. Threads are people living in it. They share the kitchen, furniture and fridge (code, heap, globals, open files), but each has their own notebook of what they are doing right now (registers, program counter, stack).
> Sharing the fridge is convenient and fast, but two people grabbing the last carton at the same time is a race condition.

```diagram
{"type":"stack","title":"One process, three threads","layers":[
 {"label":"T1 stack + registers + PC","sub":"private"},
 {"label":"T2 stack + registers + PC","sub":"private"},
 {"label":"T3 stack + registers + PC","sub":"private"},
 {"label":"Shared libs, mmap regions","sub":"shared"},
 {"label":"Heap","sub":"shared: any thread, any object","hl":true},
 {"label":"Globals: data + BSS","sub":"shared"},
 {"label":"Code (text)","sub":"shared"},
 {"label":"fd table, cwd, signal handlers","sub":"shared (kernel side)"}],
 "side":[{"label":"Per thread","from":0,"to":2},{"label":"Per process","from":3,"to":7}],
 "caption":"Everything below the line is shared, so every shared mutable object needs synchronization."}
```

## What threads share and what they do not

| Shared by all threads in a process | Private to each thread |
|---|---|
| Code (text) | Program counter |
| Global and static data | Registers |
| Heap | Stack (local variables, call frames) |
| Open file descriptors | Thread ID |
| Signal handlers | Signal mask |
| Current directory, user ID | Thread-local storage (`thread_local`) |
| Address space / page tables | Scheduling state and priority |

The private parts are stored in a **Thread Control Block (TCB)**. On Linux, each thread is a `task_struct` that happens to share its memory map (`mm`) with others; threads are created by `clone()` with flags like `CLONE_VM | CLONE_FILES`.

## Process vs thread

| | Process | Thread |
|---|---|---|
| Memory | Separate address space | Shared address space |
| Creation cost | High (new page tables, copying) | Low (new stack and TCB) |
| Context switch | Slower (switch address space, TLB effects) | Faster (same address space) |
| Communication | IPC (pipes, sockets, shared memory) | Directly via shared variables |
| Fault isolation | Crash affects one process | One thread's segfault kills the whole process |
| Synchronization need | Less (nothing shared by default) | High (everything shared) |

This is why Chrome uses a process per site (isolation and security) while a game engine uses threads (fast shared data).

```diagram
{"type":"compare","title":"Process vs thread","cols":[
 {"title":"Process","points":["Own address space","Crash is isolated","Talk via IPC","Expensive create + switch"],"verdict":"Isolation (Chrome tabs, Postgres backends)"},
 {"title":"Thread","points":["Shares heap with siblings","A bug can corrupt others","Talk via shared variables","Cheap create + switch"],"verdict":"Sharing (game engines, JVM servers)","hl":true}]}
```

## User-level vs kernel-level threads

**Kernel threads**: the kernel knows about each thread and schedules them independently on cores.

**User-level threads** (green threads): a runtime library inside the process creates and schedules them; the kernel sees only one thread.

Mapping models:

- **Many-to-one**: many user threads on one kernel thread. Very cheap switches, but if one does a blocking syscall the whole process blocks, and no multicore parallelism. (Old Java green threads.)
- **One-to-one**: each user thread is a kernel thread. True parallelism, blocking only blocks that thread; creation costs a syscall. Linux NPTL (pthreads), Windows, `std::thread`, classic Java threads.
- **Many-to-many (M:N)**: many user threads multiplexed onto a smaller pool of kernel threads. Go's goroutines, Java 21 virtual threads, Erlang processes. The runtime parks a goroutine on blocking I/O and runs others.

```diagram
{"type":"flow","title":"M:N threading (Go, Java virtual threads)","gap":[120,96],"nodes":[
 {"id":"g1","label":"G1","col":0,"row":0},{"id":"g2","label":"G2","col":1,"row":0},{"id":"g3","label":"G3","sub":"blocked on I/O","col":2,"row":0,"kind":"external"},{"id":"g4","label":"G4","col":3,"row":0},
 {"id":"rt","label":"Runtime scheduler","sub":"run queues, work stealing","col":1.5,"row":1,"wide":true,"hl":true},
 {"id":"k1","label":"Kernel thread 1","col":0.5,"row":2},{"id":"k2","label":"Kernel thread 2","col":2.5,"row":2}],
 "edges":[{"from":"g1","to":"rt"},{"from":"g2","to":"rt"},{"from":"g3","to":"rt","style":"dashed","label":"parked"},{"from":"g4","to":"rt"},{"from":"rt","to":"k1"},{"from":"rt","to":"k2"}],
 "caption":"Many cheap user threads share a few kernel threads; a goroutine blocked on I/O is parked, not its kernel thread."}
```

## Concurrency vs parallelism

> [!DEF] Concurrency
> The property of a system in which several tasks are in progress during the same period, their steps possibly interleaved on a single core, so their order of execution is not fixed in advance.

> [!DEF] Parallelism
> Running several computations at literally the same instant on different hardware units (cores, CPUs, GPU lanes), so that the work finishes sooner.

- **Concurrency**: multiple tasks make progress over overlapping time periods; may be interleaved on one core.
- **Parallelism**: multiple tasks literally execute at the same instant on different cores.

> [!KEY]
> A single-core machine can be concurrent but not parallel.

```diagram
{"type":"timeline","title":"Concurrency vs parallelism","lanes":["1 core","core 0","core 1"],"unit":"ms","max":8,"tick":1,"spans":[
 {"lane":"1 core","start":0,"end":2,"label":"A"},{"lane":"1 core","start":2,"end":4,"label":"B"},{"lane":"1 core","start":4,"end":6,"label":"A"},{"lane":"1 core","start":6,"end":8,"label":"B"},
 {"lane":"core 0","start":0,"end":4,"label":"A","hl":true},{"lane":"core 1","start":0,"end":4,"label":"B","hl":true},
 {"lane":"core 0","start":4,"end":8,"kind":"idle"},{"lane":"core 1","start":4,"end":8,"kind":"idle"}],
 "caption":"Top: A and B interleave on one core (concurrent). Bottom: they truly overlap on two cores (parallel) and finish in half the time."}
```

## Worked example: a data race between threads

```cpp
#include <thread>
#include <iostream>

int counter = 0;                     // shared: lives in data segment

void work() {
    for (int i = 0; i < 1000000; ++i) counter++;   // not atomic
}

int main() {
    std::thread t1(work), t2(work);  // both share `counter`
    t1.join(); t2.join();
    std::cout << counter << "\n";    // often less than 2000000
}
```

`counter++` is load, add, store. Two threads can both load 41 and both store 42, losing an update. Each thread's loop variable `i` is on its own stack, so it is safe. Lesson 7 fixes this.

```diagram
{"type":"sequence","title":"A lost update: counter++ in two threads","actors":["T1","counter","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"counter","to":"T1","label":"load 41","why":"T1 reads the shared value into its own register."},
 {"from":"counter","to":"T2","label":"load 41","why":"Before T1 stores, T2 reads the same old value."},
 {"from":"T1","to":"T1","label":"reg = 42","why":"Each thread increments its private register copy."},
 {"from":"T2","to":"T2","label":"reg = 42","why":"Same arithmetic, same stale input."},
 {"from":"T1","to":"counter","label":"store 42","why":"T1 writes 42."},
 {"from":"T2","to":"counter","label":"store 42","hl":true,"why":"T2 overwrites with 42. Two increments, one effect: an update is lost."}]}
```

## Why use threads

- **Responsiveness**: UI thread stays responsive while a worker thread does I/O.
- **Throughput on multicore**: CPU-bound work split across cores.
- **Overlapping I/O**: while one thread waits for the disk, another computes.
- **Cheap sharing**: no serialization or IPC needed.

> [!DEF] Amdahl's law
> A formula for the best possible speedup from running a job on \( N \) processors: the part of the job that must run serially is not sped up at all, so it caps the total speedup no matter how many processors you add.
> *Example:* if 10% is serial, the speedup can never exceed 10x.

Amdahl's law limits the gain. If a fraction \( p \) of the work is parallelizable, the speedup on \( N \) cores is at most

$$
S(N) = \frac{1}{(1 - p) + \dfrac{p}{N}}
$$

Here \( 1 - p \) is the serial fraction that no number of cores can shrink, and \( p/N \) is the parallel part divided among \( N \) cores. With \( p = 0.9 \), even infinite cores give at most \( 1/0.1 = 10\times \).

```diagram
{"type":"plot","title":"Amdahl's law: speedup vs cores","x":[1,64],"y":[0,40],"xlabel":"cores N","ylabel":"speedup","series":[
 {"label":"p = 0.99","fn":"1/((1-0.99)+0.99/x)"},
 {"label":"p = 0.9","fn":"1/((1-0.9)+0.9/x)"},
 {"label":"p = 0.5","fn":"1/((1-0.5)+0.5/x)"}],
 "marks":[{"y":10,"label":"ceiling for p = 0.9"}],
 "caption":"The serial fraction sets a hard ceiling: 10% serial code caps you at 10x no matter how many cores."}
```

## Pitfalls

> [!PITFALL] "Threads have separate heaps."
> No. They share one heap; allocators may use per-thread caches (arenas) internally, but any thread can access any heap object.

> [!PITFALL] Dangling stack pointers
> Returning a pointer to a local variable to another thread is a bug: it lives on the creator's stack and dies with the frame.

> [!PITFALL] More threads is not more speed
> More threads than cores for CPU-bound work adds context-switch overhead without speedup. Thread pools sized near core count are the norm; I/O-bound pools can be larger.

> [!PITFALL] The Python GIL
> In CPython, the GIL prevents parallel execution of Python bytecode in threads, so use processes for CPU-bound work. Free-threaded builds (PEP 703, experimental from Python 3.13) remove it.

> [!DEEP] How runtimes actually implement threads
> - **Thread-local storage** on x86-64 Linux is addressed through the `FS` segment register: each thread's `FS` base points at its own TLS block, so `thread_local int x` compiles to a single `mov %fs:offset`.
> - **Stacks**: pthread stacks default to 8 MB of *virtual* memory (from `ulimit -s`), with a guard page below to turn overflow into a segfault. Only touched pages consume RAM, which is why 10k threads is feasible but wasteful.
> - **Go's GMP scheduler**: G = goroutine (starts with a 2 KB growable stack), M = OS thread, P = logical processor holding a local run queue (`GOMAXPROCS` of them). Idle Ps **steal** half of another P's queue. Network I/O goes through the netpoller (epoll), so a goroutine "blocking" on a socket just parks; a blocking syscall hands its P to another M. Since Go 1.14, goroutines are preempted asynchronously with signals.
> - **Java virtual threads** (JDK 21) mount on carrier threads from a ForkJoinPool. Before JDK 24, blocking inside `synchronized` **pinned** the carrier (JEP 491 fixed that), a common production surprise.
> - **Why not M:N everywhere?** Linux NPTL (2002) chose 1:1 because the kernel scheduler, signals and debuggers all understand kernel threads; M:N needs a runtime that intercepts every blocking call.

### Interview angle

> [!INTERVIEW] "Process vs thread"
> One of the most asked OS questions. Answer with the shared/private table, then a consequence: cheaper creation and switching, but no isolation and a need for synchronization. Follow-ups: "Why does a segfault in one thread kill the whole process?" (signals and the address space are process-wide), "What is a green thread?", "How do goroutines differ from OS threads?" (M:N scheduling, small growable stacks starting at a few KB vs about 8 MB default for pthreads).

> [!REMEMBER]
> - Threads share heap, globals, code, fds; each has its own registers, PC and stack.
> - 1:1 (pthreads) gives parallelism at kernel cost; M:N (goroutines) multiplexes cheap user threads.
> - Amdahl: speedup ≤ 1 / serial fraction.

### Check yourself
- What do threads of one process share, and what is private? :: Shared: code, globals, heap, open files, signal handlers, address space. Private: registers, PC, stack, thread ID, signal mask, TLS.
- Why is a thread switch cheaper than a process switch? :: Same address space, so no page-table switch or TLB flush, and less cache disruption.
- Compare many-to-one, one-to-one and M:N threading. :: Many-to-one: cheap but blocking call blocks all, no parallelism. One-to-one: real parallelism, kernel cost per thread. M:N: runtime multiplexes many user threads on few kernel threads (Go).
- Concurrency vs parallelism? :: Concurrency is overlapping progress, possibly interleaved on one core; parallelism is simultaneous execution on multiple cores.

### Flashcards
- Thread :: An independent flow of execution within a process with its own registers, PC and stack, sharing the process's memory and resources.
- Thread private state :: Registers, program counter, stack, thread ID, signal mask, thread-local storage.
- Linux threads under the hood :: Tasks created with clone() sharing the memory map, files and signal handlers; each has its own task_struct.
- Green threads :: User-level threads scheduled by a runtime, invisible to the kernel.
- M:N threading :: Many user threads multiplexed onto fewer kernel threads; e.g. Go goroutines, Java virtual threads.
- Amdahl's law :: Max speedup = 1 / ((1 - p) + p/N); serial fraction limits parallel gains.
- Why one thread's crash kills the process :: Threads share the address space and fatal signals like SIGSEGV are delivered to the whole process.
- Go's G, M, P :: G = goroutine, M = OS thread, P = logical processor with a local run queue; idle Ps steal work from busy ones.

# OS 5: Context switching and its cost
<!-- mins: 7 | tags: os, context-switch, performance -->

> [!TLDR]
> A **context switch** saves the running thread's CPU state (registers, PC, stack pointer) and restores another's, switching page tables if the new thread is in a different process. The direct cost is a microsecond or so; the real cost is **indirect**: cold caches, TLB misses and lost branch prediction. Fewer switches (thread pools, event loops) is a classic performance win.

> [!DEF] Context switch
> The kernel operation that stops one thread running on a CPU core and starts another: it saves the outgoing thread's registers, program counter and stack pointer, loads the incoming thread's saved values, and switches the memory mappings if the two belong to different processes.

> [!DEF] Preemption
> The operating system forcibly taking the CPU away from a running thread before it chooses to give it up, usually when a timer interrupt shows its time slice is used up or a higher-priority thread becomes ready.

> [!DEF] Time slice (quantum)
> The maximum stretch of CPU time a thread may run before the scheduler is allowed to preempt it and give the core to another ready thread.
> *Example:* with a 4 ms slice, a busy loop is interrupted at least every 4 ms.

## The problem

One core can run only one thread at a time. To give the illusion that many run at once, the OS rapidly swaps which one is on the CPU. Swapping requires saving everything about the outgoing one and restoring the incoming one exactly.

## Intuition

> [!ANALOGY] The simultaneous chess exhibition
> Imagine a chess grandmaster playing 20 boards. At each board they must remember where they were (the position), and switching boards takes a moment to re-orient. Switch too often and most time goes to walking and re-orienting rather than playing.

## What triggers a context switch

- **Voluntary**: the running thread blocks (waits for I/O, a lock, `sleep`) or yields.
- **Involuntary (preemption)**: the timer interrupt fires and the scheduler decides the time slice is up, or a higher-priority thread becomes runnable.

## Mechanism step by step

1. Kernel is entered (syscall, timer interrupt, or other interrupt).
2. The scheduler picks the next thread to run.
3. Save the current thread's CPU context into its PCB/TCB: general registers, program counter, stack pointer, flags, and (lazily) floating-point/SIMD registers.
4. If the next thread belongs to a **different process**, switch the address space: load the new page-table base register (CR3 on x86).
5. Restore the next thread's registers and stack pointer.
6. Return to user mode; the new thread resumes exactly where it stopped.

```diagram
{"type":"flow","title":"Context switch from A to B","gap":[180,92],"nodes":[
 {"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0},
 {"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0},
 {"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0},
 {"id":"pick","label":"Scheduler picks B","col":2,"row":1},
 {"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external"},
 {"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1}],
 "edges":[{"from":"a","to":"k"},{"from":"k","to":"save"},{"from":"save","to":"pick"},{"from":"pick","to":"cr3"},{"from":"cr3","to":"b"}],
 "steps":[
  {"nodes":[{"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0,"hl":true},{"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0},{"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0},{"id":"pick","label":"Scheduler picks B","col":2,"row":1},{"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external"},{"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1}],"note":"A is running in user mode."},
  {"nodes":[{"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0},{"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0,"hl":true},{"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0},{"id":"pick","label":"Scheduler picks B","col":2,"row":1},{"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external"},{"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1}],"note":"A timer interrupt (or a blocking syscall) enters the kernel: a mode switch so far."},
  {"nodes":[{"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0},{"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0},{"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0,"hl":true},{"id":"pick","label":"Scheduler picks B","col":2,"row":1,"hl":true},{"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external"},{"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1}],"note":"A's registers, PC, SP and flags go into its PCB; the scheduler chooses B."},
  {"nodes":[{"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0},{"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0},{"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0},{"id":"pick","label":"Scheduler picks B","col":2,"row":1},{"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external","hl":true},{"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1}],"note":"Different process? Switch the page-table base. Same process (thread switch)? Skip this: that is why thread switches are cheaper."},
  {"nodes":[{"id":"a","label":"Thread A running","sub":"user mode","col":0,"row":0},{"id":"k","label":"Kernel entry","sub":"timer IRQ / syscall","col":1,"row":0},{"id":"save","label":"Save A's regs","sub":"→ PCB_A","kind":"store","col":2,"row":0},{"id":"pick","label":"Scheduler picks B","col":2,"row":1},{"id":"cr3","label":"Load B's CR3","sub":"only if other process","col":1,"row":1,"kind":"external"},{"id":"b","label":"Thread B running","sub":"restored regs, user mode","col":0,"row":1,"hl":true}],"note":"Restore B's registers and stack pointer and return to user mode: B resumes exactly where it stopped, with cold caches."}]}
```

```text
Thread A running
   | timer interrupt
   v
[kernel] save A regs -> PCB_A
         scheduler picks B
         (switch page tables if B is another process)
         load PCB_B -> regs
   |
   v
Thread B running
```

## The cost: direct and indirect

**Direct cost**: the instructions to save/restore state plus the scheduler decision. Typically around 1 to a few microseconds on modern hardware.

**Indirect cost** (often larger):

- **Cache pollution**: the new thread's data is not in L1/L2, so it suffers cache misses until it warms up.
- **TLB effects**: switching address spaces invalidates cached address translations, unless the CPU tags TLB entries with an address-space ID (PCID on x86, ASID on ARM).
- **Pipeline and branch predictor** state is lost.

Thread switches within the same process skip the page-table switch, so they are cheaper, and the threads may share warm cache lines.

> [!KEY]
> The direct cost is microseconds; the indirect cost (refilling caches and TLB) can be ten times larger and shows up as the new thread running slowly for a while after the switch.

## Mode switch vs context switch

> [!DEF] Mode switch
> A change of the CPU's privilege level (user mode to kernel mode or back) while the same thread keeps running, as happens on every system call or interrupt.

| | Mode switch | Context switch |
|---|---|---|
| What changes | Privilege level | Which thread runs |
| Example | `getpid()` syscall returns to same process | Timer preempts A, B runs |
| Cost | Hundreds of ns | Microseconds plus cache/TLB effects |

Every context switch involves mode switches, but most mode switches do not cause context switches.

## Worked example: choosing a time slice

Suppose a context switch costs 10 microseconds in total.

- Time slice 100 microseconds: per slice 110 microseconds of which 10 is overhead, so about 9% wasted.
- Time slice 10 ms: overhead 10 / 10010, about 0.1%.

In general, with slice \( q \) and switch cost \( s \), the fraction of CPU lost to switching is

$$
\text{overhead} = \frac{s}{q + s}
$$

```diagram
{"type":"timeline","title":"Same 10 µs switch cost, two slice lengths","lanes":["q = 30 µs","q = 100 µs"],"width":420,"unit":"µs","max":160,"tick":20,"spans":[
 {"lane":"q = 30 µs","start":0,"end":30,"label":"A"},{"lane":"q = 30 µs","start":30,"end":40,"kind":"bubble","hl":true},{"lane":"q = 30 µs","start":40,"end":70,"label":"B"},{"lane":"q = 30 µs","start":70,"end":80,"kind":"bubble","hl":true},{"lane":"q = 30 µs","start":80,"end":110,"label":"A"},{"lane":"q = 30 µs","start":110,"end":120,"kind":"bubble","hl":true},{"lane":"q = 30 µs","start":120,"end":150,"label":"B"},{"lane":"q = 30 µs","start":150,"end":160,"kind":"bubble","hl":true},
 {"lane":"q = 100 µs","start":0,"end":100,"label":"A"},{"lane":"q = 100 µs","start":100,"end":110,"kind":"bubble"},{"lane":"q = 100 µs","start":110,"end":160,"label":"B"}],
 "caption":"Bubbles are pure overhead: 25% of the CPU with 30 µs slices, about 9% with 100 µs slices."}
```

> [!KEY]
> Short slices give better responsiveness; long slices give better throughput. Typical Linux slices are a few milliseconds. This trade-off reappears in Round Robin scheduling (lesson 6).

## How to observe it

- `vmstat 1` shows the `cs` column: context switches per second system-wide.
- `/proc/<pid>/status` shows `voluntary_ctxt_switches` and `nonvoluntary_ctxt_switches`.
- High involuntary switches suggest CPU contention; high voluntary switches suggest lots of blocking (I/O, locks).

## Reducing context switches in practice

- Use thread pools instead of thread-per-request.
- Size CPU-bound pools near the number of cores.
- Use event-driven I/O (epoll) so one thread serves many connections (lesson 20).
- Avoid lock contention; heavy contention causes threads to sleep and wake constantly.
- Pin latency-critical threads to cores (CPU affinity) to keep caches warm.

## Pitfalls

> [!PITFALL] Common mistakes
> - Saying a syscall always causes a context switch (it does not).
> - Ignoring indirect costs: a cheap direct switch can still cause a big slowdown through cache misses.
> - Thinking more threads is always faster; beyond the core count for CPU-bound work it just adds switches.

> [!DEEP] Inside Linux's switch path
> - `schedule()` → `context_switch()` → `switch_mm_irqs_off()` (address space, skipped for kernel threads and same-`mm` threads, which "borrow" the previous mm lazily) → `switch_to()`, a tiny assembly routine that swaps the kernel stack pointer; the user registers were already saved on the kernel stack at entry.
> - **FPU/AVX state** can be kilobytes (AVX-512 ≈ 2.5 KB). Linux used to save it lazily on first use, but the LazyFP leak (CVE-2018-3665) made it switch eagerly with `XSAVEOPT`/`XRSTOR`.
> - **PCID**: x86 tags TLB entries with a 12-bit process-context ID, so loading CR3 need not flush everything. Linux uses a handful of PCIDs per CPU as a small cache of recent address spaces.
> - **Measure, don't guess**: `perf stat -e context-switches,cpu-migrations`, `perf sched latency`, and the classic `lat_ctx` from lmbench. A pipe ping-pong between two processes pinned to one core measures the round trip.
> - **Avoiding switches entirely**: latency-critical systems (HFT, DPDK, SPDK) pin one busy-polling thread per isolated core (`isolcpus`, `nohz_full`) so the thread is never switched out and never takes a timer tick.

### Interview angle

> [!INTERVIEW] "What happens during a context switch and why is it expensive?"
> Answer: save registers/PC/SP to the PCB, possibly switch page tables, restore the other; then stress indirect costs (cache and TLB). Follow-up: "Why are threads cheaper to switch than processes?" (no address-space switch, shared caches). Senior-leaning follow-up: "How does Node or nginx avoid them?" (event loop).

> [!REMEMBER]
> - Save A's registers to its PCB, pick B, switch CR3 only across processes, restore B.
> - Indirect costs (cache, TLB, branch predictor) often dominate the direct microsecond.
> - Overhead fraction = s / (q + s): slices trade responsiveness for throughput.

### Check yourself
- What state is saved on a context switch? :: General registers, program counter, stack pointer, flags, FP/SIMD state, and for a process switch the page-table base (address space).
- Name two indirect costs of a context switch. :: Cache pollution (cold caches) and TLB invalidation; also lost branch-predictor state.
- What is the difference between a mode switch and a context switch? :: Mode switch changes privilege within the same thread; a context switch changes which thread runs on the CPU.
- What do PCID/ASID do? :: Tag TLB entries with an address-space ID so a process switch need not flush the TLB.

### Flashcards
- Context switch :: Saving the running thread's CPU state to its PCB/TCB and restoring another's so it resumes where it left off.
- Voluntary vs involuntary switch :: Voluntary: thread blocks or yields. Involuntary: preempted by timer or higher-priority thread.
- Direct cost of a context switch :: Save/restore and scheduler work, roughly 1 to a few microseconds.
- Indirect cost of a context switch :: Cold caches, TLB misses, lost branch prediction after the switch; often larger than direct cost.
- Why thread switch is cheaper than process switch :: No page-table (CR3) switch or TLB flush, and threads share warm cache data.
- Tool to see context switch rate :: `vmstat 1` (cs column) or `/proc/<pid>/status` ctxt_switches fields.
- Fraction of CPU lost to switching with slice q and switch cost s :: s / (q + s); e.g. 10 µs cost with 100 µs slices wastes about 9%.

# OS 6: CPU scheduling
<!-- mins: 14 | tags: os, scheduling -->

> [!TLDR]
> The scheduler decides which ready thread gets a core and for how long. **FCFS** is simple but convoys, **SJF/SRTF** minimize average waiting but need burst predictions and can starve, **Round Robin** gives good response time, and **MLFQ** learns who is interactive. Linux uses fair scheduling by **virtual runtime** (CFS, now EEVDF). Gantt-chart problems with TAT/WT formulas are standard OA questions.

> [!DEF] CPU scheduler
> The part of the kernel that decides which ready thread runs next on each CPU core and for how long; its rule for choosing is called the scheduling policy or algorithm.

> [!DEF] Turnaround time (TAT)
> For one job, the total time from when it arrives in the system until it finishes: its running time plus all the time it spent waiting.
> *Example:* a job arriving at t = 2 and finishing at t = 26 has TAT 24.

> [!DEF] Waiting time (WT)
> For one job, the total time it spends ready to run but sitting in the queue without a CPU; equal to turnaround time minus the job's own CPU time.

> [!DEF] Starvation
> A situation in which a ready task waits indefinitely because the scheduling (or locking) policy keeps choosing other tasks ahead of it, even though the system as a whole keeps making progress.

## The problem

At any moment many threads are ready to run but there are only a few cores. The **scheduler** decides who runs next and for how long. Different choices make the system feel snappy, or maximize work done, or starve some unlucky job forever.

## Intuition

> [!ANALOGY] One doctor, one waiting room
> Serve in arrival order and a patient needing a 2-hour surgery makes ten 2-minute patients wait (that is FCFS). Always see the quickest patient first and average waiting drops, but the long case may never be seen (SJF and starvation). Give everyone 5 minutes in turn and nobody waits too long for first attention (Round Robin).

## Key terms

- **CPU burst**: a stretch of computing between I/O waits. Programs alternate CPU bursts and I/O bursts.
- **CPU-bound**: long bursts (video encoding). **I/O-bound**: short bursts, lots of waiting (text editor, web server).
- **Preemptive**: the OS can take the CPU away mid-burst (timer). **Non-preemptive**: a thread runs until it blocks or finishes.
- **Dispatcher**: the code that performs the switch; its delay is **dispatch latency**.

## Metrics (memorize the formulas)

- **CPU utilization**: % of time the CPU is busy.
- **Throughput**: jobs completed per unit time.
- **Turnaround time (TAT)** = completion time - arrival time.
- **Waiting time (WT)** = turnaround time - burst time (time spent in the ready queue).
- **Response time** = time of first run - arrival time. Matters for interactive systems.

> [!KEY] The two formulas every Gantt problem uses
> \( \text{TAT} = \text{completion} - \text{arrival} \) and \( \text{WT} = \text{TAT} - \text{burst} \). Turnaround includes the burst; waiting does not.

## The algorithms

> [!DEF] Convoy effect
> The slowdown that occurs when many short jobs queue behind one long job under first-come-first-served scheduling, so the short jobs' waiting time balloons even though they need little CPU.

**FCFS (First Come First Served)**: non-preemptive queue. Simple, no starvation. Suffers the **convoy effect**: short jobs stuck behind a long one.

**SJF (Shortest Job First)**: run the job with the smallest next burst; non-preemptive. Provably minimizes average waiting time for a given set of jobs. Can starve long jobs. Problem: we do not know burst lengths in advance; estimate them with exponential averaging:

$$
\tau_{n+1} = \alpha\, t_n + (1 - \alpha)\, \tau_n
$$

Here \( t_n \) is the length of the burst that just happened, \( \tau_n \) was our previous prediction, and \( \alpha \in [0,1] \) (often 0.5) controls how much we trust recent history over the long-run estimate.

**SRTF (Shortest Remaining Time First)**: preemptive SJF. When a new job arrives with a shorter remaining time than the running one, preempt. Optimal average waiting time among preemptive policies; more context switches; can starve long jobs.

**Priority scheduling**: run the highest-priority job (preemptive or not). SJF is priority scheduling with priority = 1/burst. Risk: **starvation** of low-priority jobs. Fix: **aging**, gradually raising priority the longer a job waits.

**Round Robin (RR)**: each job gets a fixed **time quantum** q (e.g. 10 ms), then goes to the back of the queue. Great response time, fair. If q is huge it becomes FCFS; if q is tiny, context-switch overhead dominates. Rule of thumb: about 80% of CPU bursts should be shorter than q.

**Multilevel queue**: separate queues (system, interactive, batch), each with its own algorithm, scheduled by fixed priority or time share between queues. Jobs do not move.

> [!DEF] Multilevel feedback queue (MLFQ)
> A scheduling algorithm with several round-robin queues of decreasing priority, in which a job moves down when it uses up its CPU allowance and stays high when it gives up the CPU early, so the scheduler learns which jobs are interactive without being told.

**MLFQ (Multilevel Feedback Queue)**: jobs move between queues based on behaviour, learning who is interactive without being told:

1. Higher-priority queue always runs first; same priority runs RR.
2. A new job enters the top queue.
3. If a job uses up its time allotment at a level, it moves down a level (it looks CPU-bound).
4. A job that gives up the CPU early (I/O) stays high, so interactive jobs stay responsive.
5. Periodically **boost** all jobs to the top queue, which prevents starvation and lets jobs that changed behaviour move back up.

Tracking total allotment used (not just per run) stops a job from gaming the scheduler by yielding just before its slice ends.

```diagram
{"type":"timeline","title":"MLFQ: a CPU hog sinks, an interactive job stays on top","lanes":["Q0 (high)","Q1","Q2 (low)"],"width":420,"unit":"ms","max":16,"tick":2,"spans":[
 {"lane":"Q0 (high)","start":0,"end":2,"label":"A"},{"lane":"Q1","start":2,"end":6,"label":"A"},{"lane":"Q0 (high)","start":6,"end":7,"label":"B","hl":true},{"lane":"Q2 (low)","start":7,"end":10,"label":"A"},{"lane":"Q0 (high)","start":10,"end":11,"label":"B","hl":true},{"lane":"Q2 (low)","start":11,"end":14,"label":"A"},{"lane":"Q0 (high)","start":14,"end":16,"label":"A"}],
 "steps":[
  {"spans":[{"lane":"Q0 (high)","start":0,"end":2,"label":"A"}],"note":"A arrives and starts in the top queue. It uses its whole 2 ms allotment, so it looks CPU-bound: demote."},
  {"spans":[{"lane":"Q0 (high)","start":0,"end":2,"label":"A"},{"lane":"Q1","start":2,"end":6,"label":"A"}],"note":"In Q1 it again burns its full allotment (4 ms): demote to Q2."},
  {"spans":[{"lane":"Q0 (high)","start":0,"end":2,"label":"A"},{"lane":"Q1","start":2,"end":6,"label":"A"},{"lane":"Q0 (high)","start":6,"end":7,"label":"B","hl":true},{"lane":"Q2 (low)","start":7,"end":10,"label":"A"}],"note":"B (an editor) arrives at the top, runs 1 ms and blocks on I/O. It keeps its high priority. A runs in Q2."},
  {"spans":[{"lane":"Q0 (high)","start":0,"end":2,"label":"A"},{"lane":"Q1","start":2,"end":6,"label":"A"},{"lane":"Q0 (high)","start":6,"end":7,"label":"B","hl":true},{"lane":"Q2 (low)","start":7,"end":10,"label":"A"},{"lane":"Q0 (high)","start":10,"end":11,"label":"B","hl":true},{"lane":"Q2 (low)","start":11,"end":14,"label":"A"}],"note":"When B wakes it preempts A immediately: interactive jobs get instant response without declaring themselves."},
  {"markers":[{"at":14,"label":"boost"}],"note":"At t = 14 the periodic boost moves everyone to Q0, so A cannot starve and can climb back if it turns interactive."}]}
```

## Worked example

| Process | Arrival | Burst |
|---|---|---|
| P1 | 0 | 8 |
| P2 | 1 | 4 |
| P3 | 2 | 9 |
| P4 | 3 | 5 |

**FCFS**

```text
| P1      | P2  | P3        | P4    |
0         8     12          21      26
```

TAT: P1 8, P2 11, P3 19, P4 23, average 15.25. WT: 0, 7, 10, 18, average **8.75**.

**SJF (non-preemptive)**: at t=0 only P1 exists, so it runs to 8. Then shortest among P2(4), P4(5), P3(9).

```text
| P1      | P2  | P4    | P3        |
0         8     12      17          26
```

TAT: P1 8, P2 11, P4 14, P3 24, average 14.25. WT: 0, 7, 9, 15, average **7.75**.

**SRTF (preemptive)**: at t=1 P2 (4) beats P1's remaining 7, so P1 is preempted. At t=5 P2 finishes; remaining: P1 7, P3 9, P4 5, so P4 runs.

```text
|P1| P2  | P4    | P1      | P3        |
0  1     5       10        17          26
```

Completion: P1 17, P2 5, P3 26, P4 10. TAT: 17, 4, 24, 7, average 13. WT = TAT - burst: 9, 0, 15, 2, average **6.5**.

**Round Robin, q = 4** (new arrivals join the queue before the preempted job):

```text
| P1  | P2  | P3  | P4  | P1  | P3  |P4|P3|
0     4     8     12    16    20    24 25 26
```

Completion: P1 20, P2 8, P3 26, P4 25. TAT: 20, 7, 24, 22, average 18.25. WT: 12, 3, 15, 17, average **11.75**. But response times are 0, 3, 6, 9 (average 4.5), much better than FCFS's 0, 7, 10, 18.

Lesson: SRTF wins on average waiting, RR wins on responsiveness, FCFS is simplest but suffers convoys.

```diagram
{"type":"timeline","title":"Same four jobs, four schedulers","lanes":["FCFS","SJF","SRTF","RR q=4"],"width":440,"unit":"ms","max":26,"tick":2,"spans":[
 {"lane":"FCFS","start":0,"end":8,"label":"P1"},{"lane":"FCFS","start":8,"end":12,"label":"P2"},{"lane":"FCFS","start":12,"end":21,"label":"P3"},{"lane":"FCFS","start":21,"end":26,"label":"P4"},
 {"lane":"SJF","start":0,"end":8,"label":"P1"},{"lane":"SJF","start":8,"end":12,"label":"P2"},{"lane":"SJF","start":12,"end":17,"label":"P4"},{"lane":"SJF","start":17,"end":26,"label":"P3"},
 {"lane":"SRTF","start":0,"end":1,"label":"1"},{"lane":"SRTF","start":1,"end":5,"label":"P2","hl":true},{"lane":"SRTF","start":5,"end":10,"label":"P4","hl":true},{"lane":"SRTF","start":10,"end":17,"label":"P1"},{"lane":"SRTF","start":17,"end":26,"label":"P3"},
 {"lane":"RR q=4","start":0,"end":4,"label":"P1"},{"lane":"RR q=4","start":4,"end":8,"label":"P2"},{"lane":"RR q=4","start":8,"end":12,"label":"P3"},{"lane":"RR q=4","start":12,"end":16,"label":"P4"},{"lane":"RR q=4","start":16,"end":20,"label":"P1"},{"lane":"RR q=4","start":20,"end":24,"label":"P3"},{"lane":"RR q=4","start":24,"end":25,"label":"4"},{"lane":"RR q=4","start":25,"end":26,"label":"3"}],
 "caption":"Average WT: FCFS 8.75, SJF 7.75, SRTF 6.5, RR 11.75. Short jobs finishing early is what lowers the average."}
```

```diagram
{"type":"timeline","title":"Round Robin q = 4, step by step","lanes":["CPU"],"width":440,"unit":"ms","max":26,"tick":2,"spans":[],
 "steps":[
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1","hl":true}],"note":"t=0: only P1 has arrived. It runs a full quantum; P2, P3, P4 arrive meanwhile. Queue: P2 P3 P4 P1."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2","hl":true}],"note":"P2 needs exactly 4 and finishes at 8 (WT 3). Queue: P3 P4 P1."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2"},{"lane":"CPU","start":8,"end":12,"label":"P3","hl":true}],"note":"P3 runs 4 of 9 (5 left) and goes to the back. Queue: P4 P1 P3."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2"},{"lane":"CPU","start":8,"end":12,"label":"P3"},{"lane":"CPU","start":12,"end":16,"label":"P4","hl":true}],"note":"P4 runs 4 of 5 (1 left). Queue: P1 P3 P4."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2"},{"lane":"CPU","start":8,"end":12,"label":"P3"},{"lane":"CPU","start":12,"end":16,"label":"P4"},{"lane":"CPU","start":16,"end":20,"label":"P1","hl":true}],"note":"P1 runs its last 4 and finishes at 20 (TAT 20, WT 12). Queue: P3 P4."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2"},{"lane":"CPU","start":8,"end":12,"label":"P3"},{"lane":"CPU","start":12,"end":16,"label":"P4"},{"lane":"CPU","start":16,"end":20,"label":"P1"},{"lane":"CPU","start":20,"end":24,"label":"P3","hl":true}],"note":"P3 runs 4 more (1 left). Queue: P4 P3."},
  {"spans":[{"lane":"CPU","start":0,"end":4,"label":"P1"},{"lane":"CPU","start":4,"end":8,"label":"P2"},{"lane":"CPU","start":8,"end":12,"label":"P3"},{"lane":"CPU","start":12,"end":16,"label":"P4"},{"lane":"CPU","start":16,"end":20,"label":"P1"},{"lane":"CPU","start":20,"end":24,"label":"P3"},{"lane":"CPU","start":24,"end":25,"label":"P4","hl":true},{"lane":"CPU","start":25,"end":26,"label":"P3","hl":true}],"note":"P4 ends at 25, P3 at 26. Average WT 11.75 (worst), but average response time only 4.5 (best)."}]}
```

> [!PITFALL] Convention for Round Robin ties
> When a job is preempted at the same instant a new job arrives, most textbooks put the **new arrival first**, then the preempted job. Say which convention you use; a different one gives a different (also acceptable) chart.

## Comparison

| Algorithm | Preemptive | Starvation | Strength | Weakness |
|---|---|---|---|---|
| FCFS | No | No | Simple, fair by arrival | Convoy effect |
| SJF | No | Yes | Min average waiting | Needs burst prediction |
| SRTF | Yes | Yes | Optimal average waiting | Overhead, prediction |
| Priority | Either | Yes (fix: aging) | Expresses importance | Starvation, priority inversion |
| RR | Yes | No | Good response time | Higher TAT, quantum tuning |
| MLFQ | Yes | Prevented by boost | Adapts without prior knowledge | Many parameters |

## What Linux does

> [!DEF] Virtual runtime (vruntime)
> In Linux's fair scheduler, a per-task counter of CPU time received, scaled by the task's priority weight: it grows more slowly for high-priority tasks, and the task with the smallest value runs next.

Linux's **CFS (Completely Fair Scheduler)**, default from 2.6.23 until 6.6, tries to give each runnable task a fair share of CPU. Each task has a **vruntime** (virtual runtime): actual runtime scaled by its weight, which comes from the nice value. Tasks sit in a **red-black tree** keyed by vruntime; the scheduler picks the leftmost (smallest vruntime) task, which is O(1) to find (cached) and O(log n) to insert.

```diagram
{"type":"tree","title":"CFS run queue: red-black tree keyed by vruntime","root":{"id":"c","label":"C: 30","children":[
 {"id":"a","label":"A: 12","children":[{"id":"d","label":"D: 5"},{"id":"e","label":"E: 20"}]},
 {"id":"b","label":"B: 45","children":[{"id":"g","label":"G: 40"},{"id":"f","label":"F: 60"}]}]},
 "steps":[
  {"hl":["d"],"note":"Values are vruntimes in ms. D just woke from I/O, so it has received the least CPU: it is the leftmost node and runs next (cached pointer, O(1))."},
  {"labels":{"d":"D: 14"},"hl":["d"],"note":"D runs 9 ms; its vruntime grows from 5 to 14. It is now out of order, so it is removed and reinserted in O(log n)."},
  {"root":{"id":"c","label":"C: 30","children":[{"id":"d","label":"D: 14","children":[{"id":"a","label":"A: 12"},{"id":"e","label":"E: 20"}]},{"id":"b","label":"B: 45","children":[{"id":"g","label":"G: 40"},{"id":"f","label":"F: 60"}]}]},"hl":["a"],"note":"After reinsertion (and a rotation) A, at 12, is leftmost and runs next. F, the CPU hog, sits far right and waits longest."}],
 "caption":"Always run the task that has received the least weighted CPU time."}
```

The fairness rule in one formula (weight 1024 corresponds to nice 0; each nice step changes weight by about 1.25x, i.e. about 10% CPU):

$$
\Delta\text{vruntime} = \Delta t_{\text{exec}} \times \frac{1024}{w_{\text{task}}}
$$

Here \( \Delta t_{\text{exec}} \) is the real time the task just ran and \( w_{\text{task}} \) its weight; a heavier (lower nice) task's vruntime grows more slowly, so it gets picked more often.

A task that slept (I/O-bound) has low vruntime, so it runs promptly when it wakes, giving interactivity without explicit MLFQ queues (CFS clamps a waking task's vruntime to near the queue minimum, so a long sleeper cannot hog the CPU afterwards). Since kernel 6.6 the pick logic is **EEVDF** (earliest eligible virtual deadline first), which keeps the fairness idea while improving latency; interviews still usually say "CFS". Real-time tasks use separate `SCHED_FIFO` / `SCHED_RR` policies that always beat normal tasks.

> [!DEEP] EEVDF, real-time classes and container CPU limits
> - **EEVDF** (Stoica et al., 1995; merged in Linux 6.6, 2023) tracks each task's **lag**: how much CPU it is owed versus an ideal fair processor. A task is *eligible* only if lag ≥ 0 (it is not ahead). Each eligible task gets a **virtual deadline** = eligible time + requested slice / weight, and the scheduler runs the earliest deadline. Latency-sensitive tasks can request a shorter slice (`sched_setattr`, Linux 6.12+), getting earlier deadlines without getting more total CPU. This replaced CFS's pile of wakeup heuristics.
> - **Scheduling classes** are checked in strict order: `stop` > `SCHED_DEADLINE` (EDF with runtime/period budgets) > `SCHED_FIFO`/`SCHED_RR` (priorities 1–99) > `SCHED_OTHER`/`SCHED_BATCH` (fair) > `SCHED_IDLE`. RT throttling (`sched_rt_runtime_us`, default 950 ms per 1 s) stops a runaway FIFO task from locking up the box. **sched_ext** (6.12) lets you load a whole policy as eBPF.
> - **Per-core run queues**: each CPU has its own run queue; load balancing migrates tasks across a hierarchy of scheduling domains (SMT siblings, cores, NUMA nodes), trading balance against cache and NUMA locality.
> - **Container gotcha**: Kubernetes CPU *limits* map to CFS bandwidth control (`cpu.max` quota per 100 ms period). A multithreaded service can burn its whole quota in the first 20 ms of a period and then be **throttled** for 80 ms, causing p99 latency spikes even at low average CPU. Watch `nr_throttled` in `cpu.stat`; many teams drop CPU limits and keep requests.
> - **Priority inversion** (Mars Pathfinder, 1997): low-priority task holds a lock, high-priority task waits, medium-priority task preempts the holder indefinitely. Fix: **priority inheritance** (`PTHREAD_PRIO_INHERIT`; Linux rt-mutexes).

## Pitfalls

> [!PITFALL] Gantt-chart traps
> - Mixing up TAT and WT. TAT includes the burst; WT does not.
> - Forgetting arrival times: SJF can only pick among jobs that have arrived.
> - In RR, being inconsistent about whether a new arrival or the just-preempted job enters the queue first. State your convention.
> - Saying SJF is optimal without the qualifier: optimal for average waiting time, requires knowing burst lengths.

### Interview angle

> [!INTERVIEW] What they ask
> Online assessments ask Gantt-chart questions: compute average waiting or turnaround time. In interviews: "Which scheduler would you use for an interactive system?" (RR or MLFQ, for response time), "What is starvation and how do you fix it?" (aging, priority boost), "How does Linux schedule?" (CFS, vruntime, red-black tree; EEVDF since 6.6).

> [!REMEMBER]
> - TAT = completion − arrival; WT = TAT − burst; response = first run − arrival.
> - SRTF minimizes average waiting; RR minimizes response time; aging/boost prevents starvation.
> - Linux runs the task with the least weighted runtime (vruntime), now with EEVDF deadlines.

### Check yourself
- Give the formulas for turnaround and waiting time. :: TAT = completion - arrival; WT = TAT - burst.
- Why does SJF minimize average waiting time, and what is its practical problem? :: Running shorter jobs first reduces the waiting of everyone behind them; but burst lengths are unknown and must be predicted, and long jobs can starve.
- What happens to RR as the quantum grows very large or very small? :: Very large: degenerates to FCFS. Very small: context-switch overhead dominates.
- How does MLFQ avoid starvation and gaming? :: Periodic priority boost to the top queue; and accounting total time used at a level so yielding early cannot avoid demotion.
- How does CFS pick the next task? :: The runnable task with the smallest vruntime (leftmost node in a red-black tree), where vruntime is runtime scaled by weight from nice value.

### Flashcards
- Convoy effect :: In FCFS, many short jobs wait behind one long CPU-bound job, hurting average waiting time.
- SRTF :: Preemptive SJF: run job with shortest remaining time; preempt when a shorter job arrives.
- Aging :: Gradually increasing the priority of waiting jobs to prevent starvation.
- Response time :: First time a job gets the CPU minus its arrival time; key metric for interactive systems.
- Exponential averaging for burst prediction :: tau(n+1) = alpha * t(n) + (1 - alpha) * tau(n), blending last actual burst with previous estimate.
- MLFQ core rules :: New jobs start at top; using full allotment demotes; giving up CPU early keeps priority; periodic boost to top.
- CFS data structure :: Red-black tree of runnable tasks keyed by vruntime; leftmost task runs next.
- SCHED_FIFO / SCHED_RR :: Linux real-time policies that always run before normal (CFS/EEVDF) tasks.
- EEVDF in one line :: Among tasks not ahead of their fair share (lag ≥ 0), run the one with the earliest virtual deadline; default Linux scheduler since 6.6.
- Why CPU limits cause latency spikes in Kubernetes :: CFS bandwidth control throttles the container for the rest of each 100 ms period once its quota is spent, even if the average CPU is low.

# OS 7: Race conditions and the critical section problem
<!-- mins: 11 | tags: os, concurrency, synchronization -->

> [!TLDR]
> A **race condition** is a bug whose outcome depends on how threads interleave on shared data; even `count++` is three steps that can be split. Code that touches shared state is a **critical section** and needs mutual exclusion, progress and bounded waiting. Real locks are built on **atomic instructions** (test-and-set, compare-and-swap), which also power lock-free code and bring their own traps (ABA, memory reordering).

> [!DEF] Race condition
> A bug in which a program's result depends on the unpredictable timing or interleaving of threads (or processes) that access shared data, at least one of them writing.
> *Example:* two threads each run `count++` once on `count = 5` and the result is 6 instead of 7.

> [!DEF] Critical section
> A stretch of code that reads or writes shared data and therefore must not be executed by more than one thread at the same time.

> [!DEF] Mutual exclusion
> The guarantee that at most one thread is inside a given critical section at any moment; the core property every lock must provide.

> [!DEF] Atomic operation
> An operation on memory that other threads can only ever see as not started or fully finished, never half-done, because the hardware performs it as one indivisible step.
> *Example:* `std::atomic<int>::fetch_add(1)`.

## The problem

When two threads read and write shared data and the result depends on the exact timing of their interleaving, you have a **race condition**. It produces bugs that appear once in a million runs and vanish under the debugger.

## Intuition

> [!ANALOGY] The shared bank account
> Two people share a bank account with 100. Both check the balance at the same time, both see 100, both withdraw 80, both are approved. The bank lost 60. Each step was correct alone; the interleaving was the bug.

## Why `count++` is not safe

`count++` compiles to three machine steps:

```text
r = load count      ; read
r = r + 1           ; modify
store count, r      ; write
```

A losing interleaving with count = 5:

```text
Thread A: load (5)
Thread B: load (5)
Thread A: add -> 6, store 6
Thread B: add -> 6, store 6     ; one increment lost, count = 6 not 7
```

```diagram
{"type":"timeline","title":"Good vs bad interleaving of count++ (count starts at 5)","lanes":["A (good)","B (good)","A (bad)","B (bad)"],"width":420,"max":6,"tick":1,"unit":"time","spans":[
 {"lane":"A (good)","start":0,"end":1,"label":"ld 5"},{"lane":"A (good)","start":1,"end":2,"label":"+1"},{"lane":"A (good)","start":2,"end":3,"label":"st 6"},
 {"lane":"B (good)","start":3,"end":4,"label":"ld 6"},{"lane":"B (good)","start":4,"end":5,"label":"+1"},{"lane":"B (good)","start":5,"end":6,"label":"st 7","kind":"comm"},
 {"lane":"A (bad)","start":0,"end":1,"label":"ld 5"},{"lane":"A (bad)","start":2,"end":3,"label":"+1"},{"lane":"A (bad)","start":3,"end":4,"label":"st 6"},
 {"lane":"B (bad)","start":1,"end":2,"label":"ld 5","hl":true},{"lane":"B (bad)","start":4,"end":5,"label":"+1"},{"lane":"B (bad)","start":5,"end":6,"label":"st 6","hl":true}],
 "caption":"Same six instructions. If B loads before A stores, both write 6 and one increment disappears."}
```

> [!KEY]
> The timer interrupt can preempt a thread between any two instructions, and on multicore both threads truly run at once. Any read-modify-write of shared data is a race unless made atomic.

## The critical section problem

A **critical section** is code that accesses shared data and must not be executed by more than one thread at a time.

```text
do {
    entry section        // ask permission
    critical section     // touch shared data
    exit section         // release
    remainder section
} while (true);
```

```diagram
{"type":"cycle","title":"Life of a thread around a critical section","center":"while (true)","items":["Entry section: acquire",{"label":"Critical section: touch shared data","hl":true},"Exit section: release","Remainder: private work"]}
```

A correct solution must satisfy three requirements:

1. **Mutual exclusion**: at most one thread is in the critical section.
2. **Progress**: if nobody is in the critical section and some threads want in, the choice cannot be postponed forever, and threads in their remainder section do not take part in deciding.
3. **Bounded waiting**: there is a limit on how many times others can enter before a waiting thread gets in (no starvation).

Plus the implicit assumption: no assumptions about relative speeds or number of CPUs.

> [!KEY] Mnemonic: "ME, Progress, Bounded"
> Mutual exclusion is safety (nothing bad happens). Progress and bounded waiting are liveness (something good eventually happens, for everyone).

## Software solution: Peterson's algorithm (2 threads)

```cpp
bool flag[2] = {false, false};   // flag[i]: thread i wants to enter
int turn = 0;                    // whose turn it is to yield

void enter(int i) {
    int j = 1 - i;
    flag[i] = true;              // I want in
    turn = j;                    // but you go first if you also want in
    while (flag[j] && turn == j) { /* spin */ }
}
void leave(int i) { flag[i] = false; }
```

Intuition: each thread politely says "after you". If both say it, the last one to write `turn` loses and waits. It satisfies all three requirements.

```diagram
{"type":"sequence","title":"Peterson's: both threads want in at once","actors":["T0","shared","T1"],"gap":170,"reveal":true,"messages":[
 {"from":"T0","to":"shared","label":"flag[0] = true","why":"T0 announces it wants to enter."},
 {"from":"T1","to":"shared","label":"flag[1] = true","why":"T1 also wants in, at the same time."},
 {"from":"T0","to":"shared","label":"turn = 1","why":"T0 politely yields: 'you go first'."},
 {"from":"T1","to":"shared","label":"turn = 0","hl":true,"why":"T1 also yields, and its write lands last. turn = 0 now favours T0."},
 {"from":"T0","to":"T0","label":"flag[1] && turn==1? no → enter","why":"turn is 0, so T0's wait condition is false: T0 enters the critical section."},
 {"from":"T1","to":"T1","label":"flag[0] && turn==0? yes → spin","why":"T1 waits until T0 leaves and sets flag[0] = false."}]}
```

> [!PITFALL] Peterson's is broken on real hardware as written
> On modern CPUs and compilers, reads and writes can be **reordered**: the CPU may let T0 read `flag[1]` before its own store to `flag[0]` is visible (store buffering), so both enter. It needs memory barriers (or `std::atomic` with sequential consistency). It is taught for the idea, not used in production.

## Hardware support: atomic instructions

Real locks rely on CPU instructions that read and modify memory as one indivisible step.

**Test-and-set (TAS)**: atomically set a flag to true and return its old value.

```cpp
#include <atomic>

std::atomic_flag lock_flag = ATOMIC_FLAG_INIT;

void lock() {
    while (lock_flag.test_and_set(std::memory_order_acquire)) {
        // old value was true: someone holds it, spin
    }
}
void unlock() { lock_flag.clear(std::memory_order_release); }
```

If the old value was false, we just took the lock. That is a **spinlock**.

> [!DEF] Compare-and-swap (CAS)
> An atomic CPU instruction that writes a new value to a memory location only if the location still holds an expected old value, and reports whether it succeeded; the basic tool for updating shared data without a lock.

**Compare-and-swap (CAS)**: atomically "if the value equals `expected`, set it to `desired` and report success; otherwise report failure and the current value".

```cpp
#include <atomic>

std::atomic<int> count{0};

void increment() {
    int old = count.load();
    // retry until nobody changed count between our load and our swap
    while (!count.compare_exchange_weak(old, old + 1)) {
        // on failure, `old` is updated to the current value
    }
}
```

> [!DEF] Lock-free
> A property of a concurrent algorithm or data structure: it uses atomic instructions instead of locks, and guarantees that at any time at least one thread completes its operation in a finite number of steps, even if other threads are paused.

CAS is the building block of **lock-free** data structures (lock-free stacks, queues, counters). For a simple counter, `count.fetch_add(1)` (an atomic add instruction like `lock xadd`) is simpler.

```diagram
{"type":"flow","title":"The CAS retry loop","gap":[180,92],"nodes":[
 {"id":"ld","label":"old = load(x)","kind":"tensor","col":0,"row":0},
 {"id":"cmp","label":"new = f(old)","kind":"tensor","col":1,"row":0},
 {"id":"cas","label":"CAS(x, old, new)","sub":"one atomic instruction","col":2,"row":0,"hl":true},
 {"id":"ok","label":"Done","sub":"nobody interfered","col":2,"row":1},
 {"id":"retry","label":"old = current x","sub":"someone else won","col":1,"row":1,"kind":"external"}],
 "edges":[{"from":"ld","to":"cmp"},{"from":"cmp","to":"cas"},{"from":"cas","to":"ok","label":"x == old"},{"from":"cas","to":"retry","label":"x != old","style":"dashed"},{"from":"retry","to":"cmp","label":"retry"}],
 "caption":"No thread ever blocks: a failed CAS just means another thread made progress, so you recompute and try again."}
```

## The ABA problem

> [!DEF] ABA problem
> A bug in compare-and-swap code where a value changes from A to B and back to A between a thread's read and its CAS, so the CAS wrongly succeeds as if nothing had happened.

CAS checks only that the value is the same, not that it was never changed. Thread 1 reads A, gets preempted; thread 2 changes A to B and back to A; thread 1's CAS succeeds although the structure changed (e.g. a freed and reused node in a lock-free stack). Fixes: version counters (tagged pointers), hazard pointers, or garbage collection.

```diagram
{"type":"sequence","title":"ABA in a lock-free stack (top → A → B → C)","actors":["T1","top","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"top","to":"T1","label":"read top = A, next = B","why":"T1 starts pop(): it plans CAS(top, A, B). Then it is preempted."},
 {"from":"T2","to":"top","label":"pop A, pop B, free B","why":"T2 pops A and B. Node B is freed."},
 {"from":"T2","to":"top","label":"push A again","why":"T2 pushes A back (the allocator reused the same address). top = A → C."},
 {"from":"T1","to":"top","label":"CAS(top, A, B) succeeds!","hl":true,"why":"top still equals A, so the CAS succeeds and sets top = B, a freed node. The stack is corrupted."},
 {"note":"Fix: pair the pointer with a version counter (CAS on 128 bits), or use hazard pointers / epoch reclamation.","over":["T1","T2"],"why":"A version tag changes on every update, so A(v1) ≠ A(v3)."}]}
```

## Disabling interrupts

On a single-core machine, the kernel can protect a short critical section by disabling interrupts, since no preemption can then occur. This does not work on multicore (other cores keep running) and is never allowed in user mode.

## Pitfalls

> [!PITFALL] `volatile` is not a synchronization tool
> `volatile` in C/C++ does not make operations atomic or provide ordering between threads. Use `std::atomic` or locks. (Java's `volatile` gives visibility and ordering but still not atomic `++`.)

> [!PITFALL] Check-then-act
> `if (!map.contains(k)) map.put(k, v)` needs the check and put to be atomic together (`putIfAbsent`, `computeIfAbsent`, or a lock around both).

> [!PITFALL] Races hide everywhere
> Races are not only on counters: lazy initialization (double-checked locking), file creation (`O_CREAT|O_EXCL` exists for this), and "check balance then withdraw" are classic. A data race in C++ (unsynchronized concurrent access with at least one write) is undefined behaviour, not just a wrong number.

> [!DEEP] What atomics cost and what "lock-free" really promises
> - **Cache coherence**: an atomic RMW needs exclusive ownership of the cache line (MESI "Modified/Exclusive" state). When many cores hammer one atomic counter, the line ping-pongs between cores at ~50–100 ns per transfer, so a "lock-free" counter can scale *worse* than per-thread counters summed at the end (what Java's `LongAdder` does).
> - **x86 vs ARM**: x86 has `lock cmpxchg`; ARM traditionally uses **LL/SC** (load-linked/store-conditional, `ldxr`/`stxr`), which can fail spuriously; that is why C++ has `compare_exchange_weak` (may fail spuriously, fine in loops) and `_strong`. ARMv8.1 added LSE atomics (`cas`, `ldadd`).
> - **Progress guarantees**: *wait-free* (every thread finishes in bounded steps), *lock-free* (some thread always makes progress; individuals may starve in the CAS loop), *obstruction-free* (a thread makes progress if run alone). Locks give none of these: a preempted lock holder stalls everyone.
> - **Finding races**: ThreadSanitizer (`-fsanitize=thread`) instruments every access and reports data races with both stacks; Go has `go test -race`. Use them in CI; races rarely reproduce on demand.
> - Memory ordering (acquire/release, why Peterson's breaks) is the subject of lesson 8b.

### Interview angle

> [!INTERVIEW] What they ask
> Expect: "What is a race condition? Give an example." (counter or bank balance), "What are the requirements of a critical section solution?" (mutual exclusion, progress, bounded waiting), "What is CAS and where is it used?" (lock-free structures, `AtomicInteger`, `ConcurrentHashMap`), and sometimes "Explain the ABA problem".

> [!REMEMBER]
> - Read-modify-write on shared data is a race unless atomic or locked.
> - Critical-section solutions need mutual exclusion, progress, bounded waiting.
> - CAS = "set if unchanged"; loop on failure; beware ABA and contention on one cache line.

### Check yourself
- Why is `count++` unsafe across threads? :: It is load, add, store; another thread can interleave between them so updates are lost.
- State the three requirements of a critical-section solution. :: Mutual exclusion, progress (no indefinite postponement when the section is free), bounded waiting (no starvation).
- What does compare-and-swap do? :: Atomically sets a memory location to a new value only if it still holds the expected value, returning success or failure.
- Why is Peterson's algorithm unsafe on modern hardware as written? :: CPUs and compilers reorder memory operations; it needs memory barriers or sequentially consistent atomics.
- What is the ABA problem? :: A CAS succeeds because the value returned to its old value A, even though it changed in between (A to B to A), hiding a modification.

### Flashcards
- Race condition :: Bug where the outcome depends on the timing/interleaving of threads accessing shared data, at least one writing.
- Critical section :: Code that accesses shared state and must be executed by at most one thread at a time.
- Bounded waiting :: A limit exists on how many times others may enter the critical section after a thread requests entry.
- Test-and-set :: Atomic instruction that sets a flag and returns its previous value; basis of simple spinlocks.
- CAS loop pattern :: Read value, compute new value, CAS(expected=old, new); retry if another thread changed it.
- Peterson's algorithm :: Two-thread lock using flag[] and turn; each yields to the other; correct only with sequential consistency.
- volatile vs atomic in C++ :: volatile only prevents certain compiler optimizations; it provides no atomicity or inter-thread ordering. Use std::atomic.
- Lock-free vs wait-free :: Lock-free: some thread always makes progress (others may retry forever). Wait-free: every thread finishes in a bounded number of steps.
- Why a heavily shared atomic counter scales badly :: Every atomic RMW needs exclusive ownership of the cache line, so it bounces between cores; shard per thread and sum (LongAdder).

# OS 8: Mutex, semaphore, spinlock, monitors and condition variables
<!-- mins: 12 | tags: os, synchronization, mutex, semaphore -->

> [!TLDR]
> A **mutex** is a lock with an owner ("one at a time"). A **semaphore** is a counter with no owner ("at most N" or "signal that something happened"). A **condition variable** lets a thread sleep until shared state changes, always with a mutex and always in a `while` loop. **Spinlocks** busy-wait and only make sense for tiny critical sections on multicore. On Linux all of these sit on **futexes**: no syscall unless there is contention.

> [!DEF] Mutex
> A lock (short for "mutual exclusion") that at most one thread can hold at a time; a thread that tries to take a held mutex is put to sleep until the holder, and only the holder, releases it.

> [!DEF] Semaphore
> A synchronization object holding a non-negative count, with two atomic operations: wait (take one unit, sleeping if none is available) and signal (return one unit, waking a sleeper). Unlike a mutex it has no owner, so any thread may signal.
> *Example:* a semaphore initialised to 10 limits a pool to 10 simultaneous database connections.

> [!DEF] Condition variable
> A synchronization object that lets a thread sleep, while temporarily releasing a mutex, until another thread announces that some shared state may have changed; the woken thread must re-check that state itself.

> [!DEF] Spinlock
> A lock whose waiters keep retrying in a tight loop ("spinning") on the CPU instead of sleeping, which is fast when the lock is held only very briefly but wastes CPU otherwise.

## The problem

Atomic instructions are too low-level for everyday code. We want simple, safe tools: "only one at a time", "at most N at a time", and "wait until something is true". These are the mutex, the semaphore, and the condition variable.

## Intuition

> [!ANALOGY] Bathrooms, parking lots and waiting rooms
> - **Mutex**: the single key to a bathroom. Whoever holds the key goes in; only they can give it back.
> - **Counting semaphore**: a parking lot with N spaces and a display counter. Cars enter while the count is positive; anyone leaving increments it.
> - **Spinlock**: standing at the bathroom door repeatedly trying the handle instead of sitting down to wait.
> - **Condition variable**: a waiting room where you sleep until someone announces "the thing you wanted might be ready now, go check".

## Mutex

A mutex (mutual exclusion lock) has two operations: `lock()` and `unlock()`. If it is held, `lock()` blocks the caller (puts it to sleep) until it is released.

> [!KEY] Ownership
> Only the thread that locked a mutex may unlock it. This enables features like recursive mutexes, error checking, and **priority inheritance**.

```cpp
#include <mutex>

std::mutex m;
long balance = 100;

void withdraw(long amt) {
    std::lock_guard<std::mutex> g(m);  // locks now, unlocks at scope exit (RAII)
    if (balance >= amt) balance -= amt; // check-then-act is now atomic
}
```

> [!DEF] Futex (fast userspace mutex)
> A Linux kernel facility for building locks: the lock is an integer in ordinary memory, taken and released with atomic instructions in user mode, and the kernel is called only to put a thread to sleep on that address or wake it when there is contention.

On Linux, mutexes are built on **futexes**: the uncontended lock is a single atomic CAS in user space with no syscall; only contention enters the kernel to sleep.

```diagram
{"type":"flow","title":"Futex-based mutex: fast path vs slow path","gap":[180,92],"nodes":[
 {"id":"l","label":"lock()","kind":"actor","col":0,"row":0},
 {"id":"cas","label":"CAS state 0 → 1","sub":"user space, ~20 ns","col":1,"row":0,"hl":true},
 {"id":"in","label":"Got it","sub":"no syscall","col":2,"row":0},
 {"id":"mark","label":"Set state = 2","sub":"\"contended\"","col":1,"row":1},
 {"id":"fw","label":"futex(WAIT)","sub":"kernel: sleep on address","col":2,"row":1,"kind":"external"}],
 "edges":[{"from":"l","to":"cas"},{"from":"cas","to":"in","label":"was 0"},{"from":"cas","to":"mark","label":"was 1/2"},{"from":"mark","to":"fw"},{"from":"fw","to":"cas","label":"woken: retry","style":"dashed","bend":-30}],
 "caption":"Unlock is symmetric: atomically set 0; only if the old state was 2 (waiters) call futex(WAKE)."}
```

## Semaphore

A semaphore (Dijkstra) is an integer `S` with two atomic operations:

```text
wait(S)   / P / down:  S = S - 1; if S < 0, block this thread
signal(S) / V / up:    S = S + 1; if any thread is blocked, wake one
```

(Equivalent textbook form: wait blocks while S is 0, then decrements.)

- **Counting semaphore**: initial value N; limits concurrency to N (e.g. a pool of 10 DB connections).
- **Binary semaphore**: values 0 or 1; can be used for mutual exclusion, but more importantly for **signalling** between threads.

```diagram
{"type":"array","title":"Counting semaphore guarding 3 DB connections","rows":[{"label":"slots","cells":["free","free","free"]},{"label":"waiting","cells":["-"],"indices":false}],"note":"S = 3",
 "steps":[
  {"note":"S = 3: three connections free, nobody waiting."},
  {"rows":[{"label":"slots","cells":["T1","T2","T3"],"hl":[0,1,2]},{"label":"waiting","cells":["-"],"indices":false}],"note":"T1, T2, T3 each call wait(S): S goes 3 → 0. All three get a connection."},
  {"rows":[{"label":"slots","cells":["T1","T2","T3"]},{"label":"waiting","cells":["T4"],"bad":[0],"indices":false}],"note":"T4 calls wait(S): S = -1 < 0, so T4 blocks. A negative S counts the waiters."},
  {"rows":[{"label":"slots","cells":["T1","T2","T3"]},{"label":"waiting","cells":["T4","T5"],"bad":[0,1],"indices":false}],"note":"T5 calls wait(S): S = -2, two threads blocked."},
  {"rows":[{"label":"slots","cells":["T1","T4","T3"],"ok":[1]},{"label":"waiting","cells":["T5"],"bad":[0],"indices":false}],"note":"T2 finishes and calls signal(S): S = -1, and one waiter (T4) is woken and takes the slot. Any thread may signal; there is no owner."}]}
```

Signalling example: thread B must run step 2 only after thread A finishes step 1. Use semaphore `done = 0`. A does `step1(); signal(done);`. B does `wait(done); step2();`. A mutex cannot express this, because B would unlock something it never locked.

```diagram
{"type":"sequence","title":"Semaphore as a signal (done = 0)","actors":["Thread A","done","Thread B"],"gap":170,"reveal":true,"messages":[
 {"from":"Thread B","to":"done","label":"wait(done)","why":"B gets there first. done is 0, so B sleeps."},
 {"from":"Thread A","to":"Thread A","label":"step1()","why":"A does its work, unaware of B."},
 {"from":"Thread A","to":"done","label":"signal(done)","hl":true,"why":"done goes 0 → 1 and the sleeping B is woken. A never 'locked' anything."},
 {"from":"done","to":"Thread B","label":"wake, done = 0","why":"B consumes the signal and runs step2(), guaranteed after step1()."},
 {"note":"If A signals first, done stays at 1 and B's later wait returns immediately: semaphores remember.","over":["Thread A","Thread B"],"why":"Unlike condition variables, a semaphore signal with no waiter is not lost."}]}
```

## Mutex vs binary semaphore

| | Mutex | Binary semaphore |
|---|---|---|
| Purpose | Mutual exclusion (locking) | Signalling / resource counting |
| Ownership | Yes, only owner unlocks | No, any thread can signal |
| Priority inheritance | Possible | Not possible (no owner) |
| Recursive locking | Supported by recursive mutex | No |
| Typical bug if misused | Unlock from wrong thread is an error | Accidental extra signal silently lets two in |

> [!KEY] The one-liner
> "A mutex is a locking mechanism with ownership; a semaphore is a signalling mechanism with a count."

## Spinlock

A spinlock busy-waits in a loop (TAS/CAS) instead of sleeping.

- Good when: multicore, and the lock is held for a very short time (shorter than two context switches). Common inside the kernel, e.g. in interrupt handlers which cannot sleep.
- Bad when: single core (the holder cannot run while you spin, so you waste the whole slice), or long critical sections (burns CPU).
- Hybrid: many mutexes spin briefly and then sleep (adaptive mutex).

```diagram
{"type":"compare","title":"Spin or sleep?","cols":[
 {"title":"Spinlock","points":["Waiter burns CPU in a loop","No context switch, ~ns handoff","Allowed where sleeping is not (IRQ handlers)","Disaster on one core or long sections"],"verdict":"Hold time < ~2 context switches"},
 {"title":"Sleeping mutex","points":["Waiter blocks, CPU does other work","Wake-up costs µs (switch + cache)","Fine for long or unpredictable sections","Futex: free when uncontended"],"verdict":"Default choice in user space","hl":true}]}
```

## Priority inversion

> [!DEF] Priority inversion
> A scheduling failure in which a high-priority thread is effectively made to wait behind lower-priority work, because a low-priority thread holds a lock it needs and medium-priority threads keep that holder from running.

A low-priority thread L holds a lock that high-priority H needs. Medium-priority M, which does not need the lock, preempts L. Now H effectively waits for M. This happened on the Mars Pathfinder rover (1997), causing repeated system resets.

Fix: **priority inheritance**: while L holds a lock H wants, L temporarily runs at H's priority, so M cannot preempt it. Alternative: priority ceiling protocol.

```diagram
{"type":"timeline","title":"Priority inversion and the fix","lanes":["H (high)","M (medium)","L (low)"],"width":420,"unit":"ms","max":12,"tick":1,"spans":[],
 "steps":[
  {"spans":[{"lane":"L (low)","start":0,"end":2,"label":"L + lock"},{"lane":"H (high)","start":2,"end":3,"label":"H"},{"lane":"H (high)","start":3,"end":10,"label":"blocked on lock","kind":"idle","hl":true},{"lane":"L (low)","start":3,"end":4,"label":"L"},{"lane":"M (medium)","start":4,"end":9,"label":"M runs","kind":"bubble"},{"lane":"L (low)","start":9,"end":10,"label":"unlock"},{"lane":"H (high)","start":10,"end":12,"label":"H"}],"note":"Without inheritance: M (which never touches the lock) preempts L, so H waits for M. H is blocked for 7 ms."},
  {"spans":[{"lane":"L (low)","start":0,"end":2,"label":"L + lock"},{"lane":"H (high)","start":2,"end":3,"label":"H"},{"lane":"H (high)","start":3,"end":5,"label":"blocked","kind":"idle"},{"lane":"L (low)","start":3,"end":5,"label":"L at H prio","hl":true},{"lane":"H (high)","start":5,"end":7,"label":"H"},{"lane":"M (medium)","start":7,"end":12,"label":"M runs"}],"note":"With priority inheritance: L runs at H's priority while H waits, finishes its section, and H is blocked only 2 ms. M waits its turn."}]}
```

## Monitors

> [!DEF] Monitor
> A programming-language construct that bundles shared data with the only methods allowed to touch it, automatically running those methods under one lock and providing condition variables for waiting inside them.

A **monitor** is a language-level construct: an object whose methods run with mutual exclusion automatically, plus condition variables for waiting. Java's `synchronized` methods with `wait()`/`notify()` are a monitor. It prevents forgetting to lock or unlock.

## Condition variables

A condition variable lets a thread sleep until some condition on shared state may have become true. It is always used with a mutex.

- `wait(cv, mutex)`: atomically release the mutex and sleep; on wake-up, re-acquire the mutex before returning.
- `signal` / `notify_one`: wake one waiter. `broadcast` / `notify_all`: wake all.

```cpp
#include <mutex>
#include <condition_variable>

std::mutex m;
std::condition_variable cv;
bool ready = false;

void waiter() {
    std::unique_lock<std::mutex> lk(m);
    cv.wait(lk, [] { return ready; });  // loops: while (!ready) wait
    // ready is true and we hold m
}

void setter() {
    { std::lock_guard<std::mutex> g(m); ready = true; }
    cv.notify_one();
}
```

Always wait in a **loop** that rechecks the condition, because of:

- **Spurious wake-ups**: a thread may wake without a signal.
- **Mesa semantics**: the signalled thread is only made runnable; another thread may grab the mutex first and change the state. (Hoare semantics hand over the lock immediately, but almost no real system uses them.)

```diagram
{"type":"sequence","title":"cv.wait releases the mutex while sleeping","actors":["Waiter","m + cv","Setter"],"gap":170,"reveal":true,"messages":[
 {"from":"Waiter","to":"m + cv","label":"lock(m); ready? no","why":"The waiter checks the condition under the mutex: not ready yet."},
 {"from":"Waiter","to":"m + cv","label":"cv.wait: unlock m + sleep","hl":true,"why":"Atomically releases m and sleeps, so the setter can get in and no wake-up is missed in between."},
 {"from":"Setter","to":"m + cv","label":"lock(m); ready = true; unlock","why":"The setter changes the shared state under the same mutex."},
 {"from":"Setter","to":"m + cv","label":"notify_one()","why":"Wakes the waiter. It is only made runnable (Mesa semantics)."},
 {"from":"m + cv","to":"Waiter","label":"re-lock m, recheck ready","why":"Before wait returns, the waiter re-acquires m and the while loop rechecks the condition, which also handles spurious wake-ups."}]}
```

> [!KEY]
> Condition variables have no memory: a `signal` with no waiter is lost. Semaphores remember the count. That is why the condition is stored in a shared variable (`ready`) under the mutex.

## Reader-writer locks

When reads vastly outnumber writes, a **read-write lock** lets many readers hold it at once but writers exclusively (`std::shared_mutex`). Lesson 9 covers the fairness issues.

## Choosing a primitive

| Need | Use |
|---|---|
| Protect shared data | Mutex (with RAII guard) |
| Limit to N concurrent users | Counting semaphore |
| Wait until a state condition holds | Condition variable + mutex |
| Very short critical section in kernel or lock-free code | Spinlock / atomics |
| Many readers, rare writers | Read-write lock |

## Pitfalls

> [!PITFALL] `if` instead of `while`
> Using `if` instead of `while` around `cv.wait` breaks under spurious wake-ups and Mesa semantics.

> [!PITFALL] Lock hygiene
> - Forgetting to unlock on an exception path; use RAII (`lock_guard`, `unique_lock`) or `try/finally`.
> - Holding a lock while doing I/O or calling unknown callbacks: increases contention and risks deadlock.
> - Spinlocks on a single-core system or in user space with long sections.

> [!DEEP] Futexes, fair spinlocks and real-world lock design
> - **futex(WAIT, addr, val)** sleeps only if `*addr == val` at the moment the kernel checks, atomically with queueing the thread. That check closes the lost-wake-up window between "I saw the lock held" and "I went to sleep". Ulrich Drepper's paper *Futexes Are Tricky* (2004) derives the standard 3-state mutex (0 free, 1 locked, 2 locked with waiters) shown above, so unlock skips the `FUTEX_WAKE` syscall when nobody waits.
> - **Fairness**: a naive TAS spinlock lets the core closest to the cache line win repeatedly. **Ticket locks** (take a number, wait for "now serving") are FIFO; **MCS locks** make each waiter spin on its own cache line, avoiding the line bouncing. Linux's `qspinlock` (2015) is an MCS variant packed into 32 bits.
> - **Adaptive mutexes**: glibc `PTHREAD_MUTEX_ADAPTIVE_NP` and the kernel's `mutex` spin while the owner is *running on another CPU* (it will release soon) and sleep otherwise.
> - **Thundering herd**: `notify_all` wakes every waiter just to have all but one go back to sleep. Prefer `notify_one` when any single waiter can make progress; use `notify_all` when waiters wait for different conditions.
> - **Java**: `synchronized` uses a thin lock (CAS on the object header) that inflates to a heavyweight OS monitor under contention; biased locking was deprecated in JDK 15 and removed in JDK 18. `ReentrantLock` adds tryLock, timeouts and fairness.
> - **Semaphores in C++20**: `std::counting_semaphore<N>` and `std::binary_semaphore`; also `std::latch` and `std::barrier` for one-shot and cyclic rendezvous.

### Interview angle

> [!INTERVIEW] "Difference between mutex and semaphore?"
> A top-5 OS question. Hit: ownership, counting, signalling use case, priority inheritance. Follow-ups: "When would you use a spinlock?", "Why must `wait` be in a loop?", "What is priority inversion?" Bonus points for mentioning futexes (uncontended locks are cheap).

> [!REMEMBER]
> - Mutex = ownership + exclusion; semaphore = count + signalling; CV = sleep until state changes (with a mutex, in a while loop).
> - Spin only for tiny sections on multicore; otherwise sleep.
> - Priority inversion is fixed by priority inheritance; futexes make uncontended locks syscall-free.

### Check yourself
- Main differences between a mutex and a semaphore? :: Mutex has ownership and is for mutual exclusion; a semaphore is a counter with no owner, used for signalling or limiting N concurrent users.
- When is a spinlock better than a sleeping mutex? :: On multicore when the critical section is shorter than the cost of sleeping and waking (two context switches), or where sleeping is not allowed (interrupt handlers).
- Why must condition-variable waits be in a loop? :: Spurious wake-ups and Mesa semantics: another thread may change the state before the woken thread re-acquires the mutex.
- What is priority inversion and its standard fix? :: A high-priority thread waits on a lock held by a low-priority one that is preempted by a medium-priority thread; fix with priority inheritance.
- What does cv.wait do with the mutex? :: Atomically releases it and sleeps; re-acquires it before returning.

### Flashcards
- Mutex :: Lock with ownership; lock blocks if held; only the owner unlocks.
- Counting semaphore :: Integer with wait (decrement, block if unavailable) and signal (increment, wake one); limits concurrency to N.
- Binary semaphore vs mutex :: Semaphore has no ownership and can be signalled by any thread; used for signalling. Mutex is owner-based locking.
- Spinlock :: Lock that busy-waits instead of sleeping; good for very short sections on multicore.
- Futex :: Linux fast userspace mutex: uncontended lock/unlock is an atomic op in user space; kernel only involved under contention.
- Monitor :: Object whose methods run under automatic mutual exclusion, with condition variables; e.g. Java synchronized with wait/notify.
- Mesa semantics :: A signal only makes the waiter runnable; it must recheck the condition after reacquiring the lock.
- Priority inheritance :: Lock holder temporarily inherits the priority of the highest-priority waiter to prevent priority inversion.
- Futex 3-state mutex :: 0 = free, 1 = locked, 2 = locked with waiters; unlock calls FUTEX_WAKE only if the old state was 2.
- Ticket lock vs TAS spinlock :: Ticket lock serves waiters FIFO (fair); plain test-and-set lets whoever wins the cache line race go first (unfair).

# OS 8b: Atomics, memory ordering and the memory model
<!-- mins: 14 | tags: os, concurrency, memory-model, atomics -->

> [!TLDR]
> Compilers and CPUs **reorder** memory operations for speed; a single thread can't tell, but other threads can. A **memory model** says which reorderings are visible. Locks hide all of this; once you use atomics or lock-free code you must pick an ordering: `seq_cst` (simple, slowest), **acquire/release** (the workhorse for publishing data) or `relaxed` (counters only). Programs with no data races behave as if sequentially consistent.

> [!DEF] Memory model
> The rules of a programming language or CPU that say which values a read may return when several threads access memory, in other words which reorderings of memory operations other threads are allowed to observe.

> [!DEF] Sequential consistency (SC)
> The most intuitive memory model: every run behaves as if all threads' memory operations were interleaved into one single order that keeps each thread's operations in program order.

> [!DEF] Data race
> Two threads accessing the same memory location at the same time without synchronization, where at least one access is a write and they are not both atomic. In C++ this is undefined behaviour.

> [!DEF] Acquire-release ordering
> A pair of memory-ordering rules for atomics: a release store keeps all earlier memory operations before it, an acquire load keeps all later ones after it, so a thread whose acquire load sees a released value also sees everything written before that release.

## The problem

This looks correct and is not:

```cpp
int data = 0;
bool ready = false;          // plain bool: a data race

void producer() { data = 42; ready = true; }
void consumer() { while (!ready) {} assert(data == 42); }   // can fail, or spin forever
```

The compiler may hoist `ready` out of the loop (spin forever) or reorder the two stores. An ARM CPU may make `ready = true` visible to another core before `data = 42`. Every step is legal for a single thread, because a single thread cannot observe the difference.

## The intuition

> [!DEF] Store buffer
> A small queue inside each CPU core that holds the core's recent writes until they are copied into the shared cache, letting the core continue without waiting; while a write sits there, other cores cannot see it yet.

> [!ANALOGY] Notebooks and a notice board
> Each core writes into its own notebook first (the **store buffer**) and copies entries to the shared notice board (cache/memory) a little later, not necessarily in order. Reading is done from the notice board, except that you can always see your own notebook. Two people can each write "I'm going in" in their notebooks, both look at the board, see nothing, and both go in.

```diagram
{"type":"flow","title":"Why another core can see your writes late or out of order","gap":[180,96],"nodes":[
 {"id":"c0","label":"Core 0","sub":"x = 1, then reads y → 0","col":0,"row":0},
 {"id":"sb0","label":"Store buffer 0","sub":"x = 1 (pending)","kind":"queue","col":0,"row":1,"hl":true},
 {"id":"l","label":"Coherent caches","sub":"x = 0, y = 0 (still)","kind":"store","col":1,"row":2},
 {"id":"sb1","label":"Store buffer 1","sub":"y = 1 (pending)","kind":"queue","col":2,"row":1,"hl":true},
 {"id":"c1","label":"Core 1","sub":"y = 1, then reads x → 0","col":2,"row":0}],
 "edges":[{"from":"c0","to":"sb0","label":"store"},{"from":"sb0","to":"l","label":"drains later","style":"dashed"},
 {"from":"c1","to":"sb1","label":"store"},{"from":"sb1","to":"l","label":"drains later","style":"dashed"}],
 "caption":"Caches are coherent, but each core's load can overtake its own buffered store, so both cores read 0."}
```

## How it works

Three layers can reorder your memory operations:

1. **Compiler**: moves, merges or deletes loads and stores that look independent (hoisting `ready` out of a loop).
2. **CPU core**: out-of-order execution and the store buffer; on ARM and POWER, loads and stores to different addresses can become visible in almost any order.
3. **Memory system**: caches are *coherent* (all cores agree on the order of writes to **one** location) but coherence says nothing about the order between **different** locations.

> [!KEY] Sequential consistency (Lamport, 1979)
> The intuitive model: the result is as if all threads' operations were interleaved into one global order that respects each thread's program order. No mainstream CPU gives you this for free; languages give it to you **only** for race-free programs.

Hardware differs in how far it departs from SC:

```diagram
{"type":"matrix","title":"Litmus tests: is the surprising outcome possible?","rows":["SB: r1 = r2 = 0","MP: flag, stale data"],"cols":["SC","x86","ARM"],
 "values":[["no","YES","YES"],["no","no","YES"]],"hl":[[0,1],[1,2]],
 "caption":"Store buffering (SB) breaks even on x86; message passing (MP) breaks only on weaker hardware like ARM, so 'works on my laptop' proves nothing."}
```

- **SB (store buffering)**: `x = y = 0`; T0: `x = 1; r1 = y`; T1: `y = 1; r2 = x`. Under SC at least one read sees 1. On x86 both can read 0, because each load overtakes its own buffered store. This is exactly why Peterson's algorithm (lesson 7) breaks.
- **MP (message passing)**: T0: `data = 42; flag = 1`; T1: `r1 = flag; r2 = data`. Seeing `flag == 1` but `data == 0` is impossible on x86 (TSO keeps store→store and load→load order) and possible on ARM.

## The C++ (and Java) answer: atomics with orderings

Make the flag `std::atomic` and say what ordering you need:

| Ordering | Guarantee | Typical use | Cost on x86 / ARM |
|---|---|---|---|
| `relaxed` | Atomic, no ordering with other variables | Statistics counters, reference counts (increment) | Plain op / plain op |
| `release` (store) | Earlier reads/writes cannot move after it | Publishing data: "it's ready" | Plain store / `stlr` |
| `acquire` (load) | Later reads/writes cannot move before it | Consuming published data | Plain load / `ldar` |
| `acq_rel` | Both, for read-modify-write | Lock implementations, CAS | `lock` prefix / `ldaxr`/`stlxr` |
| `seq_cst` (default) | Acquire/release plus one global order of all seq_cst ops | When in doubt; Dekker/Peterson-style code | Store needs `xchg`/`mfence` / `stlr` + `ldar` |

> [!DEF] Happens-before
> A guaranteed ordering between two operations in a concurrent program: if A happens-before B, then B is guaranteed to see the effects of A. It comes from program order within a thread plus synchronization between threads (locks, release/acquire pairs, thread start and join).

> [!KEY] Release/acquire = "publish then subscribe"
> If thread B's **acquire** load reads the value written by thread A's **release** store, then everything A did before the release *happens-before* everything B does after the acquire. That one rule is how mutexes, queues and futures publish data safely.

```diagram
{"type":"sequence","title":"Release/acquire publishes data","actors":["Producer","memory","Consumer"],"gap":170,"reveal":true,"messages":[
 {"from":"Producer","to":"memory","label":"data = 42 (plain)","why":"An ordinary write. On its own, nobody is guaranteed to see it."},
 {"from":"Producer","to":"memory","label":"ready.store(true, release)","hl":true,"why":"Release: all earlier writes (data = 42) must be visible before this store is."},
 {"from":"memory","to":"Consumer","label":"ready.load(acquire) == true","hl":true,"why":"Acquire: having read the released value, nothing later in this thread may be hoisted above this load."},
 {"from":"memory","to":"Consumer","label":"read data → 42, guaranteed","why":"The release store synchronizes-with the acquire load, so data = 42 happens-before this read."}]}
```

## In code

```cpp
#include <atomic>
#include <cassert>
#include <thread>

int data = 0;                          // plain variable, published via `ready`
std::atomic<bool> ready{false};

void producer() {
    data = 42;                                         // 1. write payload
    ready.store(true, std::memory_order_release);      // 2. publish: 1 cannot move below this
}

void consumer() {
    while (!ready.load(std::memory_order_acquire)) {}  // 3. subscribe: later reads cannot move above
    assert(data == 42);                                // 4. guaranteed by release/acquire pairing
}

std::atomic<long> hits{0};
void count_hit() { hits.fetch_add(1, std::memory_order_relaxed); }  // only the total matters

int main() { std::thread a(producer), b(consumer); a.join(); b.join(); }
```

Double-checked locking, done right (C++11 also gives you `std::call_once` and thread-safe function-local statics, which are simpler):

```cpp
std::atomic<Widget*> inst{nullptr};
std::mutex m;

Widget* get() {
    Widget* p = inst.load(std::memory_order_acquire);   // fast path, no lock
    if (!p) {
        std::lock_guard<std::mutex> g(m);
        p = inst.load(std::memory_order_relaxed);       // re-check under the lock
        if (!p) { p = new Widget(); inst.store(p, std::memory_order_release); }
    }
    return p;   // acquire/release ensures the Widget's fields are fully constructed
}
```

> [!KEY] Java in one paragraph
> A Java `volatile` write/read behaves like a seq_cst store/load: it publishes everything before it (happens-before), and it is never cached in a register. `synchronized` exit/entry and `Thread.start`/`join` are also happens-before edges. `final` fields are safely visible after the constructor, provided `this` did not escape. `AtomicInteger.lazySet` / `setRelease` are release stores.

## False sharing: correct but slow

> [!DEF] False sharing
> A performance problem in which threads on different cores write to different variables that happen to share one cache line (the 64-byte unit caches move around), so the line keeps bouncing between the cores as if the data were shared.

Coherence works per **cache line** (64 bytes on x86). Two threads updating *different* variables that sit on the same line force the line to bounce between cores on every write.

```diagram
{"type":"array","title":"One 64-byte cache line, two unrelated counters","rows":[{"label":"line","cells":["a (T0)","b (T1)","...","...","...","...","...","..."],"hl":[0],"bad":[1]}],
 "steps":[
  {"note":"T0 increments a and T1 increments b. Logically independent, but they share one cache line."},
  {"rows":[{"label":"line","cells":["a (T0)","b (T1)","...","...","...","...","...","..."],"bad":[0],"hl":[1]}],"note":"Every write must take exclusive ownership of the whole line, invalidating the other core's copy: the line ping-pongs, 10x slower or worse."},
  {"rows":[{"label":"line 1","cells":["a (T0)","pad","pad","pad","pad","pad","pad","pad"],"ok":[0]},{"label":"line 2","cells":["b (T1)","pad","pad","pad","pad","pad","pad","pad"],"ok":[0]}],"note":"Fix: alignas(64) or std::hardware_destructive_interference_size so each hot variable gets its own line."}]}
```

## Pitfalls

> [!PITFALL] "Atomic means ordered"
> `memory_order_relaxed` operations are atomic but impose no ordering on other memory. A relaxed flag cannot publish data.

> [!PITFALL] Testing on x86 only
> x86 is strongly ordered (TSO), so code with a missing acquire/release often works on your laptop and fails on ARM servers (AWS Graviton, Apple silicon). The compiler can still break it on x86 too.

> [!PITFALL] Mixing atomic and plain access
> Reading a shared variable non-atomically while another thread writes it is a data race, i.e. undefined behaviour in C++, even if "it's just an int".

> [!DEEP] The theory that makes this tractable
> - **DRF-SC** (Adve and Hill, 1990): if a program has no data races under SC executions, every execution is SC. C++11 (Boehm and Adve, PLDI 2008) and Java (JSR-133, 2004) are built on this contract: race-free code gets intuitive semantics; racy code gets undefined behaviour (C++) or weak but type-safe semantics (Java).
> - **x86-TSO** (Sewell, Owens et al., CACM 2010) formalized x86 as "SC plus a FIFO store buffer per core". The only visible reordering is a store followed by a load to a different address; `mfence` or any `lock`-prefixed instruction drains the buffer. That is why a seq_cst store compiles to `xchg` on x86.
> - **Fences** (`std::atomic_thread_fence`) order surrounding relaxed operations without a specific variable. The Linux kernel uses its own model (LKMM): `smp_mb()`, `smp_store_release()`, `smp_load_acquire()`, and `READ_ONCE`/`WRITE_ONCE` to stop the compiler tearing or fusing accesses.
> - **RCU** (read-copy-update) exploits ordering: readers take no lock at all (just a dependent pointer load); writers publish a new copy with a release store and free the old one after a *grace period* in which every CPU has passed a quiescent state. It is why Linux routing tables and many kernel lists scale to hundreds of cores.
> - `memory_order_consume` (dependency ordering) was effectively unimplementable and compilers treat it as acquire; it is deprecated in C++26.

> [!REMEMBER]
> - Compilers and CPUs reorder; only atomics, fences and locks constrain what other threads see.
> - Publish with a release store, read with an acquire load; use relaxed only for counters.
> - Race-free programs behave sequentially consistent (DRF-SC); racy C++ is undefined behaviour.

### Check yourself
- Why can a plain `bool ready` flag fail to publish `data` to another thread? :: The compiler and CPU may reorder the stores (or hoist the load), and on weak hardware the flag can become visible before the data; it is also a data race.
- What does release/acquire guarantee? :: If an acquire load reads the value of a release store, everything before the release happens-before everything after the acquire.
- Which reordering does x86 allow, and what does that break? :: A later load may pass an earlier store (store buffer); it breaks Dekker/Peterson-style "flag then check" mutual exclusion without a full fence.
- When is memory_order_relaxed correct? :: When only the atomic variable's own value matters, such as a statistics counter, and no other data is published through it.
- What is false sharing and how do you fix it? :: Independent variables on the same cache line cause it to bounce between cores on writes; pad or align hot variables to separate lines.

### Flashcards
- Memory model :: The rules for which values a read may return in a multithreaded program, i.e. which reorderings other threads can observe.
- Sequential consistency :: All operations appear in one global interleaving that respects each thread's program order.
- x86-TSO :: x86's model: SC plus a per-core FIFO store buffer, so only store→load reordering is visible.
- Release store / acquire load :: Release keeps earlier accesses before it; acquire keeps later accesses after it; together they publish data safely.
- DRF-SC :: Data-race-free programs have only sequentially consistent executions; the contract behind the C++ and Java memory models.
- False sharing :: Different variables on one cache line make cores fight over the line; fix with padding/alignment to 64 bytes.
- Java volatile :: Visibility plus ordering (happens-before) like a seq_cst atomic; still not atomic for `++`.
- Store buffering litmus test :: x=1; r1=y || y=1; r2=x; r1 = r2 = 0 is allowed on x86 and ARM, forbidden under SC.

# OS 9: Classic synchronization problems
<!-- mins: 13 | tags: os, synchronization, producer-consumer -->

> [!TLDR]
> Three problems cover most real coordination: **producer-consumer** (bounded queues, thread pools: two waits, full and empty), **readers-writers** (many readers or one writer, with a starvation trade-off), and **dining philosophers** (deadlock when grabbing several locks, fixed by global lock ordering). Be ready to code a blocking queue with a mutex and two condition variables.

> [!DEF] Producer-consumer problem (bounded buffer)
> The coordination problem of letting producer threads add items to a fixed-size shared buffer while consumer threads remove them, so that producers wait when it is full, consumers wait when it is empty, and the buffer is never corrupted.

> [!DEF] Readers-writers problem
> The coordination problem of shared data that many threads only read and some modify: any number of readers may access it together, but a writer needs it exclusively, and the policy must decide who waits so neither side starves.

> [!DEF] Dining philosophers problem
> A classic puzzle in which five philosophers around a table each need the two chopsticks shared with their neighbours to eat; if everyone picks up one chopstick and waits for the other, nobody ever eats. It models threads that each need several locks.

## Why these problems matter

Three classic problems capture almost every real coordination pattern: **producer-consumer** (queues, pipelines, thread pools), **readers-writers** (caches, config, databases), and **dining philosophers** (deadlock when acquiring multiple locks). Interviewers ask you to code the first and reason about the others.

## 1. Producer-consumer (bounded buffer)

Producers put items into a fixed-size buffer; consumers remove them.

Constraints:

- Producer must wait if the buffer is full.
- Consumer must wait if the buffer is empty.
- Buffer updates must be mutually exclusive.

> [!ANALOGY] The restaurant pass
> A restaurant pass has room for 5 plates. Cooks wait if it is full; waiters wait if it is empty.

```diagram
{"type":"array","title":"Bounded buffer of 5 (circular)","rows":[{"label":"buf","cells":["·","·","·","·","·"]}],"pointers":[{"at":0,"label":"in, out"}],
 "steps":[
  {"note":"Empty: full = 0, empty = 5. A consumer calling wait(full) would sleep now."},
  {"rows":[{"label":"buf","cells":["A","B","C","·","·"],"hl":[0,1,2]}],"pointers":[{"at":0,"label":"out"},{"at":3,"label":"in"}],"note":"Producer inserts A, B, C: each does wait(empty), insert, signal(full). full = 3, empty = 2."},
  {"rows":[{"label":"buf","cells":["·","B","C","·","·"],"dim":[0]}],"pointers":[{"at":1,"label":"out"},{"at":3,"label":"in"}],"note":"Consumer takes A: wait(full), remove, signal(empty). full = 2, empty = 3."},
  {"rows":[{"label":"buf","cells":["F","B","C","D","E"],"hl":[3,4,0]}],"pointers":[{"at":1,"label":"in, out"}],"note":"Producer adds D, E, then F wraps around to slot 0. full = 5, empty = 0: the buffer is full."},
  {"rows":[{"label":"buf","cells":["F","B","C","D","E"],"bad":[1]}],"pointers":[{"at":1,"label":"in, out"}],"note":"Producer wants to add G: wait(empty) blocks because empty = 0. It sleeps, holding nothing."},
  {"rows":[{"label":"buf","cells":["F","G","C","D","E"],"ok":[1]}],"pointers":[{"at":2,"label":"in, out"}],"note":"Consumer takes B and signals empty, waking the producer, which writes G into slot 1."}]}
```

### Semaphore solution

```text
semaphore mutex = 1       // protects the buffer
semaphore empty = N       // free slots
semaphore full  = 0       // filled slots

producer:                         consumer:
  item = produce()                  wait(full)
  wait(empty)                       wait(mutex)
  wait(mutex)                       item = remove()
  insert(item)                      signal(mutex)
  signal(mutex)                     signal(empty)
  signal(full)                      consume(item)
```

Critical ordering detail: `wait(empty)` must come **before** `wait(mutex)`. If a producer took the mutex first and then blocked on `empty` (buffer full), no consumer could ever get the mutex to free a slot: **deadlock**.

```diagram
{"type":"sequence","title":"The wrong order deadlocks (buffer full)","actors":["Producer","mutex","Consumer"],"gap":170,"reveal":true,"messages":[
 {"from":"Producer","to":"mutex","label":"wait(mutex) ✓","why":"The buggy producer takes the mutex first."},
 {"from":"Producer","to":"Producer","label":"wait(empty) → sleeps","hl":true,"why":"The buffer is full, so it sleeps... still holding the mutex."},
 {"from":"Consumer","to":"mutex","label":"wait(full) ✓, wait(mutex) ✗","why":"The consumer could free a slot, but first needs the mutex, which the sleeping producer holds."},
 {"note":"Each waits for the other forever: deadlock. Acquire the counting semaphore first, the mutex last.","over":["Producer","Consumer"],"why":"Rule: never block on a condition while holding the lock that the other side needs (CV wait avoids this by releasing the mutex)."}]}
```

### C++17 solution with mutex and condition variables

```cpp
#include <mutex>
#include <condition_variable>
#include <queue>

template <typename T>
class BoundedBuffer {
    std::queue<T> q;
    const size_t cap;
    std::mutex m;
    std::condition_variable notFull, notEmpty;
public:
    explicit BoundedBuffer(size_t c) : cap(c) {}

    void put(T item) {
        std::unique_lock<std::mutex> lk(m);
        notFull.wait(lk, [&] { return q.size() < cap; });  // sleep while full
        q.push(std::move(item));
        lk.unlock();                 // release before notifying (optional, avoids a wasted wake)
        notEmpty.notify_one();       // a consumer may proceed
    }

    T take() {
        std::unique_lock<std::mutex> lk(m);
        notEmpty.wait(lk, [&] { return !q.empty(); });     // sleep while empty
        T item = std::move(q.front());
        q.pop();
        lk.unlock();
        notFull.notify_one();        // a producer may proceed
        return item;
    }
};
```

Why two condition variables: producers and consumers wait for different conditions; one CV with `notify_one` could wake the wrong kind of thread and stall. With a single CV you would need `notify_all`.

> [!DEF] Backpressure
> A flow-control mechanism in which a slow downstream stage makes upstream stages slow down (for example by blocking them when a bounded queue is full), instead of letting unprocessed work pile up without limit.

> [!KEY]
> This is exactly Java's `ArrayBlockingQueue` and the core of every thread pool's task queue. A bounded queue is also **backpressure**: when consumers fall behind, producers slow down instead of exhausting memory.

## 2. Readers-writers

Many threads read shared data; some write it. Multiple readers can safely read together; a writer needs exclusive access.

### First readers-writers solution (readers preference)

```text
semaphore rw = 1          // held by a writer, or by the group of readers
semaphore mutex = 1       // protects read_count
int read_count = 0

writer:                         reader:
  wait(rw)                        wait(mutex)
  write()                         read_count++
  signal(rw)                      if read_count == 1: wait(rw)   // first reader locks out writers
                                  signal(mutex)
                                  read()
                                  wait(mutex)
                                  read_count--
                                  if read_count == 0: signal(rw) // last reader lets writers in
                                  signal(mutex)
```

Problem: if readers keep arriving, `read_count` never reaches 0 and **writers starve**.

Variants:

- **Writers preference**: once a writer is waiting, new readers are blocked. Now readers can starve.
- **Fair (FIFO)**: add a "turnstile" semaphore that everyone passes through in arrival order, so a waiting writer blocks later readers but not earlier ones.

```diagram
{"type":"timeline","title":"Readers preference vs fair (W arrives at t = 1)","lanes":["R1","R2","R3","W"],"width":420,"unit":"ms","max":12,"tick":1,"spans":[],
 "steps":[
  {"spans":[{"lane":"R1","start":0,"end":4,"label":"read"},{"lane":"R2","start":2,"end":7,"label":"read"},{"lane":"R3","start":5,"end":10,"label":"read"},{"lane":"W","start":1,"end":10,"label":"waiting","kind":"idle","hl":true},{"lane":"W","start":10,"end":12,"label":"write"}],"note":"Readers preference: new readers keep overlapping, read_count never hits 0, and W waits 9 ms. With a steady stream it would wait forever."},
  {"spans":[{"lane":"R1","start":0,"end":4,"label":"read"},{"lane":"R2","start":2,"end":4,"label":"queued","kind":"idle"},{"lane":"W","start":1,"end":4,"label":"waiting","kind":"idle"},{"lane":"W","start":4,"end":6,"label":"write","hl":true},{"lane":"R2","start":6,"end":10,"label":"read"},{"lane":"R3","start":5,"end":6,"label":"q","kind":"idle"},{"lane":"R3","start":6,"end":10,"label":"read"}],"note":"Fair (turnstile): R2 and R3 arrived after W, so they queue behind it. W writes once R1 finishes, then R2 and R3 read together."}]}
```

> [!DEF] Read-write lock (shared mutex)
> A lock with two modes: shared mode, which any number of readers can hold at once, and exclusive mode, which a single writer holds with no readers present.

In practice: `std::shared_mutex`, Java `ReentrantReadWriteLock` (with optional fairness), `pthread_rwlock`. Also consider alternatives like RCU (read-copy-update) in the Linux kernel or copy-on-write snapshots, where readers take no lock at all.

> [!PITFALL] Read-write locks are not automatically faster
> Every reader still does an atomic update on the shared reader count, so with short read sections and many cores the lock's cache line becomes the bottleneck. Measure against a plain mutex; for read-mostly data, consider RCU, seqlocks or immutable snapshots.

## 3. Dining philosophers

Five philosophers sit at a round table with one chopstick between each pair. To eat, a philosopher needs both the left and right chopstick.

Naive solution: each picks up left, then right. If all pick up their left at the same time, each waits forever for the right: **deadlock** (circular wait).

```text
      P0
   c4    c0
 P4        P1
  c3      c1
   P3  c2  P2
Each Pi needs c(i-1 mod 5) and c(i). All grab left -> circle of waits.
```

```diagram
{"type":"graph","title":"Dining philosophers as a resource graph","nodes":[
 {"id":"P0","x":2.5,"y":0},{"id":"c0","x":3.97,"y":0.48},{"id":"P1","x":4.88,"y":1.73},{"id":"c1","x":4.88,"y":3.27},{"id":"P2","x":3.97,"y":4.52},
 {"id":"c2","x":2.5,"y":5},{"id":"P3","x":1.03,"y":4.52},{"id":"c3","x":0.12,"y":3.27},{"id":"P4","x":0.12,"y":1.73},{"id":"c4","x":1.03,"y":0.48}],
 "edges":[],
 "steps":[
  {"edges":[{"from":"c4","to":"P0","directed":true},{"from":"c0","to":"P1","directed":true},{"from":"c1","to":"P2","directed":true},{"from":"c2","to":"P3","directed":true},{"from":"c3","to":"P4","directed":true}],"note":"Everyone grabs the left chopstick at once. Arrow c → P means 'held by'."},
  {"edges":[{"from":"c4","to":"P0","directed":true,"hl":true},{"from":"c0","to":"P1","directed":true,"hl":true},{"from":"c1","to":"P2","directed":true,"hl":true},{"from":"c2","to":"P3","directed":true,"hl":true},{"from":"c3","to":"P4","directed":true,"hl":true},{"from":"P0","to":"c0","directed":true,"style":"dashed","hl":true},{"from":"P1","to":"c1","directed":true,"style":"dashed","hl":true},{"from":"P2","to":"c2","directed":true,"style":"dashed","hl":true},{"from":"P3","to":"c3","directed":true,"style":"dashed","hl":true},{"from":"P4","to":"c4","directed":true,"style":"dashed","hl":true}],"hl":["P0","P1","P2","P3","P4"],"note":"Each now requests (dashed P → c) the right chopstick, held by a neighbour. The arrows form one cycle: deadlock."},
  {"edges":[{"from":"c0","to":"P1","directed":true},{"from":"c1","to":"P2","directed":true},{"from":"c2","to":"P3","directed":true},{"from":"c3","to":"P4","directed":true},{"from":"c4","to":"P4","directed":true,"hl":true},{"from":"P0","to":"c0","directed":true,"style":"dashed"},{"from":"P1","to":"c1","directed":true,"style":"dashed"},{"from":"P2","to":"c2","directed":true,"style":"dashed"},{"from":"P3","to":"c3","directed":true,"style":"dashed"}],"done":["P4"],"note":"Fix with ordering: always take the lower-numbered chopstick first. P0 needs c0 and c4, so it reaches for c0 first and waits holding nothing. c4 stays free, P4 gets both and eats. No cycle."}]}
```

Solutions:

1. **Resource ordering**: number the chopsticks; always pick up the lower-numbered one first. P0, who sits between c4 and c0, then reaches for c0 first instead of c4, so the circle of "left first" breaks. This is the standard real-world fix: **global lock ordering**.
2. **Limit diners**: allow at most 4 philosophers to try at once (a counting semaphore of 4); one always gets both.
3. **Atomic pickup**: pick up both chopsticks only if both are free (check under a mutex, else wait on a condition variable). Classic monitor solution; can still starve a philosopher unless made fair.
4. **Asymmetry**: odd philosophers pick left first, even pick right first.

Each fix breaks one Coffman condition (lesson 10).

## Other patterns worth knowing

> [!DEF] Barrier
> A synchronization point that a fixed group of threads must all reach before any of them may continue past it.
> *Example:* 8 worker threads each finish one phase of a simulation, wait at the barrier, then all start the next phase together.

- **Sleeping barber**: a barber sleeps when no customers; waiting room with limited chairs. It is producer-consumer with a bounded queue and dropping when full.
- **Barrier**: N threads wait until all have reached a point (`std::barrier` in C++20, `CyclicBarrier` in Java).
- **Print in order / alternating threads**: two threads print odd and even numbers alternately. Solve with two semaphores or a mutex + CV + turn variable. A frequent coding-round question.

> [!TRY]
> Write the odd/even printer with two `std::binary_semaphore`s (C++20): `odd` starts at 1, `even` at 0. The odd thread does `odd.acquire(); print; even.release();` and vice versa. Then rewrite it with one mutex, one CV and an `int turn`.

## Pitfalls

> [!PITFALL] Classic-problem traps
> - Wrong semaphore order in producer-consumer (mutex before empty/full) causes deadlock.
> - Using `notify_one` on a shared CV for two kinds of waiters can wake the wrong type.
> - Holding the lock while producing or consuming the item (expensive work) kills concurrency; hold it only for the buffer operation.
> - Forgetting the starvation side of readers-writers.

> [!DEEP] How production systems solve these
> - **Lock-free queues**: the Michael-Scott queue (PODC 1996) uses CAS on head and tail pointers and underlies Java's `ConcurrentLinkedQueue`. Single-producer/single-consumer ring buffers need no CAS at all, only acquire/release on the two indices; LMAX's **Disruptor** (2011) pre-allocates a ring and pads indices against false sharing to move ~millions of messages per second per thread.
> - **Work stealing**: thread pools such as Java's ForkJoinPool, Go's scheduler, Tokio and Rayon give each worker its own deque (Chase-Lev, 2005): the owner pushes/pops at one end without contention, idle workers steal from the other end.
> - **Seqlocks** (readers-writers without reader writes): the writer increments a sequence number before and after writing (odd = in progress); readers read the sequence, copy the data, re-read the sequence and retry if it changed or was odd. Linux uses this for the timekeeping data read by `clock_gettime` in the vDSO.
> - **Channels** (Go, Rust `mpsc`, Kotlin) are bounded producer-consumer queues with the CSP model (Hoare, 1978): "share memory by communicating". An unbuffered Go channel is a rendezvous: sender and receiver meet.
> - **Dining philosophers in databases**: row locks acquired in different orders by two transactions deadlock; databases detect the cycle in a wait-for graph and abort one transaction (lesson 10).

### Interview angle

> [!INTERVIEW] What they want
> "Implement a blocking queue" or "producer-consumer" is a real coding question at many companies: write the CV version cleanly, explain why `while`/predicate waits, why two CVs. For readers-writers, explain the starvation trade-off. For dining philosophers, the answer they want is lock ordering, then link it to deadlock prevention.

> [!REMEMBER]
> - Producer-consumer: mutex = 1, empty = N, full = 0; take the counting semaphore before the mutex.
> - Readers-writers: readers preference starves writers, writers preference starves readers; a turnstile makes it fair.
> - Dining philosophers: deadlock from circular wait; fix with a global lock order.

### Check yourself
- In the semaphore producer-consumer, what are the three semaphores and initial values? :: mutex = 1, empty = N (free slots), full = 0 (filled slots).
- Why must a producer wait on `empty` before `mutex`? :: If it holds the mutex and blocks on a full buffer, no consumer can acquire the mutex to make space: deadlock.
- What starvation risk does the first readers-writers solution have? :: Writers starve if readers keep arriving so read_count never drops to 0.
- Name two ways to prevent deadlock in dining philosophers. :: Global ordering of chopsticks (lower number first), allowing at most 4 to sit, picking both atomically, or odd/even asymmetry.

### Flashcards
- Producer-consumer constraints :: Producer waits when full, consumer waits when empty, buffer access mutually exclusive.
- Why two condition variables in a bounded buffer :: Producers wait for not-full and consumers for not-empty; separate CVs ensure notify_one wakes the right kind.
- Readers-writers first solution :: First reader locks writers out, last reader lets them in; readers preferred so writers can starve.
- Writers-preference readers-writers :: New readers blocked once a writer waits; readers can starve.
- Dining philosophers deadlock cause :: Every philosopher holds the left chopstick and waits for the right: circular wait.
- Resource ordering fix :: Acquire locks in a global fixed order (lowest number first) so a cycle of waits is impossible.
- Blocking queue in Java :: ArrayBlockingQueue / LinkedBlockingQueue implement bounded producer-consumer.
- Seqlock :: Writer bumps a sequence counter before and after writing; readers retry if the counter changed or was odd; readers never write shared state.

# OS 10: Deadlock
<!-- mins: 14 | tags: os, deadlock, bankers-algorithm -->

> [!TLDR]
> Deadlock = a set of threads each waiting for something another one holds; nothing crashes, everything hangs. It needs all four **Coffman conditions** (mutual exclusion, hold and wait, no preemption, circular wait); break one and it cannot happen. In real code that means **global lock ordering**; in exams it means the **Banker's algorithm** (safe sequences) and cycle detection in a wait-for graph.

> [!DEF] Deadlock
> A permanent standstill in which every thread (or process, or transaction) in a group is blocked waiting for a resource that another member of the same group holds, so none of them can ever proceed.
> *Example:* thread 1 holds lock A and waits for B while thread 2 holds B and waits for A.

> [!DEF] Coffman conditions
> The four conditions that must all hold at once for deadlock to be possible: mutual exclusion (a resource can be held by only one thread), hold and wait, no preemption (resources cannot be taken away), and circular wait.

> [!DEF] Safe state
> In deadlock avoidance, a resource-allocation state from which there is at least one order (a safe sequence) in which every process can obtain its maximum remaining need, finish and release its resources.

> [!DEF] Banker's algorithm
> A deadlock-avoidance algorithm: each process declares its maximum need in advance, and the system grants a request only if pretending to grant it still leaves a safe state; otherwise the requester waits.

## The problem

A set of threads is **deadlocked** when each is waiting for a resource held by another in the set, so none can ever proceed. No crash, no error: the program just hangs.

## Intuition

> [!ANALOGY] Gridlock at a four-way intersection
> Four cars each enter and each waits for the car on its right to move. Every car holds a piece of road and wants the next piece. Nobody moves forever.

## The four Coffman conditions

Deadlock can occur **only if all four** hold simultaneously:

1. **Mutual exclusion**: at least one resource is non-shareable.
2. **Hold and wait**: a thread holds at least one resource while waiting for another.
3. **No preemption**: resources cannot be forcibly taken away; only released voluntarily.
4. **Circular wait**: a cycle T1 -> T2 -> ... -> Tn -> T1 where each waits for a resource held by the next.

> [!KEY]
> All four are necessary. Break any one and deadlock is impossible.

Classic code example:

```cpp
// Thread 1                       // Thread 2
lock(A);                          lock(B);
lock(B);   // waits for T2        lock(A);   // waits for T1
```

```diagram
{"type":"graph","title":"Two threads, two locks","nodes":[{"id":"T1","x":0,"y":0},{"id":"A","x":3,"y":0},{"id":"B","x":0,"y":2.2},{"id":"T2","x":3,"y":2.2}],"edges":[],
 "steps":[
  {"edges":[{"from":"A","to":"T1","directed":true,"w":"holds"}],"note":"T1 locks A. (Arrow resource → thread = assigned.)"},
  {"edges":[{"from":"A","to":"T1","directed":true,"w":"holds"},{"from":"B","to":"T2","directed":true,"w":"holds"}],"note":"Before T1 continues, T2 locks B. Both now hold one lock: hold and wait is coming."},
  {"edges":[{"from":"A","to":"T1","directed":true,"w":"holds"},{"from":"B","to":"T2","directed":true,"w":"holds"},{"from":"T1","to":"B","directed":true,"style":"dashed","w":"wants"}],"note":"T1 asks for B (arrow thread → resource = request) and blocks."},
  {"edges":[{"from":"A","to":"T1","directed":true,"w":"holds","hl":true},{"from":"B","to":"T2","directed":true,"w":"holds","hl":true},{"from":"T1","to":"B","directed":true,"style":"dashed","w":"wants","hl":true},{"from":"T2","to":"A","directed":true,"style":"dashed","w":"wants","hl":true}],"hl":["T1","T2"],"note":"T2 asks for A: the cycle T1 → B → T2 → A → T1 closes. Single-instance locks, so this is a deadlock."}]}
```

## Resource allocation graph (RAG)

> [!DEF] Resource allocation graph (RAG)
> A directed graph with one node per thread and per resource type: an edge from thread to resource means "requests", an edge from resource to thread means "is held by". A cycle signals deadlock or the risk of it.

Nodes: threads (circles) and resource types (boxes with dots for instances). Edge T -> R: T requests R. Edge R -> T: an instance of R is assigned to T.

```text
  T1 ---request---> [R1 *] ---assigned---> T2
  ^                                         |
  |                                      request
  assigned                                  v
  +--------------- [R2 *] <-----------------+
```

- No cycle: no deadlock.
- Cycle and every resource has a single instance: **deadlock**.
- Cycle with multi-instance resources: deadlock is **possible but not certain** (another holder may release).

## Four ways to handle deadlock

1. **Prevention**: design so one Coffman condition can never hold.
2. **Avoidance**: decide at each request whether granting it could lead to deadlock (Banker's algorithm).
3. **Detection and recovery**: let it happen, detect cycles, then recover.
4. **Ignore it** ("ostrich algorithm"): what general-purpose OSes do for user-level locks; deadlocks are treated as application bugs.

```diagram
{"type":"mindmap","center":"Handling deadlock","branches":[
 {"label":"Prevention","items":["Break a Coffman condition","Global lock order","All-at-once requests","try_lock + back-off"],"hl":true},
 {"label":"Avoidance","items":["Declare max need","Banker's algorithm","Grant only if safe"]},
 {"label":"Detection + recovery","items":["Wait-for graph cycle","Abort a victim","Roll back (DB txn)"]},
 {"label":"Ignore (ostrich)","items":["General-purpose OSes","Bugs fixed by devs","Watchdogs, timeouts"]}]}
```

## Prevention: attack one condition

| Condition | How to break it | Cost |
|---|---|---|
| Mutual exclusion | Make resources shareable (read-only data, lock-free structures) | Not possible for most resources |
| Hold and wait | Request all resources at once, or release everything before requesting more | Low utilization, starvation |
| No preemption | If a request fails, release what you hold and retry (`try_lock` with back-off) | Only for state that can be saved/rolled back; may livelock |
| Circular wait | Impose a global order on resources; always acquire in increasing order | Requires discipline; most practical |

In application code, **lock ordering** is the go-to answer. C++ also offers `std::scoped_lock(a, b)` (or `std::lock`) which acquires multiple mutexes with a deadlock-avoidance algorithm.

> [!EXAMPLE] Lock ordering for bank transfers
> `transfer(from, to)` locks `from` then `to`, so `transfer(a, b)` and `transfer(b, a)` running together deadlock. Fix: always lock the account with the smaller ID first, whatever the direction of the transfer.

## Avoidance: safe states and the Banker's algorithm

Each process declares its **maximum** need upfront. A state is **safe** if there exists some order (a **safe sequence**) in which every process can get its remaining need and finish. Unsafe does not mean deadlocked, but it means deadlock is possible. The OS grants a request only if the resulting state is still safe.

> [!ANALOGY] The cautious banker
> A banker with limited cash lends to customers with known credit limits. A loan is approved only if, afterwards, there is still some order in which every customer could be paid up to their limit, finish, and repay.

Data structures (n processes, m resource types):

- `Available[m]`, `Max[n][m]`, `Allocation[n][m]`
- `Need = Max - Allocation`

**Safety algorithm**: Work = Available. Repeatedly find an unfinished process with Need <= Work; pretend it finishes, Work += its Allocation. If all finish, the state is safe.

### Worked example

Resources A, B, C with totals 10, 5, 7.

| Process | Allocation (A B C) | Max (A B C) | Need (A B C) |
|---|---|---|---|
| P0 | 0 1 0 | 7 5 3 | 7 4 3 |
| P1 | 2 0 0 | 3 2 2 | 1 2 2 |
| P2 | 3 0 2 | 9 0 2 | 6 0 0 |
| P3 | 2 1 1 | 2 2 2 | 0 1 1 |
| P4 | 0 0 2 | 4 3 3 | 4 3 1 |

Allocated totals: 7 2 5, so Available = 10-7, 5-2, 7-5 = **3 3 2**.

Safety check:

```text
Work = 3 3 2
P1 need 1 2 2 <= 3 3 2  -> finish, Work = 3 3 2 + 2 0 0 = 5 3 2
P3 need 0 1 1 <= 5 3 2  -> finish, Work = 5 3 2 + 2 1 1 = 7 4 3
P4 need 4 3 1 <= 7 4 3  -> finish, Work = 7 4 3 + 0 0 2 = 7 4 5
P0 need 7 4 3 <= 7 4 5  -> finish, Work = 7 4 5 + 0 1 0 = 7 5 5
P2 need 6 0 0 <= 7 5 5  -> finish, Work = 7 5 5 + 3 0 2 = 10 5 7
```

Safe sequence: **P1, P3, P4, P0, P2**. The state is safe.

```diagram
{"type":"matrix","title":"Banker's safety check (A B C)","rows":["P0","P1","P2","P3","P4"],"cols":["Allocation","Need","Finish #"],
 "values":[["0 1 0","7 4 3",null],["2 0 0","1 2 2",null],["3 0 2","6 0 0",null],["2 1 1","0 1 1",null],["0 0 2","4 3 1",null]],
 "steps":[
  {"note":"Work = Available = 3 3 2. Scan for an unfinished process whose Need fits in Work. P0 (7 4 3) does not fit."},
  {"values":[["0 1 0","7 4 3",null],["2 0 0","1 2 2",1],["3 0 2","6 0 0",null],["2 1 1","0 1 1",null],["0 0 2","4 3 1",null]],"hl":[[1,1]],"note":"P1: 1 2 2 ≤ 3 3 2. It can finish and return its allocation: Work = 3 3 2 + 2 0 0 = 5 3 2."},
  {"values":[["0 1 0","7 4 3",null],["2 0 0","1 2 2",1],["3 0 2","6 0 0",null],["2 1 1","0 1 1",2],["0 0 2","4 3 1",null]],"hl":[[3,1]],"note":"P3: 0 1 1 ≤ 5 3 2. Work = 5 3 2 + 2 1 1 = 7 4 3."},
  {"values":[["0 1 0","7 4 3",null],["2 0 0","1 2 2",1],["3 0 2","6 0 0",null],["2 1 1","0 1 1",2],["0 0 2","4 3 1",3]],"hl":[[4,1]],"note":"P4: 4 3 1 ≤ 7 4 3. Work = 7 4 3 + 0 0 2 = 7 4 5."},
  {"values":[["0 1 0","7 4 3",4],["2 0 0","1 2 2",1],["3 0 2","6 0 0",null],["2 1 1","0 1 1",2],["0 0 2","4 3 1",3]],"hl":[[0,1]],"note":"P0: 7 4 3 ≤ 7 4 5. Work = 7 4 5 + 0 1 0 = 7 5 5."},
  {"values":[["0 1 0","7 4 3",4],["2 0 0","1 2 2",1],["3 0 2","6 0 0",5],["2 1 1","0 1 1",2],["0 0 2","4 3 1",3]],"hl":[[2,1]],"note":"P2: 6 0 0 ≤ 7 5 5. Work = 10 5 7 = the totals. Everyone finished: safe sequence P1, P3, P4, P0, P2."}]}
```

**Request: P1 asks for (1 0 2).** Check Request <= Need (1 0 2 <= 1 2 2, yes) and Request <= Available (<= 3 3 2, yes). Pretend to grant: Available = 2 3 0, P1 Allocation = 3 0 2, P1 Need = 0 2 0. Run safety: P1 (0 2 0 <= 2 3 0) -> Work 5 3 2, then P3, P4, P0, P2 as before. Safe, so **grant**.

**Then P0 asks for (0 2 0).** Resources are available (2 3 0), so pretend: Available = 2 1 0. Now no process's need fits: P0 needs 7 2 3, P1 0 2 0 (B: 2 > 1), P2 6 0 0, P3 0 1 1 (C: 1 > 0), P4 4 3 1. Unsafe, so P0 must **wait**, even though the resources physically exist.

> [!PITFALL] Unsafe is not deadlocked
> An unsafe state only means the OS can no longer *guarantee* completion if everyone asks for their maximum. Processes may still finish if they request less. Avoidance refuses to enter unsafe states at all.

Complexity: O(m * n^2) per request. Rarely used in general OSes because maximum needs are unknown and processes come and go, but it is a favourite exam and interview problem.

## Detection and recovery

> [!DEF] Wait-for graph
> A directed graph whose nodes are threads or transactions, with an edge from A to B when A is waiting for something B holds; with single-instance resources, a cycle in it is exactly a deadlock.

Detection: for single-instance resources, look for a cycle in the **wait-for graph** (threads only; T1 -> T2 means T1 waits for T2) with DFS, O(V + E). For multi-instance resources, run a Banker-like algorithm on current requests. Databases do this constantly for row locks.

```diagram
{"type":"graph","title":"Wait-for graph of four DB transactions","nodes":[{"id":"T1","x":0,"y":0},{"id":"T2","x":3,"y":0},{"id":"T3","x":1.5,"y":2},{"id":"T4","x":4,"y":2}],
 "edges":[{"from":"T1","to":"T2","directed":true},{"from":"T2","to":"T3","directed":true},{"from":"T3","to":"T1","directed":true},{"from":"T4","to":"T2","directed":true}],
 "steps":[
  {"hl":["T1"],"note":"DFS from T1. Edge Ti → Tj means Ti waits for a lock Tj holds."},
  {"hl":["T1","T2","T3"],"hlEdges":[["T1","T2"],["T2","T3"]],"note":"T1 → T2 → T3: all on the current DFS path (grey)."},
  {"hl":["T1","T2","T3"],"hlEdges":[["T1","T2"],["T2","T3"],["T3","T1"]],"note":"T3 → T1 reaches a node still on the path: a back edge, so a cycle. T4 waits too but is not part of it."},
  {"dim":["T3"],"done":["T1","T2","T4"],"note":"Recovery: abort the cheapest victim (T3, say the youngest). Its locks are released, the cycle breaks, T3's client retries."}]}
```

Recovery options:

- **Abort** all deadlocked processes, or abort one at a time until the cycle breaks (choose a victim by cost: priority, work done, resources held).
- **Preempt resources** and **roll back** the victim to a checkpoint. Databases abort one transaction, which the client retries.

## Livelock and starvation

> [!DEF] Livelock
> A failure in which threads are not blocked but keep reacting to each other, for example backing off and retrying in lockstep, so they stay busy while none makes progress.

- **Livelock**: threads keep changing state in response to each other but make no progress, like two people in a corridor both stepping aside the same way repeatedly. Example: two threads that each `try_lock` the second lock, fail, release, and retry in lockstep. Fix: randomized back-off.
- **Starvation**: a thread waits indefinitely because others keep being preferred (low priority, unfair lock, readers starving writers). The system as a whole progresses; one thread does not. Fix: aging, fair (FIFO) locks.

| | Deadlock | Livelock | Starvation |
|---|---|---|---|
| Threads state | Blocked | Running, busy | Some waiting, others progress |
| Progress | None in the set | None | Others progress |
| Typical fix | Lock ordering | Random back-off | Aging, fairness |

## Pitfalls

> [!PITFALL] Deadlock traps
> - Saying a cycle in a RAG always means deadlock (true only with single-instance resources).
> - Confusing unsafe with deadlocked.
> - Forgetting that hidden locks count: calling a callback or logger that takes its own lock while you hold yours can complete a cycle.

> [!DEEP] How real systems find and survive deadlocks
> - **lockdep** (Linux kernel): records every observed "lock B taken while holding A" pair per lock *class* and reports a possible deadlock the first time an inverse order appears, even if the timing never actually deadlocked. It turns ordering bugs into deterministic warnings.
> - **Runtimes**: `jstack` / thread dumps print "Found one Java-level deadlock" by searching monitor ownership cycles; Go's runtime aborts with "all goroutines are asleep - deadlock!" only when *every* goroutine is blocked; ThreadSanitizer reports lock-order inversions.
> - **Databases**: InnoDB runs wait-for-graph detection on every lock wait (`innodb_deadlock_detect`) and rolls back the transaction with the fewest changed rows; PostgreSQL waits `deadlock_timeout` (1 s) before running the expensive check. Very hot systems sometimes disable detection and rely on lock-wait timeouts.
> - **Timestamp schemes** prevent deadlock without a graph: *wait-die* (an older txn may wait for a younger; a younger requester dies) and *wound-wait* (an older requester wounds, i.e. aborts, the younger holder). Both make waits flow in one age direction, so no cycle can form. Google Spanner uses wound-wait.
> - **Distributed deadlocks** span machines with no global graph; practical systems use timeouts plus retries with jitter, or lock leases that expire.

### Interview angle

> [!INTERVIEW] Almost guaranteed
> "What are the four conditions for deadlock?" then "How would you prevent deadlock in your code?" (consistent lock ordering, `try_lock` with timeout, minimize lock scope, avoid nested locks, `std::scoped_lock`). Also "deadlock vs livelock vs starvation", and in OAs a Banker's safe-sequence question. For databases: "How does MySQL handle deadlocks?" (detects cycle in wait-for graph, rolls back one transaction).

> [!REMEMBER]
> - Four Coffman conditions; break circular wait with a global lock order.
> - Banker's: Need = Max − Allocation; safe if some order lets everyone finish.
> - Detection = cycle in the wait-for graph; recovery = abort or roll back a victim.

### Check yourself
- List the four Coffman conditions. :: Mutual exclusion, hold and wait, no preemption, circular wait; all four needed.
- Which condition is most practical to break in application code, and how? :: Circular wait, by acquiring locks in a single global order.
- Does a cycle in a resource allocation graph always mean deadlock? :: Only if each resource has one instance; with multiple instances it is possible but not certain.
- What makes a state safe in the Banker's algorithm? :: There exists a sequence in which every process can obtain its remaining need from available plus released resources and finish.
- Deadlock vs livelock? :: Deadlock: threads blocked waiting forever. Livelock: threads actively running and reacting to each other but making no progress.

### Flashcards
- Deadlock :: A set of threads each waiting for a resource held by another in the set, so none proceeds.
- Coffman conditions :: Mutual exclusion, hold and wait, no preemption, circular wait.
- Hold-and-wait prevention :: Acquire all resources at once or release all before requesting more.
- Banker's algorithm :: Avoidance: grant a request only if the resulting state is safe (a safe sequence exists), using Need = Max - Allocation.
- Wait-for graph :: Graph of threads where an edge T1 -> T2 means T1 waits for T2; a cycle means deadlock (single-instance resources).
- Deadlock recovery :: Abort a victim process/transaction or preempt its resources and roll it back.
- Livelock :: Threads keep responding to each other without progress; fix with randomized back-off.
- Ostrich algorithm :: Ignore deadlocks and treat them as bugs; what most OSes do for application locks.
- Wait-die vs wound-wait :: Timestamp deadlock prevention. Wait-die: older waits, younger requester aborts. Wound-wait: older requester aborts the younger holder, younger waits.

# OS 11: Memory basics, address translation and fragmentation
<!-- mins: 11 | tags: os, memory, fragmentation -->

> [!TLDR]
> Programs use **logical (virtual) addresses**; the **MMU** hardware translates each one to a **physical** RAM address on every access and traps if it is out of bounds. Giving each process one contiguous block (base + limit) is simple but causes **external fragmentation** (free memory chopped into useless holes); fixed-size units cause **internal fragmentation** instead. That tension is why paging exists.

> [!DEF] Logical address (virtual address)
> A memory address as seen and used by a running program, for example the value stored in a pointer. It does not name a RAM location directly; hardware translates it first.

> [!DEF] Physical address
> The actual location of a byte in the RAM chips, as sent to the memory hardware after translation.

> [!DEF] Memory management unit (MMU)
> The hardware inside the CPU that translates every logical address a program uses into a physical address, using tables or registers the kernel sets up, and raises a fault if the access is not allowed.

> [!DEF] External fragmentation
> Wasted memory in which enough free space exists in total, but it is split into separate holes between allocated blocks, none large enough for a request.
> *Example:* free holes of 3 KB, 2 KB and 4 KB cannot satisfy an 8 KB request.

## The problem

Many programs must share one RAM. Each program was compiled assuming addresses like 0x400000, but they cannot all live at the same physical place. And a buggy program must not overwrite someone else's memory.

So the OS needs two things: **relocation** (put a program anywhere in RAM) and **protection** (keep it inside its own area).

> [!KEY]
> Relocation and protection are both solved by one trick: never let a program touch physical addresses directly. Every address it emits goes through a hardware translator that the kernel controls.

## The memory hierarchy

Fast memory is small and expensive; big memory is slow and cheap. Typical latencies:

| Level | Typical size | Latency (approx.) |
|---|---|---|
| Registers | Hundreds of bytes | under 1 ns |
| L1 cache | 32-64 KB per core | about 1 ns |
| L2 cache | 256 KB - 2 MB per core | about 3-5 ns |
| L3 cache | Tens of MB shared | about 10-20 ns |
| DRAM (main memory) | GBs | about 80-100 ns |
| NVMe SSD | TBs | about 10-100 microseconds |
| HDD | TBs | about 5-10 ms |

```diagram
{"type":"bars","title":"How far away is your data? (log scale)","unit":"ns","log":true,"items":[
 {"label":"Register","value":0.3},{"label":"L1 cache","value":1},{"label":"L2 cache","value":4},
 {"label":"L3 cache","value":15},{"label":"DRAM","value":100,"hl":true},
 {"label":"NVMe SSD read","value":20000},{"label":"HDD seek","value":7000000}],
 "caption":"Each step down is roughly 3-100x slower; a disk access costs as much as ~70,000 DRAM accesses."}
```

> [!ANALOGY] Desk, shelf, library, warehouse
> Registers are what is in your hand, L1 is your desk, DRAM is the bookshelf across the room, an SSD is the library down the street and an HDD is a warehouse in another city. You keep what you are using close and fetch in bulk from far away.

> [!DEF] Locality of reference
> The tendency of programs to reuse data they used recently (temporal locality) and to use data stored near what they just used (spatial locality); it is why small fast caches work.

Everything in OS memory management exploits **locality**: **temporal** (recently used data is used again soon) and **spatial** (nearby addresses are used together). Caches, TLBs and paging work because real programs have locality.

## Logical vs physical addresses

- **Logical (virtual) address**: generated by the CPU while running the program. What your pointers contain.
- **Physical address**: the actual location in RAM chips.
- The **MMU (Memory Management Unit)** is hardware that translates every logical address to a physical one at run time.

> [!ANALOGY]
> Analogy: your seat number on a ticket ("Row F, Seat 12") is logical; the theatre maps it to a physical seat. Move the show to another theatre and the tickets still work.

## The simplest MMU: base and limit registers

Each process gets one contiguous block. The MMU holds two registers, loaded by the OS on each context switch:

- **Base (relocation) register**: where the block starts in physical memory.
- **Limit register**: its size.

```text
logical addr L --> [ L < limit ? ] --no--> trap: addressing error
                        | yes
                        v
               physical = base + L
```

Example: base = 14000, limit = 3000. Logical 346 maps to physical 14346. Logical 3500 traps. Only the kernel can change these registers.

```diagram
{"type":"flow","title":"Base + limit translation (base 14000, limit 3000)","gap":[170,96],"nodes":[
 {"id":"cpu","label":"CPU","sub":"logical 346","kind":"actor","col":0,"row":0},
 {"id":"cmp","label":"346 < 3000 ?","sub":"limit check","col":1,"row":0},
 {"id":"add","label":"14000 + 346","sub":"add base","col":2,"row":0},
 {"id":"ram","label":"RAM","sub":"physical 14346","kind":"store","col":2,"row":1},
 {"id":"trap","label":"Trap to kernel","sub":"addressing error","kind":"external","col":1,"row":1}],
 "edges":[{"from":"cpu","to":"cmp"},{"from":"cmp","to":"add","label":"yes"},{"from":"add","to":"ram"},{"from":"cmp","to":"trap","label":"no","style":"dashed"}],
 "steps":[
  {"nodes":[{"id":"cpu","label":"CPU","sub":"logical 346","kind":"actor","col":0,"row":0},{"id":"cmp","label":"346 < 3000 ?","sub":"limit check","col":1,"row":0,"hl":true},{"id":"add","label":"14000 + 346","sub":"add base","col":2,"row":0},{"id":"ram","label":"RAM","sub":"physical 14346","kind":"store","col":2,"row":1},{"id":"trap","label":"Trap to kernel","sub":"addressing error","kind":"external","col":1,"row":1}],"note":"The program loads from logical address 346. The MMU first compares it with the limit register."},
  {"nodes":[{"id":"cpu","label":"CPU","sub":"logical 346","kind":"actor","col":0,"row":0},{"id":"cmp","label":"346 < 3000 ?","sub":"limit check","col":1,"row":0},{"id":"add","label":"14000 + 346","sub":"add base","col":2,"row":0},{"id":"ram","label":"RAM","sub":"physical 14346","kind":"store","col":2,"row":1,"hl":true},{"id":"trap","label":"Trap to kernel","sub":"addressing error","kind":"external","col":1,"row":1}],"note":"In range, so the base is added: physical 14346. The program never sees this number."},
  {"nodes":[{"id":"cpu","label":"CPU","sub":"logical 3500","kind":"actor","col":0,"row":0},{"id":"cmp","label":"3500 < 3000 ?","sub":"limit check","col":1,"row":0},{"id":"add","label":"14000 + L","sub":"add base","col":2,"row":0},{"id":"ram","label":"RAM","sub":"untouched","kind":"store","col":2,"row":1},{"id":"trap","label":"Trap to kernel","sub":"addressing error","kind":"external","col":1,"row":1,"hl":true}],"note":"Logical 3500 fails the check: the CPU traps to the kernel, which usually kills the process (segfault)."}]}
```

## Address binding time

When are addresses fixed?

- **Compile time**: absolute code; must load at a known address (old MS-DOS .COM files).
- **Load time**: the loader patches addresses when the program is loaded (relocatable code).
- **Execution time**: translation on every access by the MMU; the process can even move while running. All modern OSes do this.

## Contiguous allocation

With base/limit, each process needs one contiguous hole in memory. Over time memory looks like Swiss cheese: allocated blocks with free holes between them. Placement strategies:

- **First fit**: take the first hole big enough. Fast; usually good.
- **Best fit**: take the smallest hole big enough. Leaves tiny useless holes; must search all.
- **Worst fit**: take the largest hole. Leaves big leftovers; generally worst in practice.

Simulations show first fit and best fit beat worst fit in utilization; first fit is usually fastest.

```diagram
{"type":"array","title":"Placing a 212 KB request (free holes in KB, in address order)","rows":[{"label":"holes","cells":[100,500,200,300,600]}],
 "note":"Five free holes. Which one does each strategy pick for 212 KB?",
 "steps":[
  {"rows":[{"label":"holes","cells":[100,500,200,300,600],"dim":[0]}],"note":"Every strategy skips the 100 KB hole: too small."},
  {"rows":[{"label":"holes","cells":[100,500,200,300,600],"ok":[1],"marks":{"1":"first fit"}}],"pointers":[{"at":1,"label":"pick"}],"note":"First fit stops at the first hole that fits: 500 KB, leaving a 288 KB hole. Only 2 holes examined."},
  {"rows":[{"label":"holes","cells":[100,500,200,300,600],"ok":[3],"marks":{"3":"best fit"}}],"pointers":[{"at":3,"label":"pick"}],"note":"Best fit scans all and takes the tightest: 300 KB, leaving an 88 KB sliver that may never be usable."},
  {"rows":[{"label":"holes","cells":[100,500,200,300,600],"ok":[4],"marks":{"4":"worst fit"}}],"pointers":[{"at":4,"label":"pick"}],"note":"Worst fit takes the largest: 600 KB, leaving 388 KB. Sounds clever, but it destroys the big holes large requests need."}]}
```

## Fragmentation

**External fragmentation**: enough total free memory exists, but it is split into non-adjacent holes, so a large request fails.

```text
| P1 | free 3K | P2 | free 2K | P3 | free 4K |
Request 8K fails although 9K is free in total.
```

```diagram
{"type":"array","title":"External fragmentation: 9K free, 8K request fails","rows":[{"label":"RAM","cells":["P1","3K","P2","2K","P3","4K"],"ok":[1,3,5],"dim":[0,2,4]},
 {"label":"compacted","cells":["P1","P2","P3","9K free"],"ok":[3],"indices":false}],
 "caption":"Top: the free space (green) exists but in three pieces. Bottom: after compaction it is one 9K hole and the request fits."}
```

Statistical result (the **50-percent rule**): with first fit, for N allocated blocks about 0.5N blocks are lost to fragmentation, so up to one third of memory may be unusable.

> [!DEF] Internal fragmentation
> Wasted memory inside an allocated block: space given to a request but not used by it, because memory is handed out only in fixed-size units.
> *Example:* 18,462 bytes stored in 4 KB pages takes 5 pages, wasting 2,018 bytes in the last one.

**Internal fragmentation**: memory allocated to a process but unused, inside its block, because allocation happens in fixed-size units. Request 18,462 bytes with 4 KB pages: 5 pages = 20,480 bytes, wasting 2,018 bytes inside the last page.

| | External | Internal |
|---|---|---|
| Where is the waste | Between allocated blocks | Inside an allocated block |
| Caused by | Variable-size allocation | Fixed-size allocation units |
| Seen in | Contiguous allocation, segmentation, malloc heaps | Paging, fixed partitions, slab sizes |
| Fixes | Compaction, paging | Smaller units (with more overhead) |

## Compaction

> [!DEF] Compaction
> Moving allocated blocks of memory next to each other so that all the scattered free holes merge into one large free region.

Shuffle allocated blocks together so all free memory forms one big hole. Possible only with execution-time binding (just update base registers). Expensive: copying memory and pausing processes. Garbage collectors in Java do the same thing for the heap ("compacting GC").

The real fix is to drop the requirement that a process be contiguous: that is **paging** (next lesson).

## Swapping

When RAM is full, the OS can move an entire process (or, with paging, individual pages) to disk (**swap space**) and bring it back later. Whole-process swapping is rare now; page-level swapping is the norm.

## Pitfalls

> [!PITFALL]
> - Confusing internal and external fragmentation; remember "internal = inside the block I was given".
> - Saying paging has no fragmentation: paging eliminates external fragmentation but has internal fragmentation (half a page per allocation on average).
> - Thinking a pointer value is a physical address.

> [!DEEP] What the simple picture leaves out
> - **Cache lines, not bytes.** Caches move 64-byte lines. Two threads writing different variables in the same line ping-pong it between cores (**false sharing**); padding hot per-thread counters to 64 bytes can give multi-x speedups.
> - **NUMA.** On multi-socket servers each CPU has its own memory controller. Local DRAM is ~80-100 ns, remote DRAM via the interconnect is ~1.5-2x slower. Linux allocates a page on the node of the thread that **first touches** it, so a single thread initialising a big array puts all of it on one node. Tools: `numactl --hardware`, `numastat`, `numactl --interleave=all`.
> - **ASLR.** Because translation is per process, the kernel randomises where the stack, heap, libraries and (for PIE binaries) code are placed, which makes memory-corruption exploits much harder to aim.
> - **Fragmentation never disappears, it moves.** Paging removes external fragmentation of *physical* RAM, but user-space allocators (malloc, jemalloc) and the kernel's buddy allocator still fragment, which is why the kernel compacts memory to build huge pages (`/proc/sys/vm/compact_memory`).

### Interview angle

> [!INTERVIEW]
> "What is the difference between internal and external fragmentation?" is a common quick question; give one example each and the fix (paging for external, smaller units for internal). "What does the MMU do?" Translate virtual to physical addresses and enforce protection on every access. Latency numbers (cache vs RAM vs disk) help in system design discussions too.

> [!REMEMBER]
> - The MMU translates every virtual address and traps on illegal ones; pointers are never physical addresses.
> - External fragmentation = holes between blocks (fix: compaction, paging); internal = waste inside a block (fix: smaller units).
> - DRAM ~100 ns, SSD ~tens of µs, HDD ~ms: locality is what makes the hierarchy work.

### Check yourself
- What does the MMU do? :: Translates every logical (virtual) address to a physical address at run time and enforces protection, trapping on invalid access.
- With base 14000 and limit 3000, what is logical 346, and what happens to 3500? :: 346 maps to 14346; 3500 is beyond the limit and traps.
- Define internal vs external fragmentation with an example of each. :: Internal: unused space inside an allocated unit (last partial page). External: free memory split into holes too small for a request.
- Which placement strategies are best in practice? :: First fit and best fit beat worst fit; first fit is usually fastest.

### Flashcards
- Logical vs physical address :: Logical: generated by the program/CPU. Physical: actual RAM location. MMU maps one to the other.
- Base and limit registers :: Simplest MMU: physical = base + logical if logical < limit, else trap.
- External fragmentation :: Total free memory is enough but split into non-contiguous holes; fixed by compaction or paging.
- Internal fragmentation :: Wasted space inside allocated blocks due to fixed-size units.
- 50-percent rule :: With first fit, about 0.5N blocks are lost to fragmentation for N allocated, up to a third of memory.
- Compaction :: Moving allocated blocks together to merge free holes; needs run-time relocation, costly.
- Locality of reference :: Temporal (reuse soon) and spatial (nearby addresses); the reason caches, TLBs and paging work.
- DRAM vs SSD vs HDD latency :: About 100 ns vs tens of microseconds vs several milliseconds.

# OS 12: Paging, page tables and the TLB
<!-- mins: 14 | tags: os, memory, paging, tlb -->

> [!TLDR]
> **Paging** chops virtual memory into fixed-size **pages** (usually 4 KB) and RAM into same-size **frames**; a per-process **page table** maps page → frame, so a process can be scattered anywhere in RAM with no external fragmentation. Tables are **multi-level** to stay small, and the **TLB** caches recent translations so most accesses skip the table walk entirely.

> [!DEF] Paging
> A memory-management scheme that splits each process's virtual memory into fixed-size blocks called pages and physical RAM into blocks of the same size called frames, so any page can be placed in any free frame.
> *Example:* with 4 KB pages, a 10 KB program occupies 3 pages that may sit in frames 7, 2 and 40.

> [!DEF] Page table
> A per-process table, kept in memory by the kernel and read by the MMU, that records for each virtual page which physical frame holds it, plus permission and status bits.

> [!DEF] Multi-level page table
> A page table stored as a tree of small tables: the top bits of an address index the first level, which points to a second-level table, and so on, so tables for unused address ranges need not exist at all.

> [!DEF] Translation lookaside buffer (TLB)
> A small, very fast cache inside the CPU that remembers recent virtual-page-to-physical-frame translations, so most memory accesses do not have to read the page table.

## The problem

Contiguous allocation causes external fragmentation. What if a process's memory could be scattered in small fixed-size pieces anywhere in RAM, while the program still sees one continuous address space?

## Intuition

> [!ANALOGY] A library with a catalogue
> A book (the program) is chopped into numbered pages and stored on whatever shelf slots are free in a library. A catalogue (page table) records "page 7 is in slot 213". Readers ask for "page 7, line 30" and the librarian looks up the slot. Any free slot works, so no gaps are wasted.

## Mechanism

- Physical memory is divided into fixed-size **frames**.
- Virtual memory is divided into **pages** of the same size (commonly 4 KB).
- Each process has a **page table** mapping page number to frame number.

A virtual address is split into two parts:

```text
 virtual address = | page number (p) | offset (d) |
 page size 2^k bytes -> offset is the low k bits

 physical address = frame number (f) from page_table[p], followed by the same offset d
```

The offset never changes; only the page number is replaced by a frame number.

> [!KEY]
> Translation is a table lookup on the high bits and a copy of the low bits. Because pages and frames are the same size, the position inside the page (the offset) is the position inside the frame.

## Worked example: translation

Page size 4 KB = 2^12, so the offset is 12 bits (3 hex digits).

Virtual address 0x3A7F: page number = 0x3, offset = 0xA7F. Suppose `page_table[3] = 9`.

Physical address = 0x9 followed by 0xA7F = **0x9A7F**.

In decimal: 0x3A7F = 14975 = 3 * 4096 + 2687. Physical = 9 * 4096 + 2687 = 39551 = 0x9A7F.

```diagram
{"type":"array","title":"Translating 0x3A7F with 4 KB pages","rows":[
 {"label":"virtual","cells":["3","A","7","F"],"indices":false},
 {"label":"page table","cells":[5,2,7,9,1]},
 {"label":"physical","cells":["?","?","?","?"],"indices":false}],
 "steps":[
  {"rows":[{"label":"virtual","cells":["3","A","7","F"],"hl":[0],"ok":[1,2,3],"marks":{"0":"page","2":"offset"},"indices":false},{"label":"page table","cells":[5,2,7,9,1]},{"label":"physical","cells":["?","?","?","?"],"indices":false}],"note":"4 KB = 2^12, so the low 12 bits (3 hex digits, A7F) are the offset; the rest (3) is the page number."},
  {"rows":[{"label":"virtual","cells":["3","A","7","F"],"hl":[0],"ok":[1,2,3],"indices":false},{"label":"page table","cells":[5,2,7,9,1],"hl":[3],"marks":{"3":"frame"}},{"label":"physical","cells":["?","?","?","?"],"indices":false}],"note":"Index the page table with 3: entry 3 says frame 9 (and its present bit is 1)."},
  {"rows":[{"label":"virtual","cells":["3","A","7","F"],"hl":[0],"ok":[1,2,3],"indices":false},{"label":"page table","cells":[5,2,7,9,1],"hl":[3]},{"label":"physical","cells":["9","A","7","F"],"hl":[0],"ok":[1,2,3],"indices":false}],"note":"Replace the page number with the frame number, copy the offset: physical 0x9A7F."}]}
```

## Page table entries

> [!DEF] Page table entry (PTE)
> One row of a page table: the frame number for one virtual page plus control bits such as present, writable, user-accessible, accessed and dirty.

Each PTE holds the frame number plus control bits:

| Bit | Meaning |
|---|---|
| Present / valid | Page is in RAM (if 0, access causes a page fault) |
| Read/Write | Writes allowed? Write to a read-only page traps |
| User/Supervisor | Accessible from user mode? |
| Accessed (referenced) | Set by hardware on access; used by replacement algorithms |
| Dirty (modified) | Set on write; dirty pages must be written back before eviction |
| No-execute (NX) | Code cannot run from this page (stack/heap protection) |

Protection is per page and free: the MMU checks these bits on every access.

## The size problem and multi-level page tables

32-bit address, 4 KB pages: 20-bit page number, so 2^20 = 1M entries. With 4-byte PTEs that is **4 MB per process**, mostly describing unused addresses. For 64-bit addresses a flat table is impossible.

**Multi-level (hierarchical) page table**: page the page table itself.

Two-level for 32-bit (10 + 10 + 12 bits):

```text
| p1 (10 bits) | p2 (10 bits) | offset (12 bits) |
   |               |
   v               v
outer table --> inner table --> frame
(1024 entries)  (1024 entries each, 4 KB each)
```

Each inner table covers 4 MB of address space. Inner tables for unused regions are simply not allocated (outer entry marked invalid).

Example: a process uses 8 MB at the bottom (code, heap) and a little stack at the top. It needs the outer table plus 2 inner tables for the bottom and 1 for the stack: 4 tables * 4 KB = **16 KB instead of 4 MB**.

x86-64 uses **4 levels** (9 + 9 + 9 + 9 bits + 12-bit offset = 48-bit virtual addresses), with 5-level paging (57 bits) on newer CPUs. Cost: a miss needs up to 4 memory accesses to walk the tables. That is why the TLB matters.

```diagram
{"type":"flow","title":"x86-64 page walk (48-bit address)","gap":[134,90],"nodes":[
 {"id":"cr3","label":"CR3","sub":"root of tables","col":0,"row":0},
 {"id":"l4","label":"PML4","sub":"bits 47-39","col":1,"row":0},
 {"id":"l3","label":"PDPT","sub":"bits 38-30","col":2,"row":0},
 {"id":"l2","label":"PD","sub":"bits 29-21","col":3,"row":0},
 {"id":"l1","label":"PT","sub":"bits 20-12","col":3,"row":1},
 {"id":"f","label":"Frame + offset","sub":"bits 11-0","kind":"store","col":2,"row":1,"hl":true}],
 "edges":[{"from":"cr3","to":"l4"},{"from":"l4","to":"l3","label":"9 bits"},{"from":"l3","to":"l2","label":"9 bits"},{"from":"l2","to":"l1","label":"9 bits"},{"from":"l1","to":"f","label":"9 bits"}],
 "caption":"Each level is one 4 KB table of 512 entries; a TLB miss costs up to four dependent memory reads before the data read itself."}
```

Other designs: **hashed page tables** (hash the virtual page number) and **inverted page tables** (one entry per physical frame, used by some PowerPC/IA-64 systems) save space but make lookup and sharing harder.

## The TLB

Without help, every memory access needs one or more extra accesses to read the page table. The **Translation Lookaside Buffer** is a small, very fast, associative cache of recent page-to-frame translations inside the MMU.

```text
virtual addr -> TLB lookup --hit--> frame -> physical access
                   |
                  miss -> walk page table in memory -> load into TLB -> retry
```

```diagram
{"type":"flow","title":"TLB hit vs miss","gap":[175,96],"nodes":[
 {"id":"cpu","label":"CPU","sub":"virtual address","kind":"actor","col":0,"row":0},
 {"id":"tlb","label":"TLB","sub":"~1 cycle","kind":"cache","col":1,"row":0},
 {"id":"ram","label":"RAM","sub":"read the data","kind":"store","col":2,"row":0},
 {"id":"pt","label":"Page tables","sub":"walk in memory","kind":"store","col":1,"row":1}],
 "edges":[{"from":"cpu","to":"tlb"},{"from":"tlb","to":"ram","label":"hit: frame"},{"from":"tlb","to":"pt","label":"miss","style":"dashed"},{"from":"pt","to":"tlb","label":"fill","style":"dashed","bend":30}],
 "steps":[
  {"edges":[{"from":"cpu","to":"tlb","hl":true},{"from":"tlb","to":"ram","label":"hit: frame","hl":true},{"from":"tlb","to":"pt","label":"miss","style":"dashed"},{"from":"pt","to":"tlb","label":"fill","style":"dashed","bend":30}],"note":"Hit (over 99% of accesses): the TLB returns the frame at once and only the data read touches RAM."},
  {"edges":[{"from":"cpu","to":"tlb","hl":true},{"from":"tlb","to":"ram","label":"hit: frame"},{"from":"tlb","to":"pt","label":"miss","style":"dashed","hl":true},{"from":"pt","to":"tlb","label":"fill","style":"dashed","bend":30}],"note":"Miss: the hardware walker reads up to 4 levels of page table from memory (often from cache)."},
  {"edges":[{"from":"cpu","to":"tlb"},{"from":"tlb","to":"ram","label":"hit: frame","hl":true},{"from":"tlb","to":"pt","label":"miss","style":"dashed"},{"from":"pt","to":"tlb","label":"fill","style":"dashed","bend":30,"hl":true}],"note":"The translation is installed in the TLB (evicting an old one) and the access retried; it now hits. If the PTE was not present, it is a page fault instead."}]}
```

- Typically 64 to a few thousand entries, with L1/L2 levels; hit time about 1 cycle.
- Hit rates are usually above 99% thanks to locality.
- On x86, TLB misses are handled by a hardware page walker; some architectures (old MIPS) trap to software.
- On a process switch, entries belong to the old address space: either flush the TLB or tag entries with an ASID/PCID.

> [!DEF] Huge page
> A page much larger than the normal 4 KB (2 MB or 1 GB on x86-64), so a single TLB entry covers far more memory and page tables are smaller, at the cost of coarser allocation.

**TLB reach** = entries * page size. 1536 entries * 4 KB = 6 MB. With 2 MB **huge pages**, the same TLB covers 3 GB. Databases and JVMs enable huge pages for this reason.

## Worked example: effective access time (EAT)

> [!DEF] Effective access time (EAT)
> The average time one memory access really takes once the extra work of address translation is included, weighted by how often the TLB hits and misses.

Memory access takes 100 ns, TLB lookup takes 20 ns, single-level page table, TLB hit ratio 80%.

- Hit: TLB 20 + memory 100 = 120 ns.
- Miss: TLB 20 + page table read 100 + memory 100 = 220 ns.

EAT = 0.80 * 120 + 0.20 * 220 = 96 + 44 = **140 ns** (40% slowdown).

With a 98% hit ratio: 0.98 * 120 + 0.02 * 220 = 117.6 + 4.4 = **122 ns**.

Many textbooks treat TLB lookup time as negligible: then EAT = 0.8 * 100 + 0.2 * 200 = 120 ns. State your assumption. With a k-level page table, a miss costs k extra memory accesses.

The general formula:

$$
\text{EAT} = h\,(t_{\text{TLB}} + t_{\text{mem}}) + (1-h)\,\big(t_{\text{TLB}} + (k+1)\,t_{\text{mem}}\big)
$$

Here \( h \) is the TLB hit ratio, \( t_{\text{TLB}} \) the TLB lookup time, \( t_{\text{mem}} \) one memory access, and \( k \) the number of page-table levels read on a miss (plus 1 for the data itself).

```diagram
{"type":"plot","title":"EAT vs TLB hit ratio (mem 100 ns, TLB 20 ns)","x":[0.5,1],"y":[100,280],"xlabel":"hit ratio h","ylabel":"ns","series":[
 {"label":"1-level table","fn":"x*120+(1-x)*220"},{"label":"4-level table","fn":"x*120+(1-x)*520","style":"dashed"}],
 "marks":[{"at":[0.8,140],"label":"140 ns"},{"at":[0.98,122],"label":"122 ns"}],
 "caption":"With deep tables, every point of hit ratio matters; at 99%+ the overhead nearly vanishes."}
```

## Sharing via paging

Two processes running the same program (or using the same shared library like libc) can map their pages to the **same frames**, read-only. Only one copy of the code sits in RAM. Shared memory IPC works the same way with writable pages.

## Pros and cons of paging

Pros: no external fragmentation, easy allocation (any free frame), per-page protection, sharing, foundation for virtual memory.

Cons: internal fragmentation (about half a page per region), page table memory, translation overhead (solved mostly by TLB).

Page size trade-off: larger pages mean smaller tables and better TLB reach but more internal fragmentation and more I/O per fault.

## Pitfalls

> [!PITFALL]
> - Forgetting the offset bits are copied unchanged.
> - Computing page table size with the wrong number of bits: entries = 2^(virtual address bits - offset bits).
> - Thinking the TLB is a data cache: it caches translations, not data.

> [!DEEP] TLBs in real systems
> - **Huge pages.** x86-64 supports 2 MB and 1 GB pages by stopping the walk early (a PD or PDPT entry points straight at a big frame). Linux offers explicit **hugetlbfs** (reserved up front, never swapped) and **Transparent Huge Pages** (khugepaged merges 4 KB pages in the background). THP can cause latency spikes from compaction and memory bloat, which is why Redis and many databases recommend `transparent_hugepage=madvise` or `never`.
> - **TLB shootdowns.** When the kernel unmaps or changes a PTE (munmap, mprotect, page migration), other cores may still cache the old translation. The kernel sends inter-processor interrupts so each core invalidates it (`INVLPG`). On many-core machines shootdowns are a real scalability cost of `munmap`-heavy allocators.
> - **PCID and Meltdown.** Tagging TLB entries with a process-context ID avoids flushing on every switch. After Meltdown (2018), KPTI gave user and kernel separate page tables, so every syscall switches CR3; PCID is what keeps that from flushing the TLB each time.
> - **Page-walk caches.** CPUs cache upper-level page-table entries separately, so most misses read only the last one or two levels, and those reads usually hit L1/L2.
> - **Virtualization doubles the walk.** With nested paging (EPT/NPT), each guest table reference is itself translated by host tables: up to 24 memory references for one miss on 4-level/4-level, which is why huge pages matter even more in VMs.

### Interview angle

> [!INTERVIEW]
> "What is paging and why do we need it?", "What is a TLB and what happens on a TLB miss?", "Why multi-level page tables?" and numeric questions: page table size or EAT. A crisp TLB answer: "a hardware cache of virtual-to-physical translations; a hit avoids walking the page table; misses cost several memory accesses; it is flushed or ASID-tagged on process switches".

> [!REMEMBER]
> - Virtual address = page number + offset; the page table swaps the page number for a frame number, offset copied.
> - Multi-level tables allocate inner tables only for used regions; x86-64 walks 4 levels.
> - The TLB caches translations; EAT = h(TLB + mem) + (1 − h)(TLB + (k+1)·mem); huge pages multiply TLB reach.

### Check yourself
- How is a virtual address split under paging? :: Into a page number (high bits) and an offset (low log2(page size) bits); the page number is mapped to a frame, the offset copied.
- With 4 KB pages, translate 0x3A7F if page 3 maps to frame 9. :: Offset 0xA7F, page 3 -> frame 9, physical 0x9A7F.
- Why are multi-level page tables used? :: A flat table for a large address space is huge and mostly empty; multi-level tables allocate inner tables only for used regions.
- Compute EAT: memory 100 ns, TLB 20 ns, hit ratio 80%, single-level table. :: 0.8 * 120 + 0.2 * 220 = 140 ns.
- What is TLB reach and how do huge pages help? :: Entries times page size, the memory covered by the TLB; larger pages multiply it.

### Flashcards
- Page vs frame :: Page: fixed-size block of virtual memory. Frame: same-size block of physical memory.
- Page table :: Per-process table mapping virtual page numbers to physical frame numbers plus protection/status bits.
- Single-level page table size, 32-bit, 4 KB pages, 4 B PTE :: 2^20 entries * 4 B = 4 MB per process.
- x86-64 paging :: 4-level page tables (9+9+9+9 bits) plus 12-bit offset for 48-bit addresses; 5-level for 57-bit.
- TLB :: Small fast associative cache of recent virtual-to-physical translations in the MMU.
- Dirty bit :: Set when a page is written; a dirty page must be written back to disk before its frame is reused.
- EAT formula with TLB :: EAT = h * (TLB + mem) + (1 - h) * (TLB + k*mem + mem) for a k-level table.
- Paging fragmentation :: No external fragmentation; internal fragmentation in the last page of each region.

# OS 13: Segmentation and segmentation with paging
<!-- mins: 8 | tags: os, memory, segmentation -->

> [!TLDR]
> **Segmentation** splits memory into variable-size logical units (code, data, heap, stack), each with its own **base, limit and permissions**; an address is (segment, offset) and offsets past the limit trap, which is where "segmentation fault" comes from. It brings back external fragmentation, so real systems paged each segment (Multics, x86-32), and x86-64 now uses a flat model where paging does all the protection.

> [!DEF] Segmentation
> A memory-management scheme that divides a process's memory into variable-size logical pieces called segments (code, data, heap, stack), each placed contiguously in RAM with its own start address, length and permissions; an address is a (segment, offset) pair.

> [!DEF] Segment table
> A per-process table with one entry per segment holding its base (where it starts in physical memory), its limit (its length) and its permission bits.

> [!DEF] Segmentation fault (segfault)
> The error raised when a program touches memory it is not allowed to: originally an offset beyond a segment's limit, today almost always an access to an unmapped page or one lacking the needed permission. Linux reports it to the process as the signal SIGSEGV.

## The problem

Paging cuts memory into equal pieces that mean nothing to the programmer. But programmers think in logical units: code, global data, heap, stack, a big array. Each has its own size, growth pattern and permissions. **Segmentation** models memory the way programmers see it.

## Intuition

> [!ANALOGY] Chapters vs booklets
> Paging is cutting a book into equal 4-page booklets regardless of chapters. Segmentation is splitting the book by chapters: each chapter has its own length, and you can lend out or protect one chapter on its own.

## Mechanism

A logical address is a pair: **(segment number, offset)**.

Each process has a **segment table**; each entry has:

- **Base**: starting physical address of the segment.
- **Limit**: length of the segment.
- Protection bits (read/write/execute) and a valid bit.

```text
(s, d) --> segment_table[s] = {base, limit}
           d < limit ?  no  --> trap (segmentation fault)
                        yes --> physical = base + d
```

## Worked example

| Segment | Base | Limit |
|---|---|---|
| 0 | 1400 | 1000 |
| 1 | 6300 | 400 |
| 2 | 4300 | 400 |
| 3 | 3200 | 1100 |
| 4 | 4700 | 1000 |

- (2, 53): 53 < 400, physical = 4300 + 53 = **4353**.
- (3, 852): 852 < 1100, physical = 3200 + 852 = **4052**.
- (0, 1222): 1222 >= 1000, **trap**: addressing error.

This is the origin of the term **segmentation fault**. Today a "segfault" on Linux is almost always a page-level protection violation (unmapped page or wrong permission), but the name stuck.

```diagram
{"type":"matrix","title":"Segment table lookups","rows":["seg 0","seg 1","seg 2","seg 3","seg 4"],"cols":["Base","Limit"],
 "values":[[1400,1000],[6300,400],[4300,400],[3200,1100],[4700,1000]],
 "steps":[
  {"hl":[[2,1]],"note":"(2, 53): index row 2, check 53 < limit 400. OK."},
  {"hl":[[2,0]],"note":"Add base: 4300 + 53 = 4353."},
  {"hl":[[3,0],[3,1]],"note":"(3, 852): 852 < 1100, so 3200 + 852 = 4052."},
  {"hl":[[0,1]],"note":"(0, 1222): 1222 ≥ limit 1000. The hardware traps before touching memory: a segmentation fault."}]}
```

```diagram
{"type":"stack","title":"Physical memory for the table above (address grows down)","layers":[
 {"label":"seg 0 (1000)","tag":"1400"},
 {"label":"free 800","tag":"2400","hl":true},
 {"label":"seg 3 (1100)","tag":"3200"},
 {"label":"seg 2 (400)","tag":"4300"},
 {"label":"seg 4 (1000)","tag":"4700"},
 {"label":"free 600","tag":"5700","hl":true},
 {"label":"seg 1 (400)","tag":"6300"}],
 "caption":"Variable-size segments leave variable-size holes: 1400 free in total, but an 1100-unit segment cannot be placed. External fragmentation is back."}
```

## Pros and cons

Pros:

- Matches the program's logical structure.
- Natural protection: code segment read-only and executable, data non-executable.
- Easy sharing of a whole segment (e.g. a shared library's code).
- Segments can grow independently (stack, heap).

Cons:

- Segments are variable size and contiguous in physical memory, so **external fragmentation** returns, along with compaction.
- Large segments are hard to place and to swap.

## Paging vs segmentation

| | Paging | Segmentation |
|---|---|---|
| Unit size | Fixed (page) | Variable (segment) |
| Visible to programmer | No | Yes (logical units) |
| Fragmentation | Internal | External |
| Address | Single linear number split by hardware | (segment, offset) pair |
| Table | Page table (page -> frame) | Segment table (base, limit) |
| Sharing/protection granularity | Per page | Per logical unit |

## Segmentation with paging

Combine the logical view of segments with the allocation convenience of pages: each segment is itself paged.

```text
logical (segment, offset)
   -> segment table gives the base of that segment's page table (and the limit)
   -> offset split into (page, page offset)
   -> page table gives the frame
   -> physical = frame + page offset
```

> [!DEF] Linear address
> On x86, the intermediate address produced after segmentation (segment base plus offset) and before paging translates it into a physical address.

Used by **Multics** and by **Intel x86 in 32-bit protected mode**: a logical address goes through segmentation to a **linear address**, then through paging to a physical address.

```diagram
{"type":"flow","title":"x86-32: segmentation, then paging","gap":[180,96],"nodes":[
 {"id":"l","label":"Logical address","sub":"(selector, offset)","kind":"tensor","col":0,"row":0},
 {"id":"s","label":"Segment unit","sub":"base + offset, limit check","col":1,"row":0},
 {"id":"lin","label":"Linear address","sub":"32 bits","kind":"tensor","col":2,"row":0},
 {"id":"p","label":"Paging unit","sub":"page table walk","col":2,"row":1},
 {"id":"ph","label":"Physical address","kind":"store","col":1,"row":1,"hl":true}],
 "edges":[{"from":"l","to":"s"},{"from":"s","to":"lin"},{"from":"lin","to":"p"},{"from":"p","to":"ph"}],
 "caption":"Segments give logical protection; paging gives allocation in fixed frames, so no external fragmentation."}
```

No external fragmentation (segments are paged), but you keep per-segment protection.

## What modern systems actually do

On **x86-64**, segmentation is essentially disabled: code and data segments have base 0 and cover the whole address space (the **flat model**). Only the FS and GS segment registers still have a meaningful base, used to point at **thread-local storage** and per-CPU kernel data.

> [!DEF] Virtual memory area (VMA)
> The Linux kernel's record of one contiguous range of a process's virtual addresses that shares the same permissions and backing (for example the heap, the stack, or one mapped file).

The logical segments (text, data, heap, stack) still exist, but they are implemented as regions of the virtual address space (Linux calls them VMAs, virtual memory areas) with page-level permissions. So "segments" today is a software concept, enforced by paging.

> [!KEY]
> The idea of segmentation (named regions with their own permissions) survived; the hardware mechanism did not. Run `cat /proc/self/maps` to see a process's "segments" as VMAs.

## Pitfalls

> [!PITFALL]
> - Saying modern Linux uses segmentation for memory protection: it uses paging; segmentation is vestigial on x86-64.
> - Mixing up which scheme has which fragmentation: segmentation is external, paging is internal.
> - Forgetting the limit check is what produces the trap.

> [!DEEP] Where segment registers still matter
> - **Thread-local storage.** On x86-64 Linux, user-space FS base points at the current thread's TLS block, so `thread_local int x` compiles to `mov %fs:offset, %eax`. Setting it is `arch_prctl(ARCH_SET_FS)` or the `WRFSBASE` instruction (FSGSBASE, enabled in Linux 5.9).
> - **Per-CPU kernel data.** The kernel uses GS for per-CPU variables. On syscall entry it runs `SWAPGS` to swap the user GS base with the kernel one; getting this wrong was the root of several security bugs (e.g. the 2019 SWAPGS speculative-execution variant).
> - **Stack canaries** read the guard value from `%fs:0x28` on x86-64 glibc, again via the TLS segment.
> - **Protection keys (MPK/PKU)** are the modern echo of per-segment protection: each page gets a 4-bit key and a per-thread register (PKRU) can disable access to all pages with a key without changing page tables, useful for isolating secrets inside one process.

### Interview angle

> [!INTERVIEW]
> Usually asked as "paging vs segmentation" or "what is a segmentation fault?". Give the table differences and then the modern twist: x86-64 uses a flat model and segfaults are really page-protection violations, reported to the process as SIGSEGV.

> [!REMEMBER]
> - Segmentation: (segment, offset); offset < limit, then base + offset; variable sizes cause external fragmentation.
> - Segmentation with paging (x86-32): logical → linear via segments, linear → physical via pages.
> - x86-64 is flat; FS/GS remain for TLS and per-CPU data; segfaults are page-permission faults.

### Check yourself
- What is a logical address under segmentation? :: A pair (segment number, offset), translated with the segment's base and checked against its limit.
- Translate (2, 53) and (0, 1222) with seg 2 = base 4300 limit 400 and seg 0 = base 1400 limit 1000. :: (2, 53) -> 4353; (0, 1222) traps since 1222 >= 1000.
- Which fragmentation does segmentation suffer from and why? :: External, because segments are variable-sized contiguous blocks.
- How does x86-64 use segmentation today? :: Flat model with base 0 for code/data; FS/GS bases point to thread-local or per-CPU data; protection is done by paging.

### Flashcards
- Segmentation :: Memory divided into variable-size logical units (code, data, stack), each with base, limit and protection.
- Segment table entry :: Base (start physical address), limit (length), protection and valid bits.
- Segmentation with paging :: Each segment is paged: segment table points to a per-segment page table; used by Multics and x86-32.
- x86-32 address path :: Logical -> segmentation -> linear address -> paging -> physical address.
- Segmentation fault today :: Access to an unmapped page or a page without required permission; kernel sends SIGSEGV.
- Paging vs segmentation fragmentation :: Paging: internal only. Segmentation: external.

# OS 14: Virtual memory, demand paging, page faults and copy-on-write
<!-- mins: 13 | tags: os, memory, virtual-memory, page-fault -->

> [!TLDR]
> **Virtual memory** gives every process a huge private address space; RAM acts as a cache of it. Pages load only when touched (**demand paging**): touching a non-present page raises a **page fault**, the kernel fetches or maps the page and restarts the instruction. **Copy-on-write** makes `fork` cheap by sharing pages read-only until someone writes. Faults are normal; only *invalid* accesses become segfaults.

> [!DEF] Virtual memory
> The operating-system technique of giving every process its own large, private address space whose pages are mapped by the hardware onto physical RAM (or kept on disk when not in RAM), so programs neither see real RAM addresses nor need all their memory to be resident.

> [!DEF] Demand paging
> Loading a page of a program into RAM only when the program first touches it, rather than loading the whole program up front.

> [!DEF] Page fault
> A CPU exception raised when a program accesses a virtual page that is not currently mapped to RAM, or accesses it in a way its permissions forbid; the kernel then loads or maps the page and retries the instruction, or kills the program if the access is truly invalid.

> [!DEF] Copy-on-write (COW)
> An optimisation in which two processes share the same physical pages, marked read-only, after a copy is requested; only when one of them writes to a page does the kernel make a private copy of that page.

## The problem

Programs want more memory than is physically present, each wants a private clean address space, and most of a program's code (error handlers, rarely used features) is never touched in a given run. Loading everything upfront wastes RAM and startup time.

## Intuition

> [!ANALOGY] Streaming, not downloading
> A streaming service does not download the whole movie before playing; it fetches the parts you are about to watch. Virtual memory does the same with a program: pages are fetched from disk only when touched. RAM acts as a cache for the full address space, whose backing store is the disk.

## Virtual memory

**Virtual memory** separates the address space a process sees from physical RAM. Each process gets a large, private, contiguous-looking space (128 TB of user space on x86-64 Linux) regardless of how much RAM exists.

Benefits:

- Programs can be larger than RAM.
- More processes fit in memory (only active pages resident), increasing CPU utilization.
- Isolation: a process cannot even name another's memory.
- Sharing: shared libraries and shared memory map the same frames into many processes.
- Cheap process creation via copy-on-write.
- Files can be mapped into memory (`mmap`).

## Demand paging

Pages are loaded only when first accessed. A page that is not in RAM has its PTE **present bit = 0**. Touching it triggers a **page fault**, a trap to the kernel, which brings it in.

**Pure demand paging** starts a process with zero pages resident; even the first instruction faults. Locality makes this work: after a burst of initial faults, the working set is in memory and faults become rare.

## Page fault handling step by step

```text
1. CPU accesses virtual address; MMU finds PTE not present -> page fault trap
2. Kernel saves state, finds the faulting address (CR2 on x86)
3. Is the address valid for this process (inside a mapped region, right permission)?
     no  -> send SIGSEGV (segfault)
     yes -> continue
4. Find a free frame; if none, run page replacement (evict a victim,
   writing it to disk first if dirty)
5. Schedule disk read of the page from swap or the backing file;
   the process blocks (another process runs meanwhile)
6. I/O completes (interrupt); kernel updates the PTE: frame number, present = 1
7. Process becomes ready; when scheduled, the faulting instruction is restarted
```

Instruction restart is essential: the hardware must be able to re-execute the faulting instruction as if nothing happened.

```diagram
{"type":"sequence","title":"A major page fault, step by step","actors":["Process","Kernel","Disk"],"gap":170,"reveal":true,"messages":[
 {"from":"Process","to":"Process","label":"load [0x7f3a1000]","why":"The MMU finds the PTE with present = 0 and raises a page-fault trap; the instruction has not completed."},
 {"from":"Process","to":"Kernel","label":"#PF, address in CR2","why":"The CPU switches to kernel mode and runs the fault handler with the faulting address."},
 {"from":"Kernel","to":"Kernel","label":"VMA valid? perms ok?","hl":true,"why":"If the address is not in any mapped region (or the access breaks its permissions), the kernel sends SIGSEGV instead."},
 {"from":"Kernel","to":"Kernel","label":"free frame or evict","why":"If no frame is free, page replacement picks a victim; a dirty victim is written out first."},
 {"from":"Kernel","to":"Disk","label":"read page from swap / file","why":"The process is blocked; the scheduler runs someone else during the I/O."},
 {"from":"Disk","to":"Kernel","label":"I/O complete interrupt","why":"The kernel fills in the PTE: frame number, present = 1."},
 {"from":"Kernel","to":"Process","label":"return; restart instruction","why":"The process is made ready; when it runs, the same load executes again and now succeeds."}]}
```

> [!DEF] Major page fault
> A page fault that can only be resolved by reading the page from disk (swap or a file), costing microseconds to milliseconds; a minor fault, by contrast, finds the page already in RAM and only has to map it.

**Minor vs major faults**:

- **Minor (soft)**: page is already in RAM (e.g. in the page cache or shared by another process), just not mapped yet. Microseconds.
- **Major (hard)**: requires disk I/O. Milliseconds on HDD, tens to hundreds of microseconds on SSD.
- An **invalid** access (no mapping at all, or write to read-only) becomes a segfault, not a load.

## Worked example: cost of page faults

Memory access 200 ns, page fault service time 8 ms (8,000,000 ns), fault probability p.

EAT = (1 - p) * 200 + p * 8,000,000

$$
\text{EAT} = (1-p)\,t_{\text{mem}} + p\,t_{\text{fault}}
$$

Here \( p \) is the probability that an access page-faults, \( t_{\text{mem}} \) is a normal memory access and \( t_{\text{fault}} \) the full fault service time (trap, disk read, restart).

- p = 1/1000: EAT = 199.8 + 8000 = about **8.2 microseconds**, a 40x slowdown.
- To keep slowdown under 10% (EAT < 220 ns): 200 + 7,999,800 p < 220, so p < 2.5 * 10^-6, i.e. fewer than **one fault per 400,000 accesses**.

Lesson: major faults must be extremely rare. Running out of RAM is catastrophic for performance.

> [!KEY]
> A major fault costs about as much as 40,000 memory accesses. Virtual memory only works because locality keeps the fault rate in the parts-per-million range.

## Copy-on-write (COW)

`fork()` must give the child a copy of the parent's memory. Copying GBs immediately would be slow, especially since the child usually calls `exec` right away and discards it all.

COW instead:

1. On fork, the child gets a copy of the **page tables**, pointing at the same frames.
2. All those pages are marked **read-only** in both processes.
3. Reads proceed normally from the shared frames.
4. On a **write**, the MMU raises a protection fault. The kernel sees the page is COW, allocates a new frame, copies the page, maps it writable for the writer, and restarts the instruction.

```text
after fork:      parent PT --\
                              >-- frame 42 (read-only, shared)
                 child  PT --/
child writes:    parent PT ----- frame 42
                 child  PT ----- frame 77 (private copy, writable)
```

```diagram
{"type":"flow","title":"Copy-on-write after fork()","gap":[180,90],"nodes":[
 {"id":"p","label":"Parent page table","col":0,"row":0},
 {"id":"c","label":"Child page table","col":0,"row":1},
 {"id":"f42","label":"Frame 42","sub":"read-only, refcount 2","kind":"store","col":1,"row":0.5},
 {"id":"f77","label":"Frame 77","sub":"not yet used","kind":"store","col":2,"row":1,"dim":true}],
 "edges":[{"from":"p","to":"f42","label":"R"},{"from":"c","to":"f42","label":"R"}],
 "steps":[
  {"note":"fork() copied only the page tables. Both point at frame 42, marked read-only in both, refcount 2."},
  {"nodes":[{"id":"p","label":"Parent page table","col":0,"row":0},{"id":"c","label":"Child page table","sub":"write → protection fault","col":0,"row":1,"hl":true},{"id":"f42","label":"Frame 42","sub":"read-only, refcount 2","kind":"store","col":1,"row":0.5},{"id":"f77","label":"Frame 77","sub":"not yet used","kind":"store","col":2,"row":1}],"note":"The child writes. The MMU sees a read-only PTE and faults; the kernel recognises a COW page, not a real violation."},
  {"nodes":[{"id":"p","label":"Parent page table","col":0,"row":0},{"id":"c","label":"Child page table","col":0,"row":1},{"id":"f42","label":"Frame 42","sub":"refcount 1","kind":"store","col":1,"row":0.5},{"id":"f77","label":"Frame 77","sub":"private copy, RW","kind":"store","col":2,"row":1,"hl":true}],"edges":[{"from":"p","to":"f42","label":"R"},{"from":"c","to":"f77","label":"RW","hl":true}],"note":"Kernel copies the page into frame 77, maps it writable for the child and restarts the write. The parent's page is untouched (it becomes writable again on its next write fault, since refcount is now 1)."}]}
```

Only pages actually written get copied. Redis uses this for background snapshots: it forks, and the child writes a consistent snapshot while the parent keeps serving; memory grows only by the pages modified meanwhile.

`vfork()` and `posix_spawn()` go further by not even copying page tables when the child will immediately exec.

## Related mechanisms

> [!DEF] Swap space
> An area of disk (a partition or file) where the kernel stores pages evicted from RAM that have no file of their own to be reloaded from, such as heap and stack pages.

> [!DEF] OOM killer
> The Linux kernel routine that, when memory is truly exhausted, picks a process (by its `oom_score`) and kills it to free memory; it exists because Linux lets programs allocate more memory than it can actually back (overcommit).

- **Zero-fill-on-demand**: new heap/stack pages map to a shared zero page until written, then get a fresh zeroed frame.
- **mmap of files**: file contents are paged in on access via page faults; dirty pages are written back to the file. Used for loading executables and libraries and by databases.
- **Swap space**: disk area holding evicted anonymous pages (heap, stack), which have no file to return to.
- **Overcommit**: Linux by default lets `malloc` succeed beyond available RAM, since many allocations are never fully touched. If memory really runs out, the **OOM killer** picks a process (based on `oom_score`) and kills it.

## Pitfalls

> [!PITFALL]
> - "Virtual memory means using disk as RAM." That is just swapping, one use of it. Virtual memory is the address translation layer; it exists even with no swap configured.
> - "A page fault is an error." Most page faults are normal and expected (demand paging, COW). Only invalid accesses become segfaults.
> - `malloc` success does not guarantee the memory is backed by RAM on Linux (overcommit).

> [!DEEP] Page faults as a production engineer sees them
> - **Measure them.** `ps -o min_flt,maj_flt -p PID`, `/usr/bin/time -v`, or `perf stat -e page-faults,major-faults`. A service with steady major faults is short of RAM even if `free` looks fine.
> - **Overcommit modes.** `vm.overcommit_memory` = 0 (heuristic, default), 1 (always say yes), 2 (strict: commit limit = swap + `overcommit_ratio`% of RAM). Strict mode makes `malloc` fail cleanly instead of the OOM killer firing later. Containers hit the **cgroup** memory limit first: the cgroup OOM killer acts even when the host has free RAM.
> - **Fault-around.** On a file-backed read fault Linux maps up to 16 neighbouring pages already in the page cache, turning many future minor faults into none.
> - **Avoid faults on hot paths.** Latency-critical programs call `mlockall(MCL_CURRENT | MCL_FUTURE)` and pre-touch memory at start-up; `MAP_POPULATE` pre-faults an mmap; `madvise(MADV_DONTNEED)` returns memory, `MADV_WILLNEED` prefetches.
> - **COW pitfalls.** Redis's fork snapshot can double memory if the write rate is high, and Transparent Huge Pages make it worse (one write copies 2 MB instead of 4 KB), which is why Redis warns when THP is enabled.
> - **userfaultfd** lets a user-space thread handle faults for a region; it powers post-copy live migration of VMs (QEMU) and CRIU process restore.

### Interview angle

> [!INTERVIEW]
> "What happens on a page fault?" is a top OS question: give the 7 steps, mention valid vs invalid check and instruction restart. "How does fork stay fast?" COW. "What is virtual memory and why do we need it?" Isolation, larger-than-RAM programs, sharing, simpler programming. Bonus: minor vs major faults, OOM killer.

> [!REMEMBER]
> - Page fault = trap on a non-present/forbidden PTE; kernel validates, loads or maps, restarts the instruction; invalid → SIGSEGV.
> - Major faults cost milliseconds; EAT = (1 − p)·mem + p·fault, so p must be in the parts-per-million.
> - COW: fork shares frames read-only and copies a page only on its first write.

### Check yourself
- What is demand paging? :: Loading a page into RAM only when it is first accessed, triggered by a page fault on a not-present PTE.
- List the main steps of handling a page fault. :: Trap; check address validity (else SIGSEGV); find free frame or evict; read page from disk while process blocks; update PTE; restart instruction.
- Minor vs major page fault? :: Minor: page already in RAM, only the mapping is missing. Major: page must be read from disk.
- How does copy-on-write make fork fast? :: Parent and child share frames marked read-only; a page is copied only when one of them writes to it.
- With 200 ns memory, 8 ms fault service, what fault rate keeps slowdown under 10%? :: Fewer than about 1 fault per 400,000 accesses (p < 2.5e-6).

### Flashcards
- Virtual memory :: Abstraction giving each process a large private address space mapped to RAM by page tables, with disk as backing store.
- Page fault :: Trap when accessing a page whose PTE is not present or lacks permission; kernel loads/maps the page or sends SIGSEGV.
- Pure demand paging :: Start a process with no pages in memory; every page is brought in on first access.
- Copy-on-write :: After fork, pages are shared read-only and copied only on the first write by either process.
- Instruction restart :: After handling a fault, the faulting instruction re-executes as if the fault never happened.
- OOM killer :: Linux mechanism that kills a process (by oom_score) when memory is truly exhausted, a consequence of overcommit.
- Swap space :: Disk area for evicted anonymous pages that have no backing file.
- EAT with page faults :: EAT = (1 - p) * memory_time + p * fault_service_time.

# OS 15: Page replacement and thrashing
<!-- mins: 14 | tags: os, memory, page-replacement, thrashing -->

> [!TLDR]
> When RAM is full, a page fault must **evict** a page. **OPT** (evict the page used farthest in the future) is optimal but needs clairvoyance; **LRU** approximates it using the past; **FIFO** is simple but can suffer **Belady's anomaly** (more frames, more faults). Real kernels use cheap LRU approximations (**clock**, active/inactive lists). If working sets do not fit, the system **thrashes**: all paging, no work.

> [!DEF] Page replacement algorithm
> The rule the kernel uses to choose which resident page to evict from RAM when a page fault needs a frame and none is free.

> [!DEF] Least recently used (LRU)
> A replacement policy that evicts the item (page, cache entry) that has gone unused for the longest time, betting that the recent past predicts the near future.

> [!DEF] Belady's anomaly
> The counter-intuitive situation in which giving a page replacement algorithm more frames causes more page faults on the same sequence of accesses; it can happen with FIFO but not with LRU or the optimal policy.

> [!DEF] Thrashing
> A state in which processes together need more pages than fit in RAM, so they page-fault continuously and the system spends almost all its time moving pages to and from disk while doing little useful work.

## The problem

On a page fault with no free frame, the OS must evict some page. Choose badly and you evict a page needed a moment later, causing another fault. The goal: **minimize page faults**.

## Intuition

> [!ANALOGY] Three books on a desk
> Your desk holds 3 books; the rest are on a shelf across the room. When you need a fourth, which book goes back? The one you will not need for the longest time is ideal, but you cannot see the future. The one you have not touched for the longest time is a good guess.

## The algorithms

> [!DEF] Optimal page replacement (OPT, Belady's MIN)
> The page replacement policy that evicts the page whose next use lies farthest in the future. It gives the fewest possible faults but needs knowledge of future accesses, so it serves only as a benchmark.

- **FIFO**: evict the page that has been in memory longest. Simple queue. Ignores usage, so it may evict a heavily used page.
- **Optimal (OPT, Belady's MIN)**: evict the page whose next use is farthest in the future. Provably minimal faults, but needs future knowledge; used as a benchmark.
- **LRU (Least Recently Used)**: evict the page unused for the longest time. Uses the past to approximate the future (locality). Excellent in practice but costly to implement exactly.
- **Clock (Second Chance)**: an efficient LRU approximation (below).
- **LFU / MFU**: by use counts; rarely used for paging.

## Worked example

Reference string: `1 2 3 4 1 2 5 1 2 3 4 5`, 3 frames. F = fault.

**FIFO (3 frames)**

```text
ref:    1  2  3  4  1  2  5  1  2  3  4  5
f1:     1  1  1  4  4  4  5  5  5  5  5  5
f2:        2  2  2  1  1  1  1  1  3  3  3
f3:           3  3  3  2  2  2  2  2  4  4
fault:  F  F  F  F  F  F  F  .  .  F  F  .
```

**9 faults.**

**LRU (3 frames)**

```text
ref:    1  2  3  4  1  2  5  1  2  3  4  5
f1:     1  1  1  4  4  4  5  5  5  3  3  3
f2:        2  2  2  1  1  1  1  1  1  4  4
f3:           3  3  3  2  2  2  2  2  2  5
fault:  F  F  F  F  F  F  F  .  .  F  F  F
```

At ref 3 (position 10), recency is 2 (just used), 1, then 5 (least recent), so 5 is evicted. **10 faults**: LRU does worse than FIFO on this adversarial string, which is fine; no practical policy is best on every input.

**OPT (3 frames)**

```text
ref:    1  2  3  4  1  2  5  1  2  3  4  5
f1:     1  1  1  1  1  1  1  1  1  3  3  3
f2:        2  2  2  2  2  2  2  2  2  4  4
f3:           3  4  4  4  5  5  5  5  5  5
fault:  F  F  F  F  .  .  F  .  .  F  F  .
```

At 4: future uses of 1, 2, 3 are at positions 5, 6, 10; evict 3 (farthest). At 5: 1, 2, 4 next used at 8, 9, 11; evict 4. At 3: 1 and 2 are never used again, evict either. **7 faults**, the minimum.

```diagram
{"type":"array","title":"Same string, 3 frames: FIFO vs LRU vs OPT","rows":[{"label":"FIFO (1 F)","cells":[1,"",""],"indices":false,"bad":[0]},{"label":"LRU (1 F)","cells":[1,"",""],"indices":false,"bad":[0]},{"label":"OPT (1 F)","cells":[1,"",""],"indices":false,"bad":[0]}],
 "steps":[
  {"rows":[{"label":"FIFO (1 F)","cells":[1,"",""],"indices":false,"bad":[0]},{"label":"LRU (1 F)","cells":[1,"",""],"indices":false,"bad":[0]},{"label":"OPT (1 F)","cells":[1,"",""],"indices":false,"bad":[0]}],"note":"Ref 1 of 12 = page 1. Frames start empty, so the first 3 refs are compulsory faults for every policy (red = fault, green = hit)."},
  {"rows":[{"label":"FIFO (2 F)","cells":[1,2,""],"indices":false,"bad":[1]},{"label":"LRU (2 F)","cells":[1,2,""],"indices":false,"bad":[1]},{"label":"OPT (2 F)","cells":[1,2,""],"indices":false,"bad":[1]}],"note":"Ref 2 of 12 = page 2: FIFO fault, LRU fault, OPT fault."},
  {"rows":[{"label":"FIFO (3 F)","cells":[1,2,3],"indices":false,"bad":[2]},{"label":"LRU (3 F)","cells":[1,2,3],"indices":false,"bad":[2]},{"label":"OPT (3 F)","cells":[1,2,3],"indices":false,"bad":[2]}],"note":"Ref 3 of 12 = page 3: FIFO fault, LRU fault, OPT fault."},
  {"rows":[{"label":"FIFO (4 F)","cells":[4,2,3],"indices":false,"bad":[0]},{"label":"LRU (4 F)","cells":[4,2,3],"indices":false,"bad":[0]},{"label":"OPT (4 F)","cells":[1,2,4],"indices":false,"bad":[2]}],"note":"Ref 4 = page 4: FIFO and LRU evict 1 (oldest / least recent); OPT looks ahead (1 at ref 5, 2 at ref 6, 3 at ref 10) and evicts 3."},
  {"rows":[{"label":"FIFO (5 F)","cells":[4,1,3],"indices":false,"bad":[1]},{"label":"LRU (5 F)","cells":[4,1,3],"indices":false,"bad":[1]},{"label":"OPT (4 F)","cells":[1,2,4],"indices":false,"ok":[0]}],"note":"Ref 5 of 12 = page 1: FIFO evicts 2, LRU evicts 2, OPT hit."},
  {"rows":[{"label":"FIFO (6 F)","cells":[4,1,2],"indices":false,"bad":[2]},{"label":"LRU (6 F)","cells":[4,1,2],"indices":false,"bad":[2]},{"label":"OPT (4 F)","cells":[1,2,4],"indices":false,"ok":[1]}],"note":"Ref 6 of 12 = page 2: FIFO evicts 3, LRU evicts 3, OPT hit."},
  {"rows":[{"label":"FIFO (7 F)","cells":[5,1,2],"indices":false,"bad":[0]},{"label":"LRU (7 F)","cells":[5,1,2],"indices":false,"bad":[0]},{"label":"OPT (5 F)","cells":[1,2,5],"indices":false,"bad":[2]}],"note":"Ref 7 of 12 = page 5: FIFO evicts 4, LRU evicts 4, OPT evicts 4."},
  {"rows":[{"label":"FIFO (7 F)","cells":[5,1,2],"indices":false,"ok":[1]},{"label":"LRU (7 F)","cells":[5,1,2],"indices":false,"ok":[1]},{"label":"OPT (5 F)","cells":[1,2,5],"indices":false,"ok":[0]}],"note":"Ref 8 of 12 = page 1: FIFO hit, LRU hit, OPT hit."},
  {"rows":[{"label":"FIFO (7 F)","cells":[5,1,2],"indices":false,"ok":[2]},{"label":"LRU (7 F)","cells":[5,1,2],"indices":false,"ok":[2]},{"label":"OPT (5 F)","cells":[1,2,5],"indices":false,"ok":[1]}],"note":"Ref 9 of 12 = page 2: FIFO hit, LRU hit, OPT hit."},
  {"rows":[{"label":"FIFO (8 F)","cells":[5,3,2],"indices":false,"bad":[1]},{"label":"LRU (8 F)","cells":[3,1,2],"indices":false,"bad":[0]},{"label":"OPT (6 F)","cells":[3,2,5],"indices":false,"bad":[0]}],"note":"Ref 10 = page 3: FIFO evicts 1 (oldest arrival), LRU evicts 5 (least recently used), OPT evicts 1 (never used again)."},
  {"rows":[{"label":"FIFO (9 F)","cells":[5,3,4],"indices":false,"bad":[2]},{"label":"LRU (9 F)","cells":[3,4,2],"indices":false,"bad":[1]},{"label":"OPT (7 F)","cells":[3,4,5],"indices":false,"bad":[1]}],"note":"Ref 11 of 12 = page 4: FIFO evicts 2, LRU evicts 1, OPT evicts 2."},
  {"rows":[{"label":"FIFO (9 F)","cells":[5,3,4],"indices":false,"ok":[0]},{"label":"LRU (10 F)","cells":[3,4,5],"indices":false,"bad":[2]},{"label":"OPT (7 F)","cells":[3,4,5],"indices":false,"ok":[2]}],"note":"Final: FIFO 9, LRU 10, OPT 7 faults. OPT is the floor; LRU losing to FIFO here is a quirk of this adversarial string."}]}
```

## Belady's anomaly

Intuition says more frames means fewer faults. With FIFO, not always. Same string with **4 frames**:

```text
ref:    1  2  3  4  1  2  5  1  2  3  4  5
fault:  F  F  F  F  .  .  F  F  F  F  F  F
```

Frames fill with 1 2 3 4; at 5 FIFO evicts 1, then 1 evicts 2, 2 evicts 3, 3 evicts 4, 4 evicts 5, 5 evicts 1: **10 faults** with 4 frames vs 9 with 3.

```diagram
{"type":"bars","title":"FIFO faults on 1 2 3 4 1 2 5 1 2 3 4 5","items":[
 {"label":"1 frame","value":12},{"label":"2 frames","value":12},{"label":"3 frames","value":9},
 {"label":"4 frames","value":10,"hl":true,"note":"more frames, more faults"},{"label":"5 frames","value":5}],
 "caption":"The curve should only go down as frames are added; FIFO's bump at 4 frames is Belady's anomaly."}
```

LRU and OPT never show this anomaly. They are **stack algorithms**: the set of pages in memory with n frames is always a subset of the set with n + 1 frames.

## Implementing LRU and the Clock algorithm

Exact LRU needs a timestamp or list update on **every memory access**, too slow in software. Hardware gives a single **reference (accessed) bit** per page, set on access.

> [!DEF] Clock algorithm (second chance)
> A cheap approximation of LRU: pages sit in a circle with a hardware-set "recently used" bit, and a pointer sweeps around clearing set bits and evicting the first page whose bit is already clear.

**Clock / second chance**: frames in a circular list with a "hand".

```text
On replacement:
  look at the page under the hand
  if ref bit == 1: clear it to 0 (second chance), advance hand
  if ref bit == 0: evict this page, put new page here, advance hand
```

Recently used pages survive one sweep. If all bits are 1, it degenerates to FIFO after one full rotation.

```diagram
{"type":"array","title":"Clock: page E faults in, all 4 frames full","rows":[{"label":"page","cells":["A","B","C","D"]},{"label":"ref bit","cells":[1,0,1,1]}],
 "pointers":[{"row":0,"at":0,"label":"hand"}],
 "steps":[
  {"rows":[{"label":"page","cells":["A","B","C","D"],"hl":[0]},{"label":"ref bit","cells":[1,0,1,1],"hl":[0]}],"pointers":[{"row":0,"at":0,"label":"hand"}],"note":"Hand at A: ref bit 1, so A was used recently. Give it a second chance."},
  {"rows":[{"label":"page","cells":["A","B","C","D"],"hl":[1]},{"label":"ref bit","cells":[0,0,1,1],"hl":[1]}],"pointers":[{"row":0,"at":1,"label":"hand"}],"note":"A's bit is cleared to 0 and the hand advances. B has ref bit 0: not used since the last sweep."},
  {"rows":[{"label":"page","cells":["A","E","C","D"],"ok":[1]},{"label":"ref bit","cells":[0,1,1,1],"ok":[1]}],"pointers":[{"row":0,"at":2,"label":"hand"}],"note":"Evict B, load E in its frame with ref bit 1, advance the hand. A will be evicted next time unless it is touched before the hand returns."}]}
```

**Enhanced clock** also considers the dirty bit, preferring (ref 0, dirty 0) victims because clean pages need no write-back.

Linux uses LRU approximations with **active and inactive lists** (and since 6.1 the multi-generational LRU, MGLRU). In applications, LRU caches are built exactly with a hash map plus doubly linked list (the classic LeetCode 146).

## Frame allocation: local vs global

- **Global replacement**: victim can come from any process. Better throughput; one process can steal from others.
- **Local replacement**: victim from the faulting process's own frames. More predictable per-process performance.

## Thrashing

When processes do not have enough frames to hold the pages they actively use, they fault constantly; each fault evicts a page someone needs next. The system spends its time paging rather than computing.

```text
CPU
util  |        ____
      |      /     \
      |    /         \  <- thrashing
      |  /             \___
      +--------------------------
         degree of multiprogramming
```

A naive OS sees low CPU utilization and admits more processes, making it worse.

```diagram
{"type":"plot","title":"Thrashing: CPU utilization vs processes in memory","x":[0,14],"y":[0,100],"xlabel":"degree of multiprogramming","ylabel":"CPU %","series":[
 {"label":"CPU utilization","fn":"100*(1-exp(-x/2))*exp(-pow(max(0,x-6)/3,2))"}],
 "marks":[{"x":6,"label":"working sets stop fitting"},{"at":[10,17],"label":"thrashing"}],
 "caption":"Past the knee, each extra process steals frames others need, so everyone faults and the CPU waits on the disk."}
```

> [!KEY]
> Thrashing is a memory problem that looks like an idle CPU. The cure is fewer processes or more RAM, never "admit more work to use the idle CPU".

Symptoms: very high page-fault rate, disk constantly busy, CPU mostly idle, everything slow.

## Working set model

> [!DEF] Working set
> The set of distinct pages a process has referenced during a recent window of time (or of its last N memory references); it approximates the memory the process needs resident to run without frequent faults.

The **working set** W(t, delta) is the set of distinct pages referenced in the last delta references (the window). It approximates the pages the process currently needs (its locality).

- If the sum of all working-set sizes D exceeds the number of frames, thrashing will occur.
- Policy: give each process enough frames for its working set; if D > total frames, **suspend (swap out) a process** entirely rather than let everyone thrash.

**Page-fault frequency (PFF)** is a simpler control: set upper and lower bounds on each process's fault rate. Above the upper bound, give it more frames; below the lower bound, take frames away. If no frames are free, suspend a process.

Practical fixes: add RAM, run fewer processes, reduce memory footprint, fix memory leaks, improve locality of access patterns.

## Pitfalls

> [!PITFALL]
> - Saying LRU always beats FIFO: usually, not always.
> - Saying Belady's anomaly affects LRU: it does not; only non-stack algorithms like FIFO.
> - Confusing thrashing with high CPU load; thrashing usually shows low CPU utilization and high disk I/O.

> [!DEEP] How Linux actually reclaims memory
> - **Two kinds of pages.** File-backed pages (page cache, executables) can simply be dropped if clean, since the file is the backing copy; anonymous pages (heap, stack) must go to swap. `vm.swappiness` (0-200) biases reclaim between the two.
> - **Active/inactive lists.** Classic Linux keeps per-type LRU lists; a page must be referenced twice to be promoted to active, which resists **scan pollution** (one big sequential read flushing the cache). The same idea appears in databases as LRU-K, 2Q and ARC.
> - **MGLRU** (Linux 6.1, from Google) replaces the two lists with several generations aged by scanning page tables, cutting reclaim CPU cost and improving tail latency on Android and ChromeOS.
> - **Watermarks.** `kswapd` reclaims in the background when free memory drops below the *low* watermark; below *min*, allocating threads do **direct reclaim** themselves, which shows up as latency spikes. Watch `/proc/vmstat` (`pgscan`, `pgsteal`, `allocstall`) and **PSI** (`/proc/pressure/memory`).
> - **Thrashing today** rarely looks like the textbook graph because servers often run without swap: instead, the page cache shrinks until executables themselves are evicted and re-read, and the box freezes before the OOM killer fires. User-space daemons like **systemd-oomd** and Meta's **oomd** kill early using PSI instead.
> - **Database buffer pools** (InnoDB, PostgreSQL) do their own replacement: InnoDB uses a midpoint-insertion LRU, PostgreSQL a clock-sweep with usage counts, both to survive large scans.

### Interview angle

> [!INTERVIEW]
> Expect a reference string and a frame count: count faults under FIFO, LRU and OPT. Then "What is Belady's anomaly?" and "What is thrashing and how do you fix it?" Many interviewers link this to "design an LRU cache", so mention the hash map + doubly linked list implementation.

> [!REMEMBER]
> - OPT = evict farthest next use (the minimum, a benchmark); LRU = evict least recently used; FIFO = evict oldest arrival.
> - Belady's anomaly: FIFO can fault more with more frames; stack algorithms (LRU, OPT) cannot.
> - Thrashing = sum of working sets > RAM; fix by reducing multiprogramming or adding memory.

### Check yourself
- Which algorithm gives the minimum number of page faults and why is it not used? :: OPT (evict the page used farthest in future); it needs future knowledge, so it is a benchmark.
- What is Belady's anomaly and which algorithm shows it? :: More frames causing more faults; FIFO, e.g. 1 2 3 4 1 2 5 1 2 3 4 5 gives 9 faults with 3 frames and 10 with 4.
- How does the clock algorithm work? :: Circular scan; a page with ref bit 1 gets it cleared and is skipped; the first page with ref bit 0 is evicted.
- What is thrashing and its main remedy? :: Excessive paging because working sets do not fit in RAM; reduce multiprogramming (suspend processes) or add memory.
- What is the working set? :: The set of distinct pages referenced in the most recent window of delta references.

### Flashcards
- FIFO page replacement :: Evict the page that entered memory earliest; simple; suffers Belady's anomaly.
- Optimal (OPT) replacement :: Evict the page whose next use is farthest in the future; minimal faults; needs future knowledge.
- LRU replacement :: Evict the page not used for the longest time; good approximation of OPT using locality.
- Stack algorithm property :: Pages resident with n frames are a subset of those with n+1 frames; immune to Belady's anomaly (LRU, OPT).
- Clock / second chance :: LRU approximation using reference bits and a circular hand; ref 1 gets cleared and skipped, ref 0 evicted.
- Thrashing :: System spends more time paging than executing because total working sets exceed physical memory.
- Page-fault frequency control :: Give frames to processes above an upper fault-rate bound, take from those below a lower bound.
- Enhanced clock :: Considers (ref, dirty) bits; prefers evicting clean unreferenced pages to avoid write-back.

# OS 16: Stack vs heap, malloc internals, leaks and stack overflow
<!-- mins: 12 | tags: os, memory, stack, heap -->

> [!TLDR]
> The **stack** holds call frames: allocation is one pointer move, freeing is automatic on return, but it is small (about 8 MB) and per thread. The **heap** holds anything with a run-time size or lifetime: flexible and shared by threads, but managed by an allocator (malloc) and by you, so it brings leaks, use-after-free and fragmentation. Knowing what lives where explains most memory bugs.

> [!DEF] Call stack
> A per-thread region of memory used last-in-first-out: each function call reserves a block on top by moving a stack pointer, and returning releases it, so allocation is instant and automatic but the region is small and fixed in size.

> [!DEF] Stack frame
> The block of call-stack memory belonging to one active function call: its return address, saved registers, local variables and any arguments not passed in registers.

> [!DEF] Heap (memory)
> The region of a process's memory used for allocations whose size or lifetime is only known at run time; blocks are requested and released explicitly (`malloc`/`free`, `new`/`delete`) or by a garbage collector, and are shared by all threads. Unrelated to the heap data structure.

> [!DEF] Memory allocator
> The library code (such as glibc's `malloc`) that obtains large regions of memory from the kernel and carves them into the variable-size blocks a program requests, tracking which blocks are free for reuse.

## The problem

Programs need two kinds of memory: short-lived data tied to a function call, and data whose lifetime and size are only known at run time. The **stack** and the **heap** serve these two needs with very different trade-offs.

## Intuition

> [!ANALOGY] Plates and a warehouse
> The stack is a pile of plates: you only add or remove at the top, so it is instant and automatic, but you cannot pull a plate from the middle. The heap is a warehouse: you can rent a space of any size for as long as you like, but someone has to find a free spot and you must remember to return it.

```diagram
{"type":"stack","title":"A Linux process's virtual address space","layers":[
 {"label":"Kernel space","sub":"kernel only","tag":"high"},
 {"label":"Stack (main thread)","sub":"grows down ↓","hl":true},
 {"label":"Memory-mapped region","sub":"libs, mmap, thread stacks"},
 {"label":"(unmapped gap)","sub":"room to grow"},
 {"label":"Heap","sub":"grows up ↑ via brk","hl":true},
 {"label":"BSS","sub":"zeroed globals"},
 {"label":"Data","sub":"initialised globals"},
 {"label":"Text","sub":"code, read-only + exec","tag":"low"}],
 "side":[{"label":"Dynamic","from":1,"to":4},{"label":"From the ELF file","from":5,"to":7}],
 "caption":"Stack and heap grow toward each other through a huge unmapped gap; ASLR randomises where each region starts."}
```

## The stack

Each function call pushes a **stack frame** containing:

- Return address (where to resume in the caller).
- Saved frame pointer and callee-saved registers.
- Local variables.
- Arguments that do not fit in registers (x86-64 passes the first six integer arguments in registers).

```text
high addr
| main's frame     |
| foo's frame      |   foo called by main
| bar's frame      |   bar called by foo   <- stack pointer (top)
v grows downward
```

Allocation is just moving the stack pointer: O(1), no fragmentation, freed automatically on return. The stack is also cache-friendly because it is hot and contiguous.

```diagram
{"type":"stack","title":"Call stack: main → foo → bar → return","layers":[
 {"label":"main's frame","sub":"locals of main","tag":"high"}],
 "steps":[
  {"layers":[{"label":"main's frame","sub":"locals of main","tag":"high","hl":true}],"note":"main is running; SP points at the bottom of its frame."},
  {"layers":[{"label":"main's frame","sub":"locals of main","tag":"high"},{"label":"foo's frame","sub":"ret addr → main, saved rbp, locals","hl":true,"tag":"SP"}],"note":"main calls foo: call pushes the return address, foo's prologue saves rbp and subtracts from SP for its locals. That is the whole allocation."},
  {"layers":[{"label":"main's frame","sub":"locals of main","tag":"high"},{"label":"foo's frame","sub":"ret addr → main, saved rbp, locals"},{"label":"bar's frame","sub":"ret addr → foo, saved rbp, locals","hl":true,"tag":"SP"}],"note":"foo calls bar: another frame below. Each frame records where to return."},
  {"layers":[{"label":"main's frame","sub":"locals of main","tag":"high"},{"label":"foo's frame","sub":"ret addr → main, saved rbp, locals","hl":true,"tag":"SP"}],"note":"bar returns: SP moves back up and ret jumps to the saved address. bar's locals are gone; a pointer to them now dangles."}]}
```

Limits: fixed maximum size. Linux main-thread default is usually **8 MB** (`ulimit -s`); other threads get a size set at creation (glibc default typically 8 MB too); Windows defaults to 1 MB. Each thread has its own stack.

## The heap

Memory requested at run time with `malloc`/`free` (C), `new`/`delete` (C++), or any object creation in Java/Python/JS. Lives until freed (or garbage-collected). Shared by all threads.

## How malloc works (high level, glibc)

The allocator is a user-space library; it gets big chunks from the kernel and carves them up.

1. **Getting memory from the OS**:
   - Small/medium requests: extend the heap's end with `brk`/`sbrk`.
   - Large requests (at least 128 KB by default, the mmap threshold): a separate `mmap`, returned to the OS directly on `free`.
2. **Chunks with headers**: each allocated block has a small header storing its size (and flags). That is how `free(ptr)` knows how much to release without being told.
3. **Free lists (bins)**: freed chunks are kept in lists grouped by size (per-thread `tcache`, fast bins, small and large bins) for quick reuse.
4. **Splitting and coalescing**: a large free chunk is split to satisfy a smaller request; adjacent free chunks are merged to fight external fragmentation.
5. **Arenas**: multiple heaps for different threads reduce lock contention.

```text
heap:  [hdr|  used 32  ][hdr| free 64 ][hdr| used 128 ][hdr| free 16 ]
                              ^ in a free list, may be split or coalesced
```

```diagram
{"type":"array","title":"Heap chunks: split and coalesce","rows":[{"label":"chunks","cells":["used 32","free 64","used 128","free 16"],"ok":[1,3]}],
 "steps":[
  {"rows":[{"label":"chunks","cells":["used 32","free 64","used 128","free 16"],"ok":[1,3]}],"note":"Each chunk starts with a header holding its size. Free chunks (green) sit in size-class bins."},
  {"rows":[{"label":"chunks","cells":["used 32","used 48","free 16","used 128","free 16"],"hl":[1],"ok":[2,4]}],"note":"malloc(40) rounds up to a 48-byte chunk (header + alignment) and splits the free 64 into used 48 + free 16."},
  {"rows":[{"label":"chunks","cells":["used 32","used 48","free 16","free 128","free 16"],"ok":[2,3,4],"hl":[3]}],"note":"free() on the 128 chunk: the allocator reads its size from the header, just before the pointer you passed."},
  {"rows":[{"label":"chunks","cells":["used 32","used 48","free 160"],"ok":[2]}],"note":"Neighbours are free too, so they are coalesced into one 160-byte chunk that can serve a bigger request. (Small chunks often sit in tcache/fast bins first and are merged later.)"}]}
```

Consequences:

- `free` usually does **not** return memory to the OS; it goes back to the allocator for reuse. Process RSS may not drop after freeing.
- Writing past the end of a block corrupts the next chunk's header, causing crashes far from the bug.
- Alternative allocators (jemalloc, tcmalloc, mimalloc) improve multi-threaded performance and fragmentation.

## Stack vs heap comparison

| | Stack | Heap |
|---|---|---|
| Allocation | Move stack pointer, O(1) | Allocator search, usually fast but variable |
| Deallocation | Automatic on function return | Manual (free/delete) or garbage collector |
| Size | Small, fixed (MBs) | Large, limited by virtual memory |
| Lifetime | Scope of the function call | Until freed |
| Fragmentation | None | Possible |
| Thread sharing | Private per thread | Shared by all threads |
| Typical errors | Stack overflow, returning address of a local | Leaks, double free, use-after-free |

## Worked example: classic bugs

```cpp
int* bad() {
    int x = 42;          // x lives in bad()'s stack frame
    return &x;           // dangling: frame is gone after return
}

int* good() {
    int* p = new int(42);  // heap: survives the return
    return p;              // caller must delete (prefer std::unique_ptr)
}

void leak() {
    int* p = new int[1000];
    if (true) return;      // early return: memory never freed -> leak
    delete[] p;
}
```

Modern C++ avoids most of this with RAII: `std::vector`, `std::unique_ptr`, `std::make_shared`.

## Memory leaks

> [!DEF] Memory leak
> A bug in which a program keeps memory allocated that it no longer needs and never releases it, so its memory use grows over time.

A **leak** is memory that is allocated but no longer needed or reachable and never freed. In a long-running server the footprint grows until the OOM killer strikes or the box starts swapping.

- In C/C++: missing `free`/`delete`, especially on error paths; cycles of `shared_ptr` (fix with `weak_ptr`).
- In garbage-collected languages: objects still **reachable** but unneeded: ever-growing static maps or caches without eviction, listeners never unregistered, ThreadLocals in thread pools.
- Detection: Valgrind (memcheck), AddressSanitizer/LeakSanitizer, heap profilers, Java heap dumps with a memory analyzer; watch RSS growth over time.

> [!DEF] Use-after-free
> A memory bug in which a program reads or writes a heap block after freeing it, while the allocator may already have handed that memory to other code; it is undefined behaviour and a common security hole.

Other heap bugs: **double free** (corrupts allocator lists, exploitable), **use-after-free** (reading memory now owned by someone else), **buffer overflow** (overwriting neighbouring chunks).

## Stack overflow

> [!DEF] Stack overflow
> The failure that occurs when a thread's call stack grows past its maximum size, usually through very deep recursion or huge local arrays; on Linux it hits an unmapped guard page and the process is killed with SIGSEGV.

The stack exceeds its limit. Causes:

- Infinite or very deep recursion (e.g. recursive DFS on a 10^6-node linked-list-shaped tree).
- Huge local arrays (`int a[10000000];` inside a function is 40 MB on the stack).

Mechanism: below the stack sits a **guard page** that is unmapped; touching it causes a page fault the kernel cannot satisfy, so the process gets **SIGSEGV**. Java throws `StackOverflowError`; Python raises `RecursionError` at its own recursion limit (default 1000) before the C stack overflows.

Fixes: convert recursion to iteration with an explicit stack (which lives on the heap), use tail-call-friendly designs, move big arrays to the heap (`std::vector`), or increase the stack size (`ulimit -s`, thread attributes).

Note: "heap" the memory region is unrelated to "heap" the priority-queue data structure.

## Pitfalls

> [!PITFALL]
> - Thinking each thread has its own heap: the heap is shared (allocators may use per-thread caches internally).
> - Assuming `free` lowers the process's memory usage immediately.
> - Believing garbage collection prevents all leaks.

> [!DEEP] Allocators and stacks in production
> - **Why RSS stays high.** glibc can only shrink the brk heap from the top, so one live chunk at the end pins everything below it. `malloc_trim(0)` releases free pages (via `madvise`) and `MALLOC_ARENA_MAX` limits per-thread arenas, a classic fix for Java/Python services whose native memory balloons with many threads.
> - **jemalloc / tcmalloc / mimalloc** use size classes with per-thread or per-CPU caches and slab-like runs, so most `malloc`/`free` calls touch no lock and fragmentation is bounded. They return memory with `MADV_DONTNEED` or the lazier `MADV_FREE` (Linux 4.5), which lets the kernel reclaim pages only under pressure.
> - **Stack clash (Qualys, 2017).** A large `alloca` or VLA could jump straight over the single 4 KB guard page into the heap. Linux widened the guard gap to 256 pages and GCC added `-fstack-clash-protection`, which probes every page as the stack grows.
> - **Growable stacks.** Go starts each goroutine with a 2 KB stack and, when a function prologue detects overflow, copies the whole stack to one twice the size and fixes up pointers. That is how a Go program can run a million goroutines; an OS thread reserves 8 MB of virtual stack each.
> - **Escape analysis.** The JVM and Go compiler put an object on the stack (or in registers) when they can prove it does not outlive the function, so "new means heap" is not literally true in managed languages.

### Interview angle

> [!INTERVIEW]
> "Stack vs heap?" is extremely common: give the table, then the consequences (stack is fast and automatic but small; heap is flexible but slower and error-prone). Follow-ups: "What causes a stack overflow?", "How does free know the size?" (chunk header), "How can a Java program leak memory?" (reachable but unused references). In coding rounds, mention recursion depth risk for DFS on large inputs.

> [!REMEMBER]
> - Stack: per-thread frames, O(1) pointer bump, auto-freed, ~8 MB; overflow hits a guard page → SIGSEGV.
> - Heap: shared, allocator-managed (brk for small, mmap ≥ 128 KB); size lives in a chunk header; free rarely returns memory to the OS.
> - Leaks in GC languages are reachable-but-useless objects; in C/C++ use RAII to free on every path.

### Check yourself
- What does a stack frame hold? :: Return address, saved frame pointer and registers, local variables, and spilled arguments.
- How does free know how many bytes to release? :: The allocator stores the chunk size in a header just before the returned pointer.
- How does glibc malloc get memory from the kernel? :: brk/sbrk to grow the heap for smaller requests; mmap for large ones (default threshold 128 KB).
- How can a garbage-collected program leak memory? :: By keeping unneeded objects reachable, e.g. unbounded caches/static maps or unremoved listeners.
- What happens physically on a stack overflow in Linux? :: The stack grows into an unmapped guard page; the page fault cannot be resolved and the process gets SIGSEGV.

### Flashcards
- Stack memory :: Per-thread LIFO region for call frames; O(1) allocation by moving the stack pointer; freed automatically; small fixed size.
- Heap memory :: Shared, dynamically allocated region managed by an allocator; lives until freed or collected.
- Default stack size on Linux :: Usually 8 MB for the main thread (ulimit -s); Windows 1 MB.
- malloc free lists / bins :: Lists of freed chunks grouped by size for reuse; chunks are split and coalesced.
- Memory leak :: Memory that is no longer needed but never released, so usage grows over time.
- Use-after-free :: Accessing heap memory after it was freed; undefined behaviour and a common security bug.
- Guard page :: Unmapped page next to a stack so overflow triggers a fault (SIGSEGV) instead of silent corruption.
- Fixing deep recursion :: Convert to iteration with an explicit heap-allocated stack, or raise the stack size.

# OS 17: File systems, inodes and links
<!-- mins: 13 | tags: os, file-system, inode -->

> [!TLDR]
> A file system turns a disk's numbered blocks into named files. Each file's metadata and block map live in an **inode**; the **name** lives only in a **directory entry** (name → inode number), which is why one file can have several names (**hard links**) and why `rm` just drops a name. **Journaling** logs changes before applying them so a crash needs seconds of replay, not an hours-long fsck.

> [!DEF] File system
> The part of the operating system (and the on-disk layout it maintains) that turns a storage device's numbered blocks into named files and directories with sizes, permissions and timestamps.
> *Example:* ext4, XFS, NTFS, APFS.

> [!DEF] Inode
> On Unix-style file systems, the fixed-size record that describes one file: its type, permissions, owner, size, timestamps, link count and the locations of its data blocks. It is identified by a number and does not contain the file's name.

> [!DEF] Directory entry
> One record inside a directory that maps a name to an inode number; a directory is just a special file made of such entries.

> [!DEF] File descriptor (fd)
> A small non-negative integer that a process uses to refer to an open file, pipe, socket or device; it indexes the process's table of open files kept by the kernel.
> *Example:* 0 is standard input, 1 standard output, 2 standard error.

## The problem

A disk is just a giant array of numbered blocks. Humans want named files in folders, with permissions, that grow and shrink, and survive crashes. The **file system** builds that abstraction on top of raw blocks.

## Intuition

> [!ANALOGY] A library catalogue
> A library: the shelves are disk blocks, each book's catalogue card (inode) says who owns it, how long it is, and which shelves hold its pages. The directory is the alphabetical index mapping titles to card numbers. Note the title is in the index, not on the card; that is why one card can have several titles (hard links).

## Files and file operations

A **file** is a named sequence of bytes plus metadata. Core syscalls: `open`, `read`, `write`, `lseek`, `close`, `stat`, `unlink`, `rename`, `fsync`.

`open` returns a **file descriptor**, a small integer index into the process's fd table. Convention: 0 = stdin, 1 = stdout, 2 = stderr.

Three levels of tables:

```text
per-process fd table  -> system-wide open file table  -> inode (in-memory)
 fd 3 ----------------->  { offset, mode, refcount } --> { size, blocks, ... }
```

The file **offset** lives in the open file table entry, so two fds from separate `open` calls have independent offsets, while fds shared via `fork` or `dup` share an offset.

```diagram
{"type":"flow","title":"Three tables between an fd and the data","gap":[185,90],"nodes":[
 {"id":"pa","label":"Parent fd 3","sub":"per-process table","col":0,"row":0},
 {"id":"ch","label":"Child fd 3","sub":"inherited by fork","col":0,"row":1},
 {"id":"pb","label":"Other process fd 5","sub":"separate open()","col":0,"row":2},
 {"id":"o1","label":"Open file entry","sub":"offset 4096, O_RDWR","col":1,"row":0.5,"hl":true},
 {"id":"o2","label":"Open file entry","sub":"offset 0, O_RDONLY","col":1,"row":2},
 {"id":"in","label":"inode 1234","sub":"size, blocks, mode","kind":"store","col":2,"row":1.25}],
 "edges":[{"from":"pa","to":"o1"},{"from":"ch","to":"o1"},{"from":"pb","to":"o2"},{"from":"o1","to":"in"},{"from":"o2","to":"in"}],
 "caption":"Parent and child share one open file entry, hence one offset; a separate open() gets its own offset to the same inode."}
```

## Inodes

On Unix file systems (ext4, XFS), every file has an **inode** (index node) identified by an **inode number**. The inode stores:

- File type (regular, directory, symlink, device, socket, pipe)
- Permissions (mode), owner UID, group GID
- Size, timestamps (atime, mtime, ctime)
- **Link count** (number of directory entries pointing to it)
- Pointers to data blocks (or extents)

It does **not** store the file name. `ls -i` shows inode numbers; `stat file` shows the inode contents. A file system can run out of inodes even with free space (millions of tiny files).

## Directories

A **directory** is a special file whose content is a list of `(name -> inode number)` entries. Path lookup `/home/a/notes.txt` walks: root inode, read root dir, find `home`, read its inode, find `a`, and so on. The kernel caches lookups in the **dentry cache**.

Directory structures over history: single-level, two-level, tree, and acyclic graph (tree plus links). Unix allows links, making it an acyclic graph (hard links to directories are forbidden to keep it acyclic).

## Hard links vs soft (symbolic) links

> [!DEF] Hard link
> An additional directory entry that points to the same inode as an existing name, so one file has several equal names; the file's data is freed only when the last name is removed and no process has it open.

> [!DEF] Symbolic link (symlink)
> A small separate file whose content is a path to another file or directory; opening it follows that path, so it can cross file systems but breaks ("dangles") if the target is moved or deleted.

**Hard link**: another directory entry pointing to the **same inode**. `ln target linkname`.

**Soft link (symlink)**: a separate small file (own inode) whose content is a **path** to the target. `ln -s target linkname`.

```text
hard:  "a.txt" ---\
                   >--> inode 1234 (link count 2) --> data
       "b.txt" ---/

soft:  "c.lnk" --> inode 5678 (content: "/home/u/a.txt") --> path lookup --> inode 1234
```

```diagram
{"type":"flow","title":"Hard links, a symlink, and rm a.txt","gap":[185,90],"nodes":[
 {"id":"a","label":"\"a.txt\"","sub":"dir entry","col":0,"row":0},
 {"id":"b","label":"\"b.txt\"","sub":"dir entry","col":0,"row":1},
 {"id":"c","label":"\"c.lnk\" → inode 5678","sub":"content: /home/u/a.txt","col":0,"row":2},
 {"id":"i","label":"inode 1234","sub":"link count 2","col":1,"row":0.5,"hl":true},
 {"id":"d","label":"Data blocks","kind":"store","col":2,"row":0.5}],
 "edges":[{"from":"a","to":"i"},{"from":"b","to":"i"},{"from":"i","to":"d"},{"from":"c","to":"a","label":"path lookup","style":"dashed"}],
 "steps":[
  {"note":"Two names, one inode: a.txt and b.txt are equal peers, neither is 'the original'. The symlink stores a path, not an inode number."},
  {"nodes":[{"id":"a","label":"(entry removed)","sub":"rm a.txt","kind":"external","col":0,"row":0},{"id":"b","label":"\"b.txt\"","sub":"dir entry","col":0,"row":1},{"id":"c","label":"\"c.lnk\" → inode 5678","sub":"content: /home/u/a.txt","col":0,"row":2,"hl":true},{"id":"i","label":"inode 1234","sub":"link count 1","col":1,"row":0.5,"hl":true},{"id":"d","label":"Data blocks","kind":"store","col":2,"row":0.5}],
   "edges":[{"from":"b","to":"i"},{"from":"i","to":"d"},{"from":"c","to":"a","label":"dangling","style":"dashed"}],
   "note":"rm a.txt = unlink: the entry disappears and the link count drops to 1. Data survives via b.txt, but c.lnk now points at a path that does not exist."},
  {"nodes":[{"id":"a","label":"(entry removed)","kind":"external","col":0,"row":0},{"id":"b","label":"(entry removed)","sub":"rm b.txt","kind":"external","col":0,"row":1},{"id":"c","label":"\"c.lnk\" → inode 5678","sub":"still dangling","col":0,"row":2},{"id":"i","label":"inode 1234","sub":"count 0: freed if not open","col":1,"row":0.5,"hl":true},{"id":"d","label":"Blocks freed","kind":"store","col":2,"row":0.5}],
   "edges":[{"from":"i","to":"d","style":"dashed"}],
   "note":"rm b.txt: link count 0. The inode and blocks are freed, unless some process still has the file open; then only at its last close()."}]}
```

| | Hard link | Soft link |
|---|---|---|
| Points to | Inode | Path name |
| Own inode | No (shares target's) | Yes |
| Target deleted | Data stays (link count > 0) | Link dangles (broken) |
| Across file systems | No | Yes |
| To directories | Not allowed (normally) | Allowed |
| Size | No extra | Size of the path string |

Deleting: `rm` calls `unlink`, which removes a directory entry and decrements the link count. The inode and data are freed only when the link count is 0 **and** no process has the file open. This is why deleting a huge log file that a process still writes to does not free disk space until the process closes it (`lsof | grep deleted` finds these).

## Allocation methods

How are a file's blocks laid out on disk?

**Contiguous**: file occupies consecutive blocks; directory stores start and length.
Fast sequential and random access, but external fragmentation and files cannot grow easily. Used on CD-ROMs.

**Linked**: each block holds a pointer to the next. No external fragmentation, easy growth; random access is O(n) and one bad pointer loses the rest. **FAT** moves the pointers into a table at the start of the disk (File Allocation Table), which can be cached in memory for faster lookups. Used on USB drives (FAT32, exFAT).

**Indexed**: each file has an index block listing all its block addresses. Fast random access, no external fragmentation; overhead of the index. Unix inodes use a **multi-level index**:

```text
inode: 12 direct pointers -> data blocks
       1 single indirect  -> block of pointers -> data
       1 double indirect  -> block -> blocks of pointers -> data
       1 triple indirect  -> three levels -> data
```

**Extents** (ext4, XFS, NTFS, APFS): store runs as (start block, length). One extent can describe a 128 MB contiguous region, combining the speed of contiguous allocation with flexibility.

## Worked example: max file size with inode pointers

Block size 4 KB, pointer size 4 bytes, so one block holds 4096 / 4 = 1024 pointers.

- 12 direct: 12 * 4 KB = 48 KB
- Single indirect: 1024 * 4 KB = 4 MB
- Double indirect: 1024^2 * 4 KB = 4 GB
- Triple indirect: 1024^3 * 4 KB = 4 TB

Maximum about **4 TB** (plus 4 GB + 4 MB + 48 KB). Small files need only direct pointers, so they are fast; big files cost extra block reads for indirection.

```diagram
{"type":"tree","title":"Inode block map (4 KB blocks, 1024 pointers per block)","root":{"label":"inode","children":[
 {"label":"direct ×12","sub":"48 KB"},
 {"label":"single","sub":"4 MB","children":[{"label":"1024 data"}]},
 {"label":"double","sub":"4 GB","children":[{"label":"1024 ptrs","children":[{"label":"1024² data"}]}]},
 {"label":"triple","id":"t","sub":"4 TB","hl":true,"children":[{"label":"1024 ptrs","children":[{"label":"1024² ptrs","children":[{"label":"1024³ data"}]}]}]}]},
 "caption":"Each extra level multiplies reach by 1024 and costs one more block read; small files never leave the direct pointers."}
```

## Free space management

- **Bitmap**: one bit per block (1 = used). Compact, easy to find contiguous runs. Used by ext4.
- **Free list**: linked list of free blocks.
- **Grouping/counting**: store runs of free blocks as (start, count).

## Journaling and crash consistency

> [!DEF] Journaling (file system)
> A crash-safety technique in which the file system first writes a description of a planned update to a log (the journal) and marks it committed, then applies it in place; after a crash it replays committed log entries and discards incomplete ones.

Creating a file updates several structures: inode bitmap, inode, directory, data bitmap, data block. A crash in the middle can leave them inconsistent (e.g. a block marked used but referenced by nothing, or worse, referenced by two files).

Old fix: run **fsck** at boot to scan the whole disk. Very slow on large disks.

**Journaling** (write-ahead logging):

1. Write the intended changes to a journal (log) area and a commit record.
2. Once committed, apply them to their real locations (checkpoint).
3. Free the journal space.

After a crash, **replay** committed transactions and discard uncommitted ones. Recovery takes seconds.

```diagram
{"type":"sequence","title":"Journaled file create (and where a crash can hit)","actors":["FS","Journal","Home locations"],"gap":170,"reveal":true,"messages":[
 {"from":"FS","to":"Journal","label":"TxBegin + metadata blocks","why":"The intended new versions of every metadata block go to the log first, sequentially."},
 {"divider":"crash here: no commit record, so recovery ignores the partial transaction"},
 {"from":"FS","to":"Journal","label":"TxCommit (flush)","hl":true,"why":"Once the commit record is durable the transaction is atomic: it will happen, even if we crash now."},
 {"divider":"crash here: recovery replays the logged blocks to their homes"},
 {"from":"FS","to":"Home locations","label":"checkpoint: write blocks in place","why":"Lazily copy the logged blocks to their real positions on disk."},
 {"from":"FS","to":"Journal","label":"free the log space","why":"After the checkpoint the journal entry is no longer needed; the log is circular."}]}
```

> [!KEY]
> The commit record is the atomic switch. Before it, the change never happened; after it, the change will be replayed. Databases' write-ahead logs work exactly the same way.

Modes (ext4):

- **Journal (data)**: data and metadata go through the journal; safest, data written twice.
- **Ordered** (default): only metadata journaled, but data blocks are written before the metadata commits, so files never point at garbage.
- **Writeback**: only metadata journaled, no ordering; fastest, may expose stale data after a crash.

Alternatives: **copy-on-write file systems** (ZFS, Btrfs, APFS) never overwrite in place; they write new blocks and atomically switch a root pointer, enabling cheap snapshots. **Log-structured** file systems write everything sequentially.

## VFS

Linux's **Virtual File System** layer gives one API (`open`, `read`, ...) over many file systems (ext4, XFS, NFS, procfs, tmpfs). "Everything is a file": devices (`/dev/sda`), process info (`/proc`), pipes and sockets all use file descriptors.

## Pitfalls

> [!PITFALL]
> - "The filename is in the inode." It is in the directory entry.
> - `rm` does not necessarily free space (open file handles keep the inode alive).
> - `write()` returning does not mean data is on disk; it is in the page cache until flushed. Use `fsync` for durability (databases do).

> [!DEEP] Durability is harder than it looks
> - **The atomic-replace recipe.** To update a file safely: write `file.tmp`, `fsync(tmp)`, `rename(tmp, file)` (atomic on POSIX), then `fsync` the **directory** so the rename itself is durable. Skipping the directory fsync can lose the new name after a crash.
> - **fsyncgate (2018).** PostgreSQL discovered that on Linux, if writeback fails, the error is reported to one `fsync` caller and the dirty pages may be dropped; retrying `fsync` then "succeeds" with data lost. Postgres now panics and recovers from its WAL on an fsync error.
> - **ext4 delayed allocation** picks block locations at writeback time for better contiguity; this once caused zero-length files after crashes for apps that skipped fsync, so ext4 added heuristics for the rename-over pattern.
> - **Copy-on-write file systems** (ZFS, Btrfs, APFS) never overwrite live blocks, so a crash always leaves the old tree or the new one; checksums on every block detect silent corruption, and snapshots are just kept old roots.
> - **Inodes in memory.** The kernel caches inodes and dentries; `vfs_cache_pressure` tunes how eagerly they are reclaimed. A path lookup on a hot path is mostly dentry-cache hits, which is why `stat` on millions of files is fast the second time.

### Interview angle

> [!INTERVIEW]
> "What is an inode?", "Hard link vs soft link?" and "What happens when you delete a file that is still open?" are the common ones. Also "How does journaling help?" Strong answers mention link counts and that names live in directories.

> [!REMEMBER]
> - Inode = metadata + block map, no name; directory = name → inode number.
> - Hard link = another name for the same inode (data lives while count > 0 or file open); symlink = a file holding a path (can dangle).
> - Journaling: log, commit, checkpoint; recovery replays committed transactions only.

### Check yourself
- What does an inode store, and what does it not store? :: Type, permissions, owner, size, timestamps, link count, block pointers; it does not store the file name.
- Hard link vs soft link in two lines? :: Hard link: another directory entry to the same inode; survives target deletion, same FS only. Soft link: a file containing a path; can cross FS and dangle.
- When are a file's blocks actually freed? :: When its link count reaches 0 and no process still has it open.
- With 4 KB blocks and 4-byte pointers, what does a double-indirect pointer cover? :: 1024 * 1024 blocks * 4 KB = 4 GB.
- How does journaling make crash recovery fast? :: Changes are first logged with a commit record; after a crash only the log is replayed (committed) or discarded (uncommitted) instead of scanning the whole disk.

### Flashcards
- Inode :: Per-file metadata structure: type, mode, owner, size, timestamps, link count, data block pointers; identified by inode number.
- Directory :: Special file mapping names to inode numbers.
- File descriptor :: Small integer index into a process's fd table, pointing to an open file table entry (offset, mode).
- Hard link :: Additional name (directory entry) for the same inode; increments link count; cannot cross file systems.
- Symbolic link :: Separate file whose content is a path; can cross file systems and point to directories; may dangle.
- FAT :: Linked allocation with next-block pointers stored in a table at the start of the disk.
- Extent :: (start block, length) run describing contiguous blocks of a file; used by ext4, XFS, NTFS.
- ext4 ordered mode :: Default journaling mode: only metadata is journaled, but data is written before metadata commits.

# OS 18: Disks, disk scheduling and I/O hardware
<!-- mins: 12 | tags: os, disk, io, dma -->

> [!TLDR]
> HDDs pay milliseconds of **seek + rotation** per random access, so the OS reorders requests (**SSTF, SCAN/elevator, C-SCAN, LOOK**) to cut head movement; SSDs have no seek, so they need little scheduling but bring their own quirks (erase blocks, FTL, write amplification). Devices signal the CPU by **polling** or **interrupts**, and bulk data moves by **DMA** with one interrupt per transfer.

> [!DEF] Seek time
> On a hard disk, the time needed to move the read/write head arm to the track holding the requested data; typically a few milliseconds.

> [!DEF] Rotational latency
> On a hard disk, the time spent waiting, once the head is on the right track, for the spinning platter to bring the requested sector under the head; on average half a rotation.

> [!DEF] Disk scheduling
> The operating system's choice of the order in which to serve queued disk requests, mainly to reduce head movement on hard disks.
> *Example:* the elevator algorithm (SCAN) sweeps the head in one direction serving requests, then reverses.

> [!DEF] Direct memory access (DMA)
> A hardware feature that lets a device controller copy a block of data straight between the device and RAM without the CPU moving each byte, then signal completion with a single interrupt.

## The problem

Storage devices are thousands to millions of times slower than RAM, and devices of every kind (disks, NICs, keyboards) must talk to the CPU without wasting it. The OS hides this latency with scheduling, buffering, caching and smart hardware interfaces.

## HDD anatomy and access time

A hard disk has spinning **platters**, a moving **arm** with read/write heads, concentric **tracks**, grouped across platters into **cylinders**, divided into **sectors** (512 B or 4 KB).

Access time = **seek time** (move arm to track, about 3-10 ms) + **rotational latency** (wait for sector to come under head) + **transfer time**.

Worked example: 7200 RPM means 120 rotations per second, so one rotation = 8.33 ms. Average rotational latency is half a rotation = **4.17 ms**. With 5 ms average seek, a random 4 KB read costs about 9-10 ms, roughly 100 random I/Os per second (IOPS). Sequential reads avoid seeks and reach 100-200 MB/s.

Moral: on HDDs, random I/O is terrible and sequential I/O is good. This shaped databases (B-trees, log-structured merge trees) and file systems.

```diagram
{"type":"bars","title":"One random 4 KB read (log scale)","unit":"µs","log":true,"items":[
 {"label":"HDD: seek","value":5000},{"label":"HDD: rotation (avg)","value":4170},{"label":"HDD: transfer 4 KB","value":30},
 {"label":"SATA SSD read","value":100},{"label":"NVMe SSD read","value":20,"hl":true},{"label":"DRAM access","value":0.1}],
 "caption":"On an HDD, mechanics (seek + rotation) are over 99% of the cost; the actual data transfer is almost free."}
```

> [!ANALOGY] A record player
> Reading a random sector is like playing one specific second of a song on vinyl: lift the arm to the right groove (seek), wait for the spot to spin round (rotation), then listen (transfer). Playing the album straight through needs no lifting at all.

## SSDs

SSDs store data in NAND flash; no moving parts.

> [!DEF] Flash translation layer (FTL)
> Firmware inside a solid-state drive that maps the block numbers the operating system uses onto physical flash pages, writing every update to a fresh page and later erasing and reusing stale ones, because flash cannot be overwritten in place.

- No seek or rotational latency: random reads take tens of microseconds; NVMe drives do hundreds of thousands of IOPS.
- Reads and writes happen in **pages** (e.g. 4-16 KB) but erasing happens only in much bigger **blocks** (hundreds of pages). You cannot overwrite a page in place.
- The **Flash Translation Layer (FTL)** remaps logical blocks to physical pages, writing updates to fresh pages and garbage-collecting old ones.
- Each block survives a limited number of erase cycles, so the FTL does **wear leveling**.
- **Write amplification**: one logical write can cause several physical writes due to garbage collection.
- **TRIM** tells the SSD which blocks the file system no longer uses, helping garbage collection.

| | HDD | SSD |
|---|---|---|
| Random read latency | About 5-10 ms | About 20-100 microseconds |
| Moving parts | Yes | No |
| Random vs sequential gap | Huge | Small |
| Wear | Mechanical | Limited erase cycles |
| Cost per GB | Lower | Higher |

## Disk scheduling (for HDDs)

When many requests queue, the order matters because seeks dominate. Example: cylinders 0-199, head at **53**, queue: 98, 183, 37, 122, 14, 124, 65, 67.

**FCFS**: serve in order. 53 -> 98 -> 183 -> 37 -> 122 -> 14 -> 124 -> 65 -> 67. Total head movement **640** cylinders. Fair, but wild swings.

**SSTF (Shortest Seek Time First)**: always go to the closest request. 53 -> 65 -> 67 -> 37 -> 14 -> 98 -> 122 -> 124 -> 183. Movement 12+2+30+23+84+24+2+59 = **236**. Good throughput, but far requests can **starve**.

**SCAN (elevator)**: move in one direction to the end of the disk serving requests, then reverse. Moving toward 0: 53 -> 37 -> 14 -> 0 -> 65 -> 67 -> 98 -> 122 -> 124 -> 183. Movement 53 + 183 = **236**. No starvation.

**C-SCAN (circular SCAN)**: serve in one direction only; at the end, jump back to the start without serving, then sweep again. Moving up: 53 -> 65 ... 183 -> 199, jump to 0 -> 14 -> 37. More uniform waiting times than SCAN, since middle cylinders are not favoured.

**LOOK / C-LOOK**: like SCAN / C-SCAN but the arm only goes as far as the last request in each direction, not the physical end. LOOK moving up: 53 -> 65 -> 67 -> 98 -> 122 -> 124 -> 183 -> 37 -> 14, movement 130 + 169 = **299**.

(Whether the C-SCAN return jump counts toward movement varies by textbook; state your convention.)

```diagram
{"type":"plot","title":"Head position over time (head at 53)","x":[0,10],"y":[0,200],"xlabel":"request served (order)","ylabel":"cylinder","series":[
 {"label":"FCFS: 640","points":[[0,53],[1,98],[2,183],[3,37],[4,122],[5,14],[6,124],[7,65],[8,67]],"kind":"line"}],
 "steps":[
  {"series":[{"label":"FCFS: 640","points":[[0,53],[1,98],[2,183],[3,37],[4,122],[5,14],[6,124],[7,65],[8,67]],"kind":"line"}],"note":"FCFS: the arm swings across the platter again and again. 640 cylinders."},
  {"series":[{"label":"SSTF: 236","points":[[0,53],[1,65],[2,67],[3,37],[4,14],[5,98],[6,122],[7,124],[8,183]],"kind":"line"}],"note":"SSTF: always the nearest request. 236 cylinders, but 183 waited until last; with a steady stream of nearby requests it could wait forever."},
  {"series":[{"label":"SCAN: 236","points":[[0,53],[1,37],[2,14],[3,0],[4,65],[5,67],[6,98],[7,122],[8,124],[9,183]],"kind":"line"}],"note":"SCAN toward 0: sweep down to the physical end, then reverse. 236 cylinders and no starvation."},
  {"series":[{"label":"LOOK: 299","points":[[0,53],[1,65],[2,67],[3,98],[4,122],[5,124],[6,183],[7,37],[8,14]],"kind":"line"}],"note":"LOOK moving up: reverse at the last request (183), not at 199. 299 here only because it started upward; direction matters."},
  {"series":[{"label":"C-SCAN","points":[[0,53],[1,65],[2,67],[3,98],[4,122],[5,124],[6,183],[7,199]],"kind":"line"},{"label":"return jump","points":[[7,199],[7.5,0]],"kind":"line","style":"dashed"},{"label":"C-SCAN (cont.)","points":[[7.5,0],[8.5,14],[9.5,37]],"kind":"line"}],"note":"C-SCAN: serve only on the way up, jump back to 0 without serving, sweep up again. Waiting time is more uniform across cylinders."}]}
```

On SSDs there is no seek, so Linux typically uses `none` or `mq-deadline` schedulers; `bfq` favours interactive fairness. Disk firmware also reorders requests itself (NCQ).

## How the CPU talks to devices

> [!DEF] Memory-mapped I/O (MMIO)
> A way for the CPU to control a device by reading and writing ordinary memory addresses that the hardware routes to the device's registers instead of to RAM.

Devices have **controllers** with registers (status, command, data). The CPU accesses them via special I/O instructions (port-mapped I/O) or ordinary loads/stores to reserved addresses (**memory-mapped I/O**).

Three ways to know when a device is ready:

**Polling (programmed I/O, busy waiting)**: the CPU repeatedly reads the status register. Wasteful if the device is slow; actually best for extremely fast devices, which is why high-performance NVMe and network stacks (DPDK, io_uring polling) sometimes poll.

**Interrupt-driven I/O**: the CPU issues a command and does other work; the device raises an interrupt when done. Efficient for slow devices; but an interrupt per byte or per packet is too much overhead at high rates (interrupt storms). Linux NAPI switches network cards to polling under heavy load.

**DMA (Direct Memory Access)**: for bulk data, the CPU tells the DMA controller "copy N bytes from device to memory address X" and gets **one interrupt when the whole transfer is done**. The CPU is not involved per byte.

```text
CPU: set up DMA (buffer addr, count, direction) -> goes to do other work
DMA controller <-> device: moves data directly into RAM
DMA controller -> interrupt: "transfer complete"
```

```diagram
{"type":"sequence","title":"A disk read with DMA","actors":["CPU","DMA / controller","RAM"],"gap":170,"reveal":true,"messages":[
 {"from":"CPU","to":"DMA / controller","label":"read blk 7 → 0x8000, 4 KB","why":"The driver writes the command, the RAM address and the count into the controller's registers."},
 {"from":"CPU","to":"CPU","label":"run other threads","why":"The CPU is free; the requesting thread is blocked."},
 {"from":"DMA / controller","to":"RAM","label":"write 4 KB directly","hl":true,"why":"Data moves device → RAM over the bus without passing through CPU registers."},
 {"from":"DMA / controller","to":"CPU","label":"interrupt: done","why":"One interrupt for the whole 4 KB, not one per byte or word."},
 {"from":"CPU","to":"CPU","label":"ISR: wake the reader","why":"The interrupt handler marks the request complete; the blocked thread becomes ready."}]}
```

| | Polling | Interrupts | DMA |
|---|---|---|---|
| CPU involvement | Constant checking | Per event | Setup + one completion interrupt |
| Best for | Very fast devices, very short waits | Slow, infrequent events (keyboard) | Large block transfers (disk, NIC) |

## Buffering, caching, spooling

> [!DEF] Page cache
> The kernel's cache of file contents in otherwise unused RAM: reads are served from it when possible, and writes land in it first and are flushed to disk later.

- **Buffer**: memory holding data in transit between two parties with different speeds or transfer sizes. **Double buffering**: device fills one buffer while the process consumes the other. Circular buffers generalize this.
- **Cache**: a fast copy of data that also lives elsewhere. The Linux **page cache** keeps recently used file pages in otherwise free RAM, which is why `free -h` shows "buff/cache" and why a second read of a file is fast.
- **Write-back vs write-through**: write-back caches writes and flushes later (fast, risk of loss on crash); write-through writes to the device immediately. `fsync` forces dirty pages to disk.
- **Spooling**: queueing output for a device that can serve one job at a time, like a printer queue.

The I/O path for a `read()`: syscall -> VFS -> page cache (hit: copy to user, done) -> miss: file system maps to blocks -> block layer and I/O scheduler -> device driver -> DMA -> interrupt -> wake up process.

## Pitfalls

> [!PITFALL]
> - Assuming disk scheduling matters on SSDs as it does on HDDs.
> - Thinking DMA means no interrupts; it means one interrupt per transfer instead of per byte/word.
> - Thinking `write()` means durable; it means in the page cache.

> [!DEEP] Modern storage stacks
> - **blk-mq.** Since Linux 3.13 the block layer has per-CPU software queues mapped onto many hardware queues; NVMe exposes up to 64K queues of 64K commands each, so a core can submit without touching a shared lock. That is why the classic single-queue elevators were removed (Linux 5.0) and `none` is common for NVMe.
> - **Queue depth is throughput.** An NVMe SSD reaches its rated IOPS only with many requests in flight (Little's law: throughput = in-flight / latency). One synchronous thread at 80 µs per read gets ~12.5K IOPS, far below a 1M IOPS rating. Benchmark with `fio --iodepth`.
> - **Tail latency on SSDs** comes from garbage collection and from reads queued behind slow erases; enterprise drives overprovision spare flash to keep GC cheap. **ZNS** (zoned namespaces) drives expose append-only zones so the host, not the FTL, places data and write amplification drops toward 1.
> - **Bypassing the page cache.** Databases use `O_DIRECT` to manage their own buffer pool and avoid double caching; **SPDK** goes further and runs the NVMe driver in user space with polling.
> - **Interrupt coalescing** (NICs and NVMe) fires one interrupt per batch or timeout, trading a few microseconds of latency for far less CPU.

### Interview angle

> [!INTERVIEW]
> Disk scheduling appears in OAs as "compute total head movement". In interviews: "What is DMA and why do we need it?", "Polling vs interrupts?", "Why is SSD random I/O so much faster?". For system design, the HDD vs SSD and sequential vs random numbers justify append-only logs and LSM trees.

> [!REMEMBER]
> - HDD access = seek + rotational latency (half a turn, 4.17 ms at 7200 RPM) + transfer; random I/O ~100 IOPS.
> - SSTF can starve; SCAN/C-SCAN/LOOK sweep so everyone gets served; SSDs barely need scheduling.
> - Polling for very fast devices, interrupts for slow ones, DMA for bulk data with one completion interrupt.

### Check yourself
- What are the three components of HDD access time? :: Seek time, rotational latency, transfer time.
- Average rotational latency at 7200 RPM? :: Half of 8.33 ms, about 4.17 ms.
- Which disk scheduling algorithm can starve requests and why? :: SSTF; requests far from the head can be postponed indefinitely while nearer ones keep arriving.
- What does DMA do? :: A controller transfers a block of data between device and RAM without the CPU, raising one interrupt when done.
- When is polling better than interrupts? :: When the device responds faster than the interrupt overhead, or under very high event rates (NVMe, NAPI networking).

### Flashcards
- Seek time :: Time to move the HDD arm to the target track, a few ms.
- SSTF disk scheduling :: Serve the request closest to the current head position; low movement, possible starvation.
- SCAN (elevator) :: Arm sweeps to one end serving requests, then reverses.
- C-SCAN :: Serve in one direction only, then jump back to the start; more uniform wait times.
- LOOK :: SCAN that reverses at the last pending request instead of the disk end.
- Flash Translation Layer :: SSD firmware mapping logical blocks to physical flash pages, doing out-of-place writes, GC and wear leveling.
- DMA :: Direct memory access: device-to-RAM bulk transfer without CPU per byte; one interrupt at completion.
- Page cache :: Kernel cache of file pages in RAM; serves repeated reads and buffers writes until flushed.

# OS 19: Inter-process communication (IPC)
<!-- mins: 12 | tags: os, ipc, pipes, shared-memory, signals -->

> [!TLDR]
> Processes are isolated, so the kernel provides channels between them. **Message passing** (pipes, FIFOs, message queues, sockets) copies data through the kernel and synchronizes for you; **shared memory** maps the same frames into both processes: fastest, but you bring the locks. **Signals** are tiny asynchronous notifications (SIGTERM can be caught, SIGKILL cannot).

> [!DEF] Inter-process communication (IPC)
> Any mechanism the operating system provides for separate processes, which cannot see each other's memory, to exchange data or notifications.
> *Example:* pipes, message queues, shared memory, sockets, signals.

> [!DEF] Pipe
> A one-way, kernel-buffered stream of bytes with a write end and a read end, each a file descriptor; whatever one process writes, the process holding the read end reads in order.
> *Example:* `ls | grep txt` sends the output of `ls` through a pipe into `grep`.

> [!DEF] Shared memory
> An IPC mechanism in which the kernel maps the same physical memory into the address spaces of several processes, so they exchange data with ordinary reads and writes and must coordinate access themselves.

> [!DEF] Signal (Unix)
> A small asynchronous notification, identified only by a number, that the kernel delivers to a process to interrupt it, for example to ask it to stop (SIGTERM) or to report an invalid memory access (SIGSEGV).

## The problem

Processes are isolated by design: separate address spaces. But real systems need cooperation: a shell pipeline, a browser's renderer talking to its main process, a database and its clients. **IPC** mechanisms are kernel-provided ways for isolated processes to exchange data and signals.

## Two fundamental models

- **Message passing**: processes send and receive messages through the kernel (pipes, message queues, sockets). Easy to use and synchronize; each message is copied through the kernel.
- **Shared memory**: the kernel maps the same physical frames into both address spaces; after setup, communication is plain memory access with no syscalls. Fastest, but you must synchronize yourself.

> [!ANALOGY] Letters vs a whiteboard
> Analogy: message passing is posting letters through the post office; shared memory is a shared whiteboard in a room both can enter (and you need rules about who writes when).

```diagram
{"type":"compare","title":"The two IPC models","cols":[
 {"title":"Message passing","points":["send/recv go through the kernel","Data copied: user → kernel → user","Kernel blocks readers and writers for you","Pipes, FIFOs, queues, sockets"],"verdict":"Simple and safe"},
 {"title":"Shared memory","points":["Kernel maps the same frames twice, once","Plain loads and stores afterwards: zero copy","You must add mutexes, semaphores or a lock-free ring","shm_open + mmap, MAP_SHARED files"],"verdict":"Fastest","hl":true}]}
```

## Pipes (anonymous)

A unidirectional byte stream with a kernel buffer (64 KB by default on Linux). `pipe(fd)` gives `fd[0]` for reading and `fd[1]` for writing. Typically used between related processes (parent and child) because the fds are inherited across `fork`.

```cpp
#include <unistd.h>
#include <cstring>
#include <cstdio>

int main() {
    int fd[2];
    pipe(fd);                         // fd[0] read end, fd[1] write end
    if (fork() == 0) {                // child: reader
        close(fd[1]);                 // close unused write end
        char buf[64];
        ssize_t n = read(fd[0], buf, sizeof buf - 1);  // blocks until data
        buf[n > 0 ? n : 0] = '\0';
        printf("child got: %s\n", buf);
        _exit(0);
    }
    close(fd[0]);                     // parent: writer
    const char* msg = "hello";
    write(fd[1], msg, strlen(msg));
    close(fd[1]);                     // reader sees EOF after data
}
```

Semantics to remember:

- Reading an empty pipe blocks; reading after all write ends are closed returns 0 (EOF).
- Writing to a full pipe blocks; writing when all read ends are closed raises **SIGPIPE** (or `EPIPE`).
- Always close unused ends, or the reader never sees EOF.

The shell implements `ls | grep txt` with `pipe`, two `fork`s, and `dup2` to connect stdout of `ls` to stdin of `grep`.

```diagram
{"type":"flow","title":"How the shell builds ls | grep txt","gap":[185,96],"nodes":[
 {"id":"sh","label":"Shell","kind":"actor","col":1,"row":0},
 {"id":"ls","label":"child 1","sub":"(still the shell)","col":0,"row":1},
 {"id":"p","label":"pipe","sub":"64 KB kernel buffer","kind":"queue","col":1,"row":1},
 {"id":"gr","label":"child 2","sub":"(still the shell)","col":2,"row":1}],
 "edges":[],
 "steps":[
  {"nodes":[{"id":"sh","label":"Shell","sub":"pipe(fd) → fd 3 read, fd 4 write","kind":"actor","col":1,"row":0,"hl":true},{"id":"p","label":"pipe","sub":"64 KB kernel buffer","kind":"queue","col":1,"row":1}],"edges":[{"from":"sh","to":"p","label":"owns both ends"}],"note":"Step 1: pipe() creates the kernel buffer and two fds in the shell."},
  {"edges":[{"from":"sh","to":"ls","label":"fork"},{"from":"sh","to":"gr","label":"fork"},{"from":"ls","to":"p","style":"dashed"},{"from":"gr","to":"p","style":"dashed"}],"note":"Step 2: fork twice. Both children inherit both pipe fds."},
  {"nodes":[{"id":"sh","label":"Shell","sub":"closes 3 and 4, waits","kind":"actor","col":1,"row":0},{"id":"ls","label":"child 1","sub":"dup2(4, 1); close 3, 4","col":0,"row":1,"hl":true},{"id":"p","label":"pipe","sub":"64 KB kernel buffer","kind":"queue","col":1,"row":1},{"id":"gr","label":"child 2","sub":"dup2(3, 0); close 3, 4","col":2,"row":1,"hl":true}],"edges":[{"from":"ls","to":"p","label":"stdout"},{"from":"p","to":"gr","label":"stdin"}],"note":"Step 3: dup2 rewires stdout of child 1 to the write end and stdin of child 2 to the read end; every unused end is closed (or grep never sees EOF)."},
  {"nodes":[{"id":"sh","label":"Shell","sub":"waitpid both","kind":"actor","col":1,"row":0},{"id":"ls","label":"ls","sub":"exec: writes to fd 1","col":0,"row":1},{"id":"p","label":"pipe","sub":"bytes flow","kind":"queue","col":1,"row":1,"hl":true},{"id":"gr","label":"grep txt","sub":"exec: reads fd 0","col":2,"row":1}],"edges":[{"from":"ls","to":"p","label":"stdout","hl":true},{"from":"p","to":"gr","label":"stdin","hl":true}],"note":"Step 4: each child execs. Neither program knows about pipes; they just use fds 0 and 1. When ls exits, grep reads EOF."}]}
```

## Named pipes (FIFOs)

> [!DEF] Named pipe (FIFO)
> A pipe that has a name in the file system, so unrelated processes on the same machine can open it by path; data still passes through a kernel buffer and never touches the disk.

A pipe with a name in the file system: `mkfifo /tmp/myfifo`. Unrelated processes can open it by path. Still unidirectional and local to one machine; data never touches disk.

## Message queues

> [!DEF] Message queue
> An IPC mechanism in which the kernel (or, across machines, a broker service) holds a queue of separate messages, each kept whole with its boundaries, that senders append and receivers take in order.

Kernel-managed queues of discrete **messages** (with boundaries, unlike byte-stream pipes), optionally with types or priorities. POSIX: `mq_open`, `mq_send`, `mq_receive`. System V: `msgget`, `msgsnd`, `msgrcv`. Messages persist in the queue until read, even if the sender exits. Not to be confused with distributed brokers like Kafka or RabbitMQ, which follow the same idea across machines.

## Shared memory

POSIX: `shm_open` + `ftruncate` + `mmap` (System V: `shmget`, `shmat`). Both processes map the same region.

- Fastest IPC: zero copies after setup, no syscalls per message.
- Needs synchronization: process-shared mutexes, semaphores (`sem_open`), or lock-free ring buffers.
- Used by databases (PostgreSQL shared buffers), browsers (rendering buffers), high-frequency trading systems.

## Sockets

> [!DEF] Socket
> An endpoint for two-way communication that a process opens through the kernel and uses via a file descriptor; it can connect processes on the same machine (Unix domain sockets) or across a network (TCP or UDP sockets).

An endpoint for bidirectional communication.

- **Unix domain sockets** (`AF_UNIX`): local only, addressed by a file path, faster than TCP loopback; support passing file descriptors between processes. Docker's CLI talks to the daemon via `/var/run/docker.sock`.
- **Network sockets** (`AF_INET`, TCP/UDP): work across machines; the basis of all client-server systems.

## Signals

Asynchronous notifications to a process, identified by number. A minimal form of IPC: carries almost no data.

| Signal | Number | Meaning | Catchable |
|---|---|---|---|
| SIGHUP | 1 | Terminal hung up; often "reload config" for daemons | Yes |
| SIGINT | 2 | Ctrl+C | Yes |
| SIGKILL | 9 | Kill immediately | **No** |
| SIGSEGV | 11 | Invalid memory access | Yes (rarely useful) |
| SIGPIPE | 13 | Write to pipe/socket with no reader | Yes |
| SIGTERM | 15 | Polite termination request (default for `kill`) | Yes |
| SIGCHLD | 17 | Child stopped or exited | Yes |
| SIGSTOP | 19 | Pause process | **No** |
| SIGCONT | 18 | Resume | Yes |
| SIGTSTP | 20 | Ctrl+Z | Yes |

(Numbers shown are Linux x86/ARM values.)

A process can handle a signal with a handler (`sigaction`), ignore it, or take the default action (terminate, core dump, stop, ignore). Handlers run asynchronously, interrupting normal code, so they may only call **async-signal-safe** functions (not `printf` or `malloc`); the common pattern is to set a flag and handle it in the main loop.

```diagram
{"type":"sequence","title":"Graceful shutdown: kill -TERM vs kill -9","actors":["Server","Kernel","Operator"],"gap":170,"reveal":true,"messages":[
 {"from":"Operator","to":"Kernel","label":"kill(pid, SIGTERM)","why":"Sending a signal is a syscall; the kernel marks SIGTERM pending on the target."},
 {"from":"Kernel","to":"Server","label":"deliver on return to user","why":"The kernel diverts the thread into the registered handler before resuming normal code."},
 {"from":"Server","to":"Server","label":"handler: stop = 1","hl":true,"why":"Async-signal-safe only: set a volatile sig_atomic_t (or atomic) flag and return."},
 {"from":"Server","to":"Server","label":"drain, flush, exit(0)","why":"The main loop sees the flag, stops accepting, finishes in-flight requests and exits cleanly."},
 {"divider":"versus"},
 {"from":"Operator","to":"Kernel","label":"kill(pid, SIGKILL)","why":"SIGKILL cannot be caught, blocked or ignored."},
 {"from":"Kernel","to":"Server","label":"terminated immediately","why":"No handler runs: no flush, no cleanup. This is why orchestrators send SIGTERM first and SIGKILL only after a grace period."}]}
```

## Memory-mapped files

`mmap` a file with `MAP_SHARED` in two processes and both see each other's writes; it doubles as persistent shared memory.

## Comparison

| Mechanism | Direction | Related processes only | Across machines | Data form | Speed |
|---|---|---|---|---|---|
| Pipe | One-way | Yes (inherited fds) | No | Byte stream | Good |
| FIFO | One-way | No | No | Byte stream | Good |
| Message queue | Many-to-many | No | No | Messages | Good |
| Shared memory | Both | No | No | Raw memory | Fastest |
| Unix socket | Two-way | No | No | Stream or datagram | Very good |
| TCP/UDP socket | Two-way | No | Yes | Stream or datagram | Network-bound |
| Signal | One-way | No | No | Signal number only | Tiny payload |

> [!KEY]
> Pick by need: same machine and bulk data → shared memory (plus synchronization); a stream between parent and child → pipe; request/response between unrelated local processes → Unix socket; across machines → TCP; "please stop" → SIGTERM.

## Pitfalls

> [!PITFALL]
> - Forgetting to close unused pipe ends, so the reader hangs waiting for EOF.
> - Treating pipes as message-oriented: a reader may get partial or merged writes (only writes of at most `PIPE_BUF`, 4096 bytes on Linux, are atomic).
> - Using shared memory without synchronization.
> - Doing complex work inside a signal handler.

> [!DEEP] IPC the way modern Linux systems do it
> - **Passing fds is a superpower.** Over a Unix socket, `sendmsg` with `SCM_RIGHTS` hands the receiver a duplicate of an open file description. Combined with `memfd_create` (an anonymous in-memory file), this is how Wayland, Chrome and systemd share buffers: create a memfd, mmap it, send the fd, the peer mmaps it too. **File seals** (`F_SEAL_WRITE`) let the receiver trust the sender cannot change it afterwards.
> - **Process-shared locks** are just futexes in shared memory: a `pthread_mutex_t` with `PTHREAD_PROCESS_SHARED` placed in the mapping works across processes; add `PTHREAD_MUTEX_ROBUST` so a lock held by a crashed process is recoverable (`EOWNERDEAD`).
> - **Zero-copy pipes.** `splice` and `vmsplice` move page references between a pipe and a file or socket without copying through user space; `sendfile` is the classic file → socket version used by web servers.
> - **eventfd / signalfd / pidfd** turn notifications into file descriptors so they can sit in an epoll loop: eventfd as a cheap wake-up counter, signalfd to read signals synchronously (no async handler hazards), pidfd (Linux 5.3+) to wait for or signal a specific process without PID-reuse races.
> - **Android Binder** is an RPC-style IPC with a single copy: the kernel copies the message once directly into a region mapped in the receiver, and carries caller identity for permission checks.

### Interview angle

> [!INTERVIEW]
> "What IPC mechanisms do you know, and which is fastest?" (shared memory, because no kernel copy; but needs synchronization). "How does `ls | grep` work?" (pipe, fork, dup2, exec). "Difference between SIGTERM and SIGKILL?" (TERM can be caught for graceful shutdown; KILL cannot). In system design, Unix sockets vs TCP for sidecars, and shared memory for low latency.

> [!REMEMBER]
> - Message passing = kernel copies and synchronizes; shared memory = zero copy, you synchronize.
> - Pipe: one-way byte stream; close unused ends; write with no reader → SIGPIPE; `ls | grep` = pipe + fork + dup2 + exec.
> - SIGKILL and SIGSTOP cannot be caught; handlers should only set a flag.

### Check yourself
- Message passing vs shared memory trade-off? :: Message passing: simple, kernel-synchronized, but copies data per message. Shared memory: fastest, zero copy after setup, but you must synchronize.
- What happens when writing to a pipe whose read end is closed? :: The writer gets SIGPIPE (default: terminate) or EPIPE if the signal is ignored.
- How does a shell connect `ls | grep`? :: Creates a pipe, forks two children, uses dup2 to make ls's stdout the write end and grep's stdin the read end, then execs each.
- Which signals cannot be caught or ignored? :: SIGKILL and SIGSTOP.
- What may a signal handler safely do? :: Only async-signal-safe operations, typically setting a volatile sig_atomic_t flag or writing to a self-pipe.

### Flashcards
- Pipe :: Unidirectional kernel-buffered byte stream between related processes; pipe() returns read and write fds.
- Named pipe (FIFO) :: Pipe with a file-system name, created with mkfifo, usable by unrelated local processes.
- Message queue :: Kernel queue of discrete messages with boundaries and optional priorities; persists until read.
- Shared memory IPC :: Same physical frames mapped into multiple processes; fastest IPC; needs explicit synchronization.
- Unix domain socket :: Local bidirectional socket addressed by path; faster than TCP loopback; can pass fds.
- SIGTERM vs SIGKILL :: SIGTERM (15) is a catchable request to terminate gracefully; SIGKILL (9) kills immediately and cannot be caught.
- SIGCHLD :: Sent to a parent when a child exits or stops; handler typically calls waitpid to reap zombies.
- PIPE_BUF :: Max write size guaranteed atomic on a pipe (4096 bytes on Linux).

# OS 20: I/O models, select/poll/epoll and event loops
<!-- mins: 13 | tags: os, io, epoll, event-loop, nodejs -->

> [!TLDR]
> Every read has two phases: **wait** for data, then **copy** it to user space. Blocking I/O sleeps through both; **I/O multiplexing** (`select`/`poll`/`epoll`) lets one thread wait on thousands of sockets and handle only the ready ones, which is how nginx, Redis and Node.js solve C10K. **epoll** keeps the interest set in the kernel and returns only ready fds; **io_uring** goes fully asynchronous with shared submission/completion rings.

> [!DEF] Blocking I/O
> An input/output style in which a call such as `read` puts the calling thread to sleep until the operation can complete, so the thread can do nothing else meanwhile.

> [!DEF] Non-blocking I/O
> An input/output style in which a call returns immediately with an error code such as `EAGAIN` when the operation cannot complete yet, instead of putting the thread to sleep.

> [!DEF] I/O multiplexing
> Having one thread wait on many file descriptors at once with a single call (`select`, `poll`, `epoll_wait`) that returns when any of them is ready, then servicing only the ready ones.

> [!DEF] Asynchronous I/O
> An input/output style in which a program submits an operation, continues with other work, and is notified only once the operation, including copying the data into the program's buffer, has fully completed.
> *Example:* Linux io_uring, Windows IOCP.

## The problem

A chat server has 10,000 open connections, most idle at any moment. With **one thread per connection**, you need 10,000 threads: lots of memory for stacks and heavy context switching. This was the famous **C10K problem**. How does one thread handle thousands of sockets?

## Intuition

> [!ANALOGY] The waiter and the bell
> A waiter with 50 tables. Bad waiter: stands at table 1 until they order (blocking). Slightly better: runs around asking every table "ready yet?" (non-blocking polling). Good waiter: stands at the station and the tables ring a bell when ready; the waiter serves whoever rang (I/O multiplexing / event loop).

## Two phases of every read

1. **Wait** for data to be ready (bytes arrive in the kernel socket buffer).
2. **Copy** the data from the kernel into the user buffer.

I/O models differ in how the process experiences each phase.

## The five Unix I/O models

**1. Blocking I/O**: `read()` sleeps through both phases. Simple; one thread can serve only one connection at a time.

**2. Non-blocking I/O**: set `O_NONBLOCK`; `read()` returns immediately with `EAGAIN`/`EWOULDBLOCK` if no data. The process must retry, which is busy-polling if done in a loop and wastes CPU.

**3. I/O multiplexing**: block on `select`/`poll`/`epoll_wait`, which watches **many** fds and returns when some are ready; then call `read` on those (usually non-blocking). One thread, many connections.

**4. Signal-driven I/O**: kernel sends `SIGIO` when an fd is ready. Rarely used.

**5. Asynchronous I/O**: start the operation and get notified when **both** phases are complete; the data is already in your buffer. POSIX AIO, Linux **io_uring**, Windows **IOCP**.

```text
               wait for data        copy to user
blocking       [ blocked ........ ][ blocked ]
non-blocking   [ EAGAIN, retry... ][ blocked ]
multiplexing   [ blocked in epoll ][ blocked in read ]
async          [ free to do other work ......... ] -> completion notice
```

```diagram
{"type":"timeline","title":"One read, four I/O models (data arrives at t = 6)","lanes":["blocking","non-blocking","multiplexing","async"],"width":420,"unit":"","max":8,"tick":1,"spans":[
 {"lane":"blocking","start":0,"end":6,"label":"blocked in read","kind":"idle"},
 {"lane":"blocking","start":6,"end":7,"label":"copy","kind":"comm"},
 {"lane":"non-blocking","start":0,"end":0.4,"label":"","kind":"comm"},
 {"lane":"non-blocking","start":0.4,"end":2,"label":"spin","kind":"work"},
 {"lane":"non-blocking","start":2,"end":2.4,"label":"","kind":"comm"},
 {"lane":"non-blocking","start":2.4,"end":4,"label":"spin","kind":"work"},
 {"lane":"non-blocking","start":4,"end":4.4,"label":"","kind":"comm"},
 {"lane":"non-blocking","start":4.4,"end":6,"label":"spin","kind":"work"},
 {"lane":"non-blocking","start":6,"end":7,"label":"copy","kind":"comm"},
 {"lane":"multiplexing","start":0,"end":6,"label":"epoll_wait (all fds)","kind":"idle","hl":true},
 {"lane":"multiplexing","start":6,"end":7,"label":"read","kind":"comm"},
 {"lane":"async","start":0,"end":7,"label":"free for other work","kind":"work"}],
 "markers":[{"at":6,"label":"data ready"},{"at":7,"label":"in user buffer"}],
 "caption":"Multiplexing still blocks, but one wait covers thousands of sockets; only async (io_uring, IOCP) also hands off the copy."}
```

Note: blocking vs non-blocking describes whether the call waits; synchronous vs asynchronous describes whether the process does the copy itself. Multiplexing is synchronous I/O (you call `read`) with non-blocking-style concurrency.

## select, poll, epoll

**select** (1983): pass bitmaps of fds to watch.

- Limited to `FD_SETSIZE` (usually 1024) fds.
- Kernel scans all fds: O(n) per call; the sets are copied in and out each call and must be rebuilt.

**poll**: array of `pollfd` structs. No 1024 limit, but still O(n) scan and copy per call.

> [!DEF] epoll
> The Linux interface for I/O multiplexing at scale: a program registers the file descriptors it cares about once in a kernel-side set, and each wait returns only the descriptors that have become ready, so the cost tracks activity rather than the total watched.

**epoll** (Linux 2.6): the interest set lives **in the kernel**.

- `epoll_create1()`: create an epoll instance.
- `epoll_ctl(ADD/MOD/DEL, fd)`: register interest once.
- `epoll_wait()`: returns **only the ready fds**. Cost is proportional to the number of ready events, not total fds. The kernel maintains a ready list using callbacks on each socket.

Equivalents: **kqueue** (BSD, macOS), **IOCP** (Windows, completion-based).

```diagram
{"type":"flow","title":"Inside epoll","gap":[185,96],"nodes":[
 {"id":"app","label":"Your thread","kind":"actor","col":0,"row":0},
 {"id":"int","label":"Interest set","sub":"red-black tree of fds","kind":"store","col":1,"row":0},
 {"id":"rdy","label":"Ready list","sub":"only fds with events","kind":"queue","col":1,"row":1},
 {"id":"sk","label":"Socket 42","sub":"packet arrives","kind":"external","col":2,"row":1}],
 "edges":[{"from":"app","to":"int","label":"epoll_ctl ADD"},{"from":"sk","to":"rdy","label":"wake-up callback","style":"dashed"},{"from":"rdy","to":"app","label":"epoll_wait"}],
 "steps":[
  {"edges":[{"from":"app","to":"int","label":"epoll_ctl ADD","hl":true}],"note":"Register each fd once; the kernel hooks a callback onto the socket's wait queue. No more passing the whole set on every call."},
  {"edges":[{"from":"app","to":"int","label":"epoll_ctl ADD"},{"from":"app","to":"rdy","label":"epoll_wait: sleep","style":"dashed"}],"note":"epoll_wait sleeps while the ready list is empty: zero CPU, no matter how many fds are watched."},
  {"edges":[{"from":"app","to":"int","label":"epoll_ctl ADD"},{"from":"sk","to":"rdy","label":"wake-up callback","hl":true}],"note":"A packet lands on socket 42; the network stack runs the callback, which appends fd 42 to the ready list and wakes the waiter."},
  {"edges":[{"from":"app","to":"int","label":"epoll_ctl ADD"},{"from":"sk","to":"rdy","label":"wake-up callback"},{"from":"rdy","to":"app","label":"returns [42]","hl":true}],"note":"epoll_wait copies out just the ready events. Cost is O(ready), unlike select/poll which rescan all n fds every call."}]}
```

```cpp
// Sketch of an epoll event loop (error handling omitted)
int ep = epoll_create1(0);
epoll_event ev{};
ev.events = EPOLLIN;
ev.data.fd = listen_fd;
epoll_ctl(ep, EPOLL_CTL_ADD, listen_fd, &ev);    // watch the listening socket

epoll_event events[1024];
while (true) {
    int n = epoll_wait(ep, events, 1024, -1);     // sleep until something is ready
    for (int i = 0; i < n; ++i) {
        int fd = events[i].data.fd;
        if (fd == listen_fd) {
            int c = accept4(listen_fd, nullptr, nullptr, SOCK_NONBLOCK);
            epoll_event cev{};
            cev.events = EPOLLIN;
            cev.data.fd = c;
            epoll_ctl(ep, EPOLL_CTL_ADD, c, &cev); // start watching the new client
        } else {
            handle_readable(fd);                   // read non-blocking until EAGAIN
        }
    }
}
```

## Level-triggered vs edge-triggered

> [!DEF] Edge-triggered notification
> A readiness-notification mode that reports a file descriptor only when its state changes (for example when new data arrives), unlike level-triggered mode, which keeps reporting it for as long as unread data remains.

- **Level-triggered (LT, default)**: `epoll_wait` keeps reporting the fd as long as data remains unread. Forgiving.
- **Edge-triggered (ET, `EPOLLET`)**: reported only when the state changes (new data arrives). You must read until `EAGAIN`, or leftover data may never be reported again. Fewer wake-ups; easier to get wrong.

## The event loop pattern (reactor)

> [!DEF] Event loop
> A program structure in which one thread repeatedly waits for events (ready sockets, timers, completed operations) and runs a short handler for each; handlers must never block, or every other event waits.

An event loop is: wait for events, dispatch each to a handler, repeat. Handlers must be short and never block, because while one runs, no other connection is served.

```diagram
{"type":"cycle","title":"The reactor loop","center":"one thread","items":[{"label":"epoll_wait","hl":true},"Get ready fds","Dispatch handler","Read until EAGAIN","Process + queue writes","Run timers"]}
```

> [!KEY]
> An event loop's throughput is bounded by its slowest handler. One 200 ms synchronous call stalls every connection the loop owns for 200 ms.

**Node.js** (libuv):

- One main thread runs your JavaScript and the event loop.
- Network I/O uses epoll/kqueue/IOCP directly: non-blocking sockets.
- File system operations, DNS lookups (`getaddrinfo`), and some crypto/compression run on a **libuv thread pool** (default 4 threads, `UV_THREADPOOL_SIZE`), because regular file I/O cannot be made non-blocking with epoll.
- Callbacks/promises resume on the main thread when work completes.
- Consequence: a CPU-heavy function (big JSON parse, tight loop) freezes every connection. Offload to worker threads or another service.

```diagram
{"type":"flow","title":"Node.js: one JS thread, many helpers","gap":[175,96],"nodes":[
 {"id":"js","label":"Main thread","sub":"your JS + event loop","col":1,"row":0,"hl":true},
 {"id":"ep","label":"epoll / kqueue / IOCP","sub":"sockets, timers","col":0,"row":1},
 {"id":"tp","label":"libuv thread pool","sub":"4 threads: fs, DNS, crypto","col":2,"row":1},
 {"id":"k","label":"Kernel","sub":"network stack, disks","kind":"store","col":1,"row":2}],
 "edges":[{"from":"js","to":"ep","label":"watch fds"},{"from":"ep","to":"js","label":"ready events","bend":30},{"from":"js","to":"tp","label":"submit work"},{"from":"tp","to":"js","label":"completion","bend":-30},{"from":"ep","to":"k","style":"dashed"},{"from":"tp","to":"k","label":"blocking calls","style":"dashed"}],
 "caption":"Your code is single-threaded; the I/O is not. Callbacks always run back on the main thread."}
```

**nginx**: a master process plus **one worker process per CPU core**; each worker runs its own epoll event loop handling thousands of connections. Fixed number of processes, no thread per connection, minimal context switching. This is why nginx handles C10K easily with little memory, unlike the classic Apache prefork model (process per connection).

**Reactor vs proactor**: reactor (epoll) notifies "ready to read, now you read"; proactor (IOCP, io_uring) notifies "read finished, here is the data".

**Other approaches**: Go uses goroutines with an internal netpoller (epoll) so you write blocking-style code that the runtime multiplexes; Java has NIO selectors (Netty) and now virtual threads.

## io_uring

Linux 5.1+ interface with two ring buffers shared between user and kernel: a submission queue and a completion queue. Many operations (including file I/O) can be submitted and completed with few or no syscalls. Truly asynchronous for files and sockets.

## Choosing a model

| Situation | Good choice |
|---|---|
| Few connections, simple code | Blocking I/O with a thread per connection or thread pool |
| Many mostly-idle connections | Event loop with epoll/kqueue, or green threads (Go, virtual threads) |
| CPU-heavy requests | Thread/process pool sized to cores; keep the event loop free |
| Max throughput disk + network on Linux | io_uring |

## Pitfalls

> [!PITFALL]
> - Blocking calls (sync file reads, sleeps, heavy CPU) inside an event loop.
> - Edge-triggered epoll without draining to `EAGAIN`.
> - Believing Node is entirely single-threaded: JS runs on one thread, but libuv uses a thread pool and the kernel does I/O in parallel.
> - Saying epoll is O(1) overall: `epoll_wait` cost scales with ready events, and `epoll_ctl` is O(log n) (red-black tree of watched fds).

> [!DEEP] epoll gotchas and io_uring in depth
> - **epoll watches file descriptions, not fds.** If you `close(fd)` while a `dup`'d copy (or a forked child) still holds the same open file, epoll keeps reporting events for a number you no longer own. Always `EPOLL_CTL_DEL` before closing when fds may be shared.
> - **Thundering herd.** Many threads blocked in `epoll_wait` on one listening socket can all wake for one connection. Fixes: `EPOLLEXCLUSIVE` (Linux 4.5) wakes one waiter; better, `SO_REUSEPORT` gives each worker its own listening socket and the kernel load-balances (what nginx's `reuseport` does).
> - **Multithreaded loops** use `EPOLLONESHOT` so an fd is handed to only one thread until it is re-armed with `EPOLL_CTL_MOD`, preventing two threads from reading the same socket.
> - **io_uring internals.** The app writes submission entries (SQEs) into a ring mapped in its memory and bumps a tail index; the kernel posts completion entries (CQEs) to another ring. One `io_uring_enter` can submit and reap thousands of operations; with `SQPOLL` a kernel thread polls the ring and steady-state I/O needs **zero syscalls**. Registered buffers and fixed files skip per-op pinning and fd lookups; multishot accept/recv keep one SQE producing many completions.
> - **The catch.** io_uring's large kernel surface produced many privilege-escalation bugs; Google reported that 60% of 2022 kernel exploits submitted to its bug bounty targeted io_uring and disabled it on ChromeOS, Android apps and production servers. Linux 6.6 added the `io_uring_disabled` sysctl. Know it is fast and know why some shops turn it off.

### Interview angle

> [!INTERVIEW]
> "How does Node handle thousands of concurrent requests on a single thread?" (event loop + non-blocking I/O via epoll; thread pool for fs/DNS; do not block the loop). "select vs poll vs epoll?" (limits, O(n) scanning vs ready list, interest set kept in kernel). "Blocking vs non-blocking vs async?" These also anchor system-design talk about scalable servers.

> [!REMEMBER]
> - Two phases: wait, then copy. Multiplexing blocks once for many fds; async (io_uring, IOCP) completes both for you.
> - select/poll rescan all fds every call; epoll registers once and returns only ready fds.
> - Event loop handlers must never block; Node offloads fs/DNS/crypto to a 4-thread libuv pool.

### Check yourself
- What are the two phases of an input operation? :: Waiting for data to be ready in the kernel, and copying it from kernel to user space.
- Why does epoll scale better than select? :: Interest set is registered once and kept in the kernel; epoll_wait returns only ready fds, so cost scales with activity, not total fds; no 1024 limit.
- What is the danger of edge-triggered epoll? :: You are notified only on state change, so failing to read until EAGAIN can leave data unread with no further notification.
- How does Node.js do file I/O if the event loop is single-threaded? :: libuv runs file system, DNS and some crypto work on a thread pool (default 4) and posts completions back to the loop.
- How does nginx scale? :: One worker process per core, each running a non-blocking epoll event loop over thousands of connections.

### Flashcards
- C10K problem :: Handling 10,000 concurrent connections efficiently; thread-per-connection breaks down, event-driven I/O solves it.
- Non-blocking I/O :: Calls return immediately with EAGAIN if not ready instead of sleeping.
- I/O multiplexing :: One thread blocks in select/poll/epoll waiting on many fds, then services the ready ones.
- select limitations :: FD_SETSIZE (1024) limit, O(n) scan, fd sets copied and rebuilt every call.
- epoll API :: epoll_create1, epoll_ctl to add/modify/remove fds, epoll_wait to get ready events.
- Level vs edge triggered :: LT reports while data remains; ET reports only on new arrivals, so drain until EAGAIN.
- Reactor vs proactor :: Reactor: notified when ready, then you do I/O (epoll). Proactor: notified when I/O completed (IOCP, io_uring).
- libuv thread pool :: Default 4 threads for fs, DNS, crypto in Node.js; size via UV_THREADPOOL_SIZE.

# OS 21: The boot process
<!-- mins: 9 | tags: os, boot, bios, uefi, systemd -->

> [!TLDR]
> Booting is a relay where each stage loads a smarter one: **firmware** (BIOS reads the 512-byte MBR; UEFI runs a `.efi` file from the EFI System Partition, optionally verified by Secure Boot) → **bootloader** (GRUB loads kernel + initramfs) → **kernel** (paging, drivers, cores, mounts root via initramfs) → **PID 1** (systemd starts services in parallel) → login.

> [!DEF] Boot process (booting)
> The chain of steps that takes a computer from power-on, with empty RAM, to a running operating system, each stage loading and handing control to a more capable next stage.

> [!DEF] Firmware (BIOS, UEFI)
> Software stored in a flash chip on the motherboard that runs first at power-on, tests and initialises the hardware, and loads the next boot stage from a disk. BIOS is the legacy kind; UEFI is the modern replacement.

> [!DEF] Bootloader
> A small program started by the firmware whose job is to find the operating-system kernel on disk, load it (plus any initial file system image) into memory, pass it its settings, and jump to it.
> *Example:* GRUB, systemd-boot, Windows Boot Manager.

> [!DEF] Init process (PID 1)
> The first user-space process the kernel starts, with process ID 1: it starts all other services, adopts and reaps orphaned processes, and its exit makes the kernel panic.
> *Example:* systemd on most Linux distributions.

## The problem

When power comes on, RAM is empty and the CPU knows nothing about disks, file systems or your kernel. Something must bootstrap from nothing to a running OS. Each stage loads a slightly smarter next stage: "pulling yourself up by your bootstraps".

## Intuition

> [!ANALOGY] A relay race
> A relay race. The firmware runner knows only how to find the next runner on a fixed spot. The bootloader runner knows how to read a file system and find the kernel. The kernel runner sets up the whole stadium and hands off to the first user-space process, which starts all services.

```diagram
{"type":"flow","title":"The boot relay","gap":[175,96],"nodes":[
 {"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0},
 {"id":"fw","label":"Firmware","sub":"BIOS / UEFI","col":1,"row":0},
 {"id":"bl","label":"Bootloader","sub":"GRUB, systemd-boot","col":2,"row":0},
 {"id":"k","label":"Kernel","sub":"+ initramfs","col":2,"row":1},
 {"id":"i","label":"PID 1","sub":"systemd","col":1,"row":1},
 {"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"pw","to":"fw"},{"from":"fw","to":"bl","label":"MBR / .efi"},{"from":"bl","to":"k","label":"vmlinuz"},{"from":"k","to":"i","label":"exec init"},{"from":"i","to":"l","label":"units"}],
 "steps":[
  {"nodes":[{"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0,"hl":true},{"id":"fw","label":"Firmware","sub":"BIOS / UEFI","col":1,"row":0},{"id":"bl","label":"Bootloader","sub":"GRUB, systemd-boot","col":2,"row":0},{"id":"k","label":"Kernel","sub":"+ initramfs","col":2,"row":1},{"id":"i","label":"PID 1","sub":"systemd","col":1,"row":1},{"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1}],"note":"RAM is garbage; the CPU fetches its first instruction from a fixed address wired to the firmware flash chip."},
  {"nodes":[{"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0},{"id":"fw","label":"Firmware","sub":"POST, init RAM, find boot device","col":1,"row":0,"hl":true},{"id":"bl","label":"Bootloader","sub":"GRUB, systemd-boot","col":2,"row":0},{"id":"k","label":"Kernel","sub":"+ initramfs","col":2,"row":1},{"id":"i","label":"PID 1","sub":"systemd","col":1,"row":1},{"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1}],"note":"Firmware tests and initialises hardware, then loads the MBR sector (BIOS) or a .efi file from the ESP (UEFI)."},
  {"nodes":[{"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0},{"id":"fw","label":"Firmware","sub":"BIOS / UEFI","col":1,"row":0},{"id":"bl","label":"Bootloader","sub":"reads /boot, loads kernel","col":2,"row":0,"hl":true},{"id":"k","label":"Kernel","sub":"+ initramfs","col":2,"row":1},{"id":"i","label":"PID 1","sub":"systemd","col":1,"row":1},{"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1}],"note":"GRUB understands file systems: it loads vmlinuz and the initramfs into RAM, passes the command line and jumps."},
  {"nodes":[{"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0},{"id":"fw","label":"Firmware","sub":"BIOS / UEFI","col":1,"row":0},{"id":"bl","label":"Bootloader","sub":"GRUB, systemd-boot","col":2,"row":0},{"id":"k","label":"Kernel","sub":"paging, IDT, SMP, root fs","col":2,"row":1,"hl":true},{"id":"i","label":"PID 1","sub":"systemd","col":1,"row":1},{"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1}],"note":"The kernel decompresses, enables paging, sets up interrupts and the scheduler, starts other cores, mounts initramfs then the real root."},
  {"nodes":[{"id":"pw","label":"Power on","sub":"CPU at reset vector","kind":"actor","col":0,"row":0},{"id":"fw","label":"Firmware","sub":"BIOS / UEFI","col":1,"row":0},{"id":"bl","label":"Bootloader","sub":"GRUB, systemd-boot","col":2,"row":0},{"id":"k","label":"Kernel","sub":"+ initramfs","col":2,"row":1},{"id":"i","label":"PID 1","sub":"parallel units, targets","col":1,"row":1,"hl":true},{"id":"l","label":"Login","sub":"getty, GDM, sshd","kind":"actor","col":0,"row":1,"hl":true}],"note":"The kernel execs /sbin/init (systemd) as PID 1, which brings up services in dependency order and finally offers a login."}]}
```

## Stage 1: firmware (BIOS or UEFI)

At power-on the CPU starts executing at a fixed address mapped to firmware stored in flash on the motherboard.

**BIOS** (legacy):

1. **POST** (Power-On Self-Test): check CPU, RAM, basic devices.
2. Initialize hardware enough to read disks.
3. Following the configured boot order, read the first 512-byte sector of the boot disk: the **MBR (Master Boot Record)**.
4. MBR layout: 446 bytes of boot code, a 64-byte partition table (4 primary partitions), and the 2-byte signature `0x55AA`.
5. Jump to the MBR code, still in 16-bit **real mode**.

> [!DEF] Master boot record (MBR)
> The first 512-byte sector of a disk in the legacy scheme: a little boot code, a table of up to four partitions, and a 2-byte signature.

MBR limits: disks up to 2 TB (32-bit sector addresses with 512-byte sectors), 4 primary partitions, tiny boot code that must chain-load more code.

```diagram
{"type":"stack","title":"The 512-byte MBR (sector 0)","layers":[
 {"label":"Boot code","sub":"446 bytes","tag":"0","hl":true,"h":70},
 {"label":"Partition entry 1","sub":"16 bytes","tag":"446"},
 {"label":"Partition entry 2","sub":"16 bytes"},
 {"label":"Partition entry 3","sub":"16 bytes"},
 {"label":"Partition entry 4","sub":"16 bytes"},
 {"label":"Signature 0x55 0xAA","sub":"2 bytes","tag":"510"}],
 "side":[{"label":"Partition table (64 B)","from":1,"to":4}],
 "caption":"446 bytes cannot read a file system, so BIOS boot code just chain-loads a bigger bootloader stage from nearby sectors."}
```

**UEFI** (modern replacement):

> [!DEF] Secure Boot
> A UEFI feature in which the firmware runs a bootloader only if it carries a valid cryptographic signature from a trusted key, and each later stage verifies the next, so tampered boot code is refused.

- Runs in 32/64-bit mode with drivers, a shell, and a network stack.
- Uses **GPT** partition tables: huge disks, 128 partitions by default, backup header.
- Reads a FAT-formatted **EFI System Partition (ESP)** and runs a bootloader file directly (e.g. `\EFI\ubuntu\grubx64.efi` or `shimx64.efi`).
- **Secure Boot**: firmware verifies cryptographic signatures of the bootloader (and the chain verifies the kernel), blocking bootkits.
- Boot entries are stored in NVRAM variables rather than "first sector of disk".

```diagram
{"type":"compare","title":"BIOS vs UEFI","cols":[
 {"title":"Legacy BIOS","points":["16-bit real mode, 1 MB addressable","Runs 446 bytes of MBR boot code","MBR: 2 TB, 4 primary partitions","No signature checks"],"verdict":"Legacy"},
 {"title":"UEFI","points":["32/64-bit, drivers, shell, network","Runs a .efi file from the FAT ESP","GPT: huge disks, 128+ partitions","Secure Boot verifies the chain"],"verdict":"Modern default","hl":true}]}
```

## Stage 2: bootloader

The bootloader (GRUB2 on most Linux, Windows Boot Manager, systemd-boot):

1. Optionally shows a menu (choose kernel or OS, edit kernel command line).
2. Understands file systems, so it can find `/boot/vmlinuz-...` (the compressed kernel) and the **initramfs** image.
3. Loads both into memory, passes the kernel command line (e.g. `root=UUID=... quiet`), and jumps to the kernel entry point.

## Stage 3: kernel initialization

> [!DEF] initramfs (initial RAM file system)
> A small temporary root file system loaded into memory together with the kernel, containing just the drivers and tools (storage, RAID, decryption) needed to find and mount the real root file system.

1. Decompress itself; switch the CPU to protected and then **long mode** (64-bit) if the bootloader has not already.
2. Set up page tables and enable virtual memory, set up interrupt tables (IDT), memory allocators, the scheduler.
3. Detect CPUs and bring up the other cores (SMP).
4. Mount the **initramfs** as a temporary root file system. It contains just enough drivers and tools (storage drivers, LVM, RAID, decryption for LUKS) to find and mount the real root.
5. Mount the real root file system and switch to it (`switch_root`).
6. Start the first user-space process: **PID 1**, normally `/sbin/init`, which on most distros is **systemd**.

If the kernel cannot find or start init, you get a kernel panic ("No init found" or "VFS: Unable to mount root fs").

## Stage 4: init / systemd

PID 1 is special: it is the ancestor of all user processes, adopts orphans and reaps them, and if it dies the kernel panics.

**SysV init** (older): runs shell scripts in `/etc/rc.d` sequentially according to **runlevels** (0 halt, 1 single-user, 3 multi-user text, 5 graphical, 6 reboot). Simple but slow, since it is serial.

**systemd** (modern):

- Configuration in declarative **unit** files: `.service`, `.socket`, `.mount`, `.timer`, `.target`.
- Starts services **in parallel** based on dependencies (`Requires=`, `After=`, `Wants=`).
- **Targets** replace runlevels (`multi-user.target`, `graphical.target`).
- **Socket activation**: systemd opens the listening socket and starts the service on first connection.
- Supervises services: restarts on failure, tracks them with cgroups so no child escapes, collects logs (journald, `journalctl`).
- Commands: `systemctl start|stop|status|enable nginx`, `systemd-analyze blame` (which units slowed boot).

```diagram
{"type":"timeline","title":"Serial SysV scripts vs parallel systemd","lanes":["SysV init","systemd A","systemd B","systemd C"],"width":420,"unit":"s","max":9,"tick":1,"spans":[
 {"lane":"SysV init","start":0,"end":3,"label":"network"},
 {"lane":"SysV init","start":3,"end":5,"label":"postgres"},
 {"lane":"SysV init","start":5,"end":6,"label":"sshd"},
 {"lane":"SysV init","start":6,"end":8,"label":"nginx"},
 {"lane":"systemd A","start":0,"end":3,"label":"network"},
 {"lane":"systemd B","start":0,"end":2,"label":"postgres","hl":true},
 {"lane":"systemd C","start":0,"end":1,"label":"sshd"},
 {"lane":"systemd C","start":3,"end":5,"label":"nginx (After=network)"}],
 "markers":[{"at":5,"label":"systemd done"},{"at":8,"label":"SysV done"}],
 "caption":"Independent units start together; only real dependencies (nginx after network) are serialised."}
```

Finally, login services start: `getty` on text consoles, a display manager for graphical login, or `sshd` for remote access.

## Summary pipeline

```text
Power on
  -> Firmware (BIOS: POST, MBR | UEFI: GPT, ESP, Secure Boot)
  -> Bootloader (GRUB: menu, load kernel + initramfs, cmdline)
  -> Kernel (decompress, paging, drivers, SMP, mount initramfs then real root)
  -> PID 1 = systemd (units, targets, parallel service start)
  -> Login (getty / display manager / sshd) -> user shell
```

## Related concepts

- **Cold vs warm boot**: full power cycle vs restart without cutting power (skips some hardware init).
- **Dual booting**: bootloader menu chooses among OSes on different partitions.
- **Kernel panic**: unrecoverable kernel error; the system halts or reboots.
- **Fast boot / hibernation**: restoring a saved memory image from disk instead of a full boot.

## Pitfalls

> [!PITFALL]
> - Saying the BIOS loads the kernel directly: it loads boot code, which loads the bootloader, which loads the kernel.
> - Mixing up MBR/GPT (partition schemes) with BIOS/UEFI (firmware); UEFI normally uses GPT, BIOS normally MBR, though hybrid setups exist.
> - Forgetting initramfs and why it exists (drivers needed to mount the real root).

> [!DEEP] Trust, measurement and the first kernel threads
> - **The Secure Boot chain on Linux.** UEFI trusts Microsoft's key, so distros ship **shim** (signed by Microsoft), which embeds the distro's key and verifies GRUB, which verifies the kernel. Users can enrol their own keys (MOK) for custom kernels. Secure Boot *blocks* unsigned code; **measured boot** instead hashes each stage into **TPM PCRs** so a remote party (or disk-encryption unlock) can check what booted.
> - **Inside early kernel boot.** `start_kernel()` sets up memory, interrupts, the scheduler and timers, then `rest_init()` creates two threads: `kernel_init`, which becomes **PID 1** after it execs `/sbin/init`, and `kthreadd` (**PID 2**), the parent of every kernel thread (`[kworker/...]` in `ps`).
> - **Unified kernel images (UKI)** bundle kernel, initramfs and command line into one signed `.efi`, closing the gap where an unsigned initramfs or edited command line could be swapped in.
> - **kexec** loads a new kernel from a running one and jumps to it, skipping firmware and POST; servers use it for fast reboots and **kdump** uses it to boot a capture kernel after a panic.
> - **PID 1 in containers.** A container's first process is PID 1 in its namespace and inherits its duties: reaping zombies and signal defaults (the kernel ignores signals PID 1 has no handler for, so a plain app as PID 1 may ignore SIGTERM). Hence `docker run --init` / tini.

### Interview angle

> [!INTERVIEW]
> "What happens when you turn on a computer?" is a classic open question. Walk the four stages with one or two concrete details each (POST, MBR 512 bytes or ESP, GRUB loads kernel + initramfs, kernel starts PID 1 systemd). Follow-ups: "BIOS vs UEFI?", "What is PID 1 and why is it special?", "What is initramfs?".

> [!REMEMBER]
> - Firmware → bootloader → kernel → PID 1 → login; each stage only knows how to load the next.
> - BIOS + MBR (512 bytes, 2 TB, 4 partitions) vs UEFI + GPT + ESP + Secure Boot.
> - initramfs holds the drivers needed to mount the real root; PID 1 (systemd) reaps orphans and its death panics the kernel.

### Check yourself
- List the boot stages in order. :: Firmware (BIOS/UEFI) -> bootloader (GRUB) -> kernel initialization -> PID 1 init/systemd -> login services.
- What is in the 512-byte MBR? :: 446 bytes of boot code, a 64-byte partition table for 4 partitions, and the 0x55AA signature.
- Give three advantages of UEFI over BIOS. :: GPT support for huge disks and many partitions, loads bootloader files from an EFI System Partition, Secure Boot, 64-bit environment with drivers.
- Why does the kernel use an initramfs? :: It contains drivers and tools (storage, RAID, LVM, decryption) needed to find and mount the real root file system.
- Why is PID 1 special? :: It is the first user process and ancestor of all others; it reaps orphans, and if it exits the kernel panics.

### Flashcards
- POST :: Power-On Self-Test performed by firmware to check CPU, RAM and basic hardware.
- MBR :: First 512-byte disk sector: boot code, 4-entry partition table, 0x55AA signature; 2 TB limit.
- GPT :: GUID Partition Table used with UEFI; supports huge disks and 128+ partitions with a backup header.
- EFI System Partition :: FAT-formatted partition holding bootloader .efi files that UEFI firmware runs.
- GRUB :: Common Linux bootloader: menu, reads file systems, loads kernel and initramfs, passes kernel command line.
- initramfs :: Temporary in-memory root file system with drivers/tools to mount the real root.
- systemd :: Modern Linux PID 1: parallel dependency-based service startup via units and targets, supervision, journald.
- Secure Boot :: UEFI feature that verifies signatures of the boot chain to block unauthorized bootloaders and kernels.

# OS 22: Virtualization and containers
<!-- mins: 13 | tags: os, virtualization, containers, docker, cgroups -->

> [!TLDR]
> A **VM** virtualises hardware: a hypervisor runs whole guest OSes, each with its own kernel, so isolation is strong but each costs GBs and seconds to boot. A **container** is just a process on the **shared host kernel**, fenced in by **namespaces** (what it can see) and **cgroups** (what it can use), started from a layered image: milliseconds and megabytes, with weaker isolation.

> [!DEF] Virtual machine (VM)
> A software-emulated computer, with virtual CPUs, memory, disks and network cards, that runs a complete guest operating system with its own kernel on top of a real machine.

> [!DEF] Hypervisor (virtual machine monitor)
> The software layer that creates and runs virtual machines, sharing the real hardware among them and intercepting any guest operation that would touch the hardware directly.
> *Example:* KVM, VMware ESXi, Hyper-V, VirtualBox.

> [!DEF] Container
> An ordinary process (or group of processes) on a host that shares the host's kernel but is given its own isolated view of files, processes, network and users, plus limits on the resources it may consume.
> *Example:* a Docker container running nginx.

## The problem

Companies want to run many isolated workloads on one physical server: different OSes, different library versions, different customers, without them interfering. They also want to package an app with all its dependencies so it runs the same on a laptop and in production. **Virtual machines** and **containers** solve these at different layers.

## Intuition

> [!ANALOGY] Houses vs apartments
> A VM is a separate house built on a shared plot of land: its own foundation, plumbing and walls (its own kernel). A container is an apartment in one building: private rooms and locked doors, but shared foundation and plumbing (the host kernel). Apartments are cheaper and faster to set up; houses are more isolated.

```diagram
{"type":"stack","title":"Where the isolation boundary sits","layers":[
 {"label":"App A | App B","tag":"user"},
 {"label":"Guest kernel A | Guest kernel B","sub":"one per VM"},
 {"label":"Hypervisor (KVM, ESXi)","hl":true},
 {"label":"Hardware","tag":"metal"}],
 "steps":[
  {"note":"VMs: each app brings a full guest kernel. The boundary is the hypervisor, enforced by CPU virtualization hardware."},
  {"layers":[{"label":"App A | App B","sub":"own namespaces + cgroups","tag":"user"},{"label":"Container runtime (runc)","sub":"sets up, then steps aside"},{"label":"One shared host kernel","hl":true},{"label":"Hardware","tag":"metal"}],"note":"Containers: apps are ordinary host processes. The boundary is the kernel's namespace and cgroup checks; a kernel bug is a shared risk."}]}
```

## Virtual machines and hypervisors

A **hypervisor** (virtual machine monitor, VMM) creates and runs VMs, each with virtual CPUs, memory, disks and NICs, and a full **guest OS** with its own kernel.

**Type 1 (bare-metal)**: runs directly on the hardware; it is effectively the OS. Examples: VMware ESXi, Microsoft Hyper-V, Xen, and **KVM** (Linux kernel module that turns Linux into a type 1 hypervisor). Used in data centres and clouds (AWS Nitro is KVM-based).

**Type 2 (hosted)**: runs as an application on a host OS. Examples: VirtualBox, VMware Workstation, Parallels. Used on desktops for development and testing. Extra overhead from going through the host OS.

```text
Type 1                         Type 2
+------+------+                +------+------+
| VM1  | VM2  |                | VM1  | VM2  |
|guestOS guestOS               |guestOS guestOS
+------+------+                +-------------+
| hypervisor  |                | hypervisor  |  (an app)
+-------------+                +-------------+
| hardware    |                | host OS     |
+-------------+                +-------------+
                               | hardware    |
                               +-------------+
```

## How virtualization works

The guest kernel thinks it runs in kernel mode, but it must not really control the hardware.

- **Trap-and-emulate**: run the guest kernel in a less privileged mode; privileged instructions trap to the hypervisor, which emulates them. Classic x86 had some sensitive instructions that did not trap, so early VMware used **binary translation**.
- **Hardware-assisted virtualization**: Intel **VT-x** and AMD-V add a new privilege dimension (root/non-root mode) so guests run natively and only specific events exit to the hypervisor (VM exits).
- **Nested paging** (Intel EPT, AMD NPT): hardware translates guest-virtual to guest-physical to host-physical, avoiding software shadow page tables.
- **Paravirtualization**: the guest OS is modified to call the hypervisor directly (hypercalls), and uses efficient paravirtual drivers (virtio) for disk and network.

```diagram
{"type":"sequence","title":"A VM exit with VT-x / KVM","actors":["Guest kernel","CPU","KVM"],"gap":170,"reveal":true,"messages":[
 {"from":"KVM","to":"CPU","label":"VMLAUNCH / VMRESUME","why":"KVM loads the guest state (VMCS) and enters non-root mode."},
 {"from":"Guest kernel","to":"Guest kernel","label":"runs natively","why":"Ordinary instructions, even most ring-0 ones, execute directly on the CPU; memory goes through EPT."},
 {"from":"Guest kernel","to":"CPU","label":"out 0x3f8 (write to a device port)","hl":true,"why":"A sensitive operation the guest must not really perform: touching hardware."},
 {"from":"CPU","to":"KVM","label":"VM exit (reason: I/O)","why":"The CPU saves guest state and switches to the hypervisor in root mode: roughly a microsecond of overhead."},
 {"note":"emulate the device","over":["KVM"],"why":"KVM (or QEMU in user space) performs the effect on a virtual device."},
 {"from":"KVM","to":"CPU","label":"VMRESUME","why":"Back to the guest, which never noticed. Paravirtual virtio drivers batch I/O to make these exits rare."}]}
```

VM benefits: strong isolation (separate kernels), run different OSes (Windows on Linux host), live migration, snapshots. Costs: each VM boots a full OS (seconds to minutes), uses GBs of RAM, and has some I/O overhead.

## Containers

A **container** is a normal process (or group of processes) on the host, running on the **host kernel**, but given an isolated view of the system and limited resources. Two Linux kernel features make this possible: **namespaces** and **cgroups**.

### Namespaces: what a process can see

> [!DEF] Namespace (Linux)
> A Linux kernel feature that gives a group of processes its own private copy of one kind of system resource name, such as process IDs, network interfaces, mount points or hostname, so they cannot see the host's or other groups' versions.

| Namespace | Isolates |
|---|---|
| PID | Process IDs: the container sees its own PID 1 |
| NET | Network interfaces, IPs, routing tables, ports |
| MNT | Mount points: its own root file system |
| UTS | Hostname and domain name |
| IPC | System V IPC and POSIX message queues |
| USER | User and group IDs: root inside can map to unprivileged user outside |
| CGROUP | View of the cgroup hierarchy |
| TIME | Some system clocks (newer kernels) |

### cgroups: what a process can use

> [!DEF] Control group (cgroup)
> A Linux kernel feature that puts processes into groups and limits and measures how much CPU, memory, disk I/O and number of processes each group may use.

**Control groups** limit, account for and isolate resource usage of a group of processes:

- **CPU**: shares/weights and quotas (e.g. 1.5 CPUs).
- **Memory**: hard limit; exceeding it triggers the OOM killer inside the cgroup.
- **Block I/O**: bandwidth/IOPS limits.
- **PIDs**: max number of processes (stops fork bombs).

`docker run --memory=512m --cpus=1.5` writes these cgroup limits. Kubernetes requests and limits map to cgroups too.

Short version: **namespaces limit what you can see; cgroups limit what you can use.**

```diagram
{"type":"mindmap","center":"A container","branches":[
 {"label":"Namespaces: see","items":["PID: own PID 1","NET: own IPs, ports","MNT: own root fs","UTS, IPC, USER"],"hl":true},
 {"label":"cgroups: use","items":["cpu.max quota","memory.max","io.max","pids.max"]},
 {"label":"Image","items":["Read-only layers","OverlayFS merge","Writable top layer"]},
 {"label":"Hardening","items":["Capabilities dropped","seccomp filter","AppArmor / SELinux"]}]}
```

### Images and layered file systems

> [!DEF] Container image
> A read-only, versioned package containing everything a container needs to run (application files, libraries, settings), stored as a stack of file-system layers that can be shared between images.

A container image is a stack of read-only **layers** (each Dockerfile instruction like `RUN` or `COPY` adds one) plus a thin writable layer on top when running. A union file system (**OverlayFS**) merges them into one view; writes trigger copy-up into the writable layer (copy-on-write again). Layers are shared between images and cached, so pulling and building are fast.

```diagram
{"type":"stack","title":"OverlayFS view of a running container","layers":[
 {"label":"Merged view","sub":"what the process sees at /","tag":"/"},
 {"label":"Writable layer","sub":"per container, deleted with it","hl":true,"tag":"upper"},
 {"label":"COPY app/ /srv","sub":"read-only"},
 {"label":"RUN pip install -r req.txt","sub":"read-only"},
 {"label":"FROM python:3.12-slim","sub":"read-only, shared","tag":"base"}],
 "side":[{"label":"Image layers (lowerdirs)","from":2,"to":4}],
 "caption":"Editing a file from a lower layer copies it up into the writable layer first; ten containers from one image share every read-only byte."}
```

## Docker basics

- **Dockerfile**: recipe to build an image (`FROM`, `RUN`, `COPY`, `CMD`/`ENTRYPOINT`, `EXPOSE`).
- **Image**: immutable, layered template. **Container**: a running (or stopped) instance of an image.
- **Registry**: stores images (Docker Hub, ECR, GCR).
- Commands: `docker build -t app .`, `docker run -d -p 8080:80 app`, `docker ps`, `docker exec -it <id> sh`, `docker logs`, `docker stop`.
- Architecture: Docker CLI -> `dockerd` (over a Unix socket) -> **containerd** -> **runc** (OCI runtime that calls `clone()` with namespace flags and configures cgroups).
- Data that must survive the container goes in **volumes**; the container's writable layer is ephemeral.
- `docker stop` sends SIGTERM to the container's PID 1, then SIGKILL after a timeout (10 s). If your app runs as PID 1 and ignores SIGTERM, shutdown is slow; use a proper init (`--init`, tini) or handle signals.

## VMs vs containers

| | Virtual machine | Container |
|---|---|---|
| Isolation unit | Whole OS with own kernel | Process(es) on shared host kernel |
| Isolation strength | Strong (hardware-enforced boundary) | Weaker (kernel bug can escape) |
| Startup time | Seconds to minutes | Milliseconds to seconds |
| Size | GBs | MBs |
| Density per host | Tens | Hundreds to thousands |
| Different OS kernel | Yes (Windows on Linux) | No (Linux containers need a Linux kernel) |
| Typical use | Multi-tenant cloud, legacy apps, OS diversity | Microservices, CI, consistent deployments |

They combine: cloud Kubernetes nodes are usually VMs running many containers. On macOS and Windows, Docker Desktop runs Linux containers inside a small Linux VM.

Middle ground for untrusted multi-tenant code: **gVisor** (user-space kernel intercepting syscalls), **Kata Containers** and **Firecracker** microVMs (AWS Lambda, Fargate): container-like speed with VM-like isolation.

## Pitfalls

> [!PITFALL]
> - "Containers are lightweight VMs." They are isolated processes; there is no guest kernel.
> - Running containers as root without user namespaces: root in the container is root on the host if it escapes.
> - Assuming a memory limit in a container is visible to old runtimes; older JVMs read host memory and got OOM-killed (fixed by container-aware JVMs).
> - Storing important data in the container's writable layer.

> [!DEEP] What bites people in production
> - **CPU limits throttle, they do not slow down evenly.** cgroup `cpu.max` is a quota per period (default 100 ms). A pod limited to 1 CPU with 8 busy threads burns its 100 ms of quota in ~12.5 ms of wall time and is frozen for the remaining ~87 ms, giving latency spikes even at low average usage. Watch `nr_throttled` in `cpu.stat`; many teams set CPU *requests* but no CPU *limits*.
> - **cgroup v2** (one unified hierarchy) is now the default on modern distros and Kubernetes; it adds PSI pressure metrics per cgroup and `memory.high`, a soft limit that throttles and reclaims before `memory.max` triggers the OOM killer.
> - **Defence in depth.** Docker drops most Linux **capabilities** (e.g. no `CAP_SYS_ADMIN`), applies a default **seccomp** profile blocking ~40+ dangerous syscalls, and can use **rootless** mode with user namespaces. Escapes still happen: CVE-2019-5736 let a malicious container overwrite the host's `runc` binary via `/proc/self/exe`.
> - **MicroVMs.** Firecracker (AWS, 2018) is a minimal KVM-based VMM in Rust with a handful of virtio devices: ~125 ms boot and under 5 MiB memory overhead per microVM, which is how Lambda gives each customer a hardware boundary at container-like density.
> - **Live migration** copies a running VM's memory while it runs, re-copying dirtied pages in rounds, then pauses briefly for the last delta (pre-copy); post-copy instead resumes on the target at once and fetches pages on fault (userfaultfd).

### Interview angle

> [!INTERVIEW]
> "VM vs container?" and "How do containers work under the hood?" are very common, especially for backend and DevOps-leaning roles. Hit: shared kernel, namespaces (visibility) and cgroups (resources), layered images with OverlayFS, and the isolation trade-off. Follow-ups: "Type 1 vs type 2 hypervisor?", "Can you run a Windows container on Linux?" (not natively; needs a Windows kernel).

> [!REMEMBER]
> - VM = own kernel on a hypervisor (strong isolation, heavy); container = host process with namespaces + cgroups (light, shared kernel).
> - Namespaces limit what you see; cgroups limit what you use; images are read-only OverlayFS layers plus a writable top.
> - Type 1 hypervisors run on bare metal (KVM, ESXi); VT-x/EPT let guests run natively with occasional VM exits.

### Check yourself
- Type 1 vs type 2 hypervisor? :: Type 1 runs directly on hardware (ESXi, Hyper-V, Xen, KVM); type 2 runs as an app on a host OS (VirtualBox, VMware Workstation).
- What two Linux kernel features make containers possible, and what does each do? :: Namespaces isolate what a process can see (PIDs, network, mounts, hostname, users); cgroups limit what it can use (CPU, memory, I/O, PIDs).
- Why are containers lighter than VMs? :: They share the host kernel and run as ordinary processes, so there is no guest OS to boot or store.
- What does nested paging (EPT/NPT) solve? :: Hardware translates guest-virtual to host-physical in two stages, removing costly software shadow page tables.
- What happens on `docker stop`? :: SIGTERM to the container's PID 1, then SIGKILL after a grace period (10 s default).

### Flashcards
- Hypervisor :: Software that creates and runs virtual machines by virtualizing CPU, memory and devices.
- KVM :: Linux kernel module that turns Linux into a type 1 hypervisor using VT-x/AMD-V.
- Hardware-assisted virtualization :: CPU support (Intel VT-x, AMD-V) letting guests run natively with traps (VM exits) only for sensitive events.
- Paravirtualization :: Guest OS modified to call the hypervisor directly (hypercalls) and use virtio drivers.
- Container :: Isolated process group on a shared host kernel using namespaces and cgroups.
- Namespaces vs cgroups :: Namespaces: what a process can see. cgroups: how much it can use.
- OverlayFS image layers :: Read-only layers merged with a writable top layer; writes copy files up (copy-on-write).
- Docker runtime chain :: docker CLI -> dockerd -> containerd -> runc (OCI runtime creating namespaces and cgroups).

# OS 23: Linux essentials for interviews
<!-- mins: 13 | tags: os, linux, commands, signals, permissions -->

> [!TLDR]
> The practical Linux toolkit, each command tied to a concept: `ps`/`top` show process states (R, S, **D**, Z), `free` "available" (not "free") is the real headroom, `vmstat`/`iostat` separate CPU, memory and disk trouble, **load average** counts runnable + D-state tasks (compare with core count), and `rwx` permission bits are octal 4/2/1. Debug top-down: load → CPU split → disk or memory → the offending process.

> [!DEF] Load average
> Three numbers Linux reports for the average count, over the last 1, 5 and 15 minutes, of tasks that are running or waiting to run plus tasks blocked in uninterruptible sleep (usually disk I/O); compare them with the number of cores.
> *Example:* a load of 8.0 on a 4-core machine means about 4 tasks waiting on average.

> [!DEF] File permissions (Unix)
> Three sets of read (4), write (2) and execute (1) bits on every file, for its owning user, its group and everyone else, which the kernel checks on each access; usually written as three octal digits.
> *Example:* `chmod 754` gives the owner rwx, the group r-x and others r--.

> [!DEF] Nice value
> A per-process number from -20 (highest priority) to 19 (lowest), default 0, that tells the Linux scheduler how large a share of the CPU the process should get relative to its competitors.

> [!DEF] procfs (/proc)
> A virtual file system mounted at `/proc` whose "files" are generated on the fly by the kernel to expose information about processes and the system; nothing in it is stored on disk.

## Why this lesson

Backend, SRE and even general SDE interviews include "how would you debug this on a Linux box?" questions. This lesson is the practical toolkit tied back to the concepts in earlier lessons.

## Process commands

| Command | What it does |
|---|---|
| `ps aux` | All processes with user, PID, %CPU, %MEM, state, command |
| `ps -ef --forest` / `pstree` | Process tree showing parents and children |
| `top` / `htop` | Live view of CPU, memory, load, top processes |
| `pgrep -f name`, `pkill name` | Find / signal processes by name |
| `kill PID` | Send SIGTERM (15) |
| `kill -9 PID` | Send SIGKILL; last resort, no cleanup |
| `kill -HUP PID` | Often makes daemons reload config |
| `jobs`, `fg`, `bg`, `&`, Ctrl+Z | Shell job control |
| `nohup cmd &` | Keep running after logout (ignores SIGHUP) |
| `strace -p PID` | Trace system calls of a process |
| `lsof -p PID`, `lsof -i :8080` | Open files of a process; who uses port 8080 |
| `ss -tulpn` (or `netstat`) | Listening sockets and owning processes |

> [!DEF] Uninterruptible sleep (D state)
> A process state in which a task is blocked inside the kernel, usually waiting for disk or network-file-system I/O, and will not react to any signal, not even SIGKILL, until that wait ends.

Process state letters in `ps`/`top`: `R` running/runnable, `S` interruptible sleep, `D` uninterruptible sleep (usually I/O), `T` stopped, `Z` zombie.

## Memory, CPU and disk commands

| Command | Shows |
|---|---|
| `free -h` | RAM and swap; "available" is what matters, "buff/cache" is reclaimable page cache |
| `vmstat 1` | Run queue (r), blocked (b), swap in/out (si/so), context switches (cs), CPU split |
| `iostat -x 1` | Per-disk utilization, latency (await), queue size |
| `df -h` | Free space per file system |
| `df -i` | Free inodes (can run out separately) |
| `du -sh dir` | Space used by a directory |
| `uptime` | Load averages |
| `dmesg` | Kernel messages (OOM kills, disk errors) |

## Signals in practice

- Graceful stop: `kill PID` (SIGTERM). The app can close connections, flush data, then exit.
- Force stop: `kill -9 PID` (SIGKILL). The kernel kills it; no handlers run, so buffers may not be flushed and temp files remain.
- A process in `D` state may not die even with SIGKILL until its I/O completes.
- A zombie cannot be killed; signal or fix its parent.
- `trap 'cleanup' TERM INT` in bash scripts handles signals.

## File permissions

`ls -l` shows something like `-rwxr-x---`:

```text
-  rwx  r-x  ---
|   |    |    |
|  user group others
type (- file, d dir, l symlink)
```

```diagram
{"type":"array","title":"Reading chmod 754 as bits","rows":[{"label":"ls -l","cells":["-","r","w","x","r","-","x","r","-","-"],"indices":false}],
 "steps":[
  {"rows":[{"label":"ls -l","cells":["-","r","w","x","r","-","x","r","-","-"],"hl":[0],"marks":{"0":"type"},"indices":false}],"note":"First character is the type: - regular file, d directory, l symlink."},
  {"rows":[{"label":"ls -l","cells":["-","r","w","x","r","-","x","r","-","-"],"hl":[1,2,3],"marks":{"2":"user = 7"},"indices":false}],"note":"Owner: r(4) + w(2) + x(1) = 7."},
  {"rows":[{"label":"ls -l","cells":["-","r","w","x","r","-","x","r","-","-"],"hl":[4,5,6],"marks":{"5":"group = 5"},"indices":false}],"note":"Group: r(4) + x(1) = 5."},
  {"rows":[{"label":"ls -l","cells":["-","r","w","x","r","-","x","r","-","-"],"hl":[7,8,9],"marks":{"8":"others = 4"},"indices":false}],"note":"Others: r(4) only = 4. So chmod 754 = rwxr-xr--."}]}
```

- Files: `r` read, `w` modify, `x` execute.
- Directories: `r` list names, `w` create/delete entries, `x` enter/traverse (needed to access anything inside).
- Octal: r = 4, w = 2, x = 1. `chmod 755 f` = rwxr-xr-x. `chmod 644 f` = rw-r--r--. `chmod 600 key` = rw------- (SSH requires this for private keys).
- `chown user:group f` changes owner.

> [!DEF] umask
> A per-process mask of permission bits that are automatically removed from every new file or directory the process creates.
> *Example:* with umask 022, a new file requested as 666 is created as 644.

- **umask** removes permissions from new files: default 022 makes new files 644 (from 666) and directories 755 (from 777).

Special bits:

> [!DEF] Setuid bit
> A special permission bit on an executable file that makes the program run with the privileges of the file's owner rather than those of the user who started it.
> *Example:* `passwd` is owned by root and setuid, so any user can update the password file through it.

- **setuid** (4000): the program runs with the **file owner's** privileges. `passwd` is setuid root so users can update `/etc/shadow`.
- **setgid** (2000): runs with the file's group; on a directory, new files inherit the directory's group.
- **Sticky bit** (1000) on a directory: only a file's owner can delete it. `/tmp` is 1777 (`drwxrwxrwt`).

Deleting a file requires write permission on the **directory**, not on the file itself.

## /proc and /sys

`/proc` is a virtual file system exposing kernel data as files (nothing is on disk).

- `/proc/<pid>/status`: state, memory (VmRSS), threads, context-switch counts.
- `/proc/<pid>/maps`: memory regions (text, heap, stack, libraries) with permissions; a direct view of lesson 3's address space.
- `/proc/<pid>/fd/`: open file descriptors as symlinks.
- `/proc/<pid>/cmdline`, `environ`, `limits`.
- `/proc/cpuinfo`, `/proc/meminfo`, `/proc/loadavg`.
- `/proc/sys/...`: tunable kernel parameters (also via `sysctl`), e.g. `vm.swappiness`, `net.core.somaxconn`.

`/sys` (sysfs) exposes devices, drivers and cgroups.

## nice and priorities

- **nice** values range from **-20** (highest priority) to **19** (lowest); default 0. "Nicer" processes yield more CPU to others.
- `nice -n 10 ./batch_job` starts with lower priority; `renice -n 5 -p PID` changes it.
- Only root can **lower** the nice value (raise priority).
- Under CFS each nice step changes weight by about 1.25x, so roughly 10% CPU share difference per step between competing tasks.
- `top` shows PR (kernel priority) and NI (nice). Real-time policies via `chrt`.

## ulimit

Per-process resource limits (soft limit adjustable by user up to the hard limit):

- `ulimit -a`: show all.
- `ulimit -n`: max open file descriptors (often 1024 by default; high-traffic servers raise it, otherwise "Too many open files").
- `ulimit -u`: max user processes (defends against fork bombs).
- `ulimit -s`: stack size (8192 KB typical).
- `ulimit -c`: core dump size (0 disables core dumps).
- Persistent settings in `/etc/security/limits.conf` or systemd's `LimitNOFILE=`.

## Load average

`uptime` prints three numbers, e.g. `load average: 3.10, 2.50, 1.20`: exponentially damped averages over **1, 5 and 15 minutes**.

On Linux, load counts tasks that are **runnable (R)** plus those in **uninterruptible sleep (D)**, usually disk I/O. So high load with low CPU usage often means I/O trouble.

Interpret relative to CPU count (`nproc`):

- Load 4.0 on 4 cores: fully busy, no queue.
- Load 8.0 on 4 cores: on average 4 tasks waiting.
- 1-min much higher than 15-min: load is rising; the reverse means it is falling.

```diagram
{"type":"plot","title":"Load jumps from 0 to 8 at t = 0","x":[0,30],"y":[0,9],"xlabel":"minutes","ylabel":"load","series":[
 {"label":"1-min","fn":"8*(1-exp(-x/1))"},{"label":"5-min","fn":"8*(1-exp(-x/5))"},{"label":"15-min","fn":"8*(1-exp(-x/15))","style":"dashed"}],
 "marks":[{"y":4,"label":"4 cores fully busy"}],
 "caption":"The three numbers are damped averages with different time constants: when 1-min is far above 15-min, trouble just started."}
```

> [!KEY]
> On Linux, load is not CPU usage. D-state tasks waiting on disk (or NFS) count too, so a load of 40 with an idle CPU points at I/O, not compute.

## Worked example: debugging a slow server

1. `uptime`: load 12 on an 8-core box and rising.
2. `top`: CPU mostly idle, high `wa` (I/O wait). Suspect disk.
3. `iostat -x 1`: one disk at 100% util, high await.
4. `iotop` or `pidstat -d 1`: a log-shipping process doing heavy writes.
5. `df -h`: disk nearly full too. Fix rotation and throttle the job (`ionice`).

Alternative path: high `si/so` in `vmstat` means swapping, i.e. memory pressure (lesson 15 thrashing); `dmesg | grep -i oom` shows OOM kills.

```diagram
{"type":"flow","title":"Triage: where is the slowness?","gap":[175,96],"nodes":[
 {"id":"u","label":"uptime","sub":"load vs nproc","kind":"actor","col":1,"row":0},
 {"id":"t","label":"top / vmstat 1","sub":"us, sy, wa, si/so","col":1,"row":1,"hl":true},
 {"id":"c","label":"CPU bound","sub":"pidstat 1, perf top","col":0,"row":2},
 {"id":"d","label":"Disk bound","sub":"iostat -x, iotop","col":1,"row":2},
 {"id":"m","label":"Memory bound","sub":"free -h, dmesg | grep oom","col":2,"row":2}],
 "edges":[{"from":"u","to":"t"},{"from":"t","to":"c","label":"high us/sy"},{"from":"t","to":"d","label":"high wa"},{"from":"t","to":"m","label":"si/so > 0"}],
 "caption":"Split the problem by resource first; only then hunt for the process responsible."}
```

## Pitfalls

> [!PITFALL]
> - Using `kill -9` first; it skips graceful shutdown and can corrupt state.
> - Reading "free" memory instead of "available" and concluding RAM is full (page cache is reclaimable).
> - Treating load average as CPU percentage.
> - Forgetting directory `x` permission when access is denied.

> [!DEEP] The expert's toolbox
> - **The 60-second checklist** (Brendan Gregg, Netflix): `uptime`, `dmesg | tail`, `vmstat 1`, `mpstat -P ALL 1`, `pidstat 1`, `iostat -xz 1`, `free -m`, `sar -n DEV 1`, `sar -n TCP,ETCP 1`, `top`. It walks the **USE method**: for every resource, check Utilization, Saturation and Errors.
> - **PSI beats load average.** `/proc/pressure/{cpu,memory,io}` (Linux 4.20+) reports the percentage of time tasks were stalled on each resource over 10 s / 60 s / 300 s windows, directly answering "is anyone waiting, and on what?". Kubernetes, systemd-oomd and Android use it.
> - **perf and eBPF.** `perf top` / `perf record -g` sample stacks to find hot functions; flame graphs visualise them. eBPF tools (bcc, bpftrace) trace the kernel safely in production: `execsnoop` (short-lived processes), `opensnoop`, `biolatency` (disk latency histogram), `runqlat` (scheduler queueing delay), `tcpretrans`.
> - **Capabilities over setuid.** Root's power is split into ~40 capabilities; give a binary just `CAP_NET_BIND_SERVICE` (`setcap`) to bind port 80 instead of making it setuid root.
> - **Steering the OOM killer.** `/proc/<pid>/oom_score` shows the badness score; `oom_score_adj` (-1000 to 1000) biases it; -1000 exempts a process (sshd and critical daemons often use this).

### Interview angle

> [!INTERVIEW]
> Expect scenario questions: "A server is slow; what do you check?", "Disk is full but `du` doesn't add up" (deleted-but-open files: `lsof | grep deleted`), "Too many open files" (ulimit -n, fd leaks), "Difference between kill and kill -9?", "What does chmod 755 mean?", "What is load average?". Answer with commands and what each number tells you.

> [!REMEMBER]
> - Load average = runnable + D-state tasks over 1/5/15 min; compare with `nproc`.
> - `free -h`: trust "available"; page cache is reclaimable. `vmstat` si/so > 0 means swapping.
> - Permissions: r 4, w 2, x 1 for user/group/others; deleting needs write on the directory; SIGTERM before SIGKILL.

### Check yourself
- What does load average measure on Linux and how do you interpret 8.0 on a 4-core machine? :: Exponentially averaged count of runnable plus uninterruptible (D) tasks over 1/5/15 min; 8.0 on 4 cores means about 4 tasks waiting on average.
- What permissions does `chmod 754` give? :: Owner rwx, group r-x, others r-- (rwxr-xr--).
- What does the sticky bit do on /tmp? :: Lets everyone create files but only a file's owner (or root) can delete or rename it.
- Range and meaning of nice values? :: -20 (highest priority) to 19 (lowest); default 0; only root can decrease nice.
- How would you find which process holds port 8080? :: `ss -tulpn | grep 8080` or `lsof -i :8080`.

### Flashcards
- kill vs kill -9 :: kill sends SIGTERM (catchable, graceful); kill -9 sends SIGKILL (uncatchable, immediate, no cleanup).
- chmod octal values :: r = 4, w = 2, x = 1; 755 = rwxr-xr-x, 644 = rw-r--r--.
- setuid bit :: Executable runs with the file owner's privileges (e.g. passwd runs as root).
- umask 022 :: Removes group/other write: new files 644, new directories 755.
- /proc/<pid>/maps :: Lists a process's memory regions with address ranges and permissions.
- ulimit -n :: Max open file descriptors per process; too low causes "Too many open files".
- Load average :: 1/5/15-minute damped averages of runnable + D-state tasks; compare with core count.
- strace :: Traces system calls (and signals) made by a process; great for debugging hangs and permission errors.

# OS 24: OS interview rapid-fire
<!-- mins: 12 | tags: os, revision, interview -->

> [!TLDR]
> Thirty-two one-breath answers covering the whole track, a summary table and the traps interviewers set. Say each answer aloud before reading it; when you know the short answer cold, open the bracketed lesson and practise the follow-up.

> [!DEF] Program
> A passive file of machine instructions and data stored on disk; it becomes a process only when the operating system loads it into memory and starts executing it, and one program can run as many processes at once.

## How to use this lesson

Cover the answer, say yours aloud in under 20 seconds, then compare. Each answer is the minimum a strong candidate says; follow with an example if asked. The lesson number in brackets points to the deep dive.

```diagram
{"type":"mindmap","center":"OS interview","branches":[
 {"label":"Processes","items":["fork/exec/wait","Zombie vs orphan","Threads share heap","Context switch cost"]},
 {"label":"Scheduling","items":["SJF min avg wait","RR response time","MLFQ, CFS","Aging vs starvation"]},
 {"label":"Concurrency","items":["Race, critical section","Mutex vs semaphore","Coffman, lock order","Banker's"],"hl":true},
 {"label":"Memory","items":["Paging + TLB","Page fault steps","COW fork","FIFO/LRU/OPT"]},
 {"label":"Storage + I/O","items":["Inode, links","DMA","epoll, event loop"]},
 {"label":"Isolation","items":["Kernel vs user mode","VM vs container","Namespaces + cgroups"]}]}
```

> [!KEY] The shape of a strong answer
> Definition in one sentence, the mechanism in one more, then one concrete example or number ("a TLB miss costs up to 4 memory reads"). Stop there and let the interviewer choose the follow-up.

## Rapid-fire Q&A

1. **Process vs program?** A program is a passive file; a process is a running instance with its own address space, PCB and resources. [3]
2. **Process vs thread?** Threads share code, heap, globals and files; each has its own stack, registers and PC. Threads are cheaper but unisolated. [4]
3. **What is a context switch?** Saving one thread's CPU state to its PCB/TCB and restoring another's; costs direct time plus cache/TLB pollution. [5]
4. **What is a system call?** A controlled trap from user mode into the kernel to request a service like read or fork. [2]
5. **Zombie vs orphan?** Zombie: exited, not yet reaped by its parent. Orphan: still running, parent died, adopted by PID 1. [3]
6. **What does fork return?** 0 in the child, child PID in the parent, -1 on error; n forks create 2^n processes. [3]
7. **Preemptive vs non-preemptive scheduling?** Preemptive can take the CPU away (timer); non-preemptive waits for the task to block or finish. [6]
8. **Which scheduling minimizes average waiting time?** SJF (non-preemptive) / SRTF (preemptive), given known burst times. [6]
9. **Starvation and its fix?** A task waits indefinitely because others are always preferred; fix with aging or priority boosts. [6]
10. **Race condition?** Outcome depends on thread interleaving on shared data; fix with locks or atomics. [7]
11. **Critical section requirements?** Mutual exclusion, progress, bounded waiting. [7]
12. **Mutex vs semaphore?** Mutex: ownership, mutual exclusion. Semaphore: counter, no owner, signalling or N-resource limits. [8]
13. **Spinlock: when?** Short critical sections on multicore where sleeping costs more than spinning. [8]
14. **Deadlock conditions?** Mutual exclusion, hold and wait, no preemption, circular wait; break one to prevent. [10]
15. **Deadlock avoidance algorithm?** Banker's: grant only if a safe sequence still exists. [10]
16. **Paging vs segmentation?** Paging: fixed-size, invisible, internal fragmentation. Segmentation: variable logical units, external fragmentation. [12, 13]
17. **What is a TLB?** A hardware cache of virtual-to-physical translations that avoids page-table walks. [12]
18. **What is a page fault?** Trap on access to a non-present (or protected) page; kernel loads it or sends SIGSEGV. [14]
19. **Virtual memory benefits?** Isolation, programs larger than RAM, sharing, COW, memory-mapped files. [14]
20. **Belady's anomaly?** More frames giving more faults, possible with FIFO, not with LRU/OPT. [15]
21. **Thrashing?** Working sets exceed RAM so the system pages constantly; reduce multiprogramming or add RAM. [15]
22. **Internal vs external fragmentation?** Internal: waste inside allocated units. External: free memory split into unusable holes. [11]
23. **Stack vs heap?** Stack: per-thread, automatic, fast, small. Heap: shared, dynamic, manual/GC, larger. [16]
24. **Hard vs soft link?** Hard: another name for the same inode. Soft: a file containing a path, may dangle. [17]
25. **What is DMA?** Device transfers data to RAM without the CPU per byte, interrupting once when done. [18]
26. **Fastest IPC?** Shared memory, since there is no kernel copy after setup; needs synchronization. [19]
27. **select vs epoll?** select scans all fds each call with a 1024 limit; epoll keeps the interest set in the kernel and returns only ready fds. [20]
28. **How does Node scale on one thread?** Event loop with non-blocking I/O via epoll/kqueue; libuv thread pool for file and DNS work. [20]
29. **VM vs container?** VM has its own kernel on a hypervisor; a container is an isolated process on the shared host kernel (namespaces + cgroups). [22]
30. **SIGTERM vs SIGKILL?** TERM can be caught for graceful shutdown; KILL cannot be caught or ignored. [19, 23]
31. **What is load average?** 1/5/15-minute averages of runnable plus uninterruptible tasks; compare with core count. [23]
32. **What happens at boot?** Firmware (BIOS/UEFI) -> bootloader (GRUB) -> kernel init with initramfs -> PID 1 (systemd) -> services and login. [21]

## Summary table

| Area | Core idea | Classic question | One-line answer |
|---|---|---|---|
| Kernel | Mode bit separates privilege | Syscall vs function call | Syscall traps into kernel mode; about 100x+ costlier |
| Processes | Isolated address space + PCB | fork/exec/wait | fork clones (COW), exec replaces image, wait reaps |
| Threads | Shared memory, private stacks | What is shared | Heap, globals, code, fds shared; stack, registers private |
| Scheduling | Pick next ready task | SJF vs RR | SJF best avg wait; RR best response |
| Sync | Make critical sections exclusive | Mutex vs semaphore | Ownership vs counting/signalling |
| Deadlock | Four Coffman conditions | How to prevent | Global lock ordering |
| Paging | Fixed pages, page tables, TLB | Page table size, EAT | 2^(VA bits - offset bits) entries; EAT by hit ratio |
| Virtual memory | Demand paging, COW | Page fault steps | Trap, validate, get frame, read, update PTE, restart |
| Replacement | Evict least useful page | FIFO vs LRU vs OPT | OPT min, LRU close, FIFO has Belady |
| Files | Inodes and directory entries | Hard vs soft link | Inode vs path |
| I/O | Hide latency, offload CPU | DMA, epoll | Bulk transfer w/o CPU; ready-list multiplexing |
| Isolation | VMs and containers | VM vs container | Own kernel vs shared kernel with namespaces/cgroups |

```diagram
{"type":"bars","title":"Numbers worth quoting (log scale)","unit":"ns","log":true,"items":[
 {"label":"L1 cache hit","value":1},{"label":"Uncontended mutex","value":20},{"label":"DRAM access","value":100},
 {"label":"Syscall round trip","value":200},{"label":"Minor page fault","value":1000},{"label":"Context switch (direct)","value":3000,"hl":true},
 {"label":"NVMe read","value":20000},{"label":"HDD seek","value":5000000}],
 "caption":"Orders of magnitude, not benchmarks: quoting the right power of ten is what convinces an interviewer."}
```

## Traps interviewers like

> [!PITFALL]
> - "A syscall is a context switch" (it is a mode switch).
> - "Threads have separate heaps" (shared heap).
> - "A binary semaphore is the same as a mutex" (no ownership).
> - "A cycle in the resource graph means deadlock" (only with single-instance resources).
> - "LRU suffers Belady's anomaly" (it does not).
> - "Containers are lightweight VMs" (no guest kernel).
> - "kill -9 kills zombies" (zombies are already dead; reap via parent).
> - "Free memory is low, so RAM is full" (check "available"; page cache is reclaimable).

> [!DEEP] Follow-ups that separate seniors
> - **"How is a mutex implemented on Linux?"** A **futex**: an atomic compare-and-swap on a user-space word in the uncontended case (no syscall), and `futex(FUTEX_WAIT/WAKE)` only when threads must sleep or be woken. [8]
> - **"What does the Linux scheduler do now?"** CFS picked the task with the lowest weighted virtual runtime from a red-black tree; since Linux 6.6 **EEVDF** picks the eligible task with the earliest virtual deadline, giving latency-sensitive tasks shorter slices without heuristics. [6]
> - **"Why do you need memory barriers if you have locks?"** You do not, while you use locks: lock acquire/release imply acquire/release ordering. Barriers matter for lock-free code because CPUs and compilers reorder independent loads and stores. [8b]
> - **"Why are huge pages faster?"** One TLB entry covers 2 MB instead of 4 KB, so TLB reach grows 512x and page walks are one level shorter. [12]
> - **"What is NUMA and why should an app care?"** Memory attached to another socket costs ~1.5-2x more; first-touch allocation and thread pinning keep data local. [11]
> - **"epoll vs io_uring?"** epoll says *ready*, you still do the syscall; io_uring submits and completes operations through shared rings, batching or even eliminating syscalls. [20]

### Interview angle

> [!INTERVIEW]
> In a rapid-fire round, answer in one or two sentences, then stop and let the interviewer pick a follow-up. Depth questions usually go to synchronization (code a producer-consumer), memory (page fault steps, TLB), or I/O (event loop). If you do not know something, connect it to a principle you do know: locality, isolation, or trading CPU for latency.

> [!REMEMBER]
> - One sentence of definition, one of mechanism, one example or number, then stop.
> - Most OS answers reduce to three principles: isolation (modes, address spaces), locality (caches, TLB, paging), hiding latency (scheduling, async I/O, DMA).
> - Know the traps: mode switch is not a context switch, binary semaphore is not a mutex, containers are not VMs.

### Check yourself
- In one sentence each: process vs thread, mutex vs semaphore. :: Threads share their process's address space but have private stacks and registers; a mutex is an owned lock for mutual exclusion while a semaphore is an ownerless counter for signalling or limiting N users.
- Name the four Coffman conditions and the practical prevention. :: Mutual exclusion, hold and wait, no preemption, circular wait; prevent with a global lock acquisition order.
- What happens on a page fault, in five steps? :: Trap to kernel; validate address (else SIGSEGV); get a free frame (evict if needed); read page from disk while process blocks; update PTE and restart the instruction.
- Why does epoll beat select at scale? :: Interest set kept in the kernel, only ready fds returned, no 1024 limit or per-call O(n) scan.
- VM vs container in one line? :: VM: full guest OS with own kernel on a hypervisor; container: isolated process group sharing the host kernel via namespaces and cgroups.

### Flashcards
- Mode switch vs context switch :: Mode switch: privilege change in same thread (syscall). Context switch: CPU moves to a different thread.
- Why threads are cheaper than processes :: Shared address space: no new page tables, cheaper switches, no IPC for sharing.
- SJF vs RR in one line :: SJF minimizes average waiting time; RR minimizes response time and prevents starvation.
- Most practical deadlock prevention :: Always acquire locks in one global order (breaks circular wait).
- TLB miss cost :: A page-table walk: one memory access per page-table level before the actual access.
- Copy-on-write fork :: Parent and child share read-only pages; a page is copied only when someone writes it.
- Belady's anomaly in one line :: FIFO can fault more with more frames; stack algorithms (LRU, OPT) cannot.
- Namespaces + cgroups :: The Linux kernel features behind containers: isolation of view plus limits on resource use.

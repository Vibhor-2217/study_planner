# Map of this track
<!-- mins: 4 | tags: networks, overview -->

> [!TLDR]
> A network moves bytes between processes on different machines through devices that neither trust nor fully understand each other. This track builds that picture bottom-up (links, IP, routing, DNS, TCP) and then climbs back to what you touch daily: HTTP, TLS, auth, web security and production plumbing.

> [!DEF] Computer network
> A set of computers and devices connected by links (copper, fibre, radio) that exchange data as small units called packets, following shared rules so any program on one machine can send bytes to a program on another.

> [!DEF] Network protocol
> An agreed set of rules for how two parties communicate: the format of the messages, their order, and what each side does on receiving one, including errors.
> *Example:* HTTP defines that a client sends "GET /path" and the server replies with a status code, headers and a body.

> [!DEF] Round-trip time (RTT)
> The time for a message to travel from one machine to another and for the reply to come back; it is set mostly by physical distance and is the basic unit of network latency.

> [!DEF] Latency vs bandwidth
> Latency is how long one piece of data takes to arrive (milliseconds); bandwidth is how much data per second a link can carry (megabits per second). A wide pipe (high bandwidth) can still have a long delay (high latency).

Every backend system is a set of programs talking over a network. When an interviewer asks "what happens when you type a URL" or "why is this API slow", they are checking whether you can see through the abstraction to the wires, packets, and protocols underneath.

This track builds that picture from the bottom up, then climbs back to the things you touch daily: HTTP, TLS, auth, and web security.

```diagram
{"type":"mindmap","center":"Computer networks","branches":[
 {"label":"Foundations","items":["OSI vs TCP/IP","Encapsulation","URL journey"]},
 {"label":"Local + global delivery","items":["MAC, ARP, VLAN","IP, CIDR, NAT","Routing, BGP","DNS"]},
 {"label":"Transport","items":["Ports, UDP","TCP reliability","Congestion control"],"hl":true},
 {"label":"Web","items":["HTTP/1.1","Caching","HTTP/2, HTTP/3"]},
 {"label":"Security","items":["TLS","Hashing","Auth, OAuth","CORS, CSRF, XSS"]},
 {"label":"Architecture + practice","items":["WebSockets, SSE","REST, gRPC","LBs, CDNs","Debug tools"]}],
 "caption":"Each branch is a block of lessons; transport is the hinge between 'packets' and 'web'."}
```

## The one-sentence model

> [!KEY]
> A network moves bytes from a process on one machine to a process on another machine, through many intermediate devices, none of which fully trust or understand each other. Each protocol solves exactly one slice of that problem.

## How the lessons are grouped

| Block | Lessons | Question it answers |
|---|---|---|
| Foundations | Layering, the URL journey | How do all the pieces fit together? |
| Local delivery | Physical and data link | How does a frame reach the next box on the same wire? |
| Global delivery | IP, routing, DNS | How does a packet find a machine anywhere on Earth? |
| Transport | UDP, TCP, congestion control | How do two processes get a reliable (or fast) byte pipe? |
| Web | HTTP/1.1, caching, HTTP/2, HTTP/3 | How do browsers and servers exchange documents and APIs? |
| Security | TLS, hashing, auth, web attacks | How do we keep it private, authentic, and safe? |
| Architecture | Real-time, API styles, load balancers, CDNs | How are production systems wired? |
| Practice | Troubleshooting tools, rapid-fire | Can I debug and answer under pressure? |

## How to read this track

Read the layering lesson and the URL lesson first. They are the skeleton; every later lesson hangs a detail on them.

> [!KEY] The three questions
> When you meet a protocol, always ask three questions: what problem does it solve, what does it assume from the layer below, and what does it promise to the layer above. If you can answer those, you understand the protocol.

## What interviewers actually test

> [!INTERVIEW]
> At SDE-1/SDE-2 level, networks questions cluster around a small set of topics, listed below. Depth on the URL journey alone can carry a whole interview round.

- The URL-to-page journey, with as much depth as you can give.
- TCP vs UDP, the handshake, TIME_WAIT, flow vs congestion control.
- HTTP methods, status codes, idempotency, caching headers.
- HTTPS and TLS: what the certificate proves, why the handshake looks the way it does.
- Auth: cookies vs JWT, OAuth 2.0, and common mistakes.
- Web security: CORS, CSRF, XSS, SQL injection.
- System-design glue: load balancers, CDNs, WebSockets, REST vs gRPC.

## A note on numbers

> [!DEF] Maximum transmission unit (MTU)
> The largest packet, in bytes, that one network link can carry in a single frame; on standard Ethernet it is 1500 bytes of payload.

Memorise a few numbers because they anchor reasoning: Ethernet MTU is 1500 bytes, an IPv4 address is 32 bits, IPv6 is 128 bits, a port is 16 bits, TCP and IP headers are each at least 20 bytes, and light in fibre travels roughly 200,000 km/s, about 5 ms per 1000 km one way.

```diagram
{"type":"bars","title":"Round-trip times worth knowing (log scale)","unit":"ms","log":true,"items":[
 {"label":"Same data centre","value":0.5},
 {"label":"Same city","value":2},
 {"label":"Across a continent","value":40},
 {"label":"US east ↔ Europe","value":80,"hl":true},
 {"label":"US ↔ Australia","value":180},
 {"label":"Geostationary satellite","value":600}],
 "caption":"Physics sets the floor: every extra round trip in a protocol costs one of these bars."}
```

> [!DEEP] Why round trips, not bandwidth, dominate web latency
> For a typical page fetch, bandwidth has been "enough" for a decade; what users feel is the number of round trips (DNS, TCP, TLS, request, redirects) multiplied by RTT. Doubling bandwidth barely helps a 100 KB page, while removing one RTT on an 80 ms path saves 80 ms outright. This is why TLS 1.3 (1-RTT), QUIC (combined transport + crypto handshake, 0-RTT resumption), connection reuse, and CDNs (shorter RTT) are the big latency wins. Mike Belshe's 2010 measurements at Google showed page load time improving almost linearly with lower RTT but flattening beyond ~5 Mbps of bandwidth.

> [!REMEMBER]
> - Every protocol: what problem, what it assumes below, what it promises above.
> - The URL journey and the layering model are the skeleton; hang everything else on them.
> - Latency is round trips × RTT; ~5 ms per 1000 km of fibre one way.

### Check yourself
- What three questions should you ask about any protocol? :: What problem it solves, what it assumes from the layer below, and what it promises to the layer above.
- Which two lessons form the skeleton of this track? :: The layering (OSI vs TCP/IP) lesson and the "what happens when you type a URL" lesson.
- Roughly how long does light take to cross 1000 km of fibre? :: About 5 ms one way (fibre carries light at roughly 200,000 km/s).

### Flashcards
- Ethernet MTU :: 1500 bytes of payload per frame.
- Size of an IPv4 vs IPv6 address :: IPv4 is 32 bits; IPv6 is 128 bits.
- Size of a TCP/UDP port number :: 16 bits, so 0 to 65535.
- Minimum TCP header and IPv4 header sizes :: 20 bytes each (without options).
- Speed of light in fibre, rule of thumb :: About 200,000 km/s, roughly 5 ms per 1000 km one way.

# Layering: OSI vs TCP/IP and encapsulation
<!-- mins: 9 | tags: networks, osi, tcp-ip, encapsulation -->

> [!TLDR]
> Networking is split into layers so each solves one problem (signals, next hop, any host, which process, what the bytes mean) and can change independently. OSI has 7 layers and gives us the vocabulary ("L4", "L7"); the internet actually runs the 4-layer TCP/IP model. On the way down each layer wraps the data in its own header (encapsulation); on the way up each layer strips it.

> [!DEF] OSI model
> A 7-layer reference model of networking (Physical, Data link, Network, Transport, Session, Presentation, Application) published by the ISO; the internet does not run it directly, but its layer numbers are the common vocabulary ("an L4 load balancer").

> [!DEF] TCP/IP model
> The 4-layer model the internet actually uses: Link (one hop, e.g. Ethernet), Internet (IP, any host), Transport (TCP/UDP, which process) and Application (HTTP, DNS and the like).

> [!DEF] Encapsulation
> The way each layer, as data goes down the stack, wraps what it got from the layer above in its own header (and sometimes a trailer), treating the inner data as an opaque payload; the receiver removes the headers in reverse order.
> *Example:* HTTP bytes inside a TCP segment inside an IP packet inside an Ethernet frame.

> [!DEF] Header
> Control information placed in front of a unit of data by a protocol layer, such as addresses, port numbers, lengths or checksums, telling the matching layer on the receiving side how to handle the payload behind it.

## The problem

Sending a web page across the planet involves voltage on copper, radio waves, light in fibre, addressing, routing, retransmission, encryption, and HTML. If one program had to handle all of that, every change to Wi-Fi would require rewriting browsers.

> [!KEY]
> Layering splits the job so each layer solves one problem and only talks to the layer directly above and below it. Wi-Fi can change without touching HTTP, and HTTP can change without touching Wi-Fi.

## Analogy: posting a letter

> [!ANALOGY] Posting a letter
> You write a letter (application data). You put it in an envelope with the recipient's name and flat number (transport: which process). The post office puts it in a bag labelled with the destination city (network: which machine). A truck carries the bag to the next sorting centre (link: the next hop). Each worker only reads their own label.

## The two models

| # | OSI layer | Job | Unit of data | Examples | Device |
|---|---|---|---|---|---|
| 7 | Application | Meaning of the data for the app | Message / data | HTTP, DNS, SMTP, SSH | L7 load balancer, API gateway |
| 6 | Presentation | Encoding, compression, encryption | Data | TLS (loosely), JPEG, UTF-8 | - |
| 5 | Session | Dialogue setup and teardown | Data | RPC sessions, NetBIOS | - |
| 4 | Transport | Process-to-process delivery | Segment (TCP) / datagram (UDP) | TCP, UDP, QUIC | L4 load balancer, firewall |
| 3 | Network | Host-to-host delivery across networks | Packet | IP, ICMP | Router |
| 2 | Data link | Delivery to the next device on the same link | Frame | Ethernet, Wi-Fi (802.11), ARP | Switch, bridge, NIC |
| 1 | Physical | Bits as signals | Bits | Cables, radio, fibre | Hub, repeater, cable |

The OSI model (7 layers) is a teaching reference. The internet actually runs on the TCP/IP model, which merges layers:

```text
OSI                      TCP/IP
7 Application  \
6 Presentation  >------  Application   (HTTP, TLS, DNS)
5 Session      /
4 Transport    -------   Transport     (TCP, UDP)
3 Network      -------   Internet      (IP, ICMP)
2 Data link    \
1 Physical     /------   Link          (Ethernet, Wi-Fi)
```

```diagram
{"type":"stack","title":"OSI layers (left) grouped into TCP/IP (brackets)","layers":[
 {"label":"7 Application","sub":"HTTP, DNS, SSH","tag":"L7"},
 {"label":"6 Presentation","sub":"TLS-ish, UTF-8","tag":"L6"},
 {"label":"5 Session","sub":"RPC sessions","tag":"L5"},
 {"label":"4 Transport","sub":"TCP, UDP, QUIC","tag":"L4","hl":true},
 {"label":"3 Network","sub":"IP, ICMP","tag":"L3"},
 {"label":"2 Data link","sub":"Ethernet, Wi-Fi","tag":"L2"},
 {"label":"1 Physical","sub":"copper, radio, fibre","tag":"L1"}],
 "side":[{"label":"Application","from":0,"to":2},{"label":"Transport","from":3,"to":3},{"label":"Internet","from":4,"to":4},{"label":"Link","from":5,"to":6}],
 "caption":"Transport is the first layer that exists only in the end hosts; routers stop at L3."}
```

Many textbooks use a 5-layer hybrid that keeps Physical separate from Link. If an interviewer says "layer 4" or "layer 7", they are using OSI numbering.

## Encapsulation

Going down the stack on the sender, each layer wraps the data from above with its own header (and the link layer also adds a trailer). Going up on the receiver, each layer strips its header and hands the payload upward.

```diagram
{"type":"stack","title":"Encapsulation on the way down","layers":[
 {"label":"HTTP request bytes","sub":"data","tag":"L7","hl":true}],
 "steps":[
  {"layers":[{"label":"HTTP request bytes","sub":"data","tag":"L7","hl":true}],"note":"The application hands raw bytes to the socket. It knows nothing about packets."},
  {"layers":[{"label":"TCP header","sub":"ports, seq, ack (20 B)","tag":"L4","hl":true},{"label":"HTTP request bytes","sub":"data"}],"note":"TCP prepends ports and sequence numbers. The result is a segment."},
  {"layers":[{"label":"IP header","sub":"src/dst IP, TTL (20 B)","tag":"L3","hl":true},{"label":"TCP header","sub":"ports, seq, ack"},{"label":"HTTP request bytes","sub":"data"}],"note":"IP prepends source and destination addresses. The result is a packet."},
  {"layers":[{"label":"Ethernet header","sub":"dst/src MAC (14 B)","tag":"L2","hl":true},{"label":"IP header","sub":"src/dst IP, TTL"},{"label":"TCP header","sub":"ports, seq, ack"},{"label":"HTTP request bytes","sub":"data"},{"label":"FCS trailer","sub":"CRC-32 (4 B)","tag":"L2","hl":true}],"note":"Ethernet wraps it with MACs and a checksum trailer. The result is a frame, sent as bits."}]}
```

```text
Application:                 [ HTTP request bytes ]
Transport:          [TCP hdr][ HTTP request bytes ]                  = segment
Network:     [IP hdr][TCP hdr][ HTTP request bytes ]                 = packet
Link: [Eth hdr][IP hdr][TCP hdr][ HTTP request bytes ][FCS]          = frame
Physical:    0101110010100... (signal on the wire)
```

Each header answers one question:

- Ethernet header: which device on this local link (destination MAC), and what is inside (EtherType, e.g. IPv4).
- IP header: which machine anywhere (destination IP), how many hops left (TTL), what is inside (protocol number: 6 = TCP, 17 = UDP).
- TCP header: which process (port), where this data fits in the byte stream (sequence number).

## Which device reads what

- Hub (L1): repeats bits out of every port. No addressing, everyone hears everything. Obsolete.
- Switch (L2): reads destination MAC and forwards the frame only out of the right port.
- Router (L3): reads destination IP, picks the next hop, and builds a brand-new frame for the next link.
- L4 load balancer / firewall: reads IP and port.
- L7 load balancer / proxy: reads the HTTP request itself (path, headers, cookies).

> [!KEY] Hop by hop vs end to end
> At every router hop, the L2 frame (MAC addresses) is replaced, but the L3 packet (IP addresses) stays the same end to end, except where NAT rewrites it.

## Worked example: a 1000-byte HTTP body

The application hands 1000 bytes to TCP. TCP adds a 20-byte header (1020). IP adds 20 bytes (1040). Ethernet adds a 14-byte header and 4-byte FCS (1058 bytes on the wire, plus preamble). The 1040-byte IP packet fits within the 1500-byte MTU, so it goes in one frame.

> [!DEF] Maximum segment size (MSS)
> The largest amount of application data TCP will put in one segment, chosen so the whole IP packet fits in the link's MTU; on Ethernet it is 1500 - 20 (IP header) - 20 (TCP header) = 1460 bytes.

If the body were 3000 bytes, TCP would split it into segments of at most MSS = 1500 - 20 - 20 = 1460 bytes, so 1460 + 1460 + 80.

```diagram
{"type":"array","title":"3000-byte body split at MSS = 1460","rows":[{"label":"segments (bytes)","cells":[1460,1460,80],"hl":[2],"indices":false}],
 "caption":"Each segment gets its own 40 bytes of TCP + IP header, so small trailing segments are relatively expensive."}
```

## Pitfalls

> [!PITFALL] Layers are a model, not a law
> TLS sits between TCP and HTTP and does not fit cleanly in OSI. QUIC implements transport inside UDP in user space.

> [!PITFALL] Device labels blur
> "Switches are L2, routers are L3" is the classic rule, but L3 switches exist that route in hardware.

> [!PITFALL] Encapsulation is not encryption
> Headers are just prepended bytes, readable by anyone on the path unless TLS or similar protects the payload.

> [!DEF] Middlebox
> Any device on a network path that inspects or modifies traffic instead of just forwarding it, such as a firewall, NAT router, load balancer or proxy.

> [!DEEP] The end-to-end principle and protocol ossification
> Saltzer, Reed and Clark (1984) argued that functions like reliability belong in the end hosts, because only the endpoints can check them completely; the network should stay simple ("dumb core, smart edges"). That is why routers never retransmit and TCP lives only in hosts.
>
> In practice, middleboxes (NATs, firewalls, load balancers, "TCP optimisers") started reading and even rewriting L4 headers. Any new TCP option or a brand-new transport protocol (SCTP) then got dropped by some box on the path. This is called ossification. QUIC's answer is to run over UDP and encrypt almost all of its transport header, so middleboxes cannot depend on it and the protocol can keep evolving.
>
> MTU nuance: if a link on the path has a smaller MTU, IPv4 routers may fragment (unless DF is set), IPv6 routers never fragment. Path MTU Discovery relies on ICMP "packet too big" messages; firewalls that drop ICMP cause "black hole" connections that hang on large packets. Many routers clamp the TCP MSS in the SYN (e.g. 1452 on PPPoE) to avoid this.

### Interview angle

> [!INTERVIEW]
> Expect "explain the OSI model" or "what layer does X work at". Name the layer, its unit, a protocol, and a device. A strong follow-up is to mention that the internet runs on TCP/IP and that OSI numbering survives mainly in phrases like "L4 vs L7 load balancer".

> [!REMEMBER]
> - OSI 7 layers for vocabulary; TCP/IP 4 layers (Link, Internet, Transport, Application) in reality.
> - Down the stack each layer adds a header: segment → packet → frame.
> - MACs change at every hop; IPs stay end to end (unless NAT).

### Check yourself
- Name the OSI layers from 1 to 7. :: Physical, Data link, Network, Transport, Session, Presentation, Application.
- What is the unit of data at layers 2, 3, and 4? :: Frame (L2), packet (L3), segment for TCP or datagram for UDP (L4).
- What changes and what stays the same as a packet crosses a router? :: The L2 frame and MAC addresses are rebuilt per hop; the IP addresses stay the same (unless NAT rewrites them).
- How do the 7 OSI layers map to the 4 TCP/IP layers? :: OSI 5-7 become Application, 4 is Transport, 3 is Internet, 1-2 become Link.
- What is the TCP MSS on a standard Ethernet link? :: 1460 bytes: 1500 MTU minus 20 bytes IP and 20 bytes TCP header.

### Flashcards
- Hub vs switch vs router :: Hub repeats bits to all ports (L1); switch forwards frames by MAC (L2); router forwards packets by IP between networks (L3).
- Encapsulation :: Each layer wraps the payload from above with its own header on the way down; the receiver strips them on the way up.
- IP protocol numbers for TCP and UDP :: 6 for TCP, 17 for UDP.
- Why layering exists :: So each layer solves one problem and can change independently of the others.
- TCP/IP model layers :: Link, Internet, Transport, Application.
- Where TLS sits in practice :: Between TCP and the application protocol (HTTP); it does not fit cleanly in OSI.

# What happens when you type a URL and press Enter
<!-- mins: 12 | tags: networks, dns, tcp, tls, http, browser -->

> [!TLDR]
> Typing a URL triggers: parse + HSTS, cache check, DNS (name → IP), ARP/routing to the gateway, TCP handshake, TLS handshake, the HTTP request, CDN/load balancer/app/database on the server side, then parse-style-layout-paint in the browser. A cold HTTPS visit costs several round trips before the first byte; most web performance work is about removing them.

> [!DEF] Uniform Resource Locator (URL)
> A text address for a resource on the web, made of a scheme (https), a host name, an optional port, a path, an optional query string and an optional fragment.
> *Example:* https://shop.example.com:443/cart?id=7#top.

> [!DEF] Domain Name System (DNS)
> The internet's distributed directory that translates human-readable host names (shop.example.com) into IP addresses, using a hierarchy of servers and caching answers for a set time.

> [!DEF] Handshake
> The opening exchange of messages in which two parties agree on the parameters of a connection (sequence numbers, encryption keys, protocol version) before any application data is sent; each one usually costs at least one round trip.

> [!DEF] Time to first byte (TTFB)
> The time from when the client starts a request until the first byte of the response arrives; it includes DNS, connection setup, the request's travel time and server processing.

## Why this question matters

> [!INTERVIEW]
> This is the most common networks interview question because it touches every layer. There is no single right answer; the depth you choose shows your understanding. Below is the full journey for `https://shop.example.com/cart?id=7`.

```diagram
{"type":"flow","title":"The journey at a glance","gap":[176,96],"nodes":[
 {"id":"b","label":"Browser","sub":"parse, HSTS, cache","kind":"actor","col":0,"row":0},
 {"id":"d","label":"DNS","sub":"name → IP","col":1,"row":0},
 {"id":"t","label":"TCP + TLS","sub":"2 RTT (1 with QUIC)","col":2,"row":0,"hl":true},
 {"id":"e","label":"CDN / LB","sub":"edge, TLS end","col":2,"row":1},
 {"id":"a","label":"App server","sub":"auth, logic","col":1,"row":1},
 {"id":"db","label":"DB / cache","kind":"store","col":0,"row":1},
 {"id":"r","label":"Render","sub":"DOM, CSSOM, paint","col":0,"row":2}],
 "edges":[{"from":"b","to":"d"},{"from":"d","to":"t"},{"from":"t","to":"e","label":"HTTP request"},{"from":"e","to":"a","label":"on miss"},{"from":"a","to":"db"},{"from":"a","to":"r","label":"response","style":"dashed"}],
 "caption":"Everything before the CDN box is round trips the user waits through before any byte of HTML arrives."}
```

## Step 0: Parse the input

The browser decides whether you typed a URL or a search term. If a URL, it parses it:

```text
https://shop.example.com:443/cart?id=7#top
scheme  host             port path query fragment
```

The port defaults to 443 for https and 80 for http. The fragment (`#top`) is never sent to the server; it is used only by the browser.

> [!DEF] HTTP Strict Transport Security (HSTS)
> A security policy, sent by a site in the Strict-Transport-Security response header or built into browsers' preload lists, that tells the browser to use only HTTPS for that domain for a set period, so it never makes an insecure http:// request to it.

> [!KEY] HSTS
> If the domain is on the HSTS list (preloaded, or remembered from an earlier `Strict-Transport-Security` header), the browser upgrades `http://` to `https://` internally, avoiding an insecure first request.

## Step 1: Check caches before the network

A service worker registered for the site may answer the request directly. Otherwise, if the HTTP cache has a fresh copy of the resource, the browser uses it and makes no network request at all.

## Step 2: DNS resolution (name to IP)

The browser needs an IP address for `shop.example.com`. It checks, in order:

1. The browser's own DNS cache.
2. The operating system cache, and the hosts file.
3. The configured recursive resolver (from your router, ISP, or 8.8.8.8 / 1.1.1.1).

If the resolver has no cached answer, it walks the hierarchy: a root server says "ask the .com servers", a .com TLD server says "ask example.com's nameservers", and the authoritative nameserver returns the A (IPv4) or AAAA (IPv6) record. Each answer is cached for its TTL.

DNS queries usually travel over UDP port 53, one round trip per hop of the walk.

```diagram
{"type":"sequence","title":"Cold visit, end to end","actors":["Browser","DNS resolver","CDN edge","Origin"],"gap":120,"reveal":true,"messages":[
 {"from":"Browser","to":"DNS resolver","label":"A? shop.example.com","why":"Browser and OS caches missed, so the stub asks the recursive resolver (UDP 53)."},
 {"from":"DNS resolver","to":"Browser","label":"IP of nearest edge","why":"The resolver walked root → .com → authoritative (or had it cached). A CDN's DNS often returns an edge close to you."},
 {"from":"Browser","to":"CDN edge","label":"SYN / SYN-ACK / ACK","why":"TCP handshake: 1 RTT before any data."},
 {"from":"Browser","to":"CDN edge","label":"TLS 1.3 hello + Finished","why":"Key exchange and certificate check: 1 more RTT. SNI picks the cert, ALPN picks h2."},
 {"from":"Browser","to":"CDN edge","label":"GET /cart?id=7","hl":true,"why":"The first byte of the actual request leaves after about 2 RTT plus DNS."},
 {"from":"CDN edge","to":"Origin","label":"forward (cache miss)","why":"Personalised pages are not cacheable, so the edge forwards over a warm, pooled connection."},
 {"from":"Origin","to":"CDN edge","label":"200 + HTML","why":"App checks the cookie, reads cache/DB, renders HTML."},
 {"from":"CDN edge","to":"Browser","label":"200 + HTML (streamed)","why":"The browser starts parsing as soon as the first bytes arrive."}]}
```

## Step 3: Get the first packet out of your machine

> [!DEF] Default gateway
> The router that a machine sends every packet to when the destination IP is not on its own local network; typically your home router or the subnet's router in a data centre.

Your machine compares the destination IP with its own subnet. A public IP is not local, so the packet must go to the default gateway (your router). To build an Ethernet or Wi-Fi frame, the OS needs the gateway's MAC address; it uses ARP to look it up (usually already cached).

At your home router, NAT rewrites your private source IP (e.g. 192.168.1.10) to the public IP and remembers the mapping. Then routers across ISPs forward the packet hop by hop using longest-prefix-match routing tables, with BGP deciding the paths between networks.

## Step 4: TCP three-way handshake (1 RTT)

The browser opens a TCP connection to port 443:

```text
Client                          Server
  | --- SYN (seq=x) ------------> |
  | <-- SYN-ACK (seq=y,ack=x+1) - |
  | --- ACK (ack=y+1) ----------> |   connection established
```

This costs one round trip before any data flows. Browsers reuse connections (keep-alive) to avoid paying it again.

## Step 5: TLS 1.3 handshake (1 RTT)

> [!DEF] Server Name Indication (SNI)
> A field in the TLS ClientHello that carries the host name the client wants to reach, so a server hosting many domains on one IP address can present the matching certificate.

Over the new TCP connection the client sends ClientHello: supported cipher suites, a fresh Diffie-Hellman key share, SNI (the hostname, so the server picks the right certificate), and ALPN (e.g. `h2` for HTTP/2).

The server replies with ServerHello plus its key share, then its certificate, a signature proving it holds the certificate's private key, and Finished. Both sides derive the same symmetric keys. The browser verifies the certificate chain to a trusted root CA and checks the hostname matches.

> [!KEY]
> With HTTP/3 over QUIC, steps 4 and 5 merge into a single round trip over UDP.

## Step 6: Send the HTTP request

```text
GET /cart?id=7 HTTP/2
:authority: shop.example.com
user-agent: Mozilla/5.0 ...
accept: text/html
cookie: session=abc123
accept-encoding: gzip, br
```

The request is encrypted by TLS, split into TCP segments, wrapped in IP packets and frames.

## Step 7: The server side

The packet usually hits a CDN edge or a load balancer first. A CDN may serve cached content immediately. Otherwise, an L7 load balancer terminates TLS (or passes it through), chooses a healthy backend, and forwards the request.

A reverse proxy or API gateway may handle auth, rate limits, and routing. The application server parses the request, validates the session cookie, queries caches and databases, renders HTML or JSON, and returns a response:

```text
HTTP/2 200
content-type: text/html; charset=utf-8
content-encoding: br
cache-control: private, max-age=0
set-cookie: ...
```

## Step 8: The browser renders

1. Parse HTML into the DOM tree. Parsing is incremental: the browser starts as bytes arrive.
2. Discover subresources (CSS, JS, images, fonts) and fetch them, often on the same HTTP/2 connection. Each may need its own DNS + TCP + TLS if on a different origin.
3. Parse CSS into the CSSOM. CSS is render-blocking; synchronous scripts block parsing.
4. Run JavaScript, which may modify the DOM and make API calls.
5. Combine DOM + CSSOM into the render tree, compute layout (positions and sizes), paint pixels, and composite layers on the GPU.

## Worked latency budget

Assume RTT = 50 ms, nothing cached, server takes 30 ms:

| Step | Cost |
|---|---|
| DNS (resolver already caches .com) | ~1 RTT to resolver + authoritative lookup, say 60 ms |
| TCP handshake | 50 ms |
| TLS 1.3 handshake | 50 ms |
| HTTP request and first byte | 50 ms + 30 ms server |
| Total time to first byte | ~240 ms |

```diagram
{"type":"timeline","width":440,"title":"Cold HTTPS visit, RTT = 50 ms","lanes":["Network","Server"],"unit":"ms","max":240,"tick":40,"spans":[
 {"lane":"Network","start":0,"end":60,"label":"DNS","kind":"comm"},
 {"lane":"Network","start":60,"end":110,"label":"TCP","kind":"comm"},
 {"lane":"Network","start":110,"end":160,"label":"TLS","kind":"comm"},
 {"lane":"Network","start":160,"end":185,"label":"req","kind":"comm"},
 {"lane":"Server","start":185,"end":215,"label":"app 30","kind":"work","hl":true},
 {"lane":"Network","start":215,"end":240,"label":"resp","kind":"comm"}],
 "markers":[{"at":240,"label":"TTFB"}],
 "caption":"The server's 30 ms is a small slice; the round trips before it dominate."}
```

On a repeat visit with cached DNS and a reused connection, time to first byte can drop to 80 ms. That is why connection reuse, CDNs (smaller RTT), and HTTP/3 (fewer handshakes) matter so much.

## Pitfalls

> [!PITFALL] "DNS uses TCP"
> It uses UDP by default, falling back to TCP for large (truncated) responses and zone transfers.

> [!PITFALL] Skipping details
> Forgetting that the fragment is not sent, or that HTTPS needs a separate handshake after TCP (with TLS 1.2 it was 2 RTTs).

> [!PITFALL] "Download, then render"
> The browser does not download the page then render it. Parsing and fetching are pipelined.

> [!DEEP] Tricks real browsers use to shave round trips
> - **Happy Eyeballs (RFC 8305)**: resolve A and AAAA in parallel and race IPv6 and IPv4 connections, so a broken IPv6 path costs ~250 ms, not a timeout.
> - **HTTPS/SVCB DNS records (RFC 9460)**: the DNS answer can advertise `alpn=h3` and ECH keys, so the browser can start with QUIC on the first visit instead of learning it from an `Alt-Svc` header.
> - **Resource hints**: `<link rel="preconnect">` does DNS+TCP+TLS early; `dns-prefetch` does DNS only; `103 Early Hints` lets a CDN tell the browser what to preload while the origin is still thinking.
> - **TLS 1.3 / QUIC 0-RTT resumption**: a returning client can send the request in its very first flight (replayable, so only for idempotent requests).
> - **Speculative parsing**: a preload scanner keeps discovering subresources even while a synchronous script blocks the main parser.
> - **Connection coalescing**: HTTP/2 can reuse one connection for different hostnames if they resolve to the same IP and the certificate covers both.

### Interview angle

> [!INTERVIEW]
> Structure your answer: name each stage in one sentence first, then ask "which part should I go deeper on?". Common follow-ups: how DNS caching works, why the TLS handshake is needed, what a load balancer does, what makes the page render faster, and what changes with HTTP/2 and HTTP/3.

> [!REMEMBER]
> - Parse/HSTS → cache → DNS → ARP/route → TCP → TLS → HTTP → CDN/LB/app/DB → DOM/CSSOM → layout → paint.
> - Cold HTTPS over TCP + TLS 1.3 is 2 RTT before the request, plus DNS.
> - The fragment never leaves the browser; SNI and ALPN ride in the ClientHello.

### Check yourself
- List the main stages from Enter to pixels. :: URL parse and HSTS, cache check, DNS, ARP/route to gateway, TCP handshake, TLS handshake, HTTP request, server processing (CDN/LB/app/DB), response, parse DOM/CSSOM, run JS, layout, paint, composite.
- Which part of a URL is never sent to the server? :: The fragment (everything after `#`).
- Where does the OS look before asking the recursive resolver? :: Browser DNS cache, then OS cache and the hosts file.
- How many round trips before the first HTTP byte is sent on a fresh HTTPS connection with TLS 1.3 over TCP? :: Two: one for the TCP handshake, one for TLS 1.3 (plus DNS if not cached).
- What does SNI tell the server? :: The hostname the client wants, so the server can present the right certificate when it hosts many domains on one IP.

### Flashcards
- HSTS :: A header (`Strict-Transport-Security`) telling browsers to always use HTTPS for a domain; preload lists bake it into browsers.
- Why the browser needs ARP for a remote site :: To find the MAC address of the default gateway, since remote IPs are reached via the router.
- ALPN :: TLS extension where client and server agree on the application protocol (e.g. h2, http/1.1) during the handshake.
- Critical rendering path :: HTML to DOM, CSS to CSSOM, render tree, layout, paint, composite.
- Why CSS is render-blocking :: The browser cannot paint correctly until it knows styles, so it waits for the CSSOM.
- Cost of DNS + TCP + TLS 1.3 on a cold HTTPS visit :: Roughly 1 RTT each for TCP and TLS, plus DNS lookup time, before the request even leaves.

# Physical and data link: MAC, Ethernet, switches, ARP, VLANs
<!-- mins: 9 | tags: networks, ethernet, mac, arp, vlan -->

> [!TLDR]
> IP says which machine on Earth; the data link layer moves a frame one hop to the next network card using 48-bit MAC addresses. Switches learn which MAC lives on which port, ARP translates a next-hop IP into a MAC, and VLANs carve one physical switch into separate broadcast domains.

> [!DEF] MAC address
> A 48-bit hardware address assigned to each network interface (Ethernet card, Wi-Fi chip), written as six hex bytes like 3c:22:fb:9a:10:4e; it identifies the device only on its local network and is not used for routing between networks.

> [!DEF] Network switch
> A layer-2 device with many ports that connects devices on one local network and forwards each incoming frame only out of the port where the destination MAC address lives, learning those locations from the traffic it sees.

> [!DEF] Address Resolution Protocol (ARP)
> The IPv4 protocol that finds the MAC address belonging to an IP address on the local network: a host broadcasts "who has this IP?" and the owner replies with its MAC.

> [!DEF] Virtual LAN (VLAN)
> A logical network carved out of shared switch hardware: switch ports (or tagged frames) are assigned a VLAN number, and devices in different VLANs cannot exchange frames directly, as if on separate switches.

## The problem

IP addresses tell you which machine on the internet. But a packet physically travels one link at a time: laptop to Wi-Fi access point, switch to router. On each link, you need a way to say "this frame is for that specific network card". That is the data link layer's job.

> [!ANALOGY]
> The IP address is the city and street on the parcel; the MAC address is "the courier at the next depot". The parcel label never changes, but the hand-off name changes at every depot.

## Physical layer in one paragraph

Layer 1 turns bits into signals: voltages on copper (Ethernet over twisted pair), light pulses in fibre, or radio waves (Wi-Fi, cellular). It defines connectors, speeds, and encoding, but knows nothing about addresses. A hub is a pure layer-1 device: it repeats every incoming signal on every port.

## MAC addresses

Every network interface has a 48-bit MAC address, written as six hex bytes: `3c:22:fb:9a:10:4e`. The first 24 bits (the OUI) identify the manufacturer; the last 24 are assigned by the vendor.

> [!DEF] Broadcast domain
> The set of devices that all receive a frame sent to the broadcast address ff:ff:ff:ff:ff:ff; it spans everything connected through switches in one VLAN and ends at a router.

> [!KEY] Flat, local addresses
> MAC addresses are flat, not hierarchical. Knowing a MAC tells you nothing about where the device is, which is why they cannot be used for global routing. They only matter within one local network (one broadcast domain).

The broadcast MAC `ff:ff:ff:ff:ff:ff` means "every device on this link". Modern OSes randomise MAC addresses on Wi-Fi for privacy.

## The Ethernet frame

> [!DEF] Ethernet frame
> The unit of data sent over an Ethernet (or, with a different header, Wi-Fi) link: a header with destination and source MAC addresses and a type field, a payload of 46 to 1500 bytes, and a CRC checksum trailer (the FCS) used to detect corruption.

```text
| Preamble 8B | Dst MAC 6B | Src MAC 6B | EtherType 2B | Payload 46-1500B | FCS 4B |
```

The 8-byte preamble (7 bytes of alternating bits plus a 1-byte start-of-frame delimiter) only synchronises the receiver's clock; it is not counted in the frame size.

- EtherType says what is inside: `0x0800` IPv4, `0x86DD` IPv6, `0x0806` ARP.
- The payload maximum of 1500 bytes is the MTU.
- FCS is a CRC-32 checksum. A frame with a bad FCS is silently dropped; Ethernet does not retransmit. Recovery is TCP's job.

## How a switch works

A switch has a MAC address table mapping MAC to port. It learns by watching source addresses:

1. A frame arrives on port 3 from MAC A. The switch records "A is on port 3".
2. It looks up the destination MAC B. If known, it forwards only out of B's port.
3. If unknown (or broadcast), it floods the frame out of every port except the incoming one.
4. Entries age out (typically after about 5 minutes) so moved devices are relearned.

```diagram
{"type":"matrix","title":"Switch MAC table learning","cols":["MAC","Port"],"rows":["entry 1","entry 2"],"values":[[null,null],[null,null]],
 "steps":[
  {"values":[[null,null],[null,null]],"hl":[],"note":"Empty table. A sends a frame to B; B is unknown, so the switch floods it."},
  {"values":[["A",3],[null,null]],"hl":[[0,0],[0,1]],"note":"From the source address the switch learns: A lives on port 3."},
  {"values":[["A",3],["B",7]],"hl":[[1,0],[1,1]],"note":"B replies from port 7. The switch learns B and forwards only to port 3."},
  {"values":[["A",3],["B",7]],"hl":[[0,1]],"note":"From now on A ↔ B frames go only out of the right port: no flooding."}]}
```

> [!KEY] Collision vs broadcast domain
> Each switch port is its own collision domain, and modern full-duplex links have no collisions at all. But all ports of a switch are in the same broadcast domain: a broadcast reaches everyone.

## ARP: from IP to MAC

Your laptop knows it wants to reach 192.168.1.1 (the gateway), but Ethernet needs a MAC. ARP (Address Resolution Protocol) bridges the two.

```diagram
{"type":"sequence","title":"ARP for the default gateway","actors":["Laptop","Switch","Router"],"gap":170,"reveal":true,"messages":[
 {"from":"Laptop","to":"Switch","label":"Who has 192.168.1.1? (to ff:ff:..)","why":"Broadcast frame: every device in the VLAN will see it."},
 {"from":"Switch","to":"Router","label":"flood to all ports","why":"Broadcasts are flooded. The switch also learns the laptop's MAC and port."},
 {"from":"Router","to":"Laptop","label":"192.168.1.1 is at 3c:22:..","hl":true,"why":"Only the owner of the IP answers, unicast back to the asker."},
 {"from":"Laptop","to":"Laptop","label":"cache IP → MAC","why":"The ARP cache entry lives a few minutes, so most packets skip this step."}]}
```

```text
Laptop 192.168.1.10 broadcasts:
  "Who has 192.168.1.1? Tell 192.168.1.10"   (dst MAC ff:ff:ff:ff:ff:ff)
Router replies, unicast:
  "192.168.1.1 is at 3c:22:fb:9a:10:4e"
Laptop caches the mapping (ARP cache) for a few minutes.
```

> [!KEY] The gateway rule
> For a destination outside your subnet, you never ARP for the destination itself. You ARP for the default gateway and send the frame to the gateway's MAC, with the final destination's IP in the IP header.

A gratuitous ARP is an unsolicited announcement ("192.168.1.50 is at my MAC"), used after IP changes and for failover of a virtual IP between two machines.

> [!PITFALL] ARP trusts everyone
> ARP has no authentication. In ARP spoofing, an attacker on the LAN claims to be the gateway, so victims send their traffic through the attacker. TLS protects the content even then; switch features like Dynamic ARP Inspection mitigate it. IPv6 replaces ARP with NDP (Neighbor Discovery Protocol) using ICMPv6.

## VLANs

A VLAN splits one physical switch into several logical ones. Ports in VLAN 10 (say, engineering) and VLAN 20 (guests) cannot exchange frames directly; each VLAN is a separate broadcast domain.

- 802.1Q adds a 4-byte tag to the frame containing a 12-bit VLAN ID (1 to 4094 usable).
- An access port belongs to one VLAN and sends untagged frames to the end device.
- A trunk port carries many VLANs between switches, with tagged frames.
- Traffic between VLANs must go through a router or L3 switch, where firewall rules can apply.

Why bother: smaller broadcast domains, isolation for security, and grouping by function rather than by physical location.

## Worked example: two machines on the same switch

Host A (10.0.0.5) pings host B (10.0.0.9) on the same /24 for the first time.

1. A sees 10.0.0.9 is in its subnet, so it ARPs for B directly. The switch floods the broadcast.
2. The switch learns A's port. B replies unicast; the switch learns B's port and forwards the reply to A.
3. A sends the ICMP echo in a frame addressed to B's MAC; the switch forwards it only to B's port.

## Pitfalls

> [!PITFALL] MACs are per link
> MAC addresses do not cross routers. After each L3 hop, source and destination MACs are those of the current link's endpoints.

> [!PITFALL] Switches do not read IPs
> A switch does not "know" IPs (unless it is an L3 switch). It only reads MAC addresses.

> [!PITFALL] MTU mismatch
> MTU mismatches cause hard-to-debug hangs: small requests work, large responses stall.

> [!DEF] Spanning Tree Protocol (STP)
> A protocol that switches run among themselves to detect loops in the cabling and disable redundant links, so the active network forms a tree and frames cannot circulate forever.

> [!DEEP] Loops, spanning tree, and why data centres went L3
> Ethernet frames have no TTL. If two switches are cabled in a loop, one broadcast circulates forever and multiplies: a broadcast storm that melts the network in seconds. The Spanning Tree Protocol (IEEE 802.1D, Radia Perlman, 1985; Rapid STP 802.1w) elects a root bridge and blocks redundant ports so the active topology is a tree. The cost: blocked links carry no traffic and reconvergence can take seconds.
>
> Modern data centres therefore use L3 leaf-spine (Clos) fabrics: every leaf connects to every spine, routing (often BGP) runs to the top-of-rack, and ECMP spreads flows across all equal-cost paths. When tenants still need L2 adjacency (VM migration keeping its IP), overlays like VXLAN tunnel Ethernet frames inside UDP (port 4789) with a 24-bit VNI, about 16 million segments versus 4094 VLANs. Cloud VPCs (AWS, GCP) do something similar in software and answer ARP from the hypervisor, so there is no real broadcast at all.

### Interview angle

> [!INTERVIEW]
> "How does ARP work?" and "what is the difference between a hub, switch, and router?" are standard. A good follow-up to anticipate: "if I ping a server in another country, whose MAC address is in my frame?" Answer: the default gateway's.

> [!REMEMBER]
> - MAC = 48-bit flat address, meaningful only on one link; it is rewritten at every router hop.
> - Switches learn source MAC → port and flood unknown destinations.
> - Off-subnet traffic goes to the gateway's MAC (found via ARP); a VLAN is one broadcast domain.

### Check yourself
- How does a switch build its MAC address table? :: By recording the source MAC of each incoming frame against the port it arrived on.
- What does a switch do with a frame for an unknown destination MAC? :: Floods it out of all ports except the incoming one.
- When you send to an IP outside your subnet, whose MAC goes in the destination field? :: The default gateway's MAC, found via ARP.
- What does a VLAN create, and how do VLANs talk to each other? :: A separate broadcast domain on shared hardware; inter-VLAN traffic must go through a router or L3 switch.

### Flashcards
- MAC address size and structure :: 48 bits; first 24 bits are the vendor OUI, last 24 are vendor-assigned.
- ARP :: Resolves an IPv4 address to a MAC address on the local link using a broadcast request and unicast reply.
- Gratuitous ARP :: Unsolicited ARP announcement of one's own IP-to-MAC mapping, used after IP changes and for virtual-IP failover.
- ARP spoofing :: Attacker sends fake ARP replies to impersonate another host (often the gateway) and intercept LAN traffic.
- 802.1Q tag :: 4-byte tag in an Ethernet frame carrying a 12-bit VLAN ID; used on trunk ports.
- Collision domain vs broadcast domain :: Each switch port is its own collision domain; all ports in a VLAN share one broadcast domain; routers separate broadcast domains.
- EtherType values to know :: 0x0800 IPv4, 0x86DD IPv6, 0x0806 ARP.
- What replaces ARP in IPv6 :: NDP (Neighbor Discovery Protocol), built on ICMPv6.

# IP addressing: IPv4, subnetting, CIDR, NAT, DHCP, IPv6
<!-- mins: 12 | tags: networks, ip, subnetting, cidr, nat, dhcp, ipv6 -->

> [!TLDR]
> IP addresses are hierarchical (network part + host part), so routers only track networks, not hosts. CIDR (`/n`) sets where the split falls; subnet maths is just "which block of size \( 2^{32-n} \) does this address fall in". NAT lets many private hosts share one public IPv4, DHCP hands out addresses automatically, and IPv6's 128 bits make NAT unnecessary.

> [!DEF] IP address
> A numeric address identifying a network interface on an IP network, used to deliver packets across networks: 32 bits in IPv4 (192.168.10.77) or 128 bits in IPv6. Its leading bits name the network and the remaining bits name the host within it.

> [!DEF] Subnet and subnet mask
> A subnet is a block of consecutive IP addresses sharing the same network prefix, whose hosts can reach each other directly without a router. The subnet mask marks which bits are the prefix: 255.255.255.0 means the first 24 bits.

> [!DEF] Classless Inter-Domain Routing (CIDR)
> The addressing scheme, written "address/n", that lets the network prefix be any length n rather than a fixed class; a /n block contains \( 2^{32-n} \) IPv4 addresses.
> *Example:* 203.0.113.0/22 is a block of 1,024 addresses.

> [!DEF] Network address translation (NAT)
> Rewriting IP addresses (and usually port numbers) in packets as they pass through a router, most commonly so many devices with private addresses can share one public IPv4 address; the router keeps a table to map replies back.

## The problem

MAC addresses are flat, so a router would need an entry for every device on Earth. IP addresses are hierarchical: the first part says which network, the rest says which host inside it. Routers only need to know about networks, not individual hosts, just as the postal system routes by country and city before street.

> [!ANALOGY]
> An IP address is like a phone number with an area code: exchanges route on the area code (network prefix) and only the local exchange cares about the last digits (host part).

## IPv4 addresses

An IPv4 address is 32 bits, written as four decimal octets: `192.168.10.77`. That gives about 4.3 billion addresses, which ran out in the 2010s; NAT and IPv6 are the two responses.

Every address has a network part and a host part. The split is given by a prefix length (`/24`) or an equivalent subnet mask (`255.255.255.0`): the first 24 bits are network, the last 8 are host.

## Classes (historical)

Before 1993, the first bits fixed the split:

| Class | First octet | Default mask | Use |
|---|---|---|---|
| A | 1-126 | /8 | Huge networks |
| B | 128-191 | /16 | Medium |
| C | 192-223 | /24 | Small |
| D | 224-239 | - | Multicast |
| E | 240-255 | - | Reserved |

127.0.0.0/8 is loopback. Classes wasted space: an organisation needing 300 hosts got a class B with 65,534. CIDR replaced them.

## CIDR

Classless Inter-Domain Routing allows any prefix length. `203.0.113.0/22` is a block of \( 2^{32-22} = 1024 \) addresses. CIDR also enables route aggregation: an ISP can advertise one /16 instead of 256 separate /24s, keeping internet routing tables manageable.

Formulas for a /n block:

$$
\text{total} = 2^{32-n}, \qquad \text{usable hosts} = 2^{32-n} - 2
$$

Here \( n \) is the prefix length (network bits) and \( 32-n \) is the number of host bits. We subtract 2 because the first address is the network address and the last is the broadcast address. (Exceptions: /31 for point-to-point links uses both; /32 is a single host.)

## Worked example: subnet math

Given `192.168.10.77/26`, find the network, broadcast, and usable range.

1. /26 means 26 network bits, so 6 host bits. Mask: `255.255.255.192` (the last octet is 11000000 = 192).
2. Block size in the last octet = 256 - 192 = 64. Blocks start at 0, 64, 128, 192.
3. 77 falls in the block starting at 64.
4. Network: `192.168.10.64`. Broadcast: `192.168.10.127`. Usable: `.65` to `.126`, which is 62 hosts.

```diagram
{"type":"array","title":"Last octet of 192.168.10.77/26, bit by bit","rows":[
 {"label":"77","cells":[0,1,0,0,1,1,0,1],"marks":["128","64","32","16","8","4","2","1"],"indices":false},
 {"label":"mask 192","cells":[1,1,0,0,0,0,0,0],"indices":false}],
 "steps":[
  {"rows":[{"label":"77","cells":[0,1,0,0,1,1,0,1],"marks":["128","64","32","16","8","4","2","1"],"indices":false},{"label":"mask 192","cells":[1,1,0,0,0,0,0,0],"hl":[0,1],"indices":false}],"note":"/26 = 24 bits in the first three octets + 2 bits here. Only the first 2 bits of this octet are network bits."},
  {"rows":[{"label":"77","cells":[0,1,0,0,1,1,0,1],"marks":["128","64","32","16","8","4","2","1"],"hl":[0,1],"dim":[2,3,4,5,6,7],"indices":false},{"label":"mask 192","cells":[1,1,0,0,0,0,0,0],"hl":[0,1],"indices":false}],"note":"AND with the mask keeps the network bits 01 → 64."},
  {"rows":[{"label":"network","cells":[0,1,0,0,0,0,0,0],"marks":["128","64","32","16","8","4","2","1"],"ok":[0,1],"indices":false},{"label":"broadcast","cells":[0,1,1,1,1,1,1,1],"hl":[2,3,4,5,6,7],"indices":false}],"note":"Host bits all 0 → network .64; host bits all 1 → broadcast .127. Usable .65 to .126 = 62 hosts."}]}
```

> [!KEY] The block-size method
> Block size in the interesting octet = 256 − mask value. Find the multiple of the block size at or below your number: that is the network; network + block − 1 is the broadcast.

Second example: are `172.16.5.10/20` and `172.16.18.3/20` in the same subnet? A /20 has 12 host bits, so the third octet moves in blocks of 16 (0-15, 16-31, ...). 5 is in 0-15, 18 is in 16-31. Different subnets, so traffic between them must go through a router.

Third example: split `10.0.0.0/24` into 4 equal subnets. Borrow 2 bits, giving /26s: `10.0.0.0/26`, `10.0.0.64/26`, `10.0.0.128/26`, `10.0.0.192/26`, each with 62 usable hosts.

Cloud note: AWS reserves 5 addresses in every subnet, so a /24 gives 251 usable IPs there.

## Private ranges and special addresses

> [!DEF] Private IP address
> An IPv4 address from the ranges reserved by RFC 1918 (10/8, 172.16/12, 192.168/16) for internal networks; anyone may reuse them, and routers on the public internet do not route them, so such hosts reach the internet through NAT.

RFC 1918 private ranges are not routed on the public internet and can be reused by every organisation:

- `10.0.0.0/8`
- `172.16.0.0/12` (172.16.0.0 to 172.31.255.255)
- `192.168.0.0/16`

Others to know: `127.0.0.0/8` loopback, `169.254.0.0/16` link-local (self-assigned when DHCP fails), `100.64.0.0/10` carrier-grade NAT, and `0.0.0.0` meaning "this host / any address" (a server listening on 0.0.0.0 accepts connections on all interfaces).

## NAT and PAT

NAT lets many private hosts share one public IP. The common form, PAT (port address translation, or NAT overload), rewrites the source IP and source port of outgoing packets and keeps a translation table:

```text
Inside                    Router rewrites to          Destination
192.168.1.10:51000  --->  203.0.113.5:40001  --->  93.184.216.34:443
192.168.1.11:51000  --->  203.0.113.5:40002  --->  93.184.216.34:443
Replies to 203.0.113.5:40002 are mapped back to 192.168.1.11:51000
```

```diagram
{"type":"matrix","title":"PAT translation table on the home router","cols":["Inside","Public","Remote"],"rows":["laptop","phone","(inbound)"],
 "values":[["192.168.1.10:51000","203.0.113.5:40001","93.184.216.34:443"],["192.168.1.11:51000","203.0.113.5:40002","93.184.216.34:443"],["?","203.0.113.5:5555","1.2.3.4:999"]],
 "hl":[[1,1]],"caption":"Same inside port, different public ports. The last row has no entry, so an unsolicited inbound packet is dropped."}
```

Consequences:

- Outbound connections work; unsolicited inbound connections fail because there is no table entry. This is why home machines cannot easily host servers and why peer-to-peer apps need NAT traversal (STUN, TURN).
- Port forwarding adds a static entry to allow inbound traffic to one internal host.

> [!PITFALL] NAT is not a firewall
> NAT gives some accidental protection, but it is not a firewall. It was designed to save addresses, not to enforce policy.

## DHCP

> [!DEF] Dynamic Host Configuration Protocol (DHCP)
> The protocol a device uses when it joins a network to obtain an IP address and settings (subnet mask, default gateway, DNS servers) automatically from a server, as a lease that must be renewed.

How does a laptop get an IP when it joins Wi-Fi? DHCP, over UDP (server port 67, client port 68), in four steps called DORA:

```diagram
{"type":"sequence","title":"DHCP: DORA","actors":["Laptop","DHCP server"],"gap":240,"reveal":true,"messages":[
 {"from":"Laptop","to":"DHCP server","label":"DISCOVER (src 0.0.0.0, broadcast)","why":"The client has no IP yet, so it broadcasts."},
 {"from":"DHCP server","to":"Laptop","label":"OFFER 192.168.1.10, gw, DNS, lease","why":"A server proposes an address plus mask, gateway, DNS servers and lease time."},
 {"from":"Laptop","to":"DHCP server","label":"REQUEST 192.168.1.10 (broadcast)","why":"Broadcast so any other servers that offered know they were not chosen."},
 {"from":"DHCP server","to":"Laptop","label":"ACK","hl":true,"why":"Lease confirmed. The client renews at about half the lease time (T1)."}]}
```

1. Discover: client broadcasts "any DHCP servers?" (it has no IP yet, so source is 0.0.0.0).
2. Offer: server offers an IP, mask, gateway, DNS servers, and lease time.
3. Request: client broadcasts that it accepts this offer (so other servers know).
4. Acknowledge: server confirms. The client uses the address until the lease expires, renewing at about half the lease.

## IPv6 basics

> [!DEF] IPv6
> Version 6 of the Internet Protocol, the successor to IPv4, with 128-bit addresses (about \( 3.4 \times 10^{38} \)), enough to give every device a globally unique address, plus a simplified header and no broadcast.

- 128-bit addresses, written as eight groups of four hex digits: `2001:0db8:0000:0000:0000:ff00:0042:8329`.
- Leading zeros in a group can be dropped, and one run of all-zero groups can be replaced by a double colon: `2001:db8::ff00:42:8329`. The double colon may appear only once.
- Loopback is `::1`. Link-local addresses start with `fe80`. A typical LAN subnet is a /64.
- No broadcast; multicast is used instead. ARP is replaced by NDP.
- Hosts can self-configure with SLAAC (stateless address autoconfiguration) from router advertisements, or use DHCPv6.
- The address space is so large that NAT is unnecessary; every device can have a global address, with firewalls providing the protection.
- Routers do not fragment IPv6 packets; only the source does, after path MTU discovery.

## Pitfalls

> [!PITFALL] Off-by-two
> Forgetting to subtract 2 for network and broadcast when counting usable hosts.

> [!PITFALL] "Private means secure"
> Thinking private IPs are "secure". They are simply not routable from outside.

> [!PITFALL] Mask vs block size
> Confusing the mask and the wildcard or block size. `/26` is `255.255.255.192`, not `.64`.

> [!DEEP] NAT behaviour, CGNAT, and IPv6 address privacy
> - **NAT mapping types (RFC 4787)**: endpoint-independent mapping ("cone" NAT) reuses the same public port for an inside socket no matter the destination, so STUN can discover it and peers can hole-punch. Address-and-port-dependent mapping ("symmetric" NAT) allocates a new public port per destination, which breaks hole punching and forces a TURN relay.
> - **CGNAT**: ISPs place many customers behind one public IPv4 using `100.64.0.0/10`. Each public IP has about 64K ports, so heavy users can hit port exhaustion, and logs must record IP + port + timestamp to identify a subscriber.
> - **Hairpinning**: an inside host connecting to the router's public IP to reach another inside host only works if the NAT supports loopback.
> - **IPv6 privacy**: SLAAC once embedded the MAC (EUI-64) in the address, a tracking vector. Modern OSes use temporary random interface IDs (RFC 8981) for outgoing connections and stable-but-opaque ones (RFC 7217) otherwise.
> - **Exhaustion timeline**: IANA allocated its last /8 blocks to the regional registries in February 2011; most RIRs now run waiting lists, and IPv4 addresses trade on a market (tens of US dollars per address).

### Interview angle

> [!INTERVIEW]
> You may be asked to compute a subnet live, explain why NAT breaks inbound connections, or design VPC subnets (e.g. a /16 VPC split into public and private /24s per availability zone). Practise the block-size method until it takes seconds.

> [!REMEMBER]
> - /n gives \( 2^{32-n} \) addresses, minus 2 usable; block size = 256 − mask octet.
> - RFC 1918: 10/8, 172.16/12, 192.168/16; NAT maps inside IP:port to public IP:port.
> - DHCP = DORA over UDP 67/68; IPv6 = 128 bits, no broadcast, NDP instead of ARP.

### Check yourself
- What are the network, broadcast, and usable range for 10.1.1.200/27? :: /27 means block size 32; 200 falls in 192-223, so network 10.1.1.192, broadcast 10.1.1.223, usable .193 to .222 (30 hosts).
- How many usable hosts are in a /20? :: 2^12 - 2 = 4094.
- What are the three RFC 1918 private ranges? :: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.
- Why does PAT block unsolicited inbound connections? :: The router only knows where to send replies that match an existing translation entry created by an outbound packet.
- Name the four DHCP steps. :: Discover, Offer, Request, Acknowledge (DORA).

### Flashcards
- Usable hosts in a /n IPv4 subnet :: 2^(32-n) - 2 (network and broadcast addresses excluded).
- Mask for /26 :: 255.255.255.192, block size 64.
- CIDR :: Classless addressing with any prefix length; enables efficient allocation and route aggregation.
- PAT / NAT overload :: Many private hosts share one public IP by rewriting source IP and port and tracking mappings in a table.
- 169.254.0.0/16 :: IPv4 link-local range; a host self-assigns from it when DHCP fails.
- IPv6 address size and loopback :: 128 bits; loopback is `::1`.
- IPv6 zero compression rule :: A single run of all-zero groups can be replaced by a double colon, only once per address.
- DHCP ports :: UDP 67 for the server, UDP 68 for the client.

# Routing: tables, longest prefix match, BGP, OSPF, TTL, ICMP
<!-- mins: 10 | tags: networks, routing, bgp, ospf, icmp -->

> [!TLDR]
> Each router makes a purely local choice, "which neighbour gets this packet next", by finding the most specific (longest) matching prefix in its routing table. Inside one network OSPF computes shortest paths; between the ~75,000 networks of the internet BGP picks paths by policy. TTL stops loops, and ICMP reports errors (and powers ping and traceroute).

> [!DEF] Router
> A layer-3 device that connects separate networks and forwards each IP packet toward its destination by choosing, from its routing table, the neighbouring router (next hop) to hand it to.

> [!DEF] Routing table
> The list a router or host consults for every packet: each entry maps a destination prefix (such as 10.20.0.0/16) to a next hop and outgoing interface, plus a default route for everything else.

> [!DEF] Longest prefix match
> The rule for choosing among routing-table entries: of all prefixes that contain the destination address, the most specific one (the longest prefix) wins.
> *Example:* for 10.20.30.45, 10.20.30.0/24 beats 10.20.0.0/16, which beats 0.0.0.0/0.

> [!DEF] Autonomous system (AS)
> A network or group of networks run by one organisation (an ISP, cloud provider or large company) with a single routing policy toward the rest of the internet, identified by a globally unique AS number.

## The problem

A packet leaves your home router with a destination IP somewhere in the world. No single device knows the full path. Routing is how each router independently decides "which neighbour should get this packet next", so that the sum of local decisions forms a working global path.

## Analogy

> [!ANALOGY] Road signs
> Road signs at junctions. Each sign does not show the whole route to Mumbai; it only says "Mumbai: take this exit". Following each sign in turn gets you there. Routers are junctions, and the routing table is the set of signs.

## The routing table

Every host and router has one. Each entry says: for destinations in this prefix, send to this next hop via this interface.

```text
Destination        Next hop        Interface  Metric
0.0.0.0/0          203.0.113.1     eth0       100     (default route)
10.0.0.0/8         10.255.0.1      eth1       10
10.20.0.0/16       10.255.0.2      eth1       10
10.20.30.0/24      direct          eth2       0
```

Forwarding a packet:

1. Find all entries whose prefix contains the destination IP.
2. Choose the most specific one: the longest prefix.
3. Decrement TTL, rebuild the L2 frame for the outgoing link (ARP for the next hop's MAC), and send.

## Worked example: longest prefix match

Destination `10.20.30.45` with the table above:

- Matches `0.0.0.0/0` (everything matches), `10.0.0.0/8`, `10.20.0.0/16`, and `10.20.30.0/24`.
- The longest is /24, so it is delivered directly on eth2.

Destination `10.20.99.1` matches /0, /8, and /16, so it goes to 10.255.0.2. Destination `8.8.8.8` matches only the default route, so it goes to the ISP.

```diagram
{"type":"tree","title":"Longest prefix match as a walk down a prefix tree","root":{"id":"d","label":"0.0.0.0/0","sub":"→ ISP","children":[
 {"id":"a","label":"10.0.0.0/8","sub":"→ 10.255.0.1","edge":"10.","children":[
  {"id":"b","label":"10.20.0.0/16","sub":"→ 10.255.0.2","edge":"20.","children":[
   {"id":"c","label":"10.20.30.0/24","sub":"direct eth2","edge":"30."}]}]},
 {"id":"g","label":"8.8.8.8?","sub":"no entry","edge":"8.","dim":true}]},
 "steps":[
  {"hl":["d"],"note":"Look up 10.20.30.45. The default route matches everything: candidate /0."},
  {"hl":["d","a"],"note":"10.0.0.0/8 also contains it: a longer match, /8."},
  {"hl":["d","a","b"],"note":"10.20.0.0/16 matches too: /16."},
  {"hl":["d","a","b","c"],"ok":["c"],"note":"10.20.30.0/24 is the deepest match, so it wins: deliver directly on eth2."},
  {"hl":["d"],"ok":["d"],"note":"8.8.8.8 matches nothing below the root, so the default route sends it to the ISP."}]}
```

> [!KEY]
> Longest prefix match lets operators express "send everything in 10/8 that way, except this specific /16, which goes over here". Real routers implement it with tries (or TCAM hardware) so a lookup takes a few memory accesses even with ~1 million routes.

## Static vs dynamic routing

- Static routes are typed in by an administrator. Simple and predictable, but they do not react to failures. Fine for a home router's default route.
- Dynamic routing protocols let routers exchange reachability information and recompute paths when links fail.

## Interior vs exterior protocols

The internet is a network of about 75,000+ autonomous systems (AS), each a network under one administration (an ISP, a cloud provider, a large company), identified by an AS number.

> [!DEF] Open Shortest Path First (OSPF)
> A routing protocol used inside one autonomous system in which every router shares the state of its own links with all others, so each builds the same map of the network and computes shortest paths with Dijkstra's algorithm.

OSPF (Open Shortest Path First) is an interior gateway protocol used inside one AS. It is link-state: every router floods the state of its links, so all routers share the same map of the network, and each runs Dijkstra's shortest-path algorithm on it. It converges fast and uses link costs (often based on bandwidth). RIP is an older distance-vector alternative that uses hop count and converges slowly.

> [!DEF] Border Gateway Protocol (BGP)
> The routing protocol that connects autonomous systems into the internet: neighbouring networks tell each other which address prefixes they can reach and through which chain of ASes, and each network picks routes according to its own business policy.

BGP (Border Gateway Protocol) is the exterior protocol that glues ASes together, running over TCP port 179. It is a path-vector protocol: each route advertisement carries the list of ASes it passes through, which prevents loops. BGP chooses paths by policy (business relationships, cost, preferences), not just by shortest distance.

```diagram
{"type":"graph","title":"BGP: a prefix propagates with its AS path","nodes":[
 {"id":"O","label":"AS 64500","x":0,"y":1},{"id":"T1","label":"AS 3356","x":1.6,"y":0},{"id":"T2","label":"AS 174","x":1.6,"y":2},{"id":"E","label":"Your ISP","x":3.2,"y":1}],
 "edges":[{"from":"O","to":"T1","directed":true},{"from":"O","to":"T2","directed":true},{"from":"T1","to":"E","directed":true},{"from":"T2","to":"E","directed":true}],
 "steps":[
  {"hl":["O"],"notes":{"O":"originates 198.51.100.0/24"},"note":"The origin AS announces its prefix to both upstream providers."},
  {"hl":["T1","T2"],"hlEdges":[["O","T1"],["O","T2"]],"notes":{"T1":"path 64500","T2":"path 64500"},"note":"Each transit AS prepends itself before passing the route on."},
  {"hl":["E"],"hlEdges":[["T1","E"]],"notes":{"E":"picks 3356 64500"},"note":"Your ISP hears two paths and chooses by policy (local preference first, then shorter AS path, and so on)."}]}
```

> [!PITFALL] BGP runs on trust
> BGP is the internet's trust-based backbone. Misconfigurations or hijacks (an AS wrongly announcing prefixes it does not own) can divert or black-hole traffic for large parts of the internet; the 2021 Facebook outage started when its BGP routes were withdrawn, making its DNS servers unreachable. RPKI is the mechanism for cryptographically validating route origins.

## TTL: preventing infinite loops

Every IPv4 packet carries an 8-bit TTL (IPv6 calls it hop limit). The sender sets it (commonly 64 or 128), each router decrements it by one, and a router that decrements it to zero drops the packet and sends an ICMP Time Exceeded message back to the source. Without TTL, a routing loop would make packets circle forever.

## ICMP

> [!DEF] Internet Control Message Protocol (ICMP)
> A helper protocol of the IP layer that routers and hosts use to report errors and diagnostics about packet delivery, such as "destination unreachable", "time exceeded" or echo request/reply (used by ping).

ICMP is the network layer's error and diagnostics protocol, carried inside IP (protocol number 1). Key messages:

| Type | Meaning | Used by |
|---|---|---|
| 8 / 0 | Echo request / echo reply | ping |
| 11 | Time exceeded (TTL hit 0) | traceroute |
| 3 | Destination unreachable (with codes like port unreachable, fragmentation needed) | error reporting, path MTU discovery |

Traceroute sends probes with TTL = 1, 2, 3, and so on. Each router where the TTL expires reveals itself with a Time Exceeded message, mapping the path hop by hop.

```diagram
{"type":"sequence","title":"How traceroute maps the path","actors":["Host","Router 1","Router 2","Server"],"gap":120,"reveal":true,"messages":[
 {"from":"Host","to":"Router 1","label":"probe TTL=1","why":"Router 1 decrements TTL to 0 and must drop the packet."},
 {"from":"Router 1","to":"Host","label":"ICMP Time Exceeded","why":"The error's source address reveals hop 1, and the timing gives its RTT."},
 {"from":"Host","to":"Router 2","label":"probe TTL=2","why":"Router 1 forwards (TTL 1), Router 2 decrements to 0."},
 {"from":"Router 2","to":"Host","label":"ICMP Time Exceeded","why":"Hop 2 revealed."},
 {"from":"Host","to":"Server","label":"probe TTL=3","why":"This one survives all the way to the destination."},
 {"from":"Server","to":"Host","label":"Port Unreachable / Echo Reply","hl":true,"why":"UDP probes to an unused high port (Unix) or ICMP echo (Windows tracert) get a final reply: done."}]}
```

> [!KEY] Path MTU discovery needs ICMP
> A sender sets the Don't Fragment bit; a router whose next link has a smaller MTU drops the packet and replies "fragmentation needed" with the right size. Blocking all ICMP at a firewall breaks this, causing the classic "small requests work, large ones hang" bug.

## Pitfalls

> [!PITFALL] Metric before prefix length
> Thinking the router with the "best metric" wins first. Longest prefix match comes first; metrics (and administrative distance between protocols) only break ties between routes of equal prefix length.

> [!PITFALL] "One connection, one path"
> Thinking packets of one connection always take the same path. Usually they do (routers hash flows to paths for ECMP load balancing), but IP guarantees nothing; TCP handles any reordering.

> [!PITFALL] ICMP is not optional
> Treating ICMP as optional. Blocking it entirely breaks path MTU discovery and debugging.

> [!DEEP] BGP hijacks, route leaks, and how they are fought
> - **More-specific wins**: in 2008 Pakistan Telecom announced 208.65.153.0/24 to block YouTube domestically; the announcement leaked upstream, and because a /24 is more specific than YouTube's /22, most of the internet sent YouTube traffic to Pakistan for about two hours. Longest prefix match is exactly what makes hijacks so effective.
> - **Route leaks**: in 2019 a small ISP leaked routes learned from one provider to another (Verizon accepted them), pulling Cloudflare and AWS traffic through a tiny network. Not malicious, still an outage.
> - **Crypto theft**: in 2018 attackers hijacked Amazon Route 53 address space to answer DNS for myetherwallet.com and steal cryptocurrency, showing BGP + DNS attacks chain together.
> - **Defences**: RPKI Route Origin Validation (ROAs signed by the address holder; routers drop "invalid" origins; a majority of routes are now covered), max-prefix limits and IRR filters on sessions, and the emerging ASPA standard to validate the path, not just the origin. BGPsec signs whole paths but is barely deployed.
> - **Anycast**: the same prefix is deliberately announced from many sites (DNS roots, 1.1.1.1, CDNs); BGP delivers each user to the "nearest" site in routing terms, which gives load spreading and DDoS absorption for free.

### Interview angle

> [!INTERVIEW]
> Typical questions: "how does a router decide where to send a packet?" (longest prefix match), "difference between OSPF and BGP?" (interior link-state vs exterior path-vector, policy-driven), "how does traceroute work?" (TTL plus ICMP Time Exceeded). Mentioning that BGP misconfiguration causes real outages shows practical awareness.

> [!REMEMBER]
> - Longest matching prefix wins; metrics only break ties.
> - OSPF = link-state + Dijkstra inside an AS; BGP = path-vector, policy-driven, between ASes, TCP 179.
> - TTL decrements per hop; at 0 the router drops and sends ICMP Time Exceeded (traceroute's trick).

### Check yourself
- Destination 10.20.30.45 matches 10.0.0.0/8, 10.20.0.0/16, and 0.0.0.0/0. Which wins? :: 10.20.0.0/16, the longest (most specific) matching prefix.
- What happens when a router decrements TTL to 0? :: It drops the packet and sends an ICMP Time Exceeded (type 11) message to the source.
- How does traceroute discover each hop? :: It sends probes with increasing TTL; each router where TTL expires replies with ICMP Time Exceeded, revealing its address.
- What is the key difference between OSPF and BGP? :: OSPF is a link-state protocol inside one AS choosing shortest paths with Dijkstra; BGP is a path-vector protocol between ASes choosing paths by policy.

### Flashcards
- Longest prefix match :: Routers pick the routing entry with the most specific (longest) prefix that contains the destination IP.
- Default route :: 0.0.0.0/0, matches every destination; used when nothing more specific matches.
- Autonomous system (AS) :: A network under one administrative control with its own routing policy, identified by an AS number.
- BGP transport and port :: Runs over TCP port 179.
- OSPF algorithm :: Link-state flooding plus Dijkstra shortest path on the shared topology map.
- ICMP types for ping :: Echo request is type 8, echo reply is type 0.
- Why blocking all ICMP is harmful :: It breaks path MTU discovery (fragmentation-needed messages), causing large packets to silently vanish.
- RPKI :: Cryptographic system to validate that an AS is authorised to originate a BGP prefix, mitigating hijacks.

# DNS deep dive
<!-- mins: 11 | tags: networks, dns, caching, load-balancing -->

> [!TLDR]
> DNS is a distributed, hierarchical, heavily cached database that maps names to records (A, AAAA, CNAME, MX...). Your stub asks a recursive resolver for the final answer; the resolver walks root → TLD → authoritative using referrals, then caches every answer for its TTL. TTLs make DNS fast and resilient but also make changes and failover slow.

> [!DEF] Recursive resolver
> The DNS server (run by your ISP, company, or a public service like 8.8.8.8 or 1.1.1.1) that takes a client's question and does all the work of finding the final answer, querying root, TLD and authoritative servers as needed and caching what it learns.

> [!DEF] Authoritative nameserver
> A DNS server that holds the official records for a zone (a domain and its subdomains) and answers questions about it from its own data, not from a cache.
> *Example:* Route 53 or Cloudflare serving the records for example.com.

> [!DEF] DNS record
> One entry in DNS: a name, a type (A, AAAA, CNAME, MX, ...), a value and a TTL.
> *Example:* "example.com A 93.184.216.34 TTL 300" says example.com's IPv4 address is 93.184.216.34, cacheable for 300 seconds.

> [!DEF] DNS time to live (TTL)
> The number of seconds a DNS answer may be cached by resolvers, operating systems and browsers before they must ask again; it trades lookup speed against how quickly changes take effect.

## The problem

Humans remember `github.com`; networks route `140.82.112.3`. We need a lookup service that is global, fast, always available, and updatable by millions of independent owners. A single central table would be a bottleneck and a single point of failure. DNS is a distributed, hierarchical, heavily cached database.

## Analogy

> [!ANALOGY] A library of directories
> A library with a hierarchy of directories. The front desk (root) does not know where your book is, but knows which floor handles "com". The "com" floor knows which room handles "example.com". That room (authoritative server) has the actual shelf location. Once you have asked, you write it down (cache) so you do not walk again for a while.

## The hierarchy

```text
                      . (root)
           /           |            \
        com           org            in
       /    \           |              \
  example   google   wikipedia         co
    |                                    \
   www                                  flipkart
```

```diagram
{"type":"tree","title":"The DNS namespace is a tree; zones are delegated subtrees","root":{"id":"root","label":". (root)","children":[
 {"id":"com","label":"com","sub":"TLD","children":[{"id":"ex","label":"example","children":[{"id":"www","label":"www","hl":true}]},{"id":"goog","label":"google"}]},
 {"id":"org","label":"org","sub":"TLD","children":[{"id":"wiki","label":"wikipedia"}]},
 {"id":"in","label":"in","sub":"TLD","children":[{"id":"co","label":"co","children":[{"id":"fk","label":"flipkart"}]}]}]},
 "caption":"A name is read right to left as a path from the root: www.example.com. = root → com → example → www."}
```

> [!DEF] Anycast
> A routing technique in which the same IP address (prefix) is announced from many locations at once, so the internet's routing delivers each user's packets to the nearest site in routing terms.

> [!DEF] Top-level domain (TLD)
> The last label of a domain name, directly below the DNS root, such as .com, .org or .in; TLD nameservers know which authoritative nameservers handle each domain registered under it.

- Root servers: 13 named identities (a.root-servers.net to m.root-servers.net), each run as hundreds of anycast instances worldwide. They know the TLD nameservers.
- TLD servers: handle `.com`, `.org`, `.in`, and so on. They know each domain's authoritative nameservers.
- Authoritative nameservers: hold the actual records for a zone (e.g. Route 53 or Cloudflare for `example.com`).

## Recursive vs iterative resolution

Your machine runs a stub resolver that sends one recursive query to a recursive resolver (ISP, or public ones like 8.8.8.8 and 1.1.1.1): "give me the final answer".

The recursive resolver then does the legwork with iterative queries, each server replying with a referral rather than the answer:

```text
Stub -> Resolver: www.example.com A?           (recursive)
Resolver -> Root: www.example.com A?           -> "ask .com: a.gtld-servers.net"
Resolver -> .com TLD: www.example.com A?       -> "ask ns1.example.com"
Resolver -> ns1.example.com: www.example.com A? -> "93.184.216.34, TTL 300"
Resolver -> Stub: 93.184.216.34
```

```diagram
{"type":"sequence","title":"Resolving www.example.com from a cold cache","actors":["Stub","Recursive","Root / TLD","Authoritative"],"gap":120,"reveal":true,"messages":[
 {"from":"Stub","to":"Recursive","label":"A? (recursive)","why":"Your OS asks for the final answer and waits. It does no walking itself."},
 {"from":"Recursive","to":"Root / TLD","label":"ask root","why":"Iterative query to a root server (address from the built-in root hints)."},
 {"from":"Root / TLD","to":"Recursive","label":"referral: .com NS","why":"Root does not know the answer, only who runs .com. Cached for 2 days."},
 {"from":"Recursive","to":"Root / TLD","label":"ask .com TLD","why":"Second iterative query, now to a .com server."},
 {"from":"Root / TLD","to":"Recursive","label":"referral: ns1.example.com","why":"The TLD returns the zone's NS records (plus glue IPs)."},
 {"from":"Recursive","to":"Authoritative","label":"A? www.example.com","why":"Finally ask the server that owns the zone."},
 {"from":"Authoritative","to":"Recursive","label":"93.184.216.34 TTL 300","hl":true,"why":"The authoritative answer. The resolver caches it for 300 s."},
 {"from":"Recursive","to":"Stub","label":"93.184.216.34","why":"The stub and browser cache it too. The next user of this resolver gets it instantly."}]}
```

> [!KEY]
> In practice, the resolver has root and popular TLD answers cached, so most lookups need zero or one external query.

## Record types

| Type | Maps | Example |
|---|---|---|
| A | Name to IPv4 | `example.com A 93.184.216.34` |
| AAAA | Name to IPv6 | `example.com AAAA 2606:2800:220:1::248` |
| CNAME | Name to another name (alias) | `www.example.com CNAME example.com` |
| MX | Domain to mail servers, with priority (lower is preferred) | `example.com MX 10 mail1.example.com` |
| NS | Zone to its authoritative nameservers | `example.com NS ns1.provider.net` |
| TXT | Arbitrary text: SPF, DKIM, domain ownership verification | `"v=spf1 include:_spf.google.com ~all"` |
| SOA | Zone metadata: primary server, serial, timers | one per zone |
| PTR | IP to name (reverse DNS) | used in mail server checks |
| SRV / CAA | Service location / which CAs may issue certs | |

> [!PITFALL] CNAME at the apex
> A name with a CNAME cannot have any other record, so you cannot put a CNAME at the zone apex (`example.com`), which needs SOA and NS. DNS providers work around this with ALIAS/ANAME or "CNAME flattening", which resolve the target internally and return A records.

## TTL and caching

Every record has a TTL in seconds. Resolvers, OSes, and browsers cache answers for that long. Even "does not exist" (NXDOMAIN) answers are cached, for a duration set by the SOA record (negative caching).

```diagram
{"type":"stack","title":"Where a DNS answer can come from (checked top first)","layers":[
 {"label":"Browser DNS cache","sub":"seconds to a minute"},
 {"label":"OS cache + hosts file","sub":"respects TTL"},
 {"label":"Recursive resolver cache","sub":"shared by many users","hl":true},
 {"label":"Root → TLD → authoritative","sub":"only on a full miss"}],
 "caption":"The shared resolver cache is why one user's lookup makes everyone else's fast."}
```

> [!KEY] The TTL trade-off
> Long TTL means fewer lookups and resilience if authoritative servers have issues; short TTL means faster changes. A standard migration trick: lower the TTL (say from 86400 to 60) a day before changing an IP, make the change, then raise it again.

Caching means changes are not instant. Some resolvers and clients also ignore TTLs and cache longer, so always plan for a tail of stale traffic.

## Transport

DNS uses UDP port 53 for normal queries: one small request, one small response, no handshake. It uses TCP port 53 when responses exceed the UDP size limit (the server sets a truncation flag and the client retries over TCP) and for zone transfers between servers.

> [!DEF] DNS Security Extensions (DNSSEC)
> An extension to DNS in which each zone cryptographically signs its records, with a chain of trust from the root down, so resolvers can verify an answer is authentic and unmodified; it does not encrypt queries.

Plain DNS is unencrypted and unauthenticated. DNSSEC adds signatures (authenticity, not privacy). DNS over HTTPS (DoH) and DNS over TLS (DoT, port 853) add privacy from on-path observers.

## DNS-based load balancing

- Round-robin: return several A records; clients spread across them. Crude: no health awareness, and caching skews distribution.
- GeoDNS / latency-based routing: return different IPs based on the resolver's location, sending users to the nearest region.
- Weighted and failover records with health checks (e.g. Route 53), removing unhealthy endpoints from answers.

Limitation: DNS steers at the granularity of TTL and resolver, not request. A user behind a resolver far from them may be routed to the wrong region (EDNS Client Subnet helps). For fast failover inside a region, use a load balancer.

## Pitfalls

> [!PITFALL] Roots do not resolve your name
> Saying the root servers resolve your domain. They only refer you to the TLD.

> [!PITFALL] Negative caching
> Forgetting negative caching: creating a record right after someone queried for it may still return NXDOMAIN for a while.

> [!PITFALL] Instant failover via DNS
> Expecting instant failover from a DNS change while clients cache for the full TTL or longer.

> [!DEEP] Poisoning, DNSSEC, encrypted DNS, and abuse
> - **Cache poisoning**: a resolver accepts the first response whose 16-bit query ID matches. Dan Kaminsky (2008) showed an attacker could race forged answers for random subdomains (`a1.bank.com`, `a2.bank.com`...) carrying a malicious NS record, retrying until an ID matched. Fixes: randomise the UDP source port (≈16 extra bits), 0x20 case randomisation of the query name, and ultimately DNSSEC.
> - **DNSSEC**: each zone signs its records (RRSIG) with a key (DNSKEY) whose hash (DS) is published in the parent zone, forming a chain of trust up to the root key. It gives authenticity and integrity, not privacy, and enlarges responses. Adoption is patchy, partly because a signing mistake makes the whole domain fail validation.
> - **DoT / DoH / DoQ**: DNS over TLS (853), over HTTPS (443, looks like ordinary web traffic, hard to block), and over QUIC (RFC 9250). They hide queries from the local network and ISP, but move trust to the resolver operator, and DoH in browsers can bypass enterprise DNS policies.
> - **EDNS Client Subnet**: a resolver may forward a truncated client prefix (e.g. a /24) so GeoDNS can choose a CDN edge near the user rather than near the resolver; it trades privacy for accuracy.
> - **Amplification DDoS**: attackers send small spoofed UDP queries to open resolvers; large responses (e.g. ANY or DNSSEC records) hit the victim, amplifying traffic by 50× or more. Response rate limiting and closing open resolvers mitigate it.

### Interview angle

> [!INTERVIEW]
> Expect to walk through a full resolution, explain recursive vs iterative, and pick record types for a scenario ("point www to a CDN", "set up email"). In system design, DNS is often the first tier of geo load balancing; mention TTL trade-offs.

> [!REMEMBER]
> - Stub → recursive (one recursive query); recursive → root → TLD → authoritative (iterative referrals).
> - Every answer, including NXDOMAIN, is cached for a TTL; lower TTL before migrations.
> - UDP 53 by default, TCP 53 for truncated responses and zone transfers; CNAME cannot sit at the apex.

### Check yourself
- Who performs iterative queries, and who sends the recursive query? :: The stub resolver on your machine sends a recursive query; the recursive resolver performs iterative queries to root, TLD, and authoritative servers.
- Why can't you put a CNAME at the zone apex? :: A CNAME must be the only record at its name, but the apex must have SOA and NS records.
- When does DNS use TCP? :: For responses too large for UDP (truncated responses) and for zone transfers.
- What should you do before migrating a domain to a new IP? :: Lower the record's TTL well in advance (at least one old TTL earlier), switch, then raise it back.
- What is the main weakness of DNS round-robin as load balancing? :: No health awareness and caching makes distribution uneven and failover slow.

### Flashcards
- A vs AAAA record :: A maps a name to an IPv4 address; AAAA maps it to an IPv6 address.
- CNAME :: Alias from one name to another canonical name; cannot coexist with other records at that name.
- MX record :: Lists mail servers for a domain with priorities; lower number is preferred.
- TXT record uses :: SPF, DKIM, DMARC policies and domain ownership verification.
- Negative caching :: Resolvers cache NXDOMAIN answers for a period defined by the zone's SOA record.
- Root server count :: 13 named root identities, each served by many anycast instances worldwide.
- DNS ports :: UDP/TCP 53; DNS over TLS uses 853; DNS over HTTPS uses 443.
- GeoDNS :: Returns different answers based on the requester's (resolver's) location to route users to nearby servers.

# Transport layer: ports, sockets, multiplexing, UDP
<!-- mins: 8 | tags: networks, transport, udp, ports, sockets -->

> [!TLDR]
> IP gets a packet to a machine; the transport layer gets it to the right process using 16-bit ports. A TCP connection is identified by its 5-tuple, which is why one server port can hold a million clients. UDP is IP plus ports and a checksum: no handshake, no ordering, no retransmission, and message boundaries preserved.

> [!DEF] Transport layer
> The layer (L4) that carries data between processes, not just machines: it uses port numbers to deliver data to the right program and may add reliability, ordering and rate control (TCP) or keep things minimal (UDP).

> [!DEF] Port (port number)
> A 16-bit number (0 to 65535) that identifies one communication endpoint, and so one process or service, on a machine; the IP address picks the machine, the port picks the program.
> *Example:* HTTPS servers listen on port 443.

> [!DEF] Socket
> The operating-system object a program uses to send and receive network data, like a file handle for the network; a connected TCP socket corresponds to exactly one connection.

> [!DEF] User Datagram Protocol (UDP)
> A minimal transport protocol that adds only ports, a length and a checksum to IP: each send becomes one independent message (datagram), with no connection setup, no delivery guarantee and no ordering.

## The problem

IP delivers a packet to a machine. But a machine runs a browser, a chat app, a database, and an SSH session at once. Which process gets the packet? The transport layer adds process-to-process delivery using port numbers.

## Analogy

> [!ANALOGY] Building and flat
> The IP address is a building's street address; the port is the flat number. The postman (IP) gets the letter to the building; the building's mailroom (the OS) puts it in the right flat's box (socket).

## Ports

A port is a 16-bit number (0 to 65535).

- 0 to 1023: well-known ports, needing admin privileges to bind on Unix.
- 1024 to 49151: registered ports.
- Ephemeral ports: picked automatically by the OS for the client side of connections. IANA suggests 49152 to 65535; Linux defaults to 32768 to 60999.

Ports to know:

| Port | Service | Port | Service |
|---|---|---|---|
| 22 | SSH | 443 | HTTPS (and HTTP/3 over UDP) |
| 25 | SMTP | 3306 | MySQL |
| 53 | DNS | 5432 | PostgreSQL |
| 80 | HTTP | 6379 | Redis |
| 123 | NTP (UDP) | 27017 | MongoDB |

## Sockets and the 5-tuple

> [!DEF] 5-tuple
> The five values that uniquely identify a connection or flow: protocol, source IP, source port, destination IP and destination port.

A socket is the OS endpoint an application reads from and writes to. A TCP connection is uniquely identified by the 5-tuple:

```text
(protocol, source IP, source port, destination IP, destination port)
```

> [!KEY]
> This is why a server listening on port 443 can hold a million connections at once: all share the destination IP and port, but each has a different client IP or client port.

The listening socket only accepts new connections; each `accept()` returns a new connected socket for that 5-tuple.

```text
Server 10.0.0.1:443
  listening socket  (*:* -> 10.0.0.1:443)
  conn A  (198.51.100.7:52011 -> 10.0.0.1:443)
  conn B  (198.51.100.7:52012 -> 10.0.0.1:443)   same client, different port
  conn C  (203.0.113.9:40000  -> 10.0.0.1:443)
```

## Multiplexing and demultiplexing

> [!DEF] Multiplexing and demultiplexing
> Multiplexing is combining data from many sources onto one shared channel, labelled so it can be told apart; demultiplexing is splitting it back out at the receiver. At the transport layer the labels are port numbers.

Multiplexing: on send, the transport layer takes data from many sockets, labels each segment with source and destination ports, and hands them all to IP.

Demultiplexing: on receive, the OS reads the ports (and for TCP the full 5-tuple) and delivers each segment to the right socket. UDP demultiplexes on destination IP and port only, so one UDP socket can receive datagrams from many senders.

```diagram
{"type":"flow","title":"Demultiplexing at the server","gap":[180,80],"nodes":[
 {"id":"nic","label":"Incoming segment","sub":"src 198.51.100.7:52012","kind":"tensor","col":0,"row":1},
 {"id":"os","label":"Kernel lookup","sub":"by 5-tuple","col":1,"row":1,"hl":true},
 {"id":"l","label":"Listening socket","sub":"*:* → :443 (SYNs only)","col":2,"row":0},
 {"id":"a","label":"conn A","sub":"…7:52011 → :443","col":2,"row":1},
 {"id":"b","label":"conn B","sub":"…7:52012 → :443","col":2,"row":2}],
 "edges":[{"from":"nic","to":"os"},{"from":"os","to":"l","style":"dashed","label":"new conn"},{"from":"os","to":"a","style":"dashed"},{"from":"os","to":"b","hl":true,"label":"exact match"}],
 "caption":"Same server port for every connection; the client port is what tells conn A and conn B apart."}
```

## UDP: the minimal transport

UDP adds almost nothing to IP: ports and a checksum. Its header is 8 bytes:

```text
| Source port 16b | Dest port 16b | Length 16b | Checksum 16b |
```

> [!KEY] What UDP does not do
> No connection setup, no ordering, no retransmission, no flow control, no congestion control. Each `sendto()` becomes one datagram; message boundaries are preserved (unlike TCP's byte stream).

> [!DEF] Head-of-line blocking
> A delay where one stuck item at the front of an ordered queue holds up everything behind it, even items that are ready; in TCP, one lost packet stalls delivery of all later data until it is retransmitted.

Why choose it:

- No handshake latency: a DNS query is one round trip total.
- No head-of-line blocking: a lost packet does not stall later ones. For live video or game state, a late packet is useless anyway; the next one supersedes it.
- Full control: apps or libraries can build exactly the reliability they need on top. QUIC (and hence HTTP/3) does this.
- Cheap broadcast and multicast, which TCP cannot do.

Typical UDP users: DNS, DHCP, NTP, VoIP and video calls (RTP), online games, streaming telemetry, QUIC, WireGuard VPN.

## TCP vs UDP at a glance

| | TCP | UDP |
|---|---|---|
| Connection | Handshake required | Connectionless |
| Reliability | Retransmits lost data | None |
| Ordering | In-order byte stream | Datagrams may arrive reordered |
| Boundaries | Stream (no message boundaries) | Each datagram is a message |
| Flow and congestion control | Yes | No (app must be careful) |
| Header | 20-60 bytes | 8 bytes |
| Use | Web, APIs, DB, file transfer | DNS, media, games, QUIC |

```diagram
{"type":"compare","title":"TCP vs UDP","cols":[
 {"title":"TCP","points":["Handshake before data","Reliable, in-order byte stream","Flow + congestion control","No message boundaries","20-60 byte header"],"verdict":"Correctness first: web, APIs, databases"},
 {"title":"UDP","points":["No setup: first packet carries data","Loss and reordering are your problem","No built-in rate control","Each datagram is one message","8 byte header"],"verdict":"Latency first: DNS, calls, games, QUIC","hl":true}]}
```

## Worked example: why TCP has no message boundaries

A client calls `send("HELLO")` then `send("WORLD")`. The server's `recv()` may return "HELLOWORLD" in one call, or "HEL" then "LOWORLD". TCP is a byte stream. Any protocol over TCP must define framing: a length prefix, a delimiter like `\r\n`, or a format such as HTTP's Content-Length.

```diagram
{"type":"array","title":"Two sends, one byte stream","rows":[{"label":"stream","cells":["H","E","L","L","O","W","O","R","L","D"],"indices":false}],
 "steps":[
  {"window":{"row":0,"from":0,"to":4,"label":"send #1"},"note":"The sender wrote HELLO, then WORLD. TCP only sees 10 bytes in a row."},
  {"window":{"row":0,"from":0,"to":9,"label":"recv() #1"},"note":"One recv() might return all 10 bytes: the boundary is gone."},
  {"window":{"row":0,"from":0,"to":2,"label":"recv() #1"},"note":"Or it might return only HEL…"},
  {"window":{"row":0,"from":3,"to":9,"label":"recv() #2"},"note":"…and then LOWORLD. Your protocol must frame messages itself (length prefix or delimiter)."}]}
```

With UDP, two `sendto()` calls produce two datagrams, and each `recvfrom()` returns exactly one whole datagram (or nothing if lost).

## Pitfalls

> [!PITFALL] "UDP is unreliable, so never use it for important data"
> QUIC is reliable and built on UDP; reliability just moves into user space.

> [!PITFALL] Big datagrams
> Forgetting that UDP datagrams larger than the path MTU get IP-fragmented, and losing any fragment loses the whole datagram. Keep datagrams small (DNS traditionally kept to 512 bytes, now about 1232 with EDNS).

> [!PITFALL] One recv() is not one message
> Assuming one TCP `recv()` equals one application message.

> [!DEEP] Ports at scale: exhaustion, reuse, and UDP state in middleboxes
> - **Ephemeral port exhaustion**: a client (often a proxy or load balancer) talking to one backend IP:port can only have as many concurrent connections as it has ephemeral ports, about 28,000 on Linux's default 32768-60999 range, and each closed connection holds its port in TIME_WAIT. Fixes: connection pooling, widening `ip_local_port_range`, adding source IPs or backend IPs (each new destination gives a fresh set of tuples).
> - **SO_REUSEPORT** (Linux 3.9+): several processes can bind the same port, and the kernel hashes incoming connections across them, avoiding a single accept-queue bottleneck (used by NGINX, Envoy).
> - **UDP and NAT/firewalls**: there is no FIN, so stateful middleboxes expire UDP mappings on idle timers (often 30-120 s). Long-lived UDP apps (QUIC, WireGuard, VoIP) send keepalives to keep the mapping open.
> - **Checksums**: the UDP checksum is optional in IPv4 (0 means "none") but mandatory in IPv6, because IPv6 dropped the header checksum.
> - **Making UDP fast**: kernels were tuned for TCP; QUIC stacks rely on GSO/GRO (batching many datagrams per syscall) and `sendmmsg` to approach TCP's CPU efficiency.

### Interview angle

> [!INTERVIEW]
> "TCP vs UDP, when would you use each?" is near-certain. Give the table, then concrete choices: video call over UDP because late frames are worthless; payments API over TCP because every byte matters. Bonus: explain that a server distinguishes connections by the 5-tuple, not by port alone.

> [!REMEMBER]
> - Port = 16 bits naming a process endpoint; a TCP connection = its 5-tuple.
> - UDP = 8-byte header, no setup, no reliability, message boundaries kept.
> - TCP is a byte stream: protocols on top must frame their own messages.

### Check yourself
- What uniquely identifies a TCP connection? :: The 5-tuple: protocol, source IP, source port, destination IP, destination port.
- How can one server port handle many simultaneous clients? :: Each connection has a different client IP/port, so the 5-tuples differ even though the server IP and port are the same.
- What fields does the UDP header contain? :: Source port, destination port, length, checksum (8 bytes total).
- Why do protocols on TCP need explicit framing? :: TCP is a byte stream with no message boundaries, so reads may split or merge application messages.

### Flashcards
- Ephemeral port :: Temporary port the OS assigns to the client side of a connection (Linux default 32768-60999).
- Socket :: An OS endpoint for network I/O; a connected TCP socket corresponds to one 5-tuple.
- Demultiplexing :: Delivering incoming segments to the correct socket using port numbers (and the full 5-tuple for TCP).
- UDP header size :: 8 bytes: source port, destination port, length, checksum.
- Why games and calls use UDP :: No handshake and no head-of-line blocking; late data is useless, so retransmission does not help.
- Common ports: SSH, DNS, HTTP, HTTPS :: 22, 53, 80, 443.
- Database ports: MySQL, PostgreSQL, Redis :: 3306, 5432, 6379.

# TCP: handshake, teardown, TIME_WAIT, reliability, flow control
<!-- mins: 13 | tags: networks, tcp, handshake, flow-control -->

> [!TLDR]
> TCP turns lossy, reordering IP into a reliable, ordered byte stream using sequence numbers, cumulative ACKs, and retransmission. A 3-way handshake syncs initial sequence numbers; a 4-way teardown closes each direction separately, and the side that closes first waits in TIME_WAIT. Flow control (the receive window) stops a fast sender from drowning a slow receiver.

> [!DEF] Transmission Control Protocol (TCP)
> The internet's main transport protocol: it sets up a connection between two programs and delivers a reliable, in-order stream of bytes in both directions on top of IP, which may lose, duplicate or reorder packets.

> [!DEF] Sequence number (TCP)
> A 32-bit counter in every TCP segment giving the position, in the byte stream, of the segment's first data byte; the receiver uses it to put data in order, spot gaps and discard duplicates.

> [!DEF] Acknowledgement (ACK)
> A TCP message, or flag on a segment, by which the receiver reports the next byte it expects, implicitly confirming every byte before it (a cumulative acknowledgement).
> *Example:* ack=1101 means "I have all bytes up to 1100".

> [!DEF] Flow control
> A mechanism that stops a sender from transmitting faster than the receiver can consume: the receiver advertises how much free buffer space it has (the receive window, rwnd), and the sender never has more unacknowledged data than that in flight.

## The problem

IP is best effort: packets can be lost, duplicated, reordered, or corrupted, and the receiver may be too slow to keep up. Applications want something far simpler: a reliable, ordered stream of bytes, like reading a file. TCP builds that illusion on top of an unreliable network.

## Analogy

> [!ANALOGY] A book by post
> Sending a book by post, one numbered page per envelope. The receiver sends back "I have everything up to page 41". Missing pages are resent; duplicates are discarded; pages are reassembled in order. The receiver also says "my desk only has room for 10 more pages", so you do not bury them.

## The TCP header (what matters)

- Source and destination port.
- Sequence number (32 bits): the byte offset of this segment's first data byte in the stream.
- Acknowledgement number: the next byte the sender of this segment expects to receive. ACKs are cumulative.
- Flags: SYN (synchronise), ACK, FIN (finish), RST (reset), PSH (push).
- Window (16 bits): how many more bytes the receiver can accept (flow control).
- Checksum, and options such as MSS, window scale, SACK, and timestamps.

## Three-way handshake

Both sides must agree on starting sequence numbers and confirm that each can send and receive.

```text
Client (CLOSED)                                   Server (LISTEN)
  | -- SYN, seq=1000 -----------------------------> |   SYN_SENT / SYN_RCVD
  | <- SYN+ACK, seq=5000, ack=1001 ---------------- |
  | -- ACK, seq=1001, ack=5001 -------------------> |   both ESTABLISHED
```

```diagram
{"type":"sequence","title":"Three-way handshake with states","actors":["Client","Server"],"gap":260,"reveal":true,"messages":[
 {"note":"Client CLOSED, server LISTEN","over":["Client","Server"],"why":"The server has called listen(); the client calls connect()."},
 {"from":"Client","to":"Server","label":"SYN  seq=1000","why":"Client → SYN_SENT. It picks a random ISN (1000 here) and offers options: MSS, window scale, SACK, timestamps."},
 {"from":"Server","to":"Client","label":"SYN+ACK  seq=5000, ack=1001","why":"Server → SYN_RCVD. ack=1001 because the SYN consumed one sequence number. It sends its own random ISN 5000."},
 {"from":"Client","to":"Server","label":"ACK  seq=1001, ack=5001","hl":true,"why":"Client → ESTABLISHED. This proves the client received the server's ISN, so both directions are confirmed."},
 {"note":"Both ESTABLISHED: 1 RTT spent, data may flow","over":["Client","Server"],"why":"The client may even piggyback data on this ACK. accept() now returns on the server."}]}
```

> [!KEY] Random ISNs
> The initial sequence numbers (1000, 5000 here) are random, which makes it hard for attackers to inject spoofed segments and avoids confusion with old connections. SYN and FIN each consume one sequence number, which is why the ACK is ISN + 1.

> [!WHY] Why three, not two?
> With two messages the server could not know the client received its sequence number. The third message confirms both directions. It also protects against a delayed duplicate SYN from an old connection creating a bogus connection: the client would reject the unexpected SYN-ACK with an RST.

## Worked example: sequence and ACK numbers

After the handshake above, the client sends 100 bytes with seq=1001. The server replies ack=1101 ("I have everything before byte 1101"). The client sends 200 more bytes at seq=1101; the server acks 1301.

If the segment at 1101 is lost but a later one at 1301 arrives, the server keeps sending ack=1101 (a duplicate ACK) because ACKs are cumulative. With the SACK option, it can also say "I have 1301-1500", so the sender only resends the gap.

## Reliability: retransmission

- Retransmission timeout (RTO): the sender keeps a timer per unacknowledged data. TCP continuously estimates RTT (smoothed RTT plus four times its mean deviation) to set the timeout. On expiry, it resends and doubles the RTO (exponential backoff).
- Fast retransmit: three duplicate ACKs strongly suggest one segment was lost while later ones arrived, so the sender resends immediately without waiting for the timer.
- The receiver discards duplicates using sequence numbers and buffers out-of-order data until gaps are filled.
- Corruption is detected by the checksum; bad segments are dropped and later retransmitted.

## Flow control: the sliding window

Flow control protects the receiver. Each ACK carries the receive window (rwnd): free space in the receiver's buffer. The sender may have at most rwnd unacknowledged bytes in flight.

```text
Sender's view of the byte stream:
[ acked ][ sent, not acked ][ can send now ][ cannot send yet ]
         |<------- window (rwnd) -------->|
The window slides right as ACKs arrive.
```

```diagram
{"type":"array","title":"Sliding window, rwnd = 4 segments","rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10]}],
 "steps":[
  {"rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"hl":[0,1,2,3]}],"window":{"row":0,"from":0,"to":3,"label":"in flight (4)"},"note":"Sender fills the window: segments 1-4 sent, none acked yet. It must stop."},
  {"rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"ok":[0,1],"hl":[2,3,4,5]}],"window":{"row":0,"from":2,"to":5,"label":"in flight (4)"},"note":"ACK for 1-2 arrives: the window slides right by 2, so 5 and 6 may go."},
  {"rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"ok":[0,1],"bad":[2],"hl":[3,4,5]}],"window":{"row":0,"from":2,"to":5,"label":"stuck on 3"},"note":"Segment 3 is lost. Cumulative ACKs stay at 'next = 3', so the window cannot slide even though 4-6 arrived."},
  {"rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"ok":[0,1,2,3,4,5],"hl":[6,7,8,9]}],"window":{"row":0,"from":6,"to":9,"label":"in flight (4)"},"note":"3 duplicate ACKs trigger fast retransmit of 3; one ACK then covers 3-6 and the window jumps to 7-10."},
  {"rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"ok":[0,1,2,3,4,5],"dim":[6,7,8,9]}],"window":{"row":0,"from":6,"to":6,"label":"rwnd = 0"},"note":"If the receiving app stops reading, rwnd drops to 0: the sender pauses and sends persist probes."}]}
```

If the application stops reading, the buffer fills and rwnd drops to 0. The sender stops and periodically sends a tiny probe (persist timer) to learn when space frees up.

The 16-bit window field caps at 65,535 bytes. The window scale option (negotiated in the SYN) multiplies it by up to \( 2^{14} \), allowing windows near 1 GB.

## Why window size limits throughput

> [!DEF] Bandwidth-delay product (BDP)
> A link's bandwidth multiplied by its round-trip time: the amount of data that must be in flight, sent but not yet acknowledged, to keep the link fully busy.
> *Example:* 100 Mbps x 0.1 s = 10 megabits = 1.25 MB.

$$
\text{throughput} \le \frac{\text{window}}{\text{RTT}}, \qquad \text{BDP} = \text{bandwidth} \times \text{RTT}
$$

Throughput can never exceed one window per round trip, because the sender must wait for ACKs before sending more. The bandwidth-delay product (BDP) is the amount of data that must be in flight to fill the pipe.

Example: 100 Mbps link with 100 ms RTT. BDP = 100 Mbps x 0.1 s = 10 Mb = 1.25 MB. With an unscaled 64 KB window, max throughput is 64 KB / 0.1 s, about 5.2 Mbps, only 5% of the link. Window scaling fixes this.

## Four-way teardown

Each direction closes independently, because TCP is full duplex.

```text
Active closer (A)                      Passive closer (B)
  | -- FIN --------------------------------> |  A: FIN_WAIT_1
  | <- ACK --------------------------------- |  A: FIN_WAIT_2, B: CLOSE_WAIT
  |      (B may still send data: half-close) |
  | <- FIN --------------------------------- |  B: LAST_ACK
  | -- ACK --------------------------------> |  A: TIME_WAIT, B: CLOSED
  |  A waits 2 x MSL, then CLOSED            |
```

```diagram
{"type":"sequence","title":"Teardown and TIME_WAIT","actors":["A (closes first)","B"],"gap":260,"reveal":true,"messages":[
 {"from":"A (closes first)","to":"B","label":"FIN","why":"A's app called close(). A → FIN_WAIT_1. A will send no more data."},
 {"from":"B","to":"A (closes first)","label":"ACK","why":"B → CLOSE_WAIT, A → FIN_WAIT_2. B's kernel acked, but B's app must still call close()."},
 {"from":"B","to":"A (closes first)","label":"data… (half-close)","style":"dashed","why":"B may keep sending: each direction closes independently."},
 {"from":"B","to":"A (closes first)","label":"FIN","why":"B's app calls close(). B → LAST_ACK."},
 {"from":"A (closes first)","to":"B","label":"ACK","hl":true,"why":"A → TIME_WAIT; B → CLOSED on receipt. If this ACK is lost, B resends FIN and A must still be there to answer."},
 {"note":"A waits 2 × MSL (60 s on Linux), then CLOSED","over":["A (closes first)"],"why":"Lets stray old segments of this 5-tuple die before the tuple can be reused."}]}
```

The ACK and FIN from B can be combined into one segment when B has nothing left to send. RST is the abrupt alternative: "this connection is dead", sent for example when a SYN hits a port with no listener.

## TIME_WAIT

> [!DEF] TIME_WAIT
> The TCP state the side that closed a connection first stays in after sending the final ACK, for twice the maximum segment lifetime (60 seconds on Linux), during which that connection's 5-tuple cannot be reused.

The side that closes first sits in TIME_WAIT for 2 x MSL (maximum segment lifetime); Linux uses 60 seconds. Two reasons:

1. If the final ACK is lost, B retransmits its FIN. A must still be around to re-ACK it; otherwise A would reply with RST.
2. Old delayed segments from this connection must die out before the same 5-tuple can be reused, so they cannot corrupt a new connection.

> [!PITFALL] Too many TIME_WAIT sockets
> A client or proxy that opens and closes many short connections to the same server accumulates thousands of TIME_WAIT sockets and can run out of ephemeral ports. Fixes: reuse connections (keep-alive, connection pools), let the server close instead (moves TIME_WAIT there), widen the ephemeral range, or enable `tcp_tw_reuse` for outgoing connections.

> [!PITFALL] CLOSE_WAIT is your bug
> Many sockets in CLOSE_WAIT is different: it means the peer closed but your application never called `close()`. That is a bug in your code, usually a leaked connection.

## SYN flood

> [!DEF] SYN flood
> A denial-of-service attack that sends huge numbers of TCP connection requests (SYNs), usually from fake source addresses, and never completes the handshake, so the server's table of half-open connections fills and real clients are refused.

An attacker sends many SYNs with spoofed source addresses and never completes the handshake, filling the server's queue of half-open connections. SYN cookies defend by encoding connection state into the server's ISN, so no state is stored until the final ACK proves the client is real.

## Pitfalls

> [!PITFALL] Flow vs congestion control
> Confusing flow control (receiver's buffer, rwnd) with congestion control (network capacity, cwnd).

> [!PITFALL] TIME_WAIT location
> Thinking TIME_WAIT is on the server. It is on whichever side sends the first FIN.

> [!PITFALL] send() success is not delivery
> Assuming TCP guarantees delivery to the remote application. A successful `send()` only means data entered your kernel buffer.

> [!DEEP] What kernel engineers know about TCP
> - **Nagle + delayed ACK**: Nagle's algorithm holds back small writes while data is unacknowledged; the receiver's delayed ACK waits up to ~40 ms (Linux) or 200 ms hoping to piggyback. Together a write-write-read pattern stalls ~40 ms per request. Latency-sensitive apps set `TCP_NODELAY` (most HTTP clients, Redis, gRPC do).
> - **Loss detection today**: Linux uses RACK-TLP (RFC 8985), which marks a segment lost when a later-sent segment is acked and a reordering window has passed (time-based, not "3 dup ACKs"), plus a tail loss probe so a lost last segment does not wait for a full RTO. The minimum RTO is 200 ms on Linux (RFC 6298 recommends 1 s).
> - **TCP Fast Open (RFC 7413)**: a cookie from an earlier connection lets the client put data in the SYN, saving 1 RTT; middlebox interference limited deployment, and TLS 1.3 / QUIC 0-RTT took over that role.
> - **ISN generation (RFC 6528)**: ISN = a 4 µs clock + a keyed hash of the 4-tuple, so ISNs are unpredictable yet increase for the same tuple.
> - **`tcp_tw_recycle`** used per-host timestamps to kill TIME_WAIT early; it broke clients behind NAT (different hosts, one IP, unrelated timestamps) and was removed in Linux 4.12. `tcp_tw_reuse` is safe because it applies only to outgoing connections and relies on timestamps per connection.
> - **SO_LINGER with timeout 0** makes `close()` send RST instead of FIN, skipping TIME_WAIT; it discards unsent data and should be a last resort.

### Interview angle

> [!INTERVIEW]
> Draw the handshake and teardown with states. Explain why three messages, why TIME_WAIT exists, and what CLOSE_WAIT build-up means. Production follow-up: "your service has 30,000 TIME_WAIT sockets, what do you do?" Answer with connection pooling and keep-alive first.

> [!REMEMBER]
> - SYN (x) → SYN-ACK (y, ack x+1) → ACK (y+1); SYN and FIN each consume one sequence number.
> - Active closer gets TIME_WAIT (2 × MSL); CLOSE_WAIT pile-up means your app forgot close().
> - Throughput ≤ window / RTT; flow control (rwnd) protects the receiver.

### Check yourself
- Client ISN is 300 and server ISN is 900. What are seq and ack in the SYN-ACK and final ACK? :: SYN-ACK: seq=900, ack=301. Final ACK: seq=301, ack=901.
- Why does TIME_WAIT last 2 x MSL? :: To re-ACK a retransmitted final FIN if the last ACK was lost, and to let old duplicate segments expire before the 5-tuple is reused.
- What does a large number of CLOSE_WAIT sockets indicate? :: The remote side closed, but the local application has not closed its socket: a connection leak bug.
- What is the maximum throughput with a 64 KB window and 50 ms RTT? :: 65,536 bytes / 0.05 s, about 1.3 MB/s or roughly 10.5 Mbps, regardless of link speed.
- What triggers fast retransmit? :: Three duplicate ACKs for the same sequence number.

### Flashcards
- TCP three-way handshake :: SYN (seq=x), SYN-ACK (seq=y, ack=x+1), ACK (ack=y+1).
- Meaning of a TCP ACK number :: The next byte expected; all bytes before it have been received (cumulative).
- Flow control :: Receiver advertises rwnd (free buffer space); sender keeps unacknowledged bytes at or below it.
- TIME_WAIT :: State of the active closer for 2 x MSL after the final ACK, ensuring clean shutdown and expiry of old segments.
- Bandwidth-delay product :: Bandwidth x RTT; the bytes in flight needed to fully use a link.
- Window scale option :: Negotiated in SYN; shifts the 16-bit window by up to 14 bits to allow windows near 1 GB.
- SYN cookies :: Defence against SYN floods that encodes connection state in the server ISN so no state is kept for half-open connections.
- RST :: TCP flag that aborts a connection immediately, e.g. when a SYN reaches a closed port.

# TCP congestion control and head-of-line blocking
<!-- mins: 10 | tags: networks, tcp, congestion-control, hol-blocking -->

> [!TLDR]
> Congestion control keeps senders from overloading the routers in between: each sender keeps a congestion window (cwnd), grows it exponentially in slow start, then linearly, and cuts it on loss (AIMD), producing the sawtooth. Modern stacks use CUBIC or BBR. Because TCP delivers strictly in order, one lost segment stalls everything behind it: head-of-line blocking, the reason HTTP/3 moved to QUIC.

> [!DEF] Congestion control
> The part of TCP (or QUIC) that adjusts how fast each sender transmits based on signs of overload in the network between the endpoints, mainly packet loss or delay, so many connections can share a bottleneck link without collapsing it.

> [!DEF] Congestion window (cwnd)
> A sender-side limit, in bytes or segments, on how much unacknowledged data may be in flight, representing the sender's current guess of what the network can carry; it is never sent on the wire.

> [!DEF] Slow start
> The phase at the start of a TCP connection (and after a timeout) in which cwnd grows by one segment per ACK, doubling every round trip, until it reaches the slow-start threshold (ssthresh) or a loss occurs.

> [!DEF] Additive increase, multiplicative decrease (AIMD)
> The congestion-control rule of growing the window by a fixed small amount (one segment) per round trip while all is well and cutting it by a fraction (classically half) on loss; it makes competing flows converge to fair shares.

## The problem

Flow control stops a sender from overwhelming the receiver. But the network in between can also be overwhelmed: a router with a full queue drops packets. If every sender kept blasting, everyone would retransmit, queues would stay full, and useful throughput would collapse. This happened on the 1980s internet (congestion collapse).

> [!KEY]
> Congestion control makes each sender probe for available capacity and back off when it detects congestion, so many flows share a bottleneck fairly.

## Analogy

> [!ANALOGY] Merging onto a highway
> Merging onto a highway with no traffic report. You accelerate quickly while the road looks empty, then ease up gently, and when you see brake lights (loss) you slow down sharply.

## The congestion window

The sender keeps a congestion window (cwnd), its own estimate of how much the network can absorb. The amount actually in flight is:

```text
in-flight limit = min(cwnd, rwnd)
```

rwnd comes from the receiver (flow control); cwnd is never sent on the wire. TCP infers congestion mainly from packet loss (and, with ECN, from routers marking packets).

## Slow start

Despite the name, growth is exponential. cwnd starts at the initial window (10 segments on modern Linux) and grows by one MSS per ACK received, which doubles cwnd every RTT. This continues until cwnd reaches the slow-start threshold (ssthresh) or a loss occurs.

## Congestion avoidance

Above ssthresh, growth becomes linear: about one MSS per RTT (each ACK adds MSS x MSS / cwnd). The sender is now close to capacity and probes gently.

## Reacting to loss

- Timeout (RTO expires): a severe signal, since nothing is getting through. Classic TCP sets ssthresh = cwnd / 2 and resets cwnd to 1 MSS, then slow-starts again.
- Three duplicate ACKs: a mild signal, since later segments are still arriving. Fast retransmit resends the missing segment immediately; fast recovery (TCP Reno) sets ssthresh = cwnd / 2 and cwnd = ssthresh, continuing in congestion avoidance without dropping to 1.

## AIMD and the sawtooth

Additive increase, multiplicative decrease: add 1 MSS per RTT, halve on loss. When several flows share a link, AIMD converges toward each getting a fair share, because halving hurts big flows more than small ones.

## Worked example (units of MSS, starting at 1 for clarity)

ssthresh = 16.

```text
RTT:   1  2  3  4   5   6   7   8   9   10  11  12
cwnd:  1  2  4  8  16  17  18  19  20   10  11  12
       |-- slow start --|-- congestion avoidance --|
                                     ^ 3 dup ACKs at cwnd 20:
                                       ssthresh = 10, cwnd = 10 (Reno)
If it had been a timeout instead: ssthresh = 10, cwnd = 1, slow start again.
```

```diagram
{"type":"plot","title":"cwnd per RTT (ssthresh = 16, loss at RTT 9)","x":[1,15],"y":[0,22],"xlabel":"RTT","ylabel":"cwnd (MSS)","series":[
 {"label":"Reno: 3 dup ACKs","kind":"line","points":[[1,1],[2,2],[3,4],[4,8],[5,16],[6,17],[7,18],[8,19],[9,20],[10,10],[11,11],[12,12],[13,13],[14,14],[15,15]]},
 {"label":"Timeout","kind":"line","style":"dashed","points":[[9,20],[10,1],[11,2],[12,4],[13,8],[14,10],[15,11]]}],
 "marks":[{"y":16,"label":"ssthresh 16"},{"y":10,"label":"new ssthresh 10"},{"at":[9,20],"label":"loss"}],
 "caption":"Exponential to ssthresh, linear after; dup ACKs halve cwnd, a timeout restarts slow start from 1."}
```

Plotting cwnd over time gives the famous sawtooth.

```diagram
{"type":"plot","title":"AIMD sawtooth in steady state","x":[0,40],"y":[0,24],"xlabel":"RTT","ylabel":"cwnd","series":[
 {"label":"cwnd","fn":"10 + (x % 10)"}],
 "marks":[{"y":20,"label":"capacity + queue"}],
 "caption":"Add 1 per RTT, halve on loss: average utilisation is about 75% of the peak for one Reno flow."}
```

## Modern algorithms

> [!DEF] CUBIC
> The default TCP congestion-control algorithm on Linux, Windows and macOS: after a loss it grows the window as a cubic function of the time since that loss, quickly at first, slowly near the window size where the loss happened, then quickly again.

> [!DEF] Bottleneck Bandwidth and Round-trip propagation time (BBR)
> Google's congestion-control algorithm that, instead of waiting for packet loss, continuously measures the path's bottleneck bandwidth and minimum RTT and paces data at that rate, keeping router queues short.

- CUBIC (default on Linux, Windows, macOS): grows cwnd as a cubic function of time since the last loss, ramping up faster on high-bandwidth long-distance links where Reno's 1 MSS per RTT is far too slow.
- BBR (Google): does not treat loss as the main signal. It models the bottleneck bandwidth and minimum RTT and paces sending to match, avoiding bloated router queues (bufferbloat). Useful on lossy links such as mobile.

## Why short connections are slow

> [!KEY]
> A new connection starts in slow start, so a small API call finishes before cwnd grows. A 1 MB transfer at 10 MSS initial window needs several RTTs just to ramp up. This is a big reason to reuse connections (keep-alive, HTTP/2) rather than open new ones.

## Head-of-line (HOL) blocking

TCP delivers bytes strictly in order. If segment 5 is lost, segments 6 to 50 may already sit in the receiver's buffer, but the application cannot read any of them until 5 is retransmitted, at least one extra RTT.

```diagram
{"type":"array","title":"Receiver buffer: segment 5 lost","rows":[{"label":"segment","cells":[1,2,3,4,5,6,7,8,9,10],"ok":[0,1,2,3],"bad":[4],"dim":[5,6,7,8,9]}],
 "pointers":[{"at":4,"label":"app blocked here"}],
 "caption":"6-10 have arrived but are invisible to the app: in-order delivery turns one loss into a stall for everything behind it."}
```

> [!KEY]
> This matters when unrelated data shares one connection. In HTTP/2, many requests are multiplexed on one TCP connection; one lost packet belonging to an image stalls the CSS and JSON streams too. HTTP/3 over QUIC fixes this by doing per-stream ordering on top of UDP.

There is also HTTP-level HOL blocking in HTTP/1.1: responses on one connection must come back in request order, so a slow response blocks the ones behind it.

## Nagle's algorithm

> [!DEF] Nagle's algorithm
> A TCP sender rule that, while earlier data is still unacknowledged, holds back small writes and combines them into fuller segments, trading a little latency for fewer tiny packets; TCP_NODELAY turns it off.

Sending many tiny segments (a 1-byte payload with 40 bytes of headers) wastes bandwidth. Nagle's algorithm: if there is unacknowledged data in flight, buffer small writes until an ACK arrives or a full segment accumulates.

Combined with delayed ACKs (the receiver waits up to about 40 to 200 ms hoping to piggyback the ACK), Nagle can add noticeable latency to request-response protocols that do write-write-read. Latency-sensitive apps (games, RPC frameworks, Redis clients, interactive SSH) set `TCP_NODELAY` to disable it.

## Pitfalls

> [!PITFALL] "Slow start is slow"
> Treating slow start as slow: it is exponential growth; it is "slow" only relative to blasting the full window at once.

> [!PITFALL] Two windows
> Mixing up the two windows: rwnd is the receiver's limit, cwnd the network's.

> [!PITFALL] HTTP/2 and HOL
> Assuming HTTP/2 eliminates all HOL blocking. It removes HTTP-level HOL but keeps TCP-level HOL.

> [!DEEP] CUBIC vs BBR, and the maths behind loss-based TCP
> **Why Reno is too slow on fat pipes.** The Mathis et al. (1997) model gives steady-state Reno throughput
>
> $$ \text{throughput} \approx \frac{\text{MSS}}{\text{RTT}} \cdot \frac{1.22}{\sqrt{p}} $$
>
> where \( p \) is the packet loss rate. To fill 10 Gbps at 100 ms RTT with 1460-byte segments you would need a loss rate around \( 2 \times 10^{-10} \), and after one loss Reno needs tens of thousands of RTTs (over an hour) to climb back.
>
> **CUBIC** (Ha, Rhee, Xu 2008; RFC 9438) sets the window as a function of time since the last loss:
>
> $$ W(t) = C\,(t - K)^3 + W_{\max}, \qquad K = \sqrt[3]{\frac{W_{\max}\,\beta}{C}} $$
>
> \( W_{\max} \) is the window at the last loss, \( \beta = 0.3 \) the decrease fraction (cut to 70%), \( C = 0.4 \) a scaling constant, and \( K \) the time to return to \( W_{\max} \). The curve rises fast, flattens near the old maximum (cautious where loss happened), then probes upward again. Being time-based, it is fairer between flows with different RTTs than Reno.
>
> **BBR** (Cardwell et al., Google, 2016) is model-based: it estimates bottleneck bandwidth (max delivery rate over a window) and RTprop (min RTT), paces at that rate and keeps about one BDP in flight. Loss-based algorithms fill router buffers until they overflow (bufferbloat: seconds of queueing on home routers); BBR aims to keep queues near empty and does well on lossy links (Google reported large YouTube and B4 gains). BBRv1 could be unfair to CUBIC flows and cause high retransmissions with shallow buffers; BBRv2/v3 add loss and ECN as signals.
>
> **ECN and L4S**: routers can mark packets (Congestion Experienced) instead of dropping them; with L4S (RFC 9330) and scalable controllers like DCTCP/Prague, marks come early and often so queues stay at around a millisecond. Data centres widely use DCTCP.

### Interview angle

> [!INTERVIEW]
> Expect "explain TCP congestion control" or "flow control vs congestion control". Walk through slow start, congestion avoidance, and the two loss reactions, then mention CUBIC and BBR. The link from TCP HOL blocking to HTTP/3 is a favourite follow-up.

> [!REMEMBER]
> - Sender limit = min(cwnd, rwnd); cwnd is the sender's private guess about the network.
> - Slow start doubles per RTT up to ssthresh; then +1 MSS per RTT; dup ACKs halve, timeout resets to 1.
> - In-order delivery means one loss stalls every byte behind it (TCP HOL), even across HTTP/2 streams.

### Check yourself
- What is the difference between flow control and congestion control? :: Flow control protects the receiver using rwnd; congestion control protects the network using cwnd; the sender uses min(cwnd, rwnd).
- How does cwnd grow in slow start vs congestion avoidance? :: Slow start doubles cwnd every RTT (exponential); congestion avoidance adds about one MSS per RTT (linear).
- How does Reno react to three duplicate ACKs vs a timeout? :: Dup ACKs: fast retransmit, ssthresh = cwnd/2, cwnd = ssthresh. Timeout: ssthresh = cwnd/2, cwnd = 1 MSS and slow start.
- Why does HTTP/2 still suffer from head-of-line blocking? :: All streams share one TCP connection, which delivers bytes in order, so one lost packet stalls every stream.
- What does TCP_NODELAY do? :: Disables Nagle's algorithm so small writes are sent immediately.

### Flashcards
- cwnd :: Congestion window: sender-side estimate of how much data the network can carry; never sent on the wire.
- ssthresh :: Slow-start threshold: cwnd value where growth switches from exponential to linear.
- AIMD :: Additive increase, multiplicative decrease; converges to fair sharing and produces the sawtooth pattern.
- Fast recovery :: After fast retransmit, halve cwnd instead of resetting to 1, and continue in congestion avoidance.
- CUBIC :: Default Linux congestion control; cwnd grows as a cubic function of time since the last loss.
- BBR :: Congestion control that models bottleneck bandwidth and min RTT instead of reacting mainly to loss.
- TCP head-of-line blocking :: A lost segment blocks delivery of all later bytes until it is retransmitted, because TCP is strictly ordered.
- Nagle plus delayed ACK problem :: Small writes wait for an ACK that the receiver delays, adding tens to hundreds of ms of latency.

# HTTP/1.1: requests, methods, status codes, headers
<!-- mins: 12 | tags: networks, http, rest, status-codes, idempotency -->

> [!TLDR]
> HTTP gives meaning to TCP's byte stream: a request (method, target, headers, optional body) and a response (status code, headers, body). Methods carry contracts: safe ones don't change state, idempotent ones can be retried. Status code families (2xx/3xx/4xx/5xx) and a handful of headers carry most of the protocol's power. HTTP is stateless; cookies or tokens carry state.

> [!DEF] Hypertext Transfer Protocol (HTTP)
> The application-layer request/response protocol of the web: a client sends a request (method, target path, headers, optional body) and the server returns a response (status code, headers, optional body).

> [!DEF] HTTP method
> The verb at the start of an HTTP request saying what the client wants done with the target resource, such as GET (read), POST (create or act), PUT (replace), PATCH (modify part) or DELETE (remove).

> [!DEF] HTTP status code
> The three-digit number at the start of an HTTP response summarising the outcome, grouped by first digit: 1xx informational, 2xx success, 3xx redirection, 4xx client error, 5xx server error.
> *Example:* 404 Not Found, 503 Service Unavailable.

> [!DEF] Idempotent request
> A request whose effect on the server is the same whether it is performed once or several times in a row, so a client can safely retry it after a timeout.
> *Example:* "DELETE /orders/9" twice leaves the order deleted, exactly as once.

## The problem

TCP gives you a byte stream; it says nothing about what the bytes mean. HTTP is the agreed language for "give me this resource" and "here it is", so any browser can talk to any server. It is text-based in HTTP/1.1, which makes it easy to read and debug.

## Request anatomy

```diagram
{"type":"stack","title":"An HTTP/1.1 request, top to bottom","layers":[
 {"label":"POST /api/orders HTTP/1.1","sub":"method, target, version","tag":"line","hl":true},
 {"label":"Host: shop.example.com","sub":"mandatory","tag":"hdr"},
 {"label":"Content-Type: application/json","sub":"body format","tag":"hdr"},
 {"label":"Content-Length: 27","sub":"where body ends","tag":"hdr"},
 {"label":"Authorization: Bearer eyJ…","sub":"who","tag":"hdr"},
 {"label":"(empty line: CRLF)","sub":"end of headers","tag":"","h":26},
 {"label":"{\"item\":\"book\",\"qty\":2}","sub":"27 bytes","tag":"body"}],
 "side":[{"label":"Headers","from":1,"to":4}]}
```

```text
POST /api/orders HTTP/1.1            <- request line: method, target, version
Host: shop.example.com               <- headers
Content-Type: application/json
Content-Length: 27
Authorization: Bearer eyJhbGciOi...
                                     <- blank line (CRLF) ends headers
{"item":"book","qty":2}              <- body
```

## Response anatomy

```text
HTTP/1.1 201 Created                 <- status line
Content-Type: application/json
Location: /api/orders/981
Content-Length: 31

{"id":981,"status":"pending"}
```

Lines end with CRLF. The `Host` header is mandatory in HTTP/1.1; it is what lets one IP serve many websites (virtual hosting).

> [!KEY] Where does the body end?
> Either `Content-Length: N`, or `Transfer-Encoding: chunked`, where the body is sent in size-prefixed chunks ending with a zero-length chunk (used when the size is not known in advance, such as streaming).

## Methods, safety, and idempotency

> [!DEF] Safe method
> An HTTP method defined as read-only, so it must not change server state (GET, HEAD, OPTIONS); caches, crawlers and prefetchers rely on this to call it freely.

Safe: the request does not change server state (read-only). Idempotent: making the same request N times has the same effect on the server as making it once.

| Method | Purpose | Safe | Idempotent | Body |
|---|---|---|---|---|
| GET | Read a resource | Yes | Yes | No |
| HEAD | GET without the body (check headers) | Yes | Yes | No |
| OPTIONS | Ask what is allowed (CORS preflight) | Yes | Yes | No |
| POST | Create, or any non-idempotent action | No | No | Yes |
| PUT | Replace the resource at this URL entirely | No | Yes | Yes |
| PATCH | Partially modify | No | Not guaranteed | Yes |
| DELETE | Remove | No | Yes | Usually no |

> [!KEY] Why idempotency matters
> Networks fail mid-request. If a client times out on a PUT, it can safely retry. Retrying a POST might create two orders or charge a card twice. Payment APIs solve this with an `Idempotency-Key` header: the server stores the result per key and returns the same result on retries.

```diagram
{"type":"sequence","title":"Retrying a payment safely with an Idempotency-Key","actors":["Client","API","Store"],"gap":180,"reveal":true,"messages":[
 {"from":"Client","to":"API","label":"POST /charges  Key: k-77","why":"The client generates a unique key per logical operation (e.g. a UUID) and sends it with the request."},
 {"from":"API","to":"Store","label":"insert key k-77 (unique)","why":"Claiming the key first (unique constraint or lock) stops two concurrent retries from both charging."},
 {"from":"API","to":"Store","label":"charge + save result","why":"Charge the card and store the response under the key, ideally in the same transaction."},
 {"from":"API","to":"Client","label":"201 (lost on the way)","style":"dashed","why":"The network drops the response. The client cannot tell whether the charge happened."},
 {"from":"Client","to":"API","label":"retry POST  Key: k-77","why":"Same key, same body."},
 {"from":"API","to":"Client","label":"201 (replayed result)","hl":true,"why":"The server finds k-77 and returns the stored response without charging again. Exactly-once effect, at-least-once delivery."}]}
```

Note that idempotency is about server state, not the response: a second DELETE may return 404 instead of 204, but the state (resource gone) is the same.

## Status codes by family

```diagram
{"type":"mindmap","center":"Status codes","branches":[
 {"label":"1xx info","items":["100 Continue","101 Switching","103 Early Hints"]},
 {"label":"2xx success","items":["200 OK","201 Created","202 Accepted","204 No Content","206 Partial"]},
 {"label":"3xx redirect","items":["301 / 308 permanent","302 / 307 temporary","303 See Other","304 Not Modified"]},
 {"label":"4xx your fault","items":["400, 404, 405","401 who are you?","403 not allowed","409, 422","429 slow down"],"hl":true},
 {"label":"5xx our fault","items":["500 crash","502 bad upstream","503 overloaded","504 upstream timeout"]}]}
```

1xx informational:
- 100 Continue: send the body (used with `Expect: 100-continue`).
- 101 Switching Protocols: e.g. upgrading to WebSocket.

2xx success:
- 200 OK. 201 Created (with a `Location` header). 202 Accepted (queued for async processing). 204 No Content. 206 Partial Content (range requests, video seeking, resumable downloads).

3xx redirection:
- 301 Moved Permanently and 308 Permanent Redirect (308 must keep the method and body).
- 302 Found and 307 Temporary Redirect (307 must keep the method and body; 302 is often changed to GET by clients).
- 303 See Other: after a POST, go GET this URL (post-redirect-get pattern).
- 304 Not Modified: your cached copy is still valid.

4xx client error:
- 400 Bad Request (malformed). 401 Unauthorized (actually means unauthenticated: who are you?). 403 Forbidden (I know who you are; you may not). 404 Not Found. 405 Method Not Allowed. 409 Conflict (e.g. version conflict, duplicate). 412 Precondition Failed. 413 Payload Too Large. 415 Unsupported Media Type. 422 Unprocessable Content (well-formed but semantically invalid). 429 Too Many Requests (rate limited, often with `Retry-After`).

5xx server error:
- 500 Internal Server Error. 502 Bad Gateway (proxy got an invalid response from upstream). 503 Service Unavailable (overloaded or in maintenance). 504 Gateway Timeout (proxy timed out waiting for upstream).

## Headers worth knowing

- Request: `Host`, `Accept`, `Accept-Encoding`, `Authorization`, `Cookie`, `User-Agent`, `If-None-Match`, `Origin`.
- Response: `Content-Type`, `Content-Encoding`, `Cache-Control`, `ETag`, `Set-Cookie`, `Location`, `Retry-After`.
- Both: `Content-Length`, `Connection`.

Content negotiation: the client says `Accept: application/json` and `Accept-Encoding: gzip, br`; the server picks and states what it chose in `Content-Type` and `Content-Encoding`.

## Persistent connections

> [!DEF] Persistent connection (keep-alive)
> An HTTP connection that stays open after a response so further requests can reuse the same TCP (and TLS) connection, avoiding a new handshake and slow start each time.

HTTP/1.0 opened a new TCP connection per request, paying the handshake and slow start each time. HTTP/1.1 connections are persistent by default (keep-alive): many requests reuse one connection, until one side sends `Connection: close` or an idle timeout fires.

But one connection carries one request at a time. Pipelining (sending several requests without waiting) exists in the spec, but responses must come back in order, so a slow response blocks the rest, and buggy proxies made it unusable. Browsers therefore open about 6 parallel connections per origin, which is why old sites "sharded" assets across multiple domains.

## Statelessness

> [!DEF] Stateless protocol
> A protocol in which each request carries everything the server needs to process it, so the server keeps no memory of earlier requests from the same client between requests.

> [!KEY]
> Each HTTP request is self-contained: the server does not need to remember earlier requests to understand this one. This makes horizontal scaling easy, since any server can handle any request.

State that must persist (login, cart) is carried explicitly: cookies with a session ID, or a token in the `Authorization` header, with the real state in a database or cache.

## Pitfalls

> [!PITFALL] GET that changes state
> Using GET for actions that change state. Crawlers, prefetchers, and caches assume GET is safe.

> [!PITFALL] 200 with an error body
> Returning 200 with `{"error": ...}` in the body. Monitoring, caches, and clients rely on status codes.

> [!PITFALL] 401 vs 403
> Confusing 401 (not authenticated) and 403 (authenticated, not allowed).

> [!PITFALL] Blaming the proxy
> Treating 502 and 504 as bugs in the proxy. They usually mean the upstream crashed (502) or was slow (504).

> [!DEEP] Request smuggling and other parser-level sharp edges
> - **Request smuggling** (Linhart et al. 2005, revived by James Kettle in 2019): if a front-end proxy and a back-end disagree on where a request ends, for example one honours `Content-Length` and the other `Transfer-Encoding: chunked` (CL.TE / TE.CL), an attacker can hide a second request inside the first body. It gets prepended to the next user's request on the shared back-end connection, enabling cache poisoning and session theft. RFC 9112 says a message with both headers must be treated as an error or have `Content-Length` removed; HTTP/2 end to end removes the ambiguity, but HTTP/2 → HTTP/1.1 downgrades at proxies reintroduce it.
> - **Idempotency keys done right**: store a fingerprint of the request body with the key and reject a reuse with different parameters (422); hold a lock while the first attempt is in flight (return 409 to concurrent duplicates); expire keys after a day or so. There is an IETF draft standardising the `Idempotency-Key` header based on Stripe's design.
> - **The spec**: HTTP semantics (methods, status codes, headers) were consolidated in RFC 9110 (2022), separate from the wire formats: RFC 9112 (HTTP/1.1), 9113 (HTTP/2), 9114 (HTTP/3). The same semantics ride on all three.
> - **Header limits**: servers cap request line and header size (often 8-16 KB); oversized cookies produce 431 Request Header Fields Too Large or a bare 400.

### Interview angle

> [!INTERVIEW]
> Expect: "difference between PUT and POST", "PUT vs PATCH", "is DELETE idempotent?", "what does 502 vs 504 mean?", "how do you make a payment POST safe to retry?" (idempotency keys). Knowing 401 vs 403 and 301 vs 302 vs 307/308 cleanly is a quick credibility win.

> [!REMEMBER]
> - Safe = no state change (GET, HEAD, OPTIONS); idempotent = repeat-safe (plus PUT, DELETE); POST is neither.
> - 401 = who are you, 403 = not allowed; 502 = bad upstream response, 504 = upstream timeout.
> - Body ends via Content-Length or chunked encoding; HTTP is stateless, cookies/tokens carry state.

### Check yourself
- Which methods are idempotent but not safe? :: PUT and DELETE.
- How do you make a POST safe to retry? :: Client sends a unique Idempotency-Key; the server stores the outcome per key and returns it on repeats instead of re-executing.
- What is the difference between 401 and 403? :: 401: not authenticated (missing or invalid credentials). 403: authenticated but not authorised for this resource.
- What is the difference between 502 and 504? :: 502: the proxy got an invalid response or connection failure from upstream. 504: the proxy timed out waiting for upstream.
- How does a receiver know where an HTTP/1.1 body ends? :: From Content-Length, or with Transfer-Encoding: chunked, a terminating zero-length chunk.

### Flashcards
- Safe HTTP method :: Does not change server state: GET, HEAD, OPTIONS.
- Idempotent HTTP method :: Repeating it has the same server-side effect as doing it once: GET, HEAD, OPTIONS, PUT, DELETE.
- PUT vs PATCH :: PUT replaces the whole resource (idempotent); PATCH applies a partial change (not guaranteed idempotent).
- 301 vs 302 vs 307 vs 308 :: 301/308 permanent, 302/307 temporary; 307 and 308 must preserve the method and body.
- 303 See Other :: Redirect telling the client to GET another URL, used in post-redirect-get.
- 429 :: Too Many Requests: rate limited; usually paired with Retry-After.
- Why Host header is required :: Lets one IP address serve many sites (virtual hosting).
- HTTP/1.1 keep-alive :: Connections are persistent by default, so multiple requests reuse one TCP connection sequentially.

# HTTP caching: Cache-Control, ETags, conditional requests, CDNs
<!-- mins: 10 | tags: networks, http, caching, cdn -->

> [!TLDR]
> HTTP caching has two mechanisms: freshness (`Cache-Control: max-age`, reuse with zero network traffic) and validation (ETag/Last-Modified with conditional requests answered by a body-less 304). The winning web strategy: fingerprinted static assets cached for a year as `immutable`, `no-cache` HTML, `private` or `no-store` for personal data, and a CDN with a clean cache key.

> [!DEF] HTTP cache
> A store of earlier HTTP responses, kept by the browser (private) or by a proxy or CDN shared by many users, that can answer a repeated request without asking the origin server, following rules the server set in response headers.

> [!DEF] Cache-Control
> The HTTP header in which a server states caching rules for a response: who may store it (public, private, no-store), how long it stays fresh (max-age), and whether it must be rechecked before reuse (no-cache).
> *Example:* Cache-Control: public, max-age=31536000, immutable.

> [!DEF] Entity tag (ETag)
> A response header carrying an opaque version identifier for the exact content returned (often a hash); clients send it back to ask "has this changed?" or "update only if still this version".

> [!DEF] Conditional request
> An HTTP request containing a precondition header (If-None-Match, If-Modified-Since, If-Match) so the server acts only if the condition holds, for example replying 304 Not Modified with no body when the cached copy is still current.

## The problem

The fastest request is the one never made. Caching avoids repeating network round trips and server work for data that has not changed. The hard part is correctness: knowing when a cached copy is still valid.

## Where caches live

```text
Browser cache  ->  Forward proxy  ->  CDN edge  ->  Reverse proxy  ->  Origin server
 (private)          (shared)          (shared)      (shared)
```

> [!KEY] Private vs shared
> A private cache serves one user. A shared cache serves many users, so it must never store personalised responses unless told it is safe.

## Two mechanisms: freshness and validation

1. Freshness: the response says how long it can be reused without asking the server. While fresh, the cache serves it with zero network traffic.
2. Validation: once stale, the cache asks the server "has this changed?". If not, the server sends a tiny 304 Not Modified instead of the full body.

```diagram
{"type":"flow","title":"Can this cache answer the request?","gap":[180,92],"nodes":[
 {"id":"q","label":"Request arrives","kind":"actor","col":0,"row":0},
 {"id":"s","label":"Stored copy?","sub":"no-store → never","col":1,"row":0},
 {"id":"o","label":"Fetch from origin","kind":"external","col":2,"row":0},
 {"id":"f","label":"Fresh?","sub":"age < max-age","col":1,"row":1},
 {"id":"h","label":"Serve from cache","sub":"0 network","col":0,"row":1,"hl":true},
 {"id":"c","label":"Conditional request","sub":"If-None-Match","col":1,"row":2},
 {"id":"r","label":"304: reuse body","sub":"or 200: replace","col":2,"row":2}],
 "edges":[{"from":"q","to":"s"},{"from":"s","to":"o","label":"no"},{"from":"s","to":"f","label":"yes"},{"from":"f","to":"h","label":"yes"},{"from":"f","to":"c","label":"stale or no-cache"},{"from":"c","to":"r"},{"from":"r","to":"h","style":"dashed","bend":30}],
 "caption":"Freshness skips the network entirely; validation costs a round trip but usually skips the body."}
```

## Cache-Control directives

| Directive | Meaning |
|---|---|
| `max-age=3600` | Fresh for 3600 s from when it was generated |
| `s-maxage=600` | Overrides max-age for shared caches (CDNs) only |
| `public` | Any cache may store it, even if the request had auth |
| `private` | Only the browser may store it, not shared caches |
| `no-cache` | May store, but must revalidate before every use |
| `no-store` | Must not store at all (sensitive data) |
| `must-revalidate` | Once stale, must not serve without successful revalidation |
| `immutable` | Will never change during its freshness; do not revalidate even on reload |
| `stale-while-revalidate=60` | May serve stale for 60 s while refreshing in the background |

> [!PITFALL] no-cache is not "do not cache"
> The most common confusion: `no-cache` does not mean "do not cache". It means "always check first". Use `no-store` to forbid storage.

The older `Expires` header gives an absolute date; `max-age` takes precedence when both exist.

## Validators: ETag and Last-Modified

The server attaches a validator to the response:

- `ETag: "a1b2c3"`: an opaque version identifier, often a hash of the content.
- `Last-Modified: Tue, 08 Dec 2026 10:00:00 GMT`: a timestamp with one-second resolution.

Later the client revalidates with a conditional request:

- `If-None-Match: "a1b2c3"` (preferred, exact).
- `If-Modified-Since: Tue, 08 Dec 2026 10:00:00 GMT`.

A weak ETag (`W/"a1b2c3"`) means "semantically equivalent", for example the same content with different compression.

## Worked example: revalidation

```text
1) GET /api/profile
   <- 200 OK, ETag: "v7", Cache-Control: no-cache, body 40 KB

2) Later, the cache revalidates:
   GET /api/profile
   If-None-Match: "v7"
   <- 304 Not Modified (no body)          cache reuses its 40 KB copy

3) After the profile changes:
   GET /api/profile
   If-None-Match: "v7"
   <- 200 OK, ETag: "v8", new body
```

Step 2 still costs a round trip but saves bandwidth and server rendering.

```diagram
{"type":"sequence","title":"Revalidation through a CDN","actors":["Browser","CDN edge","Origin"],"gap":170,"reveal":true,"messages":[
 {"from":"Browser","to":"CDN edge","label":"GET /logo.svg","why":"First visit: the browser has no copy yet."},
 {"from":"CDN edge","to":"Origin","label":"If-None-Match: \"v7\"","why":"The edge's copy is stale too, so it revalidates instead of refetching."},
 {"from":"Origin","to":"CDN edge","label":"304, max-age=600","hl":true,"why":"Unchanged: no body, just new freshness. The edge refreshes its copy's age."},
 {"from":"CDN edge","to":"Browser","label":"200 + body (from edge)","why":"The browser had nothing, so it gets the full body, but from the nearby edge."},
 {"from":"Browser","to":"CDN edge","label":"GET /logo.svg (2 min later)","why":"Still within the edge's new 600 s of freshness…"},
 {"from":"CDN edge","to":"Browser","label":"200 HIT, Age: 120","why":"…so the origin is not contacted at all. The Age header says how long it has sat in cache."}]}
```

## The standard strategy for web apps

> [!DEF] Cache busting (fingerprinted URLs)
> Putting a hash of a file's content into its filename or URL (app.3f9a1c.js), so any change produces a new URL; old copies can then be cached forever because nobody requests their URL again.

> [!KEY]
> - HTML: `Cache-Control: no-cache` so users always get the latest entry point (cheap 304s when unchanged).
> - Static assets with content hashes in the filename (`app.3f9a1c.js`): `Cache-Control: public, max-age=31536000, immutable`. When the code changes, the filename changes, so the cache never needs invalidating. This is cache busting.
> - Personal API responses: `private` with short max-age or `no-cache`; secrets and banking pages: `no-store`.

## Vary

A URL may produce different responses depending on request headers. `Vary: Accept-Encoding` tells caches to store separate copies for gzip and brotli clients. `Vary: Cookie` effectively disables shared caching because every user's cookie differs.

## Conditional requests for writes

The same validators enable optimistic concurrency. A client sends `PUT /doc/5` with `If-Match: "v7"`. If someone else updated it to v8 first, the server responds 412 Precondition Failed instead of silently overwriting (the lost update problem).

## CDN caching

> [!DEF] Content delivery network (CDN)
> A globally distributed network of shared cache servers (edges) placed close to users, which serve copies of content and forward only cache misses to the origin server, cutting latency and origin load.

> [!DEF] Origin shield
> A middle cache tier between a CDN's edges and the origin: edges send their misses to the shield, so the origin receives at most about one request per object instead of one per edge.

A CDN is a network of shared caches (edges) close to users. Key ideas:

- Cache key: what identifies a cached object, usually host + path + query string, optionally some headers. Including unnecessary query params (tracking tags) fragments the cache and lowers hit ratio.
- TTL: from `s-maxage`, `max-age`, or CDN-side rules.
- Invalidation (purge): explicitly removing objects, which is slower and more error-prone than fingerprinted URLs.
- Origin shield / tiered caching: edges fetch from a regional mid-tier cache instead of all hitting the origin, protecting it from a thundering herd on a cache miss.
- Hit ratio is the main metric: the fraction of requests served from cache.

## Pitfalls

> [!PITFALL] Leaking personal data through a shared cache
> Caching personalised responses in a shared cache (marked `public`, or missing `private`), leaking one user's data to another. This has caused real incidents.

> [!PITFALL] Stuck on old JS
> Long max-age on un-fingerprinted URLs: users get stuck with old JS for days.

> [!PITFALL] no-cache vs no-store
> Confusing `no-cache` with `no-store`.

> [!PITFALL] Missing Vary
> Forgetting `Vary`, so a CDN serves a brotli body to a client that cannot decode it.

> [!DEEP] What CDN engineers worry about
> - **Heuristic freshness**: with no `max-age` or `Expires`, caches may guess, typically 10% of the time since `Last-Modified` (RFC 9111). A file last changed a year ago can silently be cached for ~5 weeks. Always set explicit `Cache-Control`.
> - **Stampedes**: when a hot object expires, thousands of simultaneous misses can hit the origin. CDNs use request collapsing (one fetch, many waiters), `stale-while-revalidate`, and `stale-if-error` (serve stale when the origin is failing) to protect it.
> - **Cache poisoning**: if a response depends on an unkeyed header (say `X-Forwarded-Host` reflected into a script URL), an attacker can get a malicious variant cached for everyone (Kettle, "Practical Web Cache Poisoning", 2018). Rule: anything that changes the response must be in the cache key or `Vary`.
> - **Web cache deception** (Omer Gil, 2017): tricking a CDN into caching `/account/profile.php/x.css` because it "looks static", exposing private data. Cache by `Content-Type`/`Cache-Control`, not by extension.
> - **Tag-based purge**: Fastly's surrogate keys and Cloudflare cache tags let you purge "every page that shows product 42" in one call, which is what makes CDN caching of dynamic pages practical. `Surrogate-Control` / `CDN-Cache-Control` headers target CDNs separately from browsers.

### Interview angle

> [!INTERVIEW]
> Asked directly ("how does browser caching work?", "ETag vs Last-Modified") and inside system design ("how will you serve static assets?"). The strong answer combines fingerprinted assets with long immutable max-age, `no-cache` HTML, a CDN with a sensible cache key, and ETags for APIs.

> [!REMEMBER]
> - Fresh → serve with no network; stale → conditional request → 304 (no body) or 200.
> - `no-cache` = revalidate every time; `no-store` = never store; `private` = browser only.
> - Fingerprinted filenames + `max-age=31536000, immutable`; HTML gets `no-cache`.

### Check yourself
- What is the difference between no-cache and no-store? :: no-cache allows storing but requires revalidation before each use; no-store forbids storing at all.
- What headers does a client send to revalidate, and what is the success response? :: If-None-Match (with the ETag) or If-Modified-Since; the server replies 304 Not Modified with no body if unchanged.
- How do fingerprinted filenames make caching safe? :: The content hash is in the URL, so any change produces a new URL; old URLs can be cached forever with immutable.
- What does s-maxage do? :: Sets the freshness lifetime for shared caches like CDNs, overriding max-age there.
- How do ETags help prevent lost updates? :: The client sends If-Match with the ETag it read; the server returns 412 if the resource changed meanwhile.

### Flashcards
- Freshness vs validation :: Fresh responses are reused without contacting the server; stale ones are revalidated with a conditional request.
- ETag :: Opaque version identifier for a response, used with If-None-Match (caching) and If-Match (concurrency).
- 304 Not Modified :: Response to a conditional request when the cached copy is still valid; carries no body.
- Cache-Control: private :: Only the end user's browser may cache the response, not CDNs or proxies.
- immutable directive :: Tells browsers not to revalidate the resource during its freshness lifetime, even on reload.
- Vary header :: Lists request headers that change the response, so caches keep separate copies per value.
- Origin shield :: Mid-tier CDN cache that consolidates edge misses so the origin sees fewer requests.
- CDN cache key :: Attributes that identify a cached object, usually host, path, and query string, sometimes selected headers.

# HTTP/2 and HTTP/3 (QUIC)
<!-- mins: 11 | tags: networks, http2, http3, quic -->

> [!TLDR]
> HTTP/2 kept HTTP's meaning but changed the wire: binary frames, many multiplexed streams on one TCP connection, and HPACK header compression. That cured HTTP-level head-of-line blocking but not TCP's: one lost packet still stalls every stream. HTTP/3 runs on QUIC over UDP, with per-stream reliability, a combined 1-RTT transport+TLS handshake, 0-RTT resumption, and connection migration.

> [!DEF] HTTP/2
> The 2015 version of HTTP that keeps HTTP's methods, status codes and headers but sends them as binary frames, carrying many requests at once over a single TCP connection with compressed headers.

> [!DEF] Stream (HTTP/2 and QUIC)
> One independent, numbered request-response exchange inside a shared connection; the frames of many streams are interleaved on the wire and reassembled per stream by the receiver.

> [!DEF] QUIC
> A transport protocol that runs over UDP and builds in what TCP and TLS provide separately: reliable delivery, congestion control and TLS 1.3 encryption, plus independent streams, so one lost packet only delays the streams whose data it carried.

> [!DEF] HTTP/3
> The 2022 version of HTTP that maps HTTP's semantics onto QUIC instead of TCP, gaining faster connection setup, no head-of-line blocking across streams, and connections that survive a change of IP address.

## The problem

A modern page loads 50 to 200 resources. HTTP/1.1 handles one request at a time per connection, so browsers open about 6 connections per origin and requests still queue. Each connection pays its own handshakes and slow start, and headers (cookies, user agent) are resent uncompressed on every request, often 500 bytes to 2 KB each.

> [!KEY]
> HTTP/2 (2015) fixes the HTTP-level problems. HTTP/3 (2022) fixes the TCP-level ones.

```diagram
{"type":"compare","title":"Three generations of HTTP","cols":[
 {"title":"HTTP/1.1","points":["Text over TCP","One request at a time per connection","~6 connections per origin","Headers resent in full"],"verdict":"HTTP + TCP HOL blocking"},
 {"title":"HTTP/2","points":["Binary frames over TCP","Many streams, one connection","HPACK compression","One loss stalls all streams"],"verdict":"TCP HOL blocking only"},
 {"title":"HTTP/3","points":["QUIC over UDP","Independent streams","1-RTT setup, 0-RTT resume","Survives IP changes"],"verdict":"No HOL across streams","hl":true}]}
```

## HTTP/2: same semantics, new wire format

Methods, status codes, and headers mean exactly the same as in HTTP/1.1. What changes is how they are encoded and transported.

### Binary framing

Messages are split into binary frames (HEADERS, DATA, SETTINGS, WINDOW_UPDATE, RST_STREAM, PING, GOAWAY). Binary is faster and less ambiguous to parse than text.

### Streams and multiplexing

One TCP connection carries many streams in parallel. Each request-response pair is a stream with an ID (client-initiated streams use odd numbers). Frames from different streams interleave freely on the wire:

```text
TCP connection:
[H s1][H s3][D s3][D s1][H s5][D s1][D s5][D s3] ...
 H = HEADERS frame, D = DATA frame, s = stream ID
```

```diagram
{"type":"array","title":"Frames of three streams interleaved on one connection","rows":[{"label":"wire","cells":["H1","H3","D3","D1","H5","D1","D5","D3"],"hl":[0,3,5],"indices":false}],
 "caption":"Highlighted: stream 1's frames. No stream waits for another stream's response to finish."}
```

> [!KEY]
> A slow response no longer blocks others at the HTTP level, so one connection per origin is enough. That means one handshake, one warmed-up congestion window, and no need for domain sharding (which actually hurts in HTTP/2).

A client can cancel a single stream with RST_STREAM without closing the connection. Each stream also has its own flow-control window.

### HPACK header compression

> [!DEF] HPACK
> The header-compression format of HTTP/2: both ends keep a static table of common headers and a per-connection dynamic table of headers already sent, so a repeated header is sent as a small index instead of its full text.

Headers are highly repetitive across requests. HPACK compresses them with:

- A static table of 61 common header fields (e.g. `:method: GET` is index 2).
- A dynamic table per connection: headers sent once can later be referenced by index. The second request's 400-byte cookie costs one or two bytes.
- Huffman coding for literal strings.

> [!WHY] Why not just gzip the headers?
> Generic gzip of headers was not used because of the CRIME attack (2012): compression ratios leaked secrets like cookies. HPACK is designed to resist that.

HTTP/2 also introduced pseudo-headers (`:method`, `:path`, `:scheme`, `:authority`, `:status`) replacing the request and status lines.

### Server push and prioritisation

Server push let the server send resources before they were requested. In practice it often pushed things the browser already had cached, and major browsers removed support. Early hints (103 status) are the modern replacement. The original priority tree was complex and poorly implemented; a simpler priority scheme (urgency plus incremental) replaced it.

### HTTP/2 in practice

> [!DEF] Application-Layer Protocol Negotiation (ALPN)
> A TLS extension in which the client lists the application protocols it supports (such as h2 and http/1.1) in its ClientHello and the server picks one, so the protocol is agreed during the TLS handshake at no extra round-trip cost.

Browsers only use HTTP/2 over TLS, negotiated via ALPN (`h2`). It is also the transport for gRPC.

## The remaining problem: TCP head-of-line blocking

All HTTP/2 streams share one TCP byte stream. One lost packet stalls every stream until it is retransmitted. On lossy mobile networks, HTTP/2 can perform worse than HTTP/1.1 with 6 connections, because a loss now blocks everything instead of one-sixth of the traffic.

```diagram
{"type":"timeline","title":"One lost packet (stream 1's data), RTT = 50 ms","lanes":["H2 s1","H2 s2","H3 s1","H3 s2"],"unit":"ms","max":80,"tick":10,"spans":[
 {"lane":"H2 s1","start":0,"end":10,"label":"data","kind":"work"},
 {"lane":"H2 s1","start":10,"end":60,"label":"lost, resend","kind":"bubble"},
 {"lane":"H2 s1","start":60,"end":80,"label":"data","kind":"work"},
 {"lane":"H2 s2","start":0,"end":10,"label":"data","kind":"work"},
 {"lane":"H2 s2","start":10,"end":60,"label":"held by TCP (HOL)","kind":"bubble","hl":true},
 {"lane":"H2 s2","start":60,"end":80,"label":"data","kind":"work"},
 {"lane":"H3 s1","start":0,"end":10,"label":"data","kind":"work"},
 {"lane":"H3 s1","start":10,"end":60,"label":"lost, resend","kind":"bubble"},
 {"lane":"H3 s1","start":60,"end":80,"label":"data","kind":"work"},
 {"lane":"H3 s2","start":0,"end":80,"label":"keeps flowing","kind":"work","hl":true}],
 "markers":[{"at":10,"label":"loss"},{"at":60,"label":"retransmit arrives"}],
 "caption":"Under HTTP/2 stream 2's bytes have arrived but TCP will not release them; QUIC delivers them at once."}
```

> [!KEY] Why not fix TCP?
> Fixing this inside TCP is impractical: TCP is implemented in OS kernels and inspected by middleboxes everywhere, so changes take a decade to deploy.

## QUIC and HTTP/3

QUIC is a new transport protocol running over UDP, implemented in user space (in the browser and server libraries), so it can evolve quickly. HTTP/3 is HTTP mapped onto QUIC.

```text
HTTP/1.1, HTTP/2        HTTP/3
      HTTP                HTTP/3
      TLS                 QUIC (includes TLS 1.3, streams, reliability,
      TCP                       congestion control)
      IP                  UDP
                          IP
```

Key features:

1. Independent streams. QUIC handles reliability and ordering per stream. A lost packet only stalls the streams whose data it carried.
2. Faster handshakes. Transport and TLS 1.3 handshakes are combined: 1 RTT for a new connection (versus 2 for TCP + TLS 1.3), and 0-RTT for resumption, where the client sends the request in its very first flight.
3. Always encrypted. Almost all of the header is encrypted too, so middleboxes cannot ossify the protocol by depending on its fields.
4. Connection migration. Connections are identified by a connection ID, not the 5-tuple. When your phone switches from Wi-Fi to cellular (new IP), the connection survives.
5. Better loss recovery. Packet numbers always increase, even for retransmissions, removing TCP's ambiguity about which copy an ACK refers to.
6. QPACK replaces HPACK, since HPACK assumed in-order delivery of headers.

How does a browser know a server supports HTTP/3? The server advertises it over an HTTP/2 or HTTP/1.1 response with `Alt-Svc: h3=":443"`, or via a DNS HTTPS record. If UDP is blocked (some corporate networks), the browser falls back to TCP.

## 0-RTT caveat

> [!DEF] 0-RTT resumption
> A feature of TLS 1.3 and QUIC in which a client that has connected to a server before reuses secrets from that earlier session to send encrypted request data in its very first message, with zero round trips of waiting.

> [!PITFALL] 0-RTT can be replayed
> 0-RTT data can be replayed by an attacker who captures and resends it. Servers must only accept idempotent requests (like GET) in 0-RTT, or use replay protection.

## Comparison

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Transport | TCP | TCP | QUIC over UDP |
| Format | Text | Binary frames | Binary frames |
| Parallelism | ~6 connections, one request at a time each | Many streams on one connection | Many independent streams |
| Header compression | None | HPACK | QPACK |
| HOL blocking | HTTP and TCP level | TCP level only | None across streams |
| Handshake (new, with TLS 1.3) | 2 RTT | 2 RTT | 1 RTT (0-RTT resumed) |
| Connection migration | No | No | Yes |

## Costs of QUIC

- More CPU per byte: user-space processing and less mature hardware offload for UDP.
- Some networks block or throttle UDP.
- Harder for operators to observe and debug, since headers are encrypted.

## Pitfalls

> [!PITFALL] "HTTP/2 removed HOL blocking"
> Saying HTTP/2 removes all head-of-line blocking. It removes it at the HTTP layer only.

> [!PITFALL] "HTTP/3 is unreliable because UDP"
> QUIC is fully reliable; UDP is just the envelope.

> [!PITFALL] Old hacks
> Keeping HTTP/1.1-era hacks (domain sharding, sprite sheets, inlining everything) under HTTP/2; they can hurt.

> [!DEEP] HPACK internals, QUIC connection IDs, and 0-RTT replay
> **HPACK (RFC 7541).** Each side keeps a dynamic table (default 4096 bytes, set by `SETTINGS_HEADER_TABLE_SIZE`) that behaves as a FIFO: new entries go in at the front and the oldest are evicted when the size limit is exceeded (entry size = name + value + 32 bytes). A header is sent as (a) an index into the static (61 entries) or dynamic table, (b) a literal that is added to the table, (c) a literal not added, or (d) a never-indexed literal, which intermediaries must never compress, used for secrets like short cookies or auth tokens so compression ratios cannot leak them. Because the decoder must apply updates in order, HPACK needs in-order delivery, which is exactly why HTTP/3 needed QPACK: QPACK sends table updates on a separate unidirectional stream and lets a request block only if it references an entry not yet received.
>
> **QUIC connection IDs (RFC 9000).** Each endpoint picks the IDs the *peer* should put on packets. Because routing is by connection ID, not 5-tuple, a client that changes IP can continue after path validation (PATH_CHALLENGE/RESPONSE). To stop observers from linking the old and new paths, the client switches to a fresh connection ID on migration. Load balancers can route by encoding a server ID inside the connection ID (the QUIC-LB draft), so the packets of a migrated connection still reach the right backend.
>
> **0-RTT replay.** A resumed client encrypts early data with a key derived from a previous session's resumption secret; there is no fresh server input yet, so an attacker can capture the first flight and resend it, possibly to another server in the cluster. Mitigations (RFC 8446 section 8): single-use session tickets, a strike register of seen ClientHellos within a time window, and application rules: only idempotent requests, with an `Early-Data: 1` header from the CDN so the origin can reply `425 Too Early`. Early data also lacks forward secrecy against compromise of the ticket key.
>
> **HTTP/2 Rapid Reset (CVE-2023-44487).** Attackers opened streams and immediately cancelled them with RST_STREAM, so a server did the work for each request without the client ever hitting the concurrent-stream limit; Google, Cloudflare and AWS saw record DDoS peaks (Google reported 398 million requests per second). Fixes count resets against per-connection budgets.

### Interview angle

> [!INTERVIEW]
> Typical: "what did HTTP/2 improve?", "why HTTP/3 over UDP?", "what is head-of-line blocking?". Tell it as a story: HTTP/1.1 had HTTP-level HOL, HTTP/2 multiplexed but hit TCP-level HOL, QUIC moved streams into the transport.

> [!REMEMBER]
> - HTTP/2: binary frames, multiplexed streams on one TCP connection, HPACK; still TCP HOL.
> - HTTP/3 = HTTP over QUIC over UDP: per-stream reliability, 1-RTT (0-RTT resume), connection IDs.
> - 0-RTT is replayable: only idempotent requests.

### Check yourself
- What is multiplexing in HTTP/2? :: Many concurrent request-response streams interleaved as frames over a single TCP connection.
- How does HPACK reduce header size? :: A static table of common headers, a per-connection dynamic table of previously sent headers referenced by index, and Huffman coding.
- Why does HTTP/3 use UDP instead of TCP? :: To implement per-stream reliability without TCP head-of-line blocking, and evolve in user space, since TCP is fixed in kernels and middleboxes.
- What is QUIC connection migration? :: Connections are identified by connection IDs, so they survive a client IP change such as Wi-Fi to cellular.
- Why must 0-RTT data be idempotent? :: An attacker can replay 0-RTT data, so it must be safe to process more than once.

### Flashcards
- HTTP/2 stream :: An independent bidirectional sequence of frames for one request-response exchange within a connection.
- HPACK :: HTTP/2 header compression using static and dynamic tables plus Huffman coding.
- HTTP/2 server push status :: Largely abandoned; browsers removed it, and 103 Early Hints is the replacement.
- QUIC :: Encrypted, multiplexed, reliable transport over UDP with built-in TLS 1.3; the basis of HTTP/3.
- QPACK :: HTTP/3 header compression adapted for out-of-order delivery.
- Alt-Svc header :: Lets a server advertise an alternative protocol endpoint, e.g. h3 on port 443.
- HTTP/3 new-connection handshake cost :: 1 RTT including TLS; 0-RTT on resumption.

# TLS and HTTPS
<!-- mins: 13 | tags: networks, tls, https, crypto, certificates -->

> [!TLDR]
> TLS gives confidentiality, integrity and server authentication. It uses ephemeral Diffie-Hellman (ECDHE) to agree on a secret without sending it, a certificate chain to a trusted root CA plus a signature to prove who the server is, and fast symmetric AEAD ciphers for the actual data. TLS 1.3 does all this in 1 RTT, with forward secrecy mandatory.

> [!DEF] Transport Layer Security (TLS)
> The protocol that secures a connection between two programs on top of a transport such as TCP: it authenticates the server (and optionally the client) with certificates, agrees on fresh keys, then encrypts and integrity-protects all data exchanged.

> [!DEF] HTTPS
> HTTP sent inside a TLS-protected connection (by default on port 443), so requests and responses are encrypted and the browser has verified the server's identity.

> [!DEF] Symmetric-key encryption
> Encryption where the same secret key both encrypts and decrypts; it is very fast and used for bulk data, but both sides must somehow share the key first.
> *Example:* AES-GCM, ChaCha20-Poly1305.

> [!DEF] Public-key cryptography (asymmetric)
> Cryptography using a key pair: a public key anyone may know and a private key kept secret. What the public key encrypts only the private key can decrypt, and a signature made with the private key can be checked by anyone with the public key.
> *Example:* RSA, ECDSA, Ed25519.

## The problem

Plain HTTP is readable and modifiable by anyone on the path: the cafe Wi-Fi, your ISP, any router. TLS provides three guarantees:

1. Confidentiality: eavesdroppers see only ciphertext.
2. Integrity: tampering is detected.
3. Authentication: you are really talking to `bank.com`, not an impostor.

HTTPS is simply HTTP sent inside a TLS connection.

## Symmetric vs asymmetric cryptography

Symmetric: one shared key both encrypts and decrypts. Fast (AES runs at gigabytes per second with hardware support). Modern ciphers like AES-GCM and ChaCha20-Poly1305 are AEAD: they encrypt and authenticate in one step. Problem: how do two strangers agree on a key over a wiretapped line?

Asymmetric (public-key): a key pair. Data encrypted with the public key can only be decrypted with the private key, and a signature made with the private key can be verified by anyone with the public key. Examples: RSA, ECDSA, Ed25519. Problem: roughly 100 to 1000 times slower.

> [!KEY] Hybrid crypto
> TLS uses both: asymmetric crypto to authenticate and agree on keys, then symmetric crypto for all the actual data.

## Key exchange: Diffie-Hellman intuition

> [!DEF] Diffie-Hellman key exchange
> A method by which two parties, each combining a private secret with the other's public value, compute the same shared secret even though an eavesdropper sees every message; with elliptic curves and fresh keys per connection it is called ECDHE.

> [!ANALOGY] Mixing paint
> Both parties start with a public common colour. Each adds a secret colour and sends the mix. Each then adds their own secret to the other's mix. Both end with the same final colour; an eavesdropper who saw only the two mixes cannot unmix them.

In numbers (classic finite-field form): public values \( g \) and \( p \); Alice picks secret \( a \), Bob picks secret \( b \).

$$
A = g^a \bmod p, \quad B = g^b \bmod p, \quad B^a \bmod p = A^b \bmod p = g^{ab} \bmod p
$$

Alice sends \( A \), Bob sends \( B \); each raises the other's value to their own secret and both get \( g^{ab} \bmod p \). Recovering \( a \) from \( A \) is the discrete logarithm problem, believed infeasible for large parameters. ECDHE does the same with points on an elliptic curve (e.g. X25519), giving equal security with much smaller keys.

TLS uses elliptic-curve Diffie-Hellman with fresh (ephemeral) keys per connection: ECDHE. Neither side ever sends the shared secret.

> [!PITFALL] DH alone is not enough
> DH alone does not prove who you are talking to: a man-in-the-middle could do a separate DH with each side. That is what certificates solve.

## Certificates and certificate authorities

> [!DEF] Digital certificate (X.509)
> A signed document binding a public key to an identity such as a domain name, issued by a certificate authority (CA): an organisation that browsers and operating systems trust to verify who controls the domain before signing.

A certificate (X.509) binds a public key to a domain name. It contains the subject and Subject Alternative Names (domains it is valid for), the public key, validity dates, the issuer, and the issuer's signature over all of that.

Chain of trust:

```text
Root CA (self-signed, preinstalled in OS/browser trust store)
   signs
Intermediate CA
   signs
Leaf certificate for www.example.com (sent by the server)
```

```diagram
{"type":"stack","title":"Chain of trust","layers":[
 {"label":"Root CA","sub":"in trust store","tag":"trust"},
 {"label":"Intermediate CA","sub":"signed by root","tag":"sent"},
 {"label":"Leaf: www.example.com","sub":"signed by intermediate","tag":"sent","hl":true},
 {"label":"CertificateVerify","sub":"signed with leaf key","tag":"proof"}],
 "side":[{"label":"Server sends","from":1,"to":3}],
 "caption":"The browser walks signatures up to a root it already trusts; the live signature proves the server holds the leaf's key."}
```

The server sends its leaf plus intermediates. The browser checks:

1. Each signature in the chain verifies, ending at a trusted root.
2. The requested hostname matches a SAN entry.
3. The current date is within the validity period.
4. The certificate is not revoked (OCSP, CRLs, or OCSP stapling where the server attaches a fresh signed status).

> [!KEY] The certificate is public; the signature is the proof
> Crucially, the certificate is public; anyone can send it. What proves identity is that the server can sign with the matching private key during the handshake.

Roots sign intermediates rather than leaves directly so the root's private key can stay offline. CAs verify domain control (e.g. via ACME challenges, as Let's Encrypt does) before issuing.

## TLS 1.3 handshake, step by step

```text
Client                                              Server
ClientHello
  + supported cipher suites, TLS versions
  + key_share (client ECDHE public key)
  + SNI (hostname), ALPN (h2, http/1.1)
  + client random                --------->
                                             ServerHello
                                               + chosen cipher suite
                                               + key_share (server ECDHE public key)
                         [both now compute the shared secret; all below is encrypted]
                                             EncryptedExtensions (e.g. ALPN choice)
                                             Certificate (chain)
                                             CertificateVerify (signature over the
                                               handshake transcript with private key)
                                 <---------  Finished (MAC over transcript)
Verify chain, hostname, signature
Finished                         --------->
Application data (HTTP request)  <-------->  Application data
```

```diagram
{"type":"sequence","title":"TLS 1.3 full handshake (1 RTT)","actors":["Client","Server"],"gap":270,"reveal":true,"messages":[
 {"from":"Client","to":"Server","label":"ClientHello: key_share, SNI, ALPN","why":"The client guesses the key-exchange group (e.g. X25519) and sends its ephemeral public key up front. That guess is what saves a round trip versus TLS 1.2."},
 {"from":"Server","to":"Client","label":"ServerHello: key_share","why":"The server sends its ephemeral public key. Both sides now compute the same ECDHE secret and derive handshake keys with HKDF."},
 {"divider":"everything below is encrypted"},
 {"from":"Server","to":"Client","label":"EncryptedExtensions, Certificate","why":"ALPN choice (h2) and the certificate chain, now hidden from eavesdroppers."},
 {"from":"Server","to":"Client","label":"CertificateVerify, Finished","hl":true,"why":"A signature over the whole transcript with the leaf's private key proves identity and that nobody altered the hello messages."},
 {"from":"Client","to":"Client","label":"verify chain, name, sig","why":"Walk the chain to a trusted root, match the hostname to a SAN, check dates and revocation, check the signature."},
 {"from":"Client","to":"Server","label":"Finished + GET /","why":"The client's Finished confirms its keys; the HTTP request rides in the same flight. 1 RTT total."},
 {"from":"Server","to":"Client","label":"NewSessionTicket, 200 OK","style":"dashed","why":"The server may issue resumption tickets for a later PSK (and optionally 0-RTT) handshake."}]}
```

Why each piece exists:

- The key shares give both sides the same secret without transmitting it (ECDHE). Keys for the session are derived from it with HKDF.
- CertificateVerify signs the whole handshake transcript, proving the server owns the certificate's private key and that it saw the same messages (no tampering or downgrade).
- Finished messages are MACs over the transcript with the new keys, confirming both sides derived identical keys.

Total: 1 RTT before the client sends its request. TLS 1.2 needed 2 RTTs. With session resumption via a pre-shared key, TLS 1.3 supports 0-RTT data (with the replay caveat).

## What TLS 1.3 removed

Static RSA key exchange, CBC-mode ciphers, RC4, SHA-1, compression, and renegotiation. Fewer options means fewer downgrade and misconfiguration attacks. The certificate is also now encrypted.

## Forward secrecy

> [!DEF] Forward secrecy
> A property of a key-exchange scheme whereby each session's keys are derived from temporary secrets that are discarded afterwards, so stealing the server's long-term private key later cannot decrypt previously recorded sessions.

With old static RSA key exchange, the client encrypted the session secret with the server's long-term public key. If that private key leaked years later, an attacker who had recorded traffic could decrypt all of it.

> [!KEY]
> With ephemeral DH, each session's keys come from throwaway DH keys that are deleted afterwards. The long-term key only signs; it never decrypts. Stealing it later does not reveal past sessions. TLS 1.3 makes forward secrecy mandatory.

## mTLS

Normal TLS authenticates only the server. In mutual TLS, the server also requests a client certificate, and the client proves ownership of its private key. Used for service-to-service authentication in zero-trust networks and service meshes (Istio, Linkerd issue certificates to every service automatically), and for high-security B2B APIs.

## What HTTPS does not hide

- Your IP and the server's IP.
- The hostname in SNI (unless Encrypted Client Hello is used) and in plain DNS queries (unless DoH or DoT).
- Traffic sizes and timing.

It hides paths, query strings, headers, cookies, and bodies.

## Pitfalls

> [!PITFALL] "HTTPS encrypts with the server's public key"
> Not in TLS 1.3: the public key is used to verify a signature; bulk data uses symmetric keys from ECDHE.

> [!PITFALL] "A padlock means the site is trustworthy"
> It only means the connection is to whoever controls that domain; phishing sites have valid certificates too.

> [!PITFALL] verify=False
> Disabling certificate verification in code (`verify=False`) to fix an error. That removes authentication entirely and allows MITM.

> [!DEEP] Resumption, ECH, Certificate Transparency, and post-quantum TLS
> - **Session resumption**: after a handshake the server sends a NewSessionTicket; a returning client offers it as a pre-shared key (PSK). In `psk_dhe_ke` mode a fresh ECDHE still runs, preserving forward secrecy; in `psk_ke` mode it does not. Stateless tickets are encrypted with a server-side ticket key shared across the fleet; if that key is long-lived and leaks, recorded resumed sessions can be decrypted, so operators rotate ticket keys every few hours. Resumption skips certificate verification and signing, saving CPU, and enables 0-RTT early data (replayable).
> - **Encrypted Client Hello (ECH)**: the real SNI is encrypted under a public key published in the site's DNS HTTPS record, and an outer ClientHello names only the provider (e.g. a CDN). This closes the last big plaintext leak in the handshake; it is being deployed by Cloudflare, Chrome and Firefox.
> - **Certificate Transparency (RFC 6962)**: CAs must log every certificate in public append-only Merkle-tree logs, and browsers require signed timestamps (SCTs) from logs. Mis-issuance (e.g. the 2011 DigiNotar compromise, Symantec's 2015-2017 failures) becomes detectable; you can monitor logs for certificates issued for your domains.
> - **Revocation reality**: OCSP leaks browsing to the CA and soft-fails when unreachable, so browsers mostly rely on pushed revocation lists (CRLSets, CRLite) and short-lived certificates. Let's Encrypt shut down its OCSP service in 2025, and the CA/Browser Forum voted in 2025 to cut maximum certificate lifetimes in steps to 47 days by 2029, which makes automation (ACME) mandatory in practice.
> - **Post-quantum**: "harvest now, decrypt later" threatens recorded ECDHE traffic once large quantum computers exist. Chrome, Firefox and Cloudflare already negotiate hybrid X25519 + ML-KEM-768 (NIST FIPS 203, 2024) key exchange, which stays secure if either half holds. Signatures (certificates) are harder because post-quantum signatures are large.

### Interview angle

> [!INTERVIEW]
> "How does HTTPS work?" Explain the three goals, the hybrid crypto idea, certificates and chain of trust, then the TLS 1.3 handshake. Common follow-ups: forward secrecy, what a MITM would need to succeed (a certificate trusted by your device for that domain), TLS termination at load balancers, and mTLS for microservices.

> [!REMEMBER]
> - ECDHE agrees on a secret without sending it; certificates + CertificateVerify prove identity.
> - Browser checks: chain to trusted root, hostname in SAN, dates, revocation.
> - TLS 1.3: 1 RTT, forward secrecy mandatory, 0-RTT resumption is replayable.

### Check yourself
- Why does TLS use both asymmetric and symmetric crypto? :: Asymmetric solves authentication and key agreement but is slow; symmetric is fast for bulk data once a shared key exists.
- What four things does a browser check about a server certificate? :: Chain of signatures to a trusted root, hostname matches SAN, within validity dates, not revoked.
- What proves the server actually owns the certificate in TLS 1.3? :: CertificateVerify: a signature over the handshake transcript made with the certificate's private key.
- What is forward secrecy and how does TLS 1.3 achieve it? :: Past sessions stay secure even if the long-term key later leaks; achieved by ephemeral ECDHE keys per session, with the long-term key only signing.
- How many round trips does a full TLS 1.3 handshake take, versus TLS 1.2? :: 1 RTT for TLS 1.3, 2 RTTs for TLS 1.2.

### Flashcards
- Three guarantees of TLS :: Confidentiality, integrity, and server (optionally client) authentication.
- ECDHE :: Elliptic-curve Diffie-Hellman with ephemeral keys; derives a shared secret without sending it, giving forward secrecy.
- Certificate chain :: Leaf signed by intermediate, intermediate signed by a root CA in the client's trust store.
- SAN :: Subject Alternative Name: the list of hostnames a certificate is valid for.
- OCSP stapling :: Server attaches a recent CA-signed revocation status to the handshake so clients need not query the CA.
- mTLS :: Both client and server present certificates and prove key ownership; used for service-to-service auth.
- AEAD :: Authenticated encryption with associated data, e.g. AES-GCM; provides confidentiality and integrity together.
- What HTTPS leaks :: IP addresses, SNI hostname (without ECH), DNS queries (without DoH/DoT), and traffic sizes and timing.

# Hashing vs encryption vs encoding, and password storage
<!-- mins: 9 | tags: security, hashing, encryption, passwords, bcrypt -->

> [!TLDR]
> Encoding (Base64) changes format and hides nothing; encryption (AES) hides data and is reversible with a key; hashing (SHA-256) is a one-way fingerprint. Passwords must be hashed, never encrypted, with a slow, salted, preferably memory-hard function (Argon2id or bcrypt) so a leaked database costs attackers years instead of hours.

> [!DEF] Encoding
> Converting data into another representation so it can be stored or transmitted safely by some system, using a public, keyless scheme that anyone can reverse; it provides no secrecy.
> *Example:* Base64 turns "hello" into "aGVsbG8=".

> [!DEF] Encryption
> Transforming readable data (plaintext) into unreadable ciphertext with an algorithm and a key, such that only someone holding the right key can turn it back.

> [!DEF] Cryptographic hash function
> A function that maps input of any size to a fixed-size fingerprint (SHA-256: 256 bits) in a way that is fast to compute but infeasible to reverse or to make two different inputs collide.

> [!DEF] Salt
> A random value, unique per user and stored alongside the password hash, that is mixed into the password before hashing so identical passwords get different hashes and precomputed crack tables are useless.

## The problem

These three words are confused constantly, and the confusion leads to real breaches: passwords "encrypted" with a key stored next to them, or tokens "protected" with Base64. Each solves a different problem.

```diagram
{"type":"compare","title":"Three different jobs","cols":[
 {"title":"Encoding","points":["Base64, URL, UTF-8","No key","Anyone can reverse it"],"verdict":"Format, not security"},
 {"title":"Encryption","points":["AES-GCM, RSA","Needs a key","Key holders reverse it"],"verdict":"Confidentiality"},
 {"title":"Hashing","points":["SHA-256, Argon2id","No key (HMAC adds one)","Cannot be reversed"],"verdict":"Integrity, verification","hl":true}]}
```

## Encoding: representation, not security

Encoding converts data into another format so it can travel safely through a system. It uses no key and is trivially reversible by anyone.

- Base64: binary to text (`hello` becomes `aGVsbG8=`), used in emails, data URLs, and JWTs.
- URL encoding: `a b&c` becomes `a%20b%26c`.
- UTF-8: Unicode characters to bytes.

> [!KEY]
> Encoding never provides confidentiality.

## Encryption: confidentiality, reversible with a key

Encryption transforms plaintext into ciphertext that only key holders can reverse. Symmetric (AES) or asymmetric (RSA, ECC).

> [!DEF] Key management service (KMS)
> A managed service (or a tamper-resistant hardware security module, HSM) that stores encryption keys and performs operations with them, so application servers and databases never hold the raw keys.

Use it when you need the original data back later: stored credit card numbers, API keys for third-party services, data at rest, data in transit (TLS). The security depends entirely on protecting the key, typically in a KMS or HSM, not next to the data.

## Hashing: one-way fingerprint

A hash function maps input of any size to a fixed-size output (SHA-256 gives 256 bits). It is deterministic and cannot be reversed. A cryptographic hash must be:

1. Preimage resistant: given a hash, you cannot find an input producing it.
2. Second-preimage resistant: given an input, you cannot find another with the same hash.
3. Collision resistant: you cannot find any two inputs with the same hash.

A one-bit input change flips about half the output bits (avalanche effect).

> [!PITFALL] Broken hashes
> MD5 and SHA-1 are broken for collision resistance; do not use them for security. Use SHA-256 or SHA-3.

Uses: integrity checks (file downloads, Git object IDs), content addressing and cache keys, deduplication, signatures (sign the hash). Non-cryptographic hashes (MurmurHash, xxHash) are fast and fine for hash tables and sharding, but not for security.

> [!DEF] Hash-based message authentication code (HMAC)
> A tag computed by hashing a message together with a secret key in a specific nested way; only key holders can produce or check it, so a valid tag proves the message is unmodified and came from someone with the key.

HMAC combines a secret key with a hash (HMAC-SHA256) to produce a message authentication code: proof the message came from someone with the key and was not modified. Webhook signatures and HS256 JWTs use it.

## Summary table

| | Encoding | Encryption | Hashing |
|---|---|---|---|
| Purpose | Format compatibility | Confidentiality | Integrity, fingerprinting, verification |
| Reversible | Yes, by anyone | Yes, with the key | No |
| Key | None | Yes | None (HMAC adds one) |
| Example | Base64 | AES-GCM | SHA-256 |

## Password storage

You never need the user's password back; you only need to check whether a login attempt matches. So passwords are hashed, not encrypted. But a plain SHA-256 of the password is still badly wrong.

> [!WHY] Why fast hashes fail
> A GPU computes billions of SHA-256 hashes per second. After a database leak, an attacker hashes every word in leaked-password lists and every short combination, cracking most real passwords within hours.

```diagram
{"type":"bars","title":"Guesses per second on one high-end GPU (approx., hashcat)","unit":"/s","log":true,"items":[
 {"label":"MD5","value":150000000000},
 {"label":"SHA-256","value":20000000000},
 {"label":"bcrypt, cost 12","value":1500,"hl":true},
 {"label":"Argon2id","value":1000}],
 "caption":"A slow hash turns 'hours to crack' into 'centuries': about 10 million times fewer guesses than SHA-256."}
```

> [!KEY] Why salts are needed
> Without a salt, identical passwords give identical hashes, so one crack reveals every user with that password, and precomputed tables (rainbow tables) work. A salt is a random value (16 bytes or more) generated per user and stored next to the hash: `hash = H(salt + password)`. Salts are not secret; their job is to make every hash unique so precomputation and batch cracking fail.

> [!DEF] Memory-hard function
> A hash function deliberately designed so that each computation needs a large amount of memory (megabytes or more) as well as time, which makes massively parallel guessing on GPUs or custom chips expensive.
> *Example:* Argon2id, scrypt.

Why slow hashes are needed: use a deliberately expensive, tunable password hashing function:

- Argon2id: current recommendation; memory-hard (needs lots of RAM per guess), which cripples GPU and ASIC attacks.
- bcrypt: battle-tested; has a cost factor (each +1 doubles the work). Truncates input at 72 bytes.
- scrypt: memory-hard.
- PBKDF2: iterated HMAC; acceptable with a high iteration count (required in some compliance regimes), but not memory-hard.

Tune cost so one hash takes tens to a few hundred milliseconds on your server. That is unnoticeable at login and catastrophic for an attacker trying billions of guesses.

## Worked example: bcrypt

```text
$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW
 |   |  |                     |
 |   |  22-char salt          31-char hash
 |   cost 12 (2^12 rounds of the key setup)
 algorithm version
```

The salt and cost are embedded, so verification just recomputes with the stored parameters:

```python
import bcrypt
stored = bcrypt.hashpw(b"hunter2", bcrypt.gensalt(rounds=12))  # salt generated and embedded
ok = bcrypt.checkpw(b"hunter2", stored)  # re-hashes with the embedded salt and cost, compares
```

Raising the cost later is simple: when a user logs in successfully, rehash with the new cost.

```diagram
{"type":"flow","title":"Sign-up and login with a password hash","gap":[165,90],"nodes":[
 {"id":"p","label":"password","kind":"actor","col":0,"row":0},
 {"id":"s","label":"random salt","sub":"16 B, per user","col":0,"row":1},
 {"id":"h","label":"Argon2id / bcrypt","sub":"slow, tuned cost","col":1,"row":0.5,"hl":true},
 {"id":"db","label":"users table","sub":"salt + cost + hash","kind":"store","col":2,"row":0.5},
 {"id":"cmp","label":"constant-time compare","col":2,"row":1.6}],
 "edges":[{"from":"p","to":"h"},{"from":"s","to":"h"},{"from":"h","to":"db","label":"store"},{"from":"db","to":"cmp","label":"login: recompute with stored salt","style":"dashed"}],
 "caption":"The server never stores or needs the password itself, only enough to recompute and compare."}
```

## Extra layers

- Pepper: a secret added to all passwords, stored outside the database (e.g. in a KMS). A database-only leak is then not enough to start cracking.
- Constant-time comparison of hashes and tokens to avoid timing attacks.
- Rate limiting and lockouts for online guessing; breached-password checks on signup.

## Pitfalls

> [!PITFALL] "We encrypt passwords"
> If they can be decrypted, a key leak exposes all of them.

> [!PITFALL] Bad salts
> Using a single global salt, or the username as salt.

> [!PITFALL] Base64 is not encryption
> Calling Base64 "encryption".

> [!PITFALL] Home-made crypto
> Rolling your own crypto. Use vetted libraries.

> [!DEEP] Sharp edges experts know
> - **Length extension**: SHA-256 and SHA-1 (Merkle-Damgård) let anyone who knows `H(key || msg)` and the length compute `H(key || msg || padding || extra)` without the key. That is why MAC = `H(key || msg)` is broken and HMAC (two nested keyed hashes) exists. SHA-3 and BLAKE2/3 are not vulnerable.
> - **bcrypt's 72-byte limit**: input beyond 72 bytes is ignored. In 2024 Okta disclosed that its cache key was bcrypt(userId + username + password); with usernames of 52+ characters the password fell outside the 72 bytes, so any password matched a cached entry. Never feed long concatenations to bcrypt; if you pre-hash, base64-encode the digest to avoid NUL bytes.
> - **Parameters**: OWASP's current guidance is Argon2id with 19 MiB memory, 2 iterations, parallelism 1 (or equivalent trade-offs), bcrypt cost ≥ 10, PBKDF2-HMAC-SHA256 with 600,000 iterations.
> - **Real collisions**: SHAttered (Google + CWI, 2017) produced two different PDFs with the same SHA-1; Flame malware (2012) forged a Microsoft code-signing certificate using an MD5 chosen-prefix collision. Git moved to hardened SHA-1 and is migrating to SHA-256.
> - **Password hashing vs KDF**: Argon2id, scrypt and PBKDF2 are also key derivation functions (turn a password into an encryption key, e.g. for disk encryption); HKDF is a different tool that expands an already-strong secret (as TLS does) and must never be used on passwords.

### Interview angle

> [!INTERVIEW]
> Asked as "how would you store passwords?" or "difference between hashing and encryption?". A full answer: salted, slow, memory-hard hash (Argon2id or bcrypt) with tuned cost, unique salt per user, optional pepper, constant-time compare, plus rate limiting.

> [!REMEMBER]
> - Encoding = format; encryption = reversible with a key; hashing = one-way.
> - Passwords: unique random salt + slow, memory-hard hash (Argon2id/bcrypt), never encryption.
> - HMAC (keyed hash) proves who sent a message; MD5/SHA-1 are broken for security.

### Check yourself
- When should data be encrypted rather than hashed? :: When you need the original value back later (e.g. a stored third-party API key); hash when you only need to verify.
- What does a salt defend against, and must it be secret? :: Rainbow tables and cracking identical passwords at once; it need not be secret, only unique and random per user.
- Why is SHA-256 a bad password hash on its own? :: It is designed to be fast, so attackers can test billions of guesses per second on GPUs.
- What makes Argon2id better than bcrypt against GPUs? :: It is memory-hard, requiring a large amount of RAM per guess, which GPUs and ASICs cannot parallelise cheaply.
- What is the difference between a hash and an HMAC? :: An HMAC mixes in a secret key, so only key holders can produce or verify it, giving authenticity as well as integrity.

### Flashcards
- Encoding vs encryption vs hashing :: Encoding is keyless reversible formatting; encryption is reversible with a key; hashing is one-way.
- Collision resistance :: Infeasible to find any two distinct inputs with the same hash.
- Broken hash functions for security :: MD5 and SHA-1 (practical collisions exist).
- Salt :: Random per-user value stored with the password hash, making identical passwords hash differently.
- Pepper :: Secret value added to all passwords before hashing, stored outside the database.
- bcrypt cost factor :: Log2 of the work; each +1 doubles hashing time.
- Recommended password hash today :: Argon2id (memory-hard); bcrypt remains acceptable.
- HMAC :: Keyed hash (e.g. HMAC-SHA256) proving integrity and authenticity of a message.

# Real-time communication: polling, long polling, SSE, WebSockets, WebRTC
<!-- mins: 11 | tags: networks, websockets, sse, polling, webrtc, real-time -->

> [!TLDR]
> To push data from server to client you can poll (simple, wasteful), long-poll (held requests), stream with Server-Sent Events (one-way over plain HTTP, auto-reconnect), or upgrade to WebSockets (full duplex, low overhead, stateful to scale). WebRTC is for peer-to-peer media and data, using STUN/TURN to cross NATs. Pick the simplest one that meets the direction and latency you need.

> [!DEF] Short polling
> A technique where the client repeatedly asks the server for new data at a fixed interval (for example every 5 seconds), getting an immediate, often empty, answer each time.

> [!DEF] Long polling
> A technique where the client sends a request that the server holds open until it has new data or a timeout passes, then answers; the client immediately sends the next request, so updates arrive almost instantly.

> [!DEF] Server-sent events (SSE)
> A web standard for a server to push a stream of text events to the browser over one long-lived HTTP response (Content-Type: text/event-stream), one-way only, with automatic reconnection built into the browser's EventSource API.

> [!DEF] WebSocket
> A protocol that starts as an HTTP request, upgrades the connection with a 101 Switching Protocols response, and then carries small two-way message frames over the same TCP connection, so either side can send at any moment.

## The problem

HTTP is request-response: the client asks, the server answers. But chat messages, live scores, notifications, and collaborative editors need the server to push data the moment it happens. Several techniques exist, each trading simplicity against latency and efficiency.

```diagram
{"type":"timeline","width":430,"title":"Two server events (at 7 s and 19 s): when does the client see them?","lanes":["Short poll","Long poll","SSE / WS"],"unit":"s","max":30,"tick":5,"spans":[
 {"lane":"Short poll","start":0,"end":0.6,"label":"","kind":"comm"},
 {"lane":"Short poll","start":5,"end":5.6,"label":"","kind":"comm"},
 {"lane":"Short poll","start":10,"end":10.6,"label":"got 7s","kind":"comm","hl":true},
 {"lane":"Short poll","start":15,"end":15.6,"label":"","kind":"comm"},
 {"lane":"Short poll","start":20,"end":20.6,"label":"got 19s","kind":"comm","hl":true},
 {"lane":"Short poll","start":25,"end":25.6,"label":"","kind":"comm"},
 {"lane":"Long poll","start":0,"end":7,"label":"held request","kind":"idle"},
 {"lane":"Long poll","start":7.3,"end":19,"label":"held request","kind":"idle"},
 {"lane":"Long poll","start":19.3,"end":30,"label":"held request","kind":"idle"},
 {"lane":"SSE / WS","start":0,"end":30,"label":"one open connection, events pushed at 7 and 19","kind":"work"}],
 "markers":[{"at":7,"label":"event"},{"at":19,"label":"event"}],
 "caption":"Short polling adds up to one interval of delay and mostly empty requests; the others deliver immediately."}
```

## Short polling

The client asks every N seconds: "anything new?"

```text
Client: GET /messages?since=42   -> 200 []        (nothing)
  ... 5 s later ...
Client: GET /messages?since=42   -> 200 [msg 43]
```

Simple and works everywhere. But latency is up to N seconds, and most requests return nothing, wasting bandwidth and server capacity. With 1 million clients polling every 5 s, that is 200,000 requests per second, mostly empty.

## Long polling

The client sends a request, and the server holds it open until there is new data or a timeout (say 30 s). Once it responds, the client immediately sends a new request.

Latency is near-instant and empty responses are rare. Costs: one held connection per client, reconnection overhead after every message, and tricky ordering (messages arriving between requests must be buffered on the server). Historically used by early Facebook chat and still a common fallback.

## Server-Sent Events (SSE)

A standard way for the server to stream events over one long-lived HTTP response.

```text
GET /events
Accept: text/event-stream

HTTP/1.1 200 OK
Content-Type: text/event-stream

id: 101
event: score
data: {"match":7,"score":"2-1"}

id: 102
data: {"match":7,"score":"3-1"}
```

Browser side: `new EventSource("/events")`. Properties:

- One direction only: server to client. The client sends data with normal HTTP requests.
- Text only (UTF-8). Built-in automatic reconnection; the browser sends `Last-Event-ID` so the server can resume.
- Plain HTTP, so it works through proxies, load balancers, and HTTP/2 multiplexing. Under HTTP/1.1, browsers limit about 6 connections per origin, which caps open SSE streams per site.

Ideal for notifications, live feeds, dashboards, and streaming LLM responses token by token.

## WebSockets

A full-duplex, persistent connection where both sides send messages at any time with tiny framing overhead (2 to 14 bytes per frame).

It starts as an HTTP/1.1 request and upgrades:

```text
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://example.com

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

```diagram
{"type":"sequence","title":"WebSocket: from HTTP to full duplex","actors":["Browser","Server"],"gap":260,"reveal":true,"messages":[
 {"from":"Browser","to":"Server","label":"GET /chat  Upgrade: websocket","why":"An ordinary HTTP/1.1 request with Upgrade headers, a random Sec-WebSocket-Key, cookies, and Origin."},
 {"from":"Server","to":"Browser","label":"101 Switching Protocols","hl":true,"why":"The server checks Origin and auth, then answers with Sec-WebSocket-Accept derived from the key. HTTP is over on this connection."},
 {"from":"Browser","to":"Server","label":"frame: text (masked)","why":"Client frames are XOR-masked so caching proxies can't be tricked into seeing an HTTP request inside."},
 {"from":"Server","to":"Browser","label":"frame: text","why":"The server pushes whenever it wants: no request needed."},
 {"from":"Server","to":"Browser","label":"ping","style":"dashed","why":"Heartbeats keep NAT and load balancer idle timers from killing the quiet connection, and detect dead peers."},
 {"from":"Browser","to":"Server","label":"pong","style":"dashed","why":"Automatic reply."}]}
```

The server computes Accept as Base64(SHA-1(key + a fixed GUID)). This is not security; it proves the server really speaks WebSocket and is not a confused HTTP server or cache.

After the 101 response, the same TCP connection carries WebSocket frames: text, binary, ping, pong, close. Client-to-server frames are masked (XORed with a random key) to prevent cache-poisoning attacks on intermediaries. `wss://` runs over TLS, like `https://`.

> [!PITFALL] CORS does not protect WebSockets
> Browsers do not apply CORS to WebSockets. The server must check the `Origin` header itself and authenticate (cookie or token) during the handshake, or any site could open a socket using the victim's cookies (cross-site WebSocket hijacking).

## Scaling WebSockets

> [!DEF] Publish/subscribe (pub/sub)
> A messaging pattern in which senders publish messages to named channels without knowing the receivers, and every process subscribed to a channel gets a copy; used as a "backplane" so any server can reach clients connected to other servers.

```diagram
{"type":"flow","title":"Fan-out across WebSocket servers","gap":[180,90],"nodes":[
 {"id":"a","label":"User A","kind":"actor","col":0,"row":0},
 {"id":"b","label":"User B","kind":"actor","col":0,"row":2},
 {"id":"lb","label":"Load balancer","sub":"sticky, long-lived","col":1,"row":1},
 {"id":"s1","label":"WS server 1","col":2,"row":0},
 {"id":"s2","label":"WS server 2","col":2,"row":2},
 {"id":"ps","label":"Pub/sub","sub":"Redis, Kafka, NATS","kind":"queue","col":2,"row":1,"hl":true}],
 "edges":[{"from":"a","to":"lb"},{"from":"b","to":"lb"},{"from":"lb","to":"s1","label":"A's socket"},{"from":"lb","to":"s2","label":"B's socket"},{"from":"s1","to":"ps","label":"publish"},{"from":"ps","to":"s2","label":"deliver"}],
 "caption":"A messages B: server 1 cannot reach B's socket, so it publishes; server 2 is subscribed and pushes."}
```

- Stateful connections: each server holds connections in memory, so you cannot simply round-robin each message. Load balancers must support long-lived upgraded connections.
- Fan-out across servers: user A is connected to server 1, user B to server 2. Use a pub/sub backplane (Redis pub/sub, Kafka, NATS) so server 1 can publish a message that server 2 delivers.
- Heartbeats (ping/pong) detect dead connections, since idle-timeouts in proxies and NATs silently drop quiet connections.
- Reconnection with resume: clients reconnect with backoff and a last-seen message ID.
- Deploys: draining servers disconnects many users at once; stagger and add jitter to reconnects to avoid a thundering herd.

## WebRTC (brief)

> [!DEF] WebRTC
> A set of browser APIs and protocols for real-time audio, video and data sent directly between peers (usually over UDP and always encrypted), with a separate signalling channel used only to set the connection up.

> [!DEF] STUN and TURN
> Helper protocols for crossing NATs: a STUN server tells a peer the public IP address and port its traffic appears from, so peers can try to connect directly; a TURN server relays the traffic when no direct path works.

For audio, video, and data directly between browsers (peer to peer), mostly over UDP with SRTP encryption.

- A signalling server (often over WebSocket) exchanges session descriptions (SDP) between peers; WebRTC does not define it.
- ICE finds a working path: STUN lets a peer learn its public IP and port behind NAT; if direct connection fails (symmetric NAT, firewalls), TURN relays the media through a server.
- For group calls, an SFU (selective forwarding unit) server receives each stream and forwards it to others, because full mesh does not scale past a handful of peers.

## When to use which

| Need | Choice |
|---|---|
| Updates every few minutes, simplicity first | Short polling |
| Server to client only: notifications, feeds, LLM token streaming | SSE |
| Two-way, low latency: chat, multiplayer games, collaborative editing | WebSockets |
| Peer-to-peer audio, video, or low-latency data | WebRTC |
| Environments where nothing else works | Long polling fallback |

## Pitfalls

> [!PITFALL] WebSockets for one-way data
> Choosing WebSockets for one-way notifications: SSE is simpler and plays better with HTTP infrastructure.

> [!PITFALL] Idle timeouts
> Forgetting idle timeouts on load balancers (often 60 s), which kill quiet sockets without heartbeats.

> [!PITFALL] CORS and sockets
> Assuming CORS protects WebSocket endpoints.

> [!DEEP] Beyond the basics: HTTP/2, WebTransport, and a million sockets
> - **SSE over HTTP/2** removes the 6-connections-per-origin cap, because every stream shares one connection. That, plus plain-HTTP friendliness, is why LLM APIs (OpenAI, Anthropic) stream tokens as SSE.
> - **WebSockets over HTTP/2 and HTTP/3** (RFC 8441, RFC 9220) use an extended CONNECT method so a socket becomes one stream on a shared connection instead of a dedicated TCP connection.
> - **WebTransport** (over HTTP/3) offers multiple reliable streams plus unreliable datagrams to browsers, avoiding TCP head-of-line blocking for games and live media; supported in Chromium and Firefox.
> - **Connection density**: with epoll/kqueue an event loop can hold hundreds of thousands to millions of idle sockets per machine (WhatsApp famously ran about 2 million connections per Erlang server in 2012). The limits are memory per connection (kernel buffers + app state), file-descriptor limits, and ephemeral ports at proxies, not CPU.
> - **Backpressure**: a slow client makes its send buffer grow without bound. Servers must cap per-connection queues and drop, coalesce (send only the latest state) or disconnect slow consumers.
> - **WebRTC numbers**: roughly 10-20% of calls need TURN relays (symmetric NATs, strict firewalls), and TURN bandwidth is often the largest cost in a video product.

### Interview angle

> [!INTERVIEW]
> Appears in system design ("design WhatsApp", "live comments", "notification system"). Justify the choice, then discuss connection servers, a pub/sub layer for fan-out, presence, heartbeats, and reconnection. For "design Zoom", mention WebRTC, STUN/TURN, and SFUs.

> [!REMEMBER]
> - Polling wastes requests; long polling holds them; SSE streams one way; WebSockets go both ways.
> - WebSocket = HTTP Upgrade → 101 → frames; check Origin yourself (no CORS).
> - Scale sockets with a pub/sub backplane, heartbeats, and jittered reconnects.

### Check yourself
- How does long polling differ from short polling? :: The server holds the request open until data is available (or a timeout) instead of replying immediately with nothing.
- What status code completes a WebSocket handshake, and which headers request it? :: 101 Switching Protocols; the client sends Upgrade: websocket and Connection: Upgrade with a Sec-WebSocket-Key.
- When is SSE a better choice than WebSockets? :: When data flows only server to client; SSE is plain HTTP with automatic reconnection and simpler infrastructure.
- How do you deliver a message to a user connected to a different WebSocket server? :: Publish through a shared pub/sub backplane (Redis, Kafka, NATS) that the user's server subscribes to.
- What do STUN and TURN do in WebRTC? :: STUN discovers a peer's public address behind NAT; TURN relays traffic when a direct path is impossible.

### Flashcards
- Short polling cost :: Latency up to the poll interval and many empty requests.
- SSE :: Server-Sent Events: one-way server-to-client text stream over HTTP (text/event-stream) with auto-reconnect.
- Last-Event-ID :: Header the browser sends when reconnecting an SSE stream so the server can resume from that event.
- WebSocket :: Full-duplex message protocol over one TCP connection, established via an HTTP Upgrade handshake.
- Sec-WebSocket-Accept :: Base64 of SHA-1 of the client key plus a fixed GUID; proves the server understood the upgrade.
- Cross-site WebSocket hijacking defence :: Validate the Origin header and authenticate during the handshake; CORS does not apply.
- SFU :: Selective forwarding unit: a server that forwards each participant's media to others in group WebRTC calls.

# API styles: REST, gRPC, GraphQL
<!-- mins: 11 | tags: networks, api-design, rest, grpc, graphql -->

> [!TLDR]
> REST models an API as resources (URLs) acted on by HTTP methods: universal and cache-friendly. gRPC is contract-first RPC with compact protobuf over HTTP/2 and built-in streaming: ideal between internal services. GraphQL lets clients ask for exactly the fields they need from one typed endpoint, at the cost of harder caching and query-cost control. Choose by who the client is.

> [!DEF] Representational State Transfer (REST)
> An architectural style for web APIs in which the server exposes resources identified by URLs (/orders/981) that clients read and change using standard HTTP methods and status codes, with each request stateless and responses cacheable.

> [!DEF] gRPC
> An open-source remote procedure call framework from Google: services and messages are declared in a .proto file, code is generated for each language, and calls travel as compact Protocol Buffers messages over HTTP/2, with streaming and deadlines built in.

> [!DEF] Protocol Buffers (protobuf)
> Google's language-neutral format for serialising structured data into compact binary, in which each field is identified by a number from a schema file rather than by its name.

> [!DEF] GraphQL
> A query language and runtime for APIs (from Facebook) in which the server publishes a typed schema at a single endpoint and each client sends a query naming exactly the fields it wants, receiving a response of the same shape.

## The problem

Once two programs can exchange HTTP messages, they still need conventions: how to name operations, shape data, handle errors, and evolve without breaking clients. REST, gRPC, and GraphQL are three popular answers, each optimised for a different situation.

```diagram
{"type":"compare","title":"Three API styles","cols":[
 {"title":"REST","points":["Resources + HTTP verbs","JSON, human-readable","HTTP caching and CDNs just work","Over- and under-fetching"],"verdict":"Public APIs, CRUD"},
 {"title":"gRPC","points":["Typed RPC from .proto","Binary protobuf over HTTP/2","4 streaming modes, deadlines","No native browser support"],"verdict":"Internal services","hl":true},
 {"title":"GraphQL","points":["One endpoint, typed schema","Client picks fields","N+1 and cost control needed","Hard to cache"],"verdict":"Varied client UIs"}]}
```

## REST

REST (Representational State Transfer) is an architectural style, not a protocol. In practice it means modelling your API as resources (nouns) identified by URLs, and acting on them with standard HTTP methods.

Core constraints:

- Client-server separation.
- Stateless: each request carries everything needed (auth token, parameters).
- Cacheable: responses declare whether they can be cached.
- Uniform interface: resources identified by URIs, manipulated through representations (usually JSON), with standard methods and status codes. HATEOAS (responses contain links to next actions) is part of the original definition but rarely implemented.
- Layered system: clients cannot tell whether they talk to the server or a proxy, CDN, or gateway.

### Practical design conventions

> [!DEF] Cursor-based pagination
> Paging through a list by returning an opaque cursor that marks the last item delivered and asking for items "after" it next time, instead of skipping a numeric offset; pages stay correct when items are inserted or deleted.

```text
GET    /users/42/orders?status=paid&limit=20   list a user's orders
POST   /users/42/orders                        create an order  -> 201 + Location
GET    /orders/981                             fetch one
PATCH  /orders/981                             partial update
DELETE /orders/981                             delete            -> 204
```

- Plural nouns, not verbs (`/orders`, not `/createOrder`). Actions that do not fit CRUD can be sub-resources: `POST /orders/981/cancel`.
- Use status codes properly and return a consistent error body (`{"code": "...", "message": "..."}`).
- Pagination: offset (`?offset=40&limit=20`) is simple but slow on deep pages and skips or duplicates items when data changes. Cursor pagination (`?after=opaque_cursor`) is stable and efficient; preferred for feeds.
- Versioning: in the URL (`/v1/`), or in a header. Prefer additive, backward-compatible changes.
- Idempotency keys for unsafe operations that clients may retry.

```diagram
{"type":"array","title":"Why offset pagination skips items","rows":[{"label":"feed","cells":["p1","p2","p3","p4","p5","p6"]}],
 "steps":[
  {"rows":[{"label":"feed","cells":["p1","p2","p3","p4","p5","p6"],"ok":[0,1,2]}],"window":{"row":0,"from":0,"to":2,"label":"page 1: offset 0"},"note":"The client reads page 1 (limit 3): p1, p2, p3."},
  {"rows":[{"label":"feed","cells":["p1","p2","p3","p4","p5","p6"],"bad":[0]}],"note":"Meanwhile p1 is deleted (or the feed is re-sorted)."},
  {"rows":[{"label":"feed","cells":["p2","p3","p4","p5","p6"],"dim":[0,1],"bad":[2]}],"window":{"row":0,"from":3,"to":4,"label":"page 2: offset 3"},"note":"Offset 3 now starts at p5: p4 is silently skipped. A cursor 'after p3' would have resumed at p4."}]}
```

Strengths: universal (any language, curl, browsers), human-readable, HTTP caching and CDNs work naturally. Weaknesses: over-fetching (you get the whole user when you need the name), under-fetching (N extra calls to assemble a screen), and loose contracts unless you add OpenAPI.

## gRPC

> [!DEF] Remote procedure call (RPC)
> A style of communication in which a program calls a function that actually runs on another machine as if it were local; a framework turns the call into a network request and the reply back into a return value.

gRPC is a remote procedure call framework from Google. You call `orderService.GetOrder(req)` as if it were a local function; the framework handles the network.

Contract first, in a `.proto` file:

```text
syntax = "proto3";

service OrderService {
  rpc GetOrder (GetOrderRequest) returns (Order);
  rpc WatchOrders (WatchRequest) returns (stream Order);   // server streaming
}

message GetOrderRequest { int64 id = 1; }
message Order {
  int64 id = 1;
  string status = 2;
  repeated string items = 3;
}
```

The protobuf compiler generates typed client and server code in many languages.

How it works:

- Protocol Buffers: compact binary serialization. Fields are identified on the wire by their numbers (1, 2, 3), not names, so messages are typically several times smaller and faster to parse than JSON.
- Runs over HTTP/2: multiplexing many calls on one connection, and four call types: unary, server streaming, client streaming, bidirectional streaming.
- Deadlines propagate across services, and cancellation works end to end.

```diagram
{"type":"array","title":"GetOrderRequest{id: 150} on the wire","rows":[
 {"label":"protobuf","cells":["08","96","01"],"hl":[0],"marks":["tag","150","…"],"indices":false},
 {"label":"JSON","cells":["{","\"","i","d","\"",":","1","5","0","}"],"indices":false}],
 "caption":"3 bytes vs 10: 0x08 means 'field 1, varint'; 0x96 0x01 is 150 in 7-bit groups. The name 'id' never travels."}
```

> [!PITFALL] Field numbers are forever
> Schema evolution: never reuse or change a field number. Adding new fields is safe; old clients ignore unknown fields, and missing fields get defaults. Deleted field numbers should be marked `reserved`.

Strengths: performance, strict contracts, code generation, streaming. Ideal for internal microservice communication. Weaknesses: browsers cannot speak native gRPC (they need gRPC-Web through a proxy), binary payloads are hard to inspect by eye, and HTTP caching does not apply. L7 load balancing is required, because one long-lived HTTP/2 connection would pin all calls to one backend under an L4 balancer.

## GraphQL

GraphQL (from Facebook) exposes a typed schema through a single endpoint. The client sends a query describing exactly the shape it wants:

```text
query {
  user(id: 42) {
    name
    orders(last: 3) {
      id
      total
      items { title }
    }
  }
}
```

The response mirrors that shape: no over-fetching and one round trip instead of three. Writes are mutations; real-time updates are subscriptions (usually over WebSockets).

The server implements resolvers, one function per field. This is great for clients with varied needs (mobile vs web) and for aggregating many backend services behind one API.

Costs and pitfalls:

> [!DEF] N+1 query problem
> A performance bug in which code runs one query to fetch a list of N items and then one more query per item to fetch related data, making N+1 database round trips where one or two batched queries would do.

- The N+1 problem: resolving `orders` for each of 50 users naively makes 50 database queries. Fix with batching (DataLoader) that collects the IDs and makes one query.

```diagram
{"type":"sequence","title":"N+1 queries vs DataLoader batching","actors":["GraphQL server","Database"],"gap":260,"messages":[
 {"divider":"naive resolvers"},
 {"from":"GraphQL server","to":"Database","label":"SELECT users LIMIT 50"},
 {"from":"GraphQL server","to":"Database","label":"orders WHERE user_id = 1"},
 {"from":"GraphQL server","to":"Database","label":"… 49 more, one per user","style":"dashed"},
 {"divider":"with DataLoader"},
 {"from":"GraphQL server","to":"Database","label":"SELECT users LIMIT 50"},
 {"from":"GraphQL server","to":"Database","label":"orders WHERE user_id IN (1..50)","hl":true}],
 "caption":"DataLoader collects keys requested in the same tick and issues one batched query: 51 round trips become 2."}
```

- Caching is harder: everything is usually a POST to `/graphql`, so CDN and HTTP caching do not work out of the box (persisted queries help).
- Abuse: a client can send a deeply nested, very expensive query. You need depth limits, complexity scoring, and timeouts.
- Errors often come back as HTTP 200 with an `errors` array, which complicates monitoring.

## Comparison

| | REST | gRPC | GraphQL |
|---|---|---|---|
| Model | Resources + HTTP verbs | Remote procedure calls | Typed graph queried by client |
| Payload | JSON (usually) | Protobuf (binary) | JSON |
| Transport | HTTP/1.1 or 2 | HTTP/2 | HTTP (usually POST) |
| Contract | Optional (OpenAPI) | Required (.proto) | Required (schema) |
| Browser support | Native | Needs gRPC-Web proxy | Native |
| HTTP caching | Excellent | None | Hard |
| Streaming | Via SSE/WebSockets | Built-in, bidirectional | Subscriptions |
| Best for | Public APIs, simple CRUD | Internal service-to-service | Client-driven UIs, aggregating backends |

> [!KEY]
> A common real architecture: GraphQL or REST at the edge for clients (often a backend-for-frontend), gRPC between internal services.

## Pitfalls

> [!PITFALL] RPC in REST clothing
> Calling any JSON-over-HTTP API "RESTful" while using `POST /getUser`.

> [!PITFALL] Renumbering protobuf fields
> Changing protobuf field numbers, which silently corrupts data between old and new versions.

> [!PITFALL] Unguarded GraphQL
> Adopting GraphQL without guarding query cost or solving N+1.

> [!DEEP] Under the hood of each style
> - **Richardson maturity model**: level 0 = one endpoint, RPC over POST; level 1 = resources; level 2 = HTTP verbs and status codes (where most "REST" APIs stop); level 3 = hypermedia (HATEOAS). Roy Fielding's 2000 dissertation defines REST; he has said APIs without hypermedia are not REST.
> - **Protobuf wire format**: each field is a tag = (field_number << 3) | wire_type, followed by a varint, fixed 32/64-bit value, or length-delimited bytes. Negative `int32/int64` values always take 10 bytes; use `sint32/sint64` (zigzag encoding) for fields that are often negative. Field numbers 1-15 fit in a one-byte tag, so give them to frequent fields.
> - **Why browsers cannot speak gRPC**: gRPC sends its status (`grpc-status`, `grpc-message`) in HTTP/2 trailers, and browser fetch APIs do not expose trailers or full frame control. gRPC-Web (and Buf's Connect protocol) move the status into the body so a plain fetch works, usually via an Envoy translation.
> - **gRPC load balancing**: because calls multiplex on long-lived connections, many teams use client-side balancing (the client resolves all backends and spreads calls, with health checks) or a service-mesh sidecar, and set `MAX_CONNECTION_AGE` on servers so connections are periodically recycled and rebalanced.
> - **GraphQL at scale**: persisted queries (the client sends a hash of a pre-registered query) shrink requests, allow GET + CDN caching, and block arbitrary queries. Federation (Apollo) composes one supergraph from many service subgraphs.

### Interview angle

> [!INTERVIEW]
> "REST vs gRPC vs GraphQL, which would you choose?" Answer by context: public API for third parties (REST), internal high-throughput calls (gRPC), mobile and web clients with different data needs (GraphQL). Follow-ups: pagination strategies, API versioning, and idempotency.

> [!REMEMBER]
> - REST = resources + verbs + status codes; cursor pagination for feeds; additive versioning.
> - gRPC = protobuf over HTTP/2, never reuse field numbers, needs L7 or client-side balancing.
> - GraphQL = client-shaped queries; solve N+1 with DataLoader and limit query cost.

### Check yourself
- What are the core REST constraints? :: Client-server, stateless, cacheable, uniform interface, layered system (plus optional code-on-demand).
- Why is cursor pagination preferred over offset for feeds? :: It stays consistent when items are inserted or deleted and avoids scanning skipped rows on deep pages.
- How does protobuf stay backward compatible? :: Fields are identified by number; adding fields is safe, unknown fields are ignored, and numbers are never reused (mark removed ones reserved).
- What is the GraphQL N+1 problem and its fix? :: Per-item resolvers issue one query per parent item; batch them with a DataLoader into a single query.
- Why does gRPC need an L7 load balancer? :: It multiplexes calls over long-lived HTTP/2 connections, so L4 balancing pins all calls on a connection to one backend.

### Flashcards
- REST resource naming :: Plural nouns in URLs with HTTP verbs expressing the action, e.g. POST /orders.
- Offset vs cursor pagination :: Offset uses skip counts (simple, unstable, slow deep); cursor uses an opaque position marker (stable, efficient).
- gRPC :: RPC framework using protobuf over HTTP/2, with code generation, deadlines, and four streaming modes.
- gRPC call types :: Unary, server streaming, client streaming, bidirectional streaming.
- gRPC in browsers :: Not natively supported; requires gRPC-Web and a translating proxy.
- GraphQL over-fetching fix :: Client specifies exactly the fields it needs in one query.
- GraphQL abuse protection :: Query depth limits, complexity scoring, timeouts, and persisted (allowlisted) queries.

# Authentication: sessions, cookies, JWT, OAuth 2.0, OIDC, SSO
<!-- mins: 14 | tags: security, auth, cookies, jwt, oauth, oidc, sso -->

> [!TLDR]
> Because HTTP is stateless, every request must prove who sent it: either an opaque session ID in a hardened cookie (simple, instantly revocable) or a signed self-contained JWT (stateless, hard to revoke). OAuth 2.0 lets an app act on your behalf with a scoped token instead of your password (authorization code + PKCE); OIDC adds an ID token so the app also learns who you are, and SSO reuses one IdP session across apps.

> [!DEF] Authentication vs authorisation
> Authentication (authN) establishes who is making a request, for example by checking a password or token; authorisation (authZ) then decides what that identity is allowed to do.

> [!DEF] HTTP cookie
> A small name=value item a server asks the browser to store via a Set-Cookie header; the browser then attaches it automatically to every later request to that site, which is how a stateless protocol remembers a login.

> [!DEF] Server-side session
> Login state kept on the server (in memory, Redis or a database) under a random, unguessable session ID; the client holds only that ID, usually in a cookie, and the server looks it up on each request.

> [!DEF] JSON Web Token (JWT)
> A compact, self-contained token made of three Base64url parts, header.payload.signature, where the payload holds claims (user ID, expiry, scopes) and the signature lets any holder of the right key verify they were not altered, without a database lookup.

## The problem

HTTP is stateless, so every request must somehow prove who is making it. Two separate questions:

- Authentication (authN): who are you?
- Authorisation (authZ): what are you allowed to do?

This lesson covers how a login is remembered across requests, and how one service can let another act on a user's behalf.

> [!ANALOGY]
> A session cookie is a cloakroom ticket: a meaningless number, and the cloakroom (server) holds your coat (state). A JWT is a signed passport: everything is written on it and anyone who trusts the issuer can read it, but you cannot cancel it until it expires.

## Server-side sessions with cookies

1. User submits username and password over HTTPS.
2. Server verifies, creates a session record in a store (Redis or a database): `sess_8f3a -> {user_id: 42, expires: ...}`.
3. Server responds with `Set-Cookie: sid=sess_8f3a; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`.
4. The browser automatically attaches `Cookie: sid=sess_8f3a` to later requests; the server looks up the session.

Pros: the cookie is an opaque random ID, revocation is instant (delete the record), and the session can hold any data. Cons: a lookup per request, and a shared session store is needed when you have many servers.

### Cookie attributes

| Attribute | Effect |
|---|---|
| `HttpOnly` | JavaScript cannot read the cookie; limits damage from XSS |
| `Secure` | Sent only over HTTPS |
| `SameSite=Strict` | Never sent on cross-site requests |
| `SameSite=Lax` | Sent on top-level cross-site navigations using GET, not on cross-site POSTs or sub-requests; browser default when unspecified (Chrome) |
| `SameSite=None` | Sent on all cross-site requests; requires `Secure` |
| `Domain`, `Path` | Scope of the cookie |
| `Max-Age` / `Expires` | Persistent cookie lifetime; without them it is a session cookie |

Also rotate the session ID at login, to prevent session fixation.

## JWT (JSON Web Token)

A JWT is a self-contained, signed token: `header.payload.signature`, each part Base64url-encoded.

```text
Header:   {"alg":"RS256","typ":"JWT","kid":"key-2026-01"}
Payload:  {"iss":"https://auth.example.com","sub":"42","aud":"orders-api",
           "exp":1765260000,"iat":1765259100,"scope":"orders:read"}
Signature: RS256 signature over base64url(header) + "." + base64url(payload)
```

```diagram
{"type":"stack","title":"Anatomy of a JWT","layers":[
 {"label":"Header","sub":"alg, typ, kid","tag":"part 1"},
 {"label":"Payload (claims)","sub":"iss, sub, aud, exp, scope","tag":"part 2"},
 {"label":"Signature","sub":"sign(part1 + '.' + part2)","tag":"part 3","hl":true}],
 "side":[{"label":"Base64url only: readable by anyone","from":0,"to":1}],
 "caption":"The signature gives integrity, not secrecy: never put secrets in the payload."}
```

The server verifies the signature and reads the claims without any database lookup. This makes JWTs attractive for stateless services and microservices.

- HS256: HMAC with a shared secret. Every verifier can also mint tokens.
- RS256 / ES256: the auth server signs with a private key; services verify with the public key (often fetched from a JWKS endpoint). Preferred when many services verify.

### JWT pitfalls

> [!PITFALL] Signed is not encrypted
> Anyone can Base64-decode the payload. Never put secrets or sensitive personal data in it.

> [!PITFALL] No easy revocation
> A stolen token is valid until `exp`. Mitigate with short-lived access tokens (5 to 15 minutes) plus refresh tokens that can be revoked, or a denylist (which reintroduces state).

> [!PITFALL] Algorithm confusion
> `alg: none` and algorithm confusion: libraries that trust the header's `alg` can be tricked into skipping verification, or into verifying an HS256 token using the RS256 public key as the HMAC secret. Always pin the expected algorithm.

- Not validating `exp`, `iss`, and `aud`: a token issued for another service may be accepted.
- Storing in `localStorage`: readable by any XSS. An `HttpOnly` cookie is safer (then CSRF defences are needed).
- Size: JWTs sent on every request can be large.

```diagram
{"type":"compare","title":"Sessions vs JWT","cols":[
 {"title":"Server-side session","points":["Opaque random ID in a cookie","Lookup in Redis/DB per request","Delete the record = instant logout","Shared store needed across servers"],"verdict":"Simple, revocable, stateful"},
 {"title":"JWT access token","points":["Claims + signature in the token","Verified locally with a public key","Valid until exp, even if stolen","Easy across many services"],"verdict":"Stateless, hard to revoke","hl":true}]}
```

> [!KEY]
> Sessions vs JWT in one line: sessions are simple, revocable, and stateful; JWTs are stateless and easy to verify across services, but hard to revoke.

## OAuth 2.0: delegated authorisation

> [!DEF] OAuth 2.0
> An authorisation framework that lets a user grant an application limited, revocable access to their data on another service by issuing it a scoped access token, so the application never sees the user's password.
> *Example:* letting a printing app read, but not delete, your Google Photos.

The problem: a photo-printing app wants to read your Google Photos. You should not give it your Google password. OAuth lets you grant a limited, revocable token instead.

Roles:

- Resource owner: you.
- Client: the printing app.
- Authorization server: Google's login and consent service; issues tokens.
- Resource server: the Google Photos API; accepts access tokens.

### Authorization code flow with PKCE

```text
1. Client creates code_verifier (random string) and
   code_challenge = BASE64URL(SHA256(code_verifier)).
2. Browser is redirected to the authorization server:
   GET /authorize?response_type=code&client_id=printapp
       &redirect_uri=https://printapp.com/cb&scope=photos.read
       &state=xyz123&code_challenge=...&code_challenge_method=S256
3. User logs in at Google and approves the requested scope.
4. Redirect back: https://printapp.com/cb?code=AUTH_CODE&state=xyz123
   Client checks state matches (prevents CSRF on the callback).
5. Client back-channel request:
   POST /token  code=AUTH_CODE, code_verifier=..., redirect_uri=...,
               (client_secret if it is a confidential server-side client)
6. Authorization server checks SHA256(code_verifier) == code_challenge,
   returns access_token (+ refresh_token, + id_token with OIDC).
7. Client calls the Photos API with Authorization: Bearer <access_token>.
```

```diagram
{"type":"sequence","title":"Authorization code flow with PKCE","actors":["User + browser","App","Auth server","API"],"gap":120,"reveal":true,"messages":[
 {"from":"App","to":"App","label":"verifier, challenge","why":"The app makes a random code_verifier and challenge = BASE64URL(SHA256(verifier)). The verifier stays secret inside the app."},
 {"from":"App","to":"User + browser","label":"redirect /authorize","why":"Carries client_id, redirect_uri, scope, state, and the code_challenge (not the verifier)."},
 {"from":"User + browser","to":"Auth server","label":"log in + consent","why":"The password is typed only at the auth server, never into the app."},
 {"from":"Auth server","to":"User + browser","label":"redirect ?code&state","why":"A short-lived, one-time code travels through the browser. The app checks state matches what it sent (anti-CSRF)."},
 {"from":"User + browser","to":"App","label":"code arrives at /cb","why":"Delivered to the registered redirect URI."},
 {"from":"App","to":"Auth server","label":"POST /token code + verifier","hl":true,"why":"Back channel. The server checks SHA256(verifier) == challenge, so a thief holding only the code cannot redeem it."},
 {"from":"Auth server","to":"App","label":"access (+ refresh, id) token","why":"Tokens never appear in a URL. With OIDC, an id_token says who the user is."},
 {"from":"App","to":"API","label":"Bearer access_token","why":"The API validates signature, exp, aud and scope, then serves only what the scope allows."}]}
```

> [!WHY] Why the code exchange step
> The access token never travels through the browser's URL (history, logs, referrers). Only a short-lived, one-time code does.

> [!WHY] Why PKCE
> Mobile apps and single-page apps cannot keep a client secret. If an attacker intercepts the code (e.g. a malicious app registered for the same redirect scheme), they still cannot redeem it without the `code_verifier`, which never left the legitimate client. PKCE is now recommended for all clients.

Other flows:

- Client credentials: machine-to-machine, no user; a service authenticates with its own ID and secret.
- Device authorization: TVs and CLIs show a code you enter on your phone.
- Implicit flow (token directly in the URL) and password grant: deprecated.

Refresh tokens are long-lived and used only at the token endpoint to get new access tokens. Rotate them on use and revoke on logout.

## OpenID Connect (OIDC): authentication on top of OAuth

> [!DEF] OpenID Connect (OIDC)
> An identity layer on top of OAuth 2.0: alongside the access token, the authorisation server returns an ID token, a signed JWT stating who the user is, so apps can implement "Sign in with ..." logins.

> [!PITFALL] Access token is not identity
> OAuth answers "may this app access the photos?", not "who is the user?". Using an access token as proof of identity is a known mistake.

OIDC adds identity: request scope `openid` (plus `profile`, `email`), and the token response includes an ID token, a JWT with claims like `sub` (stable user ID), `iss`, `aud` (your client ID), `exp`, and `nonce`. The client validates it and now knows who logged in. A `/userinfo` endpoint returns more profile data. "Sign in with Google" is OIDC.

## SSO

> [!DEF] Single sign-on (SSO)
> An arrangement in which many applications delegate login to one shared identity provider (IdP), so a user who has signed in once can open the other applications without entering credentials again.

Single sign-on: log in once at an identity provider (IdP) such as Okta, Entra ID, or Google, and access many applications without logging in again.

How it works: each app redirects unauthenticated users to the IdP. The first time, the user logs in and the IdP sets its own session cookie. For the next app, the IdP sees that cookie and immediately redirects back with a fresh code or assertion. Each app then creates its own local session.

Protocols: OIDC (modern, JSON/JWT) and SAML 2.0 (older, XML assertions, common in enterprise).

## Pitfalls

> [!PITFALL] AuthN vs authZ
> Confusing authentication with authorisation; using OAuth access tokens as login proof without OIDC.

> [!PITFALL] Sloppy callbacks
> Skipping `state` (callback CSRF) or not validating `redirect_uri` exactly (open redirect leading to code theft).

> [!PITFALL] Immortal JWTs
> Long-lived JWTs without a revocation story.

> [!DEEP] Modern token hygiene: rotation, sender-constraining, BFF, passkeys
> - **Refresh token rotation with reuse detection**: every refresh returns a new refresh token and invalidates the old one. If an old one is ever presented again, someone stole it, so the server revokes the whole token family and forces re-login.
> - **Bearer vs sender-constrained tokens**: a bearer token works for whoever holds it. DPoP (RFC 9449) binds a token to a key pair held by the client: every request carries a fresh signed proof (method, URL, timestamp), so a token copied from logs is useless. mTLS-bound tokens (RFC 8705) do the same with client certificates.
> - **OAuth 2.1** (draft consolidating best practice, RFC 9700 security BCP): PKCE required for all clients, implicit and password grants removed, exact redirect URI matching, refresh tokens sender-constrained or rotated.
> - **Backend-for-frontend (BFF)**: for SPAs, keep OAuth tokens on a small server and give the browser only an `HttpOnly; Secure; SameSite` session cookie, so XSS cannot exfiltrate tokens. This is now the recommended pattern for high-value browser apps.
> - **Passkeys (WebAuthn/FIDO2)**: the device holds a private key per site; login is a signature over a server challenge, bound to the origin, so phishing sites cannot reuse it and there is no shared secret to leak. They replace passwords, not OAuth/OIDC, which still carry the result between services.
> - **JWT key rotation**: the `kid` header selects a key from the issuer's JWKS; publish the new key before signing with it and keep the old one until all tokens signed with it expire.

### Interview angle

> [!INTERVIEW]
> "Sessions vs JWT?", "walk me through OAuth", "what does PKCE protect against?", "how does SSO work?". For design rounds: an API gateway validates JWTs (signature, exp, aud) at the edge, services trust gateway-propagated identity or re-verify, and short access tokens are paired with revocable refresh tokens.

> [!REMEMBER]
> - Session cookie = opaque ID + server state (HttpOnly, Secure, SameSite); JWT = signed claims, hard to revoke.
> - OAuth authorization code + PKCE: code via browser, tokens via back channel, verifier proves the redeemer.
> - OAuth = access (authZ); OIDC ID token = identity (authN); SSO = shared IdP session.

### Check yourself
- What do HttpOnly, Secure, and SameSite=Lax each do? :: HttpOnly blocks JavaScript access; Secure sends only over HTTPS; Lax withholds the cookie on cross-site subrequests and POSTs but allows top-level GET navigations.
- Why is a JWT hard to revoke, and how is this mitigated? :: Servers verify it statelessly until exp; use short-lived access tokens with revocable refresh tokens, or a denylist.
- What attack does PKCE prevent? :: Authorization code interception: a stolen code cannot be redeemed without the code_verifier held only by the legitimate client.
- What does OIDC add to OAuth 2.0? :: Authentication: an ID token (JWT) with the user's identity claims, plus the userinfo endpoint and openid scope.
- What is the purpose of the state parameter in OAuth? :: Ties the callback to the request the client started, preventing CSRF on the redirect endpoint.

### Flashcards
- Authentication vs authorisation :: AuthN establishes identity; authZ decides what that identity may do.
- JWT structure :: Base64url header.payload.signature; signed (integrity), not encrypted.
- HS256 vs RS256 :: HS256 uses a shared HMAC secret; RS256 signs with a private key and verifies with a public key.
- JWT algorithm confusion :: Attacker switches alg (to none, or RS256 to HS256) so a naive verifier accepts a forged token; always pin the algorithm.
- OAuth 2.0 roles :: Resource owner, client, authorization server, resource server.
- PKCE code_challenge :: BASE64URL(SHA256(code_verifier)), sent in the authorize request; verifier sent at token exchange.
- Client credentials flow :: OAuth flow for machine-to-machine access with no user involved.
- SSO mechanism :: Apps redirect to a shared IdP; the IdP's own session cookie lets later apps get tokens without re-login.

# Web security: SOP, CORS, CSRF, XSS, injection, SSRF, OWASP
<!-- mins: 15 | tags: security, cors, csrf, xss, sql-injection, ssrf, owasp -->

> [!TLDR]
> Browsers isolate sites with the same-origin policy, which blocks reading other origins but not sending to them; CORS is the server's opt-in to let another origin read. CSRF abuses auto-attached cookies (fix: SameSite, tokens), XSS runs attacker script inside your origin (fix: contextual encoding, CSP), injection mixes data into code (fix: parameterised queries), and SSRF makes your server fetch internal URLs (fix: allowlists, block private IPs).

> [!DEF] Same-origin policy (SOP)
> The browser's core security rule that a page's scripts may read data only from the same origin, where an origin is the combination of scheme, host and port (https://app.com:443); requests to other origins may still be sent, but their responses cannot be read.

> [!DEF] Cross-origin resource sharing (CORS)
> A mechanism by which a server, using Access-Control-Allow-* response headers, tells browsers that scripts from specific other origins may read its responses, selectively relaxing the same-origin policy.

> [!DEF] Cross-site request forgery (CSRF)
> An attack in which a malicious site makes the victim's browser send a state-changing request to another site where the victim is logged in, relying on the browser attaching that site's cookies automatically.

> [!DEF] Cross-site scripting (XSS)
> An attack in which an attacker gets their JavaScript to run inside a trusted site's pages, usually by injecting it through input the site displays without proper escaping, so it executes with that site's privileges.

## The problem

A browser runs code from many websites at once and holds your cookies for all of them. Without rules, a malicious page could read your bank account page. Servers, meanwhile, take input from anyone on the internet. Most web vulnerabilities come down to one of two mistakes: trusting input, or trusting the browser to send only what you intended.

## Same-origin policy (SOP)

An origin is the triple (scheme, host, port). `https://app.com:443` and `https://api.app.com` are different origins; so are `http://app.com` and `https://app.com`.

> [!KEY] SOP restricts reading, not sending
> A script from one origin can send many requests to another origin (form posts, image loads, fetch), but it cannot read the responses or access the other origin's DOM and storage. That gap is why CSRF exists.

## CORS: controlled relaxation of SOP

Your frontend at `https://app.com` legitimately needs to read JSON from `https://api.app.com`. CORS lets the server opt in:

```text
Request:   Origin: https://app.com
Response:  Access-Control-Allow-Origin: https://app.com
```

Simple requests (GET, HEAD, or POST with form-like content types and no custom headers) are sent directly; the browser then decides whether JavaScript may read the response.

Other requests (PUT, DELETE, `Content-Type: application/json`, or custom headers like `Authorization`) trigger a preflight:

```text
OPTIONS /orders
Origin: https://app.com
Access-Control-Request-Method: DELETE
Access-Control-Request-Headers: authorization

204 No Content
Access-Control-Allow-Origin: https://app.com
Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Allow-Headers: authorization
Access-Control-Max-Age: 600
```

Only if the preflight passes does the browser send the real request. For requests with cookies, the server must send `Access-Control-Allow-Credentials: true`, and `Access-Control-Allow-Origin` cannot be `*`.

```diagram
{"type":"sequence","title":"CORS preflight for DELETE with Authorization","actors":["app.com script","Browser","api.app.com"],"gap":170,"reveal":true,"messages":[
 {"from":"app.com script","to":"Browser","label":"fetch(DELETE, auth header)","why":"Cross-origin, non-simple method and a custom header: the browser will not send it blindly."},
 {"from":"Browser","to":"api.app.com","label":"OPTIONS + Origin, Req-Method","why":"Preflight: 'would you accept DELETE with an authorization header from https://app.com?' No body, no cookies."},
 {"from":"api.app.com","to":"Browser","label":"204 Allow-Origin, Methods","hl":true,"why":"The server opts in for this origin, method and header, and says the answer may be cached for 600 s."},
 {"from":"Browser","to":"api.app.com","label":"DELETE /orders/9","why":"Only now is the real request sent."},
 {"from":"api.app.com","to":"Browser","label":"200 + Allow-Origin","why":"The real response must also carry Access-Control-Allow-Origin."},
 {"from":"Browser","to":"app.com script","label":"response readable","why":"The browser lets the script read it. Without the headers, the script would get a CORS error."}]}
```

> [!KEY] CORS protects users, not servers
> CORS is enforced by browsers to protect users. It is not a server-side access control; curl and attacker servers ignore it. Reflecting any `Origin` back with credentials allowed is a serious misconfiguration.

## CSRF (cross-site request forgery)

The attacker's page makes your browser send a state-changing request to a site where you are logged in; the browser attaches your cookies automatically.

```diagram
{"type":"sequence","title":"A CSRF attack (cookie without SameSite)","actors":["Victim browser","evil.com","bank.com"],"gap":170,"reveal":true,"messages":[
 {"from":"Victim browser","to":"bank.com","label":"log in → Set-Cookie: sid","why":"Earlier, the victim logged into the bank. The session cookie sits in the browser."},
 {"from":"Victim browser","to":"evil.com","label":"visit evil page","why":"The victim opens a link or ad."},
 {"from":"evil.com","to":"Victim browser","label":"auto-submitting form","why":"The page contains a hidden form targeting bank.com/transfer."},
 {"from":"Victim browser","to":"bank.com","label":"POST /transfer  Cookie: sid","hl":true,"why":"The browser attaches bank.com's cookie automatically. The bank sees a valid session."},
 {"note":"Transfer done. evil.com cannot read the reply, and does not need to.","over":["evil.com","bank.com"],"why":"SameSite=Lax/Strict, CSRF tokens or Origin checks would have stopped the cookie or the request."}]}
```

```text
<form action="https://bank.com/transfer" method="POST">
  <input name="to" value="attacker"><input name="amount" value="10000">
</form>
<script>document.forms[0].submit()</script>
```

The attacker cannot read the response, but the transfer happens. Defences:

- SameSite cookies (Lax or Strict): the session cookie is not sent on cross-site POSTs. The main modern defence.
- CSRF tokens: a random per-session token embedded in forms and checked by the server; the attacker's page cannot read it (SOP). Double-submit cookie is a stateless variant.
- Verify the `Origin` or `Referer` header on state-changing requests.
- Never change state with GET.

APIs authenticated only by an `Authorization` header (not cookies) are not CSRF-prone, because browsers do not attach that header automatically.

## XSS (cross-site scripting)

The attacker gets their JavaScript to run in your site's origin. It can then read the DOM, act as the user, and steal tokens not protected by HttpOnly.

- Stored XSS: malicious script saved in the database (a comment like `<script>fetch('https://evil.com?c='+document.cookie)</script>`) and served to every viewer.
- Reflected XSS: script in a URL parameter echoed into the page, e.g. `/search?q=<script>...</script>`, delivered via a crafted link.
- DOM-based XSS: purely client-side; JavaScript takes data from `location.hash` or similar and writes it into `innerHTML`.

```diagram
{"type":"sequence","title":"Stored XSS","actors":["Attacker","shop.com","Victim browser"],"gap":170,"reveal":true,"messages":[
 {"from":"Attacker","to":"shop.com","label":"comment: <script>…</script>","why":"The server stores the comment without sanitising it."},
 {"from":"Victim browser","to":"shop.com","label":"GET /product/7","why":"Any user views the product page."},
 {"from":"shop.com","to":"Victim browser","label":"HTML with the raw comment","why":"The comment is inserted without HTML encoding, so the browser parses it as code."},
 {"from":"Victim browser","to":"Victim browser","label":"script runs as shop.com","hl":true,"why":"Same origin as the site: it can read the DOM, call APIs with the victim's cookies, read non-HttpOnly tokens."},
 {"from":"Victim browser","to":"Attacker","label":"stolen data","style":"dashed","why":"Exfiltration. Output encoding would have rendered the comment as text; CSP would have blocked the inline script."}]}
```

Defences:

> [!DEF] Content Security Policy (CSP)
> A response header in which a site lists which sources of scripts, styles, frames and other resources the browser may load or run for that page; anything not allowed is blocked, which limits the damage of injected code.

- Contextual output encoding: escape for the context (HTML body, attribute, JavaScript, URL). Modern frameworks (React, Angular) escape by default; risky escape hatches like `dangerouslySetInnerHTML` bypass that.
- Sanitise any HTML you must allow, with a vetted library (DOMPurify).
- Content Security Policy: `Content-Security-Policy: script-src 'self'` blocks inline and third-party scripts, limiting damage.
- HttpOnly cookies so scripts cannot steal the session.

## SQL injection

> [!DEF] SQL injection
> An attack in which user input is pasted into a SQL query string and changes the query's structure, letting the attacker read or modify data or bypass login; prevented by passing input as separate parameters, never as SQL text.

User input is concatenated into a query and changes its structure:

```sql
-- code: "SELECT * FROM users WHERE name = '" + name + "' AND pw = '" + pw + "'"
-- input name: admin' --
SELECT * FROM users WHERE name = 'admin' --' AND pw = '...'
-- everything after -- is a comment: logged in as admin without a password
```

Fix: parameterised queries (prepared statements), where the query structure is fixed and input is sent separately as data:

```python
cursor.execute("SELECT * FROM users WHERE name = %s", (name,))  # driver sends name as a value, never as SQL
```

Also: least-privilege database accounts, allowlists for identifiers that cannot be parameterised (column names in ORDER BY). The same idea applies to command injection, LDAP injection, and NoSQL injection.

## SSRF (server-side request forgery)

> [!DEF] Server-side request forgery (SSRF)
> An attack in which a server that fetches URLs supplied by users is tricked into requesting internal addresses (metadata endpoints, admin services) that the attacker cannot reach directly, then leaking the result or acting on it.

A feature fetches a URL supplied by the user (link previews, webhooks, "import from URL"). The attacker supplies an internal URL instead:

```text
POST /preview  {"url": "http://169.254.169.254/latest/meta-data/iam/security-credentials/"}
```

The server, which sits inside the network, fetches cloud metadata and leaks credentials. This was the core of the 2019 Capital One breach.

```diagram
{"type":"flow","title":"SSRF: the server becomes the attacker's proxy","gap":[180,90],"nodes":[
 {"id":"a","label":"Attacker","kind":"actor","col":0,"row":0},
 {"id":"app","label":"Preview service","sub":"fetches any URL","col":1,"row":0,"hl":true},
 {"id":"md","label":"169.254.169.254","sub":"cloud metadata","kind":"store","col":2,"row":0},
 {"id":"db","label":"Internal admin API","sub":"no auth inside VPC","kind":"external","col":2,"row":1}],
 "edges":[{"from":"a","to":"app","label":"url=http://169.254…"},{"from":"app","to":"md","label":"GET creds"},{"from":"app","to":"db","style":"dashed"},{"from":"app","to":"a","label":"leaked keys","bend":40,"hl":true}],
 "groups":[{"label":"Inside the network","nodes":["app","md","db"]}],
 "caption":"The firewall trusts the server, so the attacker borrows the server's network position."}
```

Defences: allowlist destinations where possible; resolve DNS and block private, loopback, and link-local ranges, checking the resolved IP at connect time (to defeat DNS rebinding); disable redirects or re-check them; use IMDSv2 on AWS (requires a session token header); run fetchers in an isolated network segment.

## Clickjacking

The attacker loads your site in an invisible iframe over a decoy button; the user's click lands on your "Delete account" button. Defence: forbid framing with `Content-Security-Policy: frame-ancestors 'none'` (or `'self'`) or the older `X-Frame-Options: DENY`.

## Rate limiting and DDoS basics

Rate limiting protects against brute-force logins, scraping, and overload. Common algorithms: token bucket (allows bursts up to bucket size, refills at a steady rate), leaky bucket, fixed window, and sliding window. Key by user, API key, or IP; return 429 with `Retry-After`. In a fleet, keep counters in a shared store like Redis.

DDoS types:

- Volumetric: flood bandwidth (often via UDP amplification, e.g. DNS or memcached reflection).
- Protocol: exhaust state tables (SYN floods).
- Application layer (L7): expensive-looking legitimate requests (search, login).

Mitigations: absorb with anycast CDN or scrubbing services (Cloudflare, AWS Shield), SYN cookies, WAF rules and bot detection, rate limits, caching, and autoscaling with sensible caps.

## OWASP Top 10

The standard awareness list of web application risk categories. The 2021 edition, still widely quoted in interviews:

1. Broken Access Control (e.g. IDOR: changing `/orders/981` to `/orders/982` shows someone else's order)
2. Cryptographic Failures
3. Injection (SQL, command, and XSS)
4. Insecure Design
5. Security Misconfiguration
6. Vulnerable and Outdated Components
7. Identification and Authentication Failures
8. Software and Data Integrity Failures
9. Security Logging and Monitoring Failures
10. Server-Side Request Forgery

The 2025 edition keeps Broken Access Control at number 1 (now absorbing SSRF), moves Security Misconfiguration to 2, and adds Software Supply Chain Failures (3) and Mishandling of Exceptional Conditions (10).

## Pitfalls

> [!PITFALL] "We enabled CORS, so the API is protected"
> CORS restricts browsers reading responses; it is not authentication.

> [!PITFALL] Blacklists
> Relying on input blacklists instead of parameterisation and output encoding.

> [!PITFALL] Hidden IDs
> Hiding IDs instead of checking authorisation on every object access.

> [!DEEP] Browser security mechanisms experts reach for
> - **Same-site vs same-origin**: SameSite cookies use "site" = scheme + registrable domain (eTLD+1, via the Public Suffix List). `a.example.com` and `b.example.com` are same-site, so a compromised or taken-over subdomain (dangling CNAME to a deleted cloud bucket) can mount CSRF that SameSite does not stop.
> - **Lax-by-default caveat**: Chrome treats cookies without a SameSite attribute as Lax but, for compatibility, still sends cookies set in the last 2 minutes on top-level cross-site POSTs ("Lax+POST"). Set SameSite explicitly.
> - **Fetch Metadata**: browsers send `Sec-Fetch-Site` (same-origin / same-site / cross-site / none), `Sec-Fetch-Mode` and `Sec-Fetch-Dest`. A tiny server-side "resource isolation policy" that rejects cross-site non-navigation requests blocks CSRF, XSSI and many cross-site leaks in a few lines.
> - **Strict CSP**: allowlists of hosts are routinely bypassed (JSONP endpoints, script gadgets on CDNs). Google's guidance is nonce- or hash-based CSP with `'strict-dynamic'`: `script-src 'nonce-r4nd0m' 'strict-dynamic'; object-src 'none'; base-uri 'none'`. **Trusted Types** (`require-trusted-types-for 'script'`) make DOM sinks like `innerHTML` reject plain strings, killing DOM XSS by construction.
> - **DNS rebinding**: a hostname first resolves to the attacker's server, then (TTL 0) to `127.0.0.1` or an internal IP, so the attacker's page becomes "same-origin" with an internal service. Defences: validate the `Host` header, require auth even on localhost services, and Private Network Access preflights in Chrome.
> - **SSRF parser tricks**: `http://169.254.169.254.nip.io`, decimal IPs (`http://2852039166`), IPv6-mapped addresses, and redirects all bypass naive string checks. Resolve, then check the actual connected IP.

### Interview angle

> [!INTERVIEW]
> Expect "explain CORS and preflight", "CSRF vs XSS", "how do you prevent SQL injection?", and in design rounds "how would you protect this API?" (TLS, authN at gateway, per-object authZ checks, input validation, rate limiting, WAF, logging). Distinguish clearly: XSS runs attacker code in your origin; CSRF abuses the victim's cookies from another origin without reading anything.

> [!REMEMBER]
> - SOP blocks cross-origin reading, not sending; CORS is the server's opt-in for browsers to read.
> - CSRF = forged request riding your cookies (SameSite, tokens); XSS = attacker script in your origin (encode, CSP).
> - Parameterised queries stop SQL injection; allowlists + IP checks stop SSRF; check authZ on every object.

### Check yourself
- What does the same-origin policy actually restrict? :: Reading responses and accessing DOM or storage of another origin; it does not stop sending cross-origin requests.
- What triggers a CORS preflight? :: Non-simple requests: methods other than GET/HEAD/POST, non-form content types such as application/json, or custom headers like Authorization.
- How do SameSite cookies stop CSRF? :: The browser omits the session cookie on cross-site POSTs and subrequests, so the forged request arrives unauthenticated.
- What is the definitive fix for SQL injection? :: Parameterised queries (prepared statements), so input is always treated as data, never as SQL.
- Why is SSRF dangerous in the cloud? :: The server can reach internal services and the metadata endpoint (169.254.169.254) that may hand out credentials.

### Flashcards
- Origin :: The combination of scheme, host, and port.
- CORS credentials rule :: With Access-Control-Allow-Credentials: true, Access-Control-Allow-Origin must be an explicit origin, not *.
- CSRF :: Attacker site makes the victim's browser send an authenticated state-changing request using its automatically attached cookies.
- Three XSS types :: Stored (persisted payload), reflected (payload in the request echoed back), DOM-based (client-side JS writes untrusted data into the DOM).
- Content Security Policy :: Response header restricting where scripts and other resources may load from; mitigates XSS.
- Clickjacking defence :: CSP frame-ancestors (or X-Frame-Options: DENY) to forbid framing.
- IDOR :: Insecure direct object reference: accessing another user's object by changing an ID because authorisation is not checked.
- Token bucket :: Rate limiter where tokens refill at a fixed rate and each request spends one; allows bursts up to bucket capacity.

# Load balancers, proxies, API gateways, and CDNs
<!-- mins: 12 | tags: networks, load-balancing, proxy, api-gateway, cdn, system-design -->

> [!TLDR]
> The middle tier gives many servers one stable address. A reverse proxy acts for servers (a forward proxy acts for clients); an L4 load balancer spreads connections by IP and port, an L7 one parses HTTP and routes each request by path, header or cookie. API gateways add auth, quotas and transformation; CDNs are global fleets of caching reverse proxies that cut RTT by terminating close to users.

> [!DEF] Load balancer
> A server or service that receives incoming traffic at one address and spreads it across a pool of backend servers, skipping unhealthy ones, so the pool looks like a single, reliable server to clients.

> [!DEF] Reverse proxy vs forward proxy
> Both are intermediaries that forward requests on someone's behalf: a reverse proxy sits in front of servers and receives clients' requests for them (clients see only the proxy), while a forward proxy sits in front of clients and sends their requests out (servers see only the proxy).

> [!DEF] L4 vs L7 load balancing
> L4 (transport-layer) balancing chooses a backend per connection using only IP addresses and ports, without reading the data; L7 (application-layer) balancing parses each HTTP request and can route it by host, path, headers or cookies.

> [!DEF] API gateway
> A reverse proxy placed at the entry point of a set of backend APIs that, besides routing requests, centralises shared concerns such as authentication, rate limiting, request transformation and logging.

## The problem

One server cannot handle millions of users and will eventually fail. You run many servers, but clients should see one stable address. Something in the middle must spread traffic, skip dead servers, and often handle cross-cutting work like TLS and auth. That middle tier is made of load balancers, proxies, gateways, and CDNs.

## Forward proxy vs reverse proxy

Both are intermediaries that receive requests and make them on someone's behalf. The difference is whom they serve.

```text
Forward proxy (serves clients):
  [Client A]\
  [Client B]-->[Forward proxy]--> Internet --> any server
  [Client C]/
  Server sees the proxy's IP, not the clients'.

Reverse proxy (serves servers):
  any client --> Internet --> [Reverse proxy]-->[App server 1]
                                             \->[App server 2]
  Client sees the proxy's address, not the servers'.
```

> [!ANALOGY]
> A forward proxy is your personal assistant who makes calls for you, so the other side only sees the assistant's number. A reverse proxy is a company switchboard: you call one number and never learn which employee picked up.

Forward proxy uses: corporate egress filtering and logging, caching, bypassing geo restrictions, anonymity. The client is configured to use it.

Reverse proxy uses: load balancing, TLS termination, caching, compression, request buffering (shielding app servers from slow clients), hiding internal topology, and serving static files. Examples: Nginx, HAProxy, Envoy, Traefik. The client usually has no idea it exists.

## Load balancers: L4 vs L7

### L4 (transport layer)

Sees only IPs, ports, and protocol. It picks a backend when a connection starts and forwards all packets of that connection there, without looking at the content.

- Very fast, low overhead, protocol-agnostic (works for databases, MQTT, gaming over UDP).
- Can pass TLS through untouched (the backend terminates it).
- Implementations: NAT-based, or direct server return where responses bypass the balancer. Examples: AWS NLB, Linux IPVS, Google Maglev.
- Cannot route by URL, cannot see HTTP errors, and balances connections, not requests. One long-lived HTTP/2 or gRPC connection sticks to one backend.

### L7 (application layer)

Terminates the client connection, parses HTTP, then opens (or reuses) its own connection to a backend.

- Routes by host, path, header, cookie, or method: `/api/*` to the API pool, `/static/*` to a cache.
- Balances per request, so it handles HTTP/2 and gRPC correctly.
- Can terminate TLS, retry idempotent requests on another backend, inject headers (`X-Forwarded-For`, request IDs), compress, and enforce rate limits.
- Costs more CPU and adds a little latency; it must hold certificates. Examples: AWS ALB, Nginx, Envoy, HAProxy in HTTP mode.

Since the backend sees the L7 balancer's IP, the original client IP is passed in `X-Forwarded-For` (or the standard `Forwarded` header, or the PROXY protocol for L4).

```diagram
{"type":"flow","title":"A typical L4 → L7 stack","gap":[220,86],"nodes":[
 {"id":"c","label":"Clients","kind":"actor","col":0.5,"row":0},
 {"id":"l4","label":"L4 balancer","sub":"IP:port, per connection","col":0.5,"row":1},
 {"id":"a","label":"L7 proxy A","sub":"TLS, HTTP routing","col":0,"row":2,"hl":true},
 {"id":"b","label":"L7 proxy B","sub":"TLS, HTTP routing","col":1,"row":2},
 {"id":"api","label":"API pool","sub":"/api/*","col":0,"row":3},
 {"id":"web","label":"Static / web","sub":"/static/*","col":1,"row":3}],
 "edges":[{"from":"c","to":"l4","label":"TCP"},{"from":"l4","to":"a"},{"from":"l4","to":"b"},{"from":"a","to":"api","label":"per request"},{"from":"a","to":"web","style":"dashed"},{"from":"b","to":"api","style":"dashed"},{"from":"b","to":"web"}],
 "caption":"L4 spreads connections cheaply and scales the L7 tier; L7 reads each request and picks a service."}
```

```diagram
{"type":"compare","title":"L4 vs L7 load balancing","cols":[
 {"title":"L4","points":["Sees IPs and ports only","Picks a backend per connection","TLS passthrough possible","Any protocol, very fast"],"verdict":"Raw speed, non-HTTP"},
 {"title":"L7","points":["Parses HTTP: host, path, headers","Balances per request (gRPC-safe)","Terminates TLS, retries, rate limits","More CPU, holds certificates"],"verdict":"Smart HTTP routing","hl":true}]}
```

## Balancing algorithms

| Algorithm | Idea | Good for |
|---|---|---|
| Round robin | Next backend in turn | Similar servers, uniform requests |
| Weighted round robin | Proportional to capacity | Mixed instance sizes, canary releases |
| Least connections | Backend with fewest active connections | Long or variable request durations |
| Least response time / power of two choices | Pick two at random, take the less loaded | Large fleets, avoids herding |
| IP hash | Hash client IP to a backend | Crude stickiness |
| Consistent hashing | Hash a key onto a ring | Caches and shards, minimal remapping when servers change |

## Health checks and stickiness

> [!DEF] Health check
> A periodic probe a load balancer sends to each backend (for example GET /healthz every few seconds) to decide whether it should keep receiving traffic; backends that fail several in a row are taken out of rotation until they pass again.

Active health checks probe each backend (`GET /healthz` every few seconds) and remove it after N failures. Passive checks watch real traffic for errors and timeouts (outlier detection).

> [!KEY] Health endpoints
> A good health endpoint checks the app can actually serve, without failing just because a shared dependency hiccups (or every backend gets ejected at once).

> [!DEF] Sticky session (session affinity)
> A load-balancer setting that sends all requests from the same client to the same backend server, usually tracked with a cookie or a hash of the client IP.

> [!PITFALL] Sticky sessions
> Sticky sessions pin a user to one backend via a cookie. This is needed for in-memory sessions or WebSockets but causes uneven load and lost sessions on failure. Prefer stateless servers with a shared session store.

Connection draining: when removing a backend (deploys, scale-in), stop sending new requests but let in-flight ones finish.

## Avoiding the balancer as a single point of failure

- Run balancers in pairs with a floating virtual IP that moves on failure (VRRP, keepalived, gratuitous ARP).
- Use several balancer IPs behind DNS, or anycast the same IP from many locations.
- Managed cloud balancers are already distributed fleets behind the scenes.

A typical large-scale stack: GeoDNS or anycast picks a region; an L4 tier spreads traffic across an L7 tier; L7 routes to services.

## API gateway

An API gateway is a reverse proxy specialised for APIs, usually at the edge of a microservice system. On top of routing, it centralises:

- Authentication (validating JWTs or API keys) and coarse authorisation.
- Rate limiting and quotas per client.
- Request and response transformation, protocol translation (REST to gRPC).
- Aggregation: one client call fans out to several services.
- Observability: logging, metrics, tracing headers.

Examples: Kong, AWS API Gateway, Apigee, Envoy-based gateways. A backend-for-frontend (BFF) is a gateway tailored to one client type (mobile vs web). Risk: putting business logic in the gateway turns it into a bottleneck owned by everyone.

## CDN internals

> [!DEF] Point of presence (PoP)
> A CDN or network provider's data-centre site in a particular city, holding edge servers and connections to local internet providers, from which nearby users are served.

A CDN is a globally distributed fleet of reverse proxies with caches, in points of presence (PoPs) close to users.

1. Steering: the user reaches a nearby PoP via anycast (the same IP announced from every PoP, BGP delivers to the nearest) or via DNS returning a nearby PoP's IP.
2. Edge: TLS terminates at the PoP, which is close, so handshakes are cheap. On a cache hit, the response is served immediately.
3. On a miss, the edge asks a regional tier (origin shield) and only then the origin, collapsing simultaneous misses for the same object into one origin request (request coalescing).
4. Dynamic content benefits too: the edge keeps warm, persistent connections to the origin over optimised routes, avoiding fresh TCP and TLS handshakes over long distances.
5. Extras: DDoS absorption, WAF, image optimisation, and edge compute (running code at the PoP).

```diagram
{"type":"flow","title":"CDN request path","gap":[170,90],"nodes":[
 {"id":"u","label":"User in Chennai","kind":"actor","col":0,"row":0},
 {"id":"p","label":"Chennai PoP","sub":"anycast, TLS ends here","kind":"cache","col":1,"row":0,"hl":true},
 {"id":"s","label":"Origin shield","sub":"regional tier","kind":"cache","col":2,"row":0},
 {"id":"o","label":"Origin","sub":"Virginia","kind":"store","col":2,"row":1}],
 "edges":[{"from":"u","to":"p","label":"10 ms RTT"},{"from":"p","to":"s","label":"miss","style":"dashed"},{"from":"s","to":"o","label":"miss (coalesced)","style":"dashed"},{"from":"p","to":"u","label":"hit","bend":-30,"hl":true}],
 "caption":"Most requests end at the PoP; misses travel over warm, pooled connections and are collapsed at the shield."}
```

## Worked example: why a CDN cuts latency

User in Chennai, origin in Virginia, RTT about 230 ms. A cold HTTPS fetch needs TCP + TLS + request = 3 RTTs, about 690 ms. With a Chennai PoP at 10 ms RTT and a cache hit: 3 x 10 = 30 ms. Even on a miss, the edge-to-origin connection is already warm, so the user pays roughly 30 ms + 230 ms.

```diagram
{"type":"bars","title":"Cold HTTPS fetch, Chennai user","unit":"ms","items":[
 {"label":"Direct to Virginia","value":690},
 {"label":"CDN miss (warm origin link)","value":260},
 {"label":"CDN hit","value":30,"hl":true}]}
```

## Pitfalls

> [!PITFALL] gRPC behind L4
> Using an L4 balancer for gRPC and finding one backend at 100% while others idle.

> [!PITFALL] Trusting X-Forwarded-For
> Trusting `X-Forwarded-For` from the internet; only trust it from your own proxies.

> [!PITFALL] Deep health checks
> Health checks that call the database, ejecting every backend when the database blips.

> [!DEEP] How big balancers actually work
> - **Power of two choices**: assigning each request to a random server gives a maximum load of about \( \frac{\ln n}{\ln \ln n} \) on \( n \) servers (for \( n \) requests); picking two at random and choosing the less loaded drops it to about \( \frac{\ln \ln n}{\ln 2} \), an exponential improvement (Azar et al. 1994, Mitzenmacher 2001). It needs only stale, local load information, which is why Envoy and NGINX offer it.
> - **Maglev** (Google, NSDI 2016): a software L4 balancer on commodity Linux servers. Routers spread packets across Maglev machines with ECMP; each machine uses a consistent-hashing lookup table so every Maglev picks the same backend for a 5-tuple, and a backend change remaps only a small fraction of connections. Responses use direct server return, skipping the balancer.
> - **Retry storms**: if every layer retries 3 times, a 5-layer call tree can multiply load by \( 3^5 = 243 \) during an outage. Use retry budgets (e.g. retries ≤ 10-20% of requests), only retry idempotent calls, add jittered exponential backoff, and honour `Retry-After`.
> - **Outlier detection and panic thresholds**: Envoy ejects hosts with consecutive 5xx or high latency, but if too many hosts are ejected (above a "panic threshold"), it routes to all hosts anyway, since partial capacity beats none.
> - **Control planes**: modern proxies (Envoy) are configured dynamically over xDS APIs, so endpoints, routes and certificates change without restarts; service meshes are this pattern applied to every service-to-service hop.

### Interview angle

> [!INTERVIEW]
> System design rounds always include this tier. Be ready for "L4 vs L7?", "reverse proxy vs API gateway?", "how does the load balancer know a server is down?", "how do you avoid a single point of failure?", and "how does a CDN decide which PoP serves me?".

> [!REMEMBER]
> - Forward proxy acts for clients; reverse proxy acts for servers.
> - L4 = per connection, by IP/port; L7 = per request, by HTTP content (needed for gRPC).
> - CDN = anycast/DNS to a nearby PoP, TLS at the edge, shield + coalescing in front of the origin.

### Check yourself
- What is the core difference between a forward and a reverse proxy? :: A forward proxy acts for clients (servers see the proxy); a reverse proxy acts for servers (clients see the proxy).
- When would you choose an L4 over an L7 load balancer? :: For raw speed, non-HTTP protocols, or TLS passthrough when you do not need content-based routing.
- How does a backend learn the real client IP behind an L7 balancer? :: From the X-Forwarded-For (or Forwarded) header the balancer adds, or the PROXY protocol for L4.
- What does an API gateway add beyond a reverse proxy? :: API concerns: authentication, rate limiting and quotas, request transformation, aggregation, and API analytics.
- How does anycast route users to the nearest CDN PoP? :: Every PoP announces the same IP via BGP, so the internet's routing delivers packets to the topologically closest one.

### Flashcards
- L4 load balancer :: Balances by IP/port per connection without inspecting content; fast and protocol-agnostic.
- L7 load balancer :: Parses HTTP and routes per request by path, host, headers, or cookies; can terminate TLS and retry.
- Least connections :: Sends new work to the backend with the fewest active connections.
- Sticky sessions :: Pinning a client to one backend, usually via a cookie; simplifies state but unbalances load.
- Connection draining :: Stop routing new requests to a backend being removed while letting in-flight requests finish.
- Anycast :: One IP announced from many locations; BGP delivers each client to the nearest instance.
- Request coalescing :: A cache merges simultaneous misses for the same object into a single origin fetch.
- Backend-for-frontend :: An API gateway layer tailored to one client type, such as mobile or web.

# Network troubleshooting tools and performance basics
<!-- mins: 12 | tags: networks, debugging, ping, traceroute, dig, curl, tcpdump, latency -->

> [!TLDR]
> Debug networks bottom-up, one question per layer: does the name resolve (`dig`), is the host reachable (`ping`, `traceroute`), is the port open (`nc`, `ss`), does TLS succeed (`openssl s_client`), what does HTTP say (`curl -v`)? `tcpdump` is the ground truth when the tools disagree. Latency (distance and round trips), not bandwidth, is what makes most API calls slow.

> [!DEF] Throughput
> The rate of useful data actually delivered end to end (for example 40 Mbps), which is at most the bandwidth of the slowest link and is further limited by RTT, TCP windows, packet loss and server speed.

> [!DEF] Propagation delay
> The time a signal takes to physically travel the length of a link, distance divided by signal speed (about 200,000 km/s in fibre); it is fixed by geography and cannot be reduced by adding bandwidth.
> *Example:* 1,000 km of fibre adds about 5 ms each way.

> [!DEF] Packet capture
> Recording copies of the actual packets passing through a network interface, with tools such as tcpdump or Wireshark, so every header and payload can be inspected afterwards; it is the ground truth when other tools disagree.

> [!DEF] Connection refused vs connection timed out
> Two different connect failures: "refused" means the target host answered with a TCP reset because nothing listens on that port; "timed out" means no answer came at all, usually because a firewall or routing problem dropped the packets.

## The problem

"The site is slow" or "the service can't connect" are vague. Good engineers narrow the failure layer by layer: is it DNS, routing, the TCP connection, TLS, or the application? Each tool below answers one of those questions.

## The intuition: one tool per layer

```diagram
{"type":"stack","title":"Which tool answers which question","layers":[
 {"label":"HTTP: status, headers, where time goes","sub":"curl -v, curl -w","tag":"5"},
 {"label":"TLS: certificate, hostname, version","sub":"openssl s_client","tag":"4"},
 {"label":"TCP: is the port open and listening?","sub":"nc -zv, ss -tlnp","tag":"3","hl":true},
 {"label":"IP: is the host reachable, by which path?","sub":"ping, traceroute, mtr","tag":"2"},
 {"label":"DNS: does the name give the right IP?","sub":"dig, nslookup","tag":"1"}],
 "side":[{"label":"tcpdump / Wireshark see all of it","from":0,"to":4}],
 "caption":"Start at 1 and climb; the first layer that fails is where the problem lives."}
```

> [!KEY]
> Never debug "the network" as a whole. Ask one yes/no question per layer, bottom-up, and stop at the first "no".

## Latency, bandwidth, throughput

> [!ANALOGY] A water pipe
> Bandwidth is the width of the pipe (maximum rate). Latency is the length of the pipe (how long a drop takes to get through). Throughput is how much water actually arrives per second.

- Bandwidth: maximum data rate of a link, e.g. 1 Gbps.
- Latency: time for a bit to travel from sender to receiver. Components: propagation (distance at roughly 200,000 km/s in fibre), transmission (packet size / bandwidth), queuing (waiting in router buffers), and processing.
- RTT: round-trip time, there and back. Every handshake costs at least one RTT.
- Throughput: achieved data rate, limited by the bottleneck link, TCP windows (window / RTT), loss, and server speed.

$$
d_{\text{total}} = d_{\text{prop}} + d_{\text{trans}} + d_{\text{queue}} + d_{\text{proc}}, \qquad d_{\text{prop}} = \frac{D}{v}, \qquad d_{\text{trans}} = \frac{L}{R}
$$

Here \( D \) is the distance, \( v \) the signal speed in the medium (about \( 2 \times 10^8 \) m/s in fibre), \( L \) the packet size in bits and \( R \) the link rate in bits per second. Queuing delay \( d_{\text{queue}} \) is the only term that grows with load; processing \( d_{\text{proc}} \) is usually microseconds.

Worked example: Mumbai to London is about 7,200 km by great circle; fibre routes are longer. Propagation alone is at least 36 ms one way, 72 ms RTT, and real RTTs are around 110 to 130 ms. No amount of bandwidth reduces that; only moving data closer (CDNs, regional deployments) or cutting round trips (connection reuse, HTTP/3) does.

For small API calls latency dominates; for large downloads bandwidth dominates. A 10 KB response over 1 Gbps takes about 0.08 ms to transmit, but 100 ms to cross the world.

> [!KEY]
> Bandwidth is bought; latency is physics. To make small requests faster, cut distance (CDNs, regions) or cut round trips (keep-alive, TLS 1.3, HTTP/3).

## ping

> [!DEF] ping
> A command-line tool that sends ICMP echo requests to a host and times the echo replies, reporting reachability, round-trip time and packet loss.

```bash
ping -c 4 example.com
# 64 bytes from 93.184.216.34: icmp_seq=1 ttl=56 time=12.3 ms
```

Sends ICMP echo requests. Tells you: name resolves, host is reachable at the IP layer, RTT, jitter, and packet loss. No reply does not prove the host is down: many firewalls and cloud security groups block ICMP.

## traceroute / tracert / mtr

> [!DEF] Traceroute
> A tool that discovers the routers on the path to a host by sending probes with time-to-live 1, 2, 3, ... and recording which router reports each probe's expiry, along with the round-trip time to each hop.

```bash
traceroute example.com      # Linux/macOS: UDP probes by default
tracert example.com         # Windows: ICMP probes
mtr example.com             # continuous traceroute with per-hop loss stats
```

Sends probes with TTL 1, 2, 3, and so on; each router that drops a probe reports back with ICMP Time Exceeded. Shows the path and where latency jumps.

```diagram
{"type":"sequence","title":"How traceroute discovers the path","actors":["Host","Router 1","Router 2","Server"],"reveal":true,"messages":[
 {"from":"Host","to":"Router 1","label":"probe TTL=1","why":"Router 1 decrements TTL to 0 and must drop the packet."},
 {"from":"Router 1","to":"Host","label":"ICMP Time Exceeded","why":"The error's source address reveals hop 1, and its timing gives that hop's RTT."},
 {"from":"Host","to":"Router 2","label":"probe TTL=2","why":"Router 1 forwards it (TTL 2 → 1); Router 2 decrements to 0 and drops it."},
 {"from":"Router 2","to":"Host","label":"ICMP Time Exceeded","why":"Hop 2 discovered. Repeat with TTL 3, 4, ... until the destination answers."},
 {"from":"Host","to":"Server","label":"probe TTL=3","why":"This time TTL lasts long enough to reach the destination itself."},
 {"from":"Server","to":"Host","label":"Port Unreachable / Echo Reply","hl":true,"why":"A reply from the destination (not Time Exceeded) tells traceroute it is done."}]}
```

`* * *` lines mean a hop did not reply, often harmless rate limiting. Loss at one middle hop that does not continue to later hops is usually just that router deprioritising ICMP, not real loss.

## dig and nslookup

```bash
dig example.com A +short           # just the answer
dig @8.8.8.8 example.com AAAA      # ask a specific resolver
dig example.com +trace             # walk root -> TLD -> authoritative yourself
dig -x 93.184.216.34               # reverse lookup (PTR)
nslookup example.com               # simpler, available on Windows
```

Use it to check whether DNS returns the expected IP, the remaining TTL, whether a change has propagated to different resolvers, and NXDOMAIN vs SERVFAIL.

## curl -v and timing

```bash
curl -v https://api.example.com/health
#  * Trying 93.184.216.34:443...           DNS done, TCP connecting
#  * Connected to api.example.com
#  * SSL connection using TLSv1.3 ...      TLS done
#  > GET /health HTTP/2                    request headers
#  < HTTP/2 200                            response headers
```

Break down where time goes:

```bash
curl -o /dev/null -s -w "dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n" https://api.example.com/
# dns=0.012 tcp=0.045 tls=0.081 ttfb=0.920 total=0.925
```

Values are cumulative from the start. Here TLS completes at 81 ms but the first byte arrives at 920 ms: the server spent about 840 ms. The problem is in the application, not the network.

```diagram
{"type":"timeline","title":"Where the 925 ms went","lanes":["Request"],"unit":"ms","spans":[
 {"lane":"Request","start":0,"end":12,"label":"DNS","kind":"comm"},
 {"lane":"Request","start":12,"end":45,"label":"TCP","kind":"comm"},
 {"lane":"Request","start":45,"end":81,"label":"TLS","kind":"comm"},
 {"lane":"Request","start":81,"end":920,"label":"server think time","kind":"work","hl":true},
 {"lane":"Request","start":920,"end":925,"label":"","kind":"comm"}],"max":925,"tick":100,
 "markers":[{"at":81,"label":"appconnect"},{"at":920,"label":"ttfb"}],
 "caption":"Subtract consecutive cumulative values: the network took 81 ms, the server took 839 ms."}
```

> [!PITFALL] Reading curl timings as durations
> `time_connect` = 0.045 does not mean TCP took 45 ms; it means TCP finished 45 ms after the start. TCP itself took 45 − 12 = 33 ms (about one RTT).

Related: `curl -I` (headers only), `curl --resolve host:443:IP` (bypass DNS to test a specific backend), `openssl s_client -connect host:443 -servername host` (inspect certificates and TLS), and `nc -zv host 5432` (is a TCP port open?).

## netstat / ss / lsof

```bash
ss -tlnp                       # listening TCP sockets with owning process
ss -tan state time-wait | wc -l   # count TIME_WAIT sockets
ss -s                          # summary by state
lsof -i :8080                  # which process holds port 8080
netstat -ano                   # Windows: connections with PIDs
```

Answers: is my service actually listening, and on which address? (`127.0.0.1:8080` is unreachable from other machines; `0.0.0.0:8080` listens on all interfaces.) Are connections piling up in TIME_WAIT or CLOSE_WAIT?

## tcpdump and Wireshark

```bash
sudo tcpdump -i any -nn port 443 and host 10.0.0.5
sudo tcpdump -i eth0 -w capture.pcap      # save for Wireshark
```

The ground truth: every packet on the wire. Use it to see whether SYNs get SYN-ACKs, whether there are retransmissions or RSTs, and what DNS really returned. Wireshark gives a GUI with protocol decoding, "follow TCP stream", and retransmission and RTT analysis. TLS payloads stay encrypted unless you export session keys (SSLKEYLOGFILE).

## A systematic playbook: "service A cannot reach service B"

1. DNS: `dig B` returns the right IP?
2. Reachability: `ping` or `traceroute` (remember ICMP may be blocked).
3. Port: `nc -zv B 443`. "Connection refused" means the host answered with RST, so nothing is listening. A timeout means packets are being dropped: firewall, security group, or routing.
4. TLS: `openssl s_client` for certificate, hostname, or expiry errors.
5. HTTP: `curl -v` for status codes and headers; check the proxy's 502 vs 504.
6. Server: `ss -tlnp` to confirm listening address; check logs.
7. Still unclear: `tcpdump` on both ends to see where packets stop.

```diagram
{"type":"flow","title":"Reading the result of nc -zv B 443","gap":[180,96],"nodes":[
 {"id":"t","label":"nc -zv B 443","col":1,"row":0},
 {"id":"r","label":"Refused","sub":"instant RST","col":0,"row":1},
 {"id":"o","label":"Timed out","sub":"silence","col":1,"row":1,"hl":true},
 {"id":"c","label":"Connected","sub":"SYN-ACK","col":2,"row":1},
 {"id":"r2","label":"Host is up; nothing listens","sub":"check service, bind address","kind":"note","col":0,"row":2},
 {"id":"o2","label":"Packets dropped","sub":"firewall, SG, route","kind":"note","col":1,"row":2},
 {"id":"c2","label":"Network is fine","sub":"move up: TLS, HTTP","kind":"note","col":2,"row":2}],
 "edges":[{"from":"t","to":"r"},{"from":"t","to":"o"},{"from":"t","to":"c"},{"from":"r","to":"r2"},{"from":"o","to":"o2"},{"from":"c","to":"c2"}],
 "caption":"A fast failure and a slow failure point to completely different owners."}
```

## Pitfalls

> [!PITFALL] "Ping fails, so the host is down"
> Concluding a host is down because ping fails. Many firewalls and cloud security groups drop ICMP while serving TCP perfectly.

> [!PITFALL] Refused vs timed out
> Confusing "connection refused" (fast RST, nothing listening) with "connection timed out" (silently dropped by a firewall).

> [!PITFALL] Loopback binds in containers
> Binding a server to 127.0.0.1 inside a container and wondering why nothing outside can connect. Inside a container, loopback is the container's own; bind to 0.0.0.0.

> [!PITFALL] Blaming bandwidth
> Blaming bandwidth when the problem is RTT or round-trip count.

> [!DEF] Bufferbloat
> Excessive latency caused by oversized packet buffers in routers or modems: under load the buffers fill instead of dropping packets early, so every packet waits in a long queue.

> [!DEEP] What experienced network debuggers know
> - **Bandwidth-delay product (BDP)**: to fill a path, the sender must keep \( \text{BDP} = R \times \text{RTT} \) bytes in flight. At 1 Gbps and 100 ms that is 12.5 MB. Without window scaling, TCP's 64 KB window caps throughput at \( 65535 \times 8 / 0.1 \approx 5.2 \) Mbps, no matter how fat the pipe. Check `net.ipv4.tcp_rmem`/`wmem` on long fat networks.
> - **Loss caps throughput (Mathis et al. 1997)**: for loss-based congestion control, \( \text{throughput} \approx \frac{\text{MSS}}{\text{RTT}} \cdot \frac{1.22}{\sqrt{p}} \), where \( p \) is the packet loss rate. With MSS 1460 B, RTT 100 ms and \( p = 10^{-4} \): about 14 Mbps. Tiny loss on a long path is devastating; this is part of why BBR (which models bandwidth and RTT instead of reacting to loss) helps on lossy long-haul links.
> - **Bufferbloat**: oversized router or modem buffers fill under load, so queuing delay climbs to hundreds of ms. Symptom: ping is 20 ms idle but 600 ms during an upload. Fixes are active queue management (fq_codel, CAKE) and delay-aware congestion control.
> - **Path MTU black holes**: Path MTU Discovery relies on ICMP "Fragmentation Needed" (IPv4) or "Packet Too Big" (IPv6). If a firewall blocks that ICMP, small packets work but full-size ones vanish: the TCP handshake succeeds, then the TLS handshake (large certificate chain) or a big response hangs. Fixes: allow that ICMP, clamp TCP MSS on tunnels/VPNs, or rely on packetization-layer PMTUD (RFC 4821).
> - **ECMP and traceroute**: routers spread flows across equal-cost paths by hashing the 5-tuple. Classic traceroute changes the destination port per probe, so different probes can take different paths and show impossible "hops". Paris traceroute (Augustin et al. 2006) keeps the flow identifier constant to trace one real path.
> - **Intermittent timeouts at exactly ~1 s, 3 s or 7 s** usually mean a lost SYN being retransmitted on the initial RTO schedule (1 s on modern Linux, doubling each time); look for SYN drops, a full SYN/accept backlog, or conntrack table exhaustion.

### Interview angle

> [!INTERVIEW]
> Asked as debugging scenarios: "users in Asia say the site is slow", "a service intermittently times out", "how do you check if a port is open?". Walk through the layers with the right tool for each, and use curl timing to separate network time from server time.

> [!REMEMBER]
> - Debug bottom-up: DNS → IP reachability → port → TLS → HTTP; stop at the first failure.
> - Refused = RST, nothing listening; timed out = dropped by a firewall or route. No ping reply proves nothing.
> - curl `-w` timings are cumulative; the gap between appconnect and starttransfer is server time.

### Check yourself
- What is the difference between bandwidth, latency, and throughput? :: Bandwidth is maximum capacity, latency is travel time per bit, throughput is the rate actually achieved.
- What does "connection refused" vs "connection timed out" tell you? :: Refused: the host replied with RST, nothing listening on that port. Timed out: packets dropped, usually by a firewall or routing issue.
- How do you tell whether slowness is network or server from curl output? :: Compare time_appconnect (connection and TLS done) with time_starttransfer (first byte); a large gap is server processing time.
- Why might a server listening on 127.0.0.1:8080 be unreachable from other hosts? :: Loopback only accepts local connections; it must bind to 0.0.0.0 or a real interface address.
- Which command shows listening TCP sockets with their processes on Linux? :: `ss -tlnp` (or `netstat -tlnp`, `lsof -i`).

### Flashcards
- Four components of latency :: Propagation, transmission, queuing, processing.
- RTT :: Round-trip time: time for a packet to reach the destination and the reply to return.
- What ping uses :: ICMP echo request and echo reply.
- dig +trace :: Performs the full iterative DNS resolution from the root, showing each referral.
- curl timing variables :: time_namelookup, time_connect, time_appconnect, time_starttransfer, time_total (cumulative).
- tcpdump :: Command-line packet capture; writes pcap files that Wireshark can analyse.
- openssl s_client :: Opens a TLS connection and shows the certificate chain and negotiated parameters.
- nc -zv host port :: Quick check whether a TCP port accepts connections.

# Networks interview rapid-fire
<!-- mins: 10 | tags: networks, interview, revision -->

> [!TLDR]
> A revision drill: the networking questions that come up most in SDE-1/SDE-2 interviews, each with the crisp two-sentence answer an interviewer wants. Answer aloud before reading; anything you hesitate on points back to the lesson to reread.

> [!DEF] Man-in-the-middle attack (MITM)
> An attack in which someone positioned on the network path between two parties secretly relays, reads or alters their messages while each side believes it is talking directly to the other.

> [!DEF] Virtual private cloud (VPC)
> A logically isolated private network inside a public cloud, with your own IP address range (CIDR), subnets, route tables and gateways, in which your servers run.

> [!DEF] Half-open vs half-closed connection
> Two odd TCP states: half-open means one side still believes a connection exists while the other has lost it (crashed, or never finished the handshake); half-closed means one side has sent FIN to stop sending but can still receive.

## How to use this lesson

Read each question, answer aloud in two or three sentences, then check. These are the questions that come up most in SDE-1/SDE-2 interviews, with the crisp answer an interviewer wants.

```diagram
{"type":"mindmap","center":"Networks interview","branches":[
 {"label":"Layers","items":["MAC vs IP","Switch vs router","Subnets","IPv6"]},
 {"label":"Transport","items":["TCP vs UDP","5-tuple","Handshake loss","Half-open"],"hl":true},
 {"label":"HTTP","items":["Statelessness","Idempotency","304","1.1 vs 2 vs 3"]},
 {"label":"Security","items":["CAs","MITM","Token storage","CORS"]},
 {"label":"Infra","items":["DNS vs LB","TLS termination","VPC","NAT gateway"]}],
 "caption":"Five clusters; interviewers usually pick one and drill three questions deep."}
```

> [!INTERVIEW] The shape of a strong answer
> Definition in one sentence, then the mechanism, then the trade-off, then a concrete example from real systems. "TCP is a reliable byte stream; it gets there with sequence numbers, ACKs and retransmission; the cost is a handshake and head-of-line blocking; that is why video calls use UDP."

## Layers and addressing

**Why do we need both MAC and IP addresses?** MAC addresses deliver a frame across one local link and are flat; IP addresses are hierarchical and allow routing across networks. A packet keeps its IPs end to end while MACs change at every hop.

**Switch vs router?** A switch forwards frames within a network using MAC tables; a router forwards packets between networks using routing tables and longest prefix match.

**What is a subnet mask for?** It splits an IP into network and host parts, so a host knows whether a destination is local (ARP directly) or remote (send to the gateway).

**Why IPv6?** IPv4's 4.3 billion addresses ran out; IPv6's 128 bits remove the need for NAT and simplify headers.

## Transport

**TCP vs UDP in one line?** TCP is a connection-oriented, reliable, ordered byte stream with flow and congestion control; UDP is connectionless, unordered, unreliable datagrams with minimal overhead.

**Can two connections use the same server port?** Yes. Connections are identified by the 5-tuple, so client IP or port differences keep them distinct.

**Why random initial sequence numbers?** To prevent spoofed segment injection and confusion with segments from older connections.

**What is a half-open vs half-closed connection?** Half-open: one side thinks the connection exists while the other has lost it (e.g. a crashed peer, or an incomplete handshake in a SYN flood). Half-closed: one side sent FIN but still receives data.

**What happens if a SYN-ACK is lost?** The client retransmits its SYN after a timeout; the server, in SYN_RCVD, also retransmits the SYN-ACK.

## HTTP and the web

**Is HTTP stateful?** No. State is carried by cookies or tokens and stored server-side.

**Why is POST not idempotent?** Each call may create a new resource or trigger a new action, such as a second charge.

**What happens on a 304?** The client's cached copy is still valid; it reuses that body.

**HTTP/1.1 vs 2 vs 3 in one breath?** 1.1: text, one request at a time per connection. 2: binary multiplexed streams over one TCP connection with HPACK. 3: the same ideas over QUIC on UDP, removing TCP head-of-line blocking and merging the transport and TLS handshakes.

**Why might HTTPS be slow on first visit?** DNS, TCP handshake, TLS handshake, and certificate validation all add round trips before the first request.

## Security

**What does a CA actually guarantee?** That the certificate's public key belongs to whoever controls the domain, as verified by the CA when issuing.

**Can a MITM read HTTPS traffic?** Only if the client trusts a certificate the attacker controls for that domain, e.g. a corporate root installed on the device or a compromised CA.

**Cookie vs localStorage for tokens?** HttpOnly cookies cannot be read by XSS but need CSRF protection; localStorage avoids CSRF but is fully exposed to XSS.

**CORS error in the browser but curl works. Why?** CORS is enforced only by browsers; the server is not returning the right Access-Control-Allow-* headers for that origin.

**Encryption at rest vs in transit?** In transit protects data moving over networks (TLS); at rest protects stored data on disks and backups (AES with keys in a KMS).

## Infrastructure

**How does DNS load balancing differ from an LB?** DNS steers clients coarsely via cached answers; a load balancer makes per-connection or per-request decisions with health checks.

**Where does TLS usually terminate in production?** At the CDN edge or L7 load balancer, with traffic re-encrypted to backends in zero-trust setups.

**What is a VPC?** A logically isolated private network in a cloud, with your own CIDR range, subnets, route tables, and gateways.

**What does a NAT gateway do in a VPC?** Lets instances in private subnets make outbound internet connections without being reachable inbound.

## Final self-test: the master question

Give the "URL to page" answer in under two minutes naming every stage, then go deep on whichever stage the interviewer chooses. If you can do that, you have the whole track.

```diagram
{"type":"stack","title":"URL to page: the stages to name, in order","layers":[
 {"label":"Render: parse HTML, fetch subresources, paint","tag":"7"},
 {"label":"Server: LB → app → cache / DB → response","tag":"6"},
 {"label":"HTTP request with cookies, cache validators","tag":"5"},
 {"label":"TLS 1.3 handshake, certificate check","sub":"1 RTT","tag":"4","hl":true},
 {"label":"TCP handshake (or QUIC, merged with TLS)","sub":"1 RTT","tag":"3"},
 {"label":"Routing: ARP to gateway, NAT, BGP path","tag":"2"},
 {"label":"DNS: browser, OS, resolver, root, TLD, authoritative","tag":"1"}],
 "side":[{"label":"Round trips before byte 1","from":3,"to":6}],
 "caption":"Name all seven in two minutes; each layer is a door the interviewer may open."}
```

> [!DEEP] Curveball follow-ups that separate seniors from juniors
> - **"Is QUIC 0-RTT free?"** No. 0-RTT early data is encrypted with a key from a previous session and can be **replayed** by an attacker, so servers must accept only idempotent requests in 0-RTT (or use anti-replay caches). TLS 1.3 has the same caveat.
> - **"Can someone steal a whole IP range?"** Yes: a **BGP hijack** announces someone else's prefix (or a more specific one, which wins by longest prefix match). Pakistan Telecom blackholed YouTube in 2008 this way. RPKI route-origin validation lets routers reject announcements from unauthorised origins.
> - **"Why can't my ISP see my DNS queries anymore?"** DNS over HTTPS (DoH, RFC 8484) or over TLS (DoT) encrypts the client-resolver hop. The resolver still sees everything, and SNI still leaks the hostname unless Encrypted Client Hello is used.
> - **"Why did HTTP/2 need its own header compression?"** Generic compression (DEFLATE) over headers enabled the CRIME attack, which recovers secrets from compressed sizes. HPACK uses static and dynamic tables plus Huffman coding with no cross-secret matching; HTTP/3 uses QPACK because QUIC streams can arrive out of order.
> - **"CUBIC or BBR?"** CUBIC (Linux default) treats loss as congestion and grows the window as a cubic function of time since the last loss. BBR estimates bottleneck bandwidth and minimum RTT and paces to them, so it keeps queues short and tolerates random loss, but BBRv1 can be unfair to CUBIC flows sharing a bottleneck.

> [!REMEMBER]
> - Answer shape: definition → mechanism → trade-off → real example.
> - The master question is URL to page; know every stage well enough to go three levels deep.
> - When you hesitate on a question, that is your next lesson to reread, not a reason to memorise the answer.

### Check yourself
- Why does a packet's destination MAC change at every hop while its destination IP does not? :: MACs address the next device on the current link; IPs address the final host and are used for end-to-end routing.
- What is the difference between half-open and half-closed TCP connections? :: Half-open: one side has lost the connection state while the other still has it. Half-closed: one side sent FIN but can still receive.
- A browser shows a CORS error but curl succeeds. What is wrong? :: The server does not send matching Access-Control-Allow-* headers; CORS is enforced only by browsers.
- When can a man-in-the-middle read HTTPS traffic? :: Only when the client trusts a certificate the attacker controls for that domain, such as an installed corporate root or a compromised CA.
- What does a NAT gateway provide to private subnets? :: Outbound internet access while keeping instances unreachable from inbound internet connections.

### Flashcards
- One-line TCP vs UDP :: TCP: reliable ordered byte stream with flow/congestion control. UDP: unreliable connectionless datagrams with minimal overhead.
- One-line HTTP/1.1 vs 2 vs 3 :: 1.1 text and sequential; 2 binary multiplexed over TCP; 3 multiplexed over QUIC/UDP without TCP HOL blocking.
- What a CA certificate proves :: The public key belongs to the party that controls the named domain.
- HttpOnly cookie vs localStorage :: Cookie is safe from XSS theft but needs CSRF defence; localStorage is CSRF-safe but exposed to XSS.
- Encryption in transit vs at rest :: TLS protects data moving over networks; disk/database encryption with managed keys protects stored data.
- VPC :: Isolated private cloud network with your own CIDR, subnets, routing, and gateways.
- Where TLS terminates in typical production :: At the CDN edge or L7 load balancer, often re-encrypted to backends.

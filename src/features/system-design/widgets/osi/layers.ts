export interface Layer {
  n: number;
  name: string;
  pdu: string;
  header: string;
  examples: string;
  role: string;
}

/** Top (7) to bottom (1). `header` is what this layer adds on the way down. */
export const LAYERS: Layer[] = [
  { n: 7, name: 'Application', pdu: 'Data', header: 'HTTP', examples: 'HTTP, gRPC, DNS, SMTP', role: 'What the app means: GET /rides/42, headers, body.' },
  { n: 6, name: 'Presentation', pdu: 'Data', header: 'TLS', examples: 'TLS, JSON, Protobuf, gzip', role: 'Encoding, compression and encryption of the payload.' },
  { n: 5, name: 'Session', pdu: 'Data', header: 'Sess', examples: 'TLS sessions, RPC sessions', role: 'Opens, keeps and resumes the conversation.' },
  { n: 4, name: 'Transport', pdu: 'Segment', header: 'TCP', examples: 'TCP, UDP, QUIC', role: 'Ports, ordering, retransmission, flow control. L4 load balancers live here.' },
  { n: 3, name: 'Network', pdu: 'Packet', header: 'IP', examples: 'IPv4, IPv6, ICMP', role: 'Addresses and routes between networks.' },
  { n: 2, name: 'Data link', pdu: 'Frame', header: 'Eth', examples: 'Ethernet, Wi-Fi, ARP', role: 'Delivers frames on one link using MAC addresses.' },
  { n: 1, name: 'Physical', pdu: 'Bits', header: '0101', examples: 'Fibre, copper, radio', role: 'Signals on the wire or in the air.' },
];

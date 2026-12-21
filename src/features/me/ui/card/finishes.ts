import type { Finish } from '../../model/card';

// Each finish as whole Tailwind classes (Tailwind needs them written out in full).
export const FACE: Record<Finish, { bg: string; ink: string; sub: string; chip: string; rule: string; ring: string; glare: string }> = {
  graphite: {
    bg: 'bg-[linear-gradient(135deg,#2c3139_0%,#15181d_42%,#0b0d10_68%,#272b32_100%)]',
    ink: 'text-white',
    sub: 'text-white/60',
    chip: 'bg-white/[0.07] text-white/85 ring-1 ring-white/12',
    rule: 'bg-gradient-to-r from-white/0 via-white/25 to-white/0',
    ring: 'ring-white/30 text-white',
    glare: 'mix-blend-soft-light',
  },
  aurora: {
    bg: 'bg-[radial-gradient(110%_90%_at_8%_0%,#3c9b70_0%,transparent_55%),radial-gradient(90%_90%_at_100%_100%,#2a5d9c_0%,transparent_55%),linear-gradient(135deg,#0c2a1f,#0a1824)]',
    ink: 'text-white',
    sub: 'text-white/65',
    chip: 'bg-white/[0.09] text-white/90 ring-1 ring-white/15',
    rule: 'bg-gradient-to-r from-[#f2c14e]/0 via-[#f2c14e]/70 to-[#f2c14e]/0',
    ring: 'ring-[#f2c14e]/60 text-[#f2c14e]',
    glare: 'mix-blend-soft-light',
  },
  ivory: {
    bg: 'bg-[linear-gradient(135deg,#fcf9f2_0%,#f3ecdc_60%,#ece2cb_100%)]',
    ink: 'text-[#1f1c16]',
    sub: 'text-[#1f1c16]/60',
    chip: 'bg-[#1f1c16]/[0.05] text-[#1f1c16]/80 ring-1 ring-[#b08d3a]/35',
    rule: 'bg-gradient-to-r from-[#b08d3a]/0 via-[#b08d3a]/80 to-[#b08d3a]/0',
    ring: 'ring-[#b08d3a]/70 text-[#7a5f22]',
    glare: 'mix-blend-overlay',
  },
};

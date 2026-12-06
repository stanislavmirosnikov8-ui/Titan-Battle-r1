import React from 'react';

interface SkillIconProps {
  id: string;
  color?: string;
  fallbackEmoji?: string;
  className?: string;
  active?: boolean;
}

export const SkillIcon: React.FC<SkillIconProps> = ({
  id,
  color = '#38bdf8',
  fallbackEmoji,
  className = 'w-5 h-5 sm:w-6 sm:h-6',
  active = false,
}) => {
  const glowStyle = {
    filter: `drop-shadow(0 0 3px ${color}aa)`,
  };

  const renderIcon = () => {
    switch (id) {
      // ==========================================
      // MELEE & PUNCHES
      // ==========================================
      case 'punch':
        // Videotaper: twin armored fists with cyan impact flash
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="11" width="10" height="12" rx="2" fill="#0d9488" stroke="#2dd4bf" strokeWidth="1.5" />
            <rect x="17" y="11" width="10" height="12" rx="2" fill="#0d9488" stroke="#2dd4bf" strokeWidth="1.5" />
            <path d="M16 6v6M12 9l4 3 4-3M16 15l2 3-4 1 2-4z" stroke="#5eead4" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="16" cy="14" r="2.5" fill="#f0fdfa" />
            <path d="M7 16h6M19 16h6" stroke="#99f6e4" strokeWidth="1.5" />
          </svg>
        );

      case 'knockback_punch':
        // Brute: heavy spiked hydraulic knuckle punching forward with blast ripples
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M4 18h8l3-3h8a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H15l-3-3H4v-2z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
            <path d="M23 13l2-3 2 3M26 18l3-2-1 4M23 23l2 3 2-3" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M25 10c3 3 3 9 0 12M28 8c4 4 4 12 0 16" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
            <circle cx="17" cy="18" r="2" fill="#bfdbfe" />
          </svg>
        );

      case 'titan_punch':
        // Upgrade Titan Cameraman: massive hydraulic power fist
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="6" y="10" width="14" height="13" rx="2.5" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M9 10V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4" stroke="#7dd3fc" strokeWidth="1.5" />
            <rect x="20" y="12" width="6" height="9" rx="1.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M9 15h8M9 19h8" stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="27" cy="16" r="2.5" fill="#e0f2fe" />
          </svg>
        );

      case 'hit':
        // PC Man: circuit-etched cyber fist
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="6" y="9" width="15" height="14" rx="2" fill="#064e3b" stroke="#00f5d4" strokeWidth="1.5" />
            <path d="M10 13h4v6h-4z" fill="#047857" stroke="#34d399" strokeWidth="1" />
            <path d="M14 16h7M18 12v8" stroke="#a7f3d0" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="25" cy="16" r="3" fill="#00f5d4" />
            <path d="M6 16H2M21 9l4-4M21 23l4 4" stroke="#6ee7b7" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'exec_punch':
        // Executioner punch: crimson spiked knuckle
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="7" y="11" width="14" height="12" rx="2" fill="#7f1d1d" stroke="#f87171" strokeWidth="1.5" />
            <path d="M21 13l5-1-2 5 2 5-5-1" fill="#991b1b" stroke="#ef4444" strokeWidth="1.5" />
            <path d="M10 15h8M10 19h8" stroke="#fca5a5" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="14" cy="17" r="2" fill="#fee2e2" />
          </svg>
        );

      case 'utsm_punch':
      case 'injured_speakerman_punch':
        // Speakerman punch: speaker-grille fist with acoustic shockwave
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="6" y="10" width="13" height="13" rx="2" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="12.5" cy="16.5" r="3" fill="#991b1b" stroke="#fca5a5" strokeWidth="1" />
            <path d="M19 12c3 2 3 7 0 9M22 9c5 4 5 11 0 15" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'injured_cannon_strike':
        // Injured TV Man: heavy damaged cannon used as club
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M6 24L22 8l4 4L10 28H6v-4z" fill="#581c87" stroke="#c084fc" strokeWidth="1.5" />
            <path d="M18 6l8 8M14 10l8 8" stroke="#a855f7" strokeWidth="1.2" />
            <path d="M23 5l4-2 1 4M27 11l4 1-2 4" stroke="#e9d5ff" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="26" cy="6" r="2" fill="#f3e8ff" />
          </svg>
        );

      case 'clock_heavy_hit':
        // Clockman: heavy golden fist with Roman numeral dial shockwaves
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="12" stroke="#d97706" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
            <rect x="8" y="10" width="12" height="12" rx="2.5" fill="#78350f" stroke="#fbbf24" strokeWidth="1.5" />
            <path d="M11 14h6M11 18h6" stroke="#fde68a" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 12l5-1-1 5 3 2-4 3 1 3-4-1" fill="#b45309" stroke="#f59e0b" strokeWidth="1.5" />
            <circle cx="14" cy="16" r="2.5" fill="#fffbeb" />
            <path d="M16 4v2M28 16h-2M16 28v-2M4 16h2" stroke="#fef3c7" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'tv_hand_punch':
        // TV Man mechanical claw fist strike
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="7" y="11" width="12" height="12" rx="2" fill="#581c87" stroke="#a855f7" strokeWidth="1.5" />
            <path d="M19 12l6-2v4l-3 2 3 2v4l-6-2" fill="#7e22ce" stroke="#c084fc" strokeWidth="1.5" />
            <circle cx="13" cy="17" r="2.5" fill="#f3e8ff" />
            <path d="M25 10l3-2M27 16h3M25 22l3 2" stroke="#e9d5ff" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      // ==========================================
      // BLADES, SWORDS, SCYTHES & HAMMERS
      // ==========================================
      case 'tv_sword':
        // Upgrade Titan TV Man: glowing broadsword
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 25l4-4M5 27l2-2" stroke="#e9d5ff" strokeWidth="2" strokeLinecap="round" />
            <path d="M8 21l3-1 2 2-1 3-4-4z" fill="#7e22ce" stroke="#a855f7" strokeWidth="1.2" />
            <path d="M12 20L25 7l2 1-1 3-13 13-1-4z" fill="#9333ea" stroke="#c084fc" strokeWidth="1.5" />
            <path d="M14 18L26 6" stroke="#f5d0fe" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M25 7l2-4-4 2" stroke="#e879f9" strokeWidth="1.5" />
          </svg>
        );

      case 'tv_sword_slam':
      case 'tv_hand_slam':
        // Sword / hand slam vertically creating ground-breaking shockwave
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M16 4v16" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M13 16l3 4 3-4" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.5" />
            <path d="M6 24h20M4 27l6-2 6 3 6-3 6 2" stroke="#e879f9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16" cy="20" r="3" fill="#f5d0fe" />
          </svg>
        );

      case 'tv_sword_spin':
      case 'tv_hand_spin':
        // Spinning dual blade cyclone
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M16 6a10 10 0 0 1 10 10l-3-1 1-3" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M16 26a10 10 0 0 1-10-10l3 1-1 3" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M11 13l10 6M21 13L11 19" stroke="#f0abfc" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3" fill="#a855f7" stroke="#fdf4ff" strokeWidth="1.2" />
          </svg>
        );

      case 'scythe':
        // Executioner: blood scythe
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M8 27L22 9" stroke="#71717a" strokeWidth="2" strokeLinecap="round" />
            <path d="M22 9c4-4 8-1 6 5-1 3-5 6-10 6 3-2 5-5 4-11z" fill="#dc2626" stroke="#f87171" strokeWidth="1.5" />
            <circle cx="21" cy="10" r="2" fill="#fee2e2" />
            <path d="M12 21l3-1M15 17l3-1" stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        );

      case 'scythe_throwing':
        // Executioner: spinning thrown scythe
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="11" stroke="#991b1b" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
            <path d="M7 16c0-5 4-9 9-9l-2 4 4-2" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M25 16c0 5-4 9-9 9l2-4-4 2" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
          </svg>
        );

      case 'scythe_laser':
        // Executioner: holy/cursed cross laser
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M16 4v24M8 12h16" stroke="#fee2e2" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="16" cy="12" r="5" stroke="#ef4444" strokeWidth="1.5" />
            <path d="M16 12l9-7M16 12l-9-7M16 12l9 13M16 12l-9 13" stroke="#f87171" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
            <circle cx="16" cy="12" r="2.5" fill="#f87171" />
          </svg>
        );

      case 'utsm_knife':
      case 'injured_speakerman_knife_stab':
      case 'injured_speakerman_knife_shot':
        // Speakerman: twin combat daggers / throwing knife
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 25l6-8 4 1-5 8-5-1z" fill="#991b1b" stroke="#ef4444" strokeWidth="1.2" />
            <path d="M13 17L23 7l2 2-8 10-4-2z" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.4" />
            <path d="M19 7l6-3 3 6-3 1-6-4z" stroke="#fee2e2" strokeWidth="1.2" />
            <line x1="16" y1="14" x2="21" y2="9" stroke="#fff" strokeWidth="1.2" />
          </svg>
        );

      case 'titan_hammer_hit':
        // Titan Cameraman: cyber warhammer strike
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M8 26L20 12" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="17" y="6" width="10" height="9" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" transform="rotate(-25 22 10.5)" />
            <path d="M6 25l-2 3 4-1M11 28l-3-1" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M22 5l3-2M27 9l3-1M24 16l3 2" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'titan_hammer_spin':
        // Hammer whirlwind spin
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="10" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d="M10 16a6 6 0 0 1 10-4l-2 2h4V8l-2 2a8 8 0 0 0-12 6z" fill="#38bdf8" />
            <rect x="18" y="18" width="7" height="6" rx="1.5" fill="#0369a1" stroke="#7dd3fc" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="2.5" fill="#e0f2fe" />
          </svg>
        );

      case 'titan_hammer_throw':
        // Flying warhammer meteor
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M5 27L17 15" stroke="#38bdf8" strokeWidth="2" strokeDasharray="2 2" />
            <path d="M13 19L23 9" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            <rect x="20" y="5" width="8" height="7" rx="1.5" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.5" />
            <path d="M5 23l5-1M7 27l2-5" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="24" cy="8.5" r="2" fill="#fff" />
          </svg>
        );

      // ==========================================
      // CANNONS, BLASTERS & LASERS
      // ==========================================
      case 'injured_titan_claw_punch':
        // Injured Titan Camera Man: Detainer mechanical claw strike
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M5 24l7-6" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M12 18l3-9 9-3-3 5-5 1" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 18l9 3 4-5-5-1-3 2" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 7l3-1M22 17l3-1" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="21" y1="8.5" x2="23" y2="15.5" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="21" y1="8.5" x2="23" y2="15.5" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
            <path d="M26 7l3-2M27 12h3M26 17l3 2" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        );

      case 'injured_titan_dual_laser':
        // Injured Titan Camera Man: triple sky-blue beam (2 shoulders + claw)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="6" cy="9" r="3.2" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.4" />
            <circle cx="6" cy="16" r="3" fill="#0f172a" stroke="#ef4444" strokeWidth="1.3" />
            <circle cx="6" cy="23" r="3.2" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.4" />
            <path d="M9 9L28 15M9 16H28M9 23L28 17" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            <path d="M9 9L28 15M9 16H28M9 23L28 17" stroke="#bae6fd" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="27.5" cy="16" r="3" fill="#38bdf8" />
            <circle cx="27.5" cy="16" r="1.4" fill="#ffffff" />
          </svg>
        );

      case 'injured_titan_you_are_mine':
        // YOU'RE MY: claw slam + pinned head double laser roast
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="9" cy="6" r="2.6" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.2" />
            <circle cx="23" cy="6" r="2.6" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.2" />
            <path d="M9 8.5L16 22M23 8.5L16 22" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M9 8.5L16 22M23 8.5L16 22" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
            <path d="M9 17l3 5h8l3-5" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16" cy="23" r="4" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.4" />
            <path d="M4 27h24M8 29l3-2M24 29l-3-2" stroke="#f87171" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );

      case 'injured_titan_energy_shot':
        // Two glowing sky-blue energy orbs from shoulder lasers
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="10" cy="12" r="5.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.8" />
            <circle cx="10" cy="12" r="2.2" fill="#e0f2fe" />
            <circle cx="22" cy="20" r="5.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.8" />
            <circle cx="22" cy="20" r="2.2" fill="#e0f2fe" />
            <path d="M3 16l4-2M15 24l4-2M14 8l4-2" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        );

      case 'hand_lasers':
        // Videotaper: twin parallel lasers
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="10" width="8" height="4" rx="1" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.2" />
            <rect x="5" y="18" width="8" height="4" rx="1" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.2" />
            <path d="M13 12h14M13 20h14" stroke="#5eead4" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="27" cy="12" r="2" fill="#fff" />
            <circle cx="27" cy="20" r="2" fill="#fff" />
          </svg>
        );

      case 'titan_arm_cannon':
        // Titan arm cannon with muzzle explosion
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="12" width="13" height="8" rx="2" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M18 14h3v4h-3z" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1" />
            <path d="M22 16l6-4-2 4 4 1-4 2 2 3-6-3" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="23" cy="16" r="2" fill="#fff" />
          </svg>
        );

      case 'injured_cannon_shot':
        // Injured TV Man: massive red cannonball blast
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="4" y="13" width="11" height="8" rx="1.5" fill="#4c1d95" stroke="#a855f7" strokeWidth="1.4" />
            <circle cx="23" cy="17" r="6" fill="#dc2626" stroke="#f87171" strokeWidth="1.5" />
            <circle cx="22" cy="16" r="3" fill="#fef08a" />
            <path d="M15 17h2M14 13l2-2M14 21l2 2" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'utsm_blasters':
      case 'injured_speakerman_blasters':
        // Speakerman: quad blasters
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="9" cy="11" r="3" fill="#991b1b" stroke="#ef4444" strokeWidth="1.2" />
            <circle cx="9" cy="21" r="3" fill="#991b1b" stroke="#ef4444" strokeWidth="1.2" />
            <circle cx="21" cy="11" r="3" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
            <circle cx="21" cy="21" r="3" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
            <path d="M12 11h6M12 21h6M24 11h4M24 21h4" stroke="#f87171" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );

      case 'clock_yellow_blaster':
        // Clockman yellow stasis blaster
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="13" width="12" height="6" rx="1.5" fill="#713f12" stroke="#facc15" strokeWidth="1.4" />
            <path d="M17 16h11" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M23 11l5 5-5 5" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="27" cy="16" r="2.5" fill="#fff" />
          </svg>
        );

      case 'clock_red_blaster':
        // Clockman heavy red cannon
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="11" width="14" height="10" rx="2" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
            <path d="M19 14h8M19 18h8" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
            <circle cx="27" cy="16" r="3" fill="#fca5a5" />
            <path d="M9 13v6M14 13v6" stroke="#fca5a5" strokeWidth="1.2" />
          </svg>
        );

      case 'clock_green_blaster':
        // Clockman ally green blaster
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="13" width="12" height="6" rx="1.5" fill="#064e3b" stroke="#22c55e" strokeWidth="1.4" />
            <path d="M17 16h10" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="26" cy="16" r="3" fill="#bbf7d0" stroke="#22c55e" strokeWidth="1.2" />
            <path d="M26 13v6M23 16h6" stroke="#15803d" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        );

      case 'core_laser':
      case 'tv_core_laser':
      case 'utsm_core_laser':
      case 'injured_core_laser':
      case 'injured_speakerman_core_laser':
        // Core laser reactor beam
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="10" cy="16" r="6" fill="#1e1b4b" stroke={color} strokeWidth="1.5" />
            <circle cx="10" cy="16" r="3" fill="#fff" />
            <path d="M16 16h13" stroke={color} strokeWidth="3" strokeLinecap="round" />
            <path d="M16 16h11" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M26 12l4 4-4 4" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      // ==========================================
      // ORBS & PROJECTILES
      // ==========================================
      case 'teal_orbs':
        // Videotaper: 3 teal orbs
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="9" r="4" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
            <circle cx="10" cy="21" r="4" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
            <circle cx="22" cy="21" r="4" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
            <circle cx="16" cy="9" r="1.5" fill="#ccfbf1" />
            <circle cx="10" cy="21" r="1.5" fill="#ccfbf1" />
            <circle cx="22" cy="21" r="1.5" fill="#ccfbf1" />
          </svg>
        );

      case 'blue_orbs':
        // Brute: blue orbs x1.5
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="11" cy="16" r="6" fill="#1e3a8a" stroke="#3b82f6" strokeWidth="1.8" />
            <circle cx="22" cy="16" r="5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.6" />
            <path d="M8 14l3-2M19 14l2-2" stroke="#bfdbfe" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="10" cy="15" r="2" fill="#fff" />
            <circle cx="21" cy="15" r="1.5" fill="#fff" />
          </svg>
        );

      case 'titan_shoulder_orbs':
        // Titan Cameraman shoulder orbs
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="10" width="7" height="12" rx="1.5" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.2" />
            <rect x="20" y="10" width="7" height="12" rx="1.5" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.2" />
            <circle cx="8.5" cy="16" r="3" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
            <circle cx="23.5" cy="16" r="3" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
          </svg>
        );

      case 'tv_core_orb':
        // TV Man void orb
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <ellipse cx="16" cy="16" rx="12" ry="5" stroke="#7e22ce" strokeWidth="1.2" transform="rotate(-20 16 16)" />
            <circle cx="16" cy="16" r="6" fill="#3b0764" stroke="#c084fc" strokeWidth="1.8" />
            <circle cx="16" cy="16" r="2.5" fill="#f5d0fe" />
          </svg>
        );

      case 'clock_shurikens':
        // Clockman golden gear shuriken
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="4" fill="#78350f" stroke="#fbbf24" strokeWidth="1.4" />
            <circle cx="16" cy="16" r="1.5" fill="#fff" />
            <path
              d="M16 3l2 7 6-4-3 7 7 1-7 3 4 6-6-3-2 7-2-7-6 3 4-6-7-3 7-1-3-7 6 4z"
              fill="#d97706"
              stroke="#fde047"
              strokeWidth="1.2"
            />
          </svg>
        );

      // ==========================================
      // FLAME, FIRE & HEAT
      // ==========================================
      case 'titan_flame':
      case 'injured_titan_core_flame':
      case 'blue_flame':
        // Core flame jet
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path
              d="M16 4c3 5 8 9 8 16a8 8 0 0 1-16 0c0-4 3-7 4-10 1 3 3 5 4 5 0-4 0-7 0-11z"
              fill="#0284c7"
              stroke="#38bdf8"
              strokeWidth="1.5"
            />
            <path
              d="M16 12c1.5 2.5 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1.5-3.5 2-5 .5 1.5 1.5 2.5 2 2.5 0-2 0-3.5 0-5.5z"
              fill="#bae6fd"
            />
          </svg>
        );

      // ==========================================
      // SHIELDS, ABSORPTION & DEFENSE
      // ==========================================
      case 'titan_shield':
      case 'injured_shield':
        // High-tech holographic shield
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M16 4l10 4v8c0 7-6 11-10 12-4-1-10-5-10-12V8l10-4z" fill="#0e7490" stroke="#22d3ee" strokeWidth="1.8" />
            <path d="M16 8l6 2.5v5c0 4.5-4 7-6 8-2-1-6-3.5-6-8v-5l6-2.5z" fill="#155e75" stroke="#67e8f9" strokeWidth="1.2" />
            <circle cx="16" cy="15" r="2" fill="#ecfeff" />
          </svg>
        );

      case 'tv_absorb':
        // TV Man emerald absorption vortex
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="11" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="16" cy="16" r="7" stroke="#4ade80" strokeWidth="1.8" />
            <path d="M16 6a10 10 0 0 1 8 4l-3 1M26 16a10 10 0 0 1-4 8l-1-3M16 26a10 10 0 0 1-8-4l3-1M6 16a10 10 0 0 1 4-8l1 3" stroke="#86efac" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3" fill="#bbf7d0" />
          </svg>
        );

      case 'injured_titan_absorb':
        // Injured Titan Camera Man cyan Detainer claw absorption vortex
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 16c0-5 4-9 9-9s9 4 9 9-4 9-9 9" stroke="#22d3ee" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M16 11c3 0 5 2 5 5s-2 5-5 5" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3" fill="#0e7490" stroke="#e0f2fe" strokeWidth="1.2" />
            <path d="M6 10l3 3M26 10l-3 3M6 22l3-3M26 22l-3-3" stroke="#67e8f9" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'injured_absorption':
        // Injured TV Man claw absorption vortex
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 16c0-5 4-9 9-9s9 4 9 9-4 9-9 9" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M16 11c3 0 5 2 5 5s-2 5-5 5" stroke="#e879f9" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3" fill="#581c87" stroke="#f5d0fe" strokeWidth="1.2" />
            <path d="M6 10l3 3M26 10l-3 3M6 22l3-3M26 22l-3-3" stroke="#d8b4fe" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      // ==========================================
      // SCREENS & VISUAL ATTACKS
      // ==========================================
      case 'tv_screen_mode':
        // TV Screen mode switch (RGB split)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="7" width="22" height="16" rx="2.5" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1.5" />
            <rect x="7" y="9" width="5.5" height="12" fill="#ef4444" />
            <rect x="13.2" y="9" width="5.5" height="12" fill="#f97316" />
            <rect x="19.5" y="9" width="5.5" height="12" fill="#f8fafc" />
            <path d="M12 26l4-3 4 3" stroke="#a855f7" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'tv_screen_red':
        // TV Red screen (menacing broadcast)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="7" width="22" height="16" rx="2.5" fill="#991b1b" stroke="#ef4444" strokeWidth="1.8" />
            <circle cx="12" cy="13" r="2.5" fill="#fee2e2" />
            <circle cx="20" cy="13" r="2.5" fill="#fee2e2" />
            <path d="M11 18h10" stroke="#fee2e2" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M12 26l4-3 4 3" stroke="#ef4444" strokeWidth="1.5" />
          </svg>
        );

      case 'tv_screen_orange':
        // TV Orange screen (burning)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="7" width="22" height="16" rx="2.5" fill="#c2410c" stroke="#f97316" strokeWidth="1.8" />
            <path d="M16 9c2 3 5 5 5 8a5 5 0 0 1-10 0c0-2 2-4 3-6 1 2 2 3 2 3 0-2 0-3 0-5z" fill="#fed7aa" />
            <path d="M12 26l4-3 4 3" stroke="#ea580c" strokeWidth="1.5" />
          </svg>
        );

      case 'tv_screen_white':
        // TV White screen (EMP paralysis flash)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="7" width="22" height="16" rx="2.5" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.8" />
            <path d="M17 9l-4 5h5l-3 6" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 26l4-3 4 3" stroke="#94a3b8" strokeWidth="1.5" />
          </svg>
        );

      case 'sound_screen':
        // PC Man sound screen
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="7" width="22" height="16" rx="2" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />
            <circle cx="16" cy="15" r="4.5" fill="#0369a1" stroke="#7dd3fc" strokeWidth="1.2" />
            <path d="M7 11c2-2 5-2 7 0M18 11c2-2 5-2 7 0" stroke="#bae6fd" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M12 26l4-3 4 3" stroke="#0284c7" strokeWidth="1.5" />
          </svg>
        );

      // ==========================================
      // SPEED, DASH & MOBILITY
      // ==========================================
      case 'core_dash':
        // Videotaper: core dash chevron
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M6 16l8-8v6h12v4H14v6L6 16z" fill="#059669" stroke="#34d399" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M22 10l4 6-4 6M26 10l4 6-4 6" stroke="#6ee7b7" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'titan_rush':
        // Titan Cameraman rush
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 16l8-9v6h12v6H15v6L7 16z" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M3 13l4 3-4 3" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="27" cy="16" r="2.5" fill="#e0f2fe" />
          </svg>
        );

      case 'brute_charge':
        // Brute ramming charge
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M5 9h10l8 7-8 7H5l6-7-6-7z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
            <path d="M22 10l5 6-5 6M26 12l4 4-4 4" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'astro_speed':
        // Executioner: Astro warp speed coil
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <ellipse cx="16" cy="16" rx="12" ry="5" stroke="#ef4444" strokeWidth="2" transform="rotate(-30 16 16)" />
            <circle cx="16" cy="16" r="4" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.5" />
            <path d="M5 16h6M21 16h6" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'utsm_jetpack':
      case 'injured_speakerman_rush':
        // Speakerman jetpack / Overloaded Rush
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="7" y="7" width="6" height="13" rx="2" fill="#9a3412" stroke="#ea580c" strokeWidth="1.2" />
            <rect x="19" y="7" width="6" height="13" rx="2" fill="#9a3412" stroke="#ea580c" strokeWidth="1.2" />
            <path d="M10 20l-2 7 4-3-2-4zM22 20l-2 7 4-3-2-4z" fill="#f97316" stroke="#fed7aa" strokeWidth="1" />
            <circle cx="16" cy="13" r="3" fill="#ea580c" stroke="#ffedd5" strokeWidth="1" />
          </svg>
        );

      case 'clock_time_skip':
        // Clockman time skip (fast-forward blink)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M6 8l9 8-9 8V8zM15 8l9 8-9 8V8z" fill="#b45309" stroke="#fde047" strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="26" y1="8" x2="26" y2="24" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );

      case 'tv_hand_teleport':
      case 'tv_hand_teleport_fist':
        // TV Man hand teleport through void portal
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <ellipse cx="10" cy="16" rx="4" ry="10" fill="#3b0764" stroke="#c084fc" strokeWidth="1.5" />
            <path d="M11 16h13l3-2v4l-3-2" stroke="#e879f9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="26" cy="16" r="2" fill="#fff" />
          </svg>
        );

      // ==========================================
      // SPECIAL TECH, CYBER, TIME & ASSISTS
      // ==========================================
      case 'brute_videotaper_assist':
        // CCTV camera assist icon
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="6" y="9" width="13" height="9" rx="1.5" fill="#134e4a" stroke="#2dd4bf" strokeWidth="1.5" />
            <path d="M19 11l6-3v10l-6-3" fill="#0f766e" stroke="#5eead4" strokeWidth="1.2" />
            <circle cx="12" cy="13.5" r="2.5" fill="#ccfbf1" />
            <circle cx="7" cy="23" r="1.5" fill="#ef4444" />
            <path d="M10 23h12" stroke="#2dd4bf" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      case 'titan_mode_battle':
        // Mode toggle: enter battle hammer mode
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M9 23L19 13" stroke="#ca8a04" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="16" y="7" width="8" height="7" rx="1.5" fill="#854d0e" stroke="#facc15" strokeWidth="1.5" />
            <path d="M5 11l3-3 3 3M27 21l-3 3-3-3" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'titan_mode_normal':
        // Mode toggle: return to normal mode
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="9" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 3" />
            <path d="M12 9l4-3v6zM20 23l-4 3v-6z" fill="#cbd5e1" stroke="#f1f5f9" strokeWidth="1" />
          </svg>
        );

      case 'keyboard':
        // PC Man: keyboard stomp
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="8" width="22" height="16" rx="2" fill="#581c87" stroke="#c084fc" strokeWidth="1.5" />
            <rect x="8" y="11" width="3" height="3" fill="#a855f7" />
            <rect x="13" y="11" width="3" height="3" fill="#a855f7" />
            <rect x="18" y="11" width="3" height="3" fill="#a855f7" />
            <rect x="8" y="16" width="4" height="4" fill="#c084fc" />
            <rect x="14" y="16" width="9" height="4" fill="#e879f9" />
          </svg>
        );

      case 'rtx_5090':
        // PC Man: RTX 5090 dual-fan graphics card
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="5" y="9" width="22" height="14" rx="2" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
            <circle cx="11.5" cy="16" r="4" fill="#047857" stroke="#6ee7b7" strokeWidth="1.2" />
            <circle cx="20.5" cy="16" r="4" fill="#047857" stroke="#6ee7b7" strokeWidth="1.2" />
            <path d="M11.5 13v6M8.5 16h6M20.5 13v6M17.5 16h6" stroke="#a7f3d0" strokeWidth="1" />
          </svg>
        );

      case 'sound_blast':
      case 'utsm_sound_blast':
      case 'injured_speakerman_sound_blast':
        // Speaker sound blast
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M7 12h5l5-4v16l-5-4H7v-8z" fill="#9f1239" stroke="#f43f5e" strokeWidth="1.4" />
            <path d="M20 11c2 2 2 8 0 10M23 8c4 4 4 12 0 16" stroke="#fda4af" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );

      case 'utsm_spin':
      case 'injured_speakerman_spin':
        // Speakerman spin flight
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="10" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="16" cy="16" r="4" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.2" />
            <path d="M16 6v4M16 22v4M6 16h4M22 16h4" stroke="#fda4af" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );

      case 'clock_time_stop':
        // Clockman Time Stop (pocket watch)
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M14 4h4v3h-4z" fill="#94a3b8" />
            <circle cx="16" cy="17" r="11" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <circle cx="16" cy="17" r="9" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 3" />
            <path d="M16 11v6l4 2" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="17" r="1.5" fill="#f8fafc" />
          </svg>
        );

      case 'clock_self_heal':
        // Clockman self heal / time rewind
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M16 6a10 10 0 1 1-9 5l1-4-4 2" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16 11v6l4 2" stroke="#86efac" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M11 20l2-2 2 3 3-5 3 4" stroke="#4ade80" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'energy_block':
        // Executioner: Spinning scythe energy block shield
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="12" fill="#450a0a" fillOpacity="0.65" stroke="#ef4444" strokeWidth="1.6" strokeDasharray="5 2.5" />
            <circle cx="16" cy="16" r="8.5" stroke="#fca5a5" strokeWidth="1.2" strokeOpacity="0.85" />
            <path d="M9 11c5-5 13-3 15 3-4-2-9-1-12 2" stroke="#f87171" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M23 21c-5 5-13 3-15-3 4 2 9 1 12-2" stroke="#f87171" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M11 21L21 11" stroke="#fecaca" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="16" r="2.6" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.2" />
          </svg>
        );

      case 'mafia_punch':
        // Semi-Titan Mafia: armored toxic-knuckle brass fist
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="6" y="10" width="14" height="13" rx="2.5" fill="#1e293b" stroke="#84cc16" strokeWidth="1.6" />
            <rect x="9" y="12" width="11" height="4" rx="1" fill="#365314" stroke="#facc15" strokeWidth="1.2" />
            <path d="M10 19h8M20 12l5-2-1 6 3 2-5 3-2-1" stroke="#a3e635" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="24" cy="16" r="2" fill="#ecfccb" />
          </svg>
        );

      case 'mafia_acid_spray':
        // Semi-Titan Mafia: pressurized twin acid spray mist cone
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <rect x="3" y="12" width="7" height="8" rx="1.5" fill="#1e293b" stroke="#84cc16" strokeWidth="1.5" />
            <path d="M10 14l17-7v18l-17-7v-4z" fill="#4d7c0f" fillOpacity="0.45" stroke="#a3e635" strokeWidth="1.3" strokeDasharray="3 2" />
            <circle cx="15" cy="16" r="1.6" fill="#d9f99d" />
            <circle cx="20" cy="12" r="1.8" fill="#bef264" />
            <circle cx="21" cy="20" r="1.6" fill="#84cc16" />
            <circle cx="25" cy="16" r="2.1" fill="#ecfccb" />
            <circle cx="26" cy="9" r="1.2" fill="#a3e635" />
            <circle cx="26" cy="23" r="1.2" fill="#a3e635" />
          </svg>
        );

      case 'mafia_acid_shot':
        // Semi-Titan Mafia: dual green acid orbs + bubbling acid puddle
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <ellipse cx="16" cy="25" rx="11" ry="3.2" fill="#365314" stroke="#84cc16" strokeWidth="1.3" />
            <circle cx="10.5" cy="12" r="5" fill="#4d7c0f" stroke="#a3e635" strokeWidth="1.7" />
            <circle cx="10.5" cy="12" r="2" fill="#ecfccb" />
            <circle cx="21.5" cy="14" r="5" fill="#4d7c0f" stroke="#a3e635" strokeWidth="1.7" />
            <circle cx="21.5" cy="14" r="2" fill="#ecfccb" />
            <circle cx="14" cy="24.5" r="1.2" fill="#d9f99d" />
            <circle cx="20" cy="25" r="1" fill="#bef264" />
          </svg>
        );

      case 'mafia_acid_spam':
        // Semi-Titan Mafia: 6-orb rapid acid barrage
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="8" cy="10" r="3.2" fill="#3f6212" stroke="#84cc16" strokeWidth="1.4" />
            <circle cx="16" cy="8.5" r="3.2" fill="#4d7c0f" stroke="#a3e635" strokeWidth="1.4" />
            <circle cx="24" cy="10" r="3.4" fill="#65a30d" stroke="#d9f99d" strokeWidth="1.5" />
            <circle cx="8" cy="21" r="3.2" fill="#3f6212" stroke="#84cc16" strokeWidth="1.4" />
            <circle cx="16" cy="22.5" r="3.2" fill="#4d7c0f" stroke="#a3e635" strokeWidth="1.4" />
            <circle cx="24" cy="21" r="3.4" fill="#65a30d" stroke="#d9f99d" strokeWidth="1.5" />
            <circle cx="24" cy="10" r="1.2" fill="#f7fee7" />
            <circle cx="24" cy="21" r="1.2" fill="#f7fee7" />
            <path d="M4 15.5h23" stroke="#a3e635" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
          </svg>
        );

      case 'mafia_lasers':
        // Semi-Titan Mafia: twin yellow claw lasers
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <path d="M3 10l4-3 3 3-3 3-4-3zM3 22l4-3 3 3-3 3-4-3z" fill="#1e293b" stroke="#facc15" strokeWidth="1.4" />
            <path d="M10 10L28 14M10 22L28 18" stroke="#eab308" strokeWidth="3.2" strokeLinecap="round" opacity="0.65" />
            <path d="M10 10L28 14M10 22L28 18" stroke="#fef9c3" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="27.5" cy="16" r="3.2" fill="#facc15" />
            <circle cx="27.5" cy="16" r="1.4" fill="#ffffff" />
          </svg>
        );

      case 'mafia_spin':
        // Semi-Titan Mafia: 360° toxic acid orb cyclone
        return (
          <svg viewBox="0 0 32 32" className={className} style={glowStyle} fill="none">
            <circle cx="16" cy="16" r="10.5" stroke="#84cc16" strokeWidth="1.6" strokeDasharray="4 3" />
            <circle cx="16" cy="16" r="4" fill="#365314" stroke="#d9f99d" strokeWidth="1.4" />
            <circle cx="16" cy="5.5" r="2.2" fill="#a3e635" />
            <circle cx="26.5" cy="16" r="2.2" fill="#a3e635" />
            <circle cx="16" cy="26.5" r="2.2" fill="#a3e635" />
            <circle cx="5.5" cy="16" r="2.2" fill="#a3e635" />
            <path d="M9.5 9.5l3 3M22.5 9.5l-3 3M22.5 22.5l-3-3M9.5 22.5l3-3" stroke="#bef264" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );

      default:
        // Graceful fallback: high-contrast emoji if no SVG match
        return <span className="text-base sm:text-lg leading-none">{fallbackEmoji ?? '⚔️'}</span>;
    }
  };

  return (
    <div
      className={`skill-icon-root relative flex items-center justify-center select-none ${
        active ? 'animate-pulse scale-105' : ''
      }`}
    >
      {renderIcon()}
    </div>
  );
};

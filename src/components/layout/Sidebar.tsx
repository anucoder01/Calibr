import React from 'react';
import { NavLink } from 'react-router-dom';
import { UploadCloud, LayoutDashboard, BrainCircuit, SlidersHorizontal, Activity, Box, History } from 'lucide-react';
import clsx from 'clsx';
import styles from './Sidebar.module.css';

const navItems = [
  { path: '/upload', label: 'Upload Data', icon: UploadCloud },
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/explain', label: 'Explainability', icon: BrainCircuit },
  { path: '/mitigation', label: 'Mitigation', icon: SlidersHorizontal },
  { path: '/monitoring', label: 'Monitoring', icon: Activity },
  { path: '/history', label: 'Audit History', icon: History },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <Box className={styles.navIcon} size={24} color="var(--color-accent-teal)" />
        <span className={styles.logoText} style={{ marginLeft: 12, fontWeight: 700, letterSpacing: '-0.02em' }}>Calibr</span>
      </div>
      <nav className={styles.sidebarNav}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => clsx(styles.navItem, isActive && styles.navItemActive)}
            >
              <Icon className={styles.navIcon} size={20} />
              <span className={styles.navLabel}>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};
